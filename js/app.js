const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v) => v == null ? 'Consultar' : '$' + Number(v).toLocaleString('es-AR');

/* ---------- intro: la pila cae; el scroll se libera al terminar ---------- */
if (html.classList.contains('con-intro')) {
  html.classList.add('bloq');
  setTimeout(() => html.classList.remove('bloq'), 1800);
}

/* ---------- entradas al scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .18 });
$$('.rv').forEach(el => io.observe(el));

/* ---------- barra fija: aparece al dejar el hero ---------- */
const barra = $('#barra');
const hero = $('#inicio');
new IntersectionObserver(([e]) => barra.classList.toggle('on', !e.isIntersecting), { threshold: 0, rootMargin: '-55% 0px 0px 0px' }).observe(hero);

/* la píldora del panel se esconde mientras el hero o el WOW están en pantalla */
const enVista = new Set();
const ioPill = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? enVista.add(e.target) : enVista.delete(e.target)); html.classList.toggle('sin-pill', enVista.size > 0); }, { threshold: .15 });
['#inicio', '#wow'].forEach(s => ioPill.observe($(s)));

/* ---------- menú del celu ---------- */
const menu = $('#menu'), menuBtn = $('#menu-btn');
let scrollY0 = 0;
const abrirMenu = () => { menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); scrollY0 = scrollY; document.body.style.cssText = `position:fixed;top:-${scrollY0}px;left:0;right:0`; $('#menu-x').focus(); };
const cerrarMenu = (destino) => {
  menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.cssText = ''; scrollTo(0, scrollY0);
  if (destino) $(destino)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};
menuBtn.addEventListener('click', abrirMenu);
$('#menu-x').addEventListener('click', () => cerrarMenu());
$$('a', menu).forEach(a => a.addEventListener('click', e => { e.preventDefault(); cerrarMenu(a.getAttribute('href')); }));
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) cerrarMenu(); });

/* ---------- filas deslizables: arrastre con el mouse desde cualquier punto ---------- */
function arrastrable(el) {
  let x0 = 0, s0 = 0, abajo = false, movio = false;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || getComputedStyle(el).overflowX === 'visible') return;
    abajo = true; movio = false; x0 = e.clientX; s0 = el.scrollLeft;
  });
  addEventListener('pointermove', e => {
    if (!abajo) return;
    const dx = e.clientX - x0;
    if (!movio && Math.abs(dx) > 5) { movio = true; el.classList.add('arrastrando'); }
    if (movio) { el.scrollLeft = s0 - dx; e.preventDefault(); }
  });
  addEventListener('pointerup', () => {
    if (!abajo) return; abajo = false;
    if (movio) {
      el.classList.remove('arrastrando');
      const hijo = [...el.children].reduce((m, c) => Math.abs(c.offsetLeft - el.scrollLeft - parseFloat(getComputedStyle(el).paddingLeft)) < Math.abs(m.offsetLeft - el.scrollLeft - parseFloat(getComputedStyle(el).paddingLeft)) ? c : m, el.children[0]);
      el.scrollTo({ left: hijo.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft), behavior: 'smooth' });
      el.addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
    }
  });
  el.addEventListener('dragstart', e => e.preventDefault());
}
['#vid-pizzas', '#afiches', '#galeria'].forEach(s => $(s) && arrastrable($(s)));

