const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- VCR display ---------- */
// The tape counter follows the scroll position. Scrolling is fast-forward or
// rewind; stop and it drops back to PLAY.
const clock = $('#clock');
const mode = $('#mode');
const two = n => String(n).padStart(2, '0');
let lastY = scrollY, idle;

function count() {
  const s = Math.max(0, Math.floor(scrollY / 6));
  clock.textContent = `SP ${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
addEventListener('scroll', () => {
  count();
  mode.textContent = scrollY >= lastY ? '▶▶ FF' : '◀◀ REW';
  lastY = scrollY;
  clearTimeout(idle);
  idle = setTimeout(() => { mode.textContent = 'PLAY ▶'; }, 260);
}, { passive: true });
count();

/* ---------- tracking error ---------- */
// A band tears across the screen at random, never on a beat.
const tear = $('.tear');
function glitch() {
  if (reduce) return;
  const h = 30 + Math.random() * 90;
  tear.style.top = Math.random() * (innerHeight - h) + 'px';
  tear.style.height = h + 'px';
  document.body.style.setProperty('--tx', (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 10) + 'px');
  document.body.classList.add('tracking');
  setTimeout(() => {
    tear.style.height = '0';
    document.body.classList.remove('tracking');
  }, 70 + Math.random() * 160);
}
(function next() {
  setTimeout(() => {
    glitch();
    if (Math.random() < .3) setTimeout(glitch, 120);
    next();
  }, 5000 + Math.random() * 14000);
})();
$$('.menu a').forEach(a => a.addEventListener('click', glitch));
$('.rewind').addEventListener('click', () => { glitch(); scrollTo({ top: 0 }); });

/* ---------- estado.txt ---------- */
const STAGES = { 'en cola': 0, 'ideas': 1, 'bocetos': 2, 'boceto final': 3, 'color': 4, 'terminada': 5 };
const plain = s => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function parseEstado(text) {
  const out = { open: null, list: [] };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\uFEFF/, '').trim();
    if (!line || line.startsWith('//')) continue;
    if (line.includes('|')) {
      const [code, name = '', stage = ''] = line.split('|').map(s => s.trim());
      out.list.push({ code, name, stage });
    } else if (plain(line).startsWith('comisiones')) {
      const value = plain(line.split(':').slice(1).join(':'));
      if (value.startsWith('abiert')) out.open = true;
      if (value.startsWith('cerrad')) out.open = false;
    }
  }
  return out;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function queueRow({ code, name, stage }) {
  const li = el('li');
  const info = el('span', 'stage', stage);
  const level = STAGES[plain(stage)];
  if (level !== undefined) {
    const bar = el('span', 'level');
    bar.setAttribute('aria-hidden', 'true');
    for (let i = 1; i <= 5; i++) bar.append(el('i', i <= level ? 'on' : ''));
    info.append(bar);
  }
  li.append(el('span', 'n', code), el('span', '', name), info);
  return li;
}

async function loadEstado() {
  const queue = $('#cola');
  const note = $('#cola-nota');
  try {
    const res = await fetch('estado.txt', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const { open, list } = parseEstado(await res.text());
    if (open !== null) {
      $$('[data-estado="corto"]').forEach(e => { e.textContent = open ? 'ABIERTO' : 'CERRADO'; });
      $$('[data-estado="largo"]').forEach(e => { e.textContent = open ? 'COMISIONES ABIERTAS' : 'COMISIONES CERRADAS'; });
    }
    if (!queue) return;
    queue.replaceChildren(...list.map(queueRow));
    queue.hidden = !list.length;
    note.textContent = list.length ? '' : 'No hay comisiones en la lista ahora mismo.';
  } catch {
    if (note) note.textContent = 'No se pudo cargar la lista. Escríbeme y te digo cómo va tu comisión.';
  }
}
loadEstado();

/* ---------- filters (gallery, merch) ---------- */
const filters = $$('.filters button');
filters.forEach(b => b.addEventListener('click', () => {
  filters.forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('[data-category]').forEach(item => {
    item.hidden = b.dataset.filter !== 'all' && item.dataset.category !== b.dataset.filter;
  });
}));

/* ---------- +18 covers ---------- */
$$('.cover').forEach(c => c.addEventListener('click', () => c.remove()));

/* ---------- copy product code ---------- */
$$('.copy').forEach(b => b.addEventListener('click', async () => {
  const label = b.textContent;
  try {
    await navigator.clipboard.writeText(b.dataset.code);
    b.textContent = 'COPIADO';
  } catch {
    b.textContent = b.dataset.code;
  }
  setTimeout(() => { b.textContent = label; }, 1500);
}));

/* ---------- Konami code: colour tape ---------- */
const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let typed = [];
addEventListener('keydown', e => {
  typed = [...typed, e.key].slice(-konami.length);
  if (typed.join() === konami.join()) { glitch(); document.body.classList.toggle('colour'); }
});
