---
name: tally-safe-posting
description: Use before and while posting anything to Tally (ledgers or vouchers), and when checking that Tally matches our totals.
---
# Posting to Tally safely

Large imports make Tally slow or hang. These rules prevent it. The tools enforce most of them; follow the order.

1. **Approval first.** Post only after the user has said the review files are approved. Read them back with
   `excel_read` and treat what they contain as final.
2. **Check Tally.** Call `tally_check`. If Tally is closed or no company is loaded, tell the user in plain words and
   stop. If several companies are loaded, ask which one, and confirm it matches `TBA/memory.md`.
3. **Masters before vouchers.** Call `tally_push` with kind `masters` until it says all ledgers are done; only then
   push `vouchers`.
4. **One batch per call.** Each `tally_push` call posts one small batch (25 by default) and waits for Tally's reply.
   Call it again and again until it says everything is done. Tell the user the progress after each few batches:
   ```
   Ledgers   48 / 48   ✔
   Vouchers  200 / 510 (batch 8 of 21)
   ```
5. **The push log** (`TBA/3-Tally/push-log.jsonl`, readable copy `Push-Log.xlsx`) records every batch. After any
   stop (Tally closed, computer restarted), just call `tally_push` again: it checks Tally and continues from the last
   good batch. Never post twice: never change the Ref of a posted voucher, and never edit the log.
6. **Failures.** `tally_push` reports what Tally refused, with Tally's reason, and holds those entries back. Explain
   the reason simply (for example "Ledger 'Raj Traders' is not in Tally: it needs to be created first"), fix the
   review file with the user, then call `tally_push` with `retry_failed`.
7. **Final check.** When all vouchers are in, call `tally_verify`. Our count and total per voucher type must equal
   Tally's. Report any voucher missing or posted twice.
8. **Fallback.** If live posting keeps failing, tell the user the batch XML files in `TBA/3-Tally/` can be imported
   by hand in Tally (Import > Masters, then Import > Transactions).
