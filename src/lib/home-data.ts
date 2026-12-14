/**
 * Copy and data for the homepage's interactive parts, ported from the Component class in
 * design-reference/home.dc.html. The food verdicts are taken from src/data/foods.json when a
 * reviewed entry exists, and fall back to the design's sample copy otherwise.
 *
 * If a homepage food loses its reviewed entry, `npm run build` prints a [home] warning and it
 * falls back to the sample copy.
 */
import { allFoods, type Food, type Verdict } from './foods';
import { aiScannerLive } from '../consts';

/** Prefixes AI-scanner copy with 'Coming soon' while aiScannerLive is false (src/consts.ts). */
const soon = (text: string) => (aiScannerLive ? text : `Coming soon: ${text[0].toLowerCase()}${text.slice(1)}`);

export const WORDS = ['pet', 'dog', 'cat', 'puppy', 'cavoodle'];
export const WORD_INTERVAL_MS = 2200;

export const STEPS: [title: string, text: string][] = [
  ['Snap a photo', 'Point your camera at the food: fruit, leftovers, a snack, whatever they’re eyeing up.'],
  ['AI identifies it', 'Pawtine’s AI works out what the food is, then checks it for your pet: dog or cat.'],
  ['Get a straight answer', 'Safe, careful or dangerous, with the reason in plain words, and what to do next.'],
];

export const TABS: Record<string, [label: string, items: [name: string, value: string, how: string][]]> = {
  care: ['Daily care', [
    ['Daily routines', 'Never wonder if they’ve been fed or walked.', 'Add walks and meals once, then tick them off each day.'],
    ['Reminders', 'Treatments, meds, vaccinations and grooming, with a nudge before they’re due.', 'Set it once, then tap Mark given today.'],
    ['Log activity', 'A quick record of walks, play and potty breaks.', 'Tap Log activity on the Today screen.'],
    ['Places', 'Your favourite parks, vets and groomers, saved.', 'Open Places from the Today screen.'],
  ]],
  health: ['Health', [
    ['Pet record', 'Their key details in one place, ready for the vet.', 'Fill it in once from your pet’s profile.'],
    ['Weight', 'Spot changes early, before they become a problem.', 'Log a weigh-in whenever you check.'],
    ['Symptoms', 'Tell the vet exactly what happened and when it started.', 'Note a symptom the moment you see it.'],
    ['Digestive health', 'Keep track of tummy troubles over time.', 'Log it when something seems off.'],
    ['Milestones', 'Birthdays, gotcha days and firsts, kept forever.', 'Add a milestone from the profile.'],
    ['History and trends', 'Everything you’ve logged, as a timeline and charts.', 'Open Trends or History any time.'],
  ]],
  money: ['Money', [
    ['Expenses', 'Know what your pet really costs: vet bills, food, grooming.', 'Add a cost in seconds, see the totals.'],
    ['Diet calculator', 'Take the guesswork out of portions.', 'Open it from your pet’s profile.'],
  ]],
  safety: ['Safety and travel', [
    ['Lost Pet Mode', 'If they go missing, their details are ready to share fast.', 'Turn it on from your pet’s profile.'],
    ['Emergency card', 'Vet and emergency details, all on one card.', 'Fill it in once, open it when it matters.'],
    ['Sitter sheet', 'Hand over routines, meds and contacts when you’re away.', 'Create it and share it with your sitter.'],
    ['Travel checklist', 'Pack everything they need for the trip.', 'Tick items off as you pack.'],
    ['Export PDF', 'Records ready for a new vet, sitter or boarding.', 'Export from your pet’s profile.'],
  ]],
};

export const TASKS: [key: string, name: string, when: string][] = [
  ['b', 'Breakfast', '7:00 am · half a cup'],
  ['w', 'Morning walk', '8:00 am · 30 min'],
  ['f', 'Flea and tick treatment', 'Monthly · due today'],
  ['d', 'Dinner', '5:00 pm · half a cup'],
];

/** Verdict styling: label, background, foreground (design colours). */
export const V: Record<Verdict, [label: string, bg: string, fg: string]> = {
  SAFE: ['SAFE', '#DDF3E4', '#1E6B3F'],
  CAREFUL: ['CAREFUL', '#FFEBC7', '#8A4B00'],
  DANGEROUS: ['DANGEROUS', '#FDE2E0', '#B42318'],
};
export const LEVEL: Record<Verdict, number> = { SAFE: 1, CAREFUL: 2, DANGEROUS: 3 };
export const METER_OFF = '#EFE0D7';

export interface CheckerFood {
  key: string;
  name: string;
  dog: [Verdict, string];
  cat: [Verdict, string];
  /** true when the copy comes from a reviewed foods.json entry. */
  reviewed: boolean;
}

