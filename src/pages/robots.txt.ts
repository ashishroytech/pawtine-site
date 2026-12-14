import type { APIRoute } from 'astro';
import { SITE_URL } from '../consts';

// Everyone is welcome, including AI and search crawlers. Named groups make the intent explicit.
const agents = ['*', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Bingbot', 'Googlebot', 'Google-Extended', 'Applebot', 'Applebot-Extended'];

export const GET: APIRoute = () => {
  const body = `${agents.map((a) => `User-agent: ${a}\nAllow: /`).join('\n\n')}

Sitemap: ${new URL('/sitemap.xml', SITE_URL).href}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
