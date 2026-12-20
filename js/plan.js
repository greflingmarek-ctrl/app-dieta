// Todo lo que se calcula a partir del plan: qué toca cada día, intercambios, libres, totales y compra.

import { parse, sumarDias, diffDias, fechaHoy } from './fechas.js';
import { db, guardar, reg, limpiar } from './storage.js';

export const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
export const NOMBRE_DIA = {
  domingo: 'Domingo', lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles',
  jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado'
};
export const SLOTS = ['comida', 'merienda', 'cena'];
export const NOMBRE_SLOT = { comida: 'Comida', merienda: 'Merienda', cena: 'Cena' };
export const NOMBRE_TIPO = { comida_fuera: 'Comer fuera', merienda: 'Merienda', cena: 'Cena', libre: 'Libre' };
export const MACROS = [
  ['kcal', 'Energía', 'kcal'],
  ['proteina', 'Proteína', 'g'],
  ['hidratos', 'Hidratos', 'g'],
  ['grasa', 'Grasa', 'g']
];

let original = null;
let plan = null;
let porId = new Map();

export function setOriginal(p) { original = p; }
export const getOriginal = () => original;

/** Activa el plan cargado por el usuario o, si no hay, el original. */
export function activarPlan() {
  const p = db().plan || original || plan;
  if (p) setPlan(p);
}

export function setPlan(p) {
  plan = p;
  porId = new Map(p.comidas.map((c) => [c.id, c]));
}

export const getPlan = () => plan;
export const comida = (id) => (id ? porId.get(id) : undefined);
export const esLibre = (id) => comida(id)?.tipo === 'libre';

// ---------- Calendario ----------

export const diaSemana = (f) => DIAS[parse(f).getDay()];
export const esFinde = (f) => ['sabado', 'domingo'].includes(diaSemana(f));
export const finPlan = () => sumarDias(plan.inicio, plan.semanas * 7 - 1);

/** Semana del plan (1…n) o null si la fecha está fuera. */
export function semanaDe(f) {
  const d = diffDias(plan.inicio, f);
  if (d < 0) return null;
  const n = Math.floor(d / 7) + 1;
  return n <= plan.semanas ? n : null;
}

export function semanaActual() {
  const h = fechaHoy();
  return semanaDe(h) ?? (h < plan.inicio ? 1 : plan.semanas);
}

export function fechasSemana(n) {
  const ini = sumarDias(plan.inicio, (n - 1) * 7);
  return Array.from({ length: 7 }, (_, i) => sumarDias(ini, i));
}

// ---------- Qué toca cada día ----------

export function slotsDia(f) {
  const tipo = plan.semana_tipo[diaSemana(f)] || {};
  const r = db().dias[f] || {};
  return SLOTS.map((slot) => {
    const orig = tipo[slot] ?? null;
    const fuera = orig === 'FUERA';
    const id = r[slot] && porId.has(r[slot]) ? r[slot] : (fuera ? null : orig);
    return { fecha: f, slot, original: orig, fuera, id, hecho: !!r.hecho?.[slot] };
  });
}

export const slotDe = (f, slot) => slotsDia(f).find((s) => s.slot === slot);

// Según las reglas del plan, las libres van en la cena del miércoles
// y en una comida o cena del fin de semana.
function admiteLibre(f, slot) {
  if (esFinde(f)) return slot !== 'merienda';
  return diaSemana(f) === 'miercoles' && slot === 'cena';
}

/** Opciones por las que se puede cambiar un hueco (siempre del mismo tipo). */
export function opcionesPara(f, slot) {
  const s = slotDe(f, slot);
  const cs = plan.comidas;
  let ops;
  if (s.fuera) ops = cs.filter((c) => c.tipo === 'comida_fuera');
  else if (slot === 'merienda') ops = cs.filter((c) => c.tipo === 'merienda');
  else if (slot === 'cena') ops = cs.filter((c) => c.tipo === 'cena');
  else ops = cs.filter((c) => c.tipo === 'cena' && c.tambien_como_comida_finde);

  if (!s.fuera && admiteLibre(f, slot)) ops = ops.concat(cs.filter((c) => c.tipo === 'libre'));

  const orig = comida(s.original);
  if (orig && !ops.includes(orig)) ops.unshift(orig);
  return ops;
}

