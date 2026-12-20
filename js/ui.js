// Utilidades de interfaz compartidas por las pantallas.

import { MACROS } from './plan.js';

/** Estado de la app que no se guarda (por ejemplo, el aviso de instalación de Android). */
export const estado = { instalar: null };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

export const num = (n, dec = 0) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: dec }).format(n);

export const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function cantidad(c, u) {
  if (u === 'g' && c >= 1000) return `${num(c / 1000, 2)} kg`;
  if (u === 'ml' && c >= 1000) return `${num(c / 1000, 2)} l`;
  return `${num(c, 1)} ${u}`;
}

/** Fichas con las macros de una opción. */
export function chips(c) {
  return `<span class="chips">
    <span class="chip"><b>${num(c.kcal)}</b> kcal</span>
    <span class="chip">Prot. <b>${num(c.proteina)} g</b></span>
    <span class="chip">Hid. <b>${num(c.hidratos)} g</b></span>
    <span class="chip">Grasa <b>${num(c.grasa)} g</b></span>
  </span>`;
}

/** Barras de progreso de las macros frente al objetivo. */
export function barras(t, obj, claves = null) {
  return MACROS.filter(([k]) => !claves || claves.includes(k)).map(([k, nombre, u]) => {
    const meta = Number(obj[k]) || 0;
    const p = meta ? Math.min(100, (t[k] / meta) * 100) : 0;
    const pasado = meta && t[k] > meta * 1.05 ? ' pasado' : '';
    return `<div class="macro">
      <div class="macro-txt"><span>${nombre}</span><span><b>${num(t[k])}</b> / ${num(meta)} ${u}</span></div>
      <div class="barra${pasado}" role="progressbar" aria-label="${nombre}" aria-valuemin="0"
        aria-valuemax="${meta}" aria-valuenow="${Math.round(t[k])}"><span style="width:${p}%"></span></div>
    </div>`;
  }).join('');
}

/** Botón de opción para listas de elección. */
export function botonOpcion(c, attrs, actual = false, nota = '') {
  return `<button type="button" class="opcion${actual ? ' actual' : ''}" ${attrs} aria-pressed="${actual}">
    <span class="op-id">${esc(c.id)}</span>
    <span class="op-nombre">${esc(c.nombre)}</span>
    <span class="op-macros">${num(c.kcal)} kcal · ${num(c.proteina)} g proteína${nota ? ` · ${esc(nota)}` : ''}</span>
  </button>`;
}

// ---------- Hoja inferior ----------

const hoja = () => document.getElementById('hoja');

export function abrirHoja(titulo, cuerpo) {
  const d = hoja();
  d.innerHTML = `<div class="hoja-cab">
      <h2 id="hoja-titulo">${esc(titulo)}</h2>
      <button type="button" class="btn-icono" data-acc="cerrarHoja" aria-label="Cerrar">✕</button>
    </div>
    <div class="hoja-cuerpo">${cuerpo}</div>`;
  if (!d.open) d.showModal();
}

export function cerrarHoja() {
  const d = hoja();
  if (d.open) d.close();
}

export function errorEnHoja(texto) {
  const cuerpo = hoja().querySelector('.hoja-cuerpo');
  if (!cuerpo) return;
  cuerpo.querySelector('.aviso-banda')?.remove();
  cuerpo.insertAdjacentHTML('afterbegin', `<p class="aviso-banda" role="alert">${esc(texto)}</p>`);
  hoja().scrollTop = 0;
}

// ---------- Aviso flotante ----------

let temporizador;

export function aviso(texto, boton) {
  const el = document.getElementById('aviso');
  el.innerHTML = `<span>${esc(texto)}</span>${boton ? `<button type="button">${esc(boton.texto)}</button>` : ''}`;
  if (boton) el.querySelector('button').addEventListener('click', boton.accion);
  el.classList.add('visible');
  clearTimeout(temporizador);
  if (!boton) temporizador = setTimeout(() => el.classList.remove('visible'), 3500);
}
