// npm run i18n:check
// Finds every Amharic text the app shows and checks lib/translations.json has English (en),
// Afaan Oromoo (om) and Tigrinya (ti) for it, with the same {placeholders} and emergency numbers.
// Exit code 1 if anything is missing, so it can run before every demo or in CI.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const table = JSON.parse(fs.readFileSync(path.join(root, 'lib/translations.json'), 'utf8'));
const LANGS = ['en', 'om', 'ti'];
const eth = /[ሀ-፿]/;
// Not shown to users through t(): punctuation, title prefixes, partial sentences.
const IGNORE = new Set(['።', '፣', 'ዶ/ር', 'ዶ/ር ', 'ዝርዝር ገና አላጋራችም። የምትፈልገው፦', 'አልተገለጸም', 'ቋንቋ / Language / Afaan / ቋንቋ']);

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['node_modules', '.next', 'scripts'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.tsx?$/.test(e.name)) files.push(p);
  }
})(root);

const STRING = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
const keys = new Map(); // key -> file
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  s = s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  // Matching keywords and case content (her words, counsellor text) are never translated.
  s = s
    .replace(/const DANGER_WORDS = \[[\s\S]*?\];/g, '')
    .replace(/has\([^)]*\)/g, '')
    .replace(/export const STAFF_CASES[\s\S]*?\n\];/g, '');
  for (let line of s.split('\n')) {
    line = line.replace(/(^|[^:'"`])\/\/.*$/, '$1');
    for (const m of line.matchAll(STRING)) {
      const v = m[2].replace(/\\'/g, "'").replace(/\\n/g, '\n').trim();
      if (!eth.test(v) || IGNORE.has(v)) continue;
      if (m[1] === '`' && v.includes('${')) continue;
      if (!keys.has(v)) keys.set(v, path.relative(root, f));
    }
  }
}

const placeholders = (x) => [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const problems = [];
for (const [k, file] of keys) {
  const row = table[k];
  if (!row) {
    problems.push(`MISSING  ${k}   (${file})`);
    continue;
  }
  for (const l of LANGS) {
    const v = row[l];
    if (!v || !v.trim()) {
      problems.push(`NO ${l.toUpperCase()}  ${k}`);
      continue;
    }
    if (placeholders(v) !== placeholders(k)) problems.push(`PLACEHOLDER ${l}: ${k}  ->  ${v}`);
    for (const num of ['991', '7711']) {
      if (k.includes(num) && !v.includes(num)) problems.push(`NUMBER ${num} lost in ${l}: ${k}`);
    }
  }
}

const unused = Object.keys(table).filter((k) => !keys.has(k));
console.log(`${keys.size} texts · ${Object.keys(table).length} table rows · ${problems.length} problems · ${unused.length} unused rows`);
if (process.argv.includes('--keys')) console.log(JSON.stringify([...keys.keys()].sort(), null, 1));
if (process.argv.includes('--unused') && unused.length) console.log('UNUSED:\n' + unused.join('\n'));
if (problems.length && !process.argv.includes('--keys')) {
  console.log(problems.join('\n'));
  process.exit(1);
}
