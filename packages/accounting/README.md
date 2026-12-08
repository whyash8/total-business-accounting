# @tba/accounting

The accounting layer of Total Business Accounting (TBA): the Accountant agent, its skills, and the PDF, Excel and Tally tools. The design is in [`docs/accounting/`](../../docs/accounting/README.md).

## Layout

```
config/                 TBA's default settings (the app reads this folder)
  opencode.jsonc        Accountant as the only agent, model, locked permissions and policies, this plugin
  prompts/accountant.md the Accountant's instructions
  skills/               the ten accounting skills
src/                    the plugin
  index.ts              registers the tools
  pdf.ts                pdf_text
  excel.ts, review.ts   excel_write, excel_read, and the fixed layout of the review files
  tally/                tally_check, tally_get_ledgers, tally_push, tally_verify, and the push log
test/                   bun tests, with a fake Tally server
```

## Try it

Set the AI key for this terminal, then open a folder of statements and bills:

```powershell
$env:TBA_AI_KEY = "<the Anthropic key>"
bun run dev "C:\path\to\folder"
```

The key is only read from the environment. Never write it into a file in this repository.

## Plugin options

Set under `plugins` in `config/opencode.jsonc`:

| Option | Default | Meaning |
|---|---|---|
| `tallyUrl` | `http://localhost:9000` | Where Tally's XML server listens |
| `batchSize` | `25` | Most entries sent to Tally in one request |
| `pauseMs` | `500` | Pause after each batch |
| `timeoutMs` | `120000` | How long to wait for Tally to answer one request |

## Checks

```powershell
bun test
bun typecheck
```
