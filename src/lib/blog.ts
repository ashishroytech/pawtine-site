import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

/** Published posts, newest first. Drafts only in `npm run dev`, never in a production build. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

export const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** "food-safety" → "food safety" */
export const tagLabel = (tag: string) => tag.replace(/-/g, ' ');

export const postUrl = (p: Post) => `/blog/${p.id}/`;

/** Share image made by scripts/og-blog.mjs. */
export const postOgImage = (p: Post) => `/images/og/blog/${p.id}.jpg`;

/** Posts shown together in the "Christmas and New Year" banner, in reading order. */
export const HOLIDAY_SERIES = [
  { id: 'christmas-foods-dogs-cats', label: 'Christmas foods' },
  { id: 'christmas-lilies-plants-decorations', label: 'Lilies, plants and decorations' },
  { id: 'new-years-eve-fireworks-pets', label: 'New Year’s Eve fireworks' },
];

/**
 * Up to `count` other posts that share a tag, best match first. Rare tags count for more than
 * common ones (sharing "ticks" says more than sharing "dogs"); ties go to the newer post.
 */
export function relatedPosts(post: Post, all: Post[], count = 2): Post[] {
  const freq = new Map<string, number>();
  for (const p of all) for (const t of p.data.tags) freq.set(t, (freq.get(t) ?? 0) + 1);
  return all
    .filter((p) => p.id !== post.id)
    .map((p) => ({ p, score: p.data.tags.filter((t) => post.data.tags.includes(t)).reduce((s, t) => s + 1 / (freq.get(t) ?? 1), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.data.date.valueOf() - a.p.data.date.valueOf())
    .slice(0, count)
    .map((x) => x.p);
}

/**
 * The <title> for a post: at most 60 characters. The full title stays as the H1; if it's too long
 * for search results, drop a trailing "(…)" or keep the part before the "?" or ":".
 */
export function postSeoTitle(title: string, max = 60): string {
  const noParen = title.replace(/\s*\([^)]*\)\s*$/, '');
  const q = title.indexOf('?');
  const c = title.indexOf(':');
  const cuts = [q > 15 ? title.slice(0, q + 1) : null, c > 15 ? title.slice(0, c) : null].filter((s): s is string => !!s);
  const tries = [
    `${title} | Pawtine Blog`,
    `${title} | Pawtine`,
    `${noParen} | Pawtine Blog`,
    `${noParen} | Pawtine`,
    title,
    noParen,
    ...cuts.flatMap((s) => [`${s} | Pawtine Blog`, `${s} | Pawtine`, s]),
  ];
  return tries.find((t) => t.length <= max) ?? `${title.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
