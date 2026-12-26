# Architecture

## Purpose

Personal portfolio for **Habibi Ahmad Aziz** (web developer, Karawang): showcase projects, certificates, collaborators, services, and a blog fed by the agent API. There is no admin panel or visitor login; content is managed through seed scripts and the agent API.

## Stack

| Concern | Technology |
|---------|------------|
| Framework | [Next.js 16](https://nextjs.org) App Router (`app/`) |
| UI | React 19, Tailwind CSS 4, a few shadcn-style primitives on Base UI |
| Motion | Home: plain TypeScript scroll engine (`lib/home/engine/`). Other pages: Framer Motion and a canvas background (`NodeNetwork`). Lenis smooths scrolling everywhere |
| Data | `@supabase/supabase-js`, server side only |
| DB | PostgreSQL (Supabase) |
| Auth | None for visitors. The agent blog API uses a bearer token |
| Analytics | `@vercel/analytics` on the home page |
| Package manager | Bun (`bun.lock`) |

## Directory map

```
app/
  (public)/          # Pages: home, about, projects, services, blog
  api/
    public/          # Unauthenticated JSON APIs
    agent/           # Bearer-token blog API for agent-hub
  layout.tsx         # Root fonts, ThemeProvider, JSON-LD
  sitemap.ts, robots.ts
components/
  home/              # The nine home scenes, their CSS, and the rail
  sections/          # Sections of the other pages, footer
  ui/                # Primitives + visuals
lib/
  home/              # Scene timeline, boot script, store, scroll engine
  scroll.ts          # The only place that talks to Lenis
  supabase/          # service-role + anon clients, types, api-response
  data/              # Cached Supabase reads, project text, open source list
  hooks/use-api.ts   # Client fetches after first render (project filters, companies)
scripts/             # Seed scripts and browser checks
tests/
docs/                # This documentation
.cursor/rules/       # Always-on agent steering
.cursor/skills/      # Invocable agent skills
graphify-out/        # Knowledge graph for agents
```

## Request flows

### Home page

The server renders a complete plain page: `app/(public)/page.tsx` loads the data, `lib/home/timeline.ts` lists the scenes, and each scene is a server component in `components/home/`. Motion is added on top.

1. `BOOT_SCRIPT` (`lib/home/motion.ts`) runs before the first paint. It sets `data-home-motion` on `<html>` unless the visitor asked for reduced motion or the plain page, or the window is too small.
2. With that attribute, `components/home/motion.css` gives every scene its scroll length and pins it. Without it only `home.css` applies, which is the plain page. If the engine has not started after 4 seconds, the script takes the attribute away again.
3. `HomeMotion` starts `createEngine` (`lib/home/engine/index.ts`). Each frame it turns the scroll position into two numbers per scene, `e` (how far it covers the previous one) and `t` (how far its own movement is), and passes them to that scene's actor in `scenes.ts`.
4. `lib/home/store.ts` connects the engine to the rail and the navbar: current scene, pause, plain page.

To add a scene: add a component, an entry in `buildScenes`, and optionally an actor. A scene without an actor simply stays pinned.

Checks need a running server and a Chromium: `CHROMIUM_PATH=… BASE_URL=http://localhost:3000 node scripts/check-home.mjs [suite]`.

### Other public pages

1. The page is a server component. It reads through `lib/data/*`, which wraps the Supabase queries in `unstable_cache` with a one-day window and a tag per kind of data.
2. The HTML already contains the content. Client components add filters, modals, and motion.
3. `lib/hooks/use-api.ts` is used only where the client needs more data after the first render: the project archive and the companies strip.

### Terminal app

`npx habibiahmada` reads `/api/public/terminal/projects`, `/case-studies`, `/certificates`, and `/terminal/open-source`. Changing the shape of those responses breaks installed copies of the app, so only add fields. See [terminal-ssh.md](./terminal-ssh.md).

### Writes

There is no interactive auth. Writes happen only on the server:

1. `/api/agent/blog/*` checks `AGENT_BLOG_TOKEN`, then writes with `getSupabaseAdmin()`.
2. `/api/public/blog/[id]/react` and `/view` rate-limit per IP, then write with `getSupabaseAdmin()`.
3. Seed scripts in `scripts/` use the service role from `.env.local`.

Security headers are set in `next.config.mjs`. See `SECURITY.md`.

## Key symbols

- `getSupabaseAnonClient` for reads, `getSupabaseAdmin` for server-side writes (`lib/supabase/server.ts`)
- `ok`, `fail`, `serverError` for API responses (`lib/supabase/api-response.ts`)
- `buildScenes` and `createEngine` for the home page (`lib/home/`)

Look things up with `graphify query "agent blog api"`.

## What this is not

- Not a multi-tenant CMS
- Not a Puck/page-builder product (performance work uses native Next.js)

## Blog

Posts are Markdown rows in Supabase, written by the agent API and rendered on the server at `/blog`. Every write calls `revalidateTag("blog")`, so a new post shows up right away. Design: [blog.md](./blog.md). Daily use: [blog-runbook.md](./blog-runbook.md).
