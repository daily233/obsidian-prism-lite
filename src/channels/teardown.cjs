// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
const {
  buildExternalPulseShadowCleanupSnippet,
  buildHiddenExternalRestoreSnippet,
} = require('./external-telemetry-restore.cjs');
const WALLPAPER_REMOVE_EXPRESSION = `(() => {
  try {
    document.querySelectorAll?.('#ag-prism-wallpaper-root video')?.forEach?.((v) => {
      try { v.muted = true; v.volume = 0; } catch {}
      try { v.pause?.(); } catch {}
      try { v.removeAttribute?.('src'); } catch {}
      try { v.src = ''; } catch {}
      try { v.load?.(); } catch {}
    });
    document.querySelectorAll?.('#ag-prism-wallpaper-root canvas, #ag-prism-wp-hud canvas, #ag-prism-wp-fg-canvas')?.forEach?.((c) => {
      try { c.width = 0; c.height = 0; } catch {}
    });
  } catch {}
  try { (window.__agPrismWallpaperHud || globalThis.__agPrismWallpaperHud)?.destroy?.(); } catch {}
  try { (window.__agPrismWallpaper || globalThis.__agPrismWallpaper)?.destroy?.(); } catch {}
  try { (window.__agPrismWallpaperBridge || globalThis.__agPrismWallpaperBridge)?.dispose?.(); } catch {}
  [
    'ag-prism-wallpaper-root',
    'ag-prism-wallpaper-css',
    'ag-prism-wallpaper-ui-css',
    'ag-prism-wp-optics-css',
    'ag-prism-wp-vars-css',
    'ag-prism-wp-hud',
    'ag-prism-wp-hud-css',
    'ag-prism-wp-plaque',
    'ag-prism-wp-plaque-css',
    'ag-prism-wp-fg-canvas',
    'ag-prism-wp-hitl-rim',
    'ag-prism-wp-ripple-ring',
    'ag-prism-wp-split-curtain',
    'ag-prism-wp-hole-css',
  ].forEach((id) => {
    try { document.getElementById?.(id)?.remove?.(); } catch {}
  });
  try {
    ['data-ag-prism-wp-hidden', 'data-ag-wp-cutout-clear', 'data-ag-wp-cutout-bar'].forEach((a) => {
      document.querySelectorAll?.('[' + a + ']')?.forEach?.((el) => { el.removeAttribute?.(a); });
    });
  } catch {}
  try {
    const slot = document.querySelector?.('[data-testid="prism-wallpaper-slot"]');
    if (slot) {
      try { slot.__agPrismWpUiHandle?.destroy?.(); } catch {}
      slot.__agPrismWpUiHandle = null;
      while (slot.firstChild) slot.removeChild(slot.firstChild);
    }
  } catch {}
  try {
    const de = document.documentElement;
    if (de) {
      [
        'data-ag-prism-wallpaper',
        'data-ag-prism-wallpaper-hole',
        'data-ag-prism-wp-peek',
        'data-ag-prism-wp-split',
        'data-ag-prism-wp-rim',
        'data-ag-prism-wp-stage',
        'data-ag-prism-wp-scene',
        'data-ag-prism-wp-narrow',
        'data-ag-prism-wp-grain',
        'data-ag-prism-wp-breath',
        'data-ag-prism-wp-ap-right',
        'data-ag-prism-wp-ap-side',
        'data-ag-prism-wp-brand',
        'data-ag-prism-wp-amb',
        'data-ag-prism-wp-curated',
        'data-ag-wp-live',
        'data-ag-wp-video-blur',
        'data-ag-dock-open',
      ].forEach((a) => de.removeAttribute?.(a));
      if (de.attributes && typeof de.attributes.length === 'number') {
        Array.from(de.attributes).forEach((attr) => {
          if (attr && typeof attr.name === 'string' && (attr.name.startsWith('data-ag-prism-wp-') || attr.name.startsWith('data-ag-wp-'))) {
            de.removeAttribute?.(attr.name);
          }
        });
      }
      if (de.style && typeof de.style.removeProperty === 'function') {
        [
          '--ag-prism-wp-opacity',
          '--ag-prism-wp-media-opacity',
          '--ag-prism-wp-blur',
          '--ag-prism-wp-filter',
          '--ag-prism-wp-blur-pad',
          '--ag-prism-wp-dim',
          '--ag-prism-wp-fit',
          '--ag-prism-wp-scrim-rgb',
          '--ag-prism-wp-sidebar-rgb',
          '--ag-prism-wp-tint-rgb',
          '--ag-prism-wp-rim-rgb',
          '--ag-prism-wp-reading-alpha',
          '--ag-prism-wp-sidebar-alpha',
          '--ag-prism-wp-home-alpha',
          '--ag-prism-wp-shell-alpha',
          '--ag-prism-wp-split-x',
          '--ag-prism-wp-px',
          '--ag-prism-wp-py',
          '--ag-prism-wp-scale',
          '--ag-prism-wp-l0',
          '--ag-prism-wp-l1',
          '--ag-prism-wp-l2',
          '--ag-prism-wp-l3',
          '--ag-prism-wp-l4',
          '--ag-prism-wp-l0-rgb',
          '--ag-prism-wp-l1-rgb',
          '--ag-prism-wp-l2-rgb',
          '--ag-prism-wp-l3-rgb',
          '--ag-prism-wp-l4-rgb',
          '--ag-prism-wp-code-bg',
          '--ag-prism-wp-code-rgb',
          '--ag-prism-wp-code-head-rgb',
          '--ag-prism-wp-border',
          '--ag-prism-wp-border-strong',
          '--ag-prism-wp-divider',
          '--ag-prism-wp-rim-top',
          '--ag-prism-wp-shadow',
          '--ag-prism-wp-island-shadow',
          '--ag-prism-wp-surf-alpha',
          '--ag-prism-wp-comp-alpha',
          '--ag-prism-wp-code-alpha',
          '--ag-prism-wp-focal-x',
          '--ag-prism-wp-focal-y',
          '--ag-prism-wp-obj-pos',
          '--ag-prism-wp-col-left',
          '--ag-prism-wp-col-right',
          '--ag-prism-wp-col-width',
          '--ag-prism-wp-melt-bg',
          '--ag-prism-wp-sidebar-melt',
          '--ag-prism-wp-top-guard',
          '--ag-prism-wp-local-cloud',
          '--ag-prism-wp-ap-l',
          '--ag-prism-wp-ap-t',
          '--ag-prism-wp-ap-r',
          '--ag-prism-wp-ap-b',
          '--ag-prism-wp-ap-w',
          '--ag-prism-wp-ap-h',
          '--ag-prism-wp-sb-ap-t',
          '--ag-prism-wp-sb-ap-b',
          '--ag-prism-wp-sb-ap-h',
          '--ag-prism-wp-amb-rgb',
          '--ag-prism-wp-amb-top',
          '--ag-prism-wp-amb-rim',
          '--ag-prism-wp-brand-rgb',
          '--ag-prism-wp-brand-hex',
          '--ag-prism-wp-brand-fg',
          '--ag-prism-wp-brand-soft',
          '--ag-prism-wp-brand-border',
        ].forEach((p) => de.style.removeProperty(p));
        if (typeof de.style.length === 'number' && typeof de.style.item === 'function') {
          const extra = [];
          for (let i = 0; i < de.style.length; i++) {
            const k = de.style.item(i);
            if (k && (k.startsWith('--ag-prism-wp-') || k.startsWith('--ag-wp-'))) extra.push(k);
          }
          extra.forEach((p) => de.style.removeProperty(p));
        }
        ['--ag-prism-wp-opacity', '--ag-wp-prism-0-rgb', '--ag-wp-glow-0-rgb'].forEach((p) => de.style.removeProperty(p));
      }
    }
    try { document.body?.style?.removeProperty?.('--ag-prism-wp-conv-scrim'); } catch {}
    try {
      if (document.adoptedStyleSheets && typeof document.adoptedStyleSheets[Symbol.iterator] === 'function') {
        document.adoptedStyleSheets = Array.from(document.adoptedStyleSheets).filter((s) => !s || !s.__agWpSheet);
      }
    } catch {}
  } catch {}
  [
    '__agPrismWallpaper',
    '__agPrismWallpaperFactory',
    '__agPrismWallpaperRuntime',
    '__agPrismWallpaperRuntimeFactory',
    '__agPrismWallpaperSettingsUi',
    '__agPrismWallpaperSettingsI18n',
    '__agPrismWpSettingsI18n',
    '__prismMountWallpaperUi',
    '__agPrismWallpaperBridge',
    '__agPrismWallpaperResolve',
    '__agPrismWallpaperProcedural',
    '__agPrismWallpaperOpticsColor',
    '__agPrismWallpaperOpticsDna',
    '__agPrismWallpaperOpticsTokens',
    '__agPrismWallpaperOpticsCss',
    '__agPrismWallpaperOpticsLayout',
    '__agPrismWallpaperLivingStage',
    '__agPrismWallpaperHomePlaque',
    '__agPrismWallpaperHud',
    '__agPrismWallpaperHudFactory',
    '__agPrismWallpaperHudI18n',
    '__agPrismWallpaperHudStyles',
  ].forEach((k) => {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  });
  try {
    for (const k of Object.keys(window)) {
      if ((k.startsWith('__agPrismWallpaper') || k.startsWith('__agPrismWp')) && k !== '__agPrismWallpaperCall') {
        try { delete window[k]; } catch {}
        try { delete globalThis[k]; } catch {}
      }
    }
  } catch {}
  return { ok: true, status: 'off' };
})()`;

