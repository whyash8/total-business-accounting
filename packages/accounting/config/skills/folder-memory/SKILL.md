---
name: folder-memory
description: Use at the start of any work in a folder, and whenever the user answers a question or gives a business detail, to read and update TBA/memory.md.
---
# Folder memory

`TBA/memory.md` keeps what the user told us about this folder, so a question is never asked twice and the next task
starts where the last one ended.

## At the start
Read `TBA/memory.md` if it exists. Follow everything in it. If it does not exist, create it from the template below
and ask the user for the business details that are missing (all in one question): business name, GSTIN, state,
financial year, and the company name in Tally.

## After every answer
Add the answer straight away with `edit` (or `write` the whole file). Write rules, not one-offs:
- Narration patterns: `"RAJ TRADERS UPI" → ledger "Raj Traders" (Sundry Creditors)`
- Treatments: `ACH-LIC → Insurance Premium (Indirect Expenses)`; `Rent to Mr Shah: TDS 194-I at 10%`
- Corrections the user made in the review files, as rules for next time.
Never delete earlier answers; if the user changes one, update it and note the date.

## Template
```markdown
# TBA memory for this folder

## Business
- Name:
- GSTIN:
- State:
- Financial year:
- Tally company:
- Bank ledgers: (account last 4 digits → Tally ledger name)

## Parties and patterns
- 

## Rules and decisions
- 

## Progress
- (what has been scanned, approved and pushed, with dates)
```