/* ---------- visor de fotos: entra completa, sin scroll ---------- */
const visor = $('#visor'), visorImg = $('#visor-img');
let grupo = [], idx = 0;
const mostrarFoto = () => { const b = grupo[idx]; visorImg.src = b.dataset.src; visorImg.alt = b.querySelector('img')?.alt || ''; };
const abrirVisor = (btn) => {
  grupo = $$('[data-src]', btn.parentElement); idx = grupo.indexOf(btn); mostrarFoto();
  visor.hidden = false; scrollY0 = scrollY; document.body.style.cssText = `position:fixed;top:-${scrollY0}px;left:0;right:0`; $('#visor-x').focus();
};
const cerrarVisor = () => { visor.hidden = true; document.body.style.cssText = ''; scrollTo(0, scrollY0); };
$$('.afiche, .gal').forEach(b => b.addEventListener('click', () => abrirVisor(b)));
$('#visor-x').addEventListener('click', cerrarVisor);
$('#visor-prev').addEventListener('click', () => { idx = (idx - 1 + grupo.length) % grupo.length; mostrarFoto(); });
$('#visor-next').addEventListener('click', () => { idx = (idx + 1) % grupo.length; mostrarFoto(); });
visor.addEventListener('click', e => { if (e.target === visor) cerrarVisor(); });
addEventListener('keydown', e => {
  if (visor.hidden) return;
  if (e.key === 'Escape') cerrarVisor();
  if (e.key === 'ArrowLeft') $('#visor-prev').click();
  if (e.key === 'ArrowRight') $('#visor-next').click();
});

/* ---------- abierto / cerrado (hora de Buenos Aires) ---------- */
(() => {
  const el = $('#estado'); if (!el) return;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Argentina/Buenos_Aires', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const dia = p.weekday, min = (+p.hour % 24) * 60 + +p.minute;
  const abre = ['Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const abierto = abre.includes(dia) && min >= 19 * 60 + 30;
  if (abierto) { el.textContent = 'Abierto ahora · hasta las 00:00 hs'; el.classList.add('abierto'); }
  else { el.textContent = abre.includes(dia) ? 'Cerrado · hoy abre a las 19:30 hs' : 'Cerrado · abre el miércoles a las 19:30 hs'; el.classList.add('cerrado'); }
})();

/* ---------- KIT ---------- */
await new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }));
const { initKit } = await import('../kit/kit.js?v=1');
const kit = await initKit({
  config: 'cliente.json',
  carrito: { label: 'Tu caja', fab: false },
  badge: true,
});

/* contador de la caja en la barra */
const barraN = $('#barra-n');
const pintarN = () => { const n = (kit.carrito?.lineas || []).reduce((a, l) => a + (l.cant || 0), 0); barraN.textContent = n; };
pintarN();
document.addEventListener('kit:carrito', () => { pintarN(); barraN.classList.add('salta'); setTimeout(() => barraN.classList.remove('salta'), 300); });

/* ---------- la carta como vidriera (se arma con los datos del kit: el dueño la edita en /admin) ---------- */
const SOLO_LOCAL = new Set(['tirada']);
let productos = [];
document.addEventListener('kit:carta', (e) => {
  productos = e.detail.productos || [];
  const pizzas = productos.filter(p => p.categoria === 'pizzas' && p.disponible !== false);
  $('#vid-pizzas').innerHTML = pizzas.map((p, i) => `
    <article class="pz">
      <figure class="pz-foto">${p.foto ? `<img src="${esc(p.foto)}" alt="Pizza ${esc(p.nombre)}" width="640" height="480" loading="lazy">` : ''}<span class="pz-n">${String(i + 1).padStart(2, '0')}</span>${p.precio != null ? `<div data-kit-qty="${esc(p.id)}"></div>` : ''}</figure>
      <h3>${esc(p.nombre)} ${(p.etiquetas || []).map(t => kit.etiquetaHTML ? kit.etiquetaHTML(t) : '').join('')}</h3>
      <p>${esc(p.descripcion || '')}</p>
      <div class="pz-pie"><span class="precio">${fmt(p.precio)}</span></div>
    </article>`).join('') + `<div class="pz-caja"><b>Una por persona.</b><span>Retirás en Crámer 3476, de miércoles a domingo desde las 19:30 hs.</span><button class="btn-caja" type="button" data-kit-open="carrito">Ver tu caja</button></div>`;
  const cats = ['entradas', 'postres', 'bebidas'];
  const activa = $('.vid-tabs [aria-selected="true"]')?.dataset.tab || 'entradas';
  $('#vid-listas').innerHTML = cats.map(c => `
    <ul class="lista" data-lista="${c}" ${c === activa ? '' : 'hidden'} role="tabpanel">
      ${productos.filter(p => p.categoria === c && p.disponible !== false).map((p, i) => `
        <li style="--i:${i}"><span><b>${esc(p.nombre)}</b>${p.descripcion ? `<small>${esc(p.descripcion)}</small>` : ''}</span>
        <span class="precio">${fmt(p.precio)}</span>
        ${SOLO_LOCAL.has(p.id) || p.precio == null ? '<span class="solo">Local</span>' : `<div data-kit-qty="${esc(p.id)}"></div>`}</li>`).join('')}
    </ul>`).join('');
  kit.carrito?.sync();
  precargar();
  actualizarMazo();
});
$$('.vid-tabs button').forEach(b => b.addEventListener('click', () => {
  $$('.vid-tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  $$('.lista').forEach(l => {
    const on = l.dataset.lista === b.dataset.tab; l.hidden = !on;
    if (on) $$('li', l).forEach(li => { li.style.animation = 'none'; void li.offsetWidth; li.style.animation = ''; });
  });
}));