const TELEMETRY_REMOVE_EXPRESSION = `(() => {
  try { (window.__agPrism || window.__agClaudeStyle)?.detachTelemetry?.(); } catch {}
  try { (window.__agCsPulseBridgeInst || globalThis.__agCsPulseBridgeInst)?.destroy?.(); } catch {}
  try { (window.__agPrismTelemetry || globalThis.__agPrismTelemetry)?.destroy?.(); } catch {}
  ${buildExternalPulseShadowCleanupSnippet({ includePrismHostAttrs: true, fallbackSelector: '[data-ag-prism-fallback="1"],style[data-pv-static="1"]', wrapTry: true })}
  ${buildHiddenExternalRestoreSnippet({ camelFallback: true, wrapTry: true })}
  for (const k of ['__agPrismTelemetry','__agVialCore','__agPrismCapsuleSkin','__agCsSideQuestionCid','__agPrismSqStoreRef','__agCsPulseVialBridge','__agCsPulseBridgeInst','__agPrismMetricsBridge','__agCsPulseCardLayout','__agCsTelemetrySpeedCard', '__agPrismRendererRpc', '__agPrismLazyQuota', '__agPrismMetricsLast', '__agPrismMetricsInflight']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }
  for (const r of [window, globalThis]) {
    try {
      const extB = r?.__agPulseExternalBridge;
      if (extB !== undefined && (typeof extB !== 'function' || extB.__agPrismOwned === 1)) {
        delete r.__agPulseExternalBridge;
      }
    } catch {}
  }
  try {
    const extActive = Boolean(typeof window !== 'undefined' && window && (window.__agPulseDispose || (window.agPulseHost && !window.agPulseHost.__prismFallback)));
    if (typeof window !== 'undefined' && window && !extActive && window.__agPulseInlineInstalled === true) {
      window.__agPulseInlineInstalled = false;
    }
  } catch {}
  return { ok: true, status: 'off' };
})()`;

