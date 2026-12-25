import test from 'node:test';
import assert from 'node:assert/strict';
import { Script } from 'node:vm';
import fs from 'node:fs';
import cdp from '../../cdp.js';
import manifest from '../../src/platform/install-manifest.cjs';
import { TelemetrySubsystem } from '../../src/daemon/telemetry-subsystem.mjs';
import { MetricsStore } from '../../vendor/pulse-dashboard/sidecars/panel/store.mjs';

const ids = ['core','wallpaper','telemetry','effortSlider','contextMenu','contextGuard','prismDock'];
test('Lite registry, teardown coverage and installer payload', () => {
  assert.deepEqual(cdp.CHANNEL_IDS, ids);
  assert.deepEqual(Object.keys(cdp.CHANNEL_TEARDOWN_MAP).sort(), [...ids].sort());
  for (const file of cdp.SYNC_ROOT_FILES) assert.ok(fs.existsSync(file), file);
  for (const file of ['config.json', 'wallpapers/a.png']) assert.equal(manifest.isProtectedUserPath(file), true);
  assert.equal(manifest.isSafeManagedRelPath('../config.json'), false);
  assert.equal(typeof MetricsStore, 'function');
});
test('Lite settings reject unknown keys, unsafe images and invalid thresholds', () => {
  assert.deepEqual(JSON.parse(fs.readFileSync('config.example.json','utf8')), cdp.DEFAULT_CONFIG);
  for (const [key,value] of Object.entries(cdp.DEFAULT_CONFIG)) assert.ok(cdp.validateConfigEntry(key,value));
  for (const [key,value] of [['__proto__','on'],['mascot','on'],['image','https://example.com'],['compactThreshold','0'],['opacity',101]]) {
    assert.equal(cdp.validateConfigEntry(key,value), false);
  }
});
test('Disabled channels do not compile, guard can still collect without the bar', () => {
  const cfg = { wallpaper:'off', telemetryModule:'off', contextGuard:'off', contextMenu:'off', effortSliderModule:'off' };
  assert.deepEqual(cdp.buildChannels(cfg).map(x => x.id), ['core','prismDock']);
  const t = new TelemetrySubsystem();
  assert.ok(t.isDisabled(cfg));
  assert.equal(t.isDisabled({ ...cfg, contextGuard:'on' }), false);
});
test('All seven expressions and full restoration parse', () => {
  const entries = cdp.buildChannels({ ...cdp.DEFAULT_CONFIG, wallpaper:'on', contextGuard:'on' });
  assert.deepEqual(entries.map(x => x.id), ids);
  for (const { expression } of entries) new Script(expression);
  new Script(cdp.REMOVE_EXPRESSION);
});
