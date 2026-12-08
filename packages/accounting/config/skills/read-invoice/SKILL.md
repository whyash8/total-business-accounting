---
name: read-invoice
description: Use when reading a purchase bill or sales invoice PDF (tax invoice, bill of supply, credit or debit note) to pull out party, GSTIN, amounts and taxes.
---
# Read a bill or invoice

## Steps
1. If `TBA/1-Extracted/<file name>.json` exists, use it and stop.
2. Read it with `pdf_text`. If it has no text (a scan or photo), read it with `read`.
3. Decide the direction from `TBA/memory.md` (our business name and GSTIN):
   - Our GSTIN or name as the **seller** → `sales-bill`.
   - Our GSTIN or name as the **buyer** → `purchase-bill`.
   - Credit and debit notes: `credit-note` / `debit-note`, and record the original invoice number.
   - If our GSTIN is not in memory yet, ask the user for it once (see the folder-memory skill).
4. Take: party name, party GSTIN, invoice number, invoice date, place of supply, each item (description, HSN/SAC,
   quantity, rate, taxable value, GST rate), and the totals: taxable value, CGST, SGST, IGST, cess, round-off, total.
5. **Check the bill:**
   - Sum of item taxable values = taxable total.
   - Tax = taxable × rate for each rate. CGST equals SGST. A bill has CGST+SGST or IGST, never both.
   - Taxable + taxes + round-off = total.
   - A GSTIN is 15 characters; its first two digits are the state code.
   Anything that does not agree: `"doubtful": true` with a note. Never fix the numbers yourself.
6. Note "reverse charge: yes" if the bill says tax is payable on reverse charge.
7. Save to `TBA/1-Extracted/<file name>.json` with `write`.

## Output file
```json
{
  "document": "Bill-001.pdf",
  "kind": "purchase-bill",
  "party": "Raj Traders",
  "party_gstin": "27ABCDE1234F1Z5",
  "invoice_no": "RT/25-26/118",
  "date": "03-04-2025",
  "place_of_supply": "Maharashtra",
  "reverse_charge": false,
  "items": [{ "description": "Copier paper A4", "hsn": "4802", "qty": 50, "rate": 250, "taxable": 12500, "gst_rate": 18 }],
  "taxable": 12500.00, "cgst": 1125.00, "sgst": 1125.00, "igst": 0, "cess": 0, "round_off": 0, "total": 14750.00,
  "page": 1, "doubtful": false, "note": ""
}
```
