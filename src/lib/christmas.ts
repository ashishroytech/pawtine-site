/**
 * Christmas plate checker (/christmas-pet-safety/).
 *
 * Verdicts come ONLY from reviewed entries in src/data/foods.json (entries with
 * "sample": true are ignored). Nothing here invents a verdict: a Christmas food with no
 * reviewed entry is HIDDEN from the page until one is added.
 *
 * Each item lists the names/aliases it looks for, in order. `npm run build` prints a
 * [christmas] line naming any that are hidden (currently Pavlova and Trifle). Add a food to
 * foods.json with one of those names or aliases and it appears automatically.
 */
import { allFoods, inSentence, foodUrl, verdictSentence, speciesLabel, type Food, type Source, type Species, type Verdict } from './foods';

/* Icons: single SVG path strings, so the same data draws in <svg> and on <canvas> (Path2D). */
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ellipse = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;

interface XmasDef {
  key: string;
  label: string;
  /** Names or aliases to look for in foods.json, in order of preference. */
  match: string[];
  icon: string;
}

const DEFS: XmasDef[] = [
  { key: 'ham', label: 'Ham', match: ['ham', 'christmas ham', 'leg ham'], icon: `M9 22c-3-3-2-9 3-13s11-4 13-1-1 9-6 12-7 5-10 2zM9 22l-3.5 3.5${circle(4.5, 26.5, 1.8)}M14 13c2-1.5 5-2 7-1` },
  { key: 'crackling', label: 'Pork crackling', match: ['pork crackling', 'crackling', 'pork rind', 'pork rinds'], icon: 'M4 17l4-6 4 6 4-6 4 6 4-6 4 6M4 22h24M4 26h24' },
  { key: 'roast', label: 'Roast turkey or chicken', match: ['roast turkey', 'turkey', 'roast chicken', 'cooked chicken', 'chicken'], icon: `M21 5.5c4 1.5 6 6 4 10s-7 5-10 3L9.5 24${circle(7.5, 25.5, 2.2)}${circle(10, 27.5, 2)}M21 5.5c-4-1-8 1-9.5 5s0 6.5 3.5 8` },
  { key: 'bones', label: 'Cooked bones', match: ['cooked bones', 'cooked bone', 'bones', 'bone'], icon: `M10.5 21.5l11-11${circle(8, 21, 2.6)}${circle(11, 24, 2.6)}${circle(21, 8, 2.6)}${circle(24, 11, 2.6)}` },
  { key: 'prawns', label: 'Prawns', match: ['prawns', 'prawn', 'shrimp', 'shrimps'], icon: 'M23 7a9.5 9.5 0 1 0 0 18M23 7c-4.5 0-8 3.5-8 8M23 25l3.5 2M23 25l3.5-1.5M11 11l-3-4M9 15l-4-2' },
  { key: 'pavlova', label: 'Pavlova', match: ['pavlova', 'meringue'], icon: `M4 23h24M6.5 23c0-6 4.2-9.5 9.5-9.5s9.5 3.5 9.5 9.5${circle(11.5, 11, 2.2)}${circle(16.5, 8.5, 2.2)}${circle(21, 11.5, 2.2)}` },
  { key: 'pudding', label: 'Fruit cake or Christmas pudding', match: ['christmas pudding', 'plum pudding', 'fruit cake', 'fruitcake'], icon: `M5 25h22M6 25c0-7.5 4.5-12 10-12s10 4.5 10 12M9 17.5c2.3 1.6 4.6 1.6 7 0s4.7-1.6 7 0M13 9c1-2.5 5-2.5 6 0${circle(16, 10.5, 1.4)}` },
  { key: 'mince-pies', label: 'Mince pies', match: ['mince pies', 'mince pie', 'fruit mince'], icon: `${ellipse(16, 19, 11, 5)}M5 19v3c0 2.8 5 5 11 5s11-2.2 11-5v-3M16 11l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z` },
  { key: 'chocolate', label: 'Chocolate', match: ['chocolate', 'dark chocolate', 'milk chocolate', 'cocoa'], icon: `${rect(8, 5, 16, 22)}M8 12.3h16M8 19.6h16M16 5v22` },
  { key: 'macadamias', label: 'Macadamias', match: ['macadamia nuts', 'macadamias', 'macadamia'], icon: `${circle(16, 17, 9)}M11.5 13c2.5-2.3 6.5-2.3 9 0${circle(13, 18.5, 1.3)}` },
  { key: 'grapes', label: 'Grapes or sultanas', match: ['grapes', 'grape', 'sultanas', 'sultana', 'raisins', 'raisin', 'currants'], icon: `${circle(12, 13, 3)}${circle(18, 13, 3)}${circle(15, 18.5, 3)}${circle(21, 18.5, 3)}${circle(18, 24, 3)}M15 10c0-3 2-5 4.5-6` },
  { key: 'stuffing', label: 'Stuffing (onion, garlic)', match: ['stuffing', 'onion', 'onions', 'garlic'], icon: 'M16 6c-6 5-9.5 9-9.5 13a9.5 9.5 0 0 0 19 0c0-4-3.5-8-9.5-13zM16 6V3.5M12.5 18c0 3.2 1.2 6.3 3.5 8.5M19.5 18c0 3.2-1.2 6.3-3.5 8.5' },
  { key: 'gravy', label: 'Gravy', match: ['gravy'], icon: 'M4 14h20c0 6.5-4.5 11-10 11S5 20.5 4 14zM24 14c2.5 0 4-1.8 4-4M10 25l-1 3h10l-1-3M10 9c0-2 2-2 2-4M15 9c0-2 2-2 2-4' },
  { key: 'trifle', label: 'Trifle', match: ['trifle', 'custard'], icon: 'M6 7h20l-3 19H9zM6.8 13.5h18.4M7.9 20h16.2' },
  { key: 'lollies', label: 'Christmas lollies', match: ['christmas lollies', 'lollies', 'candy', 'candy canes', 'sweets'], icon: 'M12 28V12a5 5 0 0 1 10 0v2.5M12 17.5l4.5-2.5M12 23l4.5-2.5M17 9.5l3 3' },
  { key: 'alcohol', label: 'Beer or wine', match: ['beer', 'wine', 'alcohol'], icon: 'M10 4h12l-1 8.5a5 5 0 0 1-10 0zM16 17.5V26M11 27h10M10.5 9h11' },
];

