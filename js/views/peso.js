// Pantalla «Peso»: apuntar el peso y ver cómo evoluciona.

import { fechaHoy, esFecha, corta, diaMes, diffDias } from '../fechas.js';
import { db, guardar } from '../storage.js';
import { num, aviso } from '../ui.js';

const kg = (n) => `${num(n, 1)} kg`;
const dif = (n) => (Math.abs(n) < 0.05 ? '0 kg' : `${n > 0 ? '+' : '−'}${num(Math.abs(n), 1)} kg`);

/** Media móvil de 7 días: para cada registro, la media de los pesos de ese día y los 6 anteriores. */
function conMedia(pesos) {
  return pesos.map((p, i) => {
    const ventana = [];
    for (let j = i; j >= 0 && diffDias(pesos[j].fecha, p.fecha) <= 6; j--) ventana.push(pesos[j].kg);
    return { ...p, media: ventana.reduce((a, v) => a + v, 0) / ventana.length };
  });
}

function grafico(serie) {
  if (serie.length < 2) {
    return '<p class="suave">Cuando tengas dos registros verás aquí la gráfica.</p>';
  }
  const ps = serie.slice(-90);
  const W = 320, H = 190, izq = 52, der = 12, arr = 14, abj = 30;
  const valores = ps.flatMap((p) => [p.kg, p.media]);
  let min = Math.min(...valores), max = Math.max(...valores);
  if (max - min < 1) { const c = (max + min) / 2; min = c - 0.5; max = c + 0.5; }
  const dias = Math.max(1, diffDias(ps[0].fecha, ps[ps.length - 1].fecha));
  const x = (p) => izq + (diffDias(ps[0].fecha, p.fecha) / dias) * (W - izq - der);
  const y = (v) => arr + (1 - (v - min) / (max - min)) * (H - arr - abj);
  const linea = ps.map((p) => `${x(p).toFixed(1)},${y(p.media).toFixed(1)}`).join(' ');
  const ult = ps[ps.length - 1];

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica de peso. Media de 7 días: de ${kg(ps[0].media)} el ${diaMes(ps[0].fecha)} a ${kg(ult.media)} el ${diaMes(ult.fecha)}">
    <line class="guia" x1="${izq}" x2="${W - der}" y1="${y(max)}" y2="${y(max)}"/>
    <line class="guia" x1="${izq}" x2="${W - der}" y1="${y(min)}" y2="${y(min)}"/>
    <text x="${izq - 6}" y="${y(max) + 5}" text-anchor="end">${num(max, 1)}</text>
    <text x="${izq - 6}" y="${y(min) + 5}" text-anchor="end">${num(min, 1)}</text>
    ${ps.map((p) => `<circle class="dia" cx="${x(p).toFixed(1)}" cy="${y(p.kg).toFixed(1)}" r="3.5"/>`).join('')}
    <polyline class="linea" points="${linea}"/>
    <circle class="punto" cx="${x(ult).toFixed(1)}" cy="${y(ult.media).toFixed(1)}" r="5.5"/>
    <text x="${izq}" y="${H - 6}">${corta(ps[0].fecha)}</text>
    <text x="${W - der}" y="${H - 6}" text-anchor="end">${corta(ult.fecha)}</text>
  </svg>
  <p class="leyenda">
    <span class="ley-item"><span class="ley-linea"></span> Media de 7 días</span>
    <span class="ley-item"><span class="ley-punto"></span> Peso de cada mañana</span>
  </p>`;
}

function render() {
  const pesos = db().pesos;
  const hoy = fechaHoy();
  const ult = pesos[pesos.length - 1];
  const yaHoy = ult && ult.fecha === hoy;

  const serie = conMedia(pesos);
  const ultM = serie[serie.length - 1];
  const stats = ult ? `<div class="stats">
      <div class="dato"><div class="dato-valor">${kg(ult.kg)}</div><div class="dato-nombre">${yaHoy ? 'Hoy' : `Último · ${corta(ult.fecha)}`}</div></div>
      <div class="dato"><div class="dato-valor">${kg(ultM.media)}</div><div class="dato-nombre">Media de 7 días</div></div>
    </div>
    ${serie.length > 1 ? `<p>Tu media ha cambiado <b>${dif(ultM.media - serie[0].media)}</b> desde el ${diaMes(serie[0].fecha)}.
      Fíjate en la media: el peso de un día sube y baja por el agua y la sal.</p>` : ''}` : '';

  const historial = [...pesos].reverse().map((p, i, arr) => {
    const ant = arr[i + 1];
    return `<li>
      <span class="fecha">${diaMes(p.fecha)}</span>
      <span class="kg">${kg(p.kg)}</span>
      <span class="dif">${ant ? dif(p.kg - ant.kg) : ''}</span>
      <button type="button" class="btn-icono" data-acc="borrarPeso" data-fecha="${p.fecha}" aria-label="Borrar el peso del ${diaMes(p.fecha)}">✕</button>
    </li>`;
  }).join('');

  return `
    <header class="cab"><div class="cab-texto cab-izq"><h1>Progreso</h1>
      <p>${yaHoy ? '✓ Ya has apuntado el peso de hoy.' : 'Apunta tu peso de esta mañana.'}</p></div></header>

    <form class="card" data-enviar="guardarPeso" novalidate>
      <div class="fila-campos">
        <label class="campo"><span>Peso (kg)</span>
          <input name="kg" type="text" inputmode="decimal" autocomplete="off" placeholder="${ult ? num(ult.kg, 1) : '80,0'}"
            value="${yaHoy ? num(ult.kg, 1) : ''}" required></label>
        <label class="campo"><span>Fecha</span>
          <input name="fecha" type="date" value="${hoy}" max="${hoy}" required></label>
      </div>
      <button class="btn btn-bloque" type="submit">${yaHoy ? 'Actualizar el de hoy' : 'Guardar'}</button>
    </form>

    ${stats}
    ${pesos.length ? `<section class="card grafico">${grafico(serie)}</section>` : ''}

    ${pesos.length ? `<h2>Historial</h2><section class="card"><ul class="historial">${historial}</ul></section>`
      : '<p class="suave">Apúntalo cada mañana, en ayunas y después de ir al baño, para que los datos sean comparables.</p>'}
  `;
}

const acciones = {
  guardarPeso(form) {
    const valor = parseFloat(String(form.kg.value).replace(',', '.'));
    const fecha = form.fecha.value;
    if (!Number.isFinite(valor) || valor < 20 || valor > 400) {
      aviso('Escribe un peso válido, por ejemplo 82,5.');
      form.kg.focus();
      return false;
    }
    if (!esFecha(fecha) || fecha > fechaHoy()) {
      aviso('Elige una fecha válida, hoy o anterior.');
      return false;
    }
    const pesos = db().pesos.filter((p) => p.fecha !== fecha);
    pesos.push({ fecha, kg: Math.round(valor * 10) / 10 });
    pesos.sort((a, b) => a.fecha.localeCompare(b.fecha));
    db().pesos = pesos;
    guardar();
    aviso(`Guardado: ${kg(valor)}`);
    return true;
  },

  borrarPeso(el) {
    const { fecha } = el.dataset;
    if (!confirm(`¿Borrar el peso del ${diaMes(fecha)}?`)) return false;
    db().pesos = db().pesos.filter((p) => p.fecha !== fecha);
    guardar();
    return true;
  }
};

export default { render, acciones };
