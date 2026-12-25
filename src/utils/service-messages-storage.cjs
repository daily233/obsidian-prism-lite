// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
'use strict';
function getStorageMessage(key, lang) {
  const zh = /^zh/i.test(lang);
  if (key === 'waitingMainWindow') return zh ? '等待主窗口' : 'Waiting for main window';
  return zh ? '暂时无法读取上下文' : 'Context metrics unavailable';
}
module.exports = { getStorageMessage };
