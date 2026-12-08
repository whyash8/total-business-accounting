// The fixed layout of the two review files the user approves before anything goes to Tally.
// excel_write checks drafts against it and tally_push reads the approved files through it.

export const ledgerColumns = ["Name", "Group", "GSTIN", "State", "Opening", "Doubtful", "Note", "Source"]
export const voucherColumns = [
  "Ref",
  "Date",
  "Type",
  "Number",
  "Narration",
  "Ledger",
  "Debit",
  "Credit",
  "Source",
  "Doubtful",
  "Note",
]
export const voucherTypes = ["Payment", "Receipt", "Contra", "Journal", "Sales", "Purchase"]

export const reviewFiles = {
  ledgers: "TBA/2-Review/Ledgers.xlsx",
  vouchers: "TBA/2-Review/Vouchers.xlsx",
}

export type Cell = string | number | boolean | null
export type Row = Record<string, Cell>

export interface Ledger {
  readonly name: string
  readonly group: string
  readonly gstin: string
  readonly state: string
  /** Opening balance in rupees: positive is debit, negative is credit. */
  readonly opening: number
}

export interface VoucherLine {
  readonly ledger: string
  readonly debit: number
  readonly credit: number
}

export interface Voucher {
  /** Our own unique reference: it keeps a voucher from being posted twice. */
  readonly ref: string
  /** YYYYMMDD, the form Tally reads. */
  readonly date: string
  readonly type: string
  readonly number: string
  readonly narration: string
  readonly source: string
  readonly lines: readonly VoucherLine[]
}

export function loadLedgers(rows: readonly Row[]) {
  const problems: string[] = []
  const seen = new Set<string>()
  const ledgers = rows.flatMap((row, index): Ledger[] => {
    const at = `Row ${index + 2}`
    const name = text(row.Name)
    if (!name) return blank(row) ? [] : (problems.push(`${at}: the ledger has no name.`), [])
    if (seen.has(name.toLowerCase())) problems.push(`${at}: "${name}" appears twice.`)
    seen.add(name.toLowerCase())
    if (!text(row.Group)) problems.push(`${at}: "${name}" has no group.`)
    if (doubtful(row.Doubtful)) problems.push(`${at}: "${name}" is still marked doubtful.`)
    const opening = amount(row.Opening)
    if (opening === undefined) problems.push(`${at}: the opening balance of "${name}" is not a number.`)
    return [{ name, group: text(row.Group), gstin: text(row.GSTIN), state: text(row.State), opening: opening ?? 0 }]
  })
  return { ledgers, problems }
}

export function loadVouchers(rows: readonly Row[]) {
  const problems: string[] = []
  const groups = new Map<string, { row: Row; at: number }[]>()
  rows.forEach((row, index) => {
    if (blank(row)) return
    const ref = text(row.Ref)
    if (!ref) return problems.push(`Row ${index + 2}: the line has no Ref.`)
    groups.set(ref, [...(groups.get(ref) ?? []), { row, at: index + 2 }])
  })

  const vouchers = [...groups].flatMap(([ref, lines]): Voucher[] => {
    const first = lines[0].row
    const before = problems.length
    const date = tallyDate(first.Date)
    if (!date) problems.push(`${ref}: the date "${text(first.Date)}" is not a valid date.`)
    const type = voucherTypes.find((item) => item.toLowerCase() === text(first.Type).toLowerCase())
    if (!type) problems.push(`${ref}: "${text(first.Type)}" is not a voucher type (${voucherTypes.join(", ")}).`)
    if (lines.length < 2) problems.push(`${ref}: a voucher needs at least two lines.`)
    if (lines.some((line) => doubtful(line.row.Doubtful))) problems.push(`${ref}: still marked doubtful.`)
    const parsed = lines.map(({ row, at }) => {
      const debit = amount(row.Debit)
      const credit = amount(row.Credit)
      if (!text(row.Ledger)) problems.push(`${ref} (row ${at}): no ledger.`)
      if (debit === undefined || credit === undefined || debit < 0 || credit < 0)
        problems.push(`${ref} (row ${at}): debit and credit must be positive numbers.`)
      else if ((debit > 0) === (credit > 0)) problems.push(`${ref} (row ${at}): put an amount in either Debit or Credit.`)
      return { ledger: text(row.Ledger), debit: debit ?? 0, credit: credit ?? 0 }
    })
    const debit = paise(parsed.reduce((sum, line) => sum + line.debit, 0))
    const credit = paise(parsed.reduce((sum, line) => sum + line.credit, 0))
    if (debit !== credit) problems.push(`${ref}: debit ${rupees(debit / 100)} does not equal credit ${rupees(credit / 100)}.`)
    if (problems.length > before) return []
    return [
      {
        ref,
        date: date!,
        type: type!,
        number: text(first.Number),
        narration: text(first.Narration),
        source: text(first.Source),
        lines: parsed,
      },
    ]
  })
  return { vouchers, problems }
}

/** Formats rupees the Indian way: ₹1,25,000.00. */
export function rupees(value: number) {
  return "₹" + value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function paise(value: number) {
  return Math.round(value * 100)
}

export function text(value: Cell | undefined) {
  if (value === null || value === undefined) return ""
  return String(value).trim()
}

function blank(row: Row) {
  return Object.values(row).every((value) => text(value) === "")
}

function doubtful(value: Cell | undefined) {
  const flag = text(value).toLowerCase()
  return flag !== "" && flag !== "no" && flag !== "n" && flag !== "false"
}

/** Reads an amount typed as a number or as text such as "₹1,25,000.50". Blank is zero. */
function amount(value: Cell | undefined) {
  if (typeof value === "number") return value
  const cleaned = text(value).replace(/[₹,\s]/g, "")
  if (cleaned === "") return 0
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : undefined
}

/** Accepts DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY and YYYY-MM-DD; returns Tally's YYYYMMDD. */
export function tallyDate(value: Cell | undefined) {
  const raw = text(value)
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  const indian = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)
  const parts = iso ? [iso[1], iso[2], iso[3]] : indian ? [indian[3], indian[2], indian[1]] : undefined
  if (!parts) return undefined
  const [year, month, day] = parts.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined
  return `${year}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`
}
