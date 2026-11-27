import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FONTS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'fonts');

export const BUNDLED_FONTS = Object.freeze([
  { file: 'AnthropicInterface-Variable.woff2', family: 'AgyAnthropicInterface', weight: '100 900', style: 'normal' },
  { file: 'AnthropicSans-Roman-Variable.woff2', family: 'AgyAnthropicSans', weight: '100 900', style: 'normal' },
  { file: 'AnthropicSans-Italic-Variable.woff2', family: 'AgyAnthropicSans', weight: '100 900', style: 'italic' },
  { file: 'AnthropicSerif-Roman-Variable.woff2', family: 'AgyAnthropicSerif', weight: '100 900', style: 'normal' },
  { file: 'AnthropicSerif-Italic-Variable.woff2', family: 'AgyAnthropicSerif', weight: '100 900', style: 'italic' },
  { file: 'AnthropicMono-Roman.woff2', family: 'AgyAnthropicMono', weight: '100 900', style: 'normal' }
]);

let cachedBundle = null;

export function loadBundledFontsBase64() {
  if (cachedBundle) return cachedBundle;
  const out = [];
  for (const spec of BUNDLED_FONTS) {
    const full = join(FONTS_DIR, spec.file);
    if (!existsSync(full)) continue;
    try {
      const b64 = readFileSync(full).toString('base64');
      out.push({
        family: spec.family,
        weight: spec.weight,
        style: spec.style,
        base64: b64
      });
    } catch {}
  }
  cachedBundle = out;
  return cachedBundle;
}

export function readFontFile(fileName) {
  const spec = BUNDLED_FONTS.find(f => f.file === fileName);
  if (!spec) return null;
  const full = join(FONTS_DIR, spec.file);
  if (!existsSync(full)) return null;
  try { return readFileSync(full); } catch { return null; }
}
