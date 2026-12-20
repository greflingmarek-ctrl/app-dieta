// Pantalla «Opciones»: catálogo de todas las comidas del plan por tipo.

import { getPlan } from '../plan.js';
import { esc, num } from '../ui.js';

const GRUPOS = [
  ['fuera', 'Comer fuera', 'comida_fuera'],
  ['meriendas', 'Meriendas', 'merienda'],
  ['cenas', 'Cenas', 'cena'],
  ['libre', 'Libre', 'libre']
];

function render(params) {
  const grupo = GRUPOS.find((g) => g[0] === params[0]) || GRUPOS[0];
  const lista = getPlan().comidas.filter((c) => c.tipo === grupo[2]);

  return `
    <header class="cab">
      <a class="btn-icono" href="#/mas" aria-label="Volver a Más">‹</a>
      <div class="cab-texto cab-izq"><h1>Opciones</h1></div>
    </header>

    <nav class="segmentos" aria-label="Tipo de comida">
      ${GRUPOS.map((g) => `<a href="#/opciones/${g[0]}"${g === grupo ? ' aria-current="page"' : ''}>${g[1]}</a>`).join('')}
    </nav>

    ${grupo[2] === 'cena' ? '<p class="suave">Todas las cenas valen también como comida del fin de semana.</p>' : ''}
    ${grupo[2] === 'comida_fuera' ? '<p class="suave">De lunes a viernes eliges una en el restaurante.</p>' : ''}

    ${lista.map((c) => `<a class="opcion" href="#/detalle/${encodeURIComponent(c.id)}">
        <span class="op-id">${esc(c.id)}</span>
        <span class="op-nombre">${esc(c.nombre)}</span>
        <span class="op-macros">${c.estimado ? '≈ ' : ''}${num(c.kcal)} kcal · ${num(c.proteina)} g prot. · ${num(c.hidratos)} g hid. · ${num(c.grasa)} g grasa</span>
      </a>`).join('')}
  `;
}

export default { render };
