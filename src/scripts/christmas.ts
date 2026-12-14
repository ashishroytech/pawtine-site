/**
 * Christmas plate checker. Everything runs in the browser: no cookies, no storage,
 * no network calls. The selection lives in the URL (?pet=dog&foods=ham,prawns) so a
 * plate can be shared as a link, and the card PNG is drawn on a <canvas>.
 */
type Verdict = 'SAFE' | 'CAREFUL' | 'DANGEROUS';
type Species = 'dog' | 'cat';
type Shown = Verdict | 'NONE';

interface XmasFood {
  key: string;
  label: string;
  icon: string;
  food: null | {
    name: string;
    dog: [Verdict, string];
    cat: [Verdict, string];
    url: Record<Species, string>;
    sources: { name: string; url?: string }[];
  };
}
interface Data {
  foods: XmasFood[];
  v: Record<Verdict, [label: string, bg: string, fg: string]>;
  helpline: { name: string; display: string; tel: string };
}

const NONE: [string, string, string] = ['NOT CHECKED YET', '#EFE6E1', '#5A4540'];
const ORDER: Record<Shown, number> = { DANGEROUS: 0, CAREFUL: 1, NONE: 2, SAFE: 3 };
const SITE = 'getpawtine.com';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svg = (d: string, size: number, stroke = 'currentColor') =>
  `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

export function initChristmas() {
  const raw = document.getElementById('xmas-data')?.textContent;
  if (!raw) return;
  const data = JSON.parse(raw) as Data;
  const byKey = new Map(data.foods.map((f) => [f.key, f]));

  const speciesBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-species]'));
  const foodBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-food]'));
  const nameInput = document.getElementById('pet-name') as HTMLInputElement;
  const list = document.getElementById('plate-list')!;
  const plate = document.getElementById('plate-icons')!;
  const summary = document.getElementById('plate-summary')!;
  const sub = document.getElementById('plate-sub')!;
  const danger = document.getElementById('danger-box')!;
  const sourceList = document.getElementById('source-list')!;
  const baseSources = sourceList.innerHTML;
  const preview = document.getElementById('card-preview') as HTMLImageElement;
  const status = document.getElementById('card-status')!;

  // State, restored from the URL if present.
  const params = new URLSearchParams(location.search);
  let species: Species = params.get('pet') === 'cat' ? 'cat' : 'dog';
  const selected = new Set((params.get('foods') ?? '').split(',').filter((k) => byKey.has(k)));
  nameInput.value = (params.get('name') ?? '').slice(0, 20);

  const petName = () => nameInput.value.trim();
  const owner = () => (petName() ? `${petName()}’s` : `your ${species}’s`);
  const verdictOf = (f: XmasFood): [Shown, string] => (f.food ? f.food[species] : ['NONE', '']);
  const colours = (v: Shown) => (v === 'NONE' ? NONE : data.v[v]);
  const rows = () =>
    [...selected]
      .map((k) => byKey.get(k)!)
      .sort((a, b) => ORDER[verdictOf(a)[0]] - ORDER[verdictOf(b)[0]] || a.label.localeCompare(b.label));

  function counts() {
    const c: Record<Shown, number> = { DANGEROUS: 0, CAREFUL: 0, NONE: 0, SAFE: 0 };
    rows().forEach((f) => c[verdictOf(f)[0]]++);
    return c;
  }

  function summaryText() {
    const c = counts();
    if (!selected.size) return ['Tap the foods on your table to fill the plate.', ''];
    const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    const head = c.DANGEROUS
      ? `${plural(c.DANGEROUS, 'thing', 'things')} to keep off ${owner()} plate`
      : c.NONE === selected.size
        ? `None of these have been checked yet`
        : `Nothing dangerous on ${owner()} plate`;
    const bits = [
      c.CAREFUL && `${plural(c.CAREFUL, 'food', 'foods')} only with care`,
      c.SAFE && `${c.SAFE} safe in small amounts`,
      c.NONE && `${c.NONE} not checked yet`,
    ].filter(Boolean);
    return [head, bits.join(' · ')];
  }

  function render() {
    speciesBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.species === species)));
    foodBtns.forEach((b) => b.setAttribute('aria-pressed', String(selected.has(b.dataset.food!))));
    const r = rows();
    const c = counts();

    const [head, tail] = summaryText();
    summary.textContent = head;
    sub.textContent = tail;
    document.getElementById('plate-title')!.textContent = petName() ? `${petName()}’s plate` : `Your ${species}’s plate`;
    danger.hidden = c.DANGEROUS === 0;

    // Plate: icons in a ring, coloured by verdict.
    plate.innerHTML = r.length
      ? r
          .map((f, i) => {
            const a = (i / r.length) * Math.PI * 2 - Math.PI / 2;
            const rad = r.length === 1 ? 0 : 38;
            const [, bg, fg] = colours(verdictOf(f)[0]);
            return `<span class="chip" style="left:${50 + Math.cos(a) * rad}%;top:${50 + Math.sin(a) * rad}%;background:${bg};color:${fg}">${svg(f.icon, 22)}</span>`;
          })
          .join('')
      : '<span class="empty">Empty plate</span>';

    // Result rows.
    list.innerHTML = r
      .map((f) => {
        const [v, reason] = verdictOf(f);
        const [label, , fg] = colours(v);
        const text = f.food
          ? `${esc(reason)}${f.food.name.toLowerCase() !== f.label.toLowerCase() ? ` <span class="muted">(from our ${esc(f.food.name)} guide)</span>` : ''} <a href="${f.food.url[species]}">Read more</a>`
          : 'We haven’t reviewed this one yet. Ask your vet before sharing it.';
        return `<li class="xmas-row" style="--row:${fg}"><span class="xmas-row-icon" style="color:${fg}">${svg(f.icon, 26)}</span><div class="xmas-row-top"><span class="xmas-row-name">${esc(f.label)}</span><span class="verdict verdict-${v}">${label}</span></div><p>${text}</p></li>`;
      })
      .join('');

    // Extra sources from the reviewed entries on the plate.
    const used = new Map<string, { name: string; url?: string }>();
    r.forEach((f) => f.food?.sources.forEach((s) => used.set((s.url ?? s.name).toLowerCase(), s)));
    sourceList.innerHTML = used.size
      ? [...used.values()].map((s) => `<li>${s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}</li>`).join('')
      : baseSources;

    // Shareable URL, no reload.
    const q = new URLSearchParams();
    q.set('pet', species);
    if (selected.size) q.set('foods', [...selected].join(','));
    if (petName()) q.set('name', petName());
    history.replaceState(null, '', `${location.pathname}?${q}`);

    schedulePreview();
  }

  speciesBtns.forEach((b) => b.addEventListener('click', () => { species = b.dataset.species as Species; render(); }));
  foodBtns.forEach((b) =>
    b.addEventListener('click', () => {
      const k = b.dataset.food!;
      if (selected.has(k)) selected.delete(k); else selected.add(k);
      render();
    }),
  );
  document.querySelectorAll<HTMLButtonElement>('[data-bulk]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.bulk === 'all') data.foods.forEach((f) => selected.add(f.key)); else selected.clear();
      render();
    }),
  );
  nameInput.addEventListener('input', render);

  /* ---------------- Card (1080×1350 PNG) ---------------- */
  const W = 1080;
  const H = 1350;
  const logo = new Image();
  logo.src = '/images/logo.png';

  function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }
  function drawIcon(ctx: CanvasRenderingContext2D, d: string, x: number, y: number, size: number, colour: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 32, size / 32);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(d));
    ctx.restore();
  }
  function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
    if (ctx.measureText(text).width <= max) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  }

  async function drawCard(): Promise<HTMLCanvasElement> {
    await Promise.all([
      document.fonts.load('600 80px Fraunces'),
      document.fonts.load('italic 500 80px Fraunces'),
      document.fonts.load('900 30px Nunito'),
      document.fonts.load('700 30px Nunito'),
    ]).catch(() => undefined);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d')!;

    // Background: brand brown with a coral glow, a few "snow" dots and sparkles.
    ctx.fillStyle = '#2A1E1B';
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(160, 120, 0, 160, 120, 760);
    glow.addColorStop(0, 'rgba(242,128,95,.45)');
    glow.addColorStop(1, 'rgba(242,128,95,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    ctx.fillStyle = 'rgba(255,241,232,.18)';
    for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(rnd() * W, rnd() * 330, 2 + rnd() * 4, 0, Math.PI * 2); ctx.fill(); }
    const sparkle = (x: number, y: number, s: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s);
      ctx.fill();
    };
    sparkle(940, 110, 34, '#F2805F');
    sparkle(880, 190, 16, '#FFD3C2');
    // Holly sprig.
    ctx.fillStyle = '#2F7A52';
    [[-0.5, 0], [0.5, 0]].forEach(([r]) => { ctx.save(); ctx.translate(120, 118); ctx.rotate(r); ctx.beginPath(); ctx.ellipse(0, -34, 16, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
    ctx.fillStyle = '#E2583D';
    [[108, 122], [132, 122], [120, 140]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill(); });

    // Heading.
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FFD3C2';
    ctx.font = '900 30px Nunito, sans-serif';
    ctx.fillText('PET-SAFE CHRISTMAS PLATE', 80, 250);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 76px Fraunces, Georgia, serif';
    const who = petName() || (species === 'dog' ? 'Our dog' : 'Our cat');
    ctx.fillText(fit(ctx, `${who}’s`, W - 160), 80, 340);
    ctx.fillStyle = '#F2805F';
    ctx.font = 'italic 500 76px Fraunces, Georgia, serif';
    ctx.fillText('Christmas plate', 80, 420);

    const [head] = summaryText();
    ctx.fillStyle = '#E9CFC3';
    ctx.font = '700 30px Nunito, sans-serif';
    ctx.fillText(fit(ctx, selected.size ? head : 'Pick foods on getpawtine.com to fill the plate', W - 160), 80, 478);

    // Rows.
    const r = rows();
    const maxRows = 8;
    const shown = r.length > maxRows ? r.slice(0, maxRows - 1) : r;
    let y = 530;
    const rowH = 84;
    shown.forEach((f) => {
      const [v] = verdictOf(f);
      const [label, bg, fg] = colours(v);
      ctx.fillStyle = '#FFF6EF';
      roundRect(ctx, 80, y, W - 160, rowH - 12, 26);
      ctx.fill();
      ctx.fillStyle = fg;
      roundRect(ctx, 80, y, 10, rowH - 12, 5);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(136, y + (rowH - 12) / 2, 26, 0, Math.PI * 2); ctx.fill();
      drawIcon(ctx, f.icon, 116, y + (rowH - 12) / 2 - 20, 40, fg);
      ctx.font = '900 30px Nunito, sans-serif';
      const pill = v === 'NONE' ? 'NOT CHECKED' : label;
      const pw = ctx.measureText(pill).width + 40;
      ctx.fillStyle = bg;
      roundRect(ctx, W - 100 - pw, y + 14, pw, rowH - 40, 22);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.fillText(pill, W - 80 - pw, y + 47);
      ctx.fillStyle = '#3B2A26';
      ctx.fillText(fit(ctx, f.label, W - 330 - pw), 180, y + 47);
      y += rowH;
    });
    if (r.length > shown.length) {
      ctx.fillStyle = '#FFD3C2';
      ctx.font = '800 28px Nunito, sans-serif';
      ctx.fillText(`+ ${r.length - shown.length} more on the full list`, 100, y + 36);
      y += rowH;
    }

    // Footer.
    ctx.fillStyle = '#E9CFC3';
    ctx.font = '700 24px Nunito, sans-serif';
    const foot = counts().DANGEROUS
      ? `Already ate something dangerous? Call your vet or the ${data.helpline.name} (${data.helpline.display}).`
      : 'General guidance, not veterinary advice. Based on ASPCA and RSPCA Australia.';
    ctx.fillText(fit(ctx, foot, W - 160), 80, H - 120);
    if (logo.complete && logo.naturalWidth) {
      ctx.save(); roundRect(ctx, 80, H - 88, 44, 44, 12); ctx.clip(); ctx.drawImage(logo, 80, H - 88, 44, 44); ctx.restore();
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 30px Nunito, sans-serif';
    ctx.fillText('Pawtine', 136, H - 55);
    ctx.fillStyle = '#FFD3C2';
    ctx.font = '800 24px Nunito, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(SITE, W - 80, H - 56);
    ctx.textAlign = 'left';
    return cv;
  }

  // The preview is only drawn once the card section is near the screen, and off the
  // critical path, so the page stays responsive on load.
  let previewTimer = 0;
  let previewVisible = false;
  let previewUrl = '';
  function schedulePreview() {
    if (!previewVisible) return;
    clearTimeout(previewTimer);
    previewTimer = window.setTimeout(async () => {
      const cv = await drawCard();
      cv.toBlob((blob) => {
        if (!blob) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(blob);
        preview.src = previewUrl;
      }, 'image/jpeg', 0.7);
    }, 180);
  }
  new IntersectionObserver(
    ([e], obs) => {
      if (!e.isIntersecting) return;
      previewVisible = true;
      obs.disconnect();
      schedulePreview();
    },
    { rootMargin: '300px' },
  ).observe(preview);

  const fileName = () => `${(petName() || species).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-christmas-plate.png`;
  async function cardFile(): Promise<File> {
    const cv = await drawCard();
    const blob = await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), 'image/png'));
    return new File([blob], fileName(), { type: 'image/png' });
  }
  function download(file: File) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    status.textContent = 'Card downloaded.';
  }

  document.getElementById('card-download')!.addEventListener('click', async () => download(await cardFile()));
  document.getElementById('card-share')!.addEventListener('click', async () => {
    const file = await cardFile();
    const share = { files: [file], title: 'Our pet-safe Christmas plate', text: `Checked with Pawtine: ${summaryText()[0]}. ${location.href}` };
    if (navigator.canShare?.(share)) {
      try {
        await navigator.share(share);
        status.textContent = 'Shared.';
      } catch (e) {
        if ((e as DOMException).name !== 'AbortError') download(file);
      }
    } else {
      download(file); // Fallback: browsers without file sharing (most desktops).
    }
  });

  logo.addEventListener('load', schedulePreview);
  render();
}
