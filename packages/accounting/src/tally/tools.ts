import path from "node:path"
import { mkdir } from "node:fs/promises"
import { Schema } from "effect"
import type { Info } from "@opencode/plugin/promise/tool"
import { problemList, readReviewRows } from "../excel.js"
import { authorize, defineTool, inFolder, type Host } from "../folder.js"
import { loadLedgers, loadVouchers, paise, reviewFiles, rupees, tallyDate, type Ledger, type Voucher } from "../review.js"
import { companies, masters, post, vouchers, type TallyOptions } from "./client.js"
import { appendLog, latest, readLog, writeLogSheet, type Entry, type Kind } from "./push-log.js"
import { importMasters, importResult, importVouchers } from "./xml.js"

export interface TallySettings extends TallyOptions {
  /** Most entries sent in one request: Tally slows down or hangs on large imports. */
  readonly batchSize: number
  /** Pause after each batch so Tally can catch up before the next one. */
  readonly pauseMs: number
}

const Company = Schema.String.annotate({ description: "The company name exactly as tally_check reported it" })

export function tallyTools(host: Host, settings: TallySettings): Info[] {
  return [
    defineTool({
      name: "tally_check",
      description: "Check that Tally is open on this computer and list the companies loaded in it, with the date their books start. Call it before any other Tally work.",
      input: Schema.Struct({}),
      options: { codemode: false },
      execute: async (_input, tool) => {
        const list = await companies(settings, tool.signal)
        if (list.length === 0) return { content: "Tally is open, but no company is loaded. Ask the user to open the company in Tally." }
        const lines = list.map((company) => `- ${company.name}${company.booksFrom ? ` (books from ${display(company.booksFrom)})` : ""}`)
        return { content: ["Tally is open. Companies loaded:", ...lines].join("\n"), metadata: { companies: list } }
      },
    }),
    defineTool({
      name: "tally_get_ledgers",
      description: "List the ledgers and groups that already exist in a Tally company, so ledgers are reused and never created twice.",
      input: Schema.Struct({ company: Company }),
      options: { codemode: false },
      execute: async (input, tool) => {
        const result = await masters(settings, input.company, tool.signal)
        return { content: JSON.stringify(result), metadata: { ledgers: result.ledgers.length, groups: result.groups.length } }
      },
    }),
    defineTool({
      name: "tally_push",
      description: [
        "Post ONE batch from the approved review file to Tally: kind 'masters' posts ledgers from",
        `${reviewFiles.ledgers}, kind 'vouchers' posts vouchers from ${reviewFiles.vouchers}.`,
        "Post masters first, then vouchers. Each call sends the next batch and reports progress; call it again until",
        "it says everything is done. Entries already in Tally are skipped, so it is safe to call again after a stop.",
        "Entries Tally refused are held back; after the user fixes them, call with retry_failed.",
      ].join(" "),
      input: Schema.Struct({
        company: Company,
        kind: Schema.Literals(["masters", "vouchers"]),
        retry_failed: Schema.optional(Schema.Boolean).annotate({ description: "Send entries that failed before again" }),
      }),
      options: { codemode: false },
      execute: async (input, tool) => {
        const file = inFolder(host.directory, input.kind === "masters" ? reviewFiles.ledgers : reviewFiles.vouchers)
        const rows = await readReviewRows(file.absolute)
        const loaded = input.kind === "masters" ? loadLedgers(rows) : loadVouchers(rows)
        if (loaded.problems.length > 0)
          throw new Error([`${file.relative} is not ready to post to Tally.`, ...problemList(loaded.problems)].join("\n"))
        await authorize(host, tool, "tally_push", [input.company])
        const push = { host, settings, company: input.company, retry: input.retry_failed === true, signal: tool.signal }
        const content =
          "ledgers" in loaded ? await pushMasters(push, loaded.ledgers) : await pushVouchers(push, loaded.vouchers)
        return { content }
      },
    }),
    defineTool({
      name: "tally_verify",
      description: `Compare the vouchers in ${reviewFiles.vouchers} with what is in Tally: count and total per voucher type, vouchers missing from Tally, and vouchers posted twice.`,
      input: Schema.Struct({
        company: Company,
        from: Schema.optional(Schema.String).annotate({ description: "First date, DD-MM-YYYY; the earliest voucher if left out" }),
        to: Schema.optional(Schema.String).annotate({ description: "Last date, DD-MM-YYYY; the latest voucher if left out" }),
      }),
      options: { codemode: false },
      execute: async (input, tool) => {
        const file = inFolder(host.directory, reviewFiles.vouchers)
        const ours = loadVouchers(await readReviewRows(file.absolute)).vouchers
        if (ours.length === 0) throw new Error(`${file.relative} has no vouchers to compare.`)
        const dates = ours.map((voucher) => voucher.date).sort()
        const from = input.from ? requireDate(input.from) : dates[0]
        const to = input.to ? requireDate(input.to) : dates[dates.length - 1]
        const inRange = ours.filter((voucher) => voucher.date >= from && voucher.date <= to)
        const theirs = await vouchers(settings, input.company, from, to, tool.signal)
        return { content: compare(inRange, theirs, from, to) }
      },
    }),
  ]
}

