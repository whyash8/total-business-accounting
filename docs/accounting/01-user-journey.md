# 1. User journey: five simple steps

```mermaid
flowchart LR
    A["① Open folder"] --> B["② Connect Tally"] --> C["③ Scan"] --> D["④ Review"] --> E["⑤ Send to Tally"]
```

## ① Open folder
- Install TBA and click **Open folder**.
- Choose the folder that holds the bank statements and bills (PDFs).
- There is **no API key and no login**: the AI is built in.
- There is **no client list**: one folder is one piece of accounting work.

## ② Connect Tally
- Open the company in Tally on the same computer.
- Click **Connect Tally** until it turns green and shows the company name.
- Pick the financial year.

## ③ Scan
- Click **Scan all documents**.
- The agent reads every PDF and tells you what it found, for example:
  > Found 12 bank statements (HDFC, SBI), 340 purchase bills, 85 sales bills. 3 files could not be read.

## ④ Review
- The agent creates draft files: `Ledgers.xlsx` and `Vouchers.xlsx`.
- Doubtful entries are **marked yellow**.
- The agent asks short questions, for example:
  > Who is "RAJ TRADERS UPI"? (a) Supplier (b) Customer (c) Staff
- You correct entries or click **Approve**.
- Your answers are remembered for this folder, so you are never asked the same question twice.

## ⑤ Send to Tally
- Click **Push to Tally**.
- A progress bar shows entries going in batch by batch: masters (ledgers) first, then vouchers.
- When it finishes, the agent compares Tally's totals with ours and creates the final reports.

## Typing requests
At any time you can type what you want in plain words:
- "Do bank reconciliation for HDFC for April"
- "Show me all expenses above ₹50,000"
- "Make a GST summary for Q1"
