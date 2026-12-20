// Pantalla «Semana»: los 7 días de una semana del plan, con cambios rápidos.

import {
  getPlan, comida, slotsDia, fechasSemana, semanaActual, diaSemana, totales, maxLibres, libresDe,
  NOMBRE_DIA, NOMBRE_SLOT
} from '../plan.js';
import { fechaHoy, corta } from '../fechas.js';
import { esc, num } from '../ui.js';

function fila(s) {
  const c = comida(s.id);
  let texto;
  if (c) texto = `<b>${esc(c.id)}</b> · ${esc(c.nombre)}`;
  else if (s.fuera) texto = '<span class="pendiente">Comer fuera · sin elegir</span>';
  else texto = '<span class="suave">Nada</span>';
  return `<button type="button" class="fila" data-acc="cambiar" data-f="${s.fecha}" data-slot="${s.slot}"
      aria-label="${NOMBRE_SLOT[s.slot]}: ${esc(c ? c.nombre : 'sin elegir')}${s.hecho ? ', hecho' : ''}. Cambiar">
    <span class="fila-slot">${NOMBRE_SLOT[s.slot]}</span>
    <span class="fila-plato">${texto}</span>
    <span class="fila-estado" aria-hidden="true">${s.hecho ? '✓' : ''}</span>
  </button>`;
}

function render(params) {
  const plan = getPlan();
  let n = parseInt(params[0], 10);
  if (!(n >= 1 && n <= plan.semanas)) n = semanaActual();
  const fechas = fechasSemana(n);
  const hoy = fechaHoy();

  const dias = fechas.map((f) => ({ f, slots: slotsDia(f) }));
  const t = dias.map((d) => totales(d.slots));
  const media = (k) => t.reduce((a, x) => a + x[k], 0) / t.length;

  return `
    <header class="cab">
      <a class="btn-icono${n > 1 ? '' : ' oculto'}" href="#/semana/${n - 1}" aria-label="Semana anterior">‹</a>
      <div class="cab-texto">
        <h1>Semana ${n}</h1>
        <p>de ${plan.semanas} · ${corta(fechas[0])} – ${corta(fechas[6])}</p>
      </div>
      <a class="btn-icono${n < plan.semanas ? '' : ' oculto'}" href="#/semana/${n + 1}" aria-label="Semana siguiente">›</a>
    </header>

    <section class="card">
      <p style="margin-top:0">Media diaria prevista: <b>≈ ${num(media('kcal'))} kcal</b> (objetivo ${num(plan.objetivos.kcal)})
        y <b>${num(media('proteina'))} g</b> de proteína (objetivo ${num(plan.objetivos.proteina)}).</p>
      <p class="suave" style="margin-bottom:0">Libres: ${libresDe(n).length} de ${maxLibres()}. Toca cualquier comida para cambiarla.</p>
    </section>

    ${dias.map(({ f, slots }) => `
      <article class="card">
        <a class="dia-cab" href="#/hoy/${f}">
          <h2>${NOMBRE_DIA[diaSemana(f)]} <span class="suave" style="font-weight:400">${corta(f)}</span></h2>
          ${f === hoy ? '<span class="etq etq-hoy">Hoy</span>' : ''}
          <span class="flecha" aria-hidden="true">›</span>
        </a>
        ${slots.map(fila).join('')}
      </article>`).join('')}
  `;
}

export default { render };
