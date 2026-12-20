// Arranque, navegación entre pantallas y service worker.

import { setOriginal, activarPlan, validarPlan, getPlan } from './plan.js';
import { db } from './storage.js';
import { acciones as comunes } from './acciones.js';
import { estado, aviso, esc } from './ui.js';

import hoy from './views/hoy.js';
import semana from './views/semana.js';
import compra from './views/compra.js';
import peso from './views/peso.js';
import opciones from './views/opciones.js';
import detalle from './views/detalle.js';
import { mas, reglas, datos } from './views/mas.js';

// nombre de ruta → [pantalla, pestaña que se ilumina]
const RUTAS = {
  hoy: [hoy, 'hoy'],
  semana: [semana, 'semana'],
  compra: [compra, 'compra'],
  peso: [peso, 'peso'],
  mas: [mas, 'mas'],
  opciones: [opciones, 'mas'],
  reglas: [reglas, 'mas'],
  datos: [datos, 'mas'],
  detalle: [detalle, null]
};

const main = document.getElementById('vista');
let vista = null;
let ultimoHash = null;
let ultimaPestana = 'hoy';

function leerRuta() {
  const h = location.hash.replace(/^#\/?/, '');
  const [camino, consulta = ''] = h.split('?');
  const [nombre, ...params] = camino.split('/').filter(Boolean).map(decodeURIComponent);
  return { nombre: RUTAS[nombre] ? nombre : 'hoy', params, q: new URLSearchParams(consulta) };
}

export function renderizar() {
  const { nombre, params, q } = leerRuta();
  const [pantalla, pestana] = RUTAS[nombre];
  vista = pantalla;
  main.innerHTML = pantalla.render(params, q);

  if (pestana) ultimaPestana = pestana;
  document.querySelectorAll('nav.tabs a').forEach((a) => {
    if (a.dataset.tab === ultimaPestana) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  const h1 = main.querySelector('h1');
  document.title = h1 ? `${h1.textContent.trim()} · Mi dieta` : 'Mi dieta';

  if (location.hash !== ultimoHash) {
    ultimoHash = location.hash;
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

// ---------- Eventos: una sola escucha para toda la app ----------

function ejecutar(nombre, el, ev) {
  const fn = vista?.acciones?.[nombre] || comunes[nombre];
  if (!fn) return;
  Promise.resolve(fn(el, ev)).then((r) => { if (r === true) renderizar(); });
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-acc]');
  if (el) { ev.preventDefault(); ejecutar(el.dataset.acc, el, ev); }
});

document.addEventListener('change', (ev) => {
  const el = ev.target.closest('[data-cambio]');
  if (el) ejecutar(el.dataset.cambio, el, ev);
});

document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('form[data-enviar]');
  if (form) { ev.preventDefault(); ejecutar(form.dataset.enviar, form, ev); }
});

// Tocar fuera de la hoja la cierra.
document.getElementById('hoja').addEventListener('click', (ev) => {
  if (ev.target.id === 'hoja') ev.target.close();
});

// ---------- Instalación y actualizaciones ----------

window.addEventListener('beforeinstallprompt', (ev) => {
  ev.preventDefault();
  estado.instalar = ev;
  if (leerRuta().nombre === 'mas') renderizar();
});

window.addEventListener('appinstalled', () => {
  estado.instalar = null;
  aviso('App instalada');
});

function registrarSW() {
  if (!('serviceWorker' in navigator)) return;
  let pedida = false;

  const ofrecer = (sw) => aviso('Hay una versión nueva de la app.', {
    texto: 'Actualizar',
    accion: () => { pedida = true; sw.postMessage('actualizar'); }
  });

  navigator.serviceWorker.register('sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) ofrecer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      sw?.addEventListener('statechange', () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) ofrecer(sw);
      });
    });
  }).catch(() => { /* sin service worker la app funciona, pero no sin conexión */ });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (pedida) location.reload();
  });
}

// ---------- Arranque ----------

async function iniciar() {
  let original = null;
  try {
    const r = await fetch('plan.json');
    if (!r.ok) throw new Error(r.status);
    original = await r.json();
  } catch (e) {
    if (!db().plan) {
      main.innerHTML = `<h1>No se pudo cargar el plan</h1>
        <p class="aviso-banda">No encuentro <b>plan.json</b>. Abre la app con conexión al menos una vez
        para que se guarde en el móvil.</p>`;
      return;
    }
  }

  const error = original && validarPlan(original);
  if (error && !db().plan) {
    main.innerHTML = `<h1>El plan tiene un error</h1><p class="aviso-banda">${esc(error)}</p>`;
    return;
  }
  setOriginal(error ? null : original);
  activarPlan();
  if (!getPlan()) return;

  window.addEventListener('hashchange', renderizar);
  renderizar();
  registrarSW();
  navigator.storage?.persist?.().catch(() => {});
}

iniciar();
