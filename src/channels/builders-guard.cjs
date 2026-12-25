
const path = require('path');
const { serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { DEFAULT_CONFIG, reconcileConfigAliases } = require('../config/schema.cjs');
const { readCompiledChannelAssets, unwrapConfigAndOpts, buildBootConfigSlice } = require('./channel-assets.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');

const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..', '..');
const STANDALONE_MEM_CACHE = new Map();
const MAX_STANDALONE_CACHE_ENTRIES = 32;

const CH24_FILES = Object.freeze([
  'vendor/context-guard/context-guard-i18n.js',
  'vendor/context-guard/context-guard-shield.js',
  'vendor/context-guard/context-guard-client.js',
]);

const CH24_CONFIG_KEYS = Object.freeze([
  'contextGuard',
  'compactThreshold',
  'language',
  'lang',
  'motionLevel',
  'performanceMode',
]);

const CONTEXT_GUARD_CLEANUP_SNIPPET = `
      try { ((typeof window !== 'undefined' && window.__agPrismContextGuardPending) || globalThis.__agPrismContextGuardPending)?.(); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismContextGuard) || globalThis.__agPrismContextGuard)?.destroy?.(); } catch {}
      try { document.getElementById?.('ag-prism-context-guard-cd-css')?.remove?.(); } catch {}
      try { document.querySelectorAll?.('[data-ag-prism-cg-owned="1"],[data-testid="ag-prism-context-guard-countdown"]')?.forEach?.((n) => n.remove?.()); } catch {}
      try {
        const hosts = new Set();
        const pulseBar = document.getElementById?.('ag-prism-pulse-bar');
        if (pulseBar) hosts.add(pulseBar);
        for (const sel of ['#ag-prism-pulse-bar', '[data-ag-prism-pulse-bar]', '#ag-pulse-status-bar', '[data-ag-pulse-bar="true"]']) {
          try {
            document.querySelectorAll?.(sel)?.forEach?.((h) => { if (h) hosts.add(h); });
          } catch {}
        }
        hosts.forEach((host) => {
          try {
            host?.shadowRoot?.querySelectorAll?.('[data-ag-prism-cg-owned="1"]')?.forEach?.((n) => n.remove?.());
          } catch {}
        });
      } catch {}
      try {
        if (typeof window !== 'undefined' && window.__agSessionGuardOwner === 'obsidian-prism') {
          delete window.__agSessionGuardOwner;
        }
      } catch {}
      try {
        if (globalThis.__agSessionGuardOwner === 'obsidian-prism') {
          delete globalThis.__agSessionGuardOwner;
        }
      } catch {}
      for (const k of [
        '__agPrismContextGuard',
        '__agPrismContextGuardFactory',
        '__agPrismContextGuardShield',
        '__agPrismContextGuardUi',
        '__agPrismContextGuardI18n',
        '__agPrismContextGuardPending',
      ]) {
        try { if (typeof window !== 'undefined') delete window[k]; } catch {}
        try { delete globalThis[k]; } catch {}
      }`;

const CONTEXT_GUARD_REMOVE_EXPRESSION = `(() => {${CONTEXT_GUARD_CLEANUP_SNIPPET}
  return { ok: true, status: 'off' };
})()`;

function shouldEnableContextGuard(cfg) {
  if (!cfg || typeof cfg !== 'object') return false;
  return cfg.contextGuard === 'on' || cfg.contextGuard === true;
}

const WRAPPED_TEMPLATE_CACHE = new Map();

function wrapChannelRuntimeIife({
  channelName,
  globalKey,
  factoryKey,
  pendingKey,
  mountMethodName,
  liveCheckExpr,
  cleanupBody,
  cleanupOffArg,
  cleanupRemountArg,
  bootCfgJson,
  codeHash,
  hashJson,
  minRuntime,
}) {
  const cKey = `${channelName}\0${globalKey}\0${factoryKey}\0${pendingKey}\0${mountMethodName}\0${liveCheckExpr}\0${cleanupBody}\0${cleanupOffArg}\0${cleanupRemountArg}`;
  let minWrap = WRAPPED_TEMPLATE_CACHE.get(cKey);
  if (!minWrap) {
    const rawTpl = `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const isChannelOn = ${liveCheckExpr};
    const cleanupChannel = (clearUndo) => {${cleanupBody}
    };
    const getLiveCfg = () => {
      try {
        const api = (typeof window !== 'undefined' && (window.__agPrism || window.__agClaudeStyle)) || globalThis.__agPrism || globalThis.__agClaudeStyle;
        const st = api?.getState?.();
        return st && st.cfg && typeof st.cfg === 'object' ? st.cfg : null;
      } catch {
        return null;
      }
    };

    const bootCfg = __BC__;
    const targetHash = __TH__;
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const liveCfg = getLiveCfg();
      const effectiveCfg = liveCfg ? Object.assign({}, bootCfg, liveCfg) : bootCfg;
      if (liveCfg && !isChannelOn(effectiveCfg)) {
        cleanupChannel(${cleanupOffArg});
        return { ok: true, status: 'off', skippedByLiveCfg: true };
      }
      const resolvedLang = effectiveCfg.language || effectiveCfg.lang || 'auto';
      const syncOpts = Object.assign({}, effectiveCfg, {
        enabled: true,
        lang: resolvedLang,
        language: resolvedLang,
        motionLevel: effectiveCfg.motionLevel || 'ultra',
        performanceMode: effectiveCfg.performanceMode || 'balanced',
      });
      const existing = (typeof window !== 'undefined' && window.${globalKey}) || globalThis.${globalKey};
      if (
        existing &&
        !existing.getDebugState?.()?.destroyed &&
        existing.getStatus?.()?.status !== 'destroyed' &&
        existing.__prismCodeHash === targetHash
      ) {
        try { existing.sync?.(syncOpts); } catch { return { ok: false, status: 'reuse-sync-failed', codeHash: targetHash }; }
        return { ok: true, reused: true, codeHash: targetHash };
      }

      cleanupChannel(${cleanupRemountArg});
      __RAW_BODY__;

      let mounted = (typeof window !== 'undefined' && window.${globalKey}) || globalThis.${globalKey};
      const factory = (typeof window !== 'undefined' && window.${factoryKey}) || globalThis.${factoryKey};
      if (!mounted && factory) {
        try {
          const rootWin = typeof window !== 'undefined' ? window : globalThis;
          const mountArg = Object.assign({}, syncOpts, { window: rootWin, document, root: rootWin, doc: document, win: rootWin, config: syncOpts, syncOpts });
          if (typeof factory === 'function') mounted = factory(mountArg);
          else if (typeof factory.${mountMethodName} === 'function') mounted = factory.${mountMethodName}(mountArg);
          else if (typeof factory.mount === 'function') mounted = factory.mount(mountArg);
          else if (typeof factory.create === 'function') mounted = factory.create(mountArg);
        } catch {
          mounted = null;
        }
      }
      if (!mounted || typeof mounted !== 'object') {
        cleanupChannel(${cleanupRemountArg});
        return { ok: false, status: 'mount-failed', codeHash: targetHash };
      }
      mounted.__prismCodeHash = targetHash;
      try { if (typeof window !== 'undefined') window.${globalKey} = mounted; } catch {}
      try { globalThis.${globalKey} = mounted; } catch {}
      try { mounted.sync?.(syncOpts); } catch {
        cleanupChannel(${cleanupRemountArg});
        return { ok: false, status: 'sync-failed', codeHash: targetHash };
      }
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      let cancelled = false;
      const cancelPending = () => {
        cancelled = true;
        try { document.removeEventListener?.('DOMContentLoaded', onReady); } catch {}
        try { if (typeof window !== 'undefined' && window.${pendingKey} === cancelPending) delete window.${pendingKey}; } catch {}
        try { if (globalThis.${pendingKey} === cancelPending) delete globalThis.${pendingKey}; } catch {}
      };
      const onReady = () => {
        if (cancelled) return;
        cancelPending();
        try { mountOrReuse(); } catch {}
      };
      try { ((typeof window !== 'undefined' && window.${pendingKey}) || globalThis.${pendingKey})?.(); } catch {}
      try { if (typeof window !== 'undefined') window.${pendingKey} = cancelPending; } catch {}
      try { globalThis.${pendingKey} = cancelPending; } catch {}
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return __ERR_BND__(err);
  }
})()`;
    minWrap = minifySingleSource(rawTpl, { allowMemberProps: false })
      .replace(/__ERR_BND__\(([^)]+)\)/, (_, errVar) => `{ ok: false, status: 'error', channel: '${channelName}', error: String(${errVar} && ${errVar}.message || ${errVar}).slice(0, 300), stack: String(${errVar} && ${errVar}.stack || '').slice(0, 600) }`);
    WRAPPED_TEMPLATE_CACHE.set(cKey, minWrap);
  }
  return tagChannelExpressionHash(
    minWrap.replace('__BC__', () => bootCfgJson).replace('__TH__', () => hashJson).replace('__RAW_BODY__', () => minRuntime),
    codeHash
  );
}

