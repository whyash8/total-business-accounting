---
name: create-ledgers
description: Use when making the ledger list (parties, banks, expenses, incomes, tax ledgers) with the right Tally groups, and writing TBA/2-Review/Ledgers.xlsx.
---
# Create ledgers

1. If Tally is open, call `tally_get_ledgers` and **reuse** existing ledgers: match names without caring about case,
   spaces or punctuation ("Raj Traders" = "RAJ TRADERS"). Use Tally's exact spelling for the match.
2. List every ledger the vouchers need that Tally does not have yet.
3. Give each the right Tally group (exact names):

| Ledger | Group |
|---|---|
| Customers | Sundry Debtors |
| Suppliers | Sundry Creditors |
| Bank accounts | Bank Accounts (overdraft/CC: Bank OD A/c) |
| Cash | Cash-in-Hand |
| CGST, SGST, IGST (input and output), TDS payable | Duties & Taxes |
| Rent, salary, bank charges, office and admin costs | Indirect Expenses |
| Freight inward, wages, power for production | Direct Expenses |
| Sales of goods or services | Sales Accounts |
| Purchases | Purchase Accounts |
| Interest received, discount received | Indirect Incomes |
| Loans taken | Secured Loans / Unsecured Loans |
| Loans given, advances, deposits paid | Loans & Advances (Asset) / Deposits (Asset) |
| Machinery, computers, furniture | Fixed Assets |
| Owner's money | Capital Account |
| Anything not yet known | Suspense A/c (and mark it doubtful) |

4. Parties: GSTIN and state from their bills. Opening balance only if the user gives it (debit positive, credit
   negative); otherwise 0.
5. Write the file with `excel_write`, exactly these columns in this order:

`TBA/2-Review/Ledgers.xlsx`: **Name, Group, GSTIN, State, Opening, Doubtful, Note, Source**

- Only ledgers to **create** go in this file, not ones Tally already has.
- Doubtful: `Yes` when the group or name is a guess; the Note says why.
- Source: the document and page the ledger came from.
