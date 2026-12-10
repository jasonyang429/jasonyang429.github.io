# Personal Site Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the al-folio Jekyll site with a minimal Astro site (homepage, blog, project pages) that renders formulas with KaTeX and deploys to GitHub Pages.

**Architecture:** Static Astro 7 site. Blog posts and projects are Markdown/MDX content collections; publications and profile are YAML files validated with zod by small pure functions in `src/lib/` (unit-tested with Vitest). Math goes through `remark-math` + `rehype-katex` on the `@astrojs/markdown-remark` processor (Astro 7's default processor, Sätteri, does not run remark plugins). One global stylesheet carries the light and dark themes.

**Tech Stack:** Astro 7.5, @astrojs/mdx 8, @astrojs/markdown-remark 7, remark-math 6, rehype-katex 7, KaTeX 0.19, Fontsource (Source Serif 4, Inter), yaml 2, Vitest 5, TypeScript 6 (`@astrojs/check` does not support TypeScript 7 yet), Node ≥ 22.23.

**Spec:** `docs/superpowers/specs/2026-12-11-personal-site-redesign-design.md`

**Facts confirmed by a probe build in `/tmp/astro-probe`:** `glob` loader from `astro/loaders`, `z` from `astro/zod`, `getCollection` / `render` from `astro:content`; KaTeX renders in both `.md` and `.mdx`; MDX components work.

**File-block convention:** every file's full content appears below as `**File: \`path\`**` followed by a `~~~~` fenced block, so the blocks can be copied verbatim.

---

## File map

| Path | Responsibility |
|---|---|
| `package.json`, `tsconfig.json`, `astro.config.mjs`, `.gitignore` | Project setup, Markdown/math pipeline, redirects |
| `src/lib/schemas.ts` | zod schemas and types for publications and profile |
| `src/lib/data.ts` | Read + validate YAML data files |
| `src/lib/publications.ts` | Author views (self bold, equal-contribution marks), year grouping |
| `src/lib/format.ts` | Date formatting |
| `src/lib/posts.ts` | Published (non-draft) entries, newest first |
| `src/lib/*.test.ts` | Unit tests for the four modules above |
| `src/content.config.ts` | `blog` and `projects` collections |
| `src/data/publications.yaml`, `src/data/profile.yaml`, `src/data/intro.md` | Site content |
| `src/styles/global.css` | Typography, layout, dark theme, KaTeX, sidenotes, code |
| `src/layouts/Base.astro`, `src/layouts/Entry.astro` | Page shell; post/project page |
| `src/components/*.astro` | Sidenote, PublicationList, ExperienceList, PostList |
| `src/pages/**` | Routes: `/`, `/blog/`, `/blog/<id>/`, `/projects/[...]`, `/404` |
| `src/content/blog/math-sample.mdx` | Draft post used to check formulas, sidenotes, code |
| `public/favicon.svg`, `public/img/jason.png` | Static assets |
| `.github/workflows/deploy.yml` | Test, check, build, deploy to Pages |
| `README.md` | How to run and edit the site |

---

### Task 1: Remove al-folio and scaffold the project

**Files:**
- Delete: every tracked file except `docs/` and `assets/img/jason.png`
- Create: `package.json`, `tsconfig.json`, `astro.config.mjs`, `.gitignore`, `public/favicon.svg`
- Move: `assets/img/jason.png` → `public/img/jason.png`

- [ ] **Step 1: Keep the photo, remove the old site**

```bash
mkdir -p public/img && git mv assets/img/jason.png public/img/jason.png
git ls-files | grep -v -E '^(docs/|public/)' | xargs git rm -q
git status --short | head
```
Expected: only deletions (`D`) and the rename (`R`).

- [ ] **Step 2: Write the config files**

**File: `package.json`**
~~~~json
{
  "name": "jasonyang429-site",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22.23.4" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check",
    "test": "vitest run"
  }
}
~~~~

**File: `tsconfig.json`**
~~~~json
{
  "extends": "astro/tsconfigs/strict",
  "compilerOptions": {
    "types": ["node"]
  },
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
~~~~

**File: `astro.config.mjs`**
~~~~js
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://jasonyang429.github.io',
  integrations: [mdx()],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' } },
  },
  redirects: {
    '/cv': '/#experience',
    '/publications': '/#publications',
  },
});
~~~~

**File: `.gitignore`**
~~~~
node_modules/
dist/
.astro/
.DS_Store
~~~~

**File: `public/favicon.svg`**
~~~~svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#282828"/><text x="16" y="23" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="#fff">J</text></svg>
~~~~

- [ ] **Step 3: Install dependencies**

```bash
npm i astro@^7.5.0 @astrojs/mdx@^8.2.0 @astrojs/markdown-remark@^7.4.0 remark-math@^6.0.0 rehype-katex@^7.0.1 katex@^0.19.1 @fontsource-variable/source-serif-4@^5.3.2 @fontsource-variable/inter@^5.3.1 yaml@^2.9.1
npm i -D @astrojs/check@^0.9.12 typescript@^6 vitest@^5.1.2 @types/node@^24
```
Expected: `package-lock.json` created, no `ERR!` lines.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "chore: replace al-folio with an Astro project skeleton"
```

---

### Task 2: Data schemas and YAML loading (TDD)

**Files:**
- Create: `src/lib/schemas.ts`, `src/lib/data.ts`
- Test: `src/lib/data.test.ts`

- [ ] **Step 1: Write the failing test**

**File: `src/lib/data.test.ts`**
~~~~ts
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadProfile, loadPublications, loadYaml } from './data';
import { publicationsSchema } from './schemas';

function tempYaml(content: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'site-data-'));
  const path = join(dir, 'data.yaml');
  writeFileSync(path, content);
  return path;
}

const validPub = `
- title: Paper
  url: https://example.com/paper
  year: 2026
  venue: EMNLP 2026 Main
  authors: [A One, B Two]
