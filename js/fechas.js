// Fechas como texto 'AAAA-MM-DD' en hora local.

export function iso(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dia}`;
}

export function parse(s) {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d);
}

export const fechaHoy = () => iso(new Date());

export function esFecha(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(parse(s)) === s;
}

export function sumarDias(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
}

// Días de a hasta b (b - a).
export function diffDias(a, b) {
  return Math.round((parse(b) - parse(a)) / 86400000);
}

const fmtDiaMes = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });
const fmtCorta = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const fmtCompleta = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

/** «5 de enero» */
export const diaMes = (s) => fmtDiaMes.format(parse(s));
/** «5 ene» */
export const corta = (s) => fmtCorta.format(parse(s)).replace('.', '');
/** «martes, 5 de enero» */
export const completa = (s) => fmtCompleta.format(parse(s));
