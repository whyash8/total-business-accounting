import { describe, expect, test } from "bun:test"
import path from "node:path"
import { writeWorkbook } from "../src/excel"
import { ledgerColumns, voucherColumns, type Cell } from "../src/review"
import { tallyTools } from "../src/tally/tools"
import { readLog } from "../src/tally/push-log"
import { fakeTally } from "./fake-tally"
import { call, folder, host, text } from "./fixture"

const company = "ABC Traders 25-26"

function tools(directory: string, url: string, options: { readonly deny?: readonly string[] } = {}) {
  const fake = host(directory, options)
  const [check, ledgers, push, verify] = tallyTools(fake.host, { url, batchSize: 25, pauseMs: 0, timeoutMs: 5000 })
  return { check, ledgers, push, verify, checks: fake.checks }
}

/** A balanced two-line payment voucher, one row per line as in Vouchers.xlsx. */
function payment(ref: string, day: number, amount: number, ledger = "Rent", doubtful: Cell = null): Cell[][] {
  const date = `${String(day).padStart(2, "0")}-04-2025`
  return [
    [ref, date, "Payment", "", `Rent ${ref}`, ledger, amount, 0, "HDFC Apr-25.pdf p1", doubtful, null],
    [ref, date, "Payment", "", `Rent ${ref}`, "HDFC Bank", 0, amount, "HDFC Apr-25.pdf p1", null, null],
  ]
}

function writeVouchers(directory: string, rows: Cell[][]) {
  return writeWorkbook(path.join(directory, "TBA/2-Review/Vouchers.xlsx"), [{ name: "Vouchers", columns: voucherColumns, rows }])
}

const sixty = () => Array.from({ length: 60 }, (_, index) => payment(`V-${index + 1}`, (index % 28) + 1, 1000 + index)).flat()

describe("tally_check", () => {
  test("lists the loaded companies", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    const result = text(await tools(dir.directory, tally.url).check.execute({}, call))
    expect(result).toContain("Tally is open. Companies loaded:\n- ABC Traders 25-26 (books from 01-04-2025)")
  })

  test("says so when no company is loaded", async () => {
    await using dir = await folder()
    using tally = fakeTally({ company: "" })
    expect(text(await tools(dir.directory, tally.url).check.execute({}, call))).toContain("no company is loaded")
  })

  test("explains in plain words when Tally is not running", async () => {
    await using dir = await folder()
    const closed = (() => {
      using tally = fakeTally()
      return tally.url
    })()
    await expect(tools(dir.directory, closed).check.execute({}, call)).rejects.toThrow("Tally is not running")
  })

  test("names the company Tally could not find", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await expect(tools(dir.directory, tally.url).ledgers.execute({ company: "Wrong Co" }, call)).rejects.toThrow(
      "Tally says: Could not set 'SVCurrentCompany' to 'Wrong Co'",
    )
  })
})

