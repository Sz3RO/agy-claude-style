#!/usr/bin/env node
/**
 * Standalone CDP Doctor & Launcher Helper for agy-claude-style.
 * Helps users who do NOT install agy-powertools inspect or enable
 * Google Antigravity's local Chrome DevTools Protocol (--remote-debugging-port)
 * without ever modifying app.asar or application binaries.
 *
 * Usage:
 *   node scripts/cdp-doctor.mjs check
 *   node scripts/cdp-doctor.mjs launch-cmd [--port 9222]
 *   node scripts/cdp-doctor.mjs patch-shortcut [--port 9222] [--apply]
 *   node scripts/cdp-doctor.mjs launch [--port 9222] --confirm
 */

import { existsSync, readFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { devToolsPortFile } from '../lib/paths.mjs';

export const DEFAULT_CDP_PORT = 9222;

export function normalizePort(raw, fallback = DEFAULT_CDP_PORT) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1024 || n > 65535) return fallback;
  return n;
}

export function parseDevToolsPortFile(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) return null;
  const lines = rawText.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const port = Number(lines[0]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { port, wsPath: lines[1] || '' };
}

export function appendDebugPortToArgs(existingArgs = '', port = DEFAULT_CDP_PORT) {
  const safePort = normalizePort(port);
  const cleaned = String(existingArgs || '')
    .replace(/(?:^|\s)--remote-debugging-port(?:=\d+|\s+\d+)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const flag = `--remote-debugging-port=${safePort}`;
  return cleaned ? `${cleaned} ${flag}` : flag;
}

export function detectPlatformPaths({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  const portFile = devToolsPortFile({ platform, env, home });
  if (platform === 'win32') {
    const localAppData = env.LOCALAPPDATA || join(home, 'AppData', 'Local');
    const appData = env.APPDATA || join(home, 'AppData', 'Roaming');
    const programFiles = env.ProgramFiles || 'C:\\Program Files';
    return {
      platform,
      portFile,
      executableCandidates: [
        join(localAppData, 'Programs', 'Antigravity', 'Antigravity.exe'),
        join(localAppData, 'Antigravity', 'Antigravity.exe'),
        join(programFiles, 'Antigravity', 'Antigravity.exe')
      ],
      shortcutCandidates: [
        join(home, 'Desktop', 'Antigravity.lnk'),
        join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Antigravity.lnk'),
        join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Antigravity', 'Antigravity.lnk')
      ]
    };
  }
  if (platform === 'darwin') {
    return {
      platform,
      portFile,
      executableCandidates: [
        '/Applications/Antigravity.app/Contents/MacOS/Antigravity',
        join(home, 'Applications', 'Antigravity.app', 'Contents', 'MacOS', 'Antigravity')
      ],
      shortcutCandidates: []
    };
  }
  return {
    platform,
    portFile,
    executableCandidates: [
      '/usr/bin/antigravity',
      '/usr/local/bin/antigravity',
      '/opt/Antigravity/antigravity',
      join(home, '.local', 'bin', 'antigravity')
    ],
    shortcutCandidates: [
      join(home, '.local', 'share', 'applications', 'antigravity.desktop')
    ]
  };
}

export function buildLaunchCommand({ platform = process.platform, executablePath = '', port = DEFAULT_CDP_PORT } = {}) {
  const safePort = normalizePort(port);
  if (platform === 'win32') {
    const exe = executablePath || '%LOCALAPPDATA%\\Programs\\Antigravity\\Antigravity.exe';
    return `"${exe}" --remote-debugging-port=${safePort}`;
  }
  if (platform === 'darwin') {
    if (executablePath && executablePath.endsWith('.app')) {
      return `open -a "${executablePath}" --args --remote-debugging-port=${safePort}`;
    }
    return `open -a "Antigravity" --args --remote-debugging-port=${safePort}`;
  }
  const bin = executablePath || 'antigravity';
  return `"${bin}" --remote-debugging-port=${safePort}`;
}

export async function probeCdpEndpoint(port, fetchImpl = globalThis.fetch) {
  const safePort = Number(port);
  if (!Number.isInteger(safePort) || safePort < 1 || safePort > 65535) {
    return { reachable: false, targetCount: 0, error: 'Invalid port' };
  }
  try {
    const res = await fetchImpl(`http://127.0.0.1:${safePort}/json/list`, {
      signal: AbortSignal.timeout(2500)
    });
    if (!res.ok) return { reachable: false, targetCount: 0, error: `HTTP ${res.status}` };
    const list = await res.json();
    const pages = Array.isArray(list) ? list.filter(t => t.type === 'page') : [];
    return { reachable: true, targetCount: pages.length, error: '' };
  } catch (err) {
    return { reachable: false, targetCount: 0, error: err?.message || String(err) };
  }
}

export async function diagnoseCdp({
  platform = process.platform,
  env = process.env,
  home = homedir(),
  port = DEFAULT_CDP_PORT,
  fetchImpl = globalThis.fetch,
  existsFn = existsSync,
  readFileFn = readFileSync
} = {}) {
  const paths = detectPlatformPaths({ platform, env, home });
  const executable = paths.executableCandidates.find(p => existsFn(p)) || '';
  const shortcuts = paths.shortcutCandidates.filter(p => existsFn(p));

  let portInfo = null;
  let portFileError = '';
  try {
    if (existsFn(paths.portFile)) {
      portInfo = parseDevToolsPortFile(readFileFn(paths.portFile, 'utf8'));
      if (!portInfo) portFileError = 'DevToolsActivePort exists but could not be parsed';
    } else {
      portFileError = 'DevToolsActivePort not found (Antigravity may be running without --remote-debugging-port)';
    }
  } catch (err) {
    portFileError = err?.message || String(err);
  }

  const probePort = portInfo?.port || normalizePort(port);
  const probe = await probeCdpEndpoint(probePort, fetchImpl);
  return {
    platform,
    portFile: paths.portFile,
    portFromFile: portInfo?.port || null,
    portFileError,
    probePort,
    cdpReachable: probe.reachable,
    pageCount: probe.targetCount,
    probeError: probe.error,
    executable,
    shortcuts,
    launchCommand: buildLaunchCommand({ platform, executablePath: executable, port: normalizePort(port) })
  };
}

function patchWindowsShortcuts(shortcuts, port, apply) {
  const safePort = normalizePort(port);
  const results = [];
  for (const lnk of shortcuts) {
    const psRead = `$sh = New-Object -ComObject WScript.Shell; $sc = $sh.CreateShortcut(${JSON.stringify(lnk)}); Write-Output $sc.Arguments`;
    const currentArgs = execFileSync('powershell', ['-NoProfile', '-Command', psRead], { encoding: 'utf8' }).trim();
    const nextArgs = appendDebugPortToArgs(currentArgs, safePort);
    if (apply && nextArgs !== currentArgs) {
      const psWrite = `$sh = New-Object -ComObject WScript.Shell; $sc = $sh.CreateShortcut(${JSON.stringify(lnk)}); $sc.Arguments = ${JSON.stringify(nextArgs)}; $sc.Save()`;
      execFileSync('powershell', ['-NoProfile', '-Command', psWrite], { encoding: 'utf8' });
    }
    results.push({ shortcut: lnk, before: currentArgs, after: nextArgs, changed: nextArgs !== currentArgs, applied: Boolean(apply) });
  }
  return results;
}

function parseCliArgs(argv) {
  const cmd = argv[0] && !argv[0].startsWith('-') ? argv[0] : 'check';
  let port = DEFAULT_CDP_PORT;
  let apply = false;
  let confirm = false;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--port' && argv[i + 1]) {
      port = normalizePort(argv[i + 1]);
      i++;
    } else if (argv[i].startsWith('--port=')) {
      port = normalizePort(argv[i].slice('--port='.length));
    } else if (argv[i] === '--apply') {
      apply = true;
    } else if (argv[i] === '--confirm') {
      confirm = true;
    } else if (argv[i] === '--json') {
      json = true;
    }
  }
  return { cmd, port, apply, confirm, json };
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const diag = await diagnoseCdp({ port: opts.port });

  if (opts.cmd === 'launch-cmd') {
    console.log(diag.launchCommand);
    return;
  }

  if (opts.cmd === 'patch-shortcut') {
    if (process.platform !== 'win32') {
      console.log('Shortcut patching is Windows-only. On macOS/Linux, launch with:');
      console.log(' ', diag.launchCommand);
      return;
    }
    if (!diag.shortcuts.length) {
      console.log('No Antigravity .lnk shortcuts found on Desktop or Start Menu.');
      console.log('Manual launch command:', diag.launchCommand);
      return;
    }
    const res = patchWindowsShortcuts(diag.shortcuts, opts.port, opts.apply);
    for (const r of res) {
      console.log(`${r.applied ? '[APPLIED]' : '[DRY-RUN]'} ${r.shortcut}`);
      console.log(`  before: ${r.before || '(empty)'}`);
      console.log(`  after : ${r.after}`);
    }
    if (!opts.apply) {
      console.log('\nRe-run with --apply to save these shortcut changes.');
    }
    return;
  }

  if (opts.cmd === 'launch') {
    if (!opts.confirm) {
      console.log('Dry-run: pass --confirm to launch Antigravity with remote debugging enabled.');
      console.log('Command:', diag.launchCommand);
      return;
    }
    if (!diag.executable) {
      console.error('Could not locate Antigravity executable automatically. Run manually:');
      console.error(' ', diag.launchCommand);
      process.exitCode = 1;
      return;
    }
    const child = spawn(diag.executable, [`--remote-debugging-port=${opts.port}`], {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
    console.log(`Launched Antigravity with --remote-debugging-port=${opts.port}`);
    return;
  }

  if (opts.json) {
    console.log(JSON.stringify(diag, null, 2));
    return;
  }

  console.log('=== agy-claude-style CDP Doctor ===');
  console.log(`Platform          : ${diag.platform}`);
  console.log(`DevToolsPort File : ${diag.portFile}`);
  console.log(`Port From File    : ${diag.portFromFile ?? 'none'}${diag.portFileError ? ` (${diag.portFileError})` : ''}`);
  console.log(`CDP Endpoint      : http://127.0.0.1:${diag.probePort}/json/list -> ${diag.cdpReachable ? `OK (${diag.pageCount} pages)` : `UNREACHABLE (${diag.probeError})`}`);
  console.log(`Executable Found  : ${diag.executable || '(not auto-detected)'}`);
  if (diag.shortcuts.length) {
    console.log(`Shortcuts Found   : ${diag.shortcuts.join(', ')}`);
  }
  if (!diag.cdpReachable) {
    console.log('\nNext step (for users without agy-powertools):');
    console.log(`  1. Close Antigravity completely, then launch with:\n     ${diag.launchCommand}`);
    if (diag.platform === 'win32' && diag.shortcuts.length) {
      console.log('  2. Or persist on your Windows shortcut (preview first, then add --apply):');
      console.log(`     node scripts/cdp-doctor.mjs patch-shortcut --port ${opts.port}`);
    }
    process.exitCode = 2;
  } else {
    console.log('\nStatus: READY — agy-claude-style sidecar can connect to Antigravity.');
  }
}

const isEntrypoint = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isEntrypoint) {
  await main();
}
