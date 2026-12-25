// Modified for Lite Edition, 2026-12-25. Upstream: RMvdesi/obsidian-prism.
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = __dirname;
const PID_FILE = path.join(ROOT_DIR, '.daemon.pid');

const fsSafe = require('./src/utils/fs-safe.cjs');
const schema = require('./src/config/schema.cjs');
const transport = require('./src/cdp/transport.cjs');
const shortcutFlags = require('./src/platform/shortcut-flags.cjs');
const { createProcessProbe } = require('./src/platform/process-probe.cjs');
const winLnk = require('./src/platform/win-lnk.cjs');
const linuxDesktop = require('./src/platform/linux-desktop.cjs');
const shortcutGuard = require('./src/platform/shortcut-guard.cjs');
const { createLocaleDialog } = require('./src/platform/locale-dialog.cjs');
const { createHostRelaunch } = require('./src/platform/host-relaunch.cjs');
const { createRelaunchHelper } = require('./src/platform/relaunch-helper.cjs');
const { minifyCss } = require('./src/compiler/css-pack.cjs');
const { minifyGlsl } = require('./src/compiler/glsl-minifier.cjs');
const { minifyJs } = require('./src/compiler/js-string-pool.cjs');
const teardown = require('./src/channels/teardown.cjs');
const PLUGIN_VERSION = fsSafe.readPkgVersionSafe(ROOT_DIR);
const processProbe = createProcessProbe({ rootDir: ROOT_DIR, portFile: fsSafe.PORT_FILE });
const localeDialog = createLocaleDialog();
const hostRelaunch = createHostRelaunch({ rootDir: ROOT_DIR });
const relaunchHelper = createRelaunchHelper({
  rootDir: ROOT_DIR,
  collectKnownPrismDaemonPids: hostRelaunch.collectKnownPrismDaemonPids,
});

