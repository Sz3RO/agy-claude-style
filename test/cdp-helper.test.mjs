import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  PS_READ_SHORTCUT,
  PS_WRITE_SHORTCUT,
  appendDebugPortToArgs,
  buildLaunchCommand,
  detectPlatformPaths,
  diagnoseCdp,
  isDirectExecution,
  parseCliArgs,
  parseDevToolsPortFile,
  patchWindowsShortcuts
} from '../scripts/cdp-doctor.mjs';
import { DEFAULT_SETTINGS } from '../lib/settings.mjs';
import { buildFastPaintScript, buildInjectedSource, computePollDelayMs } from '../lib/cdp-host.mjs';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOCTOR_SCRIPT = join(REPO_ROOT, 'scripts', 'cdp-doctor.mjs');

test('parseDevToolsPortFile validates Electron DevToolsActivePort format', () => {
  assert.deepEqual(parseDevToolsPortFile('9222\r\n/devtools/browser/abc\r\n'), {
    port: 9222,
    wsPath: '/devtools/browser/abc'
  });
  assert.deepEqual(parseDevToolsPortFile('53184'), { port: 53184, wsPath: '' });
  assert.equal(parseDevToolsPortFile(''), null);
  assert.equal(parseDevToolsPortFile('not-a-port'), null);
  assert.equal(parseDevToolsPortFile('0'), null);
  assert.equal(parseDevToolsPortFile('70000'), null);
});

test('appendDebugPortToArgs replaces unquoted, quoted, spaced, and malformed port flags without duplication', () => {
  assert.equal(appendDebugPortToArgs('', 9222), '--remote-debugging-port=9222');
  assert.equal(
    appendDebugPortToArgs('--foo --remote-debugging-port=9000 --bar', 9229),
    '--foo --bar --remote-debugging-port=9229'
  );
  assert.equal(
    appendDebugPortToArgs('--remote-debugging-port 9111', 9333),
    '--remote-debugging-port=9333'
  );
  assert.equal(
    appendDebugPortToArgs('--user-data-dir="C:\\My Data" --remote-debugging-port="9222" --bar', 9444),
    '--user-data-dir="C:\\My Data" --bar --remote-debugging-port=9444'
  );
  assert.equal(
    appendDebugPortToArgs("--remote-debugging-port='9111' --remote-debugging-port= --flag", 9555),
    '--flag --remote-debugging-port=9555'
  );
  assert.equal(
    appendDebugPortToArgs('--remote-debugging-port "9111" --foo', 9666),
    '--foo --remote-debugging-port=9666'
  );
});

test('detectPlatformPaths uses target OS separators and buildLaunchCommand handles macOS .app bundles', () => {
  const win = detectPlatformPaths({
    platform: 'win32',
    home: 'C:\\Users\\demo',
    env: { LOCALAPPDATA: 'C:\\Users\\demo\\AppData\\Local', APPDATA: 'C:\\Users\\demo\\AppData\\Roaming' }
  });
  assert.ok(win.portFile.endsWith('\\DevToolsActivePort'));
  for (const p of [...win.executableCandidates, ...win.shortcutCandidates]) {
    assert.ok(!p.includes('/'), `win32 path must not contain forward slash: ${p}`);
  }
  assert.ok(win.executableCandidates.some(p => p.endsWith('\\Antigravity.exe')));
  assert.equal(
    buildLaunchCommand({ platform: 'win32', executablePath: 'C:\\Antigravity.exe', port: 9222 }),
    '"C:\\Antigravity.exe" --remote-debugging-port=9222'
  );

  const mac = detectPlatformPaths({ platform: 'darwin', home: '/Users/demo', env: {} });
  assert.ok(mac.portFile.includes('/Library/Application Support/Antigravity/DevToolsActivePort'));
  for (const p of mac.executableCandidates) {
    assert.ok(!p.includes('\\'), `darwin path must not contain backslash: ${p}`);
  }
  assert.equal(
    buildLaunchCommand({ platform: 'darwin', port: 9222 }),
    'open -a "Antigravity" --args --remote-debugging-port=9222'
  );
  assert.equal(
    buildLaunchCommand({
      platform: 'darwin',
      executablePath: '/Users/demo/Applications/Antigravity.app/Contents/MacOS/Antigravity',
      port: 9222
    }),
    'open -a "/Users/demo/Applications/Antigravity.app" --args --remote-debugging-port=9222'
  );
  assert.equal(
    buildLaunchCommand({ platform: 'darwin', executablePath: '/Applications/Antigravity.app', port: 9222 }),
    'open -a "/Applications/Antigravity.app" --args --remote-debugging-port=9222'
  );

  const lin = detectPlatformPaths({ platform: 'linux', home: '/home/demo', env: {} });
  assert.ok(lin.portFile.includes('/.config/Antigravity/DevToolsActivePort'));
  for (const p of [...lin.executableCandidates, ...lin.shortcutCandidates]) {
    assert.ok(!p.includes('\\'), `linux path must not contain backslash: ${p}`);
  }
  assert.equal(
    buildLaunchCommand({ platform: 'linux', executablePath: '/usr/bin/antigravity', port: 9222 }),
    '"/usr/bin/antigravity" --remote-debugging-port=9222'
  );
});

