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

## Layer 2: accounting brain

| Piece | Where |
|---|---|
| Accountant agent | Built-in agents in `packages/core/src/plugin/agent.ts`: disable build, general and explore; add `accountant`; set `default_agent` |
| Its instructions | The agent's own `system` text (this replaces the default coding prompt in `packages/core/src/session/runner/prompt/system.txt`) |
| Skills | A bundled `skills/` folder, one `SKILL.md` per skill (loaded by `packages/core/src/config/plugin/skill.ts`) |

## Layer 3: tools

| Piece | Where |
|---|---|
| Tally and Excel tools | One plugin using `Plugin.define` + `ctx.tool.transform` (see `packages/plugin/src/README.md`) |
| PDF reading | Exists: `packages/core/src/tool/plugin/read.ts` |
| Tool lock-down | `permissions`: deny `shell`, `webfetch` and `websearch`; `ask` on `tally_push` (see `packages/schema/src/permission.ts`) |

## Shipping our defaults

| Piece | Where |
|---|---|
| Default settings (agent, skills, plugin, model, permissions) | The managed config folder, loaded last so the user cannot override it (`packages/core/src/config/discovery.ts`) |
| Built-in model and key | Provider and model in the default settings; later routed through the TBA gateway |
