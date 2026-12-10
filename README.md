# jasonyang429.github.io

Personal site, built with [Astro](https://astro.build) and deployed to GitHub Pages by `.github/workflows/deploy.yml`
on every push to `master`.

## Run locally

Needs Node 22.23 or newer.

```bash
npm install
npm run dev      # http://localhost:4321, drafts visible
npm test         # unit tests for the data helpers
npm run build    # production build into dist/, drafts hidden
```

## Edit content

| What | Where |
|---|---|
| Intro paragraph | `src/data/intro.md` |
| Name, links, experience, education | `src/data/profile.yaml` |
| Publications | `src/data/publications.yaml` |
| Blog posts | `src/content/blog/<slug>.md` or `.mdx` |
| Project pages | `src/content/projects/<slug>.md` or `.mdx` |

Every post or project starts with:

```yaml
---
title: Post title
date: 2026-12-11
summary: One line shown in lists.
draft: false   # true hides it from the built site
toc: false     # true adds a table of contents
---
```

Formulas use `$...$` inline and `$$...$$` on their own lines. For margin notes, use an `.mdx` file and
`import Sidenote from '../../components/Sidenote.astro';`, then write `<Sidenote>note</Sidenote>` after a sentence.
`src/content/blog/math-sample.mdx` shows every feature.
