// prezzio practice [n]: guided lessons that run the real commands, so a new user learns by doing.
const path = require('path');
const { spawnSync } = require('child_process');
const { fail } = require('../util');
const { LESSONS: EN } = require('../lessons');
const lang = require('../lang');
const ES = require('../lessons-es');

const es = () => lang.current() === 'es';
// Los comandos son los mismos en los dos idiomas; en castellano cambian los textos (y los comandos se ejecutan con --lang es)
const lessons = () => (es() ? EN.map((l, i) => ({ ...l, ...ES.TEXTS[i], tryIt: l.tryIt.map((t, j) => ({ ...t, why: ES.TEXTS[i].tryIt[j] })) })) : EN);
const LESSONS = { get length() { return EN.length; } };

const SCRIPTS = { prezzio: 'cli.js', 'prezzio-credit': 'credit-cli.js' };
const quote = a => (/[\s;"]/.test(a) ? `"${a}"` : a);
const show = (tool, args) => `${tool} ${args.map(quote).join(' ')}`;

// Runs the real command (a child process: exactly what the user would type) without the "Tip" line
function runLesson(tool, args) {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', '..', SCRIPTS[tool]), ...args, '--no-color', ...(es() ? ['--lang', 'es'] : [])], {
    encoding: 'utf8',
    env: { ...process.env, ABS_NO_TIPS: '1' }
  });
  if (r.status !== 0) fail(`practice: the lesson command failed (${show(tool, args)}): ${(r.stderr || '').split('\n')[0]}`, { code: 1 });
  return r.stdout.replace(/\n+$/, '');
}

function index() {
  const L = lessons();
  if (es()) {
    console.log(ES.UI.title);
    ES.UI.intro.forEach(t => console.log(t));
    console.log('');
    L.forEach((l, i) => console.log(`  ${i + 1}. ${l.title}`));
    console.log('');
    console.log(ES.UI.start);
    console.log(ES.UI.finish);
    return;
  }
  console.log('PRACTICE: LEARN BY DOING');
  console.log('Each lesson runs a real command with a fixed seed, so your output matches the text.');
  console.log('Nothing here is measured: the numbers come from the assumptions in each command.');
  console.log('');
  L.forEach((l, i) => console.log(`  ${i + 1}. ${l.title}`));
  console.log('');
  console.log('Start with: prezzio practice 1');
  console.log('When you finish, use your own numbers: prezzio sweep MIN MAX --wtp-file answers.csv --cost C');
}

function lesson(n) {
  const l = lessons()[n - 1];
  const tool = l.tool || 'prezzio';
  const T = es() ? ES.UI : { lesson: (k, t, title) => `LESSON ${k} OF ${t}: ${title.toUpperCase()}`, read: 'HOW TO READ IT', tryIt: 'NOW YOU TRY', trap: 'THE TRAP', next: k => `Next: prezzio practice ${k}`, last: 'That was the last lesson. Now try it with your own numbers: prezzio --help' };
  console.log(T.lesson(n, LESSONS.length, l.title));
  console.log(l.goal);
  console.log('');
  console.log(`$ ${show(tool, l.cmd)}`);
  console.log('');
  console.log(runLesson(tool, l.cmd));
  console.log('');
  console.log(T.read);
  l.read.forEach(t => console.log(`  - ${t}`));
  console.log('');
  console.log(T.tryIt);
  l.tryIt.forEach(t => console.log(`  $ ${show(tool, t.cmd)}   # ${t.why}`));
  console.log('');
  console.log(T.trap);
  console.log(`  ${l.trap}`);
  console.log('');
  console.log(n < LESSONS.length ? T.next(n + 1) : T.last);
}

module.exports = function practice(ctx) {
  const { positional, opts } = ctx;
  if (opts.format !== undefined) fail('practice is a guided tour for people: it has no --format');
  if (positional.length > 2) fail('practice takes at most one lesson number (e.g. prezzio practice 2)');
  if (positional.length === 1) return index();
  const n = Number(positional[1]);
  if (!Number.isInteger(n) || n < 1 || n > LESSONS.length) fail(`practice: the lesson must be a number from 1 to ${LESSONS.length} (see prezzio practice)`);
  lesson(n);
};