`;

describe('loadYaml', () => {
  it('parses valid publications and fills defaults', () => {
    const pubs = loadYaml(tempYaml(validPub), publicationsSchema);
    expect(pubs).toHaveLength(1);
    expect(pubs[0].equal_contribution).toEqual([]);
    expect(pubs[0].links).toEqual([]);
  });

  it('names the file and field when data is invalid', () => {
    const path = tempYaml(validPub.replace('year: 2026', 'year: soon'));
    expect(() => loadYaml(path, publicationsSchema)).toThrow(/data\.yaml[\s\S]*year/);
  });

  it('rejects equal-contribution names that are not authors', () => {
    const path = tempYaml(`${validPub}  equal_contribution: [C Three]\n`);
    expect(() => loadYaml(path, publicationsSchema)).toThrow(/equal_contribution/);
  });
});

describe('repository data files', () => {
  it('profile.yaml is valid', () => {
    expect(loadProfile().name).toBe('Sze Jue Yang');
  });

  it('publications.yaml is valid and lists the profile owner on every paper', () => {
    const { name } = loadProfile();
    const pubs = loadPublications();
    expect(pubs.length).toBeGreaterThan(0);
    for (const pub of pubs) expect(pub.authors).toContain(name);
  });
});
~~~~

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run src/lib/data.test.ts`
Expected: FAIL — cannot resolve `./data`.

- [ ] **Step 3: Implement**

**File: `src/lib/schemas.ts`**
~~~~ts
import { z } from 'astro/zod';

export const linkSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
});

export const publicationSchema = z
  .object({
    title: z.string().min(1),
    url: z.url(),
    year: z.number().int().min(2000).max(2100),
    venue: z.string().min(1),
    authors: z.array(z.string().min(1)).min(1),
    equal_contribution: z.array(z.string().min(1)).default([]),
    links: z.array(linkSchema).default([]),
  })
  .refine((pub) => pub.equal_contribution.every((name) => pub.authors.includes(name)), {
    message: 'every equal_contribution name must also appear in authors',
    path: ['equal_contribution'],
  });

export const publicationsSchema = z.array(publicationSchema);

export const periodSchema = z.object({
  title: z.string().min(1),
  org: z.string().min(1),
  start: z.string().min(1),
  end: z.string().min(1).optional(),
  note: z.string().min(1).optional(),
});

export const profileSchema = z.object({
  name: z.string().min(1),
  display_name: z.string().min(1),
  description: z.string().min(1),
  links: z.array(linkSchema).min(1),
  experience: z.array(periodSchema),
  education: z.array(periodSchema),
});

export type Link = z.infer<typeof linkSchema>;
export type Publication = z.infer<typeof publicationSchema>;
export type Period = z.infer<typeof periodSchema>;
export type Profile = z.infer<typeof profileSchema>;
~~~~

**File: `src/lib/data.ts`**
~~~~ts
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { z } from 'astro/zod';
import { profileSchema, publicationsSchema, type Profile, type Publication } from './schemas';