test('diagnoseCdp reports reachable/unreachable CDP and honors probe: false', async () => {
  const okDiag = await diagnoseCdp({
    platform: 'win32',
    home: 'C:\\Users\\demo',
    env: { APPDATA: 'C:\\Users\\demo\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\demo\\AppData\\Local' },
    existsFn: p => p.endsWith('DevToolsActivePort') || p.endsWith('Antigravity.exe'),
    readFileFn: () => '55123\n/devtools/browser/test',
    fetchImpl: async () => ({
      ok: true,
      json: async () => [{ type: 'page', title: 'Antigravity' }, { type: 'worker' }]
    })
  });
  assert.equal(okDiag.portFromFile, 55123);
  assert.equal(okDiag.cdpReachable, true);
  assert.equal(okDiag.pageCount, 1);

  const badDiag = await diagnoseCdp({
    platform: 'linux',
    home: '/home/demo',
    env: {},
    existsFn: () => false,
    fetchImpl: async () => { throw new Error('ECONNREFUSED'); }
  });
  assert.equal(badDiag.cdpReachable, false);
  assert.equal(badDiag.portFromFile, null);
  assert.ok(badDiag.launchCommand.includes('--remote-debugging-port=9222'));

  let fetched = false;
  const skippedProbe = await diagnoseCdp({
    platform: 'linux',
    home: '/home/demo',
    env: {},
    probe: false,
    existsFn: () => false,
    fetchImpl: async () => { fetched = true; throw new Error('should not be called'); }
  });
  assert.equal(fetched, false);
  assert.equal(skippedProbe.cdpReachable, false);
});

test('parseCliArgs handles help, valid options, unknown commands, and invalid ports', () => {
  assert.equal(parseCliArgs(['--help']).help, true);
  assert.equal(parseCliArgs(['-h']).help, true);
  assert.deepEqual(parseCliArgs(['check', '--port', '9333', '--json']), {
    cmd: 'check',
    port: 9333,
    apply: false,
    confirm: false,
    json: true,
    help: false,
    error: ''
  });
  assert.equal(parseCliArgs(['launch-cmd', '--port=9444']).port, 9444);
  assert.ok(parseCliArgs(['bogus-cmd']).error.includes('Unknown command'));
  assert.ok(parseCliArgs(['check', '--bogus']).error.includes('Unknown option'));
  assert.ok(parseCliArgs(['check', '--port', 'abc']).error.includes('Invalid --port'));
  assert.ok(parseCliArgs(['check', '--port=80']).error.includes('Invalid --port'));
  assert.ok(parseCliArgs(['check', '--port']).error.includes('Missing value'));
});

