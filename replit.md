# Discord Moderation Bot + Verification Site

A Discord moderation bot (bans, kicks, mutes, warnings, lookups) with a web-based member verification flow. Migrated from Railway to run natively on Replit.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/discord-bot run dev` — run the Discord bot (background worker, no preview)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Required secret: `DISCORD_TOKEN` — the bot's token from the Discord Developer Portal

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (`artifacts/api-server`)
- Bot: discord.js v14 (`artifacts/discord-bot`), runs as a plain background workflow (not a web artifact — no preview UI)
- Verification state: shared JSON file (`data/verifications.json`) read/written by both the bot and the API server since they run in the same container/filesystem on Replit
- Validation: Zod (`zod/v4`), `drizzle-zod` (DB schema present but currently unused — no tables defined yet)
- Build: esbuild (CJS bundle) for the API server; `tsx` for the bot

## Where things live

- `artifacts/discord-bot/src/commands/*` — one file per moderation command (ban, kick, mute, warn, purge, lookup, etc.)
- `artifacts/discord-bot/src/handler.ts` — routes `+command` prefix messages to the right command, enforces admin-only permission checks
- `artifacts/discord-bot/src/verify-store.ts` — reads/writes verification tokens to the shared JSON file
- `artifacts/api-server/src/routes/verify.ts` — serves the verification web page and advances/completes the verification steps
- `artifacts/api-server/public/verify/` — static HTML/CSS/JS for the verification page

## Architecture decisions

- The verification flow uses a shared flat JSON file instead of the database — this matches how it worked on Railway (shared volume) and Replit runs both processes in the same container, so no volume/DB migration was needed.
- The Discord bot is registered as a plain background workflow, not a web artifact — it has no user-facing preview, so it doesn't go through the artifact system.
- On Railway, `APP_DOMAIN` had to be set manually for verification links. On Replit, it falls back to `REPLIT_DEV_DOMAIN` automatically — no extra config needed in development.

## Product

- Server admins run `+help` for the full moderation command list (ban, kick, mute/timeout, warn, purge, lock/unlock channels, role management, user/server info, DMs).
- New members get a "Verify" button (via `+verifysetup`) that DMs them a one-time link to a 3-step web verification form; completing it assigns the "verif" role automatically.

## User preferences

- User is migrating this project off Railway to host it entirely on Replit.

## Gotchas

- Both the bot and API server must stay pointed at the same `data/verifications.json` — if `VERIFICATIONS_FILE` is overridden for one process, it must be overridden identically for the other.
- The bot looks for a role literally named `verif` (case-insensitive) — verification silently no-ops if that role doesn't exist in a guild.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