const CONFIG_FILE = path.join(ROOT_DIR, 'config.json');
const { writeFileAtomicSync } = require('./src/utils/fs-atomic.cjs');
function readConfig() {
  const data = fs.existsSync(CONFIG_FILE)
    ? JSON.parse(fsSafe.readBoundedRegularFileSync(CONFIG_FILE, 5000000).toString().replace(/^\uFEFF/, '')) : {};
  const language = /^zh/i.test(localeDialog.detectSystemUiLocale()) ? 'zh' : 'en';
  return schema.reconcileConfigAliases({ ...data, language });
}
function updateSetting(key, value) {
  if (!schema.validateConfigEntry(key, value)) throw new Error('Invalid Lite setting');
  const data = fs.existsSync(CONFIG_FILE)
    ? JSON.parse(fsSafe.readBoundedRegularFileSync(CONFIG_FILE, 5000000).toString().replace(/^\uFEFF/, '')) : {};
  if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('Invalid config');
  writeFileAtomicSync(CONFIG_FILE, JSON.stringify({ ...data, [key]: value }, null, 2));
}
module.exports = {
  PLUGIN_VERSION, CONFIG_FILE, readConfig, updateSetting,
  ...schema, ...teardown,
  ...require('./src/channels/registry.cjs').createChannelRegistry(ROOT_DIR, readConfig),
  SYNC_SUBDIRS: ['assets', 'src', 'sidecars', 'vendor'],
  SYNC_ROOT_FILES: ['cdp.js','inject.js','remove.js','tools/install-plugin.cjs','config.example.json',
    'usage-core.js','vial-core.js','pulse-vial-bridge.js','context-menu-btw.js','crystal-prism-core.js',
    'plugin.json','package.json','README.md','LICENSE','NOTICE','THIRD_PARTY_NOTICES.md'],
  PORT_FILE: fsSafe.PORT_FILE,
  PID_FILE,
  isEligibleTarget: transport.isEligibleTarget,
  isSwarmSidecarUrl: transport.isSwarmSidecarUrl,
  redactSensitiveUrl: transport.redactSensitiveUrl,
  readPidFromLockFile: processProbe.readPidFromLockFile,
  parseWindowsTasklistCsv: processProbe.parseWindowsTasklistCsv,
  inspectProcessSync: processProbe.inspectProcessSync,
  matchesExpectedDaemonSignature: processProbe.matchesExpectedDaemonSignature,
  isExpectedDaemonProcess: processProbe.isExpectedDaemonProcess,
  CDP_OPT_IN_SWITCH: shortcutFlags.CDP_OPT_IN_SWITCH,
  LNK_MAX_FILE_BYTES: winLnk.LNK_MAX_FILE_BYTES,
  APP_STORAGE_MAX_BYTES: relaunchHelper.APP_STORAGE_MAX_BYTES,
  assertSafeRegularFileSync: fsSafe.assertSafeRegularFileSync,
  parseWindowsLnkBuffer: winLnk.parseWindowsLnkBuffer,
  updateWindowsLnkArguments: winLnk.updateWindowsLnkArguments,
  readWindowsLnkFileSync: winLnk.readWindowsLnkFileSync,
  writeWindowsLnkArgumentsSync: winLnk.writeWindowsLnkArgumentsSync,
  getDefaultWindowsShortcutDirs: winLnk.getDefaultWindowsShortcutDirs,
  collectWindowsLnkFilesSync: winLnk.collectWindowsLnkFilesSync,
  runWindowsShortcutAdapter: winLnk.runWindowsShortcutAdapter,
  runWindowsShortcutAdapterAsync: winLnk.runWindowsShortcutAdapterAsync,
  resolveWindowsDetachedNodeRuntime: hostRelaunch.resolveWindowsDetachedNodeRuntime,
  probeLoopbackCdpVersionAsync: hostRelaunch.probeLoopbackCdpVersionAsync,
  probeLoopbackCdpVersionSync: hostRelaunch.probeLoopbackCdpVersionSync,
  buildWindowsHostCandidatesFromTasklist: hostRelaunch.buildWindowsHostCandidatesFromTasklist,
  getAntigravityAppStoragePath: relaunchHelper.getAntigravityAppStoragePath,
  suspendAntigravityRunInBackground: relaunchHelper.suspendAntigravityRunInBackground,
  restoreAntigravityRunInBackground: relaunchHelper.restoreAntigravityRunInBackground,
  requestLoopbackCdpBrowserClose: relaunchHelper.requestLoopbackCdpBrowserClose,
  isWindowsAntigravityHostAliveSync: relaunchHelper.isWindowsAntigravityHostAliveSync,
  runWindowsDetachedRelaunchTask: relaunchHelper.runWindowsDetachedRelaunchTask,
  IS_LINUX: fsSafe.IS_LINUX,
  LINUX_DESKTOP_SHADOW_MARKER: linuxDesktop.LINUX_DESKTOP_SHADOW_MARKER,
  LINUX_GOMEMLIMIT_LINE_RE: linuxDesktop.LINUX_GOMEMLIMIT_LINE_RE,
  hasRemoteDebuggingPortSwitch: shortcutFlags.hasRemoteDebuggingPortSwitch,
  hasRemoteDebuggingPipeSwitch: shortcutFlags.hasRemoteDebuggingPipeSwitch,
  extractRemoteDebuggingPort: shortcutFlags.extractRemoteDebuggingPort,
  appendCdpFlagToArguments: shortcutFlags.appendCdpFlagToArguments,
  stripCdpFlagFromArguments: shortcutFlags.stripCdpFlagFromArguments,
  isAntigravityShortcutTarget: shortcutFlags.isAntigravityShortcutTarget,
  isAntigravityLinuxTarget: shortcutFlags.isAntigravityLinuxTarget,
  isMainAntigravityProcessSignature: shortcutFlags.isMainAntigravityProcessSignature,
  tokenizeDesktopExec: linuxDesktop.tokenizeDesktopExec,
  extractDesktopExecTarget: linuxDesktop.extractDesktopExecTarget,
  patchDesktopExecLine: linuxDesktop.patchDesktopExecLine,
  stripDesktopExecLine: linuxDesktop.stripDesktopExecLine,
  readDesktopShadowMarker: linuxDesktop.readDesktopShadowMarker,
  isManagedPrismDesktopContent: linuxDesktop.isManagedPrismDesktopContent,
  patchDesktopEntryContent: linuxDesktop.patchDesktopEntryContent,
  stripDesktopEntryContent: linuxDesktop.stripDesktopEntryContent,
  getDefaultLinuxDesktopDirs: linuxDesktop.getDefaultLinuxDesktopDirs,
  ensureLinuxDesktopShortcutsCdpFlag: linuxDesktop.ensureLinuxDesktopShortcutsCdpFlag,
  restoreLinuxDesktopShortcutsCdpFlag: linuxDesktop.restoreLinuxDesktopShortcutsCdpFlag,
  readLinuxGoMemLimitFromEnvD: linuxDesktop.readLinuxGoMemLimitFromEnvD,
  ensureAntigravityShortcutsCdpFlag: shortcutGuard.ensureAntigravityShortcutsCdpFlag,
  ensureAntigravityShortcutsCdpFlagAsync: shortcutGuard.ensureAntigravityShortcutsCdpFlagAsync,
  restoreAntigravityShortcutsCdpFlag: shortcutGuard.restoreAntigravityShortcutsCdpFlag,
  extractPosixCommandExecutable: hostRelaunch.extractPosixCommandExecutable,
  parseAppImageFromProcEnviron: hostRelaunch.parseAppImageFromProcEnviron,
  parsePosixPsHostCandidates: hostRelaunch.parsePosixPsHostCandidates,
  detectRunningAntigravityHostSync: hostRelaunch.detectRunningAntigravityHostSync,
  detectRunningAntigravityHost: hostRelaunch.detectRunningAntigravityHost,
  getRelaunchPromptStatePaths: hostRelaunch.getRelaunchPromptStatePaths,
  hasRelaunchBeenPromptedForHost: hostRelaunch.hasRelaunchBeenPromptedForHost,
  recordRelaunchPromptState: hostRelaunch.recordRelaunchPromptState,
  promptUserForHostRelaunch: localeDialog.promptUserForHostRelaunch,
  executeHostRelaunchSequence: localeDialog.executeHostRelaunchSequence,
  normalizeMacAppBundlePath: relaunchHelper.normalizeMacAppBundlePath,
  MAC_DETACHED_RELAUNCH_SH: relaunchHelper.MAC_DETACHED_RELAUNCH_SH,
  LINUX_DETACHED_RELAUNCH_SH: relaunchHelper.LINUX_DETACHED_RELAUNCH_SH,
  spawnDetachedHostRelaunchHelper: relaunchHelper.spawnDetachedHostRelaunchHelper,
  readPort: processProbe.readPort,
  listPages: transport.listPages,
  listSwarmTargets: transport.listSwarmTargets,
  getBrowserWsUrl: transport.getBrowserWsUrl,
  CdpSession: transport.CdpSession,
  minifyCss,
  minifyGlsl,
  minifyJs,
};
