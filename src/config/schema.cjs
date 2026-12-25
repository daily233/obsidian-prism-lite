// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
'use strict';
const DEFAULT_CONFIG = Object.freeze({
  "wallpaper": "off",
  "opacity": 40,
  "image": "",
  "telemetryModule": "on",
  "contextGuard": "off",
  "compactThreshold": "80",
  "contextMenu": "on",
  "effortSliderModule": "on"
});
function validateConfigEntry(key, value) {
  if (!Object.hasOwn(DEFAULT_CONFIG, key)) return false;
  if (key === 'compactThreshold') return ['75','80','85','90'].includes(value);
  if (key === 'opacity') return Number.isInteger(value) && value >= 5 && value <= 95;
  if (key === 'image') return typeof value === 'string' && value.length <= 4200000 &&
    (!value || /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value));
  return value === 'on' || value === 'off';
}
function reconcileConfigAliases(input) {
  const config = { ...DEFAULT_CONFIG };
  for (const key of Object.keys(config)) {
    if (validateConfigEntry(key, input?.[key])) config[key] = input[key];
  }
  config.language = input?.language === 'zh' ? 'zh' : 'en';
  config.telemetryMetrics = 'context,cache';
  return config;
}
module.exports = { DEFAULT_CONFIG, validateConfigEntry, reconcileConfigAliases };
