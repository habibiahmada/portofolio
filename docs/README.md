<div align="center">

<h1>Documentation</h1>

<p>Developer notes for <a href="https://www.habibiahmada.dev">habibiahmada.dev</a>. Read one page at a time.</p>

<p>
  <a href="./architecture.md">Architecture</a> ·
  <a href="./development.md">Development</a> ·
  <a href="./data-and-hosting.md">Data and hosting</a> ·
  <a href="./blog.md">Blog</a> ·
  <a href="./terminal-ssh.md">Terminal app</a> ·
  <a href="../README.md">Back to the README</a>
</p>

</div>

## Start here

| Page | Read it when you want to |
|------|--------------------------|
| [Architecture](./architecture.md) | Find your way around the folders and request flows |
| [Development](./development.md) | Run, test, and change the site |
| [Data and hosting](./data-and-hosting.md) | Work with Supabase, environment variables, or Vercel |
| [Security](../SECURITY.md) | Check write paths, headers, and database rules |

## Features

| Page | Covers |
|------|--------|
| [Terminal app](./terminal-ssh.md) | The data the website shares with `npx habibiahmada` |
| [Blog](./blog.md) | Blog design and decisions |
| [Blog runbook](./blog-runbook.md) | Daily publishing and troubleshooting |
| [Performance](./performance.md) | Rendering, images, and JavaScript budget |

## Working with agents

| Page | Covers |
|------|--------|
| [Agent entry map](../AGENTS.md) | The short brief for coding agents |
| [Agent tooling](./agent-tooling.md) | Graphify, Ponytail, project skills and rules |
| [Steering](./steering.md) | Which document decides what |

## History

Finished plans and dropped ideas, kept for the reasons behind them. They describe the site at the time of writing and may mention parts that no longer exist, such as the admin panel.

- [Performance tasks](./performance-tasks.md)
- [Blog tasks](./blog-tasks.md)
- [Blog comments decision](./blog-comments-adr.md) (comments and reactions were removed on 2026-10-17)
- [Specs and plans](./superpowers) for larger redesigns

## How the parts connect

```mermaid
flowchart LR
  Visitor -->|browser| Site[Next.js on Vercel]
  Terminal["npx habibiahmada"] -->|/api/public| Site
  Agent[agent-hub] -->|/api/agent/blog + token| Site
  Seed[Seed scripts] --> DB[(Supabase)]
  Site --> DB
```
