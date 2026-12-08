# 8. Roadmap: build order

```mermaid
flowchart LR
    P0["Phase 0<br/>Design docs<br/>✔ done"] --> P1["Phase 1<br/>The brain<br/>built, testing"] --> P2["Phase 2<br/>The skin"] --> P3["Phase 3<br/>Ship"]
```

## Phase 0: design (done)
- These docs.

## Phase 1: the brain (make it work)

**Status:** built in `packages/accounting` and tested against a fake Tally. Still to do: a live run with the AI key on real statements and bills, and a test against a real Tally test company.

- Accountant agent and its instructions.
- The ten accounting skills.
- Tally connector (check, get ledgers, push one batch, verify).
- Excel maker.
- **Test** with real bank statements and bills against a **test Tally company**, still inside the plain app.
- **Done when:** a folder of PDFs becomes correct entries in Tally without hanging, and a stopped push resumes without duplicates.

## Phase 2: the skin (make it simple)
- Rename everything to Total Business Accounting; new logos.
- Hide coding screens, model and key settings, and upsells.
- "Open folder" start screen, workspace layout, quick buttons, the "Connect Tally" step.
- **Done when:** a non-technical user finishes all five steps without help and never sees the word "OpenCode".

## Phase 3: ship (make it sellable)
- TBA gateway: hides our key, checks licences, counts usage.
- Windows installer and auto-update under our name.
- First customers.
