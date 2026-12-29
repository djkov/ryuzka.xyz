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
$('.rewind')?.addEventListener('click', () => { glitch(); scrollTo({ top: 0 }); });

/* ---------- estado.txt ---------- */
const plain = s => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// true for "comisiones: abiertas", false for "cerradas", null if neither is there
function parseEstado(text) {
  for (const line of text.split(/\r?\n/).map(plain)) {
    const found = line.match(/^comisiones\s*:\s*(abiert|cerrad)/);
    if (found) return found[1] === 'abiert';
  }
  return null;
}

async function loadEstado() {
  const res = await fetch('estado.txt', { cache: 'no-cache' });
  const open = res.ok ? parseEstado(await res.text()) : null;
  if (open === null) return;
  $$('[data-estado="corto"]').forEach(e => { e.textContent = open ? 'ABIERTO' : 'CERRADO'; });
  $$('[data-estado="largo"]').forEach(e => { e.textContent = open ? 'COMISIONES ABIERTAS' : 'COMISIONES CERRADAS'; });
}
loadEstado().catch(() => {});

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
