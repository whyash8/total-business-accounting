---
name: classify-transactions
description: Use when deciding what each bank line or bill is (sales, purchase, expense, receipt, payment, contra, journal) and which party or ledger it belongs to.
---
# Classify transactions

Work from the files in `TBA/1-Extracted/`. Check `TBA/memory.md` first: a narration pattern already answered there
is applied without asking.

## Bank lines
| The line looks like | Usually it is |
|---|---|
| Money out to a supplier, staff, landlord, tax department | **Payment** (Dr party or expense, Cr bank) |
| Money in from a customer or other income | **Receipt** (Dr bank, Cr party or income) |
| Cash deposit or withdrawal, transfer between our own bank accounts | **Contra** |
| Bank charges, SMS charges, GST on charges | **Payment** to "Bank Charges" |
| Interest credited | **Receipt** from "Bank Interest" (Indirect Incomes) |
| Loan EMI | **Payment**: principal to the loan ledger, interest to "Interest on Loan" (ask for the split) |
| GST, TDS, advance tax paid (CBDT, GST challan, "CIN") | **Payment** to the matching tax ledger |
| Salary transfers | **Payment** to "Salary" or the employee's ledger |

Reading the narration:
- `UPI-<NAME>-<vpa>`, `IMPS-<ref>-<NAME>`, `NEFT-<bank ref>-<NAME>`, `RTGS-...-<NAME>`: the party is the name.
- `CHQ`, `CLG`, `INWARD CLG`, a cheque number: a cheque; match the party from bills if possible.
- `ATM WDL`, `CASH WDL`, `SELF`: cash withdrawal → Contra to "Cash".
- `BY CASH`, `CASH DEP`: cash deposit → Contra from "Cash".
- `NACH`, `ACH`, `ECS`: a standing debit (EMI, insurance, SIP): ask what it is the first time.

## Bills
- `purchase-bill` of goods for resale or production → **Purchase**.
- `purchase-bill` of services or expenses (rent, professional fees, repairs) → **Journal** (Dr expense, Dr input GST, Cr party).
- `sales-bill` → **Sales**. `credit-note` → Journal reversing the sale (or a Credit Note voucher if the user wants).

## Bills and bank lines together
A bill and the bank payment for it are **two** entries: the bill creates what we owe (Purchase/Journal), the bank line
pays it (Payment, Dr supplier). Do not book the expense twice: when a bill exists, the bank payment goes to the
supplier's ledger, not to the expense. Without a bill, the bank payment goes straight to the expense.

## When unsure
Never guess the party or nature. Mark the line doubtful and ask a short lettered question, for example:
> Who is "RAJ TRADERS UPI"? (a) Supplier (b) Customer (c) Staff (d) Something else
Ask several such questions together, then save every answer to `TBA/memory.md` as a pattern, so the same narration
is never asked about again.