test('patchWindowsShortcuts passes path/args via env vars (no PS interpolation), handles unchanged & errors', () => {
  const calls = [];
  const maliciousPath = 'C:\\Users\\$env:USERNAME\\Desktop\\Antigravity.lnk';
  const unchangedPath = 'C:\\Users\\demo\\Desktop\\AlreadySet.lnk';
  const brokenPath = 'C:\\Users\\demo\\Desktop\\Locked.lnk';
  const dangerousArgs = '--user-data-dir="C:\\My Data" --x=$(1+1) --y=`n';

  const mockExec = (bin, args, opts) => {
    calls.push({ bin, args, env: opts.env });
    assert.equal(bin, 'powershell');
    const cmd = args[2];
    assert.ok(cmd === PS_READ_SHORTCUT || cmd === PS_WRITE_SHORTCUT, 'Must use static PowerShell script');
    assert.ok(!cmd.includes(opts.env.AGY_LNK), 'Path must never be interpolated into PowerShell command');
    if (opts.env.AGY_ARGS) {
      assert.ok(!cmd.includes(opts.env.AGY_ARGS), 'Args must never be interpolated into PowerShell command');
    }

    if (opts.env.AGY_LNK === brokenPath) {
      throw new Error('Access is denied');
    }
    if (cmd === PS_READ_SHORTCUT) {
      if (opts.env.AGY_LNK === maliciousPath) return `${dangerousArgs}\r\n`;
      if (opts.env.AGY_LNK === unchangedPath) return '--remote-debugging-port=9222\r\n';
    }
    return '';
  };

  const results = patchWindowsShortcuts([maliciousPath, unchangedPath, brokenPath], 9222, true, {
    execFileFn: mockExec
  });

  assert.equal(results.length, 3);
  assert.equal(results[0].changed, true);
  assert.equal(results[0].applied, true);
  assert.equal(results[0].error, '');
  assert.equal(results[0].after, `${dangerousArgs} --remote-debugging-port=9222`);

  assert.equal(results[1].changed, false);
  assert.equal(results[1].applied, false, 'Unchanged shortcut must not be marked applied');
  assert.equal(results[1].error, '');

  assert.equal(results[2].applied, false);
  assert.ok(results[2].error.includes('Access is denied'));

  const writeCall = calls.find(c => c.args[2] === PS_WRITE_SHORTCUT);
  assert.ok(writeCall, 'Expected one write call for the changed shortcut');
  assert.equal(writeCall.env.AGY_LNK, maliciousPath);
  assert.equal(writeCall.env.AGY_ARGS, `${dangerousArgs} --remote-debugging-port=9222`);
});

