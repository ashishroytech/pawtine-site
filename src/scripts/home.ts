/**
 * Homepage interactivity, ported from the Component class in design-reference/home.dc.html.
 * The page is fully rendered at build time; these functions only update what changes.
 */
type Verdict = 'SAFE' | 'CAREFUL' | 'DANGEROUS';
type Species = 'dog' | 'cat';

interface HomeData {
  words: string[];
  interval: number;
  hero: { key: string; name: string; verdict: Verdict; reason: string }[];
  checker: { key: string; name: string; dog: [Verdict, string]; cat: [Verdict, string] }[];
  v: Record<Verdict, [label: string, bg: string, fg: string]>;
  level: Record<Verdict, number>;
  off: string;
  tourInterval: number;
}

const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/** Replays the .pop entrance animation (the design re-mounts the element to do this). */
function replayPop(el: Element | null) {
  if (!el) return;
  el.classList.remove('pop');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('pop');
}

function setMeter(meter: HTMLElement | null, verdict: Verdict, data: HomeData) {
  if (!meter) return;
  const fg = data.v[verdict][2];
  const lvl = data.level[verdict];
  Array.from(meter.children).forEach((s, i) => ((s as HTMLElement).style.background = lvl >= i + 1 ? fg : data.off));
}

function setPill(pill: HTMLElement | null, verdict: Verdict, data: HomeData) {
  if (!pill) return;
  const [label, bg, fg] = data.v[verdict];
  pill.textContent = label;
  pill.style.background = bg;
  pill.style.color = fg;
}

/** 1 + 2: the hero word rotator and the hero phone, on one 2.2s timer (as in the design). */
function initHero(data: HomeData) {
  const word = $('#hero-word');
  const name = $('#hf-name');
  const reason = $('#hf-reason');
  const verdict = $('#hf-verdict');
  const meter = $('#hf-meter');
  const svgs = $$<HTMLElement>('[data-hero-food]');
  let w = 0;
  setInterval(() => {
    if (document.hidden) return;
    w = (w + 1) % data.words.length;
    if (word) {
      word.textContent = data.words[w];
      replayPop(word);
    }
    const h = data.hero[w % data.hero.length];
    svgs.forEach((s) => {
      const on = s.dataset.heroFood === h.key;
      s.hidden = !on;
      if (on) replayPop(s);
    });
    if (name) name.textContent = `${h.name}, for Milo`;
    if (reason) reason.textContent = h.reason;
    setPill(verdict, h.verdict, data);
    setMeter(meter, h.verdict, data);
  }, data.interval);
}

/** 3: the three AI scanner steps switch the coral panel. */
function initSteps() {
  const buttons = $$<HTMLButtonElement>('[data-step]');
  const panels = $$('[data-step-panel]');
  const select = (i: number) => {
    buttons.forEach((b, j) => {
      const on = i === j;
      b.setAttribute('aria-pressed', String(on));
      b.style.background = on ? '#FFFFFF' : 'transparent';
      b.style.borderColor = on ? '#FFFFFF' : '#F0D9CD';
      b.style.boxShadow = on ? '0 16px 34px rgba(120,60,40,.12)' : 'none';
      const num = $('[data-step-num]', b);
      if (num) num.style.color = on ? '#E2583D' : '#D7B3A5';
    });
    panels.forEach((p) => {
      const on = p.dataset.stepPanel === String(i);
      const wasHidden = p.hidden;
      p.hidden = !on;
      if (on && wasHidden) replayPop(p);
    });
  };
  buttons.forEach((b) => b.addEventListener('click', () => select(Number(b.dataset.step))));
}

