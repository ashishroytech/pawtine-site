// Imports the app's pet_food_safety table (CSV export) into src/data/foods.json.
//   node scripts/import-foods.mjs path/to/pet_food_safety_rows.csv
// Replaces the whole food list. Columns: id, name, aliases (JSON), dog_verdict, cat_verdict,
// dog_reason, cat_reason, notes, sources (JSON list of "Title: URL"), updated_at.
import { readFile, writeFile } from 'node:fs/promises';

const file = process.argv[2];
if (!file) throw new Error('usage: node scripts/import-foods.mjs <csv file>');

/** RFC 4180 CSV: quoted fields, "" escapes, newlines inside quotes. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const [header, ...rows] = parseCsv((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
const col = (name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`CSV has no "${name}" column`);
  return i;
};
const C = Object.fromEntries(['id', 'name', 'aliases', 'dog_verdict', 'cat_verdict', 'dog_reason', 'cat_reason', 'notes', 'sources', 'updated_at'].map((n) => [n, col(n)]));
const json = (s, fallback) => (s && s.trim() ? JSON.parse(s) : fallback);

const foods = rows.map((r) => {
  const sources = json(r[C.sources], []).map((s) => {
    // "ASPCA - People Foods to Avoid Feeding Your Pets: https://…" → { name, url }
    const m = s.match(/^(.*?):\s*(https?:\/\/\S+)\s*$/);
    return m ? { name: m[1].trim(), url: m[2] } : s.trim();
  });
  const notes = r[C.notes].trim();
  return {
    slug: r[C.id].trim(),
    name: r[C.name].trim(),
    aliases: json(r[C.aliases], []),
    dog_verdict: r[C.dog_verdict].trim().toUpperCase(),
    cat_verdict: r[C.cat_verdict].trim().toUpperCase(),
    dog_reason: r[C.dog_reason].trim(),
    cat_reason: r[C.cat_reason].trim(),
    notes: notes || null,
    sources,
    last_reviewed: r[C.updated_at].trim().slice(0, 10),
  };
});

const out = {
  _note: `Imported from the app's pet_food_safety table (${foods.length} foods) by scripts/import-foods.mjs. Re-run that script with a new CSV export to update; edits made here by hand are overwritten. last_reviewed comes from updated_at.`,
  foods,
};
await writeFile('src/data/foods.json', JSON.stringify(out, null, 2) + '\n');
console.log(`✓ ${foods.length} foods written to src/data/foods.json`);
