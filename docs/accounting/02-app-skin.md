# 2. Layer 1: the app skin (what the user sees)

## Screens

### Start screen
- One big **Open folder** button.
- A short list of recently opened folders.

### Workspace (after a folder is opened)

```
┌──────────────────┬───────────────────────────────┬──────────────────────┐
│  DOCUMENTS       │  ACCOUNTANT                   │  TALLY               │
│                  │                               │  ● Connected         │
│  ✔ HDFC Apr.pdf  │  [Scan] → [Review] → [Push]   │  ABC Traders 25-26   │
│  ✔ HDFC May.pdf  │                               │                      │
│  ✔ Bill-001.pdf  │  Agent: Found 12 statements…  │  OUTPUT FILES        │
│  ○ Bill-002.pdf  │  Agent: Who is RAJ TRADERS?   │  Ledgers.xlsx        │
│  …               │                               │  Vouchers.xlsx       │
│                  │  ┌─────────────────────────┐  │  Push-Log.xlsx       │
│                  │  │ Type your request…      │  │                      │
│                  │  └─────────────────────────┘  │                      │
└──────────────────┴───────────────────────────────┴──────────────────────┘
```

- **Left:** the documents in the folder. ✔ means the document has been read.
- **Middle:** the chat with the agent, with step cards (Scan → Review → Push) on top.
- **Right:** Tally status and the files TBA has created.

### Quick buttons
Scan documents · Create ledgers · Create vouchers · Bank reconciliation · GST summary · Push to Tally · Make reports

Each button sends a ready-made request to the agent, so the user does not have to know what to type.

### Settings
- Tally address and port (default `localhost:9000`)
- Batch size (default 25)
- Business details: GSTIN, state, financial year
- There is **no** API key and **no** model setting.

## The built-in AI key (ours, hidden)
- The user never sees, enters or chooses a key or a model.
- **Phase 1 (testing only):** our key sits in the shipped default settings.
- **Before selling:** a key saved inside the installer can be copied out by anyone. So the app calls a small **TBA gateway** of ours, which:
  - holds the real key,
  - checks the user's licence,
  - counts usage for billing.
- The gateway is the only piece that runs outside the user's computer.

```mermaid
flowchart LR
    App["TBA app"] -->|"licence + request"| GW["TBA gateway (our server)<br/>holds the real key"]
    GW --> AI["AI model"]
```

## Hidden or removed
- Code view, terminal, git, diff review, file editor
- Model and provider jargon (one model is picked for the user)
- Plugin marketplace, OpenCode Go/Console upsells, easter-egg games
- Every "OpenCode" word, logo, window title, folder name and installer name

## Renamed

| Engine word | User sees |
|---|---|
| Session | Task |
| Project | Folder |
| Agent | Accountant |
