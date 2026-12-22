// Small helpers shared by every command: error exit, number formatting, argument checks.
const { fail } = require('./errors');

const money = x => (x < 0 ? '-' : '') + '$' + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = x => Math.round(x).toLocaleString('en-US');
// `any`: any finite number, negative included (a slope can be negative). A blank operand is never a number (Number('') is 0).
const num = (v, name, { integer = false, min = 0, exclusive = true, any = false } = {}) => {
  const n = Number(v);
  const okMin = any || (exclusive ? n > min : n >= min);
  if (typeof v === 'string' && v.trim() === '') fail(`${name} needs a value`);
  if (any && !Number.isFinite(n)) fail(`${name} must be a number`);
  if (!Number.isFinite(n) || !okMin || (integer && !Number.isInteger(n))) {
    fail(`${name} must be ${integer ? 'an integer ' : 'a number '}${exclusive ? 'greater than' : 'greater than or equal to'} ${min}`);
  }
  return n;
};

const band = (b, f) => `P10 ${f(b.p10)} · P50 ${f(b.p50)} · P90 ${f(b.p90)}`;
const pct = x => x.toFixed(1) + '%';

module.exports = { fail, money, int, num, band, pct };
