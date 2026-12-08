---
name: create-vouchers
description: Use when turning classified bank lines and bills into Tally vouchers (Payment, Receipt, Contra, Journal, Sales, Purchase) and writing TBA/2-Review/Vouchers.xlsx.
---
# Create vouchers

## The file
`TBA/2-Review/Vouchers.xlsx`, written with `excel_write`, one row per voucher **line**, exactly these columns:

**Ref, Date, Type, Number, Narration, Ledger, Debit, Credit, Source, Doubtful, Note**

- **Ref:** our unique reference; every line of one voucher has the same Ref. Use `BK-<bank>-<0001>` for bank lines
  (for example `BK-HDFC-0001`), `PU-0001` purchases, `SA-0001` sales, `JV-0001` journals.
  **A Ref never changes once a voucher has been posted**: the push log uses it to avoid posting twice. When the file is
  rebuilt, keep the Refs of existing vouchers and only add new numbers.
- **Date:** DD-MM-YYYY. **Type:** Payment, Receipt, Contra, Journal, Sales or Purchase.
- **Number:** the supplier's invoice number for bills; blank for bank lines (Tally numbers them).
- **Narration:** short and clear, e.g. `Paid Raj Traders against RT/25-26/118 (UPI 509112345678)`.
- **Debit / Credit:** positive amounts; each line has one of them, the other is 0.
- **Source:** document and page, e.g. `HDFC Apr-25.pdf p3`. **Doubtful:** `Yes` or blank. **Note:** why it is doubtful.

## Rules
- Debits equal credits in every voucher, to the paisa. `excel_write` lists any voucher that does not balance: fix
  them all before asking for approval.
- Every ledger must exist in Tally or in `Ledgers.xlsx`.
- Use the exact ledger names from Tally or `Ledgers.xlsx`.

## Shapes
| Type | Lines |
|---|---|
| Payment | Dr party or expense · Cr bank or cash |
| Receipt | Dr bank or cash · Cr party or income |
| Contra | Dr the bank or cash receiving · Cr the one paying |
| Purchase | Dr purchase ledger (taxable) · Dr Input CGST + Input SGST, or Input IGST · Cr supplier (total) |
| Sales | Dr customer (total) · Cr sales ledger (taxable) · Cr Output CGST + Output SGST, or Output IGST |
| Journal (expense bill) | Dr expense (taxable) · Dr input GST · Cr supplier (total less TDS) · Cr TDS payable |

Round-off goes to a "Round Off" ledger (Indirect Expenses). For GST and TDS amounts, load the gst-tds-rules skill.

## After writing
Tell the user how many vouchers of each type there are and how many are doubtful, then ask the doubtful questions.
After their answers, update the file, remove the Doubtful mark, and ask them to check the files and approve.
