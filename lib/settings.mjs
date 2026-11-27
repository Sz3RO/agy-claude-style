import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pluginDataDir } from './paths.mjs';

export const THEME_PRESETS = Object.freeze([
  'claude-warm-dark',
  'claude-warm-light',
  'claude-midnight',
  'prism-obsidian',
  'prism-crystal',
  'aurora-gemini',
  'aurora-emerald',
  'aurora-amethyst',
  'none'
]);

export const FONT_PRESETS = Object.freeze([
  'jetbrains',
  'claude',
  'claude-jb',
  'native'
]);

export const MASCOT_MODES = Object.freeze([
  'clawd',
  'cat',
  'stack',
  'off'
]);
export const MASCOT_SIZES = Object.freeze(['sm', 'md', 'lg']);

export const CARET_MOTIONS = Object.freeze(['glide', 'native']);
export const CARET_EASINGS = Object.freeze({
  ease: 'ease',
  glide: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
  settle: 'cubic-bezier(0.22, 1, 0.36, 1)'
});

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_CUSTOM_CSS_BYTES = 64 * 1024;

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  themePreset: 'claude-warm-dark',
  fontPreset: 'jetbrains',
  editorialTypography: true,
  floatingComposer: true,
  opticalGlass: true,
  springChoreography: true,
  topBarSwitcher: true,
  mascotMode: 'clawd',
  mascotSize: 'md',
  homeRipple: true,
  codeBlockCollapse: true,
  caretMotion: 'glide',
  caretDurationMs: 80,
  caretEasing: 'ease',
  caretWidth: 2,
  caretGlow: true,
  caretColorMode: 'accent',
  caretCustomColor: '#D97757',
  customCss: ''
});

function clampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function normalizeSettings(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const migratedPreset = src.themePreset === 'claude-warm' ? 'claude-warm-dark' : src.themePreset;
  const themePreset = THEME_PRESETS.includes(migratedPreset)
    ? migratedPreset
    : DEFAULT_SETTINGS.themePreset;
  const fontPreset = FONT_PRESETS.includes(src.fontPreset)
    ? src.fontPreset
    : DEFAULT_SETTINGS.fontPreset;
  const mascotMode = MASCOT_MODES.includes(src.mascotMode)
    ? src.mascotMode
    : DEFAULT_SETTINGS.mascotMode;
  const mascotSize = MASCOT_SIZES.includes(src.mascotSize)
    ? src.mascotSize
    : DEFAULT_SETTINGS.mascotSize;
  const migratedMotion = src.caretMotion === 'smooth' ? 'glide' : src.caretMotion;
  const caretMotion = CARET_MOTIONS.includes(migratedMotion)
    ? migratedMotion
    : DEFAULT_SETTINGS.caretMotion;
  const caretEasing = Object.hasOwn(CARET_EASINGS, src.caretEasing)
    ? src.caretEasing
    : DEFAULT_SETTINGS.caretEasing;
  const caretColorMode = src.caretColorMode === 'custom' ? 'custom' : 'accent';
  const caretCustomColor = typeof src.caretCustomColor === 'string' && HEX_COLOR_RE.test(src.caretCustomColor.trim())
    ? src.caretCustomColor.trim().toUpperCase()
    : DEFAULT_SETTINGS.caretCustomColor;
  let customCss = typeof src.customCss === 'string' ? src.customCss : '';
  if (Buffer.byteLength(customCss, 'utf8') > MAX_CUSTOM_CSS_BYTES) {
    customCss = customCss.slice(0, MAX_CUSTOM_CSS_BYTES);
  }

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled,
    themePreset,
    fontPreset,
    editorialTypography: typeof src.editorialTypography === 'boolean'
      ? src.editorialTypography
      : DEFAULT_SETTINGS.editorialTypography,
    floatingComposer: typeof src.floatingComposer === 'boolean'
      ? src.floatingComposer
      : DEFAULT_SETTINGS.floatingComposer,
    opticalGlass: typeof src.opticalGlass === 'boolean'
      ? src.opticalGlass
      : DEFAULT_SETTINGS.opticalGlass,
    springChoreography: typeof src.springChoreography === 'boolean'
      ? src.springChoreography
      : DEFAULT_SETTINGS.springChoreography,
    topBarSwitcher: typeof src.topBarSwitcher === 'boolean'
      ? src.topBarSwitcher
      : DEFAULT_SETTINGS.topBarSwitcher,
    mascotMode,
    mascotSize,
    homeRipple: typeof src.homeRipple === 'boolean'
      ? src.homeRipple
      : DEFAULT_SETTINGS.homeRipple,
    codeBlockCollapse: typeof src.codeBlockCollapse === 'boolean'
      ? src.codeBlockCollapse
      : DEFAULT_SETTINGS.codeBlockCollapse,
    caretMotion,
    caretDurationMs: Math.round(clampNumber(src.caretDurationMs, 35, 160, DEFAULT_SETTINGS.caretDurationMs)),
    caretEasing,
    caretWidth: Math.round(clampNumber(src.caretWidth, 1, 4, DEFAULT_SETTINGS.caretWidth) * 2) / 2,
    caretGlow: typeof src.caretGlow === 'boolean' ? src.caretGlow : DEFAULT_SETTINGS.caretGlow,
    caretColorMode,
    caretCustomColor,
    customCss
  };
}

export function createSettingsStore(dataDir = pluginDataDir()) {
  const filePath = join(dataDir, 'settings.json');
  let cached = null;

  const load = () => {
    if (cached) return { ...cached };
    try {
      if (existsSync(filePath)) {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
        cached = normalizeSettings(parsed);
        return { ...cached };
      }
    } catch {}
    cached = { ...DEFAULT_SETTINGS };
    return { ...cached };
  };

  const save = (patch = {}) => {
    const next = normalizeSettings({ ...load(), ...patch });
    mkdirSync(dataDir, { recursive: true });
    const tmpPath = `${filePath}.${process.pid}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
    renameSync(tmpPath, filePath);
    cached = next;
    return { ...cached };
  };

  return {
    filePath,
    get: load,
    set: save,
    reset: () => save(DEFAULT_SETTINGS)
  };
}
