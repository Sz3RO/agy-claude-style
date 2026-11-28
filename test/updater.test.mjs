import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSettingsStore } from '../lib/settings.mjs';
import {
  CHECK_COOLDOWN_MS,
  compareSemver,
  createUpdater,
  parseSemver,
  shouldNotifyUpdate
} from '../lib/updater.mjs';

test('parseSemver and compareSemver handle multi-digit versions and prereleases', () => {
  assert.deepEqual(parseSemver('v2.10.3'), { major: 2, minor: 10, patch: 3, prerelease: '' });
  assert.equal(parseSemver('not-semver'), null);
  assert.equal(compareSemver('2.10.0', '2.2.9'), 1);
  assert.equal(compareSemver('2.3.0', '2.3.0'), 0);
  assert.equal(compareSemver('2.2.3', '2.3.0'), -1);
  assert.equal(compareSemver('2.3.0', '2.3.0-beta.1'), 1);
});

test('shouldNotifyUpdate respects enabled flag and dismissedUpdateVersion', () => {
  const upd = { updateAvailable: true, latestVersion: '2.4.0' };
  assert.equal(shouldNotifyUpdate(upd, { enabled: true, dismissedUpdateVersion: '' }), true);
  assert.equal(shouldNotifyUpdate(upd, { enabled: true, dismissedUpdateVersion: '2.4.0' }), false);
  assert.equal(shouldNotifyUpdate(upd, { enabled: true, dismissedUpdateVersion: '2.3.9' }), true);
  assert.equal(shouldNotifyUpdate(upd, { enabled: false, dismissedUpdateVersion: '' }), false);
  assert.equal(shouldNotifyUpdate({ updateAvailable: false, latestVersion: '2.3.0' }, { enabled: true }), false);
});

test('createUpdater checks raw package.json with release fallback, caches cooldown, and respects autoCheckUpdates', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-upd-'));
  try {
    const store = createSettingsStore(dir);
    let now = 1_000_000;
    let calls = 0;

    const updater = createUpdater({
      rootDir: dir,
      currentVersion: '2.2.0',
      dataDir: dir,
      settingsStore: store,
      nowFn: () => now,
      existsFn: () => false,
      fetchImpl: async url => {
        calls += 1;
        if (url.includes('raw.githubusercontent.com')) {
          return { ok: true, json: async () => ({ version: '2.3.0' }) };
        }
        return { ok: false, status: 404 };
      }
    });

    const st1 = await updater.checkNow({ force: false });
    assert.equal(calls, 1);
    assert.equal(st1.updateAvailable, true);
    assert.equal(st1.latestVersion, '2.3.0');
    assert.equal(st1.shouldNotify, true);

    // Within cooldown -> skipped unless force: true
    now += 60_000;
    await updater.checkNow({ force: false });
    assert.equal(calls, 1);

    // Force bypasses cooldown
    await updater.checkNow({ force: true });
    assert.equal(calls, 2);

    // Dismissing 2.3.0 hides notification
    store.set({ dismissedUpdateVersion: '2.3.0' });
    assert.equal(updater.getState().shouldNotify, false);

    // Turning autoCheckUpdates off skips scheduled checks after cooldown
    store.set({ autoCheckUpdates: false });
    now += CHECK_COOLDOWN_MS + 1000;
    await updater.checkNow({ force: false });
    assert.equal(calls, 2);

    // Fallback to GitHub releases API when raw package.json fails
    const fallbackUpd = createUpdater({
      rootDir: dir,
      currentVersion: '2.3.0',
      dataDir: join(dir, 'fb'),
      settingsStore: store,
      existsFn: () => false,
      fetchImpl: async url => {
        if (url.includes('raw.githubusercontent.com')) return { ok: false, status: 500 };
        return { ok: true, json: async () => ({ tag_name: 'v2.4.1', html_url: 'https://github.com/Sz3RO/agy-claude-style/releases/tag/v2.4.1' }) };
      }
    });
    const fb = await fallbackUpd.checkNow({ force: true });
    assert.equal(fb.latestVersion, '2.4.1');
    assert.equal(fb.updateAvailable, true);
    assert.ok(fb.releaseUrl.includes('v2.4.1'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('applyUpdate refuses dirty repos & non-git installs and fast-forwards clean git repos', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-apply-'));
  try {
    mkdirSync(join(dir, '.git'), { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '2.3.0' }), 'utf8');
    const store = createSettingsStore(dir);

    // 1. Non-git install -> safe refusal
    const nonGit = createUpdater({
      rootDir: join(dir, 'nogit'),
      currentVersion: '2.2.0',
      dataDir: join(dir, 'd1'),
      settingsStore: store
    });
    const nonGitRes = await nonGit.applyUpdate();
    assert.equal(nonGitRes.ok, false);
    assert.equal(nonGit.getState().canAutoUpdate, false);

    // 2. Dirty working tree -> refuses before fetch/pull
    const gitCalls = [];
    const dirtyUpd = createUpdater({
      rootDir: dir,
      currentVersion: '2.2.0',
      dataDir: join(dir, 'd2'),
      settingsStore: store,
      execFileImpl: async (_bin, args) => {
        gitCalls.push(args.join(' '));
        if (args[0] === 'status') return { stdout: ' M lib/theme-css.mjs\n', stderr: '' };
        throw new Error('Should not fetch/pull when dirty');
      }
    });
    const dirtyRes = await dirtyUpd.applyUpdate();
    assert.equal(dirtyRes.ok, false);
    assert.deepEqual(gitCalls, ['status --porcelain']);

    // 3. Clean repo -> fetch + pull --ff-only succeeds and updates currentVersion
    const cleanCalls = [];
    let pulled = false;
    const cleanUpd = createUpdater({
      rootDir: dir,
      currentVersion: '2.2.0',
      dataDir: join(dir, 'd3'),
      settingsStore: store,
      execFileImpl: async (_bin, args) => {
        cleanCalls.push(args.join(' '));
        if (args[0] === 'status') return { stdout: '', stderr: '' };
        if (args[0] === 'rev-parse') return { stdout: pulled ? 'bbbb222\n' : 'aaaa111\n', stderr: '' };
        if (args[0] === 'pull') {
          pulled = true;
          writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '2.3.0' }), 'utf8');
        }
        return { stdout: '', stderr: '' };
      }
    });
    const cleanRes = await cleanUpd.applyUpdate();
    assert.equal(cleanRes.ok, true);
    assert.equal(cleanRes.updated, true);
    assert.equal(cleanRes.newVersion, '2.3.0');
    assert.deepEqual(cleanCalls, [
      'status --porcelain',
      'rev-parse HEAD',
      'fetch origin main',
      'pull --ff-only origin main',
      'rev-parse HEAD'
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
