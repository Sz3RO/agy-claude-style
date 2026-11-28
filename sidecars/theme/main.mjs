import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSettingsStore } from '../../lib/settings.mjs';
import { startCdpHost } from '../../lib/cdp-host.mjs';
import { startSidecarUi } from '../../lib/sidecar-ui.mjs';

const ROOT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const WATCHED_FILES = [
  'package.json',
  'lib/paths.mjs',
  'lib/fonts.mjs',
  'lib/settings.mjs',
  'lib/theme-css.mjs',
  'lib/crab-assets.cjs',
  'lib/ripple-engine.cjs',
  'lib/mascot-fsm.cjs',
  'lib/caret-client.js',
  'lib/fx-client.js',
  'lib/cdp-host.mjs',
  'lib/sidecar-ui.mjs',
  'sidecars/theme/main.mjs'
].map(rel => join(ROOT_DIR, rel));

function snapshotMtimes() {
  return WATCHED_FILES.map(f => {
    try { return `${f}:${Math.trunc(statSync(f).mtimeMs)}`; } catch { return `${f}:0`; }
  }).join('|');
}

const bootStamp = snapshotMtimes();
const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const settingsStore = createSettingsStore();
const cdpHost = startCdpHost({ settingsStore });

let shuttingDown = false;
let closeUi = async () => {};
async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(watchTimer);
  try {
    await Promise.race([
      cdpHost.stop(),
      new Promise(resolve => setTimeout(resolve, 1500))
    ]);
  } catch {}
  try { await closeUi(); } catch {}
  process.exit(code);
}

try {
  closeUi = await startSidecarUi({
    version: pkg.version,
    settingsStore,
    cdpHost,
    onRestart: () => shutdown(0)
  });
} catch (err) {
  try {
    await Promise.race([
      cdpHost.stop(),
      new Promise(resolve => setTimeout(resolve, 1500))
    ]);
  } catch {}
  throw err;
}

// Auto-exit on code update so Antigravity's restart_policy="always" respawns with fresh modules
const watchTimer = setInterval(() => {
  if (snapshotMtimes() !== bootStamp) {
    void shutdown(0);
  }
}, 2000);
watchTimer.unref?.();

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));