/** 4: the Dog/Cat food checker. */
function initChecker(data: HomeData) {
  let species: Species = 'dog';
  let food = data.checker[0].key;
  const speciesButtons = $$<HTMLButtonElement>('[data-species]');
  const foodButtons = $$<HTMLButtonElement>('[data-food]');

  const render = () => {
    speciesButtons.forEach((b) => {
      const on = b.dataset.species === species;
      b.setAttribute('aria-pressed', String(on));
      b.style.background = on ? '#F2805F' : 'transparent';
      b.style.color = on ? '#2A1E1B' : '#FFF1E8';
    });
    foodButtons.forEach((b) => {
      const on = b.dataset.food === food;
      b.setAttribute('aria-pressed', String(on));
      b.style.background = on ? '#F2805F' : 'transparent';
      b.style.color = on ? '#2A1E1B' : '#FFF1E8';
      b.style.borderColor = on ? '#F2805F' : 'rgba(255,241,232,.3)';
    });
    const f = data.checker.find((x) => x.key === food) ?? data.checker[0];
    const [verdict, reason] = f[species];
    const name = $('#sel-name');
    const sp = $('#sel-species');
    const why = $('#sel-reason');
    if (name) name.textContent = f.name;
    if (sp) sp.textContent = species;
    if (why) why.textContent = reason;
    setPill($('#sel-verdict'), verdict, data);
    setMeter($('#sel-meter'), verdict, data);
  };

  speciesButtons.forEach((b) =>
    b.addEventListener('click', () => {
      species = b.dataset.species as Species;
      render();
    }),
  );
  foodButtons.forEach((b) =>
    b.addEventListener('click', () => {
      food = b.dataset.food ?? food;
      render();
    }),
  );
}

/** 5: "Try a day with Milo". */
function initDay() {
  const tasks = $$<HTMLButtonElement>('[data-task]');
  const count = $('#done-count');
  const bar = $('#day-bar');
  const allDone = $('#all-done');
  const done = new Set<string>();

  const render = () => {
    tasks.forEach((t) => {
      const d = done.has(t.dataset.task ?? '');
      t.setAttribute('aria-pressed', String(d));
      t.style.background = d ? '#FFF1EA' : '#FFFFFF';
      const ring = $('[data-ring]', t);
      if (ring) {
        ring.style.borderColor = d ? '#2F7D4F' : '#E2583D';
        ring.style.background = d ? '#2F7D4F' : 'transparent';
      }
      const name = $('[data-name]', t);
      if (name) name.style.textDecoration = d ? 'line-through' : 'none';
    });
    const n = done.size;
    if (count) count.textContent = String(n);
    if (bar) bar.style.width = `${n * 25}%`;
    if (allDone) {
      const show = n === tasks.length;
      if (show && allDone.hidden) replayPop(allDone);
      allDone.hidden = !show;
    }
  };

  tasks.forEach((t) =>
    t.addEventListener('click', () => {
      const k = t.dataset.task ?? '';
      if (done.has(k)) done.delete(k);
      else done.add(k);
      render();
    }),
  );
  $('#reset-day')?.addEventListener('click', () => {
    done.clear();
    render();
  });
}

/** 6: feature tabs. */
function initTabs() {
  const buttons = $$<HTMLButtonElement>('[data-tab]');
  const panels = $$('[data-tab-panel]');
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      const key = b.dataset.tab;
      buttons.forEach((x) => {
        const on = x.dataset.tab === key;
        x.setAttribute('aria-pressed', String(on));
        x.style.background = on ? '#3B2A26' : '#FFFFFF';
        x.style.color = on ? '#FFF6EF' : '#3B2A26';
        x.style.borderColor = on ? '#3B2A26' : '#F0D9CD';
      });
      panels.forEach((p) => {
        const on = p.dataset.tabPanel === key;
        const wasHidden = p.hidden;
        p.hidden = !on;
        if (on && wasHidden) Array.from(p.children).forEach(replayPop);
      });
    }),
  );
}

/**
 * App tour: a scroll-snap strip of screenshots. Chips, arrows, swipe, drag and keys all
 * move it; the card nearest the centre is the active one. It autoplays while on screen
 * (never with reduced motion) and stops for good once the visitor takes over.
 */
