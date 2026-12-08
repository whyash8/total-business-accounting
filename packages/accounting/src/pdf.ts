import { Schema } from "effect"
import { extractTextItems } from "unpdf"
import type { Info } from "@opencode/plugin/promise/tool"
import { defineTool, inFolder, type Host } from "./folder.js"

const pageLimit = 10

export function pdfTools(host: Host): Info[] {
  return [
    defineTool({
      name: "pdf_text",
      description: [
        "Read the text of a PDF, a few pages at a time, laid out as lines with ' | ' between columns.",
        `Use it for bank statements and long bills: it returns at most ${pageLimit} pages per call; pass from_page to read on.`,
        "If it says the pages have no text (a scanned document), read those pages with the read tool instead.",
      ].join(" "),
      input: Schema.Struct({
        path: Schema.String,
        from_page: Schema.optional(Schema.Number).annotate({ description: "First page to read, counted from 1" }),
        pages: Schema.optional(Schema.Number).annotate({ description: `How many pages to read (at most ${pageLimit})` }),
      }),
      options: { codemode: false },
      execute: async (input) => {
        const file = inFolder(host.directory, input.path)
        if (!(await Bun.file(file.absolute).exists())) throw new Error(`${file.relative} does not exist.`)
        const pdf = await extractTextItems(new Uint8Array(await Bun.file(file.absolute).arrayBuffer())).catch((cause: unknown) => {
          const reason = cause instanceof Error && /password/i.test(cause.message) ? "it is protected by a password" : "it is damaged or not a PDF"
          throw new Error(`${file.relative} could not be opened: ${reason}.`)
        })
        const first = Math.max(1, Math.floor(input.from_page ?? 1))
        if (first > pdf.totalPages) throw new Error(`${file.relative} has only ${pdf.totalPages} page(s).`)
        const last = Math.min(pdf.totalPages, first + Math.min(Math.max(1, Math.floor(input.pages ?? pageLimit)), pageLimit) - 1)
        const pages = pdf.items.slice(first - 1, last).map((items, index) => ({ page: first + index, lines: lines(items) }))
        const empty = pages.filter((page) => page.lines.join("").replace(/\s/g, "").length < 20).map((page) => page.page)
        const content = [
          `${file.relative}: pages ${first}-${last} of ${pdf.totalPages}.`,
          ...pages.map((page) => [`--- Page ${page.page} ---`, ...page.lines].join("\n")),
          ...(empty.length > 0 ? [`Page(s) ${empty.join(", ")} have no text: probably scanned. Read them with the read tool.`] : []),
          ...(last < pdf.totalPages ? [`More pages follow: call again with from_page ${last + 1}.`] : []),
        ].join("\n")
        return { content, metadata: { pages: pdf.totalPages, from: first, to: last, scanned: empty } }
      },
    }),
  ]
}

type Item = Awaited<ReturnType<typeof extractTextItems>>["items"][number][number]

/** Rebuilds the lines of a page from positioned text: same height means same line, a wide gap means a new column. */
function lines(items: readonly Item[]) {
  const rows: Item[][] = []
  ;[...items]
    .filter((item) => item.str.trim() !== "")
    .sort((a, b) => b.y - a.y || a.x - b.x)
    .forEach((item) => {
      const row = rows.find((candidate) => Math.abs(candidate[0].y - item.y) <= Math.max(2, item.fontSize * 0.3))
      if (row) row.push(item)
      else rows.push([item])
    })
  return rows.map((row) =>
    row
      .sort((a, b) => a.x - b.x)
      .map((item, index) => {
        if (index === 0) return item.str.trim()
        const previous = row[index - 1]
        const gap = item.x - (previous.x + previous.width)
        return (gap > item.fontSize * 0.4 ? " | " : gap > 0.5 ? " " : "") + item.str.trim()
      })
      .join(""),
  )
}
