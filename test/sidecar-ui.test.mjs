import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSettingsStore } from '../lib/settings.mjs';
import { buildPayload } from '../lib/cdp-host.mjs';
import { startSidecarUi } from '../lib/sidecar-ui.mjs';

test('Sidecar HTTP UI serves panel HTML, fonts, auth-protected settings, scene presets, restart & security guards', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-ui-'));
  const token = 'test-secret-token';
  const pushed = [];
  let restarted = 0;
  let reloaded = 0;
  const store = createSettingsStore(dir);
  const fakeCdp = {
    pushSettings: async s => { pushed.push(s); },
    reload: async () => { reloaded += 1; },
    status: () => ({ connected: true, windowCount: 1, cdpPort: 9222, osScheme: 'light', lastError: '' })
  };
  let fakeUpdState = {
    currentVersion: '2.3.0',
    latestVersion: '2.4.0',
    updateAvailable: true,
    canAutoUpdate: true,
    shouldNotify: true,
    releaseUrl: 'https://github.com/Sz3RO/agy-claude-style',
    checkedAt: 12345,
    checking: false,
    updating: false,
    lastError: ''
  };
  const fakeUpdater = {
    getState: () => ({
      ...fakeUpdState,
      shouldNotify: fakeUpdState.updateAvailable && store.get().dismissedUpdateVersion !== fakeUpdState.latestVersion
    }),
    checkNow: async () => fakeUpdater.getState(),
    applyUpdate: async () => ({ ok: true, updated: true, newVersion: '2.4.0', message: 'Updated', state: fakeUpdater.getState() })
  };

  const close = await startSidecarUi({
    port: 0,
    token,
    version: '2.3.0',
    settingsStore: store,
    cdpHost: fakeCdp,
    updater: fakeUpdater,
    onRestart: () => { restarted += 1; }
  });

  try {
    assert.ok(Number.isInteger(close.port) && close.port > 0, 'Binds ephemeral port 0');
    const base = `http://127.0.0.1:${close.port}`;
    const authHeaders = { 'Content-Type': 'application/json', 'x-sidecar-token': token };

    // HTML renders v2.3.0, update banner, integer mascot scale labels, and Scene Presets + Auto OS controls
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('v2.3.0'));
    assert.ok(html.includes('id="updateBanner"'));
    assert.ok(html.includes('id="checkUpdateBtn"'));
    assert.ok(html.includes('S (1×) · M (2× chuẩn pixel, mặc định) · L (3× cho màn hình 2K/4K)'));
    assert.ok(html.includes('id="sceneStrip"'));
    assert.ok(html.includes('id="themeFollowOs"'));
    assert.ok(html.includes('fillForm(out.settings, out)'));

    // Missing or wrong token returns 401
    assert.equal((await fetch(`${base}/api/status`)).status, 401);
    assert.equal((await fetch(`${base}/api/status`, { headers: { 'x-sidecar-token': 'wrong-token' } })).status, 401);
    assert.equal((await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-sidecar-token': 'wrong-token' },
      body: JSON.stringify({ enabled: false })
    })).status, 401);

    // Authorized status via header and query param
    const stRes = await fetch(`${base}/api/status`, { headers: { 'x-sidecar-token': token } });
    assert.equal(stRes.status, 200);
    const st = await stRes.json();
    assert.equal(st.version, '2.3.0');
    assert.equal(st.osScheme, 'light');
    assert.equal(st.scenePreset, 'full');
    assert.equal(st.update?.latestVersion, '2.4.0');
    assert.equal(st.update?.shouldNotify, true);

    // Update endpoints: check, dismiss, apply
    const updCheckRes = await fetch(`${base}/api/update/check`, { method: 'POST', headers: authHeaders, body: '{}' });
    assert.equal(updCheckRes.status, 200);
    assert.equal((await updCheckRes.json()).update?.latestVersion, '2.4.0');

    const updDismissRes = await fetch(`${base}/api/update/dismiss`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ version: '2.4.0' })
    });
    assert.equal(updDismissRes.status, 200);
    const updDismissData = await updDismissRes.json();
    assert.equal(updDismissData.settings?.dismissedUpdateVersion, '2.4.0');
    assert.equal(updDismissData.update?.shouldNotify, false);

    const updApplyRes = await fetch(`${base}/api/update/apply`, { method: 'POST', headers: authHeaders, body: '{}' });
    assert.equal(updApplyRes.status, 200);
    assert.equal((await updApplyRes.json()).updated, true);
    await new Promise(r => setTimeout(r, 160));
    assert.equal(restarted, 1);

    // Malformed JSON returns 400
    const badJson = await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: authHeaders,
      body: '{invalid-json'
    });
    assert.equal(badJson.status, 400);

    // Path traversal on /fonts/ returns 404
    const traversal = await fetch(`${base}/fonts/..%2F..%2Fpackage.json`);
    assert.equal(traversal.status, 404);
    const traversal2 = await fetch(`${base}/fonts/../../package.json`);
    assert.equal(traversal2.status, 404);

    // Scene preset switch to eco
    const ecoRes = await fetch(`${base}/api/scene`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ scene: 'eco' })
    });
    assert.equal(ecoRes.status, 200);
    const ecoData = await ecoRes.json();
    assert.equal(ecoData.scenePreset, 'eco');
    assert.equal(ecoData.settings.opticalGlass, false);
    assert.equal(ecoData.settings.mascotMode, 'off');
    assert.equal(ecoData.cdp?.connected, true);

    // Auto OS Light/Dark switch + multi-byte UTF-8 customCss round-trip
    const utf8Css = '/* Tiếng Việt 🦀 */ body { --test: "ok"; }';
    const osRes = await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ themeFollowOs: true, customCss: utf8Css })
    });
    assert.equal(osRes.status, 200);
    const osData = await osRes.json();
    assert.equal(osData.effectivePreset, 'claude-warm-light');
    assert.equal(osData.settings.customCss, utf8Css);
    assert.equal(osData.cdp?.connected, true);

    // Invalid scene returns 400
    const badScene = await fetch(`${base}/api/scene`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ scene: 'unknown' })
    });
    assert.equal(badScene.status, 400);

    // Bundled offline font served with font/ttf
    const fontRes = await fetch(`${base}/fonts/JetBrainsMonoNerdFont-Regular.ttf`);
    assert.equal(fontRes.status, 200);
    assert.equal(fontRes.headers.get('content-type'), 'font/ttf');

    // Reset restores defaults
    const resetRes = await fetch(`${base}/api/reset`, {
      method: 'POST',
      headers: authHeaders,
      body: '{}'
    });
    assert.equal(resetRes.status, 200);
    const resetData = await resetRes.json();
    assert.equal(resetData.settings.themeFollowOs, false);
    assert.equal(resetData.scenePreset, 'full');
    assert.equal(resetData.cdp?.connected, true);
    assert.ok(pushed.length >= 3);

    // /api/restart performs in-process cdpHost.reload() without killing the sidecar process
    const restartRes = await fetch(`${base}/api/restart`, {
      method: 'POST',
      headers: authHeaders,
      body: '{}'
    });
    assert.equal(restartRes.status, 200);
    const restartData = await restartRes.json();
    assert.equal(restartData.reloaded, true);
    assert.ok(typeof restartData.bootId === 'string' && restartData.bootId.length > 0);
    assert.equal(reloaded, 1);
    await new Promise(r => setTimeout(r, 120));
    assert.equal(restarted, 1, 'Reload must not invoke process-killing onRestart');

    // buildPayload includes scenePreset for fx-client topbar sync
    const payload = buildPayload(resetData.settings, { osScheme: 'light' });
    assert.equal(payload.scenePreset, 'full');
  } finally {
    await close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Sidecar HTTP UI escapes version against XSS and blocks non-JSON/cross-origin CSRF when token is empty', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-sec-'));
  const store = createSettingsStore(dir);
  const fakeCdp = {
    pushSettings: async () => {},
    status: () => ({ connected: false, windowCount: 0, cdpPort: 0, osScheme: 'dark', lastError: '' })
  };
  const close = await startSidecarUi({
    port: 0,
    token: '',
    version: `2.2.1'"><script>alert(1)</script>`,
    settingsStore: store,
    cdpHost: fakeCdp
  });

  try {
    const base = `http://127.0.0.1:${close.port}`;
    const html = await (await fetch(`${base}/`)).text();
    assert.ok(!html.includes('<script>alert(1)</script>'), 'Escapes raw script tag in HTML');
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), 'HTML-escapes version badge');

    // Simple text/plain POST CSRF blocked when token is unset
    const textPost = await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ enabled: false })
    });
    assert.equal(textPost.status, 401);

    // Cross-origin POST blocked when token is unset
    const evilOrigin = await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ enabled: false })
    });
    assert.equal(evilOrigin.status, 401);

    // Valid loopback JSON POST allowed
    const okPost = await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${close.port}` },
      body: JSON.stringify({ caretGlow: false })
    });
    assert.equal(okPost.status, 200);
  } finally {
    await close();
    rmSync(dir, { recursive: true, force: true });
  }
});
