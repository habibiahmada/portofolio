# Development

## Prerequisites

- Bun 1.3 or newer (CI uses 1.4.2)
- A Supabase project and a filled `.env.local`
- Optional: a Chromium for the browser checks, `uv` for the Graphify CLI

## Setup

```bash
bun install
cp .env.example .env.local   # fill in the Supabase values
bun run dev                  # http://localhost:3000
```

## Scripts

| Command | Purpose |
|---------|---------|
| `bun run dev` | Development server (Turbopack) |
| `bun run build` | Production build, including the type check |
| `bun run start` | Serve the production build |
| `bun run seed:projects` | Write projects to Supabase |
| `bun run seed:project-images` | Upload project images |
| `bun run seed:certificates` | Write certificates to Supabase |

The seed scripts write to the database in `.env.local`. Check which project it points to first.

## Tests

| Command | Covers |
|---------|--------|
| `bun test` | API routes, blog agent, home data, work page |
| `bunx tsc --noEmit` | Types |
| `node scripts/check-home.mjs [suite]` | The home page and navbar in a real browser |

Tests use the in-memory Supabase mock (`SUPABASE_MOCK_ENABLED=true`, see `lib/supabase/server.ts`), so they never touch the real database. CI runs `bunx tsc --noEmit` and the full `bun test` suite.

Run the browser checks against a production build:

```bash
bun run build
bun run start
```

```bash
CHROMIUM_PATH=/path/to/chrome BASE_URL=http://localhost:3000 node scripts/check-home.mjs engine
```

## Changing portfolio content

| Content | Where |
|---------|-------|
| Projects and certificates | Supabase, through the seed scripts |
| Project grouping, case studies | `lib/data/project-taxonomy.ts`, `case-studies.ts`, `project-briefs.ts` |
| Open source list | `lib/data/open-source.ts` |
| Home page text | `lib/data/home.ts` |
| Experience, services, tech stack | `components/sections/` |

After a change, update the terminal app too: [terminal-ssh.md](./terminal-ssh.md#keeping-both-in-sync).

## Code conventions

- TypeScript strictness: follow existing patterns. The build fails on type errors.
- Prefer Server Components by default; add `"use client"` only when needed.
- Shared classnames: `cn()` from `lib/utils.ts`.
- API responses: `ok` / `fail` / `serverError` helpers.

## Design notes

Keep the existing look (glitch portrait, red and blue accents, dark and light themes) when changing code. Performance work should not flatten the brand unless asked.

Light surfaces use neutral white, not cream. Controls use icons or buttons, not underlined text.
