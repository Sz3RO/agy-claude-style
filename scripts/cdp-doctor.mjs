#!/usr/bin/env node
/**
 * Standalone CDP Doctor & Launcher Helper for agy-claude-style.
 * Helps users who do NOT install agy-powertools inspect or enable
 * Google Antigravity's local Chrome DevTools Protocol (--remote-debugging-port)
 * without ever modifying app.asar or application binaries.
 *
 * Usage:
 *   node scripts/cdp-doctor.mjs check [--port 9222] [--json]
 *   node scripts/cdp-doctor.mjs launch-cmd [--port 9222]
 *   node scripts/cdp-doctor.mjs patch-shortcut [--port 9222] [--apply]
 *   node scripts/cdp-doctor.mjs launch [--port 9222] --confirm
 *   node scripts/cdp-doctor.mjs --help
 */

import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { posix, resolve, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';
import { devToolsPortFile } from '../lib/paths.mjs';

export const DEFAULT_CDP_PORT = 9222;
export const VALID_COMMANDS = Object.freeze(['check', 'launch-cmd', 'patch-shortcut', 'launch']);

export const PS_READ_SHORTCUT =
  '$sh = New-Object -ComObject WScript.Shell; $sc = $sh.CreateShortcut($env:AGY_LNK); Write-Output $sc.Arguments';
export const PS_WRITE_SHORTCUT =
  '$sh = New-Object -ComObject WScript.Shell; $sc = $sh.CreateShortcut($env:AGY_LNK); $sc.Arguments = $env:AGY_ARGS; $sc.Save()';

const USAGE_TEXT = [
  'Usage: node scripts/cdp-doctor.mjs <command> [options]',
  '',
  'Commands:',
  '  check            Inspect DevToolsActivePort and probe local CDP endpoint (default)',
  '  launch-cmd       Print the OS-specific launch command with --remote-debugging-port',
  '  patch-shortcut   Windows only: preview (or --apply) adding the CDP flag to .lnk shortcuts',
  '  launch           Preview (or --confirm) launching Antigravity with remote debugging enabled',
  '',
  'Options:',
  '  --port <1024-65535>  CDP port to use (default: 9222)',
  '  --json               Output diagnostic result as JSON (check command)',
  '  --apply              Write shortcut changes (patch-shortcut command)',
  '  --confirm            Actually launch Antigravity (launch command)',
  '  -h, --help           Show this help text'
].join('\n');

export function isValidPort(raw) {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 1024 && raw <= 65535;
  }
  const str = String(raw ?? '').trim();
  if (!/^\d+$/.test(str)) return false;
  const n = Number(str);
  return Number.isInteger(n) && n >= 1024 && n <= 65535;
}

