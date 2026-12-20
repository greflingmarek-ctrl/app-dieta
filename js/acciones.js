// Acciones comunes a varias pantallas: marcar, cambiar una comida, mover la libre…
// Cada acción recibe el elemento pulsado (con sus data-*). Si devuelve true, se repinta la pantalla.

import {
  comida, slotDe, opcionesPara, elegir, alternarHecho, destinosLibre, moverLibre,
  esLibre, esFinde, NOMBRE_SLOT, NOMBRE_DIA, diaSemana
} from './plan.js';
import { corta } from './fechas.js';
import { abrirHoja, cerrarHoja, errorEnHoja, botonOpcion, esc, aviso } from './ui.js';

const nombreHueco = (f, slot) => `${NOMBRE_SLOT[slot].toLowerCase()} del ${NOMBRE_DIA[diaSemana(f)].toLowerCase()} ${corta(f)}`;

export function abrirCambiar(f, slot) {
  const s = slotDe(f, slot);
  const datos = `data-f="${f}" data-slot="${slot}"`;
  let cuerpo = '';

  if (esLibre(s.id) && esFinde(f) && destinosLibre(f, slot).length) {
    cuerpo += `<button type="button" class="btn btn-sec btn-bloque" data-acc="moverLibre" ${datos}>Mover la libre a otro momento del fin de semana</button>
      <h3>O cámbiala por:</h3>`;
  }
  if (s.fuera && s.id) {
    cuerpo += `<button type="button" class="btn btn-sec btn-bloque" data-acc="elegir" ${datos} data-id="">Quitar la elección</button><h3>Opciones</h3>`;
  }
  cuerpo += opcionesPara(f, slot).map((c) => {
    const nota = c.id === s.original ? 'la del plan' : '';
    return botonOpcion(c, `data-acc="elegir" ${datos} data-id="${esc(c.id)}"`, c.id === s.id, nota);
  }).join('');

  abrirHoja(`Cambiar ${nombreHueco(f, slot)}`, cuerpo);
}

export const acciones = {
  cerrarHoja() { cerrarHoja(); },

  volver() {
    if (history.length > 1) history.back();
    else location.hash = '#/hoy';
  },

  hecho(el) {
    const { f, slot } = el.dataset;
    if (alternarHecho(f, slot)) aviso(`${NOMBRE_SLOT[slot]} marcada como hecha`);
    return true;
  },

  cambiar(el) {
    abrirCambiar(el.dataset.f, el.dataset.slot);
  },

  elegir(el) {
    const { f, slot } = el.dataset;
    const id = el.dataset.id || null;
    const r = elegir(f, slot, id);
    if (r !== true) {
      if (document.getElementById('hoja').open) errorEnHoja(r);
      else aviso(r);
      return false;
    }
    cerrarHoja();
    if (id) aviso(`${NOMBRE_SLOT[slot]}: ${comida(id).nombre}`);
    return true;
  },

  moverLibre(el) {
    const { f, slot } = el.dataset;
    const destinos = destinosLibre(f, slot);
    const cuerpo = `<p>Elige dónde quieres la comida libre. Lo que había allí pasa al hueco actual (${esc(nombreHueco(f, slot))}).</p>`
      + destinos.map((d) => {
        const c = comida(d.id);
        return `<button type="button" class="opcion" data-acc="moverA" data-f="${f}" data-slot="${slot}" data-df="${d.fecha}" data-dslot="${d.slot}">
          <span class="op-id">${NOMBRE_DIA[diaSemana(d.fecha)].slice(0, 3)}</span>
          <span class="op-nombre">${NOMBRE_SLOT[d.slot]} del ${NOMBRE_DIA[diaSemana(d.fecha)].toLowerCase()}</span>
          <span class="op-macros">Ahora: ${esc(c ? c.nombre : 'nada')}</span>
        </button>`;
      }).join('');
    abrirHoja('Mover la libre', cuerpo);
  },

  moverA(el) {
    const { f, slot, df, dslot } = el.dataset;
    moverLibre(f, slot, df, dslot);
    cerrarHoja();
    aviso(`Libre movida a la ${nombreHueco(df, dslot)}`);
    return true;
  }
};
