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
