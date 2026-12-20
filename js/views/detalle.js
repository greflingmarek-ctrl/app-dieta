// Pantalla de detalle de una opción: ingredientes, macros y cómo pedirla.

import {
  getPlan, comida, opcionesPara, slotDe, elegir, diaSemana, SLOTS, MACROS, NOMBRE_SLOT, NOMBRE_DIA, NOMBRE_TIPO
} from '../plan.js';
import { fechaHoy, esFecha, diaMes } from '../fechas.js';
import { esc, num, cantidad, aviso } from '../ui.js';

function render(params, q) {
  const c = comida(params[0]);
  if (!c) {
    return `<h1>No encontrada</h1><p>Esa opción no existe en el plan.</p>
      <a class="btn" href="#/opciones">Ver todas las opciones</a>`;
  }
  const plan = getPlan();
  const hoy = fechaHoy();
  const f = esFecha(q.get('f')) ? q.get('f') : hoy;
  const soloSlot = SLOTS.includes(q.get('s')) ? q.get('s') : null;

  const huecos = (soloSlot ? [soloSlot] : SLOTS).filter((s) => opcionesPara(f, s).includes(c));
  const cuando = (s) => `${NOMBRE_SLOT[s].toLowerCase()} ${f === hoy ? 'de hoy' : `del ${NOMBRE_DIA[diaSemana(f)].toLowerCase()} ${diaMes(f)}`}`;
  const usar = huecos.map((s) => (slotDe(f, s).id === c.id
    ? `<p class="aviso-banda" style="border-color:var(--primario)">✓ Es tu ${cuando(s)}.</p>`
    : `<button type="button" class="btn btn-bloque" data-acc="usar" data-f="${f}" data-slot="${s}" data-id="${esc(c.id)}">Usar como ${cuando(s)}</button>`
  )).join('');

  const macros = MACROS.map(([k, nombre, u]) => {
    const pct = plan.objetivos[k] ? Math.round((c[k] / plan.objetivos[k]) * 100) : null;
    return `<div class="dato">
      <div class="dato-valor">${num(c[k])}<span class="pequeno"> ${u}</span></div>
      <div class="dato-nombre">${nombre}${pct !== null ? ` · ${pct} % del día` : ''}</div>
    </div>`;
  }).join('');

  return `
    <header class="cab">
      <button type="button" class="btn-icono" data-acc="volver" aria-label="Volver">‹</button>
      <div class="cab-texto cab-izq"><p style="margin:0">${esc(NOMBRE_TIPO[c.tipo] || c.tipo)} · ${esc(c.id)}</p></div>
    </header>

    <h1>${esc(c.nombre)}</h1>

    <div class="rejilla-macros">${macros}</div>
    ${c.estimado ? '<p class="suave">Valores estimados: dependen del restaurante o de lo que elijas.</p>' : ''}

    ${usar}

    ${c.como_pedir ? `<h2 style="margin-top:1.25rem">Cómo pedir</h2><p>${esc(c.como_pedir)}</p>` : ''}

    ${Array.isArray(c.ingredientes) ? `<h2 style="margin-top:1.25rem">Ingredientes</h2>
      <section class="card"><ul class="ingredientes">
        ${c.ingredientes.map((i) => `<li><span>${esc(i.nombre)}</span><b>${cantidad(i.cantidad, i.unidad)}</b></li>`).join('')}
      </ul></section>
      <p class="suave">Cantidades en crudo.</p>` : ''}

    ${Array.isArray(c.reglas) ? `<h2 style="margin-top:1.25rem">Recuerda</h2>
      <ul>${c.reglas.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}

    ${c.tipo === 'comida_fuera' && Array.isArray(plan.reglas?.comer_fuera) ? `<h2 style="margin-top:1.25rem">Al comer fuera</h2>
      <ul>${plan.reglas.comer_fuera.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
  `;
}

const acciones = {
  usar(el) {
    const { f, slot, id } = el.dataset;
    const r = elegir(f, slot, id);
    if (r !== true) { aviso(r); return false; }
    aviso('Cambiado');
    return true;
  }
};

export default { render, acciones };
