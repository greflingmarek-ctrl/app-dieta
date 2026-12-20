// Datos del usuario guardados en el propio móvil (localStorage).
// plan.json no se toca nunca: aquí solo se guarda lo que cambias y lo que marcas.
//
// dias:   { 'AAAA-MM-DD': { comida?: 'F2', merienda?: 'M3', cena?: 'D1', hecho?: { comida: true } } }
// pesos:  [ { fecha: 'AAAA-MM-DD', kg: 82.4 } ]  (ordenados por fecha)
// compra: { '1': { 'avena|g': true } }            (marcas de la lista por semana)
// plan:   un plan.json cargado por el usuario, o null para usar el original

import { fechaHoy } from './fechas.js';

const CLAVE = 'app-dieta.v1';

const nuevo = () => ({ version: 1, dias: {}, pesos: [], compra: {}, ultimaCopia: null, plan: null });

function cargar() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (d && d.version === 1) return Object.assign(nuevo(), d);
  } catch (e) { /* datos dañados: se empieza de cero */ }
  return nuevo();
}

let datos = cargar();

export const db = () => datos;

export function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
    return true;
  } catch (e) {
    alert('No se han podido guardar los datos en el móvil. Puede que no quede espacio libre.');
    return false;
  }
}

/** Registro de un día (lo crea si no existe). */
export const reg = (f) => (datos.dias[f] ??= {});

/** Quita registros vacíos para no acumular basura. */
export function limpiar(f) {
  const r = datos.dias[f];
  if (!r) return;
  if (r.hecho && !Object.keys(r.hecho).length) delete r.hecho;
  if (!Object.keys(r).length) delete datos.dias[f];
}

export const hayDatos = () => Object.keys(datos.dias).length > 0 || datos.pesos.length > 0;

export function textoCopia() {
  const { ultimaCopia, ...resto } = datos;
  return JSON.stringify({ app: 'app-dieta', version: 1, exportado: new Date().toISOString(), datos: resto }, null, 2);
}

export function marcarCopiaHecha() {
  datos.ultimaCopia = fechaHoy();
  guardar();
}

/** Sustituye los datos por los de una copia. Devuelve true o un mensaje de error. */
export function restaurar(texto) {
  let o;
  try { o = JSON.parse(texto); } catch (e) { return 'El archivo no es un JSON válido.'; }
  const d = o && o.datos;
  if (o?.app !== 'app-dieta' || !d || typeof d.dias !== 'object' || !Array.isArray(d.pesos)) {
    return 'El archivo no es una copia de seguridad de esta app.';
  }
  datos = Object.assign(nuevo(), d, { version: 1, ultimaCopia: fechaHoy() });
  datos.pesos = datos.pesos
    .filter((p) => p && typeof p.fecha === 'string' && Number.isFinite(p.kg))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  guardar();
  return true;
}

export function borrarTodo() {
  datos = nuevo();
  localStorage.removeItem(CLAVE);
}
