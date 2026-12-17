// Creates dist/meteomatics-icp-sandbox.module.zip for drag-and-drop upload into HubSpot Design Manager.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';

const dist = path.join(ROOT, 'dist'); fs.mkdirSync(dist, { recursive: true });
const zip = path.join(dist, 'meteomatics-icp-sandbox.module.zip'); fs.rmSync(zip, { force: true });
try { execFileSync('zip', ['-r', '-q', zip, 'meteomatics-icp-sandbox.module', '-x', '*.DS_Store'], { cwd: ROOT, stdio: 'inherit' }); }
catch { console.error('The "zip" command is required (macOS/Linux have it; on Windows use `hs upload` or compress the folder manually).'); process.exit(1); }
console.log('Wrote', path.relative(process.cwd(), zip));
