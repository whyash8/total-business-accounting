---
name: bank-reconciliation
description: Use when the user asks for a bank reconciliation (BRS) or to match bank statement lines with the books for a bank and period.
---
# Bank reconciliation

1. Ask which bank and period, unless the request names them.
2. Bank side: the statement lines from `TBA/1-Extracted/` for that account and period.
3. Books side: the lines of `TBA/2-Review/Vouchers.xlsx` (read with `excel_read`) that use that bank's ledger.
4. Match each statement line to a book line:
   - same amount on the opposite side (statement withdrawal = credit to the bank ledger in the books),
   - date within 3 days, preferring the same cheque or UTR number in the narration.
   - Each line matches at most once.
5. List what is left:
   - **In the books, not in the bank:** cheques issued but not presented, deposits not yet credited.
   - **In the bank, not in the books:** bank charges, interest, direct debits, receipts not yet booked. Offer to
     create vouchers for these.
6. Write `TBA/4-Reports/BRS-<Bank>-<Month>.xlsx` with `excel_write` (layout in the excel-reports skill), then
   tell the user the closing balances on both sides and whether they reconcile.

## The statement
```
Balance as per bank statement                     A
Add:  cheques deposited, not yet credited         +
Less: cheques issued, not yet presented           −
Add/Less: bank entries not yet in the books       ±
Balance as per books                              B
```
A must reconcile to B exactly. If it does not, show the difference and the unmatched lines.
