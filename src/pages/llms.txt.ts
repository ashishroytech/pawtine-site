// /llms.txt: a plain-text summary of the site for AI assistants and answer engines
// (format: https://llmstxt.org). Built from the same data as the pages, so it stays in sync.
import type { APIRoute } from 'astro';
import { APP_STORE_URL, LEGAL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '../consts';
import { allFoods, foodUrl, inSentence, speciesLabel } from '../lib/foods';
import { getPosts } from '../lib/blog';
import { FAQ, TOUR } from '../lib/home-data';

const abs = (p: string) => new URL(p, SITE_URL).href;

export const GET: APIRoute = async () => {
  const foods = allFoods.filter((f) => !f.sample);
  const posts = (await getPosts()).filter((p) => !p.data.draft);

  const foodLines = foods.flatMap((f) =>
    (['dog', 'cat'] as const).map(
      (sp) => `- [Can ${speciesLabel[sp].plural} eat ${inSentence(f.name)}?](${abs(foodUrl(f, sp))}): ${f.verdict[sp]}`,
    ),
  );

  const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION} Pawtine is an iPhone app for dog and cat owners, available on the App Store: ${APP_STORE_URL}

Pawtine was made in Brisbane, Australia, by one person, for their cavoodle Milo. Food verdicts are based on ASPCA and RSPCA Australia guidance. All food information is general guidance, not veterinary advice: if a pet has eaten something dangerous, call a vet or an emergency vet.

## Features

${TOUR.map((t) => `- ${t.label}: ${t.text}`).join('\n')}

## Frequently asked questions

${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}

## Pages

- [Home](${abs('/')}): what Pawtine does, with an interactive food checker and app tour
- [Can my pet eat…?](${abs('/can-my-pet-eat/')}): searchable index of food safety guides for dogs and cats
- [What can dogs eat?](${abs('/can-dogs-eat/')}): every reviewed food for dogs, grouped into dangerous, careful and safe, with reasons
- [What can cats eat?](${abs('/can-cats-eat/')}): every reviewed food for cats, grouped into dangerous, careful and safe, with reasons
- [Christmas plate checker](${abs('/christmas-pet-safety/')}): tap the foods on your Christmas table to see which are safe, need care or are dangerous for a dog or cat
- [About](${abs('/about/')}): who makes Pawtine and how the food list is checked
- [Download](${abs('/download/')}): App Store link and QR code
- [Blog](${abs('/blog/')})
- [Support](${LEGAL.support})
- [Privacy policy](${LEGAL.privacy})
- [Terms of use](${LEGAL.terms})
${foodLines.length ? `\n## Food safety guides\n\n${foodLines.join('\n')}\n` : ''}${posts.length ? `\n## Blog posts\n\n${posts.map((p) => `- [${p.data.title}](${abs(`/blog/${p.id}/`)}): ${p.data.description}`).join('\n')}\n` : ''}`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