/** Design sample copy (home.dc.html), used until a reviewed entry exists. */
const SAMPLE: Omit<CheckerFood, 'reviewed'>[] = [
  { key: 'grapes', name: 'Grapes', dog: ['DANGEROUS', 'Grapes and raisins can cause sudden kidney failure in dogs, even in small amounts.'], cat: ['DANGEROUS', 'Grapes and raisins are treated as toxic for cats too. Keep them well out of reach.'] },
  { key: 'chocolate', name: 'Chocolate', dog: ['DANGEROUS', 'Chocolate contains theobromine and caffeine, which dogs can’t process. Dark chocolate is the worst.'], cat: ['DANGEROUS', 'Chocolate is toxic to cats for the same reason: theobromine and caffeine.'] },
  { key: 'onion', name: 'Onion', dog: ['DANGEROUS', 'Onions, garlic and chives damage red blood cells, raw or cooked.'], cat: ['DANGEROUS', 'Cats are even more sensitive than dogs to onion and garlic.'] },
  { key: 'banana', name: 'Banana', dog: ['SAFE', 'A few plain slices make a fine treat. They’re sugary, so keep it small.'], cat: ['CAREFUL', 'Not toxic, but cats don’t need fruit. A tiny taste at most.'] },
  { key: 'cheese', name: 'Cheese', dog: ['CAREFUL', 'Small cubes are fine for most dogs, but it’s fatty and some are lactose intolerant.'], cat: ['CAREFUL', 'Many cats are lactose intolerant. Skip it, or offer a crumb.'] },
  { key: 'pb', name: 'Peanut butter', dog: ['CAREFUL', 'Only plain, unsalted and xylitol-free. Xylitol is extremely toxic to dogs.'], cat: ['CAREFUL', 'Not toxic, but sticky and fatty. Best avoided.'] },
  { key: 'chicken', name: 'Cooked chicken', dog: ['SAFE', 'Plain, boneless and unseasoned is a great treat.'], cat: ['SAFE', 'Plain, boneless cooked chicken is a cat favourite.'] },
];

/** Names/aliases in foods.json that count as the same food (lowercase). */
const MATCH: Record<string, string[]> = {
  grapes: ['grapes', 'grape'],
  chocolate: ['chocolate'],
  onion: ['onion', 'onions'],
  banana: ['banana', 'bananas'],
  cheese: ['cheese'],
  pb: ['peanut butter'],
  chicken: ['cooked chicken', 'chicken'],
};

function findReviewed(key: string): Food | undefined {
  const wanted = MATCH[key] ?? [];
  return allFoods.find(
    (f) => !f.sample && [f.name, ...f.aliases].some((n) => wanted.includes(n.trim().toLowerCase())),
  );
}

export const CHECKER: CheckerFood[] = SAMPLE.map((s) => {
  const f = findReviewed(s.key);
  if (!f) return { ...s, reviewed: false };
  return { ...s, dog: [f.verdict.dog, f.reason.dog], cat: [f.verdict.cat, f.reason.cat], reviewed: true };
});

/** The hero phone cycles these three (dog verdicts, "for Milo"). Short design copy when not reviewed. */
const HERO_SAMPLE: [key: string, reason: string][] = [
  ['grapes', 'Can cause sudden kidney failure in dogs, even a few.'],
  ['banana', 'A few plain slices make a fine treat.'],
  ['cheese', 'Small cubes only. Fatty, and some dogs are lactose intolerant.'],
];
export const HERO_FOODS = HERO_SAMPLE.map(([key, sampleReason]) => {
  const c = CHECKER.find((x) => x.key === key)!;
  return { key, name: c.name, verdict: c.dog[0], reason: c.reviewed ? c.dog[1] : sampleReason };
});

/** Scanner step 3 example card: banana for a dog, from the same data as the checker. */
export const STEP3_FOOD = (() => {
  const c = CHECKER.find((x) => x.key === 'banana')!;
  return { name: c.name, verdict: c.dog[0], reason: c.dog[1] };
})();

const stillSample = CHECKER.filter((c) => !c.reviewed).map((c) => c.name);
if (stillSample.length && import.meta.env.PROD) {
  console.warn(`[home] food checker still on design sample copy: ${stillSample.join(', ')}`);
}

/* ------------------------------------------------------------------ */
/* App tour: the App Store screenshots in public/images/app/.          */
/* Captions only describe what each screenshot shows.                  */
/* Source PNGs live in assets/app-screens/; run `npm run images`.      */
/* ------------------------------------------------------------------ */
export interface TourScreen {
  key: string;
  /** Part of the AI scanner: gets a "Coming soon" badge while aiScannerLive is false. */
  ai?: boolean;
  label: string;
  title: string;
  text: string;
  alt: string;
}

