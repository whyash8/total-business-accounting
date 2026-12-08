# 7. Build map: where each piece lives in this repo

This page is for whoever builds TBA. Every piece of the design maps to an existing place in the engine, so we **add and hide**, we do not rewrite.

## Layer 1: app skin

| Piece | Where |
|---|---|
| App name, app ID, installer | `packages/desktop/src/main/identity.ts`, `packages/desktop/electron-builder.config.ts` |
| Icons | `packages/desktop/resources/icons/`, `packages/identity/`, `packages/app/public/` |
| On-screen words | `packages/app/src/runtime/i18n/en.ts` |
| Window titles | `packages/app/src/app.tsx`, `packages/app/src/shell/shell.tsx`, `packages/app/src/session/route.tsx` |
| Logos | `packages/app/src/providers/opencode-logo.tsx`, `packages/app/src/new-session/wordmark.tsx` |
| Data/config folder name | `packages/util/src/global.ts` (`app = "opencode"`) |
| First-run setup | `packages/desktop/src/main/lifecycle/onboarding.ts`, `packages/desktop/src/renderer/onboarding/` |
| Folder picker | `packages/app/src/workspaces/selection/picker.tsx` |
| Hide API key and model screens | `packages/app/src/providers/connect/`, `packages/app/src/settings/providers/`, `packages/app/src/settings/models/` |
| Easter eggs to remove | `packages/app/src/new-session/brick-breaker.tsx`, `pin-board.tsx` |

## Layer 2: accounting brain (built in Phase 1)

Layers 2 and 3 live in `packages/accounting`. The engine is not changed.

| Piece | Where |
|---|---|
| Accountant agent | `packages/accounting/config/opencode.jsonc`: `agents.accountant` and `default_agent`; build, plan, general and explore are disabled |
| Its instructions | `packages/accounting/config/prompts/accountant.md` (the agent's own `system` text replaces the coding prompt) |
| Skills | `packages/accounting/config/skills/<skill>/SKILL.md`, one folder per skill |

## Layer 3: tools (built in Phase 1)

| Piece | Where |
|---|---|
| Plugin entry | `packages/accounting/src/index.ts` (`Plugin.define` + `ctx.tool.transform`) |
| `pdf_text` | `packages/accounting/src/pdf.ts`: text page by page, columns kept. Scanned pages fall back to the engine's `read` |
| `excel_write`, `excel_read` | `packages/accounting/src/excel.ts`. The review file layout and its checks are in `src/review.ts` |
| `tally_check`, `tally_get_ledgers`, `tally_push`, `tally_verify` | `packages/accounting/src/tally/`: `xml.ts` (XML), `client.ts` (HTTP), `push-log.ts` (push log), `tools.ts` (tools) |
| Tool lock-down | `opencode.jsonc`: the Accountant denies every tool, then allows only the accounting ones. Writes go only in `TBA/`, and `tally_push` asks first. `policies` hard-block shell, web fetch, web search, image and video generation, and the engine's own skills |

## Shipping our defaults

| Piece | Where |
|---|---|
| Default settings (agent, skills, plugin, model, permissions) | `packages/accounting/config/`. In Phase 1, `bun run dev` points the app at it with `OPENCODE_CONFIG_DIR`. In Phase 3 it is installed as the managed config folder, which loads last so the user cannot override it (`packages/core/src/config/discovery.ts`) |
| Built-in model and key | `anthropic/claude-sonnet-5-5`. The key comes from the `TBA_AI_KEY` environment variable and is never committed. Later, requests go through the TBA gateway |
