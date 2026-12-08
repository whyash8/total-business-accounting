# 4. Layer 3: accounting tools (the agent's hands)

Tools are the actions the agent can take. Skills say **how** to do the work; tools **do** it.

| Tool | What it does | Status |
|---|---|---|
| **PDF reader** | Reads PDFs and images | Exists in the engine. We add text extraction for big or scanned statements, so we never send 100 pages to the AI at once |
| **Excel maker** | Writes `.xlsx` files: review sheet, ledgers, vouchers, reports | New |
| **Tally connector** | Talks to Tally on the same computer (`localhost:9000`) | New |

## Tally connector: four small tools

| Tool | Question it answers |
|---|---|
| `tally_check` | Is Tally open? Which company is loaded? |
| `tally_get_ledgers` | Which ledgers and groups already exist? (so we don't create duplicates) |
| `tally_push` | Send **one batch** and read Tally's reply: created, altered, errors |
| `tally_verify` | Do Tally's totals match ours? |

```mermaid
flowchart LR
    A["Accountant"] -->|"tally_check"| T["Tally :9000"]
    A -->|"tally_get_ledgers"| T
    A -->|"tally_push (one batch)"| T
    A -->|"tally_verify"| T
```

## Permissions
- `tally_push` asks the user **Allow / Deny** the first time in each task.
- Shell, web fetch and web search are switched **off**.
- File writes are allowed only inside the opened folder.