describe("tally_push", () => {
  test("masters: ledgers already in Tally are skipped, the rest are created", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await writeWorkbook(path.join(dir.directory, "TBA/2-Review/Ledgers.xlsx"), [
      {
        name: "Ledgers",
        columns: ledgerColumns,
        rows: [
          ["Rent", "Indirect Expenses", "", "", 0, null, null, null],
          ["Raj Traders", "Sundry Creditors", "27ABCDE1234F1Z5", "Maharashtra", -5000, null, null, "Bill-001.pdf p1"],
          ["Bank Charges", "Indirect Expenses", "", "", 0, null, null, null],
        ],
      },
    ])
    const { push } = tools(dir.directory, tally.url)
    const first = text(await push.execute({ company, kind: "masters" }, call))
    expect(first).toContain("1 ledgers were already in Tally and were skipped.")
    expect(first).toContain("Progress: 3 of 3 ledgers are in Tally.")
    expect(tally.state.imports).toEqual([2])
    expect(tally.state.ledgers.has("raj traders")).toBe(true)
    expect(text(await push.execute({ company, kind: "masters" }, call))).toContain("All ledgers are done.")
    expect(tally.state.imports).toEqual([2])
  })

  test("vouchers go in small batches, one batch per call, until all are done", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await writeVouchers(dir.directory, sixty())
    const { push } = tools(dir.directory, tally.url)
    expect(text(await push.execute({ company, kind: "vouchers" }, call))).toContain("Progress: 25 of 60 vouchers are in Tally.\n35 still to send")
    await push.execute({ company, kind: "vouchers" }, call)
    expect(text(await push.execute({ company, kind: "vouchers" }, call))).toContain("All vouchers are done.")
    expect(tally.state.imports).toEqual([25, 25, 10])
    expect(tally.state.vouchers).toHaveLength(60)
    expect(tally.state.vouchers[0]).toEqual({ date: "20250401", type: "Payment", narration: "Rent V-1 [TBA:V-1]", amount: 1000 })
    expect(await Bun.file(path.join(dir.directory, "TBA/3-Tally/vouchers-batch-003.xml")).exists()).toBe(true)
    expect(await Bun.file(path.join(dir.directory, "TBA/3-Tally/Push-Log.xlsx")).exists()).toBe(true)
  })

  test("after a lost reply, pushing again checks Tally and never posts a voucher twice", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    tally.state.loseReplyOf = 1
    await writeVouchers(dir.directory, sixty())
    const { push } = tools(dir.directory, tally.url)
    await expect(push.execute({ company, kind: "vouchers" }, call)).rejects.toThrow("nothing is posted twice")
    expect(tally.state.vouchers).toHaveLength(25)

    const resumed = text(await push.execute({ company, kind: "vouchers" }, call))
    expect(resumed).toContain("25 vouchers were already in Tally and were skipped.")
    await push.execute({ company, kind: "vouchers" }, call)
    expect(tally.state.imports).toEqual([25, 25, 10])
    const refs = tally.state.vouchers.map((voucher) => voucher.narration)
    expect(new Set(refs).size).toBe(60)
  })

  test("a voucher Tally refuses is reported in plain words, held back, and retried alone once fixed", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await writeVouchers(dir.directory, [...payment("V-1", 1, 500), ...payment("V-2", 2, 700, "Ghost Ledger"), ...payment("V-3", 3, 900)])
    const { push } = tools(dir.directory, tally.url)
    const first = text(await push.execute({ company, kind: "vouchers" }, call))
    expect(first).toContain("Tally refused V-2: Ledger 'Ghost Ledger' does not exist!")
    expect(first).toContain("Nothing else to send until the failed ones are fixed.")
    expect(tally.state.vouchers).toHaveLength(2)

    expect(text(await push.execute({ company, kind: "vouchers" }, call))).toContain("1 failed and are held back")
    expect(tally.state.imports).toEqual([3])

    tally.state.ledgers.set("ghost ledger", "Ghost Ledger")
    expect(text(await push.execute({ company, kind: "vouchers", retry_failed: true }, call))).toContain("All vouchers are done.")
    expect(tally.state.imports).toEqual([3, 1])
    expect((await readLog(dir.directory)).filter((entry) => entry.ref === "V-2").map((entry) => entry.status)).toEqual([
      "sent",
      "failed",
      "sent",
      "ok",
    ])
  })

  test("a review file with doubtful entries is refused before anything is sent", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await writeVouchers(dir.directory, [...payment("V-1", 1, 500, "Rent", "Yes")])
    const { push, checks } = tools(dir.directory, tally.url)
    await expect(push.execute({ company, kind: "vouchers" }, call)).rejects.toThrow("V-1: still marked doubtful.")
    expect(checks).toEqual([])
    expect(tally.state.imports).toEqual([])
  })

  test("nothing is sent when the user declines", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await writeVouchers(dir.directory, payment("V-1", 1, 500))
    const { push, checks } = tools(dir.directory, tally.url, { deny: ["tally_push"] })
    await expect(push.execute({ company, kind: "vouchers" }, call)).rejects.toThrow("declined")
    expect(checks).toEqual([{ action: "tally_push", resources: [company] }])
    expect(tally.state.imports).toEqual([])
  })
})

describe("tally_verify", () => {
  test("finds vouchers missing from Tally or posted twice", async () => {
    await using dir = await folder()
    using tally = fakeTally()
    await writeVouchers(dir.directory, [...payment("V-1", 1, 500), ...payment("V-2", 2, 700), ...payment("V-3", 3, 900)])
    const { push, verify } = tools(dir.directory, tally.url)
    await push.execute({ company, kind: "vouchers" }, call)
    expect(text(await verify.execute({ company }, call))).toContain("| Payment | 3 | ₹2,100.00 | 3 | ₹2,100.00 | ✔ match |")

    const [, second, third] = tally.state.vouchers
    tally.state.vouchers.splice(1, 1)
    tally.state.vouchers.push(third)
    const result = text(await verify.execute({ company, from: "01-04-2025", to: "30-04-2025" }, call))
    expect(second.narration).toContain("[TBA:V-2]")
    expect(result).toContain("| Payment | 3 | ₹2,100.00 | 3 | ₹2,300.00 | ✘ differs |")
    expect(result).toContain("Not in Tally: V-2.")
    expect(result).toContain("Posted more than once in Tally: V-3.")
  })
})