function initTour(interval: number) {
  const section = $('#tour');
  const track = $('[data-tour-track]');
  if (!section || !track) return;
  const cards = $$('[data-tour-card]', track);
  const chips = $$<HTMLButtonElement>('[data-tour-go]', section);
  const count = $('[data-tour-count]', section);
  const playBtn = $<HTMLButtonElement>('[data-tour-play]', section);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section.style.setProperty('--tour-ms', `${interval}ms`);
  let active = 0;
  let timer = 0;
  let inView = false;
  let userStopped = reduced;

  const centreOf = (i: number) => cards[i].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2;

  function setActive(i: number) {
    if (i === active && cards[i].dataset.pos === 'active') return;
    active = i;
    cards.forEach((c, n) => (c.dataset.pos = n === i ? 'active' : n < i ? 'before' : 'after'));
    chips.forEach((c, n) => {
      c.setAttribute('aria-pressed', n === i ? 'true' : 'false');
      if (n === i) {
        // Restart the chip's progress fill and keep the chip visible in its row.
        const fill = c.firstElementChild as HTMLElement | null;
        if (fill) { fill.style.animation = 'none'; void fill.offsetWidth; fill.style.animation = ''; }
        const row = c.parentElement!;
        row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
      }
    });
    if (count) count.textContent = String(i + 1);
  }

  function go(i: number) {
    const n = (i + cards.length) % cards.length;
    track!.scrollTo({ left: centreOf(n), behavior: reduced ? 'auto' : 'smooth' });
    setActive(n);
  }

  // Track the card nearest the centre while scrolling (swipe, trackpad, keys).
  let raf = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestD = Infinity;
      cards.forEach((c, n) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
        if (d < bestD) { bestD = d; best = n; }
      });
      setActive(best);
    });
  }, { passive: true });

  // Autoplay.
  const playing = () => !userStopped && inView && !document.hidden;
  function schedule() {
    clearTimeout(timer);
    section!.toggleAttribute('data-playing', playing());
    if (playing()) timer = window.setTimeout(() => { go(active + 1); schedule(); }, interval);
  }
  function stop() {
    if (userStopped) return;
    userStopped = true;
    updatePlayBtn();
    schedule();
  }
  function updatePlayBtn() {
    if (!playBtn) return;
    playBtn.textContent = userStopped ? 'Play tour' : 'Pause tour';
    playBtn.setAttribute('aria-pressed', userStopped ? 'true' : 'false');
  }
  if (playBtn && !reduced) {
    playBtn.hidden = false;
    playBtn.addEventListener('click', () => { userStopped = !userStopped; updatePlayBtn(); schedule(); });
  }
  updatePlayBtn();
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; schedule(); }, { threshold: 0.35 }).observe(section);
  document.addEventListener('visibilitychange', schedule);

  // Visitor controls.
  chips.forEach((c, n) => c.addEventListener('click', () => { stop(); go(n); }));
  $$('[data-tour-step]', section).forEach((b) => b.addEventListener('click', () => { stop(); go(active + Number(b.dataset.tourStep)); }));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stop(); go(active + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  track.addEventListener('touchstart', stop, { passive: true });
  track.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stop(); }, { passive: true });
  cards.forEach((c, n) => c.addEventListener('click', () => { if (n !== active && !moved) { stop(); go(n); } }));

  // Mouse drag (touch already scrolls natively).
  let down = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) { moved = true; stop(); track.classList.add('dragging'); }
    if (moved) track.scrollLeft = startLeft - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (moved) {
      track.classList.remove('dragging');
      go(active);
      setTimeout(() => (moved = false), 0);
    }
  });

  window.addEventListener('resize', () => track.scrollTo({ left: centreOf(active) }));
  setActive(0);
}

export function initHome() {
  const raw = document.getElementById('home-data')?.textContent;
  if (!raw) return;
  const data = JSON.parse(raw) as HomeData;
  initHero(data);
  initSteps();
  initChecker(data);
  initDay();
  initTabs();
  initTour(data.tourInterval);
}
