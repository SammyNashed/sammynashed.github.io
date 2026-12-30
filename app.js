const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The wheel. Positive slice index = that slice sits clockwise from the top, so showing it turns the disc back. */
const slices = [['Folio', '#folio'], ['Emran', '#emran'], ['Chess 2.0', '#chess'], ['RATL', '#ratl'], ['Choose Your Fate', '#fate'], ['Rota', '#rota'], ['Paradox', '#paradox'], ['WhatsApp theme', '#whatsapp'], ['Trichyguard', '#trichy'], ['Quiet Tab', '#quiet']];
const wheel = $('#wheel'), disc = $('#disc'), hubName = $('#hubName'), hubLink = $('#hubLink'), STEP = 36;
let angle = 0, vel = 0, target = 0, frame = 0, last = 0, shown = 0, drag = null;
const mod = (n, m) => ((n % m) + m) % m;
const sliceAt = a => mod(Math.round(-a / STEP), slices.length);

function paint() {
  disc.style.transform = `rotate(${angle}deg)`;
  const now = sliceAt(angle);
  if (now === shown) return;
  shown = now;
  hubName.textContent = slices[now][0];
  hubLink.href = slices[now][1];
  if (!calm && !drag) hubName.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' });
}
function tick(t) {
  let dt = Math.min(32, t - last) / 1000; last = t;
  for (; dt > 0; dt -= .004) {           // small fixed steps: same feel at 60 and 165 Hz
    const h = Math.min(.004, dt);
    vel += (-90 * (angle - target) - 19 * vel) * h;   // critically damped, so it lands without bouncing
    angle += vel * h;
  }
  if (Math.abs(angle - target) < .02 && Math.abs(vel) < .5) { angle = target; vel = 0; frame = 0; paint(); return; }
  paint();
  frame = requestAnimationFrame(tick);
}
function settle(to) {
  target = to;
  if (calm) { angle = to; vel = 0; paint(); return; }
  if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
}
const turn = n => settle((Math.round(target / STEP) - n) * STEP);
$('#next').onclick = () => turn(1);
$('#prev').onclick = () => turn(-1);
wheel.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); else return;
  e.preventDefault();
});
const degAt = (e, c) => Math.atan2(e.clientX - c.x, c.y - e.clientY) * 180 / Math.PI;
wheel.addEventListener('pointerdown', e => {
  if (e.button || e.target.closest('.hub')) return;
  const b = wheel.getBoundingClientRect(), c = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  cancelAnimationFrame(frame); frame = 0; vel = 0;
  drag = { id: e.pointerId, c, prev: degAt(e, c), t: e.timeStamp, moved: 0, queued: 0 };
  wheel.setPointerCapture(e.pointerId); wheel.classList.add('held');
});
wheel.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = degAt(e, drag.c); let step = d - drag.prev;
  if (step > 180) step -= 360; else if (step < -180) step += 360;
  const dt = Math.max(1, e.timeStamp - drag.t);
  vel = vel * .6 + (step / dt * 1000) * .4;
  drag.prev = d; drag.t = e.timeStamp; drag.moved += Math.abs(step); angle += step;
  if (!drag.queued) drag.queued = requestAnimationFrame(() => { if (drag) { drag.queued = 0; paint(); } });
});
function drop(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { moved, prev, t } = drag; drag = null; wheel.classList.remove('held');
  if (moved < 1.2 && e.type === 'pointerup') {           // a click: bring that slice up, or open it if it is already up
    const off = Math.round(prev / STEP);
    if (!off) location.hash === slices[shown][1] ? go(slices[shown][1]) : hubLink.click();
    else settle((Math.round(angle / STEP) - off) * STEP);
    return;
  }
  if (e.timeStamp - t > 90) vel = 0;
  vel = Math.max(-1400, Math.min(1400, vel));
  settle(Math.round((angle + vel * .28) / STEP) * STEP);
}
wheel.addEventListener('pointerup', drop);
wheel.addEventListener('pointercancel', drop);

/* Folders are sticky, so a plain #link cannot find them once they are stacked. */
const stack = $('#stack'), folders = $$('.folder');
function go(hash) {
  const i = folders.findIndex(f => '#' + f.id === hash);
  if (i < 0) return false;
  const top = stack.getBoundingClientRect().top + scrollY + i * folders[0].offsetHeight - parseFloat(getComputedStyle(folders[0]).top);
  scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
  return true;
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a && go(a.getAttribute('href'))) { e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); }
});
if (location.hash) addEventListener('load', () => go(location.hash));

/* Wallpapers: the new one is decoded before it fades in, so the fade never hitches. */
const walls = $('.walls'), folio = $('.folio');
$$('.picker button').forEach(b => b.onclick = async () => {
  const k = b.dataset.wall;
  $$('.picker button').forEach(x => x.setAttribute('aria-pressed', x === b));
  let img = $(`img[src="img/w-${k}.webp"]`, walls);
  if (!img) { img = new Image(1920, 1200); img.alt = ''; img.src = `img/w-${k}.webp`; await img.decode().catch(() => {}); walls.append(img); img.offsetWidth; }
  folio.dataset.wall = k;
  if (b.getAttribute('aria-pressed') !== 'true') return;
  $$('img', walls).forEach(x => x.classList.toggle('on', x === img));
});

/* Films: only the one on screen plays. */
const film = $('#film');
$$('[data-feat]').forEach(b => b.onclick = () => {
  if (b.getAttribute('aria-pressed') === 'true') return;
  $$('[data-feat]').forEach(x => x.setAttribute('aria-pressed', x === b));
  film.poster = `img/feat-${b.dataset.feat}.webp`; film.parentNode.style.backgroundImage = `url(img/feat-${b.dataset.feat}.webp)`; film.src = `img/feat-${b.dataset.feat}.mp4`;
  film.setAttribute('aria-label', 'Folio: ' + b.textContent);
  if (!calm) film.play().catch(() => {});
});
/* Starting a video wakes the hardware decoder, which can freeze Chrome for half a second.
   So a film never starts while the page is moving, only once it rests. */
const due = new Set(); let rest = 0;
const startDue = () => { rest = 0; due.forEach(v => v.play().catch(() => {})); due.clear(); };
const wait = () => { clearTimeout(rest); rest = setTimeout(startDue, 180); };
addEventListener('scroll', () => { if (due.size) wait(); }, { passive: true });
const plays = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting && !calm) { due.add(e.target); wait(); } else { due.delete(e.target); e.target.pause(); }
}), { threshold: .35 });
$$('[data-play]').forEach(v => plays.observe(v));

const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)));
$$('[data-live]').forEach(x => live.observe(x));
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
$$('[data-r],[data-card]').forEach(x => seen.observe(x));

$('#copySham').onclick = async e => {
  const b = e.currentTarget, a = $('#shamAddr');
  try { await navigator.clipboard.writeText(a.textContent); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy address', 1600); }
  catch { getSelection().selectAllChildren(a); }
};

/* pictures: fetch them all once the page is up, and hold their space (no alt text) until they arrive */
{
  const lazy = [...document.querySelectorAll('img[loading="lazy"]')];
  for (const im of lazy) {
    if (im.complete && im.naturalWidth) continue;
    im.style.aspectRatio = im.getAttribute('width') + '/' + im.getAttribute('height');
    im.style.color = 'transparent';
    const done = () => { im.style.aspectRatio = im.style.color = ''; };
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', done, { once: true });
  }
  const all = () => lazy.forEach(im => { im.loading = 'eager'; });
  if (document.readyState === 'complete') all(); else addEventListener('load', all, { once: true });
}
