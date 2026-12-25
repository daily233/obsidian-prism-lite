// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
const tests = [];
for (const dir of ['test', 'test/gates']) {
  if (process.argv.includes('--gates') && dir === 'test') continue;
  if (process.argv.includes('--no-gates') && dir !== 'test') continue;
  for (const file of readdirSync(dir)) if (file.endsWith('.test.mjs')) tests.push(path.join(dir, file));
}
const result = spawnSync(process.execPath, ['--test', ...tests], { stdio: 'inherit' });
process.exitCode = result.status ?? 1;
