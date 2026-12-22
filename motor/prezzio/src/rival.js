// A rival that reacts: the price of the alternative (incumbentPrice) moves with yours, by a rule you declare.
// You move first and the rival answers once ("you lead, they follow"); there are no rounds to an equilibrium,
// because that would need the rival's own demand and costs, which the model does not have.

const RULES = ['ignore', 'cuts', 'follow', 'match'];
const DEFAULT_RULE = 'cuts:1';

/**
 * Reads a rule: 'ignore' | 'cuts' | 'cuts:K' | 'follow:K' | 'match'.
 *  - ignore: the rival keeps its price.
 *  - cuts:K (default K 1): it follows K times your cuts and ignores your increases.
 *  - follow:K: it follows K times any change of yours, up or down.
 *  - match: follow:1.
 */
function parseRule(rule) {
  const s = String(rule).trim().toLowerCase();
  const [kind, kRaw, ...rest] = s.split(':');
  if (!RULES.includes(kind) || rest.length) throw new RangeError(`invalid rivalReaction: "${rule}". Use ignore, cuts, cuts:K, follow:K or match`);
  if (kind === 'ignore' || kind === 'match') {
    if (kRaw !== undefined) throw new RangeError(`invalid rivalReaction: "${rule}". ${kind} takes no K`);
    return { rule: kind, k: kind === 'match' ? 1 : 0, cutsOnly: false };
  }
  if (kind === 'follow' && kRaw === undefined) throw new RangeError(`invalid rivalReaction: "${rule}". follow needs K, e.g. follow:0.5`);
  const k = kRaw === undefined ? 1 : Number(kRaw);
  if (kRaw !== undefined && (kRaw.trim() === '' || !Number.isFinite(k) || k < 0)) throw new RangeError(`invalid rivalReaction: "${rule}". K must be a number >= 0`);
  return { rule: `${kind}:${k}`, k, cutsOnly: kind === 'cuts' };
}

/**
 * Validates the reaction options. Off (null) unless rivalReaction or currentPrice is given; then the rule
 * defaults to cuts:1. Needs incumbentPrice (what the rival charges today) and, unless the rule is ignore,
 * currentPrice (your price today, the point from which your change is measured).
 */
function validateReaction({ rivalReaction, currentPrice, rivalFloor, incumbentPrice }) {
  if (rivalReaction === undefined && currentPrice === undefined && rivalFloor === undefined) return null;
  const r = parseRule(rivalReaction ?? DEFAULT_RULE);
  if (incumbentPrice === undefined) throw new RangeError('a reacting rival needs incumbentPrice: what the rival charges today');
  if (!Number.isFinite(incumbentPrice) || incumbentPrice < 0) throw new RangeError(`invalid incumbentPrice: ${incumbentPrice}. Must be a number >= 0`);
  if (r.rule !== 'ignore' && currentPrice === undefined) throw new RangeError(`rivalReaction ${r.rule} needs currentPrice: your price today, from which your change is measured`);
  if (currentPrice !== undefined && (!Number.isFinite(currentPrice) || currentPrice <= 0)) throw new RangeError(`invalid currentPrice: ${currentPrice}. Must be a number greater than 0`);
  const floor = rivalFloor ?? 0;
  if (!Number.isFinite(floor) || floor < 0) throw new RangeError(`invalid rivalFloor: ${rivalFloor}. Must be a number >= 0`);
  if (floor > incumbentPrice) throw new RangeError(`invalid rivalFloor: ${floor}. It cannot be above the rival's price today (${incumbentPrice})`);
  return { ...r, currentPrice, floor, rivalPriceToday: incumbentPrice };
}

/** The rival's price when you charge `price`, never below its floor. */
function rivalPriceAt(reaction, price) {
  const change = reaction.currentPrice === undefined ? 0 : price - reaction.currentPrice;
  const move = reaction.cutsOnly && change > 0 ? 0 : reaction.k * change;
  return Math.max(reaction.floor, Math.round((reaction.rivalPriceToday + move) * 1e6) / 1e6);
}

module.exports = { parseRule, validateReaction, rivalPriceAt, DEFAULT_RULE };
