import { mkdir } from "node:fs/promises"
import path from "node:path"
import ExcelJS from "exceljs"
import { Schema } from "effect"
import type { Info } from "@opencode/plugin/promise/tool"
import { authorize, defineTool, inFolder, type Host } from "./folder.js"
import { ledgerColumns, loadLedgers, loadVouchers, reviewFiles, voucherColumns, type Cell, type Row } from "./review.js"

export interface Sheet {
  readonly name: string
  readonly columns: readonly string[]
  readonly rows: readonly (readonly Cell[])[]
}

const CellSchema = Schema.Union([Schema.String, Schema.Number, Schema.Boolean, Schema.Null])

export function excelTools(host: Host): Info[] {
  return [
    defineTool({
      name: "excel_write",
      description: [
        "Write an Excel (.xlsx) file inside the TBA folder: review sheets, ledger and voucher lists, reports.",
        "Each sheet has column names and rows (one array of cell values per row, in column order).",
        "Rows with anything in a 'Doubtful' column are filled yellow. Amount columns get Indian number format.",
        `${reviewFiles.ledgers} must use the columns ${ledgerColumns.join(", ")}.`,
        `${reviewFiles.vouchers} must use the columns ${voucherColumns.join(", ")} (one row per voucher line).`,
        "Writing a review file also checks it and lists any problem, such as a voucher that does not balance.",
      ].join(" "),
      input: Schema.Struct({
        path: Schema.String.annotate({ description: "Path inside the opened folder, e.g. TBA/2-Review/Vouchers.xlsx" }),
        sheets: Schema.Array(
          Schema.Struct({
            name: Schema.String,
            columns: Schema.Array(Schema.String),
            rows: Schema.Array(Schema.Array(CellSchema)),
          }),
        ),
      }),
      options: { codemode: false, permission: "edit" },
      execute: async (input, tool) => {
        const file = inFolder(host.directory, input.path)
        if (!file.relative.toLowerCase().endsWith(".xlsx")) throw new Error("The file name must end in .xlsx.")
        const problems = checkReviewFile(file.relative, input.sheets)
        await authorize(host, tool, "edit", [file.relative])
        await writeWorkbook(file.absolute, input.sheets)
        const summary = input.sheets
          .map((sheet) => `${sheet.name} (${sheet.rows.length} rows, ${doubtfulRows(sheet).length} doubtful)`)
          .join(", ")
        const content = [`Wrote ${file.relative}: ${summary}.`, ...problemList(problems)].join("\n")
        return { content, metadata: { path: file.relative, problems: problems.length } }
      },
    }),
    defineTool({
      name: "excel_read",
      description:
        "Read an Excel (.xlsx) file inside the opened folder and return its rows, keyed by column name. Use it to see the user's corrections to the review files. Large sheets come in pages: pass offset to read further.",
      input: Schema.Struct({
        path: Schema.String,
        sheet: Schema.optional(Schema.String).annotate({ description: "Sheet name; the first sheet if left out" }),
        offset: Schema.optional(Schema.Number).annotate({ description: "First row to return, counted from 0" }),
        limit: Schema.optional(Schema.Number).annotate({ description: "Most rows to return (default 300)" }),
      }),
      options: { codemode: false },
      execute: async (input) => {
        const file = inFolder(host.directory, input.path)
        const sheets = await readWorkbook(file.absolute)
        const sheet = input.sheet ? sheets.find((item) => item.name === input.sheet) : sheets[0]
        if (!sheet) throw new Error(`${file.relative} has no sheet named "${input.sheet}". Sheets: ${sheets.map((item) => item.name).join(", ")}.`)
        const offset = input.offset ?? 0
        const rows = sheet.rows.slice(offset, offset + (input.limit ?? 300))
        const more = offset + rows.length < sheet.rows.length
        const output = {
          sheet: sheet.name,
          sheets: sheets.map((item) => item.name),
          columns: sheet.columns,
          total: sheet.rows.length,
          offset,
          rows,
          ...(more ? { next_offset: offset + rows.length } : {}),
        }
        return { content: JSON.stringify(output) }
      },
    }),
  ]
}

