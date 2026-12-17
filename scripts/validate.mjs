// Pre-deploy checks: node scripts/validate.mjs   (exit code 1 on any failure)
import fs from 'node:fs';
import vm from 'node:vm';
import { MODULE_DIR, read, defaults, renderHubL } from './lib.mjs';

let failed = 0;
const ok = (m) => console.log('  ✓', m);
const bad = (m) => { failed++; console.error('  ✗', m); };
const check = (c, m) => (c ? ok(m) : bad(m));

console.log('Module files');
for (const f of ['meta.json', 'fields.json', 'module.html', 'module.css', 'module.js']) check(fs.existsSync(`${MODULE_DIR}/${f}`), f);

console.log('JSON');
let meta, fields;
try { meta = JSON.parse(read('meta.json')); ok('meta.json parses'); } catch (e) { bad('meta.json: ' + e.message); }
try { fields = JSON.parse(read('fields.json')); ok('fields.json parses'); } catch (e) { bad('fields.json: ' + e.message); }

console.log('JavaScript');
try { new vm.Script(read('module.js')); ok('module.js has valid syntax'); } catch (e) { bad('module.js: ' + e.message); }
const js = read('module.js');
check(!/tailwind/i.test(js), 'no Tailwind runtime');
const snap = js.match(/\/\*SNAPSHOT_START\*\/([\s\S]*?)\/\*SNAPSHOT_END\*\//);
try { const d = JSON.parse(snap[1]); ok('embedded snapshot parses (' + Object.keys(d).join(', ') + ')'); } catch { bad('embedded snapshot missing or invalid'); }

console.log('Fields ↔ template');
if (fields) {
  const names = new Set(fields.map((f) => f.name));
  check(names.size === fields.length, 'field names are unique');
  const html = read('module.html');
  const used = [...html.matchAll(/module\.(\w+)/g)].map((m) => m[1]);
  for (const u of new Set(used)) check(names.has(u), `module.${u} is defined in fields.json`);
  for (const f of fields) if (f.type === 'choice') check(f.choices.some((c) => String(c[0]) === String(f.default)), `${f.name}: default is a valid choice`);
  const out = renderHubL(html, defaults());
  check(!/\{\{|\{%/.test(out), 'template renders with default field values');
}

console.log('CSS');
const css = read('module.css');
const bare = css.split('\n').filter((l) => /^[^\s@}/*][^{]*\{/.test(l) && !/^\.meteomatics-icp-sandbox/.test(l));
check(bare.length === 0, 'every rule is scoped under .meteomatics-icp-sandbox' + (bare.length ? ': ' + bare[0] : ''));

console.log('Size');
const kb = (f) => (fs.statSync(`${MODULE_DIR}/${f}`).size / 1024).toFixed(0);
console.log(`  module.js ${kb('module.js')} KB · module.css ${kb('module.css')} KB · module.html ${kb('module.html')} KB`);

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