/* ---------- WOW: la tirada del Demone ---------- */
const MAZO = [
  { id: 'margherita', n: 'I', arcano: 'El Mago', lectura: 'Tres cosas y magia. Hoy vas a lo que nunca falla.' },
  { id: 'marinara', n: 'II', arcano: 'La Sacerdotisa', lectura: 'Sin queso y sin culpa: la más sabia de la casa.' },
  { id: 'pepperoni', n: 'III', arcano: 'El Diablo', lectura: 'Se viene una noche larga y no la pensás compartir.' },
  { id: 'mortadela', n: 'IV', arcano: 'Los Enamorados', lectura: 'Alguien te va a pedir un bocado. Decí que no.' },
  { id: 'fugazzeta-rellena', n: 'V', arcano: 'El Mundo', lectura: 'El universo te pide queso que se estira.' },
  { id: 'hongos', n: 'VI', arcano: 'La Luna', lectura: 'Noche de hongos y crema de ajo. Misterio del bueno.' },
  { id: 'vodka-sauce', n: 'VII', arcano: 'La Estrella', lectura: 'Tu noche brilla, con un toque picante.' },
  { id: 'hot-cipolla', n: 'VIII', arcano: 'La Torre', lectura: 'Lo que tenías planeado se prende fuego. Para bien.' },
  { id: 'especial-del-dia', n: 'IX', arcano: 'La Rueda', lectura: 'Cambia cada semana: que decida la suerte.' },
];
const abanico = $('#abanico'), tc = $('#tc');
const F = k => $(`[data-f="${k}"]`, tc);
let elegida = -1, ocupado = false;
const dato = (i) => productos.find(p => p.id === MAZO[i].id) || {};

const DESK = [-44, -37, -30, -23.5, -17, 17, 26, 35, 44];
MAZO.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'mini'; b.setAttribute('role', 'listitem');
  b.setAttribute('aria-label', `Sacar la carta ${c.n} del mazo`);
  b.innerHTML = `<b>${c.n}</b>`; b.dataset.i = i;
  abanico.appendChild(b);
});
const minis = $$('.mini', abanico);
const ubicar = () => { const d = innerWidth >= 1024; minis.forEach((m, i) => m.style.setProperty('--a', (d ? DESK[i] : (i - 4) * 7) + 'deg')); };
ubicar(); addEventListener('resize', ubicar);

