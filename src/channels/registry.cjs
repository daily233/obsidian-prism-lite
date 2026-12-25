// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { buildWallpaperExpression } = require('./builders-wallpaper.cjs');
const { createRuntimeChannelBuilders } = require('./builders-runtime.cjs');
const { createGuardBuilders } = require('./builders-guard.cjs');

function createChannelRegistry(rootDir, readConfig) {
  const cache = new Map();
  const bundleCache = {
    getChannelMemCache: name => cache.get(name),
    resolveChannelAssetsWithDiskCache({ channelName, sig, compileFn }) {
      if (cache.get(channelName)?.sig !== sig) cache.set(channelName, { ...compileFn(), sig });
      return cache.get(channelName);
    },
  };
  const deps = { rootDir, readConfig, bundleCache };
  const runtime = createRuntimeChannelBuilders(deps);
  const guard = createGuardBuilders(deps);
  const source = name => fs.readFileSync(path.join(rootDir, 'src/runtime', name + '.js'), 'utf8');
  const core = source('dom-bus') + ';\n' + source('lite');
  const dock = source('dock');
  const channels = {
    core: cfg => `(() => {${CHANNEL_MAIN_FRAME_HOST_GUARD}
      if (!document.body || needDomMarkerOnReady) return false;
      ${core}
      return mountLite(${serializeJsonForEval(cfg)});
    })()`,
    wallpaper: cfg => buildWallpaperExpression(rootDir, cfg),
    telemetry: runtime.buildTelemetryChannelExpression,
    effortSlider: runtime.buildEffortSliderChannelExpression,
    contextMenu: runtime.buildContextMenuChannelExpression,
    contextGuard: guard.buildContextGuardChannel,
    prismDock: () => `(() => { ${dock} })()`,
  };
  function buildChannels(config = readConfig()) {
    const { image, ...publicConfig } = config;
    return Object.entries(channels).map(([id, build]) => ({
      id, expression: build(id === 'wallpaper' ? config : publicConfig),
    })).filter(entry => entry.expression);
  }
  return { buildChannels, CHANNEL_IDS: Object.freeze(Object.keys(channels)) };
}
module.exports = { createChannelRegistry };
