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
