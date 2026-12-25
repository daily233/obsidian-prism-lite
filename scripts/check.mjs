import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const json = file => JSON.parse(readFileSync(file, 'utf8'));
assert.equal(json('plugin.json').version, json('package.json').version);
for (const file of readdirSync('.', { recursive: true })) {
  if (file.startsWith('.') || file.startsWith('node_modules')) continue;
  if (/\.[cm]?js$/.test(file)) {
    const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
    if (result.status !== 0) process.exit(1);
  }
}