test('CLI subprocess enforces --help, invalid command/port exit 1, --json exit 2, and symlink entrypoint', () => {
  const helpOut = execFileSync(process.execPath, [DOCTOR_SCRIPT, '--help'], { encoding: 'utf8' });
  assert.ok(helpOut.includes('Usage: node scripts/cdp-doctor.mjs'));

  const launchOut = execFileSync(process.execPath, [DOCTOR_SCRIPT, 'launch-cmd', '--port', '9333'], {
    encoding: 'utf8'
  });
  assert.ok(launchOut.includes('--remote-debugging-port=9333'));

  for (const badArgs of [['bogus-cmd'], ['check', '--port', 'abc'], ['check', '--port=80']]) {
    assert.throws(
      () => execFileSync(process.execPath, [DOCTOR_SCRIPT, ...badArgs], { encoding: 'utf8', stdio: 'pipe' }),
      err => err.status === 1
    );
  }

  // Unreachable CDP with --json must still exit 2 and emit valid JSON
  const missingPortFile = join(tmpdir(), `agy-cs-missing-port-${Date.now()}-${process.pid}`);
  let unreachableErr = null;
  try {
    execFileSync(process.execPath, [DOCTOR_SCRIPT, 'check', '--port', '64999', '--json'], {
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, ANTIGRAVITY_CDP_PORT_FILE: missingPortFile }
    });
  } catch (err) {
    unreachableErr = err;
  }
  assert.ok(unreachableErr, 'Expected non-zero exit when CDP is unreachable');
  assert.equal(unreachableErr.status, 2);
  const parsed = JSON.parse(unreachableErr.stdout);
  assert.equal(parsed.cdpReachable, false);
  assert.equal(parsed.probePort, 64999);

  // Symlink / junction entrypoint must still run main()
  assert.equal(isDirectExecution(pathToFileURL(DOCTOR_SCRIPT).href, DOCTOR_SCRIPT, process.platform), true);
  const linkBase = mkdtempSync(join(tmpdir(), 'agy-cs-link-'));
  const linkedRepo = join(linkBase, 'linked-plugin');
  try {
    symlinkSync(REPO_ROOT, linkedRepo, process.platform === 'win32' ? 'junction' : 'dir');
    const viaLink = join(linkedRepo, 'scripts', 'cdp-doctor.mjs');
    const linkOut = execFileSync(process.execPath, [viaLink, 'launch-cmd', '--port', '9444'], {
      encoding: 'utf8'
    });
    assert.ok(linkOut.includes('--remote-debugging-port=9444'), `Expected launch command via symlink, got: ${JSON.stringify(linkOut)}`);
  } finally {
    rmSync(linkBase, { recursive: true, force: true });
  }
});

test('buildInjectedSource produces syntactically valid JS containing all runtime modules for dark & light OS schemes', () => {
  for (const osScheme of ['dark', 'light']) {
    const src = buildInjectedSource(DEFAULT_SETTINGS, { osScheme });
    assert.ok(src.includes('__agyCsCrabAssets'));
    assert.ok(src.includes('__agyCsRippleEngine'));
    assert.ok(src.includes('__agyCsMascotFsm'));
    assert.ok(src.includes('__agyClaudeStyle'));
    assert.ok(src.includes('__agyClaudeFx'));
    assert.ok(src.includes(`"osScheme":"${osScheme}"`));
    assert.doesNotThrow(() => new Function(src));
  }
});

test('buildFastPaintScript emits tiny CSS-only first-paint payload and computePollDelayMs uses startup burst', () => {
  assert.equal(buildFastPaintScript({ ...DEFAULT_SETTINGS, enabled: false }), '');

  const fastDark = buildFastPaintScript(DEFAULT_SETTINGS, { osScheme: 'dark' });
  assert.ok(fastDark.includes('agy-claude-style-css'));
  assert.ok(fastDark.includes('#262624'));
  assert.ok(!fastDark.includes('__agyCsCrabAssets'), 'Fast paint must exclude heavy FX bundles');
  assert.ok(!fastDark.includes('__agyCsRippleEngine'), 'Fast paint must exclude ripple engine');
  assert.ok(fastDark.length < 45000, `Fast paint payload should stay lightweight, got ${fastDark.length}`);
  assert.ok(fastDark.length < buildInjectedSource(DEFAULT_SETTINGS).length / 2, 'Fast paint must stay well below full runtime bundle');
  assert.doesNotThrow(() => new Function(fastDark));

  const fastLightAuto = buildFastPaintScript(
    { ...DEFAULT_SETTINGS, themeFollowOs: true, themeLightPreset: 'claude-warm-light' },
    { osScheme: 'light' }
  );
  assert.ok(fastLightAuto.includes('#FAF9F5'));
  assert.ok(fastLightAuto.includes('claude-warm-light'));

  assert.equal(computePollDelayMs({ connected: false, elapsedMs: 0 }), 120);
  assert.equal(computePollDelayMs({ connected: false, elapsedMs: 5000 }), 120);
  assert.equal(computePollDelayMs({ connected: true, elapsedMs: 500 }), 3500);
  assert.equal(computePollDelayMs({ connected: false, elapsedMs: 12000 }), 3500);
});