const EFFORT_SLIDER_REMOVE_EXPRESSION = `(() => {
  try { (window.__agPrismEffortSlider || globalThis.__agPrismEffortSlider)?.destroy?.(); } catch {}
  try {
    if (window.__agCodexEffortSliderInstance && window.__agCodexEffortSliderInstance.__prismOwned) {
      try { window.__agCodexEffortSliderInstance.stop?.(); } catch {}
      delete window.__agCodexEffortSliderInstance;
    }
  } catch {}
  try { document.querySelector?.('#ag-codex-effort-slider-styles[data-ag-prism-slider="1"]')?.remove?.(); } catch {}
  try { document.getElementById?.('ag-prism-effort-slider-hide')?.remove?.(); } catch {}
  try { document.documentElement?.removeAttribute?.('data-ces-slider-ready'); } catch {}
  for (const k of ['__agCrystalPrismCore','__agOrchCrystalPanel','__agEffortSliderI18n','__agPrismModelSync','__agPrismEffortSlider','AntigravityCodexEffortSlider','__agCodexEffortSliderDisableAutoBoot']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }
  return { ok: true, status: 'off' };
})()`;

const CONTEXT_MENU_REMOVE_EXPRESSION = `(() => {
  try { (window.__agPrismContextMenu || globalThis.__agPrismContextMenu)?.destroy?.(); } catch {}
  try { (window.__agPrismContextMenuTurnBar || globalThis.__agPrismContextMenuTurnBar)?.destroy?.(); } catch {}
  try { document.getElementById?.('ag-prism-ctx-menu-css')?.remove?.(); } catch {}
  try { document.getElementById?.('ag-prism-share-card-css')?.remove?.(); } catch {}
  try { document.querySelectorAll?.('.ag-cs-ctx-menu,.ag-cs-ctx-toast,.ag-prism-share-backdrop,[data-ag-prism-ctx-menu="1"],[data-ag-prism-turn-btn],[data-ag-prism-turn-bar="1"],.ag-prism-turn-bar-menu')?.forEach?.((n) => n.remove()); } catch {}
  try {
    const portal = document.getElementById?.('ag-prism-overlay-portal');
    if (portal && (typeof portal.childElementCount === 'number' ? portal.childElementCount === 0 : Array.isArray(portal.children) && portal.children.length === 0)) portal.remove();
  } catch {}
  for (const k of ['__agPrismContextMenu', '__agPrismContextMenuTurnBar', '__agPrismContextMenuZones', '__agPrismContextMenuShareCard', '__agPrismContextMenuShare', '__agPrismContextMenuStyles', '__agPrismContextMenuCss', '__agPrismContextMenuI18n']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }
  return { ok: true, status: 'off' };
})()`;

const CHANNEL_TEARDOWN_MAP = {
  contextGuard: require('./builders-guard.cjs').CONTEXT_GUARD_REMOVE_EXPRESSION,
  contextMenu: CONTEXT_MENU_REMOVE_EXPRESSION,
  effortSlider: EFFORT_SLIDER_REMOVE_EXPRESSION,
  telemetry: TELEMETRY_REMOVE_EXPRESSION,
  wallpaper: WALLPAPER_REMOVE_EXPRESSION,
  prismDock: 'window.__agPrismDock?.destroy?.()',
  core: 'window.__agPrismLite?.destroy?.()',
};
const REMOVE_EXPRESSION = Object.values(CHANNEL_TEARDOWN_MAP)
  .map(expr => 'try { ' + expr + '; } catch {}').join('\n');
module.exports = { CHANNEL_TEARDOWN_MAP, REMOVE_EXPRESSION };