export const TOUR: TourScreen[] = [
  {
    key: 'scanner',
    ai: true,
    label: 'AI scanner',
    title: 'Can my dog eat this?',
    text: soon('Snap a photo, pick from your library or type a food. Popular checks like grapes, chocolate and cheese are one tap away.'),
    alt: 'Pawtine’s Food Safety Scanner screen with Snap food and Library buttons, a search box and popular foods, with grapes marked DANGEROUS.',
  },
  {
    key: 'instant-answers',
    ai: true,
    label: 'Instant answers',
    title: 'Safe or dangerous, in seconds',
    text: soon('Every food it spots gets a clear verdict, the reason, and the ASPCA and RSPCA Australia guidance it’s based on.'),
    alt: 'Two food results: onion marked DANGEROUS because it damages red blood cells, and plain cooked rice marked SAFE, each with sources listed.',
  },
  {
    key: 'already-ate',
    label: 'Already ate it?',
    title: 'Help is one tap away',
    text: 'If your pet already ate something risky, call your vet or the Animal Poisons Helpline straight from the result.',
    alt: 'An urgent result for grapes with a button to call the Australian Animal Poisons Helpline and a reminder to call your vet now.',
  },
  {
    key: 'barcode',
    label: 'Barcode scanner',
    title: 'Scan treats before you buy',
    text: 'Scan a packaged product and Pawtine flags risky ingredients, using product data from Open Food Facts.',
    alt: 'Barcode scan of a chocolate protein powder flagged as containing a known hazard, theobromine, with a call helpline button.',
  },
  {
    key: 'daily-routine',
    label: 'Daily routine',
    title: 'Every walk and meal, on time',
    text: 'See what’s left today, tick tasks off together and flip through the week.',
    alt: 'Milo’s day screen showing one thing left today, a weekly calendar and walk and play tasks to tick off.',
  },
  {
    key: 'reminders',
    label: 'Reminders',
    title: 'Never miss a vaccine or treatment',
    text: 'Grooming, medications and vaccinations, with a nudge before they’re due and a calendar view.',
    alt: 'Reminders screen listing a bath and a Bordetella vaccination, each marked Protected and due in 31 days.',
  },
  {
    key: 'smart-setup',
    label: 'Smart setup',
    title: 'Tips made for your breed',
    text: 'Set up treatments in a few taps, with a suggested schedule based on your pet’s breed.',
    alt: 'Add a treatment screen suggesting grooming every six weeks for a cavoodle’s coat, with frequency options.',
  },
  {
    key: 'trends',
    label: 'Trends',
    title: 'See how well you’re doing',
    text: 'Habits done, daily averages and weight over time.',
    alt: 'Trends screen with habits done, daily average, today’s completed play, walk and potty, and a weight chart.',
  },
  {
    key: 'expenses',
    label: 'Expenses',
    title: 'Know what your pet really costs',
    text: 'Track vet bills and grooming against a monthly budget.',
    alt: 'Expenses screen showing $195 spent of a $200 monthly budget, with a vet bill and a grooming cost.',
  },
  {
    key: 'more',
    label: 'And more',
    title: 'Vets, parks and pet-friendly cafés',
    text: 'Find nearby vets, 24-hour emergency vets, dog parks and pet-friendly places, plus a diet calculator.',
    alt: 'Nearby places screen with veterinarians, emergency vets, animal shelters, dog parks, pet stores and pet-friendly cafes.',
  },
];
export const TOUR_INTERVAL_MS = 4500;

/* ------------------------------------------------------------------ */
/* FAQ: shown on the homepage and sent as FAQPage structured data,     */
/* so search engines and AI assistants can quote it. Keep it factual.  */
/* ------------------------------------------------------------------ */
export const FAQ: [q: string, a: string][] = [
  [
    'What is Pawtine?',
    `Pawtine is an iPhone app for dog and cat owners. It has ${aiScannerLive ? 'an AI food scanner that tells you in seconds' : 'a barcode scanner for packaged food, an AI food scanner coming soon that will tell you'} whether a food is safe for your pet${aiScannerLive ? ', a barcode scanner for packaged food' : ''}, plus daily routines, reminders for meds and vaccinations, expenses, trends and nearby pet-friendly places, all in one app.`,
  ],
  [
    'How does the Pawtine food scanner work?',
    soon('Snap a photo of the food, choose one from your photo library, or type its name. Pawtine spots each food in the photo and gives a verdict for your dog or cat (safe, careful or dangerous) with the reason and the sources it is based on.'),
  ],
  [
    'Where do Pawtine’s food verdicts come from?',
    'Verdicts are based on published guidance from the ASPCA and RSPCA Australia, and each result lists its sources. It is general guidance, not veterinary advice.',
  ],
  [
    'Can Pawtine scan packaged food and treats?',
    'Yes. The barcode scanner checks a packaged product’s ingredients and flags known hazards, such as chocolate or cocoa. Product data comes from Open Food Facts. It is a screening aid, not a safety guarantee, so check with your vet before feeding something new.',
  ],
  [
    'What should I do if my pet already ate something dangerous?',
    'Call your vet or an emergency vet straight away. In Australia, Pawtine also links to the Animal Poisons Helpline (1300 869 738) from the result screen.',
  ],
  [
    'Does Pawtine work for cats as well as dogs?',
    'Yes. You can add dogs and cats, and food checks give a separate answer for each, because some foods are fine for one and not the other.',
  ],
  [
    'Is Pawtine free?',
    'Pawtine is free to download on the App Store. Pawtine Plus unlocks extras such as keeping a history of your food checks.',
  ],
  [
    'Which devices does Pawtine run on?',
    'Pawtine is available for iPhone on the App Store.',
  ],
];