/** Cuántas libres trae el plan por semana. */
export function maxLibres() {
  let n = 0;
  for (const dia of Object.values(plan.semana_tipo)) {
    for (const id of Object.values(dia)) if (esLibre(id)) n++;
  }
  return n;
}

export const libresDe = (n) => fechasSemana(n).flatMap(slotsDia).filter((s) => esLibre(s.id));

function fijar(f, slot, id) {
  const s = slotDe(f, slot);
  const r = reg(f);
  const base = s.fuera ? null : s.original;
  if (!id || id === base) delete r[slot];
  else r[slot] = id;
}

/** Cambia lo que se come en un hueco. Devuelve true o un mensaje de error. */
export function elegir(f, slot, id) {
  const s = slotDe(f, slot);
  if (esLibre(id) && !esLibre(s.id)) {
    const n = semanaDe(f);
    const max = maxLibres();
    if (n && libresDe(n).length >= max) {
      return `Ya tienes ${max} libres esta semana. Para ponerla aquí, cambia antes otra libre por una comida del plan, o usa «Mover libre».`;
    }
  }
  fijar(f, slot, id);
  limpiar(f);
  guardar();
  return true;
}

export function alternarHecho(f, slot) {
  const r = reg(f);
  r.hecho ??= {};
  const ahora = !r.hecho[slot];
  if (ahora) r.hecho[slot] = true;
  else delete r.hecho[slot];
  limpiar(f);
  guardar();
  return ahora;
}

/** Sábado y domingo del fin de semana de una fecha. */
export function parFinde(f) {
  const d = diaSemana(f);
  if (d === 'sabado') return [f, sumarDias(f, 1)];
  if (d === 'domingo') return [sumarDias(f, -1), f];
  return [];
}

/** Huecos del fin de semana a los que se puede mover una libre. */
export function destinosLibre(f, slot) {
  return parFinde(f)
    .flatMap(slotsDia)
    .filter((s) => s.slot !== 'merienda' && !(s.fecha === f && s.slot === slot) && !esLibre(s.id));
}

/** Intercambia la libre con otro hueco del fin de semana. */
export function moverLibre(f, slot, df, dslot) {
  const origen = slotDe(f, slot);
  const destino = slotDe(df, dslot);
  fijar(f, slot, destino.id);
  fijar(df, dslot, origen.id);
  for (const [x, s] of [[f, slot], [df, dslot]]) {
    const r = reg(x);
    if (r.hecho) delete r.hecho[s];
    limpiar(x);
  }
  guardar();
}

// ---------- Totales ----------

function mediaFuera() {
  const fs = plan.comidas.filter((c) => c.tipo === 'comida_fuera');
  const t = {};
  for (const [k] of MACROS) t[k] = fs.reduce((a, c) => a + (Number(c[k]) || 0), 0) / (fs.length || 1);
  return t;
}

/** Suma de macros. Si aún no has elegido la comida fuera, cuenta la media de F1–F5. */
export function totales(slots, soloHechos = false) {
  const t = { kcal: 0, proteina: 0, hidratos: 0, grasa: 0 };
  let aprox = false;
  for (const s of slots) {
    if (soloHechos && !s.hecho) continue;
    let c = comida(s.id);
    if (!c) {
      if (!s.fuera) continue;
      c = mediaFuera();
      aprox = true;
    }
    if (c.estimado) aprox = true;
    for (const k of Object.keys(t)) t[k] += Number(c[k]) || 0;
  }
  return { ...t, aprox };
}

// ---------- Lista de la compra ----------

