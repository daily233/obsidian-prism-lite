// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
const path = require('path');
function resolveBundleCachePathOption(opts) {
  if (opts && (opts.cachePath === false || opts.cachePath === null || opts.noDiskCache === true)) {
    return null;
  }
  if (opts && typeof opts.cachePath === 'string') {
    const trimmed = opts.cachePath.trim();
    return trimmed ? path.resolve(trimmed) : null;
  }
  const envRaw = process.env.AG_PRISM_BUNDLE_CACHE_PATH;
  if (typeof envRaw === 'string' && envRaw.trim()) {
    const trimmed = envRaw.trim();
    if (/^(?:0|off|false|none)$/i.test(trimmed)) return null;
    return path.resolve(trimmed);
  }
  return null;
}
module.exports = { resolveBundleCachePathOption };
