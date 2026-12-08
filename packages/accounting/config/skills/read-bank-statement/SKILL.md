---
name: read-bank-statement
description: Use when reading or scanning a bank statement PDF (HDFC, SBI, ICICI, Axis, Kotak or any bank) to pull out its transactions.
---
# Read a bank statement

## Steps
1. If `TBA/1-Extracted/<file name>.json` already exists, use it and stop: the statement was read before.
2. Read the PDF with `pdf_text`, 10 pages per call, using `from_page` to go on until the last page.
   - If `pdf_text` says pages have no text (a scanned statement), read those pages with `read` instead, a few at a time.
   - If the PDF needs a password, ask the user for it in a question. Never guess.
3. Find the header: bank name, account number (keep only the last 4 digits), account holder, statement period, opening balance.
4. Take every transaction line: date, narration, cheque/reference number, withdrawal (debit), deposit (credit), balance.
   - Narrations that wrap onto a second line belong to the line above.
   - Skip page headers, page totals and "carried forward" lines.
5. **Check the running balance:** for every line, previous balance − debit + credit = balance. Also check that
   opening − total debits + total credits = closing. Any line that fails gets `"doubtful": true` and a note. Never
   change an amount to make the balance fit.
6. Save the result with `write` to `TBA/1-Extracted/<file name>.json`.

## Output file
```json
{
  "document": "HDFC Apr-25.pdf",
  "kind": "bank-statement",
  "bank": "HDFC Bank",
  "account": "XXXX1234",
  "period": { "from": "01-04-2025", "to": "30-04-2025" },
  "opening": 40000.00,
  "closing": 57000.00,
  "balance_check": "ok",
  "lines": [
    { "date": "01-04-2025", "narration": "UPI-RAJ TRADERS-rajtraders@okhdfc-Payment", "ref": "509112345678",
      "debit": 5000.00, "credit": 0, "balance": 35000.00, "page": 1, "doubtful": false, "note": "" }
  ]
}
```
- Dates are DD-MM-YYYY. Amounts are plain numbers in rupees, no commas.
- `balance_check` is `ok`, or a short description of where it breaks.

## Report to the user
One line per statement: bank, account, period, number of lines, and whether the balances agree.
