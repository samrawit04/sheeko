// Translation engine. The Amharic text is the key; TABLE gives English, Afaan Oromoo and Tigrinya.
// Missing entry -> the Amharic text is shown (never a blank screen).
// Rules for the table (lib/translations.json — run 'npm run i18n:check' after editing):
//  - keep {placeholders} exactly as in the Amharic key (e.g. {n}, {name})
//  - keep emergency numbers (991, 7711) in every language
//  - never translate what she wrote or what a counsellor wrote: only app text goes through t()
import table from './translations.json';

const TABLE = table as Record<string, Partial<Record<Exclude<Lang, 'am'>, string>>>;

export type Lang = 'am' | 'en' | 'om' | 'ti';

function fill(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function translate(text: string, lang: Lang, vars?: Record<string, string | number>): string {
  if (!text) return text;
  if (lang === 'am') return fill(text, vars);
  // Keep surrounding spaces, translate the trimmed text.
  const lead = text.match(/^\s*/)![0];
  const trail = text.match(/\s*$/)![0];
  const key = text.trim();
  const row = Object.prototype.hasOwnProperty.call(TABLE, key) ? TABLE[key] : undefined;
  const out = row?.[lang] ?? key;
  return lead + fill(out, vars) + trail;
}
