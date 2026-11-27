// Prüft, ob alle deutschen Texte (tr()/t()-Aufrufe + Inhalte aus content.ts/types.ts) eine englische Übersetzung haben.
// Aufruf: npm run i18n:check   (mit "-- -v" für Details)
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'abroadly-i18n-'));
const files = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : /\.tsx?$/.test(p) && files.push(p); });
walk(path.join(root, 'src'));
const keys = new Set();
for (const f of files) {
  if (f.includes('/i18n/')) continue;
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\b(?:tr|t)\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\n/g, '\n').replace(/\\'/g, "'"));
  for (const m of src.matchAll(/validateRequired\([^,]+,\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1]);
}
// Inhalte bündeln und auslesen
const out = path.join(tmp, 'content.bundle.mjs');
await build({ stdin: { contents: `export * from './src/lib/content'; export { DOC_META } from './src/lib/types';`, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, define: { 'import.meta.env': '{}' }, logLevel: 'silent' });
const c = await import(out);
const add = (s) => s && keys.add(s);
Object.values(c.INFO_TEXTS).forEach((i) => { add(i.title); i.body.forEach(add); add(i.button); });
c.INFO_TILES.forEach((i) => { add(i.title); add(i.subtitle); });
c.QA_ITEMS.forEach((q) => { add(q.category); add(q.question); add(q.answer); add(q.hint); add(q.link?.label); });
Object.values(c.SCHOLARSHIPS).forEach((s) => add(s.about));
Object.values(c.SCHOLARSHIP_SECTIONS).forEach(add);
c.UNIVERSITY_CATALOG.forEach((u) => { add(u.name); add(u.location); });
c.STEP_OPTIONS.forEach((o) => add(o.label));
c.TIMEZONE_OPTIONS.forEach((o) => add(o.label));
c.REMINDER_OPTIONS.forEach((o) => add(o.label));
c.HOUSING_CHECKLIST.forEach((o) => add(o.label));
c.HOUSING_TIPS.forEach((o) => { add(o.title); add(o.text); });
c.TEMPLATES.forEach((o) => { add(o.title); add(o.subtitle); add(o.description); add(o.fileName); o.csv?.split('\r\n').forEach((l) => l.split(';').forEach(add)); });
c.defaultOfficeEvents(() => 'x').forEach((e) => { add(e.title); add(e.location); add(e.organizer); });
Object.values(c.DOC_META).forEach((d) => { add(d.title); add(d.description); });
const enPath = path.join(root, 'src/i18n/en.ts');
let en = {};
if (fs.existsSync(enPath)) {
  await build({ entryPoints: [enPath], bundle: true, format: 'esm', platform: 'node', outfile: path.join(tmp, 'en.bundle.mjs'), logLevel: 'silent' });
  en = (await import(path.join(tmp, 'en.bundle.mjs') + '?' + Date.now())).EN;
}
const missing = [...keys].filter((k) => !(k in en));
const unused = Object.keys(en).filter((k) => !keys.has(k));
console.log('keys:', keys.size, 'missing:', missing.length, 'unused:', unused.length);
if (process.argv.includes('-v')) { missing.forEach((m) => console.log('MISSING', JSON.stringify(m))); unused.forEach((m) => console.log('UNUSED', JSON.stringify(m))); }
fs.rmSync(tmp, { recursive: true, force: true });
if (missing.length) process.exit(1);