const cantDe = (id) => (kit.carrito?.lineas || []).filter(l => l.id === id).reduce((a, l) => a + l.cant, 0);
function llenar(i) {
  const c = MAZO[i], p = dato(i);
  F('num').textContent = c.n; F('arcano').textContent = c.arcano; F('nombre').textContent = p.nombre || '';
  F('lectura').textContent = c.lectura; F('ing').textContent = p.descripcion || ''; F('precio').textContent = fmt(p.precio);
  const img = F('foto'); img.src = p.foto || ''; img.alt = `Pizza ${p.nombre || ''}`;
  pintarBadge();
  F('sumar').setAttribute('aria-label', `Sumar ${p.nombre || ''} a tu caja`);
  F('sumar').hidden = p.precio == null;
}
function pintarBadge() { if (elegida < 0) return; const n = cantDe(MAZO[elegida].id), b = $('.mas-n', tc); b.textContent = n; b.hidden = !n; }
function actualizarMazo() { if (elegida >= 0) llenar(elegida); }
document.addEventListener('kit:carrito', pintarBadge);

const precargadas = new Map();
function precargar() { MAZO.forEach((c, i) => { const src = dato(i).foto; if (src && !precargadas.has(src)) { const im = new Image(); im.decoding = 'async'; im.src = src; precargadas.set(src, im); } }); }
const lista = (src) => { const im = precargadas.get(src); return im ? (im.decode ? im.decode().catch(() => {}) : Promise.resolve()) : Promise.resolve(); };
const espera = (ms) => new Promise(r => setTimeout(r, ms));

async function elegir(i) {
  if (ocupado || i === elegida) return;
  ocupado = true;
  const primera = elegida < 0;
  elegida = i;
  minis.forEach((m, k) => m.classList.toggle('sacada', k === i));
  tc.classList.add('jugada');
  const rt = tc.getBoundingClientRect();
  if (rt.top < 64 || rt.bottom > innerHeight + 40) scrollBy({ top: rt.top - 80, behavior: 'auto' });
  await Promise.race([lista(dato(i).foto), espera(700)]);
  if (primera || reduce) {
    llenar(i);
    tc.classList.add('volteada');
    await espera(reduce ? 0 : 620);
  } else {
    // la carta gira de canto, cambia de pizza y vuelve: un solo movimiento, sin saltos
    const a = tc.animate([{ transform: 'perspective(1200px) rotateY(0deg)' }, { transform: 'perspective(1200px) rotateY(90deg)' }], { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    await a.finished;
    llenar(i);
    const b = tc.animate([{ transform: 'perspective(1200px) rotateY(-90deg)' }, { transform: 'perspective(1200px) rotateY(0deg)' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.2,1)' });
    a.cancel();
    await b.finished;
  }
  ocupado = false;
}

minis.forEach(m => {
  let x0, y0, mov = false, id = null;
  m.addEventListener('pointerdown', e => {
    if (m.classList.contains('sacada')) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; mov = false;
    try { m.setPointerCapture(id); } catch {}
    m.classList.add('arrastra');
  });
  m.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.hypot(dx, dy) > 6) mov = true;
    m.style.translate = `${dx}px ${dy}px`;
  });
  m.addEventListener('pointerup', e => {
    if (e.pointerId !== id) return;
    id = null; m.classList.remove('arrastra');
    if (!mov || e.clientY - y0 < -50) elegir(+m.dataset.i);
    requestAnimationFrame(() => (m.style.translate = ''));
  });
  m.addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; m.classList.remove('arrastra'); m.style.translate = ''; } });
  m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(+m.dataset.i); } });
});

const azar = () => {
  if (ocupado) return;
  abanico.classList.remove('baraja'); void abanico.offsetWidth; abanico.classList.add('baraja');
  let i; do { i = Math.floor(Math.random() * MAZO.length); } while (i === elegida);
  setTimeout(() => elegir(i), reduce ? 0 : 520);
};
$('#azar').addEventListener('click', azar);
tc.addEventListener('click', e => { if (!tc.classList.contains('volteada') && !e.target.closest('.mas')) azar(); });

F('sumar').addEventListener('click', e => {
  e.stopPropagation();
  if (elegida < 0) return;
  kit.carrito?.agregar(MAZO[elegida].id, 1, { origen: e.currentTarget });
});
