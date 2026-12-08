// A small stand-in for Tally's XML server, enough to exercise the connector: companies, ledgers, groups and
// vouchers, imports that refuse unknown ledgers, and a reply that can be lost to simulate a crash mid-push.
import { find, name, parse, value, type Node } from "../src/tally/xml"

export interface FakeVoucher {
  readonly date: string
  readonly type: string
  readonly narration: string
  readonly amount: number
}

export function fakeTally(options: { readonly company?: string; readonly ledgers?: readonly string[] } = {}) {
  const state = {
    companies: options.company === undefined ? ["ABC Traders 25-26"] : options.company ? [options.company] : [],
    ledgers: new Map((options.ledgers ?? ["HDFC Bank", "Cash", "Rent"]).map((ledger) => [ledger.toLowerCase(), ledger])),
    vouchers: [] as FakeVoucher[],
    /** Sizes of the import requests received, in order. */
    imports: [] as number[],
    /** Fail the reply to this import request (1-based) after storing its data, as if the connection dropped. */
    loseReplyOf: 0,
  }
  const server = Bun.serve({
    port: 0,
    fetch: async (request) => {
      const body = parse(await request.text())
      if (value(find(body, "TALLYREQUEST")[0]) === "Import Data") {
        const reply = importData(body)
        if (state.imports.length === state.loseReplyOf) return new Response("lost", { status: 500 })
        return xml(reply)
      }
      return xml(exportData(body))
    },
  })

  function company(body: Node) {
    const wanted = value(find(body, "SVCURRENTCOMPANY")[0])
    if (wanted && !state.companies.includes(wanted)) throw new Error(`Could not set 'SVCurrentCompany' to '${wanted}'`)
  }

  function exportData(body: Node) {
    const type = value(find(find(body, "COLLECTION")[0], "TYPE")[0])
    try {
      company(body)
    } catch (cause) {
      return `<ENVELOPE><LINEERROR>${(cause as Error).message}</LINEERROR></ENVELOPE>`
    }
    const from = value(find(body, "SVFROMDATE")[0]) || "00000000"
    const to = value(find(body, "SVTODATE")[0]) || "99999999"
    const items =
      type === "Company"
        ? state.companies.map((item) => `<COMPANY NAME="${esc(item)}"><NAME>${esc(item)}</NAME><BOOKSFROM>20250401</BOOKSFROM></COMPANY>`)
        : type === "Ledger"
          ? [...state.ledgers.values()].map((item) => `<LEDGER NAME="${esc(item)}"><PARENT>Primary</PARENT></LEDGER>`)
          : type === "Group"
            ? ["Sundry Creditors", "Sundry Debtors", "Bank Accounts", "Indirect Expenses"].map((item) => `<GROUP NAME="${item}"><PARENT></PARENT></GROUP>`)
            : state.vouchers
                .filter((item) => item.date >= from && item.date <= to)
                .map(
                  (item) =>
                    `<VOUCHER VCHTYPE="${item.type}"><DATE>${item.date}</DATE><VOUCHERTYPENAME>${item.type}</VOUCHERTYPENAME><NARRATION>${esc(item.narration)}</NARRATION><AMOUNT>-${item.amount.toFixed(2)}</AMOUNT></VOUCHER>`,
                )
    return `<ENVELOPE><BODY><DATA><COLLECTION>${items.join("")}</COLLECTION></DATA></BODY></ENVELOPE>`
  }

  function importData(body: Node) {
    company(body)
    const ledgers = find(body, "LEDGER")
    const vouchers = find(body, "VOUCHER")
    state.imports.push(ledgers.length + vouchers.length)
    const errors: string[] = []
    ledgers.forEach((ledger) => state.ledgers.set(name(ledger).toLowerCase(), name(ledger)))
    vouchers.forEach((voucher) => {
      const lines = find(voucher, "ALLLEDGERENTRIES.LIST")
      const unknown = lines.map((line) => value(line.LEDGERNAME)).find((ledger) => !state.ledgers.has(ledger.toLowerCase()))
      if (unknown) return errors.push(`Ledger '${unknown}' does not exist!`)
      state.vouchers.push({
        date: value(voucher.DATE),
        type: value(voucher.VOUCHERTYPENAME),
        narration: value(voucher.NARRATION),
        amount: lines.map((line) => Number(value(line.AMOUNT))).filter((amount) => amount < 0).reduce((sum, amount) => sum - amount, 0),
      })
    })
    const created = ledgers.length + vouchers.length - errors.length
    return `<RESPONSE><CREATED>${created}</CREATED><ALTERED>0</ALTERED><DELETED>0</DELETED><ERRORS>${errors.length}</ERRORS><EXCEPTIONS>0</EXCEPTIONS>${errors.map((error) => `<LINEERROR>${esc(error)}</LINEERROR>`).join("")}</RESPONSE>`
  }

  return { state, url: server.url.href, [Symbol.dispose]: () => void server.stop(true) }
}

function xml(text: string) {
  return new Response(text, { headers: { "content-type": "text/xml; charset=utf-8" } })
}

function esc(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
}
