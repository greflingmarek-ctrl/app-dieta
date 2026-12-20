// Pantallas «Más», «Reglas» y «Datos» (copia de seguridad, cambiar de plan, borrar).

import { getPlan, getOriginal, activarPlan, validarPlan, finPlan, maxLibres } from '../plan.js';
import { fechaHoy, corta, diaMes } from '../fechas.js';
import { db, guardar, textoCopia, marcarCopiaHecha, restaurar, borrarTodo } from '../storage.js';
import { esc, num, aviso, estado } from '../ui.js';

const flecha = '<span class="flecha" aria-hidden="true">›</span>';
const volver = '<a class="btn-icono" href="#/mas" aria-label="Volver a Más">‹</a>';

const instalada = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function instalar() {
  if (instalada()) return '<p>✓ La app está instalada en este móvil.</p>';
  if (estado.instalar) {
    return `<p>Instálala para abrirla desde la pantalla de inicio y usarla sin conexión.</p>
      <button type="button" class="btn btn-bloque" data-acc="instalar">Instalar la app</button>`;
  }
  if (esIOS()) {
    return `<ol>
      <li>Abre esta página en <b>Safari</b>.</li>
      <li>Pulsa el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li>
      <li>Elige <b>Añadir a pantalla de inicio</b> y pulsa <b>Añadir</b>.</li>
    </ol>`;
  }
  return '<p>En Chrome, abre el menú <b>⋮</b> y elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.</p>';
}

export const mas = {
  render() {
    const plan = getPlan();
    return `
      <header class="cab"><div class="cab-texto cab-izq"><h1>Más</h1></div></header>
      <ul class="menu">
        <li><a href="#/opciones"><span class="menu-texto"><b>Opciones del plan</b><small>Todas las comidas, meriendas y cenas</small></span>${flecha}</a></li>
        <li><a href="#/reglas"><span class="menu-texto"><b>Reglas</b><small>Comer fuera, libres e intercambios</small></span>${flecha}</a></li>
        <li><a href="#/datos"><span class="menu-texto"><b>Copia de seguridad y datos</b><small>Guardar, recuperar o cambiar de plan</small></span>${flecha}</a></li>
      </ul>

      <section class="card">
        <div class="card-cab"><h2>Instalar en el móvil</h2></div>
        ${instalar()}
      </section>

      <p class="suave">${esc(plan.nombre || 'Plan')} · del ${diaMes(plan.inicio)} al ${diaMes(finPlan())}.</p>
    `;
  },
  acciones: {
    async instalar() {
      const ev = estado.instalar;
      if (!ev) return;
      ev.prompt();
      await ev.userChoice.catch(() => null);
      estado.instalar = null;
      return true;
    }
  }
};