interface Push {
  readonly host: Host
  readonly settings: TallySettings
  readonly company: string
  readonly retry: boolean
  readonly signal: AbortSignal
}

async function pushMasters(push: Push, ledgers: readonly Ledger[]) {
  const existing = async () =>
    new Set((await masters(push.settings, push.company, push.signal)).ledgers.map((ledger) => ledger.name.toLowerCase()))
  return pushBatch(push, {
    kind: "masters",
    noun: "ledgers",
    items: ledgers.map((ledger) => ({ ref: ledger.name, item: ledger })),
    // Ledgers already in Tally are reused, never created again.
    alreadyInTally: async (pending) => {
      const names = await existing()
      return new Set(pending.filter((entry) => names.has(entry.ref.toLowerCase())).map((entry) => entry.ref))
    },
    confirm: async (sent) => {
      const names = await existing()
      return new Set(sent.filter((entry) => names.has(entry.ref.toLowerCase())).map((entry) => entry.ref))
    },
    build: (batch) => importMasters(push.company, batch),
  })
}

async function pushVouchers(push: Push, list: readonly Voucher[]) {
  const posted = async (batch: readonly { readonly item: Voucher }[]) => {
    if (batch.length === 0) return new Set<string>()
    const dates = batch.map((entry) => entry.item.date).sort()
    const found = await vouchers(push.settings, push.company, dates[0], dates[dates.length - 1], push.signal)
    return new Set(found.flatMap((voucher) => (voucher.ref ? [voucher.ref] : [])))
  }
  return pushBatch(push, {
    kind: "vouchers",
    noun: "vouchers",
    items: list.map((voucher) => ({ ref: voucher.ref, item: voucher })),
    // Only vouchers sent without a confirmed reply need a look in Tally: the log already knows the rest.
    alreadyInTally: (pending, unconfirmed) => posted(pending.filter((entry) => unconfirmed.has(entry.ref))),
    confirm: posted,
    build: (batch) => importVouchers(push.company, batch),
  })
}

interface Item<T> {
  readonly ref: string
  readonly item: T
}

async function pushBatch<T>(
  push: Push,
  plan: {
    readonly kind: Kind
    readonly noun: string
    readonly items: readonly Item<T>[]
    readonly alreadyInTally: (pending: readonly Item<T>[], unconfirmed: ReadonlySet<string>) => Promise<ReadonlySet<string>>
    readonly confirm: (sent: readonly Item<T>[]) => Promise<ReadonlySet<string>>
    readonly build: (batch: readonly T[]) => string
  },
) {
  const directory = push.host.directory
  const log = await readLog(directory)
  const state = latest(log, plan.kind)
  const status = (ref: string) => state.get(ref)?.status
  const done = (ref: string) => status(ref) === "ok" || status(ref) === "exists"
  const waiting = plan.items.filter((entry) => !done(entry.ref) && (push.retry || status(entry.ref) !== "failed"))
  const unconfirmed = new Set(waiting.filter((entry) => status(entry.ref) === "sent").map((entry) => entry.ref))

  const present = waiting.length > 0 ? await plan.alreadyInTally(waiting, unconfirmed) : new Set<string>()
  const skipped = waiting.filter((entry) => present.has(entry.ref))
  const batchNumber = Math.max(0, ...log.map((entry) => entry.batch)) + 1
  await record(directory, skipped.map((entry) => ({ kind: plan.kind, ref: entry.ref, batch: batchNumber, status: unconfirmed.has(entry.ref) ? "ok" : "exists" })))

  const batch = waiting.filter((entry) => !present.has(entry.ref)).slice(0, push.settings.batchSize)
  if (batch.length === 0) return summary(directory, plan.kind, plan.noun, plan.items, skipped.length)

  const xmlFile = path.join(directory, "TBA/3-Tally", `${plan.kind}-batch-${String(batchNumber).padStart(3, "0")}.xml`)
  const xml = plan.build(batch.map((entry) => entry.item))
  await mkdir(path.dirname(xmlFile), { recursive: true })
  await Bun.write(xmlFile, xml)
  await record(directory, batch.map((entry) => ({ kind: plan.kind, ref: entry.ref, batch: batchNumber, status: "sent" })))

  const reply = await post(push.settings, xml, push.signal).catch(async (cause: unknown) => {
    await writeLogSheet(directory, await readLog(directory))
    throw new Error(
      `${cause instanceof Error ? cause.message : String(cause)}\nBatch ${batchNumber} (${batch.length} ${plan.noun}) was sent but Tally did not confirm it. Push again when Tally is ready: Tally is checked first, so nothing is posted twice. If live posting keeps failing, the user can import TBA/3-Tally/${path.basename(xmlFile)} in Tally (Import > Transactions or Masters).`,
    )
  })
  const result = importResult(reply)
  const clean = result.errors === 0 && result.exceptions === 0 && result.created + result.altered >= batch.length
  const confirmed = clean ? new Set(batch.map((entry) => entry.ref)) : await plan.confirm(batch)
  const reason = [...new Set(result.lineErrors)].join("; ") || "Tally did not accept it, and gave no reason."
  await record(
    directory,
    batch.map((entry) =>
      confirmed.has(entry.ref)
        ? { kind: plan.kind, ref: entry.ref, batch: batchNumber, status: "ok" }
        : { kind: plan.kind, ref: entry.ref, batch: batchNumber, status: "failed", reason },
    ),
  )
  await Bun.sleep(push.settings.pauseMs)

  const failed = batch.filter((entry) => !confirmed.has(entry.ref))
  return [
    `Batch ${batchNumber}: sent ${batch.length} ${plan.noun}, ${batch.length - failed.length} went into Tally.`,
    ...(failed.length > 0 ? [`Tally refused ${failed.map((entry) => entry.ref).join(", ")}: ${reason}`] : []),
    await summary(directory, plan.kind, plan.noun, plan.items, skipped.length),
  ].join("\n")
}

