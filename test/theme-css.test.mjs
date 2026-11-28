import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, THEME_PRESETS, normalizeSettings } from '../lib/settings.mjs';
import { PALETTES, buildThemeCss, resolveCaretColor } from '../lib/theme-css.mjs';

test('buildThemeCss returns empty CSS when disabled and valid CSS for every preset', () => {
  assert.equal(buildThemeCss(normalizeSettings({ enabled: false })), '');
  for (const preset of THEME_PRESETS) {
    const css = buildThemeCss(normalizeSettings({ themePreset: preset }));
    assert.ok(css.length > 500, `Expected substantial CSS for preset ${preset}`);
    if (preset !== 'none') {
      assert.ok(css.includes(PALETTES[preset].bg), `Expected bg token for ${preset}`);
      assert.ok(css.includes(PALETTES[preset].primary), `Expected primary token for ${preset}`);
    }
  }
});

test('buildThemeCss switches dark/light tokens cleanly with Auto Follow OS', () => {
  const s = normalizeSettings({
    themeFollowOs: true,
    themeDarkPreset: 'claude-warm-dark',
    themeLightPreset: 'claude-warm-light'
  });
  const darkCss = buildThemeCss(s, { osScheme: 'dark' });
  const lightCss = buildThemeCss(s, { osScheme: 'light' });

  assert.ok(darkCss.includes('color-scheme: dark !important;'));
  assert.ok(darkCss.includes('#262624'));
  assert.ok(lightCss.includes('color-scheme: light !important;'));
  assert.ok(lightCss.includes('#FAF9F5'));
  assert.equal(resolveCaretColor(s, { osScheme: 'dark' }), '#D97757');
  assert.equal(resolveCaretColor(s, { osScheme: 'light' }), '#C15F3C');
});

test('buildThemeCss covers Antigravity 2.30+ selectors and guards terminals & browser-hole', () => {
  const css = buildThemeCss(normalizeSettings({ ...DEFAULT_SETTINGS, opticalGlass: true }));

  // Antigravity 2.30+ polished selectors
  assert.ok(css.includes('.agy-aux-tab'), 'Styles .agy-aux-tab');
  assert.ok(css.includes('.agy-sidebar-row[data-selected="true"]'), 'Styles active .agy-sidebar-row');
  assert.ok(css.includes('.agy-sidebar-row .agy-row-actions'), 'Clears triple-gradient row actions');
  assert.ok(css.includes('[data-testid="interaction-takeover-card"]'), 'Styles ask_question/permission takeover card');
  assert.ok(css.includes('[data-testid="side-question-panel"]'), 'Styles side-question panel');
  assert.ok(css.includes('[data-testid="conversation-view"] pre:has(> .md-code-surface)'), 'Removes outer square pre box cleanly');

  // Terminal no-backdrop-filter GPU protection
  assert.ok(css.includes('[data-testid="bottom-terminal-panel"]'), 'Covers bottom-terminal-panel');
  assert.ok(css.includes('[data-testid="terminal-tab-surface"]'), 'Covers terminal-tab-surface');
  assert.match(css, /\.xterm[\s\S]*backdrop-filter:\s*none\s*!important;/, 'Disables backdrop-filter on .xterm');

  // Embedded browser hole protection
  assert.ok(css.includes(':not(.browser-hole-ancestor)'), 'Preserves .browser-hole-ancestor transparency');
});

test('buildThemeCss omits optical glass and spring animations in Silent Eco settings', () => {
  const eco = normalizeSettings({
    opticalGlass: false,
    springChoreography: false,
    caretGlow: false
  });
  const css = buildThemeCss(eco);
  assert.ok(!css.includes('/* Optical Glass Surfaces'));
  assert.ok(!css.includes('/* Damped-Spring Choreography */'));
  assert.ok(css.includes('box-shadow: none !important;'));
});
