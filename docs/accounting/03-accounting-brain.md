# 3. Layer 2: the accounting brain

The brain has two parts: **one agent** (who it is and its rules) and **skills** (accounting know-how it loads when needed).

## 3a. One agent: "Accountant"

- It replaces the coding agents: build, general and explore are turned off.
- It is the only agent the user ever talks to.

**Its instructions (system prompt), in short:**
- You are an accountant for Indian businesses that use Tally.
- Do **only** accounting work. Politely refuse anything else (coding, essays, general chat).
- **Never invent** a number, date or party. If unsure, mark the entry as doubtful and ask.
- Every voucher must balance: total debit = total credit.
- Never push to Tally without the user's approval.
- Keep an audit trail: every entry records which PDF and page it came from.
- Write in simple words. Show progress as steps, not technical logs.

## 3b. Skills: accounting know-how

A skill is a short instruction file. The agent loads it only when the task needs it, which keeps the agent focused.

| Skill | What it teaches the agent |
|---|---|
| `read-bank-statement` | Read any bank's PDF and output date, narration, debit, credit and balance; check that running balances match |
| `read-invoice` | Read purchase and sales bills: party, GSTIN, invoice no., date, items, taxable value, CGST/SGST/IGST |
| `classify-transactions` | Decide whether each line is sales, purchase, expense, receipt, payment, contra or JV, using narration patterns (UPI, NEFT, CHQ, bank charges) |
| `create-ledgers` | Make the ledger list with the correct Tally group (Sundry Debtors, Sundry Creditors, Indirect Expenses …); reuse ledgers that already exist in Tally |
| `create-vouchers` | Turn classified lines into Tally vouchers (Payment, Receipt, Contra, Journal, Sales, Purchase) |
| `gst-tds-rules` | GST split by state (CGST+SGST or IGST), RCM, TDS sections and rates |
| `bank-reconciliation` | Match bank lines with books and list unmatched entries |
| `excel-reports` | Formats for the review sheet, ledger list, voucher list, BRS and GST summary |
| `tally-safe-posting` | The anti-hang rules (see [05-tally-safe-posting.md](05-tally-safe-posting.md)) |
| `folder-memory` | Remember decisions made for this folder, for example "'RAJ TRADERS UPI' = Raj Traders, Sundry Creditor" |

## How the agent works through a folder

```mermaid
flowchart LR
    P["PDFs"] --> R["Read"] --> X["Extract"] --> C["Classify"] --> M["Map to ledgers"] --> V["Build vouchers"]
    V --> RV["Review Excel"] --> AP["User approves"] --> PU["Push in batches"] --> VE["Verify"] --> RE["Reports"]
```

## Safety rules (locked by settings, not just the prompt)
- The agent **cannot** run shell commands.
- The agent **cannot** browse the web.
- The agent **cannot** edit files outside the opened folder.
- The original PDFs are **never** changed. Everything TBA writes goes in the `TBA/` subfolder.
