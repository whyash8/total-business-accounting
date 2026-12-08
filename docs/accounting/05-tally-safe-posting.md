# 5. Tally safe posting: how we stop Tally from hanging

**The problem:** sending thousands of entries to Tally in one go makes it slow or makes it hang.
**The fix:** small, checked batches, a log, and resume.

```mermaid
flowchart LR
    A["1. Check Tally"] --> B["2. Masters first<br/>(ledgers)"] --> C["3. Vouchers in<br/>small batches"] --> D["4. Read reply<br/>+ log it"] --> E{"More batches?"}
    E -- yes --> C
    E -- no --> F["7. Final totals<br/>match?"]
    D -- "failed entries" --> G["6. Retry only<br/>the failed ones"]
```

## The eight rules

1. **Check first.** Tally is open, the right company is loaded, and the port answers. If not, tell the user in plain words and stop.
2. **Masters before vouchers.** Create all ledgers first, then the vouchers that use them.
3. **Small batches.** 25 vouchers per batch by default (changeable in Settings). Never one huge XML file.
4. **Wait and read the reply** after every batch, with a short pause before the next one.
5. **Push log.** Every batch is recorded as *sent*, *OK* or *failed* in `TBA/3-Tally/Push-Log.xlsx`.
   - **Resume:** if anything stops (Tally closed, PC restarted), we continue from the last good batch.
   - **Never post twice:** each voucher carries our own unique reference, and any reference already in the log is skipped.
6. **Retry only failed entries.** Show the user Tally's reason in simple words (for example "Ledger 'Raj Traders' not found").
7. **Final check.** Our total for each voucher type must equal Tally's total.
8. **Fallback.** If live push keeps failing, save the XML files so the user can import them manually (Tally → Import).

## What the user sees

```
Pushing to Tally…
Ledgers   ████████████████████  48 / 48   ✔
Vouchers  ████████░░░░░░░░░░░░  200 / 510  (batch 8 of 21)
```