const amountColumn = /debit|credit|amount|opening|closing|balance|total|value|tax|cgst|sgst|igst|cess|tds/i
// Indian grouping: 1,25,000.00 and 1,25,00,000.00.
const rupeeFormat = '[>=10000000]##\\,##\\,##\\,##0.00;[>=100000]##\\,##\\,##0.00;##,##0.00'

export async function writeWorkbook(file: string, sheets: readonly Sheet[]) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = "Total Business Accounting"
  sheets.forEach((sheet) => {
    const worksheet = workbook.addWorksheet(sheet.name.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] })
    worksheet.addRow([...sheet.columns]).font = { bold: true }
    const highlighted = new Set(doubtfulRows(sheet))
    sheet.rows.forEach((row, index) => {
      const added = worksheet.addRow([...row])
      if (highlighted.has(index))
        added.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF99" } }
    })
    sheet.columns.forEach((name, index) => {
      const column = worksheet.getColumn(index + 1)
      if (amountColumn.test(name)) column.numFmt = rupeeFormat
      const longest = Math.max(name.length, ...sheet.rows.map((row) => String(row[index] ?? "").length))
      column.width = Math.min(Math.max(longest + 2, 8), 50)
    })
    if (sheet.columns.length > 0)
      worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columns.length } }
  })
  await mkdir(path.dirname(file), { recursive: true })
  await Bun.write(file, await workbook.xlsx.writeBuffer())
}

export async function readWorkbook(file: string) {
  if (!(await Bun.file(file).exists())) throw new Error(`${path.basename(file)} does not exist yet.`)
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await Bun.file(file).arrayBuffer())
  return workbook.worksheets.map((worksheet) => {
    const columns = (worksheet.getRow(1).values as ExcelJS.CellValue[]).slice(1).map((value) => String(plain(value) ?? ""))
    const rows: Row[] = []
    worksheet.eachRow((row, number) => {
      if (number === 1) return
      rows.push(Object.fromEntries(columns.map((name, index) => [name, plain(row.getCell(index + 1).value)])))
    })
    return { name: worksheet.name, columns, rows }
  })
}

/** Reads a review file the user approved: the rows of its first sheet. */
export async function readReviewRows(file: string) {
  return (await readWorkbook(file))[0]?.rows ?? []
}

/** Turns what exceljs gives for a cell (dates, formulas, rich text, links) into a plain value. */
function plain(value: ExcelJS.CellValue): Cell {
  if (value === null || value === undefined) return null
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value !== "object") return value
  if ("result" in value) return plain(value.result as ExcelJS.CellValue)
  if ("richText" in value) return value.richText.map((part) => part.text).join("")
  if ("text" in value) return String(value.text)
  return null
}

function doubtfulRows(sheet: Sheet) {
  const column = sheet.columns.findIndex((name) => name.toLowerCase() === "doubtful")
  if (column === -1) return []
  return sheet.rows.flatMap((row, index) => {
    const flag = String(row[column] ?? "").trim().toLowerCase()
    return flag !== "" && flag !== "no" ? [index] : []
  })
}

/** Checks a review draft against the fixed layout. Doubtful entries are expected in a draft, so they are not listed. */
function checkReviewFile(relative: string, sheets: readonly Sheet[]) {
  const kind = Object.entries(reviewFiles).find(([, file]) => file.toLowerCase() === relative.toLowerCase())?.[0]
  if (!kind) return []
  const expected = kind === "ledgers" ? ledgerColumns : voucherColumns
  const sheet = sheets[0]
  if (!sheet || sheet.columns.join("|") !== expected.join("|"))
    throw new Error(`${relative} must have exactly these columns, in order: ${expected.join(", ")}.`)
  const rows = sheet.rows.map((row) => Object.fromEntries(sheet.columns.map((name, index) => [name, row[index] ?? null])))
  const result = kind === "ledgers" ? loadLedgers(rows) : loadVouchers(rows)
  return result.problems.filter((problem) => !/doubtful/.test(problem))
}

export function problemList(problems: readonly string[]) {
  if (problems.length === 0) return []
  const shown = problems.slice(0, 50)
  return [
    `${problems.length} problem(s) to fix:`,
    ...shown.map((problem) => `- ${problem}`),
    ...(problems.length > shown.length ? [`… and ${problems.length - shown.length} more.`] : []),
  ]
}
