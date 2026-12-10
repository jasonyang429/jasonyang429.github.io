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
