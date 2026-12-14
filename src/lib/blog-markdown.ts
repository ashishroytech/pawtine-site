// Blog Markdown plugin for Astro's Markdown processor (Sätteri). Keeps the post text as written:
//  - wraps every <table> in a focusable box that scrolls sideways on small screens;
//  - links mentions of our own tools to their pages, unless already inside a link or a heading.
import type { HastPluginDefinition } from 'satteri';

const AUTO_LINKS: { re: RegExp; href: string }[] = [
  { re: /Christmas plate checker/i, href: '/christmas-pet-safety/' },
  { re: /food scanner/i, href: '/#scanner' },
];
const NO_LINK_INSIDE = new Set(['a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'code', 'pre']);

type Out = { type: 'text'; value: string } | { type: 'element'; tagName: 'a'; properties: { href: string }; children: { type: 'text'; value: string }[] };

function linkify(text: string): Out[] {
  let best: { index: number; length: number; href: string } | null = null;
  for (const { re, href } of AUTO_LINKS) {
    const m = re.exec(text);
    if (m && (!best || m.index < best.index)) best = { index: m.index, length: m[0].length, href };
  }
  if (!best) return [{ type: 'text', value: text }];
  const out: Out[] = [];
  if (best.index > 0) out.push({ type: 'text', value: text.slice(0, best.index) });
  out.push({ type: 'element', tagName: 'a', properties: { href: best.href }, children: [{ type: 'text', value: text.slice(best.index, best.index + best.length) }] });
  const rest = text.slice(best.index + best.length);
  if (rest) out.push(...linkify(rest));
  return out;
}

export const blogMarkdown: HastPluginDefinition = {
  name: 'pawtine-blog',
  element: {
    filter: ['table'],
    visit(node, ctx) {
      ctx.wrapNode(node, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'], role: 'region', tabIndex: 0, ariaLabel: 'Table: scroll sideways to see all columns' },
        children: [],
      });
    },
  },
  text(node, ctx) {
    if (!AUTO_LINKS.some(({ re }) => re.test(node.value))) return;
    for (let p: ReturnType<typeof ctx.parent> | undefined = ctx.parent(node); p; p = p.type === 'root' ? undefined : ctx.parent(p)) {
      if (p.type === 'element' && NO_LINK_INSIDE.has(p.tagName)) return;
    }
    ctx.replaceNode(node, linkify(node.value));
  },
};
