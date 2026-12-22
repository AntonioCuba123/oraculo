// Formateadores de numeros para los reportes.

const money = (v) => (v === undefined || v === null ? 'n/d' : `S/ ${Number(v).toFixed(2)}`);
const f1 = (v) => Number(v).toFixed(1);
const fmt = (v, d = 1) => (v === null || v === undefined ? 'n/d' : Number(v).toFixed(d));

// Numero con signo explicito; evita "-0".
function sgn(v, d) {
  if (v === null || v === undefined) return 'n/d';
  const t = Number(v).toFixed(d);
  if (Number(t) === 0) return Number(0).toFixed(d);
  return `${v >= 0 ? '+' : ''}${t}`;
}

module.exports = { money, f1, fmt, sgn };