// Secciones del súper en el orden en que suelen recorrerse. La primera regla que coincide gana,
// así que las más concretas van antes (p. ej. «pavo (fiambre)» antes que «pavo»).
// Un ingrediente puede indicar su sección en plan.json con "seccion": "Panadería".
export const SECCIONES = [
  ['Frutas y verduras', ['platano', 'fruta', 'frutos rojos', 'manzana', 'pera', 'naranja', 'tomate', 'pimiento', 'cebolla',
    'verdura', 'patata', 'lechuga', 'ensalada', 'calabacin', 'zanahoria', 'espinaca', 'brocoli', 'champinon']],
  ['Carne y pescado', ['pollo', 'pavo', 'ternera', 'cerdo', 'lomo', 'carne', 'merluza', 'pescado', 'salmon', 'atun fresco',
    'gulas', 'gamba', 'bacalao']],
  ['Charcutería y quesos', ['fiambre', 'jamon', 'embutido', 'queso en lonchas', 'queso curado']],
  ['Lácteos y huevos', ['skyr', 'yogur', 'leche', 'queso', 'huevo', 'claras', 'kefir', 'nata']],
  ['Panadería', ['pan ', 'pan,', 'brioche', 'tortilla', 'barra']],
  ['Despensa', ['avena', 'arroz', 'pasta', 'soja', 'aceite', 'nueces', 'legumbre', 'garbanzo', 'lenteja',
    'alubia', 'harina', 'atun', 'tomate frito', 'especias']],
  ['Suplementos', ['proteina en polvo', 'creatina']]
];
const OTROS = 'Otros';

const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function seccionDe(ingrediente) {
  if (ingrediente.seccion) return ingrediente.seccion;
  const n = `${normalizar(ingrediente.nombre)} `;
  // Primero lo más concreto: suplementos y charcutería contienen palabras de otras secciones.
  const orden = ['Suplementos', 'Charcutería y quesos', 'Despensa', 'Lácteos y huevos', 'Carne y pescado', 'Panadería', 'Frutas y verduras'];
  for (const nombre of orden) {
    const [, claves] = SECCIONES.find((s) => s[0] === nombre);
    if (claves.some((k) => n.includes(k))) return nombre;
  }
  return OTROS;
}

/** Agrupa la lista por sección, en el orden del súper. */
export function porSeccion(lista) {
  const grupos = new Map([...SECCIONES.map((s) => [s[0], []]), [OTROS, []]]);
  for (const i of lista) {
    const sec = seccionDe(i);
    if (!grupos.has(sec)) grupos.set(sec, []);
    grupos.get(sec).push(i);
  }
  return [...grupos].filter(([, items]) => items.length);
}

export function listaCompra(n) {
  const items = new Map();
  let platos = 0;
  let fuera = 0;
  let libres = 0;
  for (const s of fechasSemana(n).flatMap(slotsDia)) {
    const c = comida(s.id);
    if (!c) { if (s.fuera) fuera++; continue; }
    if (c.tipo === 'libre') { libres++; continue; }
    if (!Array.isArray(c.ingredientes)) { if (c.tipo === 'comida_fuera') fuera++; continue; }
    platos++;
    for (const i of c.ingredientes) {
      const clave = `${i.nombre}|${i.unidad}`;
      const e = items.get(clave) || { clave, nombre: i.nombre, unidad: i.unidad, cantidad: 0 };
      e.cantidad += Number(i.cantidad) || 0;
      items.set(clave, e);
    }
  }
  const lista = [...items.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { lista, platos, fuera, libres };
}

// ---------- Validación de un plan ----------

export function validarPlan(p) {
  if (!p || typeof p !== 'object') return 'El archivo no contiene un plan.';
  if (typeof p.inicio !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.inicio)) return 'Falta la fecha de inicio («inicio»).';
  if (!(Number(p.semanas) > 0)) return 'Falta el número de semanas («semanas»).';
  if (!p.objetivos || typeof p.objetivos !== 'object') return 'Faltan los objetivos («objetivos»).';
  if (!Array.isArray(p.comidas) || !p.comidas.length) return 'Faltan las comidas («comidas»).';
  if (!p.semana_tipo || typeof p.semana_tipo !== 'object') return 'Falta la semana tipo («semana_tipo»).';
  const ids = new Set(p.comidas.map((c) => c.id));
  for (const d of DIAS) {
    const dia = p.semana_tipo[d];
    if (!dia) return `Falta el ${NOMBRE_DIA[d].toLowerCase()} en la semana tipo.`;
    for (const s of SLOTS) {
      const v = dia[s];
      if (v && v !== 'FUERA' && !ids.has(v)) return `La opción «${v}» del ${NOMBRE_DIA[d].toLowerCase()} no existe.`;
    }
  }
  return null;
}
