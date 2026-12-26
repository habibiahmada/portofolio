<div align="center">

<h1>habibiahmada.dev</h1>

<p>
  Portfolio and blog of <strong>Habibi Ahmad Aziz</strong>, a full-stack developer in Karawang, Indonesia.<br>
  One set of data, two ways to read it: a scroll-driven website and a <a href="https://github.com/habibiahmada/portofolio-terminal">terminal app</a>.
</p>

<p>
  <a href="https://github.com/habibiahmada/portofolio/actions/workflows/test.yml"><img src="https://github.com/habibiahmada/portofolio/actions/workflows/test.yml/badge.svg?branch=main" alt="Smoke test status"></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-0B7285?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Supabase-Postgres-2B6E4F?logo=supabase&logoColor=white" alt="Supabase Postgres">
</p>

<p>
  <a href="https://www.habibiahmada.dev"><strong>Live site</strong></a> ·
  <a href="https://www.habibiahmada.dev/projects">Projects</a> ·
  <a href="https://www.habibiahmada.dev/blog">Blog</a> ·
  <a href="./docs/README.md">Documentation</a> ·
  <a href="mailto:contact@habibiahmada.dev">Contact</a>
</p>

<a href="https://www.habibiahmada.dev"><img src="./docs/images/home.webp" width="860" alt="Home page: the headline Building software that solves real problems beside a glitch portrait"></a>

</div>

<p align="center">
  <a href="#what-is-inside">Features</a> ·
  <a href="#tech-stack">Tech stack</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#public-api">API</a> ·
  <a href="#testing">Testing</a> ·
  <a href="#security">Security</a>
</p>

## What is inside

- **Scroll-driven home page.** Nine scenes pinned and drawn by a small TypeScript engine, with no animation library. Visitors can pause it, and the same content is available as a plain page.
- **Works without motion.** The server renders the whole page first. Reduced-motion settings, small windows, and a failed script all fall back to that version.
- **Project archive.** Client, personal, and open source work that visitors can filter, with case studies behind the projects.
- **Blog with an agent workflow.** Drafts arrive through a token-protected API, wait for review, then publish.
- **One source for the terminal app.** Projects, case studies, certificates, and open source entries come from the same public API that `npx habibiahmada` reads.

## Screens

<div align="center">
<table>
  <tr>
    <td align="center" width="62%"><img src="./docs/images/projects.webp" alt="Projects page with work totals and a timeline"><br><sub>Projects</sub></td>
    <td align="center" width="38%" rowspan="2"><img src="./docs/images/home-phone.webp" width="260" alt="Home page on a phone"><br><sub>Home on a phone</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./docs/images/terminal.webp" width="420" alt="The same portfolio in a terminal"><br><sub><code>npx habibiahmada</code></sub></td>
  </tr>
</table>
</div>

## Tech stack

| Layer | Technology |
|-------|------------|
| Framework | [Next.js 16](https://nextjs.org) App Router, React 19, TypeScript |
| Styling | Tailwind CSS 4 and plain CSS for the home scenes |
| Motion | Own scroll engine on the home page, [Lenis](https://lenis.darkroom.engineering) for smooth scrolling, Framer Motion on other pages |
| Data | Supabase Postgres and Storage |
| Hosting | Vercel, deployed from `main` |
| Tooling | Bun for packages and tests, Playwright for browser checks |

## Getting started

You need [Bun](https://bun.sh) 1.3 or newer and a Supabase project with the tables listed in [data and hosting](./docs/data-and-hosting.md).

```bash
git clone https://github.com/habibiahmada/portofolio.git
cd portofolio
bun install
cp .env.example .env.local   # fill in the values, never commit this file
bun run dev                  # http://localhost:3000
```

| Command | What it does |
|---------|--------------|
| `bun run dev` | Development server |
| `bun run build` | Production build |
| `bun run start` | Serve the production build |
| `bun test` | Unit and API tests |
| `bun run seed:projects` | Write project data to Supabase |
| `bun run seed:certificates` | Write certificate data to Supabase |

<details>
<summary><strong>Environment variables</strong></summary>

<br>

| Variable | Needed for |
|----------|------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Reading data |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Reading data |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side writes and seed scripts |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs |
| `POSTGRES_URL` | Direct database access (optional) |
| `AGENT_BLOG_TOKEN` | Agent blog API |
| `BLOG_REVIEW_MINUTES` | Time a draft waits before it is published |

</details>

## Project structure

```text
app/
  (public)/        Pages: home, about, projects, services, blog
  api/public/      Read-only JSON
  api/agent/blog/  Token-protected blog API
components/
  home/            Home scenes and their CSS
  sections/        Sections of the other pages, footer
  ui/              Shared pieces
lib/
  data/            Data access and written content
  home/            Scene timeline and scroll engine
scripts/           Seed scripts and browser checks
supabase/          Database migrations
tests/             Bun tests
docs/              Developer documentation
```

## Public API

Read-only, no key needed. The terminal app uses the first four.

| Endpoint | Returns |
|----------|---------|
| `GET /api/public/terminal/projects` | Projects in display order, featured first |
| `GET /api/public/case-studies` | Case study text per project |
| `GET /api/public/certificates` | Certificates, paginated |
| `GET /api/public/terminal/open-source` | Open source projects |
| `GET /api/public/projects` | Projects, paginated |
| `GET /api/public/companies` | Schools and teams |

## Testing

```bash
bun test
bunx tsc --noEmit
```

The home page also has browser checks. They need a running production build and a Chromium:

```bash
BASE_URL=http://localhost:3000 node scripts/check-home.mjs
```

## Documentation

| Read this | For |
|-----------|-----|
| [Documentation index](./docs/README.md) | Everything, grouped by topic |
| [Architecture](./docs/architecture.md) | Folders, request flows, how the home page moves |
| [Development](./docs/development.md) | Setup, tests, conventions |
| [Data and hosting](./docs/data-and-hosting.md) | Tables, environment, Vercel and Supabase |
| [Terminal app](./docs/terminal-ssh.md) | How the website feeds `npx habibiahmada` |
| [Blog](./docs/blog.md) and [runbook](./docs/blog-runbook.md) | Publishing workflow |

## Security

The site has no login and no admin panel. The service role key and the agent token stay on the server. See [SECURITY.md](./SECURITY.md) for write paths, database rules, and how to report a problem.

## License and contact

The code is public to read. It has no open source license, so all rights are reserved.

<div align="center">

<br>

**Open to freelance and full-time work, remote (WIB).**

[Website](https://www.habibiahmada.dev) · [Email](mailto:contact@habibiahmada.dev) · [LinkedIn](https://www.linkedin.com/in/habibiahmada) · [GitHub](https://github.com/habibiahmada)

</div>
