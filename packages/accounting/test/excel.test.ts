import { describe, expect, test } from "bun:test"
import path from "node:path"
import ExcelJS from "exceljs"
import { excelTools, readWorkbook } from "../src/excel"
import { call, folder, host, text } from "./fixture"

const tools = (directory: string) => {
  const fake = host(directory)
  const [write, read] = excelTools(fake.host)
  return { write, read, checks: fake.checks }
}

const voucherColumns = ["Ref", "Date", "Type", "Number", "Narration", "Ledger", "Debit", "Credit", "Source", "Doubtful", "Note"]

describe("excel_write and excel_read", () => {
  test("a sheet written is read back with the same rows, and the write was checked as an edit", async () => {
    await using dir = await folder()
    const { write, read, checks } = tools(dir.directory)
    await write.execute(
      {
        path: "TBA/4-Reports/Summary.xlsx",
        sheets: [{ name: "Summary", columns: ["Party", "Amount", "Doubtful"], rows: [["Raj Traders", 125000.5, null], ["Unknown UPI", 900, "Yes"]] }],
      },
      call,
    )
    expect(checks).toEqual([{ action: "edit", resources: ["TBA/4-Reports/Summary.xlsx"] }])

    const result = JSON.parse(text(await read.execute({ path: "TBA/4-Reports/Summary.xlsx" }, call)))
    expect(result.columns).toEqual(["Party", "Amount", "Doubtful"])
    expect(result.rows).toEqual([
      { Party: "Raj Traders", Amount: 125000.5, Doubtful: null },
      { Party: "Unknown UPI", Amount: 900, Doubtful: "Yes" },
    ])

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(path.join(dir.directory, "TBA/4-Reports/Summary.xlsx"))
    const sheet = workbook.getWorksheet("Summary")!
    expect((sheet.getRow(3).getCell(1).fill as ExcelJS.FillPattern).fgColor?.argb).toBe("FFFFFF99")
    expect(sheet.getRow(2).getCell(1).fill).toBeUndefined()
  })

  test("a voucher review file that does not balance is written but its problems are listed", async () => {
    await using dir = await folder()
    const { write } = tools(dir.directory)
    const result = await write.execute(
      {
        path: "TBA/2-Review/Vouchers.xlsx",
        sheets: [
          {
            name: "Vouchers",
            columns: voucherColumns,
            rows: [
              ["V-1", "01-04-2025", "Payment", "", "Rent", "Rent", 10000, 0, "HDFC.pdf p1", null, null],
              ["V-1", "01-04-2025", "Payment", "", "Rent", "HDFC Bank", 0, 9000, "HDFC.pdf p1", null, null],
            ],
          },
        ],
      },
      call,
    )
    expect(text(result)).toContain("V-1: debit ₹10,000.00 does not equal credit ₹9,000.00.")
  })

  test("a review file with the wrong columns is refused", async () => {
    await using dir = await folder()
    const { write } = tools(dir.directory)
    const attempt = write.execute(
      { path: "TBA/2-Review/Ledgers.xlsx", sheets: [{ name: "Ledgers", columns: ["Name"], rows: [["Rent"]] }] },
      call,
    )
    await expect(attempt).rejects.toThrow("must have exactly these columns")
  })

  test("paths outside the folder or outside TBA/ are refused", async () => {
    await using dir = await folder()
    const { write, read } = tools(dir.directory)
    const sheets = [{ name: "S", columns: ["A"], rows: [[1]] }]
    await expect(write.execute({ path: "../escape.xlsx", sheets }, call)).rejects.toThrow("not inside the opened folder")
    await expect(write.execute({ path: "Bank.xlsx", sheets }, call)).rejects.toThrow("outside TBA/")
    await expect(read.execute({ path: "../../secret.xlsx" }, call)).rejects.toThrow("not inside the opened folder")
  })

  test("dates, formulas and rich text the user typed in Excel are read as plain values", async () => {
    await using dir = await folder()
    const file = path.join(dir.directory, "edited.xlsx")
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet("Vouchers")
    sheet.addRow(["Date", "Debit", "Narration"])
    sheet.addRow([new Date(Date.UTC(2025, 3, 15)), { formula: "100+50", result: 150 }, { richText: [{ text: "Paid " }, { text: "rent" }] }])
    await workbook.xlsx.writeFile(file)
    const [read] = await readWorkbook(file)
    expect(read.rows).toEqual([{ Date: "2025-04-15", Debit: 150, Narration: "Paid rent" }])
  })
})
