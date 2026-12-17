// Builds dist/preview.html: the module rendered on a bare page, for local review without HubSpot.
//   node scripts/preview.mjs [--theme=dark] [--icp=aviation] [--width=900]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, read, defaults, renderHubL } from './lib.mjs';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const mod = defaults();
mod.theme = arg('theme', mod.theme);
mod.default_icp = arg('icp', mod.default_icp);
const width = arg('width', '');
const dark = mod.theme === 'dark';

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Meteomatics sandbox — local preview</title>
<style>body{margin:0;padding:24px;font-family:Georgia,serif;background:${dark ? '#001a29' : '#ffffff'}}${width ? `.wrap{max-width:${width}px;margin:0 auto}` : ''}
/* Simulates an aggressive host theme to prove the module's CSS isolation */
h2,h3{font-family:Georgia,serif;text-transform:uppercase;letter-spacing:3px}button{font-family:Georgia,serif;text-transform:uppercase}</style>
<style>${read('module.css')}</style></head>
<body><div class="wrap">${renderHubL(read('module.html'), mod)}</div>
<script>${read('module.js')}</script></body></html>`;

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const out = path.join(ROOT, 'dist', 'preview.html');
fs.writeFileSync(out, page);
console.log('Wrote', path.relative(process.cwd(), out));
