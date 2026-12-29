(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // ---- platos, con el nombre de su categoría para que "ceviche" encuentre todos los ceviches
  const dishes = $$('.dish').map((el) => {
    const sec = el.closest('section');
    const head = sec.querySelector('h2') ? sec.querySelector('h2').textContent : '';
    return { el, sec, text: norm(el.textContent + ' ' + head) };
  });

  // ---- diálogos: cerrar con botón o tocando fuera
  $$('dialog').forEach((dl) => {
    dl.addEventListener('click', (e) => { if (e.target === dl || e.target.closest('[data-close]')) dl.close(); });
  });

  // ---- menú hamburguesa: índice, modo noche y contacto
  const menu = $('#menu');
  $('#menu-list').innerHTML = $$('#cats a').map((a) => '<li><a href="' + a.getAttribute('href') + '">' + a.textContent + '</a></li>').join('');
  $('#menu-btn').addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.close(); });
  const themeBtn = $('#theme-btn'), root = document.documentElement;
  // modo noche solo manual: la carta abre siempre clara, aunque el teléfono esté en modo oscuro
  const syncTheme = () => themeBtn.setAttribute('aria-pressed', String(root.dataset.modo === 'noche'));
  themeBtn.addEventListener('click', () => {
    if (root.dataset.modo === 'noche') delete root.dataset.modo; else root.dataset.modo = 'noche';
    try { localStorage.setItem('casma-modo', root.dataset.modo || 'dia'); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  // ---- categoría activa al hacer scroll
  const links = $$('#cats a'), rail = $('#cats');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  let current = null;
  function setActive(id) {
    if (id === current) return;
    current = id;
    links.forEach((a) => a.removeAttribute('aria-current'));
    const a = byId.get(id);
    if (!a) return;
    a.setAttribute('aria-current', 'true');
    const left = a.offsetLeft - rail.clientWidth / 2 + a.offsetWidth / 2;
    rail.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  const sections = $$('main section[id]');
  function onScroll() {
    const y = parseFloat(getComputedStyle(root).getPropertyValue('--bar-h')) * 1.0625 + 40;
    let id = null;
    for (const s of sections) { if (!s.hidden && s.getBoundingClientRect().top <= y) id = s.id; }
    setActive(id);
  }
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  onScroll();

  // ---- buscador
  const q = $('#q'), status = $('#status'), empty = $('#empty'), star = $('.star');
  function search() {
    const t = norm(q.value.trim());
    let hits = 0;
    dishes.forEach((d) => { const ok = !t || d.text.includes(t); d.el.hidden = !ok; if (ok && d.sec !== star) hits++; });
    $$('main section').forEach((s) => { s.hidden = !!t && !$$('.dish', s).some((x) => !x.hidden); });
    if (t) star.hidden = true;
    empty.hidden = !t || hits > 0;
    status.textContent = t ? (hits ? hits + (hits === 1 ? ' plato con “' : ' platos con “') + q.value.trim() + '”' : '') : '';
    onScroll();
  }
  q.addEventListener('input', search);
  q.closest('form').addEventListener('submit', (e) => { e.preventDefault(); q.blur(); const f = $('main section:not([hidden])'); if (f) f.scrollIntoView(); });
  $('#clear').addEventListener('click', () => { q.value = ''; search(); q.focus(); });
  // ---- carrusel de portada: scroll-snap nativo + un temporizador de 5 s
  const track = $('#slides'), slides = $$('.slide', track), dots = $$('#hero-dots button'), hero = $('.hero');
  const pauseBtn = $('#hero-pause'), pauseTxt = $('#hero-pause-txt');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let idx = 0, stopped = still, held = false, holdTimer = 0;
  const go = (n) => track.scrollTo({ left: ((n + slides.length) % slides.length) * track.clientWidth, behavior: still ? 'auto' : 'smooth' });
  function mark() {
    idx = Math.round(track.scrollLeft / track.clientWidth);
    slides.forEach((sl, k) => { sl.inert = k !== idx; });
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === idx)));
  }
  function setStopped(v) {
    stopped = v;
    pauseBtn.setAttribute('aria-pressed', String(v));
    pauseTxt.textContent = v ? 'Reanudar carrusel' : 'Pausar carrusel';
  }
  track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  $('#hero-prev').addEventListener('click', () => go(idx - 1));
  $('#hero-next').addEventListener('click', () => go(idx + 1));
  pauseBtn.addEventListener('click', () => setStopped(!stopped));
  hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  hero.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') held = false; });
  // al tocar, se queda quieto un rato y después sigue solo
  hero.addEventListener('touchstart', () => { held = true; clearTimeout(holdTimer); holdTimer = setTimeout(() => { held = false; }, 8000); }, { passive: true });
  setInterval(() => { if (!stopped && !held && !document.hidden && !hero.querySelector(':focus-visible')) go(idx + 1); }, 5000);
  setStopped(stopped);
  mark();
})();
