// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
'use strict';

const fs = require('fs');
const path = require('path');
const {
  getFileSig,
  computeHash,
  serializeJsonForEval,
} = require('../utils/fs-safe.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const WALLPAPER_L0_FILES = Object.freeze([
  'vendor/wallpaper/wallpaper-client.js',
]);

const WALLPAPER_L1_RUNTIME_FILES = Object.freeze([
  'vendor/wallpaper/optics-color.js',
  'vendor/wallpaper/optics-vision.js',
  'vendor/wallpaper/optics-dna.js',
  'vendor/wallpaper/optics-tokens.js',
  'vendor/wallpaper/optics-css-stages.js',
  'vendor/wallpaper/optics-css-theater.js',
  'vendor/wallpaper/optics-css-surfaces.js',
  'vendor/wallpaper/optics-css-secondary.js',
  'vendor/wallpaper/optics-css.js',
  'vendor/wallpaper/optics-layout.js',
  'vendor/wallpaper/mica-sampler.js',
  'vendor/wallpaper/living-stage.js',
  'vendor/wallpaper/home-plaque.js',
  'vendor/wallpaper/webgl-stage.js',
  'vendor/wallpaper/master-shaders.js',
  'vendor/wallpaper/wallpaper-procedural.js',
  'vendor/wallpaper/runtime-curator.js',
  'vendor/wallpaper/stage-bridge.js',
  'vendor/wallpaper/optics-vars-applier.js',
  'vendor/wallpaper/runtime-dom.js',
  'vendor/wallpaper/live-scene-worker-src.js',
  'vendor/wallpaper/live-scene-stage.js',
  'vendor/wallpaper/wallpaper-admire.js',
  'vendor/wallpaper/wallpaper-runtime.js',
]);

function compileOrderedVendorGroup(rootDir, relList, prevCache, hashOnly = false) {
  const present = [];
  const sigParts = [];
  for (const rel of relList) {
    const abs = path.join(rootDir, ...rel.split('/'));
    if (fs.existsSync(abs)) {
      present.push({ rel, abs });
      sigParts.push(`${rel}:${getFileSig(abs)}`);
    } else {
      sigParts.push(`${rel}:none`);
    }
  }
  if (present.length === 0) {
    return { sig: '', minBundle: '', codeHash: '' };
  }
  const sig = sigParts.join('|');
  if (prevCache && prevCache.sig === sig && prevCache.codeHash && (hashOnly || prevCache.minBundle)) {
    return prevCache;
  }
  const hasVarsApplier = present.some((item) => item.rel === 'vendor/wallpaper/optics-vars-applier.js');
  const rawSources = [];
  for (const item of present) {
    let src = fs.readFileSync(item.abs, 'utf8');
    if (hasVarsApplier && item.rel === 'vendor/wallpaper/runtime-dom.js') {
      src = src.replace(/\/\* WP_VARS_FALLBACK_START \*\/[\s\S]*?\/\* WP_VARS_FALLBACK_END \*\//g, 'null');
    }
    rawSources.push(src);
  }
  const codeHash = (prevCache && prevCache.sig === sig && prevCache.codeHash)
    ? prevCache.codeHash
    : computeHash(rawSources.join('\n'));
  if (hashOnly) {
    return { sig, minBundle: '', codeHash };
  }
  const chunks = [];
  for (const src of rawSources) {
    const minPart = minifySingleSource(src);
    if (minPart) chunks.push(minPart);
  }
  const minBundle = chunks.join(';\n');
  return { sig, minBundle, codeHash: minBundle ? codeHash : '' };
}

let cached;
function buildWallpaperExpression(root, cfg) {
  if (cfg.wallpaper !== 'on') return '';
  cached = compileOrderedVendorGroup(root, [...WALLPAPER_L0_FILES, ...WALLPAPER_L1_RUNTIME_FILES], cached);
  const slot = {
    exposure: cfg.opacity / 100,
    advanced: { mascotResonance: false, homePlaque: false },
    ...(cfg.image ? { source: { kind: 'local', path: 'lite-image' }, mediaType: 'image', mediaUrl: cfg.image } : {}),
  };
  const settings = { enabled: true, slots: { dark: slot, light: slot }, syncLightDarkSlot: true };
  return `(() => {
    ${CHANNEL_MAIN_FRAME_HOST_GUARD}
    ${cached.minBundle};
    const client = window.__agPrismWallpaper = window.__agPrismWallpaperFactory({ window, document });
    client.attachProceduralEngine?.(window.__agPrismWallpaperProcedural);
    client.attachRuntimeModules(window.__agPrismWallpaperRuntimeFactory);
    client.sync(${serializeJsonForEval(settings)});
  })()`;
}
module.exports = { buildWallpaperExpression };
