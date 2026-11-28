import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSettingsStore } from '../lib/settings.mjs';
import { startSidecarUi } from '../lib/sidecar-ui.mjs';

test('Sidecar HTTP UI serves panel HTML, fonts, auth-protected settings & scene presets', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-ui-'));
  const port = 43000 + Math.floor(Math.random() * 15000);
  const token = 'test-secret-token';
  const pushed = [];
  const store = createSettingsStore(dir);
  const fakeCdp = {
    pushSettings: async s => { pushed.push(s); },
    status: () => ({ connected: true, windowCount: 1, cdpPort: 9222, osScheme: 'light', lastError: '' })
  };

  const close = await startSidecarUi({
    port,
    token,
    version: '2.2.0',
    settingsStore: store,
    cdpHost: fakeCdp
  });

  try {
    const base = `http://127.0.0.1:${port}`;
    const authHeaders = { 'Content-Type': 'application/json', 'x-sidecar-token': token };

    // HTML renders v2.2.0 and Scene Presets + Auto OS controls
    const htmlRes = await fetch(`${base}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('v2.2.0'));
    assert.ok(html.includes('id="sceneStrip"'));
    assert.ok(html.includes('id="themeFollowOs"'));

    // Unauthorized status check returns 401
    const unauth = await fetch(`${base}/api/status`);
    assert.equal(unauth.status, 401);

    // Authorized status returns settings, osScheme, scenePreset
    const stRes = await fetch(`${base}/api/status?token=${token}`);
    assert.equal(stRes.status, 200);
    const st = await stRes.json();
    assert.equal(st.version, '2.2.0');
    assert.equal(st.osScheme, 'light');
    assert.equal(st.scenePreset, 'full');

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

    // Auto OS Light/Dark switch reflects osScheme='light' -> claude-warm-light
    const osRes = await fetch(`${base}/api/settings`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ themeFollowOs: true })
    });
    assert.equal(osRes.status, 200);
    const osData = await osRes.json();
    assert.equal(osData.effectivePreset, 'claude-warm-light');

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
    assert.ok(pushed.length >= 3);
  } finally {
    await close();
    rmSync(dir, { recursive: true, force: true });
  }
});
