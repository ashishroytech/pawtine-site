import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { LEGAL, SITE_URL } from './src/consts';
import { blogMarkdown } from './src/lib/blog-markdown';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  // Support, privacy and terms live on the legal site; the old paths keep working.
  redirects: {
    '/support': LEGAL.support,
    '/privacy': LEGAL.privacy,
    '/terms': LEGAL.terms,
    // The first daily-routine post was replaced by the new one.
    '/blog/building-a-daily-routine-for-your-pet': '/blog/daily-routine-dog-or-cat/',
  },
  // Blog Markdown: scrollable tables and links to our own tools (src/lib/blog-markdown.ts).
  markdown: { processor: satteri({ hastPlugins: [blogMarkdown] }) },
});
