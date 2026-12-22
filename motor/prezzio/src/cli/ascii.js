// Pure ASCII drawing helpers for terminal output: boxes, meters and bars.
// No I/O and no color here: callers decide when to draw (see style.visual) and the text painter colors the lines.
const MAX_WIDTH = 64;

// Width to draw at: the terminal width, never more than MAX_WIDTH nor less than 40
function width(columns) {
  if (!Number.isFinite(columns)) return MAX_WIDTH;
  return Math.max(40, Math.min(MAX_WIDTH, columns - 1));
}

// [#########-----------]: fraction in 0..1 over `size` cells
function meter(fraction, size = 20) {
  const f = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const on = Math.round(f * size);
  return '[' + '#'.repeat(on) + '-'.repeat(size - on) + ']';
}

// ######: value relative to max over `size` cells; negative values draw nothing
function bar(value, max, size = 20) {
  if (!(max > 0) || !(value > 0)) return '';
  return '#'.repeat(Math.max(1, Math.round(Math.min(1, value / max) * size)));
}

// Cut a line that does not fit, marking the cut
function clip(text, size) {
  return text.length <= size ? text : text.slice(0, Math.max(0, size - 3)) + '...';
}

// +- TITLE ----------+
// | line             |
// +------------------+
function box(title, lines, w = MAX_WIDTH) {
  const inner = w - 4;
  const head = clip(`- ${title} `, w - 2);
  return [
    '+' + head + '-'.repeat(w - 2 - head.length) + '+',
    ...lines.map(l => '| ' + clip(l, inner).padEnd(inner) + ' |'),
    '+' + '-'.repeat(w - 2) + '+'
  ];
}

module.exports = { MAX_WIDTH, width, meter, bar, clip, box };