export interface XmasFood {
  key: string;
  label: string;
  icon: string;
  food: {
    name: string;
    dog: [Verdict, string];
    cat: [Verdict, string];
    url: Record<Species, string>;
    sources: Source[];
  };
}

function findFood(names: string[]): Food | undefined {
  const reviewed = allFoods.filter((f) => !f.sample);
  for (const n of names) {
    const hit = reviewed.find((f) => [f.name, ...f.aliases].some((x) => x.toLowerCase().trim() === n));
    if (hit) return hit;
  }
  return undefined;
}

const resolved = DEFS.map(({ key, label, match, icon }) => ({ key, label, icon, f: findFood(match) }));

/** The Christmas foods shown on the page: only those with a reviewed foods.json entry. */
export const XMAS: XmasFood[] = resolved.flatMap(({ key, label, icon, f }) =>
  f
    ? [{
        key,
        label,
        icon,
        food: {
          name: f.name,
          dog: [f.verdict.dog, f.reason.dog] as [Verdict, string],
          cat: [f.verdict.cat, f.reason.cat] as [Verdict, string],
          url: { dog: foodUrl(f, 'dog'), cat: foodUrl(f, 'cat') },
          sources: f.sources,
        },
      }]
    : [],
);

/** Hidden until reviewed: no foods.json entry matches them yet. */
export const XMAS_HIDDEN = resolved.filter((x) => !x.f).map((x) => x.label);
if (XMAS_HIDDEN.length && import.meta.env.PROD) {
  console.warn(`[christmas] hidden until reviewed (no foods.json entry): ${XMAS_HIDDEN.join(', ')}`);
}

/** The sources every result is shown with. */
export const BASE_SOURCES: Source[] = [
  { name: 'ASPCA', url: 'https://www.aspca.org/pet-care/aspca-poison-control/people-foods-avoid-feeding-your-pets' },
  { name: 'RSPCA Australia', url: 'https://kb.rspca.org.au/' },
];

export const HELPLINE = { name: 'Animal Poisons Helpline', display: '1300 869 738', tel: '+611300869738' };

/** Plain-English FAQ, built from the same reviewed data plus general questions that need no verdict. */
export function christmasFaq(): [q: string, a: string][] {
  const perFood: [string, string][] = [];
  const seen = new Set<string>();
  for (const x of XMAS) {
    if (seen.has(x.food.name)) continue;
    seen.add(x.food.name);
    const f = findFood([x.food.name.toLowerCase()])!;
    for (const sp of ['dog', 'cat'] as const) {
      perFood.push([`Can ${speciesLabel[sp].plural} eat ${inSentence(f.name)} at Christmas?`, `${verdictSentence(f, sp)} ${f.reason[sp]}`]);
    }
  }
  return [
    ...perFood,
    [
      'What should I do if my pet ate something dangerous at Christmas?',
      `Call your vet or an emergency vet straight away, even if your pet seems fine. In Australia you can also call the ${HELPLINE.name} on ${HELPLINE.display}. Tell them what was eaten, roughly how much, and when.`,
    ],
    [
      'Where do these Christmas food verdicts come from?',
      'Every verdict comes from Pawtine’s reviewed food list, which is based on ASPCA and RSPCA Australia guidance. It is general guidance, not veterinary advice.',
    ],
    [
      'Why isn’t every Christmas food listed?',
      'We only list a food once it has been reviewed against our sources. If something on your table isn’t here, ask your vet before sharing it, or keep it off the plate.',
    ],
    [
      'Does the plate checker store anything about me?',
      'No. It runs entirely in your browser, uses no tracking cookies, and the card image is made on your device.',
    ],
  ];
}
