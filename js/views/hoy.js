// Pantalla «Hoy»: lo que toca en un día, marcar lo hecho y elegir la comida de fuera.

import {
  getPlan, comida, slotsDia, semanaDe, finPlan, diaSemana, esFinde, opcionesPara, totales, libresDe,
  esLibre, NOMBRE_DIA, NOMBRE_SLOT
} from '../plan.js';
import { fechaHoy, esFecha, sumarDias, diffDias, diaMes, corta, completa } from '../fechas.js';
import { db, hayDatos } from '../storage.js';
import { esc, num, chips, barras, botonOpcion, cantidad } from '../ui.js';

function tarjeta(s) {
  const c = comida(s.id);
  const datos = `data-f="${s.fecha}" data-slot="${s.slot}"`;
  let etiqueta = '';
  if (s.fuera) etiqueta = '<span class="etq">Fuera</span>';
  else if (esLibre(s.id)) etiqueta = '<span class="etq etq-libre">Libre</span>';

  let cuerpo;
  if (s.fuera && !c) {
    cuerpo = `<p><b>¿Qué has pedido?</b></p>`
      + opcionesPara(s.fecha, s.slot).map((o) => botonOpcion(o, `data-acc="elegir" ${datos} data-id="${esc(o.id)}"`)).join('');
  } else if (c) {
    const href = `#/detalle/${encodeURIComponent(c.id)}?f=${s.fecha}&s=${s.slot}`;
    cuerpo = `<div class="plato">
        <span class="op-id">${esc(c.id)}</span>
        <span class="plato-nombre">${esc(c.nombre)}</span>
        ${chips(c)}
      </div>
      ${Array.isArray(c.ingredientes) ? `<ul class="ingredientes ingredientes-hoy">
        ${c.ingredientes.map((i) => `<li><span>${esc(i.nombre)}</span><b>${cantidad(i.cantidad, i.unidad)}</b></li>`).join('')}
      </ul>` : ''}
      ${c.como_pedir ? `<p class="como-pedir"><b>Cómo pedir:</b> ${esc(c.como_pedir)}</p>` : ''}
      ${Array.isArray(c.reglas) ? `<ul>${c.reglas.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      <a class="ver-mas" href="${href}">Ver detalle ›</a>`;
  } else {
    cuerpo = '<p class="suave">Nada planificado.</p>';
  }

  const casilla = c ? `<label class="casilla">
      <input type="checkbox" data-cambio="hecho" ${datos} ${s.hecho ? 'checked' : ''}>
      <span>Hecha</span>
    </label>` : '';

  const botones = c ? `<div class="acciones">
      <button type="button" class="btn btn-sec" data-acc="cambiar" ${datos}>Cambiar por otra</button>
      ${esLibre(s.id) && esFinde(s.fecha) ? `<button type="button" class="btn btn-sec" data-acc="moverLibre" ${datos}>Mover libre</button>` : ''}
    </div>` : '';

  return `<article class="card${s.hecho ? ' hecho' : ''}">
    <div class="card-cab"><h2>${NOMBRE_SLOT[s.slot]}</h2>${etiqueta}${casilla}</div>
    ${cuerpo}
    ${botones}
  </article>`;
}

function render(params) {
  const plan = getPlan();
  const hoy = fechaHoy();
  let f = esFecha(params[0]) ? params[0] : hoy;
  const bandas = [];

  // Antes de empezar, la pantalla de inicio enseña el primer día del plan.
  if (!params[0] && hoy < plan.inicio) {
    f = plan.inicio;
    const faltan = diffDias(hoy, plan.inicio);
    bandas.push(`<div class="aviso-banda">Tu plan empieza el <b>${completa(plan.inicio)}</b>
      (${faltan === 1 ? 'mañana' : `dentro de ${faltan} días`}). Esto es lo que comerás ese día.</div>`);
  } else if (f < plan.inicio || f > finPlan()) {
    bandas.push(`<div class="aviso-banda">Este día está fuera del plan (${corta(plan.inicio)} – ${corta(finPlan())}).
      Se muestra la semana tipo.</div>`);
  }

  if (f !== hoy && params[0]) {
    bandas.push(`<a class="btn btn-sec btn-bloque" href="#/hoy" style="margin:0 0 1rem">Volver a hoy</a>`);
  }

  const ultima = db().ultimaCopia;
  if (!params[0] && hayDatos() && (!ultima || diffDias(ultima, hoy) > 14)) {
    bandas.push(`<div class="aviso-banda">${ultima ? `Tu última copia de seguridad es del ${diaMes(ultima)}.` : 'Aún no has hecho ninguna copia de seguridad.'}
      Guárdala por si cambias de móvil.<br><a class="btn btn-sec" href="#/datos">Hacer copia</a></div>`);
  }

  const n = semanaDe(f);
  const slots = slotsDia(f);
  const comido = totales(slots, true);
  const previsto = totales(slots, false);

  let libres = '';
  if (n) {
    const ls = libresDe(n);
    libres = `<p class="suave">Libres de la semana: ${ls.length
      ? ls.map((s) => `${NOMBRE_DIA[diaSemana(s.fecha)].toLowerCase()} (${NOMBRE_SLOT[s.slot].toLowerCase()})`).join(' y ')
      : 'ninguna'}.</p>`;
  }

  return `
    <header class="cab">
      <a class="btn-icono" href="#/hoy/${sumarDias(f, -1)}" aria-label="Día anterior">‹</a>
      <div class="cab-texto">
        <h1>${f === hoy ? 'Hoy' : NOMBRE_DIA[diaSemana(f)]}</h1>
        <p>${f === hoy ? `${NOMBRE_DIA[diaSemana(f)]}, ` : ''}${diaMes(f)}${n ? ` · Semana ${n} de ${plan.semanas}` : ''}</p>
      </div>
      <a class="btn-icono" href="#/hoy/${sumarDias(f, 1)}" aria-label="Día siguiente">›</a>
    </header>

    ${bandas.join('')}

    <section class="card" aria-label="Resumen del día">
      <div class="card-cab"><h2>Llevas hoy</h2></div>
      ${barras(comido, plan.objetivos, ['kcal', 'proteina'])}
      <p class="suave">Hidratos <b>${num(comido.hidratos)}</b> / ${num(plan.objetivos.hidratos)} g ·
        Grasa <b>${num(comido.grasa)}</b> / ${num(plan.objetivos.grasa)} g</p>
      <p class="suave">Previsto para el día: <b>${previsto.aprox ? '≈ ' : ''}${num(previsto.kcal)} kcal</b>
        y <b>${num(previsto.proteina)} g</b> de proteína.</p>
      ${libres}
    </section>

    ${slots.map(tarjeta).join('')}
  `;
}

export default { render };
