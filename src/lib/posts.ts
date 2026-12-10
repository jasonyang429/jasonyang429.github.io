import { getCollection, type CollectionEntry } from 'astro:content';

export type EntryCollection = 'blog' | 'projects';

/** Non-draft entries, newest first. Drafts are included only in `astro dev`. */
export async function getPublished<C extends EntryCollection>(collection: C): Promise<CollectionEntry<C>[]> {
  const entries = await getCollection(collection, (entry) => import.meta.env.DEV || !entry.data.draft);
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