function createGuardBuilders({ rootDir = DEFAULT_ROOT_DIR, readConfig = null, bundleCache = null } = {}) {
  const resolveCfg = (rawConfig) => {
    if (rawConfig && typeof rawConfig === 'object') {
      return reconcileConfigAliases(rawConfig);
    }
    if (typeof readConfig === 'function') {
      return reconcileConfigAliases(readConfig());
    }
    return reconcileConfigAliases(DEFAULT_CONFIG);
  };

  function shouldEnableContextGuardBound(config = null) {
    return shouldEnableContextGuard(resolveCfg(config));
  }

  function buildContextGuardChannelBound(config = null, opts = null) {
    const { resolvedCfg, resolvedOpts } = unwrapConfigAndOpts(config, opts, CH24_CONFIG_KEYS);
    const cfg = resolveCfg(resolvedCfg);
    if (!shouldEnableContextGuard(cfg)) return '';

    const { minRuntime, codeHash } = readCompiledChannelAssets({
      standalone: STANDALONE_MEM_CACHE, limit: MAX_STANDALONE_CACHE_ENTRIES,
      channelName: 'contextGuard',
      relFiles: CH24_FILES,
      baseRootDir: rootDir,
      bundleCache,
      opts: resolvedOpts,
    });
    if (!minRuntime || !codeHash) return '';

    const lang = cfg.language || cfg.lang || 'auto';
    const bootCfg = buildBootConfigSlice(cfg, 'contextGuard', {
      contextGuard: cfg.contextGuard,
      compactThreshold: cfg.compactThreshold || '80',
      language: lang,
      lang,
      motionLevel: cfg.motionLevel || 'ultra',
      performanceMode: cfg.performanceMode || 'balanced',
    });

    return wrapChannelRuntimeIife({
      channelName: 'contextGuard',
      globalKey: '__agPrismContextGuard',
      factoryKey: '__agPrismContextGuardFactory',
      pendingKey: '__agPrismContextGuardPending',
      mountMethodName: 'createContextGuardController',
      liveCheckExpr: `(c) => Boolean(c && (c.contextGuard === 'on' || c.contextGuard === true))`,
      cleanupBody: CONTEXT_GUARD_CLEANUP_SNIPPET,
      cleanupOffArg: '',
      cleanupRemountArg: '',
      bootCfgJson: serializeJsonForEval(bootCfg),
      codeHash,
      hashJson: serializeJsonForEval(codeHash),
      minRuntime,
    });
  }

  return { buildContextGuardChannel: buildContextGuardChannelBound, shouldEnableContextGuard: shouldEnableContextGuardBound };
}
module.exports = { createGuardBuilders, CONTEXT_GUARD_REMOVE_EXPRESSION };
