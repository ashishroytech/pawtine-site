import { z } from 'astro/zod';
import raw from '../data/foods.json';

export type Species = 'dog' | 'cat';
export type Verdict = 'SAFE' | 'CAREFUL' | 'DANGEROUS';

const verdict = z
  .string()
  .transform((v) => v.trim().toUpperCase())
  .pipe(z.enum(['SAFE', 'CAREFUL', 'DANGEROUS']));

const source = z.union([
  z.string().min(1),
  z.object({ name: z.string().min(1), url: z.url().optional() }),
]);

const food = z.object({
  sample: z.boolean().optional(),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase-with-dashes')
    .optional(),
  name: z.string().min(1),
  aliases: z.array(z.string()).nullish().transform((a) => a ?? []),
  dog_verdict: verdict,
  cat_verdict: verdict,
  dog_reason: z.string().min(1),
  cat_reason: z.string().min(1),
  /** Date the entry was last checked against its sources, YYYY-MM-DD. Shown as “Last reviewed”. */
  last_reviewed: z.iso.date().nullish(),
  notes: z.string().nullish().transform((n) => (n && n.trim() ? n.trim() : null)),
  // Accepts a list, or one string separated by commas/semicolons (as stored in the app's table).
  sources: z
    .union([z.string(), z.array(source)])
    .transform((s) => (typeof s === 'string' ? s.split(/[;,]/).map((x) => x.trim()).filter(Boolean) : s)),
});

const file = z.object({ _note: z.string().optional(), foods: z.array(food) });

/** Well-known sources get a link automatically when only the name is given. */
const KNOWN_SOURCES: Record<string, string> = {
  aspca: 'https://www.aspca.org/pet-care/aspca-poison-control/people-foods-avoid-feeding-your-pets',
  'rspca australia': 'https://kb.rspca.org.au/',
};

export interface Source {
  name: string;
  url?: string;
}

