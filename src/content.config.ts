import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Blog posts: src/content/blog/<slug>.md. The filename (without .md) is the URL: /blog/<slug>/.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(155),
    /** Publish date. */
    date: z.coerce.date(),
    /** Last meaningful update (dateModified). Optional. */
    updated: z.coerce.date().optional(),
    /** Drafts show in `npm run dev` but are left out of production builds, the sitemap and llms.txt. */
    draft: z.boolean().default(false),
    /** Lowercase, hyphenated, e.g. food-safety. Shown as chips and used for "Related posts". */
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { blog };
