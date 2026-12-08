# 6. The folder: what TBA creates

- The user's original PDFs are **never** changed, moved or deleted.
- Everything TBA creates goes into one subfolder called `TBA/`.

```
Your Folder/
├── HDFC Apr-25.pdf            ← user's files, untouched
├── Bill-001.pdf
├── …
└── TBA/                       ← everything TBA creates
    ├── 1-Extracted/           ← data read from each PDF (one file per PDF)
    ├── 2-Review/              ← Ledgers.xlsx, Vouchers.xlsx  (user checks these)
    ├── 3-Tally/               ← batch XML files + Push-Log.xlsx
    ├── 4-Reports/             ← BRS, GST summary, party ledgers, summary
    └── memory.md              ← decisions remembered for this folder
```

## Why this layout
- **1 → 4 follows the work order**, so the user can see how far the work has got.
- **Extracted data is saved**, so a PDF is read once, not again in every task.
- **memory.md** keeps the user's answers ("RAJ TRADERS UPI = supplier"), so the next task already knows them.
- **The push log** makes resume and "never post twice" possible.
- **Deleting `TBA/`** starts the work again from scratch.
