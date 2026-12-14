import type { APIRoute } from 'astro';
import { allFoods, foodUrl } from '../lib/foods';
import { getPosts } from '../lib/blog';
import { SITE_URL } from '../consts';

export const GET: APIRoute = async () => {
  const posts = (await getPosts()).filter((p) => !p.data.draft);
  const urls: { path: string; lastmod?: Date }[] = [
    { path: '/' },
    { path: '/download/' },
    { path: '/about/' },
    { path: '/can-my-pet-eat/' },
    { path: '/can-dogs-eat/' },
    { path: '/can-cats-eat/' },
    { path: '/christmas-pet-safety/' },
    { path: '/blog/' },
    ...allFoods
      .filter((f) => !f.sample)
      .flatMap((f) => {
        const lastmod = f.lastReviewed ? new Date(f.lastReviewed) : undefined;
        return [{ path: foodUrl(f, 'dog'), lastmod }, { path: foodUrl(f, 'cat'), lastmod }];
      }),
    ...posts.map((p) => ({ path: `/blog/${p.id}/`, lastmod: p.data.updated ?? p.data.date })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${new URL(u.path, SITE_URL).href}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`,
  )
  .join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
