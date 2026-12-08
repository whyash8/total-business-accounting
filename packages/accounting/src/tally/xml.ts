// Tally's XML-over-HTTP requests and replies. Debits are negative amounts in Tally's XML.
import { XMLParser } from "fast-xml-parser"
import type { Ledger, Voucher } from "../review.js"

/** Marks our vouchers in Tally so a voucher already posted can be recognised: "Rent [TBA:V-1]". */
export const marker = (ref: string) => `[TBA:${ref}]`
export const markerPattern = /\[TBA:([^\]]+)\]/

export function exportCollection(input: {
  readonly company?: string
  readonly type: "Company" | "Ledger" | "Group" | "Voucher"
  readonly fetch: readonly string[]
  readonly from?: string
  readonly to?: string
}) {
  const variables = [
    "<SVEXPORTFORMAT>$$SysName:XML</SVEXPORTFORMAT>",
    input.company ? `<SVCURRENTCOMPANY>${escape(input.company)}</SVCURRENTCOMPANY>` : "",
    input.from ? `<SVFROMDATE>${input.from}</SVFROMDATE>` : "",
    input.to ? `<SVTODATE>${input.to}</SVTODATE>` : "",
  ].join("")
  return `<ENVELOPE>
<HEADER><VERSION>1</VERSION><TALLYREQUEST>Export</TALLYREQUEST><TYPE>Collection</TYPE><ID>TBA${input.type}</ID></HEADER>
<BODY><DESC><STATICVARIABLES>${variables}</STATICVARIABLES>
<TDL><TDLMESSAGE><COLLECTION NAME="TBA${input.type}" ISMODIFY="No"><TYPE>${input.type}</TYPE><FETCH>${input.fetch.join(", ")}</FETCH></COLLECTION></TDLMESSAGE></TDL>
</DESC></BODY>
</ENVELOPE>`
}

export function importMasters(company: string, ledgers: readonly Ledger[]) {
  return importData(
    company,
    "All Masters",
    ledgers.map(
      (ledger) => `<TALLYMESSAGE xmlns:UDF="TallyUDF"><LEDGER NAME="${escape(ledger.name)}" ACTION="Create">
<NAME.LIST><NAME>${escape(ledger.name)}</NAME></NAME.LIST>
<PARENT>${escape(ledger.group)}</PARENT>
<OPENINGBALANCE>${amount(-ledger.opening)}</OPENINGBALANCE>${ledger.gstin ? `\n<PARTYGSTIN>${escape(ledger.gstin)}</PARTYGSTIN>` : ""}${ledger.state ? `\n<LEDSTATENAME>${escape(ledger.state)}</LEDSTATENAME>` : ""}
</LEDGER></TALLYMESSAGE>`,
    ),
  )
}

export function importVouchers(company: string, vouchers: readonly Voucher[]) {
  return importData(
    company,
    "Vouchers",
    vouchers.map((voucher) => {
      const narration = [voucher.narration, marker(voucher.ref)].filter(Boolean).join(" ")
      const lines = voucher.lines.map(
        (line) => `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${escape(line.ledger)}</LEDGERNAME><ISDEEMEDPOSITIVE>${line.debit > 0 ? "Yes" : "No"}</ISDEEMEDPOSITIVE><AMOUNT>${amount(line.credit - line.debit)}</AMOUNT></ALLLEDGERENTRIES.LIST>`,
      )
      return `<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="${escape(voucher.type)}" ACTION="Create">
<DATE>${voucher.date}</DATE><VOUCHERTYPENAME>${escape(voucher.type)}</VOUCHERTYPENAME>${voucher.number ? `<VOUCHERNUMBER>${escape(voucher.number)}</VOUCHERNUMBER>` : ""}
<NARRATION>${escape(narration)}</NARRATION>
${lines.join("\n")}
</VOUCHER></TALLYMESSAGE>`
    }),
  )
}

function importData(company: string, report: string, messages: readonly string[]) {
  return `<ENVELOPE>
<HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER>
<BODY><IMPORTDATA>
<REQUESTDESC><REPORTNAME>${report}</REPORTNAME><STATICVARIABLES><SVCURRENTCOMPANY>${escape(company)}</SVCURRENTCOMPANY></STATICVARIABLES></REQUESTDESC>
<REQUESTDATA>
${messages.join("\n")}
</REQUESTDATA>
</IMPORTDATA></BODY>
</ENVELOPE>`
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@",
  // Keep every value as text: Tally names like "0012" and dates like "20250401" must not turn into numbers.
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
})

export type Node = { readonly [key: string]: unknown }

export function parse(xml: string) {
  return parser.parse(xml) as Node
}

/** Every element with this tag, wherever it sits: Tally nests export data differently across versions. */
export function find(node: unknown, tag: string): Node[] {
  if (Array.isArray(node)) return node.flatMap((item) => find(item, tag))
  if (typeof node !== "object" || node === null) return []
  return Object.entries(node).flatMap(([key, value]) =>
    key === tag ? (Array.isArray(value) ? value : [value]).map(asNode) : find(value, tag),
  )
}

/** The text of an element, whether it came as plain text or with attributes. */
export function value(node: unknown): string {
  if (node === undefined || node === null) return ""
  if (typeof node !== "object") return String(node).trim()
  if (Array.isArray(node)) return value(node[0])
  return value((node as Node)["#text"])
}

/** An element's name: Tally gives it as a NAME attribute, a NAME child, or both. */
export function name(node: Node) {
  return value(node["@NAME"]) || value(node.NAME) || value(find(node.NAME, "NAME")[0])
}

/** Tally's reply to an import: counts plus the reason for each line it refused. */
export function importResult(xml: string) {
  const reply = parse(xml)
  const count = (tag: string) => Number(value(find(reply, tag)[0]) || 0)
  return {
    created: count("CREATED"),
    altered: count("ALTERED"),
    errors: count("ERRORS"),
    exceptions: count("EXCEPTIONS"),
    lineErrors: find(reply, "LINEERROR").map(value).filter(Boolean),
  }
}

function asNode(item: unknown): Node {
  return typeof item === "object" && item !== null ? (item as Node) : { "#text": item }
}

function amount(rupees: number) {
  return rupees.toFixed(2)
}

function escape(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}
