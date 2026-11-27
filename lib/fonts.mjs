import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FONTS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'fonts');

export const BUNDLED_FONTS = Object.freeze([
  { file: 'JetBrainsMonoNerdFont-Regular.ttf', family: 'AgyJetBrainsMonoNF', weight: '100 599', style: 'normal', group: 'jetbrains' },
  { file: 'JetBrainsMonoNerdFont-Bold.ttf', family: 'AgyJetBrainsMonoNF', weight: '600 900', style: 'normal', group: 'jetbrains' },
  { file: 'JetBrainsMonoNerdFont-Italic.ttf', family: 'AgyJetBrainsMonoNF', weight: '100 900', style: 'italic', group: 'jetbrains' },
  { file: 'AnthropicInterface-Variable.woff2', family: 'AgyAnthropicInterface', weight: '100 900', style: 'normal', group: 'claude' },
  { file: 'AnthropicSans-Roman-Variable.woff2', family: 'AgyAnthropicSans', weight: '100 900', style: 'normal', group: 'claude' },
  { file: 'AnthropicSans-Italic-Variable.woff2', family: 'AgyAnthropicSans', weight: '100 900', style: 'italic', group: 'claude' },
  { file: 'AnthropicSerif-Roman-Variable.woff2', family: 'AgyAnthropicSerif', weight: '100 900', style: 'normal', group: 'claude' },
  { file: 'AnthropicSerif-Italic-Variable.woff2', family: 'AgyAnthropicSerif', weight: '100 900', style: 'italic', group: 'claude' },
  { file: 'AnthropicMono-Roman.woff2', family: 'AgyAnthropicMono', weight: '100 900', style: 'normal', group: 'claude' }
]);

const b64Cache = new Map();

export function fontsForPreset(fontPreset = 'jetbrains') {
  if (fontPreset === 'native') return [];
  if (fontPreset === 'jetbrains') return BUNDLED_FONTS.filter(f => f.group === 'jetbrains');
  if (fontPreset === 'claude-jb') return BUNDLED_FONTS;
  return BUNDLED_FONTS;
}

export function loadFontEntryBase64(spec) {
  if (b64Cache.has(spec.file)) return b64Cache.get(spec.file);
  const full = join(FONTS_DIR, spec.file);
  if (!existsSync(full)) return null;
  try {
    const entry = {
      file: spec.file,
      family: spec.family,
      weight: spec.weight,
      style: spec.style,
      base64: readFileSync(full).toString('base64')
    };
    b64Cache.set(spec.file, entry);
    return entry;
  } catch {
    return null;
  }
}

export function loadBundledFontsBase64(fontPreset = 'claude-jb') {
  const out = [];
  for (const spec of fontsForPreset(fontPreset)) {
    const entry = loadFontEntryBase64(spec);
    if (entry) out.push(entry);
  }
  return out;
}

export function readFontFile(fileName) {
  const spec = BUNDLED_FONTS.find(f => f.file === fileName);
  if (!spec) return null;
  const full = join(FONTS_DIR, spec.file);
  if (!existsSync(full)) return null;
  try {
    const ext = extname(spec.file).toLowerCase();
    const contentType = ext === '.woff2' ? 'font/woff2' : ext === '.ttf' ? 'font/ttf' : 'application/octet-stream';
    return { data: readFileSync(full), contentType };
  } catch {
    return null;
  }
}
