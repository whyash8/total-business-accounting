import { describe, expect, test } from "bun:test"
import path from "node:path"
import { pdfTools } from "../src/pdf"
import { call, folder, host, text } from "./fixture"

/** A minimal PDF: each page is a list of [x, y, text] cells in Helvetica 10pt. An empty page stands for a scan. */
function makePdf(pages: readonly (readonly [number, number, string][])[]) {
  const objects: string[] = []
  const add = (body: string) => objects.push(body) // object number = index + 1
  add("<< /Type /Catalog /Pages 2 0 R >>")
  add("") // pages, filled below
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
  const kids = pages.map((cells) => {
    const stream = cells.map(([x, y, value]) => `BT /F1 10 Tf 1 0 0 1 ${x} ${y} Tm (${value}) Tj ET`).join("\n")
    add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${objects.length} 0 R >>`)
    return `${objects.length} 0 R`
  })
  objects[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>`
  const offsets: number[] = []
  const body = objects.reduce((out, object, index) => {
    offsets.push(out.length)
    return out + `${index + 1} 0 obj\n${object}\nendobj\n`
  }, "%PDF-1.4\n")
  const xref = ["xref", `0 ${objects.length + 1}`, "0000000000 65535 f ", ...offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n `)].join("\n")
  return `${body}${xref}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF\n`
}

const statement = makePdf([
  [
    [50, 800, "HDFC BANK STATEMENT APRIL 2025"],
    [50, 760, "01/04/2025"],
    [150, 760, "UPI-RAJ TRADERS"],
    [400, 760, "5,000.00"],
    [520, 760, "45,000.00"],
    [50, 740, "02/04/2025"],
    [150, 740, "NEFT-ABC LTD"],
    [450, 740, "12,000.00"],
    [520, 740, "57,000.00"],
  ],
  [[50, 800, "Closing balance 57,000.00 as on 30/04/2025"]],
  [],
])

describe("pdf_text", () => {
  test("rebuilds statement lines with columns, and flags pages without text", async () => {
    await using dir = await folder()
    await Bun.write(path.join(dir.directory, "HDFC Apr-25.pdf"), statement)
    const [tool] = pdfTools(host(dir.directory).host)
    const result = text(await tool.execute({ path: "HDFC Apr-25.pdf" }, call))
    expect(result).toContain("HDFC Apr-25.pdf: pages 1-3 of 3.")
    expect(result).toContain("--- Page 1 ---\nHDFC BANK STATEMENT APRIL 2025\n01/04/2025 | UPI-RAJ TRADERS | 5,000.00 | 45,000.00")
    expect(result).toContain("02/04/2025 | NEFT-ABC LTD | 12,000.00 | 57,000.00")
    expect(result).toContain("Page(s) 3 have no text: probably scanned.")
  })

  test("reads a page range and says where to continue", async () => {
    await using dir = await folder()
    await Bun.write(path.join(dir.directory, "s.pdf"), statement)
    const [tool] = pdfTools(host(dir.directory).host)
    const result = text(await tool.execute({ path: "s.pdf", from_page: 2, pages: 1 }, call))
    expect(result).toContain("--- Page 2 ---\nClosing balance 57,000.00 as on 30/04/2025")
    expect(result).not.toContain("Page 1")
    expect(result).toContain("call again with from_page 3")
  })

  test("a file that is not a PDF, or is outside the folder, is refused", async () => {
    await using dir = await folder()
    await Bun.write(path.join(dir.directory, "bad.pdf"), "not a pdf")
    const [tool] = pdfTools(host(dir.directory).host)
    await expect(tool.execute({ path: "bad.pdf" }, call)).rejects.toThrow("bad.pdf could not be opened")
    await expect(tool.execute({ path: "../other.pdf" }, call)).rejects.toThrow("not inside the opened folder")
  })
})