export function loadYaml<S extends z.ZodType>(path: string, schema: S): z.output<S> {
  const absolute = resolve(process.cwd(), path);
  const raw: unknown = parse(readFileSync(absolute, 'utf8'));
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid data in ${path}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export const loadProfile = (): Profile => loadYaml('src/data/profile.yaml', profileSchema);

export const loadPublications = (): Publication[] =>
  loadYaml('src/data/publications.yaml', publicationsSchema);
~~~~

- [ ] **Step 4: Add the data files** (needed by the "repository data files" tests)

**File: `src/data/profile.yaml`**
~~~~yaml
# `name` must match how you appear in publication author lists; it is shown in bold there.
name: Sze Jue Yang
display_name: Sze Jue (Jason) Yang
description: Researcher building sovereign language models for Malaysia; also works on LLM evaluation for low-resource languages and machine learning security.

links:
  - label: Email
    url: mailto:szejue.yang@gmail.com
  - label: Google Scholar
    url: https://scholar.google.com/citations?user=wvhSS-kAAAAJ
  - label: GitHub
    url: https://github.com/jasonyang429
  - label: LinkedIn
    url: https://www.linkedin.com/in/jasonyang429/

# Leave `end` out for a current role; it shows as "Present".
# DRAFT: roles and dates below were inferred from public pages and need confirming.
experience:
  - title: Researcher, sovereign language models for Malaysia
    org: YTL AI Labs
    start: "2025"
  - title: Research Assistant (advised by Khoa D. Doan)
    org: VinUniversity
    start: "2023"
    end: "2025"

education:
  - title: Computer Science (advised by Chee Seng Chan)
    org: Universiti Malaya
    start: "2019"
    end: "2023"
~~~~

**File: `src/data/publications.yaml`**
~~~~yaml
# Newest first within each year. `authors` must spell your name exactly as `name` in profile.yaml.
# Venue labels: short form; add "(Oral)" or "(Spotlight)" only when it applies.
- title: "Rethinking Molecular Graph Backdoors under Chemistry-aware Admission"
  url: https://openreview.net/forum?id=Oo98xlurzU
  year: 2026
  venue: NeurIPS 2026
  authors: [Thinh T. H. Nguyen, Sze Jue Yang, Khoa D. Doan, Chee Seng Chan, Kok-Seng Wong]
  links:
    - { label: arXiv, url: "https://arxiv.org/abs/2606.23361" }
    - { label: OpenReview, url: "https://openreview.net/forum?id=Oo98xlurzU" }

- title: "Between Multiple Choice and Open Response: Evaluating LLMs with Option-Free Deterministic Scoring"
  url: https://aclanthology.org/2026.emnlp-main.844/
  year: 2026
  venue: EMNLP 2026 Main
  authors: [ZhongKen Hew, Sze Jue Yang, Chee Seng Chan]
  equal_contribution: [ZhongKen Hew, Sze Jue Yang]
  links:
    - { label: paper, url: "https://aclanthology.org/2026.emnlp-main.844/" }

- title: "Think Fast, Plan Selectively: Adaptive Deliberation for Efficient Data-Driven MPC"
  url: https://arxiv.org/abs/2609.32591
  year: 2026
  venue: arXiv preprint
  authors: [Yi Xian Goh, Sze Jue Yang, Hao Luan]
  links:
    - { label: arXiv, url: "https://arxiv.org/abs/2609.32591" }

- title: "Banking Done Right: Redefining Retail Banking with Language-Centric AI"
  url: https://aclanthology.org/2025.emnlp-industry.45/
  year: 2025
  venue: EMNLP 2025 Industry Track
  authors: [Xin Jie Chua, Jeraelyn Ming Li Tan, Jia Xuan Tan, Soon Chang Poh, Yi Xian Goh, Debbie Hui Tian Choong, Chee Mun Foong, Sze Jue Yang, Chee Seng Chan]
  links:
    - { label: paper, url: "https://aclanthology.org/2025.emnlp-industry.45/" }
    - { label: arXiv, url: "https://arxiv.org/abs/2510.07645" }

- title: "Synthesizing Physical Backdoor Datasets: An Automated Framework Leveraging Deep Generative Models"
  url: https://openreview.net/forum?id=Nn3kKQDsw8
  year: 2025
  venue: ICLR 2025 Workshop DATA-FM
  authors: [Sze Jue Yang, Chinh D. La, Quang H. Nguyen, Kok-Seng Wong, Anh Tuan Tran, Chee Seng Chan, Khoa D. Doan]
  links:
    - { label: arXiv, url: "https://arxiv.org/abs/2312.03419" }
    - { label: OpenReview, url: "https://openreview.net/forum?id=Nn3kKQDsw8" }

- title: "FLAT: Revealing Hidden Latent-Conditioned Backdoor Failures in Federated Learning"
  url: https://arxiv.org/abs/2508.04064
  year: 2025
  venue: arXiv preprint
  authors: [Tuan Nguyen, Sze Jue Yang, Khoa D. Doan, Chee Seng Chan, Kok-Seng Wong]
  links:
    - { label: arXiv, url: "https://arxiv.org/abs/2508.04064" }

- title: "MyCulture: Exploring Malaysia's Diverse Culture under Low-Resource Language Constraints"
  url: https://arxiv.org/abs/2508.05429
  year: 2025
  venue: arXiv preprint
  authors: [Zhong Ken Hew, Jia Xin Low, Sze Jue Yang, Chee Seng Chan]
  links:
    - { label: arXiv, url: "https://arxiv.org/abs/2508.05429" }

- title: "MalayMMLU: A Multitask Benchmark for the Low-Resource Malay Language"
  url: https://aclanthology.org/2024.findings-emnlp.36/
  year: 2024
  venue: EMNLP 2024 Findings
  authors: [Soon Chang Poh, Sze Jue Yang, Jeraelyn Ming Li Tan, Lawrence Leroy Tze Yao Chieng, Jia Xuan Tan, Zhenyu Yu, Chee Mun Foong, Chee Seng Chan]
  links:
    - { label: paper, url: "https://aclanthology.org/2024.findings-emnlp.36/" }

- title: "A Deep Learning-Based Pipeline for Analyzing the Influences of Interfacial Mechanochemical Microenvironments on Spheroid Invasion Using Differential Interference Contrast Microscopic Images"
  url: https://doi.org/10.1016/j.mtbio.2023.100820
  year: 2023
  venue: Materials Today Bio 2023
  authors: [Thi Kim Ngan Ngo, Sze Jue Yang, Bin-Hsu Mao, Thi Kim Mai Nguyen, Qi Ding Ng, Yao-Lung Kuo, Jui-Hung Tsai, Shier Nee Saw, Ting-Yuan Tu]
  links:
    - { label: paper, url: "https://doi.org/10.1016/j.mtbio.2023.100820" }

- title: "Everyone Can Attack: Repurpose Lossy Compression as a Natural Backdoor Attack"
  url: https://arxiv.org/abs/2308.16684
  year: 2023
  venue: arXiv preprint
  authors: [Sze Jue Yang, Quang Nguyen, Chee Seng Chan, Khoa D. Doan]
  links:
    - { label: arXiv, url: "https://arxiv.org/abs/2308.16684" }
~~~~

- [ ] **Step 5: Run the tests to see them pass**

Run: `npx vitest run src/lib/data.test.ts`
Expected: 5 passed.

- [ ] **Step 6: Commit**

```bash
git add src/lib/schemas.ts src/lib/data.ts src/lib/data.test.ts src/data/profile.yaml src/data/publications.yaml
git commit -m "feat: validated YAML data for profile and publications"
```

---

### Task 3: Publication formatting and dates (TDD)

**Files:**
- Create: `src/lib/publications.ts`, `src/lib/format.ts`
- Test: `src/lib/publications.test.ts`, `src/lib/format.test.ts`

- [ ] **Step 1: Write the failing tests**

**File: `src/lib/publications.test.ts`**
~~~~ts
import { describe, expect, it } from 'vitest';
import { authorViews, groupByYear } from './publications';
import type { Publication } from './schemas';

const pub = (title: string, year: number, extra: Partial<Publication> = {}): Publication => ({
  title,
  url: 'https://example.com',
  year,
  venue: 'Venue',
  authors: ['A One', 'Me Self', 'C Three'],
  equal_contribution: [],
  links: [],
  ...extra,
});

describe('authorViews', () => {
  it('marks the site owner', () => {
    const views = authorViews(pub('P', 2026), 'Me Self');
    expect(views.map((v) => v.isSelf)).toEqual([false, true, false]);
  });

  it('marks equal-contribution authors', () => {
    const views = authorViews(pub('P', 2026, { equal_contribution: ['A One', 'Me Self'] }), 'Me Self');
    expect(views.map((v) => v.isEqual)).toEqual([true, true, false]);
  });
});

describe('groupByYear', () => {
  it('groups newest year first and keeps file order within a year', () => {
    const groups = groupByYear([pub('old', 2023), pub('new-a', 2026), pub('mid', 2025), pub('new-b', 2026)]);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025, 2023]);
    expect(groups[0].items.map((p) => p.title)).toEqual(['new-a', 'new-b']);
  });

  it('returns no groups for no publications', () => {
    expect(groupByYear([])).toEqual([]);
  });
});
~~~~

