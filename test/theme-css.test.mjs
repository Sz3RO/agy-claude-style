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
  const css = buildThemeCss(normalizeSettings({ ...DEFAULT_SETTINGS, opticalGlass: true, floatingComposer: true }));

  // Antigravity 2.30+ polished selectors
  assert.ok(css.includes('.agy-aux-tab'), 'Styles .agy-aux-tab');
  assert.ok(css.includes('.agy-sidebar-row[data-selected="true"]'), 'Styles active .agy-sidebar-row');
  assert.ok(css.includes('.agy-sidebar-row[aria-current="page"]::before'), 'Adds active indicator for aria-current');
  assert.ok(css.includes('.agy-sidebar-row .agy-row-actions'), 'Styles sidebar row actions fade');
  assert.match(css, /\.agy-row-actions\s*\{[^}]*linear-gradient\(/, 'Uses opaque fade on .agy-row-actions');
  assert.ok(css.includes('.agy-aux-tab:hover .agy-hover-actions'), 'Scopes aux-tab hover actions to :hover/:focus-within');
  assert.doesNotMatch(css, /\.agy-aux-tab \.agy-hover-actions\s*\{/, 'Does not force pointer-events unconditionally on hidden aux-tab actions');

  // Takeover / side-question cards preserve Tailwind v4 layout & z-index
  const takeoverMatch = css.match(/\[data-testid="interaction-takeover-card"\],\s*\[data-testid="side-question-panel"\]\s*\{([^}]*)\}/);
  assert.ok(takeoverMatch, 'Styles ask_question/permission takeover card & side-question panel');
  assert.ok(!takeoverMatch[1].includes('position:'), 'Does not override Tailwind v4 position on takeover cards');
  assert.ok(!takeoverMatch[1].includes('z-index:'), 'Does not clamp z-index on takeover cards');

  // Code block surface uses overflow: clip so sticky toggle works
  assert.ok(css.includes('[data-testid="conversation-view"] pre:has(> .md-code-surface)'), 'Removes outer square pre box cleanly');
  const codeSurfMatch = css.match(/\.md-code-surface\s*\{([^}]*)\}/);
  assert.ok(codeSurfMatch && codeSurfMatch[1].includes('overflow: clip;'), 'Uses overflow: clip on .md-code-surface');

  // floatingComposer emitted BEFORE opticalGlass so glass background & shadow win
  const floatingIdx = css.indexOf('/* Floating Composer Card */');
  const glassIdx = css.indexOf('/* Optical Glass Surfaces');
  assert.ok(floatingIdx > 0 && glassIdx > floatingIdx, 'Emits Floating Composer before Optical Glass');

  // No backdrop-filter on scrolling user-message-bubble
  const bubbleGlassBlock = css.slice(glassIdx).match(/html:not\(\[data-agy-user-bubble\]\) \[data-testid="user-message-bubble"\]\s*\{([^}]*)\}/);
  assert.ok(bubbleGlassBlock, 'Styles user-message-bubble in opticalGlass');
  assert.ok(!bubbleGlassBlock[1].includes('backdrop-filter'), 'Does not put backdrop-filter on scrolling user bubbles');

  // Terminal no-backdrop-filter GPU protection (including dropdowns inside terminal panels)
  assert.ok(css.includes('[data-testid="bottom-terminal-panel"]'), 'Covers bottom-terminal-panel');
  assert.ok(css.includes('[data-testid="terminal-tab-surface"]'), 'Covers terminal-tab-surface');
  assert.match(css, /\.xterm[\s\S]*backdrop-filter:\s*none\s*!important;/, 'Disables backdrop-filter on .xterm');
  assert.ok(css.includes('[role="menu"]:not(.xterm *):not([data-testid="bottom-terminal-panel"] *):not([data-testid="terminal-tab-surface"] *)'), 'Excludes terminal panels from menu blur');

  // Embedded browser hole protection
  assert.ok(css.includes(':not(.browser-hole-ancestor)'), 'Preserves .browser-hole-ancestor transparency');

  // Interactive widgets: topbar scrolling & active chip, mascot pointer-events, ripple z-index, Monaco font guard
  assert.ok(css.includes('max-height: calc(100vh - 44px);'), 'Caps topbar popover height');
  assert.ok(css.includes('.agy-cs-pop-chip[data-active="true"]'), 'Styles active scene chip in topbar');
  assert.match(css, /#agy-cs-mascot\s*\{[^}]*pointer-events:\s*none;/, 'Sets mascot wrapper pointer-events: none');
  assert.ok(css.includes('#agy-cs-mascot .agy-cs-crab-sprite'), 'Restores pointer-events on mascot sprite/cat slots');
  assert.match(css, /#agy-cs-ripple-canvas\s*\{[^}]*z-index:\s*1;/, 'Keeps ripple canvas at z-index: 1');
  assert.ok(css.includes('code:not(.xterm *):not(.monaco-editor *)'), 'Excludes Monaco editor from code font override');
  assert.ok(css.includes('#agy-cs-mascot[data-rainbow="true"]'), 'Includes reduced-motion guard for mascot rainbow');
});

test('buildThemeCss omits optical glass, topbar blur, and spring animations in Silent Eco settings', () => {
  const eco = normalizeSettings({
    opticalGlass: false,
    springChoreography: false,
    caretGlow: false
  });
  const css = buildThemeCss(eco);
  assert.ok(!css.includes('/* Optical Glass Surfaces'));
  assert.ok(!css.includes('/* Damped-Spring Choreography */'));
  assert.ok(css.includes('box-shadow: none !important;'));
  const pillMatch = css.match(/\.agy-cs-topbar-pill\s*\{([^}]*)\}/);
  assert.ok(pillMatch && pillMatch[1].includes('backdrop-filter: none;'), 'Disables topbar pill blur when opticalGlass is false');
});

test('buildThemeCss trims native 75cqh bottom spacer only when compactBottomSpace is enabled', () => {
  const onCss = buildThemeCss(normalizeSettings({ compactBottomSpace: true }));
  assert.ok(onCss.includes('[data-testid="autoscroll-viewport"] .flex.items-start[style*="min-height"][style*="cqh"]'));
  assert.ok(onCss.includes('min-height: 0 !important;'));

  const offCss = buildThemeCss(normalizeSettings({ compactBottomSpace: false }));
  assert.ok(!offCss.includes('[style*="cqh"]'));
});
