# Total Business Accounting: design of the accounting layer

> **Status:** Phase 1 (the brain) is built in `packages/accounting`. See [08-roadmap.md](08-roadmap.md).
> **In one line:** open a folder of bank statements and bills, and the Accountant agent does the accounting: ledgers, vouchers, JVs, Excel reports and Tally entries.

## What we are building

- We forked OpenCode, an AI agent that already works well.
- We **do not** change how the agent thinks or runs.
- We add an **accounting layer** on top of it:
  - the user sees one simple accounting app, **Total Business Accounting (TBA)**,
  - the agent does **only** accounting work,
  - Tally **never hangs**, because entries go in small, checked batches,
  - the words "OpenCode" and "coding" never appear anywhere.

## The big picture: four layers

```mermaid
flowchart TB
    U["👤 USER<br/>opens a folder, clicks buttons, types requests"]
    L1["🖥️ LAYER 1: APP SKIN<br/>TBA name and logo · Open folder · Steps · Approve · Reports"]
    L2["🧠 LAYER 2: ACCOUNTING BRAIN<br/>Accountant agent · accounting skills · safety rules"]
    L3["🛠️ LAYER 3: ACCOUNTING TOOLS<br/>PDF reader · Excel maker · Tally connector"]
    L4["⚙️ LAYER 4: ENGINE (OpenCode, hidden)<br/>agent loop · tasks · memory · model calls"]
    AI["☁️ AI model<br/>(our key, built in)"]
    T["📒 Tally on the same PC<br/>(port 9000)"]
    U --> L1 --> L2 --> L3 --> L4
    L4 --> AI
    L3 --> T
```

Plain-text version:

```
USER
  │
LAYER 1  App skin          ← we build (what the user sees)
LAYER 2  Accounting brain  ← we build (agent + skills + rules)
LAYER 3  Accounting tools  ← we build (PDF, Excel, Tally)
LAYER 4  Engine            ← OpenCode, unchanged, hidden
  │                 │
AI model        Tally (port 9000)
```

- **We build** layers 1, 2 and 3.
- **We keep** layer 4 as it is, only renamed and hidden.

## Decisions already made

- **One folder = one piece of accounting work.** There is no client list.
- **The AI key is ours and hidden.** The user never enters a key or picks a model.
- **Review first, then push.** The agent makes Excel drafts, the user approves them, and only then do entries go to Tally in batches.
- **For India and Tally:** GST, TDS and the Tally voucher types.

## Read in this order

| # | File | What it explains |
|---|---|---|
| 1 | [01-user-journey.md](01-user-journey.md) | The five steps the user follows |
| 2 | [02-app-skin.md](02-app-skin.md) | Screens, buttons, what is hidden and renamed |
| 3 | [03-accounting-brain.md](03-accounting-brain.md) | The Accountant agent and its skills |
| 4 | [04-tools.md](04-tools.md) | PDF reader, Excel maker, Tally connector |
| 5 | [05-tally-safe-posting.md](05-tally-safe-posting.md) | How we stop Tally from hanging |
| 6 | [06-folder.md](06-folder.md) | What TBA creates inside the user's folder |
| 7 | [07-build-map.md](07-build-map.md) | Where each piece lives in this repo |
| 8 | [08-roadmap.md](08-roadmap.md) | Build order |
