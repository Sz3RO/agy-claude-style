import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendDebugPortToArgs,
  buildLaunchCommand,
  detectPlatformPaths,
  diagnoseCdp,
  parseDevToolsPortFile
} from '../scripts/cdp-doctor.mjs';
import { DEFAULT_SETTINGS } from '../lib/settings.mjs';
import { buildInjectedSource } from '../lib/cdp-host.mjs';

test('parseDevToolsPortFile validates Electron DevToolsActivePort format', () => {
  assert.deepEqual(parseDevToolsPortFile('9222\n/devtools/browser/abc\n'), {
    port: 9222,
    wsPath: '/devtools/browser/abc'
  });
  assert.deepEqual(parseDevToolsPortFile('53184'), { port: 53184, wsPath: '' });
  assert.equal(parseDevToolsPortFile(''), null);
  assert.equal(parseDevToolsPortFile('not-a-port'), null);
  assert.equal(parseDevToolsPortFile('70000'), null);
});

test('appendDebugPortToArgs replaces existing port flag without duplication', () => {
  assert.equal(appendDebugPortToArgs('', 9222), '--remote-debugging-port=9222');
  assert.equal(
    appendDebugPortToArgs('--foo --remote-debugging-port=9000 --bar', 9229),
    '--foo --bar --remote-debugging-port=9229'
  );
  assert.equal(
    appendDebugPortToArgs('--remote-debugging-port 9111', 9333),
    '--remote-debugging-port=9333'
  );
});

test('detectPlatformPaths and buildLaunchCommand work on win32, darwin, and linux', () => {
  const win = detectPlatformPaths({
    platform: 'win32',
    home: 'C:\\Users\\demo',
    env: { LOCALAPPDATA: 'C:\\Users\\demo\\AppData\\Local', APPDATA: 'C:\\Users\\demo\\AppData\\Roaming' }
  });
  assert.ok(win.portFile.endsWith('DevToolsActivePort'));
  assert.ok(win.executableCandidates.some(p => p.includes('Antigravity.exe')));
  assert.ok(buildLaunchCommand({ platform: 'win32', executablePath: 'C:\\Antigravity.exe', port: 9222 }).includes('--remote-debugging-port=9222'));

  const mac = detectPlatformPaths({ platform: 'darwin', home: '/Users/demo', env: {} });
  assert.ok(mac.portFile.includes('Application Support'));
  assert.ok(buildLaunchCommand({ platform: 'darwin', port: 9222 }).includes('open -a "Antigravity"'));

  const lin = detectPlatformPaths({ platform: 'linux', home: '/home/demo', env: {} });
  assert.ok(lin.portFile.includes('.config'));
  assert.ok(buildLaunchCommand({ platform: 'linux', executablePath: '/usr/bin/antigravity', port: 9222 }).includes('/usr/bin/antigravity'));
});

test('diagnoseCdp reports reachable vs unreachable CDP cleanly with mocked I/O', async () => {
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
});

test('buildInjectedSource produces syntactically valid JS containing all v2.2.0 runtime modules', () => {
  const src = buildInjectedSource(DEFAULT_SETTINGS, { osScheme: 'dark' });
  assert.ok(src.includes('__agyCsCrabAssets'));
  assert.ok(src.includes('__agyCsRippleEngine'));
  assert.ok(src.includes('__agyCsMascotFsm'));
  assert.ok(src.includes('__agyClaudeStyle'));
  assert.ok(src.includes('__agyClaudeFx'));
  // Syntax parse check via Function constructor (does not execute)
  assert.doesNotThrow(() => new Function(src));
});
