// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
// The local bindings must remain connected for metrics and settings.
import('./sidecars/daemon/main.mjs').catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});
