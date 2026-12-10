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
