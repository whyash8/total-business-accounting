import { describe, expect, test } from "bun:test"
import { loadLedgers, loadVouchers, rupees, tallyDate } from "../src/review"

const line = (ref: string, ledger: string, debit: number, credit: number, extra: Record<string, string | null> = {}) => ({
  Ref: ref,
  Date: "15-04-2025",
  Type: "Payment",
  Number: "",
  Narration: "Rent for April",
  Ledger: ledger,
  Debit: debit,
  Credit: credit,
  Source: "HDFC Apr-25.pdf p2",
  Doubtful: null,
  Note: null,
  ...extra,
})

describe("review files", () => {
  test("balanced vouchers load in Tally's shape", () => {
    const result = loadVouchers([line("V-1", "Rent", 25000, 0), line("V-1", "HDFC Bank", 0, 25000)])
    expect(result.problems).toEqual([])
    expect(result.vouchers).toEqual([
      {
        ref: "V-1",
        date: "20250415",
        type: "Payment",
        number: "",
        narration: "Rent for April",
        source: "HDFC Apr-25.pdf p2",
        lines: [
          { ledger: "Rent", debit: 25000, credit: 0 },
          { ledger: "HDFC Bank", debit: 0, credit: 25000 },
        ],
      },
    ])
  })

  test("each problem is named, and a voucher with a problem is left out", () => {
    const result = loadVouchers([
      line("V-1", "Rent", 100, 0),
      line("V-1", "HDFC Bank", 0, 90),
      line("V-2", "Raj Traders", 500, 0, { Doubtful: "Yes" }),
      line("V-2", "HDFC Bank", 0, 500),
      line("V-3", "Rent", 100, 0, { Type: "Bill" }),
      line("V-3", "HDFC Bank", 0, 100),
      line("V-4", "Rent", 100, 0, { Date: "31-02-2025" }),
      line("V-4", "HDFC Bank", 0, 100),
      line("V-5", "Salary", 100, 0),
      line("V-5", "HDFC Bank", 0, 100),
    ])
    expect(result.vouchers.map((voucher) => voucher.ref)).toEqual(["V-5"])
    expect(result.problems).toEqual([
      "V-1: debit ₹100.00 does not equal credit ₹90.00.",
      "V-2: still marked doubtful.",
      'V-3: "Bill" is not a voucher type (Payment, Receipt, Contra, Journal, Sales, Purchase).',
      'V-4: the date "31-02-2025" is not a valid date.',
    ])
  })

  test("amounts typed as text with ₹ and commas are read, and paise round correctly", () => {
    const result = loadVouchers([
      { ...line("V-1", "Purchase", 0, 0), Debit: "₹1,00,000.10" },
      line("V-1", "GST", 0.2, 0),
      line("V-1", "Raj Traders", 0, 100000.3),
    ])
    expect(result.problems).toEqual([])
  })

  test("ledgers need a name and group, once each", () => {
    const result = loadLedgers([
      { Name: "Raj Traders", Group: "Sundry Creditors", GSTIN: "", State: "Maharashtra", Opening: -5000, Doubtful: null, Note: null, Source: null },
      { Name: "raj traders", Group: "Sundry Creditors", GSTIN: "", State: "", Opening: 0, Doubtful: null, Note: null, Source: null },
      { Name: "Rent", Group: "", GSTIN: "", State: "", Opening: 0, Doubtful: null, Note: null, Source: null },
    ])
    expect(result.problems).toEqual(['Row 3: "raj traders" appears twice.', 'Row 4: "Rent" has no group.'])
    expect(result.ledgers[0]).toEqual({ name: "Raj Traders", group: "Sundry Creditors", gstin: "", state: "Maharashtra", opening: -5000 })
  })

  test("dates and rupees", () => {
    expect(tallyDate("2025-04-01")).toBe("20250401")
    expect(tallyDate("1/4/2025")).toBe("20250401")
    expect(tallyDate("29-02-2025")).toBeUndefined()
    expect(rupees(12500000)).toBe("₹1,25,00,000.00")
  })
})
