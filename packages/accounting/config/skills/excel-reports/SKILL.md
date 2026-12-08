---
name: excel-reports
description: Use when making any Excel output (review sheets or reports such as BRS, GST summary, party ledger, summary) to get the exact file names and column layouts.
---
# Excel files and layouts

Write every file with `excel_write`. Amount columns get Indian number format automatically. Rows with anything in a
`Doubtful` column are filled yellow. Read files back, including the user's corrections, with `excel_read`.

## Review files (the user approves these; Tally posting reads them)
| File | Columns, in this order |
|---|---|
| `TBA/2-Review/Ledgers.xlsx` | Name, Group, GSTIN, State, Opening, Doubtful, Note, Source |
| `TBA/2-Review/Vouchers.xlsx` | Ref, Date, Type, Number, Narration, Ledger, Debit, Credit, Source, Doubtful, Note |

These layouts are fixed: `excel_write` refuses other columns for these two files. The meaning of each column is in the
create-ledgers and create-vouchers skills.

## Reports (`TBA/4-Reports/`)
| File | Sheet and columns |
|---|---|
| `BRS-<Bank>-<Month>.xlsx` | "BRS": Particulars, Date, Reference, Amount · "Unmatched in bank": Date, Narration, Debit, Credit · "Unmatched in books": Ref, Date, Narration, Debit, Credit |
| `GST-Summary-<Period>.xlsx` | "Summary": Month, Sales taxable, Output CGST, Output SGST, Output IGST, Purchase taxable, Input CGST, Input SGST, Input IGST, RCM, Net payable · "Sales": Date, Invoice, Party, GSTIN, Taxable, CGST, SGST, IGST, Total · "Purchases": same columns |
| `Party-Ledger-<Party>.xlsx` | "Ledger": Date, Ref, Type, Narration, Debit, Credit, Balance |
| `Expenses-<Filter>.xlsx` | "Expenses": Date, Ref, Ledger, Narration, Amount, Source |
| `Summary.xlsx` | "Summary": Item, Count, Amount · "By type": Type, Vouchers, Total |

## Good habits
- One sheet per table. The first row is the column names; no merged cells and no blank rows.
- Dates DD-MM-YYYY. Amounts as numbers, not text.
- Put a short note sheet ("About") on reports: period, source files, date made.
