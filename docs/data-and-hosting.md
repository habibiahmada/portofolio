# Data and hosting

## Database (Supabase / PostgreSQL)

Project: **supabase-portofolio**, linked via Supabase CLI (`supabase link --project-ref <your-project-ref>`).

Tables (see `lib/supabase/types.ts`):

| Table | Role |
|-------|------|
| `projects` | Portfolio items (bilingual titles/descriptions, tags, URLs, year, image) |
| `certificates` | Certs with `pages[]`, thumb, `is_pinned` |
| `companies` | Collaborator logos |
| `allowed_users` | Left over from the removed admin panel; nothing reads it |
| `blog_posts` | Blog articles (Markdown body, category, tags, SEO fields, status, source) |

**Cleanup (2026-07-28):** dropped unused legacy CMS tables (`articles`, `certifications`, `experiences`, `faqs`, `hero_sections`, `services`, `statistics`, `testimonials`, `tools_logo`, translation tables, `contacts`, `email_templates`). Migration: `supabase/migrations/20260728130000_drop_legacy_cms_tables.sql`.

**Blog migrations:** `20260825120000_create_blog_posts.sql`. Reactions and comments were added in `20260825140000` / `20260825150000` and dropped in `20261017130000_drop_reactions_and_comments.sql`.

RLS: public `SELECT` on `projects` / `companies` / `certificates`; published-only on `blog_posts`. All writes use `SUPABASE_SERVICE_ROLE_KEY` on the server (bypasses RLS).

Access patterns:

- **Public reads:** anon key via server client or `/api/public/*`
- **Server writes:** `SUPABASE_SERVICE_ROLE_KEY` through `getSupabaseAdmin()` only on server
- **RLS:** enabled on Supabase; do not expose service role to the browser

Direct Postgres URL (`POSTGRES_URL`) is for seeding/scripts (`scripts/`), not for the Next request path in normal use.

### CLI notes

```bash
# scoop shim if not on PATH
supabase link --project-ref <your-project-ref>
supabase db query --linked "select count(*) from projects"
supabase migration list --linked
```

`db dump` / `db pull` need Docker Desktop. Schema changes can still be applied with `supabase db query --linked -f supabase/migrations/….sql` then `supabase migration repair --status applied <version>`.

## Access

There is no login and no admin panel. Writes come from the seed scripts and the agent blog API. Details: [SECURITY.md](../SECURITY.md).

## Environment

Copy `.env.example` → `.env.local`:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side writes and seed scripts |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL |
| `POSTGRES_URL` | Optional direct DB for scripts |
| `AGENT_BLOG_TOKEN` | Bearer token for agent-hub blog publisher (`POST /api/agent/blog`) |
| `BLOG_REVIEW_MINUTES` | Minutes a draft waits before it is published (default 20) |

## Hosting

| Piece | Where |
|-------|--------|
| Next.js app | **Vercel** (Git-connected repo; `main` auto-deploys) |
| Database and Storage | **Supabase** cloud project |
| Blog covers (optional) | Supabase Storage bucket `blog-covers` (WebP ≤ 200 KB) |
| Images | Supabase Storage through `next/image` (AVIF and WebP, cached for 31 days) |
| Domain | Production site: `https://www.habibiahmada.dev` (see metadata) |
| Terminal app | npm package `habibiahmada`, see [terminal-ssh.md](./terminal-ssh.md) |
| Blog ops | [blog-runbook.md](./blog-runbook.md) |

### Deploy notes

- Set all env vars in Vercel project settings (Production + Preview as needed)
- New image hosts must be added to `images.remotePatterns` in `next.config.mjs`
- Cached data refreshes after one day; blog writes refresh it right away

## Backup / migration

- Schema source of truth: Supabase dashboard + `lib/supabase/types.ts` (keep types in sync when altering tables)
- Content backup: Supabase dumps / table exports
- Do not commit `.env.local`
