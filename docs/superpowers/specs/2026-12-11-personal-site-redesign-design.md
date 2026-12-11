# Personal site redesign — design

Date: 2026-12-11
Status: implemented

## Goal

A small, hand-built personal site at `jasonyang429.github.io` in a minimal, text-first style inspired by
Thinking Machines Lab (layout and restraint only; none of their branding, fonts or
logo). The site must render formulas well, because the blog will hold research notes and explainers.

## Decisions

| Topic | Decision |
|---|---|
| Framework | Astro, static output |
| Formulas | `remark-math` + `rehype-katex`, rendered at build time; KaTeX CSS bundled |
| Hosting | GitHub Pages, deployed by a GitHub Actions workflow on push to `main` |
| Theme | Light only (no dark theme or theme switch) |
| Fonts | Source Serif 4 (body), Inter (nav, meta, labels); self-hosted through Fontsource |

## Pages and routes

| Route | Content |
|---|---|
| `/` | Portrait; name; short intro; links row (email, Google Scholar, GitHub, LinkedIn; X when a handle is added); Recent writing (latest 3 non-draft posts; hidden for now behind `SHOW_RECENT_WRITING` in `src/pages/index.astro`); Publications; Experience & education |
| `/blog/` | Non-draft posts, newest first: date, title, one-line summary |
| `/blog/<slug>/` | Post: centred title, date, body with formulas, margin notes, optional table of contents, figures, highlighted code |
| `/projects/<slug>/` | Project page, same layout as a post |
| `/projects/` | Index of projects; exists only when at least one project exists |
| `/404` | Plain not-found page |

The nav shows: Blog, and Projects only when at least one non-draft project exists. The name in the header links home.

## Look

- White background, one centred column of about 660px, generous vertical spacing, no cards, boxes or shadows.
- Body: Source Serif 4, about 17px, line height about 1.6. Nav, dates, venue labels: Inter in a muted grey.
- Text near-black (`#282828`), secondary grey (`#676767`); links in text colour with a thin underline.
- Homepage at widths of 960px and over: a left column holds the portrait and the section headings (sticky), beside
  the text column; the header's left edge lines up with it. Below 960px each heading sits above its content.
- Sticky header with Publications / Experience / Blog; the link for the section in view is underlined.
- Publications and Experience/Education share a date column (year, or start – end), so entries line up.
- Display equations scroll horizontally inside their own box rather than overflowing the column on narrow screens.
- Margin notes sit in the right margin at widths that allow it and collapse inline below the paragraph on narrow
  screens.

## Content files

| File | Holds |
|---|---|
| `src/data/publications.yaml` | One entry per paper: `title`, `url`, `year`, `venue` (short form without the year, e.g. `EMNLP Main`), `authors` (list), `equal_contribution` (list of author names, optional), `links` (list of `{label, url}`) |
| `src/data/profile.yaml` | `name` (as it appears in author lists), `display_name`, `tagline` (roles separated by ` · `, one per line), `description` (meta description), `links`, `experience` and `education` (each: `title`, `org`, `start`, optional `end`, optional `note`) |
| `src/data/intro.md` | Homepage intro, in Markdown |
| `src/content/blog/*.md(x)` | Frontmatter: `title`, `date`, `summary`, `draft` (default false), `toc` (default false) |
| `src/content/projects/*.md(x)` | Same frontmatter as blog posts |

Content collections validate frontmatter with a schema, so a missing title or bad date fails the build with a clear
message. The publications and profile YAML files are validated the same way at build time.

Publication rendering bolds the author whose name matches `profile.name` and appends `*` to anyone listed in
`equal_contribution`; a single "* Equal contribution" note sits under the Publications heading. Venue labels follow the short form agreed in chat
(no "Poster"; mark "Oral" or "Spotlight" only when it applies). Publications are grouped under year labels, newest year
first, keeping file order within a year.

Margin notes are an MDX component (`<Sidenote>`) used in `.mdx` files; plain `.md` posts can still use formulas.

## Deployment

- `.github/workflows/deploy.yml` runs the official Astro GitHub Pages action on push to `main` and on manual
  dispatch.
- The repository's default branch is `main`.
- The user switches the repository's Pages source to "GitHub Actions" (Settings → Pages). This is the user's setting
  to change; the site does not deploy until it is done.

## Checks before deploying

1. `astro check` and `astro build` pass with no errors.
2. A link check over the built site: internal links resolve; external publication links return 200.
3. A draft sample post with inline and display formulas, a long equation, margin notes, a figure and code; inspected
   in the browser at desktop width and at 375px. Long equations must not overflow.
4. Every page previewed in the browser pane before the branch is merged.
5. A small unit test for the publication author formatting (bolding, equal-contribution marks, sort order).