**File: `src/lib/format.test.ts`**
~~~~ts
import { describe, expect, it } from 'vitest';
import { formatDate } from './format';

describe('formatDate', () => {
  it('formats in UTC so the day never shifts with the build machine time zone', () => {
    expect(formatDate(new Date('2026-12-11T00:00:00Z'))).toBe('11 Dec 2026');
  });
});
~~~~

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/lib/publications.test.ts src/lib/format.test.ts`
Expected: FAIL — cannot resolve `./publications` and `./format`.

- [ ] **Step 3: Implement**

**File: `src/lib/publications.ts`**
~~~~ts
import type { Publication } from './schemas';

export interface AuthorView {
  name: string;
  isSelf: boolean;
  isEqual: boolean;
}

export interface YearGroup {
  year: number;
  items: Publication[];
}

export function authorViews(pub: Publication, selfName: string): AuthorView[] {
  return pub.authors.map((name) => ({
    name,
    isSelf: name === selfName,
    isEqual: pub.equal_contribution.includes(name),
  }));
}

export function groupByYear(pubs: readonly Publication[]): YearGroup[] {
  const years = [...new Set(pubs.map((p) => p.year))].sort((a, b) => b - a);
  return years.map((year) => ({ year, items: pubs.filter((p) => p.year === year) }));
}
~~~~

**File: `src/lib/format.ts`**
~~~~ts
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatDate = (date: Date): string => dateFormat.format(date);
~~~~

- [ ] **Step 4: Run all tests**

Run: `npm test`
Expected: all tests pass (5 + 4 + 1 = 10).

- [ ] **Step 5: Commit**

```bash
git add src/lib/publications.ts src/lib/publications.test.ts src/lib/format.ts src/lib/format.test.ts
git commit -m "feat: publication author marks, year grouping, date format"
```

---

### Task 4: Content collections and the global stylesheet

**Files:**
- Create: `src/content.config.ts`, `src/lib/posts.ts`, `src/content/projects/.gitkeep`, `src/styles/global.css`

- [ ] **Step 1: Collections and the published-entries helper**

**File: `src/content.config.ts`**
~~~~ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const entrySchema = z.object({
  title: z.string().min(1),
  date: z.coerce.date(),
  summary: z.string().min(1),
  draft: z.boolean().default(false),
  toc: z.boolean().default(false),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: entrySchema,
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: entrySchema,
});

export const collections = { blog, projects };
~~~~

**File: `src/lib/posts.ts`**
~~~~ts
import { getCollection, type CollectionEntry } from 'astro:content';

export type EntryCollection = 'blog' | 'projects';

/** Non-draft entries, newest first. Drafts are included only in `astro dev`. */
export async function getPublished<C extends EntryCollection>(collection: C): Promise<CollectionEntry<C>[]> {
  const entries = await getCollection(collection, (entry) => import.meta.env.DEV || !entry.data.draft);
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
~~~~

Create the folder and an empty placeholder so the projects loader has a folder:

```bash
mkdir -p src/content/projects && touch src/content/projects/.gitkeep
```

- [ ] **Step 2: Stylesheet**

**File: `src/styles/global.css`**
~~~~css
:root {
  --serif: 'Source Serif 4 Variable', Georgia, serif;
  --sans: 'Inter Variable', -apple-system, 'Segoe UI', Roboto, sans-serif;
  --mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  --bg: #ffffff;
  --text: #282828;
  --muted: #676767;
  --faint: #a3a3a3;
  --rule: #e6e6e6;
  --code-bg: #f6f6f6;
  --column: 660px;
  color-scheme: light dark;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #161616;
    --text: #e4e4e4;
    --muted: #a0a0a0;
    --faint: #6e6e6e;
    --rule: #2e2e2e;
    --code-bg: #1f1f1f;
  }
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font: 17px/1.6 var(--serif);
  -webkit-font-smoothing: antialiased;
}

a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--faint);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.18em;
}

a:hover {
  text-decoration-color: currentColor;
}

/* Header and footer */
.site-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 1.25rem 1.5rem;
  font: 400 15px/1.4 var(--sans);
}

.wordmark {
  text-decoration: none;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

.site-header nav {
  display: flex;
  gap: 1.25rem;
}

.site-header nav a {
  text-decoration: none;
  color: var(--muted);
}

.site-header nav a:hover,
.site-header nav a[aria-current='page'] {
  color: var(--text);
}

main {
  max-width: calc(var(--column) + 3rem);
  margin: 0 auto;
  padding: 2rem 1.5rem 4rem;
}

.site-footer {
  max-width: calc(var(--column) + 3rem);
  margin: 0 auto;
  padding: 2rem 1.5rem 3rem;
  font: 13px/1.4 var(--sans);
  color: var(--faint);
}

/* Headings and shared text styles */
h1,
h2,
h3 {
  font-family: var(--sans);
  font-weight: 500;
  line-height: 1.3;
}

h1 {
  font-size: 1.9rem;
  margin: 0 0 0.5rem;
}

h2 {
  font-size: 1.25rem;
  margin: 3rem 0 1rem;
}

h3 {
  font-size: 1.05rem;
  margin: 2rem 0 0.75rem;
}

.label {
  font: 500 13px/1.4 var(--sans);
  color: var(--muted);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin: 0 0 0.5rem;
}

.muted {
  color: var(--muted);
}

/* Homepage */
.hero h1 {
  font-size: 2.1rem;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  padding: 0;
  margin: 1.25rem 0 0;
  list-style: none;
  font: 15px/1.5 var(--sans);
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.section-heading a {
  font: 14px/1.4 var(--sans);
  color: var(--muted);
}

/* Publications */
.pub-year {
  margin: 1.75rem 0 0.5rem;
}

.pub-list,
.post-list,
.timeline {
  list-style: none;
  padding: 0;
  margin: 0;
}

.pub {
  margin: 0 0 1.25rem;
}

.pub-title {
  font-weight: 600;
  text-decoration: none;
}

.pub-title:hover {
  text-decoration: underline;
}

.pub-authors,
.pub-meta {
  margin: 0.15rem 0 0;
  font-size: 0.95rem;
}

.pub-meta {
  font: 14px/1.5 var(--sans);
  color: var(--muted);
}

.pub-meta a {
  color: var(--muted);
}

/* Post and project lists */
.post-list li {
  display: grid;
  grid-template-columns: 7.5rem 1fr;
  gap: 0 1rem;
  margin: 0 0 1rem;
}

.post-list time {
  font: 14px/1.9 var(--sans);
  color: var(--muted);
}

.post-list p {
  grid-column: 2;
  margin: 0.1rem 0 0;
  font-size: 0.95rem;
}

.draft-tag {
  margin-left: 0.5rem;
  font: 12px/1 var(--sans);
  color: var(--faint);
  text-transform: uppercase;
}

/* Experience and education */
.timeline li {
  display: grid;
  grid-template-columns: 7.5rem 1fr;
  gap: 0 1rem;
  margin: 0 0 0.75rem;
}

.timeline .when {
  font: 14px/1.9 var(--sans);
  color: var(--muted);
}

.timeline p {
  margin: 0;
}

@media (max-width: 560px) {
  .post-list li,
  .timeline li {
    grid-template-columns: 1fr;
  }

  .post-list p {
    grid-column: 1;
  }
}

/* Blog posts and project pages */
.entry-header {
  text-align: center;
  margin: 1rem 0 3rem;
}

.entry-header .meta {
  font: 14px/1.5 var(--sans);
  color: var(--muted);
  margin: 0;
}

.toc {
  margin: 0 0 2.5rem;
  padding: 0 0 1rem;
  border-bottom: 1px solid var(--rule);
  font: 15px/1.6 var(--sans);
}

.toc ol {
  margin: 0;
  padding-left: 1.25rem;
}

.toc .depth-3 {
  margin-left: 1rem;
  list-style: circle;
}

.prose {
  counter-reset: sidenote;
}

.prose img,
.prose video {
  max-width: 100%;
  height: auto;
}

.prose figure {
  margin: 2rem 0;
}

.prose figcaption {
  font: 14px/1.5 var(--sans);
  color: var(--muted);
  margin-top: 0.5rem;
}

.prose blockquote {
  margin: 1.5rem 0;
  padding-left: 1rem;
  border-left: 2px solid var(--rule);
  color: var(--muted);
}

.prose table {
  border-collapse: collapse;
  width: 100%;
  font: 15px/1.5 var(--sans);
  display: block;
  overflow-x: auto;
}

.prose th,
.prose td {
  padding: 0.4rem 0.75rem;
  border-bottom: 1px solid var(--rule);
  text-align: left;
}

/* Code */
code {
  font-family: var(--mono);
  font-size: 0.85em;
}

:not(pre) > code {
  background: var(--code-bg);
  padding: 0.1em 0.3em;
  border-radius: 3px;
}

pre.astro-code {
  padding: 1rem;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 14px;
  line-height: 1.5;
}

@media (prefers-color-scheme: dark) {
  .astro-code,
  .astro-code span {
    color: var(--shiki-dark) !important;
    background-color: var(--shiki-dark-bg) !important;
  }
}

/* Math: long display equations scroll inside their own box instead of widening the page */
.katex {
  font-size: 1.05em;
}

.katex-display {
  overflow-x: auto;
  overflow-y: hidden;
  padding: 0.25rem 0;
  scrollbar-width: thin;
  scrollbar-color: var(--rule) transparent;
}

@media (max-width: 560px) {
  .katex-display > .katex {
    font-size: 0.95em;
  }
}

/* Sidenotes: inline under the text on narrow screens, in the right margin on wide ones */
.sidenote-ref {
  counter-increment: sidenote;
}

.sidenote-ref::after {
  content: counter(sidenote);
  font: 600 0.65em/1 var(--sans);
  vertical-align: super;
  margin-left: 1px;
  color: var(--muted);
}

.sidenote {
  display: block;
  margin: 0.5rem 0 0.75rem 1rem;
  font: 13.5px/1.5 var(--sans);
  color: var(--muted);
}

.sidenote::before {
  content: counter(sidenote) '. ';
}

@media (min-width: 1200px) {
  .sidenote {
    float: right;
    clear: right;
    width: 220px;
    margin: 0.3rem -260px 1rem 0;
  }
}
~~~~

- [ ] **Step 3: Commit**

```bash
git add src/content.config.ts src/lib/posts.ts src/content/projects/.gitkeep src/styles/global.css
git commit -m "feat: content collections and global styles with dark theme"
```

---

### Task 5: Layouts and components

**Files:**
- Create: `src/layouts/Base.astro`, `src/layouts/Entry.astro`, `src/components/Sidenote.astro`, `src/components/PublicationList.astro`, `src/components/ExperienceList.astro`, `src/components/PostList.astro`

- [ ] **Step 1: Write the files**

**File: `src/layouts/Base.astro`**
~~~~astro
---
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/inter';
import 'katex/dist/katex.min.css';
import '../styles/global.css';
import { loadProfile } from '../lib/data';
import { getPublished } from '../lib/posts';

interface Props {
  title?: string;
  description?: string;
  /** false for pages search engines should skip, such as the 404 page */
  indexable?: boolean;
}

const profile = loadProfile();
const { title, description = profile.description, indexable = true } = Astro.props;
const pageTitle = title ? `${title} · ${profile.display_name}` : profile.display_name;
const path = Astro.url.pathname;
const hasProjects = (await getPublished('projects')).length > 0;
const current = (prefix: string) => (path.startsWith(prefix) ? 'page' : undefined);
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <title>{pageTitle}</title>
    <meta name="description" content={description} />
    {indexable ? <link rel="canonical" href={new URL(path, Astro.site)} /> : <meta name="robots" content="noindex" />}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  </head>
  <body>
    <header class="site-header">
      <a class="wordmark" href="/">Jason Yang</a>
      <nav aria-label="Main">
        <a href="/blog/" aria-current={current('/blog')}>Blog</a>
        {hasProjects && <a href="/projects/" aria-current={current('/projects')}>Projects</a>}
      </nav>
    </header>
    <main>
      <slot />
    </main>
    <footer class="site-footer">© {new Date().getFullYear()} {profile.name}</footer>
  </body>
</html>
~~~~

**File: `src/layouts/Entry.astro`**
~~~~astro
---
import type { MarkdownHeading } from 'astro';
import Base from './Base.astro';
import { formatDate } from '../lib/format';

interface Props {
  title: string;
  date: Date;
  summary: string;
  toc: boolean;
  headings: MarkdownHeading[];
}

const { title, date, summary, toc, headings } = Astro.props;
const tocItems = headings.filter((h) => h.depth === 2 || h.depth === 3);
---

<Base title={title} description={summary}>
  <article>
    <header class="entry-header">
      <h1>{title}</h1>
      <p class="meta"><time datetime={date.toISOString()}>{formatDate(date)}</time></p>
    </header>
    {
      toc && tocItems.length > 0 && (
        <nav class="toc" aria-label="Contents">
          <p class="label">Contents</p>
          <ol>
            {tocItems.map((h) => (
              <li class={`depth-${h.depth}`}>
                <a href={`#${h.slug}`}>{h.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      )
    }
    <div class="prose">
      <slot />
    </div>
  </article>
