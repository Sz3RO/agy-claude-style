import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DEFAULT_SETTINGS,
  applyScenePresetPatch,
  createSettingsStore,
  detectScenePreset,
  isLightThemePreset,
  normalizeSettings,
  resolveEffectiveThemePreset
} from '../lib/settings.mjs';

test('normalizeSettings migrates legacy values and clamps numeric bounds', () => {
  const s = normalizeSettings({
    themePreset: 'claude-warm',
    caretMotion: 'smooth',
    caretDurationMs: 999,
    caretWidth: 0.1,
    caretCustomColor: '#abcdef',
    themeDarkPreset: 'invalid-dark',
    themeLightPreset: 'prism-crystal'
  });
  assert.equal(s.themePreset, 'claude-warm-dark');
  assert.equal(s.caretMotion, 'glide');
  assert.equal(s.caretDurationMs, 160);
  assert.equal(s.caretWidth, 1);
  assert.equal(s.caretCustomColor, '#ABCDEF');
  assert.equal(s.themeDarkPreset, DEFAULT_SETTINGS.themeDarkPreset);
  assert.equal(s.themeLightPreset, 'prism-crystal');
});

test('resolveEffectiveThemePreset follows OS light/dark when themeFollowOs is enabled', () => {
  const base = normalizeSettings({
    enabled: true,
    themePreset: 'aurora-gemini',
    themeFollowOs: true,
    themeDarkPreset: 'prism-obsidian',
    themeLightPreset: 'prism-crystal'
  });
  assert.equal(resolveEffectiveThemePreset(base, 'dark'), 'prism-obsidian');
  assert.equal(resolveEffectiveThemePreset(base, 'light'), 'prism-crystal');
  assert.equal(isLightThemePreset('prism-crystal'), true);
  assert.equal(isLightThemePreset('prism-obsidian'), false);

  const disabled = normalizeSettings({ ...base, enabled: false });
  assert.equal(resolveEffectiveThemePreset(disabled, 'light'), 'none');

  const manual = normalizeSettings({ ...base, themeFollowOs: false });
  assert.equal(resolveEffectiveThemePreset(manual, 'light'), 'aurora-gemini');
});

test('Scene presets apply cleanly and detectScenePreset identifies full/focus/eco/custom', () => {
  const full = normalizeSettings({ ...DEFAULT_SETTINGS, ...applyScenePresetPatch(DEFAULT_SETTINGS, 'full') });
  assert.equal(detectScenePreset(full), 'full');
  assert.equal(full.opticalGlass, true);
  assert.equal(full.homeRipple, true);
  assert.notEqual(full.mascotMode, 'off');

  const focus = normalizeSettings({ ...full, ...applyScenePresetPatch(full, 'focus') });
  assert.equal(detectScenePreset(focus), 'focus');
  assert.equal(focus.opticalGlass, false);
  assert.equal(focus.springChoreography, true);
  assert.equal(focus.homeRipple, false);
  assert.equal(focus.mascotMode, 'off');

  const eco = normalizeSettings({ ...focus, ...applyScenePresetPatch(focus, 'eco') });
  assert.equal(detectScenePreset(eco), 'eco');
  assert.equal(eco.springChoreography, false);
  assert.equal(eco.caretGlow, false);

  const restoredFull = normalizeSettings({ ...eco, ...applyScenePresetPatch(eco, 'full') });
  assert.equal(restoredFull.mascotMode, 'clawd');
  assert.equal(detectScenePreset(restoredFull), 'full');

  const custom = normalizeSettings({ ...full, homeRipple: false });
  assert.equal(detectScenePreset(custom), 'custom');
  assert.equal(detectScenePreset({ ...full, enabled: false }), 'custom');
  assert.equal(detectScenePreset({ ...full, floatingComposer: false }), 'custom');
  assert.equal(detectScenePreset({ ...full, topBarSwitcher: false }), 'custom');
  assert.equal(detectScenePreset({ ...full, codeBlockCollapse: false }), 'custom');
  assert.equal(detectScenePreset({ ...full, caretMotion: 'native' }), 'custom');
  assert.equal(applyScenePresetPatch(full, 'nonexistent'), null);

  // Applying a scene preset while disabled re-enables and matches detectScenePreset
  const disabled = normalizeSettings({ ...eco, enabled: false, floatingComposer: false, caretMotion: 'native' });
  const reenabled = normalizeSettings({ ...disabled, ...applyScenePresetPatch(disabled, 'focus') });
  assert.equal(reenabled.enabled, true);
  assert.equal(detectScenePreset(reenabled), 'focus');
});

test('normalizeSettings truncates multi-byte UTF-8 customCss safely within 64KB without splitting surrogates', () => {
  const emojiChunk = '/* 🦀 Tiếng Việt */ ';
  const oversized = emojiChunk.repeat(4000);
  assert.ok(Buffer.byteLength(oversized, 'utf8') > 64 * 1024);
  const s = normalizeSettings({ customCss: oversized });
  assert.ok(Buffer.byteLength(s.customCss, 'utf8') <= 64 * 1024);
  assert.ok(Buffer.byteLength(s.customCss, 'utf8') >= 64 * 1024 - 4);
  // Ensure no lone UTF-16 surrogates remain at truncation boundary
  assert.equal(s.customCss.isWellFormed ? s.customCss.isWellFormed() : true, true);
});

test('createSettingsStore recovers gracefully from corrupt settings.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-corrupt-'));
  try {
    writeFileSync(join(dir, 'settings.json'), '{not-valid-json!!!', 'utf8');
    const store = createSettingsStore(dir);
    assert.deepEqual(store.get(), DEFAULT_SETTINGS);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('createSettingsStore persists atomically and resets cleanly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-cs-settings-'));
  try {
    const store = createSettingsStore(dir);
    assert.deepEqual(store.get(), DEFAULT_SETTINGS);

    const saved = store.set({ themeFollowOs: true, themeLightPreset: 'prism-crystal', mascotSize: 'lg' });
    assert.equal(saved.themeFollowOs, true);
    assert.equal(saved.themeLightPreset, 'prism-crystal');
    assert.equal(saved.mascotSize, 'lg');

    const reloaded = createSettingsStore(dir).get();
    assert.equal(reloaded.themeFollowOs, true);
    assert.equal(reloaded.mascotSize, 'lg');

    const afterReset = store.reset();
    assert.equal(afterReset.themeFollowOs, false);
    assert.equal(afterReset.mascotSize, 'md');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
