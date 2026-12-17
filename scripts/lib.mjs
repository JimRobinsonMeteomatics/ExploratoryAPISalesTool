// Shared helpers: load the module folder and render module.html the way HubSpot would (only the HubL subset this module uses).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MODULE_DIR = path.join(ROOT, 'meteomatics-icp-sandbox.module');
export const read = (f) => fs.readFileSync(path.join(MODULE_DIR, f), 'utf8');

export function defaults() {
  const out = {};
  for (const f of JSON.parse(read('fields.json'))) out[f.name] = f.default;
  return out;
}

// Supports {{ module.x }}, {{ module.x.y }} and {% if module.x %}…{% else %}…{% endif %} (no nesting), which is all module.html uses.
export function renderHubL(html, mod) {
  const get = (expr) => expr.trim().replace(/^module\./, '').split('.').reduce((o, k) => (o == null ? o : o[k]), mod);
  html = html.replace(/\{%\s*if\s+([\w.]+)\s*%\}([\s\S]*?)(?:\{%\s*else\s*%\}([\s\S]*?))?\{%\s*endif\s*%\}/g, (_, c, a, b) => (get(c) ? a : (b || '')));
  return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, e) => { const v = get(e); return v == null ? '' : String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); });
}
