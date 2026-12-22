// "Did you mean ...?": the closest known word to what the user typed. No dependencies.

// Edit distance between two words (insert, delete or replace one letter = 1)
function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

// The nearest candidate, or null when nothing is close enough to be a typo (a wrong guess is worse than none)
function closest(word, candidates) {
  const limit = Math.min(2, Math.max(1, Math.floor(word.length / 3)));
  let best = null;
  let bestDistance = Infinity;
  for (const c of candidates) {
    const d = distance(word, c);
    if (d < bestDistance) { best = c; bestDistance = d; }
  }
  return bestDistance <= limit ? best : null;
}

module.exports = { distance, closest };
