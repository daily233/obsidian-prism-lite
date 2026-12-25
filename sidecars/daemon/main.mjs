// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { defaultCdp as cdp, DEFAULT_ROOT_DIR, METRICS_BINDING, discoverActivePort,
  isPluginEnabledInHostConfig } from '../../src/daemon/constants.mjs';
import { PidLockManager, parseArgs } from '../../src/daemon/pid-lock.mjs';
import { TelemetrySubsystem } from '../../src/daemon/telemetry-subsystem.mjs';
import { buildMetricsBindingReply } from '../../src/daemon/metrics-delta.mjs';

const args = parseArgs(process.argv);
const sessions = new Map();
const lock = new PidLockManager({ pidFile: cdp.PID_FILE, ownerToken: randomUUID(), getCdp: () => cdp });
const telemetry = new TelemetrySubsystem({
  rootDir: DEFAULT_ROOT_DIR, overridePort: args.port, getCdp: () => cdp, getSessions: () => sessions,
});
let config, bundles, revision = 0, stopping = false;
const report = err => console.error('Prism Lite:', cdp.redactSensitiveUrl(String(err.message)).slice(0, 250));

async function handleBinding(entry, { name, payload, executionContextId }) {
  if (!entry.contextId || !entry.active || stopping || entry.session.closed || executionContextId !== entry.contextId ||
      typeof payload !== 'string' || payload.length > (name === METRICS_BINDING ? 4096 : 4200100)) return;
  const data = JSON.parse(payload);
  if (name === '__agPrismSetting') {
    if (data.uninstall === entry.nonce) {
      const script = path.join(DEFAULT_ROOT_DIR, 'tools/install-plugin.cjs');
      const child = spawn(process.execPath, [script, '--uninstall', ...(args.port ? ['--cdp-port', String(args.port)] : [])], {
        detached: true, stdio: 'ignore', cwd: path.dirname(DEFAULT_ROOT_DIR),
      });
      child.on('error', report);
      child.once('spawn', () => { stopping = true; child.unref(); });
    } else {
      cdp.updateSetting(data.key, data.value);
      revision++;
    }
    return;
  }
  if (name !== METRICS_BINDING || !Number.isSafeInteger(data.id) || telemetry.isDisabled(config)) return;
  const generation = entry.sidebarDocument;
  telemetry.beginActivity();
  let result;
  try {
    const collect = await telemetry.ensureMetricsCollector(entry);
    result = buildMetricsBindingReply(await collect(data.input || {}), data.input);
  } catch {
    result = { connection: 'offline', speed: null, groups: [] };
  } finally { telemetry.endActivity(); }
  if (generation !== entry.sidebarDocument || entry.session.closed) return;
  await entry.session.send('Runtime.evaluate', {
    contextId: executionContextId,
    expression: 'window.__agPrismMetricsResolve?.(' + data.id + ',' + JSON.stringify(result) + ')',
  });
}

async function connect(page) {
  const session = await cdp.CdpSession.connect(page.webSocketDebuggerUrl);
  const entry = { session, pageId: page.id, url: page.url, title: page.title,
    sidebarDocument: 0, revision: -1, nonce: randomUUID() };
  try {
    const { frameTree } = await session.send('Page.getFrameTree');
    session.on('Runtime.executionContextCreated', ({ context }) => {
      if (context.auxData?.isDefault && context.auxData.frameId === frameTree.frame.id) {
        entry.active = false;
        entry.contextId = context.id;
        entry.sidebarDocument++;
        entry.revision = -1;
        entry._usageScopeVerified = false;
        telemetry.disposeEntryMetrics(entry);
      }
    });
    session.on('Runtime.bindingCalled', event => handleBinding(entry, event).catch(report));
    await session.send('Runtime.enable');
    for (const name of [METRICS_BINDING, '__agPrismSetting']) await session.send('Runtime.addBinding', { name });
    sessions.set(page.id, entry);
    return entry;
  } catch (err) { session.close(); throw err; }
}

async function refresh(page) {
  let entry = sessions.get(page.id);
  if (!entry || entry.session.closed) entry = await connect(page);
  const { session } = entry;
  if (!entry.contextId) return;
  if (entry.revision === revision && await session.evaluate('!!window.__agPrismLite && !!document.getElementById("prism-lite")')) return;
  const generation = entry.sidebarDocument;
  const target = revision;
  await session.evaluate(cdp.REMOVE_EXPRESSION);
  bundles ||= cdp.buildChannels(config);
  for (const { id, expression } of bundles) {
    if (generation !== entry.sidebarDocument || stopping) return;
    const code = id === 'prismDock' ? expression.replace('__LITE_UNINSTALL_NONCE__', entry.nonce) : expression;
    const result = await session.evaluate(code, false, 10000);
    if (id === 'core') {
      entry.active = result === true;
      if (!entry.active) return;
    }
    if (result?.ok === false) throw new Error(id + ': ' + result.status);
  }
  entry.revision = target;
}
function forget(entry) {
  telemetry.disposeEntryMetrics(entry);
  entry.session.close();
  sessions.delete(entry.pageId);
}
async function tick() {
  const port = discoverActivePort(args.port);
  if (!port) return;
  const pages = await cdp.listPages(port);
  for (const entry of sessions.values()) {
    if (!pages.some(page => page.id === entry.pageId && page.url === entry.url) || entry.session.closed) forget(entry);
  }
  if (!config || loadedRevision !== revision) {
    config = cdp.readConfig();
    bundles = null;
    loadedRevision = revision;
  }
  await Promise.all(pages.map(page => refresh(page).catch(report)));
  telemetry.releaseIdle();
}
let loadedRevision = -1;
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => { stopping = true; });
lock.claimOwnership();
try {
  while (!stopping && lock.isCurrentOwner() && isPluginEnabledInHostConfig()) {
    await tick().catch(report);
    if (stopping) break;
    await sleep(1500);
  }
} finally {
  await Promise.all([...sessions.values()].map(async entry => {
    await entry.session.evaluate(cdp.REMOVE_EXPRESSION + '\ndelete window.__prismLiteOpen;').catch(report);
    for (const name of [METRICS_BINDING, '__agPrismSetting']) {
      await entry.session.send('Runtime.removeBinding', { name }).catch(report);
    }
    forget(entry);
  }));
  telemetry.releaseIdle(true);
  lock.releaseOwnership();
}
