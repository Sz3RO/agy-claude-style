import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pluginDataDir } from './paths.mjs';

export const DARK_THEME_PRESETS = Object.freeze([
  'claude-warm-dark',
  'claude-midnight',
  'prism-obsidian',
  'aurora-gemini',
  'aurora-emerald',
  'aurora-amethyst'
]);

export const LIGHT_THEME_PRESETS = Object.freeze([
  'claude-warm-light',
  'prism-crystal'
]);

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

export const SCENE_PRESETS = Object.freeze({
  full: Object.freeze({
    id: 'full',
    label: 'Full Visuals',
    opticalGlass: true,
    springChoreography: true,
    homeRipple: true,
    floatingComposer: true,
    topBarSwitcher: true,
    codeBlockCollapse: true,
    caretMotion: 'glide',
    caretGlow: true
  }),
  focus: Object.freeze({
    id: 'focus',
    label: 'Deep Focus',
    opticalGlass: false,
    springChoreography: true,
    homeRipple: false,
    floatingComposer: true,
    topBarSwitcher: true,
    codeBlockCollapse: true,
    caretMotion: 'glide',
    caretGlow: true,
    mascotMode: 'off'
  }),
  eco: Object.freeze({
    id: 'eco',
    label: 'Silent Eco',
    opticalGlass: false,
    springChoreography: false,
    homeRipple: false,
    floatingComposer: true,
    topBarSwitcher: true,
    codeBlockCollapse: true,
    caretMotion: 'glide',
    caretGlow: false,
    mascotMode: 'off'
  })
});

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_CUSTOM_CSS_BYTES = 64 * 1024;

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  themePreset: 'claude-warm-dark',
  themeFollowOs: false,
  themeDarkPreset: 'claude-warm-dark',
  themeLightPreset: 'claude-warm-light',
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
  compactBottomSpace: true,
  autoCheckUpdates: true,
  dismissedUpdateVersion: '',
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

function truncateUtf8Bytes(str, maxBytes) {
  if (Buffer.byteLength(str, 'utf8') <= maxBytes) return str;
  let bytes = 0;
  let end = 0;
  for (const ch of str) {
    const chBytes = Buffer.byteLength(ch, 'utf8');
    if (bytes + chBytes > maxBytes) break;
    bytes += chBytes;
    end += ch.length;
  }
  return str.slice(0, end);
}

export function isLightThemePreset(preset) {
  return LIGHT_THEME_PRESETS.includes(preset);
}

export function resolveEffectiveThemePreset(settings, osScheme = 'dark') {
  if (!settings || settings.enabled === false) return 'none';
  if (settings.themeFollowOs) {
    const scheme = osScheme === 'light' ? 'light' : 'dark';
    if (scheme === 'light') {
      return LIGHT_THEME_PRESETS.includes(settings.themeLightPreset)
        ? settings.themeLightPreset
        : DEFAULT_SETTINGS.themeLightPreset;
    }
    return DARK_THEME_PRESETS.includes(settings.themeDarkPreset)
      ? settings.themeDarkPreset
      : DEFAULT_SETTINGS.themeDarkPreset;
  }
  const migrated = settings.themePreset === 'claude-warm' ? 'claude-warm-dark' : settings.themePreset;
  return THEME_PRESETS.includes(migrated) ? migrated : DEFAULT_SETTINGS.themePreset;
}

export function detectScenePreset(settings) {
  const s = normalizeSettings(settings);
  if (
    s.enabled !== true ||
    s.floatingComposer !== true ||
    s.topBarSwitcher !== true ||
    s.codeBlockCollapse !== true ||
    s.caretMotion !== 'glide'
  ) {
    return 'custom';
  }
  if (
    s.opticalGlass === true &&
    s.springChoreography === true &&
    s.homeRipple === true &&
    s.mascotMode !== 'off' &&
    s.caretGlow === true
  ) {
    return 'full';
  }
  if (
    s.opticalGlass === false &&
    s.springChoreography === true &&
    s.homeRipple === false &&
    s.mascotMode === 'off' &&
    s.caretGlow === true
  ) {
    return 'focus';
  }
  if (
    s.opticalGlass === false &&
    s.springChoreography === false &&
    s.homeRipple === false &&
    s.mascotMode === 'off' &&
    s.caretGlow === false
  ) {
    return 'eco';
  }
  return 'custom';
}

export function applyScenePresetPatch(currentSettings, sceneId) {
  const preset = SCENE_PRESETS[sceneId];
  if (!preset) return null;
  const cur = normalizeSettings(currentSettings);
  const { id: _id, label: _label, ...fields } = preset;
  if (sceneId === 'full') {
    return {
      enabled: true,
      ...fields,
      mascotMode: cur.mascotMode !== 'off' ? cur.mascotMode : 'clawd'
    };
  }
  return { enabled: true, ...fields };
}

export function normalizeSettings(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const migratedPreset = src.themePreset === 'claude-warm' ? 'claude-warm-dark' : src.themePreset;
  const themePreset = THEME_PRESETS.includes(migratedPreset)
    ? migratedPreset
    : DEFAULT_SETTINGS.themePreset;
  const themeDarkPreset = DARK_THEME_PRESETS.includes(src.themeDarkPreset)
    ? src.themeDarkPreset
    : DEFAULT_SETTINGS.themeDarkPreset;
  const themeLightPreset = LIGHT_THEME_PRESETS.includes(src.themeLightPreset)
    ? src.themeLightPreset
    : DEFAULT_SETTINGS.themeLightPreset;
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
    customCss = truncateUtf8Bytes(customCss, MAX_CUSTOM_CSS_BYTES);
  }

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled,
    themePreset,
    themeFollowOs: typeof src.themeFollowOs === 'boolean'
      ? src.themeFollowOs
      : DEFAULT_SETTINGS.themeFollowOs,
    themeDarkPreset,
    themeLightPreset,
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
    compactBottomSpace: typeof src.compactBottomSpace === 'boolean'
      ? src.compactBottomSpace
      : DEFAULT_SETTINGS.compactBottomSpace,
    autoCheckUpdates: typeof src.autoCheckUpdates === 'boolean'
      ? src.autoCheckUpdates
      : DEFAULT_SETTINGS.autoCheckUpdates,
    dismissedUpdateVersion: typeof src.dismissedUpdateVersion === 'string' && /^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(src.dismissedUpdateVersion.trim())
      ? src.dismissedUpdateVersion.trim().replace(/^v/, '')
      : DEFAULT_SETTINGS.dismissedUpdateVersion,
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
    reload: () => {
      cached = null;
      return load();
    },
    set: save,
    reset: () => save(DEFAULT_SETTINGS)
  };
}
