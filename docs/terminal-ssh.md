# Terminal app

```bash
npx habibiahmada
```

This opens the same portfolio in a terminal. It is a Go app in its own repository, [habibiahmada/portofolio-terminal](https://github.com/habibiahmada/portofolio-terminal), published to npm as [`habibiahmada`](https://www.npmjs.com/package/habibiahmada).

## How it gets its data

```mermaid
flowchart LR
  DB[(Supabase)] --> Site["/api/public/*"]
  Files["lib/data/*.ts"] --> Site
  Site -->|at startup| App["npx habibiahmada"]
  Site -->|make sync-data| Copy[Offline copy in the binary]
  Copy -->|no internet| App
```

| Data | Endpoint | Source here |
|------|----------|-------------|
| Projects | `/api/public/terminal/projects` | Supabase and `lib/data/terminal-export.ts` |
| Case studies | `/api/public/case-studies` | `lib/data/case-studies.ts`, `project-briefs.ts` |
| Certificates | `/api/public/certificates` | Supabase |
| Open source | `/api/public/terminal/open-source` | `lib/data/open-source.ts` |

Installed copies of the app keep calling these endpoints. Add fields if you need to, but do not rename or remove any.

## Keeping both in sync

Projects, case studies, certificates, and open source entries appear in the app as soon as the website serves them. Two things need a hand:

1. **The offline copy.** In the terminal repository run `make sync-data`, commit the result, and release.
2. **Text that has no endpoint.** Change it in both places:

| Website | Terminal app |
|---------|--------------|
| `components/sections/about-timeline.tsx` | `internal/data/experience.go` |
| `components/sections/services.tsx` | `internal/data/services.go` |
| `components/sections/process.tsx` | `internal/data/process.go` |
| `components/sections/about-tech-stack.tsx` | `internal/data/skills.go` |
| `lib/site-metadata.ts` (links, email) | `internal/data/profile.go`, `socials.go` |
| `lib/data/home.ts` (press, schools and teams) | `internal/data/press.go`, `companies.go` |

## On the website

The floating button in `components/ui/terminal-shell-widget.tsx` shows the command. `app/(public)/layout.tsx` loads it on every public page.

## SSH access (retired)

`ssh ssh.habibiahmada.dev` ran the same app on an AWS EC2 instance. Both were shut down on 2026-11-21, and the website no longer mentions it.