async function record(directory: string, entries: readonly Omit<Entry, "time">[]) {
  if (entries.length > 0) await appendLog(directory, entries)
}

async function summary(directory: string, kind: Kind, noun: string, items: readonly Item<unknown>[], skipped: number) {
  const log = await readLog(directory)
  await writeLogSheet(directory, log)
  const state = latest(log, kind)
  const count = (match: (status: Entry["status"] | undefined) => boolean) => items.filter((entry) => match(state.get(entry.ref)?.status)).length
  const inTally = count((status) => status === "ok" || status === "exists")
  const failed = items.filter((entry) => state.get(entry.ref)?.status === "failed")
  const left = items.length - inTally - failed.length
  return [
    ...(skipped > 0 ? [`${skipped} ${noun} were already in Tally and were skipped.`] : []),
    `Progress: ${inTally} of ${items.length} ${noun} are in Tally.`,
    ...(failed.length > 0
      ? [`${failed.length} failed and are held back: ${failed.map((entry) => `${entry.ref} (${state.get(entry.ref)?.reason})`).join("; ")}.`]
      : []),
    left > 0 ? `${left} still to send: call tally_push again.` : failed.length > 0 ? "Nothing else to send until the failed ones are fixed." : `All ${noun} are done.`,
  ].join("\n")
}

function compare(ours: readonly Voucher[], theirs: Awaited<ReturnType<typeof vouchers>>, from: string, to: string) {
  const posted = theirs.filter((voucher) => voucher.ref)
  const counts = new Map<string, number>()
  posted.forEach((voucher) => counts.set(voucher.ref!, (counts.get(voucher.ref!) ?? 0) + 1))
  const types = [...new Set([...ours.map((voucher) => voucher.type), ...posted.map((voucher) => voucher.type)])]
  const rows = types.map((type) => {
    const mine = ours.filter((voucher) => voucher.type === type)
    const tally = posted.filter((voucher) => voucher.type === type)
    const ourTotal = mine.reduce((sum, voucher) => sum + paise(voucher.lines.reduce((total, line) => total + line.debit, 0)), 0)
    const tallyTotal = tally.reduce((sum, voucher) => sum + paise(voucher.amount), 0)
    const match = mine.length === tally.length && ourTotal === tallyTotal
    return `| ${type} | ${mine.length} | ${rupees(ourTotal / 100)} | ${tally.length} | ${rupees(tallyTotal / 100)} | ${match ? "✔ match" : "✘ differs"} |`
  })
  const missing = ours.filter((voucher) => !counts.has(voucher.ref)).map((voucher) => voucher.ref)
  const twice = [...counts].filter(([, count]) => count > 1).map(([ref]) => ref)
  const others = theirs.length - posted.length
  return [
    `Period ${display(from)} to ${display(to)}.`,
    "| Type | Our count | Our total | Tally count | Tally total | Result |",
    "|---|---|---|---|---|---|",
    ...rows,
    missing.length > 0 ? `Not in Tally: ${missing.join(", ")}.` : "Every voucher is in Tally.",
    ...(twice.length > 0 ? [`Posted more than once in Tally: ${twice.join(", ")}.`] : []),
    ...(others > 0 ? [`Tally also has ${others} other voucher(s) in this period that TBA did not post.`] : []),
  ].join("\n")
}

function requireDate(input: string) {
  const date = tallyDate(input)
  if (!date) throw new Error(`"${input}" is not a valid date. Use DD-MM-YYYY.`)
  return date
}

/** YYYYMMDD to DD-MM-YYYY. */
function display(date: string) {
  return /^\d{8}$/.test(date) ? `${date.slice(6, 8)}-${date.slice(4, 6)}-${date.slice(0, 4)}` : date
}