export const reglas = {
  render() {
    const plan = getPlan();
    const r = plan.reglas || {};
    const o = plan.objetivos;
    const libre = plan.comidas.find((c) => c.tipo === 'libre');
    return `
      <header class="cab">${volver}<div class="cab-texto cab-izq"><h1>Reglas</h1></div></header>

      <section class="card">
        <div class="card-cab"><h2>Objetivos diarios</h2></div>
        <p>${num(o.kcal)} kcal · ${num(o.proteina)} g de proteína · ${num(o.hidratos)} g de hidratos · ${num(o.grasa)} g de grasa</p>
      </section>

      ${r.comida_fuera ? `<section class="card"><div class="card-cab"><h2>Comida fuera</h2></div><p>${esc(r.comida_fuera)}</p></section>` : ''}

      ${Array.isArray(r.comer_fuera) ? `<section class="card"><div class="card-cab"><h2>En el restaurante</h2></div>
        <ul>${r.comer_fuera.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}

      ${r.libres ? `<section class="card"><div class="card-cab"><h2>Libres (${maxLibres()} por semana)</h2></div>
        <p>${esc(r.libres)}</p>
        ${Array.isArray(libre?.reglas) ? `<ul>${libre.reglas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <p class="suave">Para mover la libre del fin de semana, tócala en Hoy o en Semana y elige «Mover libre».</p></section>` : ''}

      ${r.intercambios ? `<section class="card"><div class="card-cab"><h2>Intercambios</h2></div><p>${esc(r.intercambios)}</p>
        <p class="suave">Toca «Cambiar» en cualquier comida.</p></section>` : ''}

      ${plan.nota ? `<p class="suave">${esc(plan.nota)}</p>` : ''}
    `;
  }
};

export const datos = {
  render() {
    const d = db();
    const plan = getPlan();
    return `
      <header class="cab">${volver}<div class="cab-texto cab-izq"><h1>Datos</h1></div></header>

      <p>Tus datos se guardan solo en este móvil. Haz una copia de vez en cuando y guárdala en Archivos,
        en tu nube o mándatela por correo.</p>

      <section class="card">
        <div class="card-cab"><h2>Copia de seguridad</h2></div>
        <p class="suave">${d.ultimaCopia ? `Última copia: ${diaMes(d.ultimaCopia)}.` : 'Aún no has hecho ninguna copia.'}</p>
        <button type="button" class="btn btn-bloque" data-acc="exportar">Guardar copia</button>
        <label class="btn btn-sec btn-bloque archivo">Recuperar una copia
          <input type="file" accept=".json,application/json" data-cambio="importar"></label>
      </section>

      <section class="card">
        <div class="card-cab"><h2>Plan</h2></div>
        <p>Usando: <b>${esc(plan.nombre || 'Plan')}</b>${d.plan ? ' (cargado por ti)' : ''}, del ${corta(plan.inicio)} al ${corta(finPlan())}.</p>
        <label class="btn btn-sec btn-bloque archivo">Cargar otro plan.json
          <input type="file" accept=".json,application/json" data-cambio="cargarPlan"></label>
        ${d.plan && getOriginal() ? '<button type="button" class="btn btn-sec btn-bloque" data-acc="planOriginal">Volver al plan original</button>' : ''}
      </section>

      <section class="card">
        <div class="card-cab"><h2>Borrar</h2></div>
        <p class="suave">Borra lo que has marcado, los cambios, los pesos y el plan cargado. No se puede deshacer.</p>
        <button type="button" class="btn btn-peligro btn-bloque" data-acc="borrar">Borrar todos mis datos</button>
      </section>
    `;
  },

  acciones: {
    async exportar() {
      const nombre = `copia-dieta-${fechaHoy()}.json`;
      const archivo = new File([textoCopia()], nombre, { type: 'application/json' });
      try {
        if (navigator.canShare?.({ files: [archivo] })) {
          await navigator.share({ files: [archivo], title: 'Copia de Mi dieta' });
        } else {
          const url = URL.createObjectURL(archivo);
          const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
          document.body.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
        marcarCopiaHecha();
        aviso('Copia guardada');
        return true;
      } catch (e) {
        if (e.name !== 'AbortError') aviso('No se ha podido guardar la copia.');
        return false;
      }
    },

    async importar(el) {
      const archivo = el.files?.[0];
      el.value = '';
      if (!archivo) return false;
      if (!confirm('Se sustituirán los datos de este móvil por los de la copia. ¿Seguir?')) return false;
      const r = restaurar(await archivo.text());
      if (r !== true) { aviso(r); return false; }
      if (db().plan && validarPlan(db().plan)) db().plan = null;
      activarPlan();
      aviso('Copia recuperada');
      return true;
    },

    async cargarPlan(el) {
      const archivo = el.files?.[0];
      el.value = '';
      if (!archivo) return false;
      let p;
      try { p = JSON.parse(await archivo.text()); } catch (e) { aviso('El archivo no es un JSON válido.'); return false; }
      const error = validarPlan(p);
      if (error) { aviso(error); return false; }
      if (!confirm(`¿Usar el plan «${p.nombre || 'sin nombre'}»? Lo que has marcado se mantiene.`)) return false;
      db().plan = p;
      guardar();
      activarPlan();
      aviso('Plan cargado');
      return true;
    },

    planOriginal() {
      if (!confirm('¿Volver al plan original?')) return false;
      db().plan = null;
      guardar();
      activarPlan();
      return true;
    },

    borrar() {
      if (!confirm('¿Borrar todos tus datos de este móvil? No se puede deshacer.')) return false;
      borrarTodo();
      activarPlan();
      aviso('Datos borrados');
      return true;
    }
  }
};
