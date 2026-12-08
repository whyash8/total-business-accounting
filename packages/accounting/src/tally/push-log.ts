// The push log: one line per voucher or ledger per event, appended so a crash never loses what was already sent.
// The latest line for a reference is its state. It is what makes resume and "never post twice" possible.
import { appendFile, mkdir } from "node:fs/promises"
import path from "node:path"
import { Schema } from "effect"
import { writeWorkbook } from "../excel.js"

export type Kind = "masters" | "vouchers"
/** sent: on its way, outcome unknown. ok: in Tally. exists: was already in Tally. failed: Tally refused it. */
export type Status = "sent" | "ok" | "exists" | "failed"

export interface Entry {
  readonly time: string
  readonly kind: Kind
  readonly ref: string
  readonly batch: number
  readonly status: Status
  readonly reason?: string
}

export const logFiles = {
  lines: "TBA/3-Tally/push-log.jsonl",
  sheet: "TBA/3-Tally/Push-Log.xlsx",
}

export async function readLog(directory: string) {
  const file = Bun.file(path.join(directory, logFiles.lines))
  if (!(await file.exists())) return []
  return (await file.text())
    .split("\n")
    .filter((line) => line.trim() !== "")
    .flatMap((line): Entry[] => {
      // A line cut short by a crash mid-write is ignored: its reference stays unconfirmed and is checked again.
      const entry = Schema.decodeUnknownOption(EntryJson)(line)
      return entry._tag === "Some" ? [entry.value] : []
    })
}

export async function appendLog(directory: string, entries: readonly Omit<Entry, "time">[]) {
  const file = path.join(directory, logFiles.lines)
  await mkdir(path.dirname(file), { recursive: true })
  const time = new Date().toISOString()
  await appendFile(file, entries.map((entry) => JSON.stringify({ time, ...entry }) + "\n").join(""))
}

/** The latest state of every reference of one kind. */
export function latest(log: readonly Entry[], kind: Kind) {
  return new Map(log.filter((entry) => entry.kind === kind).map((entry) => [entry.ref, entry]))
}

/** Rewrites the readable Excel copy of the log: one row per reference, its latest state. */
export async function writeLogSheet(directory: string, log: readonly Entry[]) {
  const rows = (["masters", "vouchers"] as const).flatMap((kind) =>
    [...latest(log, kind).values()].map((entry) => [
      entry.time,
      kind === "masters" ? "Ledger" : "Voucher",
      entry.ref,
      entry.batch,
      label[entry.status],
      entry.reason ?? null,
    ]),
  )
  await writeWorkbook(path.join(directory, logFiles.sheet), [
    { name: "Push log", columns: ["Time", "What", "Reference", "Batch", "Status", "Reason"], rows },
  ])
}

const label: Record<Status, string> = {
  sent: "Sent, not confirmed",
  ok: "In Tally",
  exists: "Already in Tally",
  failed: "Failed",
}


const EntryJson = Schema.fromJsonString(
  Schema.Struct({
    time: Schema.String,
    kind: Schema.Literals(["masters", "vouchers"]),
    ref: Schema.String,
    batch: Schema.Number,
    status: Schema.Literals(["sent", "ok", "exists", "failed"]),
    reason: Schema.optional(Schema.String),
  }),
)