</Base>
~~~~

**File: `src/components/Sidenote.astro`**
~~~~astro
---
// Usage in .mdx: text<Sidenote>Margin note text.</Sidenote> continues.
// Numbering comes from the CSS counter on `.prose`, so notes never need manual numbers.
---

<span class="sidenote-ref" aria-hidden="true"></span><span class="sidenote" role="note"><slot /></span>
~~~~

**File: `src/components/PublicationList.astro`**
~~~~astro
---
import { authorViews, groupByYear } from '../lib/publications';
import type { Publication } from '../lib/schemas';

interface Props {
  publications: Publication[];
  selfName: string;
}

const { publications, selfName } = Astro.props;
const groups = groupByYear(publications);
---

{
  groups.map((group) => (
    <section>
      <h3 class="label pub-year">{group.year}</h3>
      <ol class="pub-list">
        {group.items.map((pub) => {
          const authors = authorViews(pub, selfName);
          const hasEqual = authors.some((a) => a.isEqual);
          return (
            <li class="pub">
              <a class="pub-title" href={pub.url}>
                {pub.title}
              </a>
              <p class="pub-authors">
                {authors.map((a, i) => (
                  <>
                    {i > 0 && ', '}
                    {a.isSelf ? (
                      <strong>
                        {a.name}
                        {a.isEqual && '*'}
                      </strong>
                    ) : (
                      <>
                        {a.name}
                        {a.isEqual && '*'}
                      </>
                    )}
                  </>
                ))}
                {hasEqual && <span class="muted"> (*equal contribution)</span>}
              </p>
              <p class="pub-meta">
                {pub.venue}
                {pub.links.map((link) => (
                  <>
                    {' · '}
                    <a href={link.url}>{link.label}</a>
                  </>
                ))}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  ))
}
~~~~

**File: `src/components/ExperienceList.astro`**
~~~~astro
---
import type { Period } from '../lib/schemas';

interface Props {
  items: Period[];
}

const { items } = Astro.props;
---

<ul class="timeline">
  {
    items.map((item) => (
      <li>
        <span class="when">
          {item.start} – {item.end ?? 'Present'}
        </span>
        <div>
          <p>
            {item.title}, <span class="muted">{item.org}</span>
          </p>
          {item.note && <p class="muted">{item.note}</p>}
        </div>
      </li>
    ))
  }
</ul>
~~~~

**File: `src/components/PostList.astro`**
~~~~astro
---
import type { CollectionEntry } from 'astro:content';
import { formatDate } from '../lib/format';

interface Props {
  entries: CollectionEntry<'blog' | 'projects'>[];
  base: '/blog/' | '/projects/';
}

const { entries, base } = Astro.props;
---

<ul class="post-list">
  {
    entries.map((entry) => (
      <li>
        <time datetime={entry.data.date.toISOString()}>{formatDate(entry.data.date)}</time>
        <a href={`${base}${entry.id}/`}>
          {entry.data.title}
          {entry.data.draft && <span class="draft-tag">draft</span>}
        </a>
        <p class="muted">{entry.data.summary}</p>
      </li>
    ))
  }
</ul>
~~~~

- [ ] **Step 2: Commit**

```bash
git add src/layouts src/components
git commit -m "feat: base and entry layouts, publication, experience and post lists"
```

---

### Task 6: Pages, intro, sample post

**Files:**
- Create: `src/data/intro.md`, `src/pages/index.astro`, `src/pages/blog/index.astro`, `src/pages/blog/[...id].astro`, `src/pages/projects/[...slug].astro`, `src/pages/404.astro`, `src/content/blog/math-sample.mdx`

- [ ] **Step 1: Write the files**

**File: `src/data/intro.md`**
~~~~md
I'm Jason, a researcher in Kuala Lumpur building **sovereign language models for Malaysia**: models that understand Malay, Malaysia's other languages and its cultures, and that Malaysian institutions can own and trust.

My research follows two threads. The first is evaluating and adapting large language models for low-resource languages and cultures, such as [MalayMMLU](https://aclanthology.org/2024.findings-emnlp.36/) and [MyCulture](https://arxiv.org/abs/2508.05429). The second is the security of machine learning systems, especially backdoor attacks on vision, federated and graph models.

Before this, I was a research assistant with [Khoa D. Doan](https://khoadoan.me) at VinUniversity, and I was advised by [Chee Seng Chan](http://cs-chan.com) at Universiti Malaya.
~~~~

**File: `src/pages/index.astro`**
~~~~astro
---
import Base from '../layouts/Base.astro';
import PublicationList from '../components/PublicationList.astro';
import ExperienceList from '../components/ExperienceList.astro';
import PostList from '../components/PostList.astro';
import { Content as Intro } from '../data/intro.md';
import { loadProfile, loadPublications } from '../lib/data';
import { getPublished } from '../lib/posts';

const RECENT_POSTS = 3;
const profile = loadProfile();
const publications = loadPublications();
const recent = (await getPublished('blog')).slice(0, RECENT_POSTS);
---

<Base>
  <section class="hero">
    <h1>{profile.display_name}</h1>
    <Intro />
    <ul class="links">
      {profile.links.map((link) => <li><a href={link.url}>{link.label}</a></li>)}
    </ul>
  </section>

  {
    recent.length > 0 && (
      <section id="writing">
        <div class="section-heading">
          <h2>Recent writing</h2>
          <a href="/blog/">All posts</a>
        </div>
        <PostList entries={recent} base="/blog/" />
      </section>
    )
  }

  <section id="publications">
    <h2>Publications</h2>
    <PublicationList publications={publications} selfName={profile.name} />
  </section>

  <section id="experience">
    <h2>Experience</h2>
    <ExperienceList items={profile.experience} />
    <h2>Education</h2>
    <ExperienceList items={profile.education} />
  </section>
</Base>
~~~~

**File: `src/pages/blog/index.astro`**
~~~~astro
---
import Base from '../../layouts/Base.astro';
import PostList from '../../components/PostList.astro';
import { getPublished } from '../../lib/posts';

const posts = await getPublished('blog');
---

<Base title="Blog">
  <h1>Blog</h1>
  {posts.length > 0 ? <PostList entries={posts} base="/blog/" /> : <p class="muted">No posts yet.</p>}
</Base>
~~~~

**File: `src/pages/blog/[...id].astro`**
~~~~astro
---
import { render } from 'astro:content';
import Entry from '../../layouts/Entry.astro';
import { getPublished } from '../../lib/posts';

export async function getStaticPaths() {
  const posts = await getPublished('blog');
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}

const { post } = Astro.props;
const { Content, headings } = await render(post);
---

<Entry {...post.data} headings={headings}>
  <Content />
</Entry>
~~~~

**File: `src/pages/projects/[...slug].astro`**
~~~~astro
---
// One file builds both /projects/ (only when at least one project exists) and /projects/<id>/.
import { render, type CollectionEntry } from 'astro:content';
import Base from '../../layouts/Base.astro';
import Entry from '../../layouts/Entry.astro';
import PostList from '../../components/PostList.astro';
import { getPublished } from '../../lib/posts';

type Props = { project: CollectionEntry<'projects'> } | { all: CollectionEntry<'projects'>[] };

export async function getStaticPaths() {
  const projects = await getPublished('projects');
  if (projects.length === 0) return [];
  return [
    { params: { slug: undefined }, props: { all: projects } },
    ...projects.map((project) => ({ params: { slug: project.id }, props: { project } })),
  ];
}

const props = Astro.props as Props;
const rendered = 'project' in props ? await render(props.project) : null;
---

{
  'project' in props && rendered ? (
    <Entry {...props.project.data} headings={rendered.headings}>
      <rendered.Content />
    </Entry>
  ) : (
    'all' in props && (
      <Base title="Projects">
        <h1>Projects</h1>
        <PostList entries={props.all} base="/projects/" />
      </Base>
    )
  )
}
~~~~

**File: `src/pages/404.astro`**
~~~~astro
---
import Base from '../layouts/Base.astro';
---

<Base title="Not found" indexable={false}>
  <h1>Page not found</h1>
  <p>That page doesn't exist. Try the <a href="/">homepage</a> or the <a href="/blog/">blog</a>.</p>
</Base>
~~~~

**File: `src/content/blog/math-sample.mdx`**
~~~~mdx
---
title: A sample post with formulas
date: 2026-12-11
summary: Checks inline and display math, margin notes, code and tables. Hidden from the built site.
draft: true
toc: true
---

import Sidenote from '../../components/Sidenote.astro';

## Inline and display math

Scaled dot-product attention mixes values $V$ with weights from queries $Q$ and keys $K$.<Sidenote>Vaswani et al., 2017. The $\sqrt{d_k}$ keeps the softmax away from saturation when $d_k$ is large.</Sidenote>

$$
\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right) V
$$

A deliberately long equation, to check that it scrolls instead of overflowing on a phone:

$$
\mathcal{L}(\theta) = -\frac{1}{N}\sum_{i=1}^{N}\sum_{t=1}^{T_i}\log p_\theta\left(y_{i,t}\mid y_{i,<t}, x_i\right) + \lambda_1\lVert\theta\rVert_2^2 + \lambda_2\sum_{l=1}^{L}\operatorname{KL}\left(q_\phi(z_l\mid x)\,\Vert\,p(z_l)\right)
$$

## Margin notes and code

A second note shows that numbering continues.<Sidenote>Notes number themselves with a CSS counter.</Sidenote>

```python
def softmax(x):
    e = np.exp(x - x.max())
    return e / e.sum()
```

### A small table

| Model | Accuracy |
|---|---|
| Baseline | 61.2 |
| Ours | 68.9 |
~~~~

- [ ] **Step 2: Build and type-check**

Run: `npm run check && npm run build`
Expected: `0 errors`; build lists `/index.html`, `/blog/index.html`, `/404.html`, `/cv/index.html`, `/publications/index.html`; no `/blog/math-sample/` (draft) and no `/projects/` (none yet).

- [ ] **Step 3: Commit**

```bash
git add src/data/intro.md src/pages src/content/blog/math-sample.mdx
git commit -m "feat: homepage, blog, project routes and a draft math sample"
```

---

### Task 7: Deployment workflow and README

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md`

- [ ] **Step 1: Write the files**

**File: `.github/workflows/deploy.yml`**
~~~~yaml
name: Deploy site

on:
  push:
    branches: [master]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run check
      - run: npm run build
      - uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
~~~~

**File: `README.md`**
~~~~md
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
~~~~

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: build, test and deploy to GitHub Pages"
```

---

### Task 8: Verification

- [ ] **Step 1: Full test, check and build**

Run: `npm test && npm run check && npm run build`
Expected: all pass, `0 errors`.

- [ ] **Step 2: Link check on the built site**

```bash
grep -rhoE 'href="[^"#]+' dist --include=*.html | sed 's/href="//' | sort -u > /tmp/site-links.txt
while read -r u; do
  case "$u" in
    http*) code=$(curl -s -o /dev/null -w '%{http_code}' -L -A 'Mozilla/5.0' --max-time 20 "$u") ;;
    mailto:*) continue ;;
    /*) f="dist${u%/}"; { [ -f "$f" ] || [ -f "$f/index.html" ] || [ -f "$f.html" ]; } && code=200 || code=404 ;;
    *) continue ;;
  esac
  [ "$code" = 200 ] || echo "$code $u"
done < /tmp/site-links.txt
```
Expected: no output except known bot-blocking hosts (LinkedIn returns 999 to scripts; check it by hand).

- [ ] **Step 3: Visual check in the browser pane**

Start `npm run dev` (drafts visible). Check `/`, `/blog/`, `/blog/math-sample/`, `/404` at desktop width and at 375px, in light and dark colour schemes:
- display equations render, and the long one scrolls inside its box at 375px with no page-wide horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`);
- sidenotes sit in the margin at ≥1200px and inline below the text on narrow screens;
- your name is bold in every publication, and the equal-contribution mark shows on the EMNLP 2026 paper;
- code blocks switch theme in dark mode.

- [ ] **Step 4: Fix anything found, re-run Steps 1–3, commit fixes**
