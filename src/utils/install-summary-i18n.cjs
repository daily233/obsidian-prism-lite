// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
'use strict';
function formatInstallSelfCheckSummaryLocalized(res, opts = {}) {
  const zh = /^zh/i.test(opts.lang || Intl.DateTimeFormat().resolvedOptions().locale);
  const restart = res?.selfCheck?.needsHostRelaunch;
  const status = res?.ok ? (zh ? '安装完成' : 'Installed') : (zh ? '请检查安装状态' : 'Check installation');
  const hint = restart ? (zh ? '请完全退出并重新启动 Antigravity。' : 'Quit and reopen Antigravity.') : '';
  return ['Obsidian Prism Lite', status, res?.targetDir || opts.defaultTargetDir, hint].filter(Boolean).join('\n');
}
module.exports = { formatInstallSelfCheckSummaryLocalized };
