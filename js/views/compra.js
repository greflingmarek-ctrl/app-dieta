// Pantalla «Compra»: suma los ingredientes de lo que tienes planificado en la semana.

import { getPlan, fechasSemana, semanaActual, listaCompra, porSeccion } from '../plan.js';
import { corta } from '../fechas.js';
import { db, guardar } from '../storage.js';
import { esc, cantidad, aviso } from '../ui.js';

function semanaDeRuta(params) {
  const plan = getPlan();
  const n = parseInt(params[0], 10);
  return n >= 1 && n <= plan.semanas ? n : semanaActual();
}

function render(params) {
  const plan = getPlan();
  const n = semanaDeRuta(params);
  const fechas = fechasSemana(n);
  const { lista, platos, fuera, libres } = listaCompra(n);
  const marcas = db().compra[n] || {};
  const pendientes = lista.filter((i) => !marcas[i.clave]).length;

  const excluidas = [];
  if (fuera) excluidas.push(`${fuera} ${fuera === 1 ? 'comida' : 'comidas'} fuera`);
  if (libres) excluidas.push(`${libres} ${libres === 1 ? 'libre' : 'libres'}`);

  return `
    <header class="cab">
      <a class="btn-icono${n > 1 ? '' : ' oculto'}" href="#/compra/${n - 1}" aria-label="Semana anterior">‹</a>
      <div class="cab-texto">
        <h1>Compra</h1>
        <p>Semana ${n} · ${corta(fechas[0])} – ${corta(fechas[6])}</p>
      </div>
      <a class="btn-icono${n < plan.semanas ? '' : ' oculto'}" href="#/compra/${n + 1}" aria-label="Semana siguiente">›</a>
    </header>

    <p class="suave">Para ${platos} platos de esta semana${excluidas.length ? ` (no cuenta ${excluidas.join(' ni ')})` : ''}.
      Cantidades en crudo. Si cambias una comida, la lista se actualiza.</p>

    ${lista.length ? porSeccion(lista).map(([seccion, items]) => {
      const hechos = items.filter((i) => marcas[i.clave]).length;
      return `<section class="card">
        <div class="card-cab"><h2>${esc(seccion)}</h2><span class="etq">${hechos} / ${items.length}</span></div>
        <ul class="compra">
          ${items.map((i) => {
            const m = !!marcas[i.clave];
            return `<li class="${m ? 'marcado' : ''}"><label>
              <input type="checkbox" data-cambio="marcar" data-n="${n}" data-clave="${esc(i.clave)}" ${m ? 'checked' : ''}>
              <span class="nombre">${esc(i.nombre)}</span>
              <span class="cant">${cantidad(i.cantidad, i.unidad)}</span>
            </label></li>`;
          }).join('')}
        </ul>
      </section>`;
    }).join('') : '<section class="card"><p class="suave">No hay nada que comprar esta semana.</p></section>'}

    ${lista.length ? `<p class="suave">Te faltan ${pendientes} de ${lista.length}.</p>
    <div class="acciones">
      <button type="button" class="btn" data-acc="compartir" data-n="${n}">Compartir lo que falta</button>
      <button type="button" class="btn btn-sec" data-acc="desmarcar" data-n="${n}">Desmarcar todo</button>
    </div>` : ''}
  `;
}

const acciones = {
  marcar(el) {
    const { n, clave } = el.dataset;
    const marcas = (db().compra[n] ??= {});
    if (el.checked) marcas[clave] = true;
    else delete marcas[clave];
    if (!Object.keys(marcas).length) delete db().compra[n];
    guardar();
    return true;
  },

  desmarcar(el) {
    delete db().compra[el.dataset.n];
    guardar();
    return true;
  },

  async compartir(el) {
    const n = el.dataset.n;
    const fechas = fechasSemana(n);
    const marcas = db().compra[n] || {};
    const faltan = listaCompra(n).lista.filter((i) => !marcas[i.clave]);
    if (!faltan.length) { aviso('Ya lo tienes todo.'); return; }
    const texto = `Lista de la compra · semana ${n} (${corta(fechas[0])} – ${corta(fechas[6])})\n`
      + porSeccion(faltan).map(([seccion, items]) => `\n${seccion.toUpperCase()}\n`
        + items.map((i) => `• ${i.nombre}: ${cantidad(i.cantidad, i.unidad)}`).join('\n')).join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Lista de la compra', text: texto });
      } else {
        await navigator.clipboard.writeText(texto);
        aviso('Lista copiada. Pégala donde quieras.');
      }
    } catch (e) {
      if (e.name !== 'AbortError') aviso('No se ha podido compartir la lista.');
    }
  }
};

export default { render, acciones };