export interface Food {
  slug: string;
  name: string;
  aliases: string[];
  verdict: Record<Species, Verdict>;
  reason: Record<Species, string>;
  notes: string | null;
  sources: Source[];
  /** YYYY-MM-DD, or null if foods.json doesn't say. */
  lastReviewed: string | null;
  sample: boolean;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parse(): Food[] {
  const result = file.safeParse(raw);
  if (!result.success) {
    throw new Error(`src/data/foods.json is invalid:\n${result.error.message}`);
  }
  const foods = result.data.foods.map<Food>((f) => ({
    slug: f.slug ?? slugify(f.name),
    name: f.name.trim(),
    aliases: f.aliases,
    verdict: { dog: f.dog_verdict, cat: f.cat_verdict },
    reason: { dog: f.dog_reason.trim(), cat: f.cat_reason.trim() },
    notes: f.notes,
    lastReviewed: f.last_reviewed ?? null,
    sources: f.sources.map((s) =>
      typeof s === 'string' ? { name: s, url: KNOWN_SOURCES[s.toLowerCase()] } : s,
    ),
    sample: f.sample === true,
  }));

  const seen = new Set<string>();
  for (const f of foods) {
    if (seen.has(f.slug)) throw new Error(`foods.json: duplicate slug "${f.slug}" (${f.name})`);
    seen.add(f.slug);
  }
  return foods.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Sample entries are shown in `npm run dev` (or with SHOW_SAMPLE_FOODS=true) but are
 * never part of a normal production build, so unreviewed text can't go live.
 */
const showSamples = import.meta.env.DEV || process.env.SHOW_SAMPLE_FOODS === 'true';

export const allFoods: Food[] = parse().filter((f) => showSamples || !f.sample);

const undated = allFoods.filter((f) => !f.sample && !f.lastReviewed).map((f) => f.name);
if (undated.length && import.meta.env.PROD) {
  console.warn(`[foods] no last_reviewed date (pages show no “Last reviewed” line): ${undated.join(', ')}`);
}

/** Three other foods to link from a food page: same verdict first, then the rest, alphabetically. */
export function relatedFoods(food: Food, species: Species, n = 3): Food[] {
  const STOP = new Set(['the', 'and', 'can', 'for', 'our', 'are', 'not', 'but', 'with', 'like', 'this', 'that', 'they', 'which', 'cause', 'covered', 'sources', 'guidance', 'rspca', 'aspca', 'lists', 'harmful', 'dogs', 'cats', 'dog', 'cat', 'pets', 'may', 'use', 'ask', 'your', 'vet', 'before', 'sharing']);
  const words = (f: Food) =>
    new Set(`${f.name} ${f.aliases.join(' ')} ${f.reason[species]} ${f.notes ?? ''}`.toLowerCase().match(/[a-z]{3,}/g)?.filter((w) => !STOP.has(w)) ?? []);
  const mine = words(food);
  return allFoods
    .filter((f) => f.slug !== food.slug && f.sample === food.sample)
    .map((f) => {
      let score = 0;
      for (const w of words(f)) if (mine.has(w)) score++;
      if (f.verdict[species] === food.verdict[species]) score += 0.5;
      return { f, score };
    })
    .sort((a, b) => b.score - a.score || a.f.name.localeCompare(b.f.name))
    .slice(0, n)
    .map((x) => x.f);
}

/** “14 December 2026” from YYYY-MM-DD. */
export function formatReviewed(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export const speciesLabel: Record<Species, { singular: string; plural: string; path: string }> = {
  dog: { singular: 'dog', plural: 'dogs', path: '/can-dogs-eat/' },
  cat: { singular: 'cat', plural: 'cats', path: '/can-cats-eat/' },
};

export function foodUrl(food: Food, species: Species): string {
  return `${speciesLabel[species].path}${food.slug}/`;
}

/** A food name for mid-sentence use: lower case, but proper nouns keep their capital (Christmas cake). */
export function inSentence(name: string): string {
  return name.toLowerCase().replace(/\bchristmas\b/g, 'Christmas');
}

/**
 * The first sentence of every food page: the direct answer, e.g.
 * “No, grapes are dangerous for dogs.” / “Yes, dogs can eat bananas.” /
 * “Only with care: cheese is a careful food for dogs.”
 */
export function verdictSentence(food: Food, species: Species): string {
  const { plural } = speciesLabel[species];
  const name = inSentence(food.name);
  const isAre = /[^su]s$/.test(name) ? 'are' : 'is'; // grapes are, hummus is
  switch (food.verdict[species]) {
    case 'SAFE':
      return `Yes, ${plural} can eat ${name}.`;
    case 'CAREFUL':
      return `Only with care: ${name} ${isAre} a careful food for ${plural}.`;
    case 'DANGEROUS':
      return `No, ${name} ${isAre} dangerous for ${plural}.`;
  }
}

export function ateItAdvice(food: Food, species: Species): string {
  const { singular } = speciesLabel[species];
  if (food.verdict[species] === 'DANGEROUS') {
    return `Call your vet or an emergency vet now, even if your ${singular} seems fine. Tell them what was eaten, roughly how much, and when.`;
  }
  return `If your ${singular} ate a lot, or seems unwell afterwards, call your vet or an emergency vet. Tell them what was eaten, roughly how much, and when.`;
}

/** The species hub page: every food for that species, grouped by verdict. */
export function speciesHubUrl(species: Species): string {
  return speciesLabel[species].path;
}

export const VERDICT_ORDER: Verdict[] = ['DANGEROUS', 'CAREFUL', 'SAFE'];

/** Section ids on the species hub pages, e.g. /can-dogs-eat/#dangerous. */
export const verdictAnchor = (v: Verdict) => v.toLowerCase();

/** Reviewed foods for a species, grouped by verdict, alphabetical within each group. */
export function foodsByVerdict(species: Species): Record<Verdict, Food[]> {
  const out: Record<Verdict, Food[]> = { DANGEROUS: [], CAREFUL: [], SAFE: [] };
  for (const f of allFoods.filter((x) => !x.sample).sort((a, b) => a.name.localeCompare(b.name))) out[f.verdict[species]].push(f);
  return out;
}

/** Foods whose verdict differs between dogs and cats. */
export const speciesDifferences = (): Food[] => allFoods.filter((f) => !f.sample && f.verdict.dog !== f.verdict.cat);

/** "grapes, chocolate and onion" (Oxford-comma-free, as in the rest of the site). */
export function listNames(names: string[], max = names.length): string {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  if (rest > 0) return `${shown.join(', ')} and ${rest} more`;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}` : (shown[0] ?? '');
}
