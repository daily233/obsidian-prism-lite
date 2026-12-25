// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
const CHANNEL_HASH_HEADER_RE = /^\/\*#h:([A-Za-z0-9._-]+)\*\//;

function tagChannelExpressionHash(expr, codeHash) {
  if (typeof expr !== 'string' || !expr) return '';
  const h = typeof codeHash === 'string' ? codeHash.trim() : '';
  if (!h || !/^[A-Za-z0-9._-]+$/.test(h)) return expr;
  if (CHANNEL_HASH_HEADER_RE.test(expr)) return expr;
  return `/*#h:${h}*/${expr}`;
}

module.exports = { tagChannelExpressionHash };