export function normalizePort(raw, fallback = DEFAULT_CDP_PORT) {
  if (!isValidPort(raw)) return fallback;
  return Number(raw);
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
    .replace(/(?:^|\s)--remote-debugging-port(?:=(?:"[^"]*"|'[^']*'|\S*)|\s+(?:"\d+"|'\d+'|\d+))/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const flag = `--remote-debugging-port=${safePort}`;
  return cleaned ? `${cleaned} ${flag}` : flag;
}

export function detectPlatformPaths({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  const portFile = devToolsPortFile({ platform, env, home });
  if (platform === 'win32') {
    const localAppData = env.LOCALAPPDATA || win32.join(home, 'AppData', 'Local');
    const appData = env.APPDATA || win32.join(home, 'AppData', 'Roaming');
    const programFiles = env.ProgramFiles || 'C:\\Program Files';
    return {
      platform,
      portFile,
      executableCandidates: [
        win32.join(localAppData, 'Programs', 'Antigravity', 'Antigravity.exe'),
        win32.join(localAppData, 'Antigravity', 'Antigravity.exe'),
        win32.join(programFiles, 'Antigravity', 'Antigravity.exe')
      ],
      shortcutCandidates: [
        win32.join(home, 'Desktop', 'Antigravity.lnk'),
        win32.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Antigravity.lnk'),
        win32.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Antigravity', 'Antigravity.lnk')
      ]
    };
  }
  if (platform === 'darwin') {
    return {
      platform,
      portFile,
      executableCandidates: [
        '/Applications/Antigravity.app/Contents/MacOS/Antigravity',
        posix.join(home, 'Applications', 'Antigravity.app', 'Contents', 'MacOS', 'Antigravity')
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
      posix.join(home, '.local', 'bin', 'antigravity')
    ],
    shortcutCandidates: [
      posix.join(home, '.local', 'share', 'applications', 'antigravity.desktop')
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
    if (executablePath) {
      if (executablePath.endsWith('.app')) {
        return `open -a "${executablePath}" --args --remote-debugging-port=${safePort}`;
      }
      const bundleMatch = executablePath.match(/^(.*\.app)\/Contents\/MacOS\/[^/]+$/);
      if (bundleMatch) {
        return `open -a "${bundleMatch[1]}" --args --remote-debugging-port=${safePort}`;
      }
      return `"${executablePath}" --remote-debugging-port=${safePort}`;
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
  probe = true,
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
  const probeResult = probe
    ? await probeCdpEndpoint(probePort, fetchImpl)
    : { reachable: false, targetCount: 0, error: '' };

  return {
    platform,
    portFile: paths.portFile,
    portFromFile: portInfo?.port || null,
    portFileError,
    probePort,
    cdpReachable: probeResult.reachable,
    pageCount: probeResult.targetCount,
    probeError: probeResult.error,
    executable,
    shortcuts,
    launchCommand: buildLaunchCommand({ platform, executablePath: executable, port: normalizePort(port) })
  };
}

export function patchWindowsShortcuts(shortcuts, port, apply, { execFileFn = execFileSync } = {}) {
  const safePort = normalizePort(port);
  const results = [];
  for (const lnk of shortcuts) {
    try {
      const currentArgs = String(
        execFileFn('powershell', ['-NoProfile', '-Command', PS_READ_SHORTCUT], {
          encoding: 'utf8',
          env: { ...process.env, AGY_LNK: lnk }
        }) || ''
      ).trim();
      const nextArgs = appendDebugPortToArgs(currentArgs, safePort);
      const changed = nextArgs !== currentArgs;
      if (apply && changed) {
        execFileFn('powershell', ['-NoProfile', '-Command', PS_WRITE_SHORTCUT], {
          encoding: 'utf8',
          env: { ...process.env, AGY_LNK: lnk, AGY_ARGS: nextArgs }
        });
      }
      results.push({
        shortcut: lnk,
        before: currentArgs,
        after: nextArgs,
        changed,
        applied: Boolean(apply && changed),
        error: ''
      });
    } catch (err) {
      results.push({
        shortcut: lnk,
        before: '',
        after: '',
        changed: false,
        applied: false,
        error: err?.stderr?.trim?.() || err?.message || String(err)
      });
    }
  }
  return results;
}

export function parseCliArgs(argv) {
  let cmd = 'check';
  let startIdx = 0;
  let port = DEFAULT_CDP_PORT;
  let apply = false;
  let confirm = false;
  let json = false;
  let help = false;
  let error = '';

  if (argv.includes('-h') || argv.includes('--help')) {
    return { cmd: 'help', port, apply, confirm, json, help: true, error: '' };
  }

  if (argv[0] && !argv[0].startsWith('-')) {
    cmd = argv[0];
    startIdx = 1;
    if (!VALID_COMMANDS.includes(cmd)) {
      return {
        cmd,
        port,
        apply,
        confirm,
        json,
        help: false,
        error: `Unknown command: "${cmd}". Valid commands: ${VALID_COMMANDS.join(', ')}.`
      };
    }
  }

  for (let i = startIdx; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port') {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('-')) {
        error = 'Missing value for --port (expected integer 1024-65535).';
        break;
      }
      if (!isValidPort(next)) {
        error = `Invalid --port value: "${next}" (expected integer 1024-65535).`;
        break;
      }
      port = Number(next);
      i++;
    } else if (arg.startsWith('--port=')) {
      const raw = arg.slice('--port='.length);
      if (!isValidPort(raw)) {
        error = `Invalid --port value: "${raw}" (expected integer 1024-65535).`;
        break;
      }
      port = Number(raw);
    } else if (arg === '--apply') {
      apply = true;
    } else if (arg === '--confirm') {
      confirm = true;
    } else if (arg === '--json') {
      json = true;
    } else {
      error = `Unknown option or argument: "${arg}".`;
      break;
    }
  }

  return { cmd, port, apply, confirm, json, help, error };
}

export function isDirectExecution(metaUrl = import.meta.url, argv1 = process.argv[1], platform = process.platform) {
  if (!argv1) return false;
  const resolveReal = p => {
    const abs = resolve(p);
    try {
      return realpathSync(abs);
    } catch {
      return abs;
    }
  };
  const selfPath = resolveReal(fileURLToPath(metaUrl));
  const entryPath = resolveReal(argv1);
  return platform === 'win32'
    ? selfPath.toLowerCase() === entryPath.toLowerCase()
    : selfPath === entryPath;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));

  if (opts.help) {
    console.log(USAGE_TEXT);
    return;
  }

  if (opts.error) {
    console.error(`Error: ${opts.error}`);
    console.error('Run with --help for usage.');
    process.exitCode = 1;
    return;
  }

  const diag = await diagnoseCdp({ port: opts.port, probe: opts.cmd === 'check' });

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
    let hasError = false;
    for (const r of res) {
      if (r.error) {
        hasError = true;
        console.error(`[ERROR] ${r.shortcut}: ${r.error}`);
        continue;
      }
      const tag = !r.changed ? '[UNCHANGED]' : r.applied ? '[APPLIED]' : '[DRY-RUN]';
      console.log(`${tag} ${r.shortcut}`);
      console.log(`  before: ${r.before || '(empty)'}`);
      console.log(`  after : ${r.after}`);
    }
    if (hasError) {
      process.exitCode = 1;
    } else if (!opts.apply && res.some(r => r.changed)) {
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

  if (!diag.cdpReachable) {
    process.exitCode = 2;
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
  } else {
    console.log('\nStatus: READY — agy-claude-style sidecar can connect to Antigravity.');
  }
}

if (isDirectExecution()) {
  await main();
}
