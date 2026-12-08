import { exportCollection, find, markerPattern, name, parse, value } from "./xml.js"

export interface TallyOptions {
  readonly url: string
  /** The longest one request may take before we give up and tell the user. */
  readonly timeoutMs: number
}

/** Sends one XML request to Tally and returns its reply, with plain-words errors when Tally cannot be reached. */
export async function post(options: TallyOptions, xml: string, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(options.timeoutMs)
  const response = await fetch(options.url, {
    method: "POST",
    headers: { "content-type": "text/xml; charset=utf-8" },
    body: xml,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  }).catch((cause: unknown) => {
    if (timeout.aborted)
      throw new Error(`Tally did not answer within ${Math.round(options.timeoutMs / 1000)} seconds. It may be busy: wait a moment and try again.`)
    if (signal?.aborted) throw cause
    throw new Error(
      `Tally is not running, or it is not accepting connections at ${options.url}. Open Tally, load the company, and in Tally go to F1 (Help) > Settings > Connectivity and set "TallyPrime acts as" to Server on port ${new URL(options.url).port || "9000"}.`,
    )
  })
  if (!response.ok) throw new Error(`Tally answered with an error (HTTP ${response.status}).`)
  const reply = await response.text()
  // A request Tally cannot carry out at all (no company loaded, unknown company) comes back as a bare LINEERROR.
  const failure = find(parse(reply), "LINEERROR").map(value).filter(Boolean)
  if (failure.length > 0 && !/<RESPONSE>|<IMPORTRESULT>|<CREATED>/i.test(reply)) throw new Error(`Tally says: ${failure.join("; ")}`)
  return reply
}

export async function companies(options: TallyOptions, signal?: AbortSignal) {
  const reply = await post(options, exportCollection({ type: "Company", fetch: ["NAME", "STARTINGFROM", "BOOKSFROM"] }), signal)
  return find(parse(reply), "COMPANY").map((company) => ({
    name: name(company),
    startingFrom: value(company.STARTINGFROM),
    booksFrom: value(company.BOOKSFROM),
  }))
}

export async function masters(options: TallyOptions, company: string, signal?: AbortSignal) {
  const list = async (type: "Ledger" | "Group") =>
    find(parse(await post(options, exportCollection({ company, type, fetch: ["NAME", "PARENT"] }), signal)), type.toUpperCase()).map(
      (item) => ({ name: name(item), parent: value(item.PARENT) }),
    )
  return { ledgers: await list("Ledger"), groups: await list("Group") }
}

/** The vouchers in a date range (YYYYMMDD), with our reference when we posted them. */
export async function vouchers(options: TallyOptions, company: string, from: string, to: string, signal?: AbortSignal) {
  const reply = await post(
    options,
    exportCollection({ company, type: "Voucher", from, to, fetch: ["DATE", "VOUCHERTYPENAME", "NARRATION", "AMOUNT"] }),
    signal,
  )
  return find(parse(reply), "VOUCHER").map((voucher) => ({
    date: value(voucher.DATE),
    type: value(voucher.VOUCHERTYPENAME) || value(voucher["@VCHTYPE"]),
    ref: value(voucher.NARRATION).match(markerPattern)?.[1],
    amount: Math.abs(Number(value(voucher.AMOUNT)) || 0),
  }))
}
