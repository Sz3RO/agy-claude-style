import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readSync, closeSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT_DIR, 'assets', 'fonts');

const WANTED = {
  'AnthropicInterface-Variable.woff2': '.vite/renderer/main_window/assets/AnthropicInterface-Variable-Cbkh73en.woff2',
  'AnthropicSans-Roman-Variable.woff2': 'resources/frame/shell/fonts/AnthropicSans-Roman-Variable.woff2',
  'AnthropicSans-Italic-Variable.woff2': 'resources/frame/shell/fonts/AnthropicSans-Italic-Variable.woff2',
  'AnthropicSerif-Roman-Variable.woff2': 'resources/frame/shell/fonts/AnthropicSerif-Roman-Variable.woff2',
  'AnthropicSerif-Italic-Variable.woff2': 'resources/frame/shell/fonts/AnthropicSerif-Italic-Variable.woff2',
  'AnthropicMono-Roman.woff2': 'resources/frame/runtime/_runtime/AnthropicMono-Roman-Web.49b8b95c950b0bee.woff2'
};

const MATCH_PREFIXES = {
  'AnthropicInterface-Variable.woff2': 'AnthropicInterface-Variable',
  'AnthropicSans-Roman-Variable.woff2': 'AnthropicSans-Roman-Variable',
  'AnthropicSans-Italic-Variable.woff2': 'AnthropicSans-Italic-Variable',
  'AnthropicSerif-Roman-Variable.woff2': 'AnthropicSerif-Roman-Variable',
  'AnthropicSerif-Italic-Variable.woff2': 'AnthropicSerif-Italic-Variable',
  'AnthropicMono-Roman.woff2': 'AnthropicMono-Roman'
};

function findClaudeAsar() {
  if (process.argv[2] && existsSync(process.argv[2])) return process.argv[2];
  if (process.platform === 'win32') {
    try {
      const loc = execFileSync(
        'powershell.exe',
        ['-NoProfile', '-Command', '(Get-AppxPackage -Name "*Claude*" | Select-Object -First 1 -ExpandProperty InstallLocation)'],
        { encoding: 'utf8' }
      ).trim();
      if (loc) {
        const candidate = join(loc, 'app', 'resources', 'app.asar');
        if (existsSync(candidate)) return candidate;
      }
    } catch {}
    const localApp = process.env.LOCALAPPDATA;
    if (localApp) {
      const candidate = join(localApp, 'AnthropicClaude', 'app.asar');
      if (existsSync(candidate)) return candidate;
    }
  } else if (process.platform === 'darwin') {
    const candidate = '/Applications/Claude.app/Contents/Resources/app.asar';
    if (existsSync(candidate)) return candidate;
  }
  return '';
}

const asarPath = findClaudeAsar();
if (!asarPath) {
  console.error('Could not find local Claude Desktop app.asar. Pass its path as an argument:');
  console.error('  node scripts/extract-claude-fonts.mjs "C:\\path\\to\\app.asar"');
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
const fd = openSync(asarPath, 'r');
try {
  const hdr = Buffer.alloc(16);
  readSync(fd, hdr, 0, 16, 0);
  const headerTotalSize = hdr.readUInt32LE(4) + 8;
  const jsonSize = hdr.readUInt32LE(12);
  const jsonBuf = Buffer.alloc(jsonSize);
  readSync(fd, jsonBuf, 0, jsonSize, 16);
  const tree = JSON.parse(jsonBuf.toString('utf8'));

  const files = [];
  (function walk(node, prefix) {
    if (!node?.files) return;
    for (const [name, child] of Object.entries(node.files)) {
      const p = prefix ? `${prefix}/${name}` : name;
      if (child.files) walk(child, p);
      else if (name.endsWith('.woff2')) files.push({ path: p, name, size: child.size, offset: Number(child.offset) });
    }
  })(tree, '');

  let count = 0;
  for (const [outName, exactPath] of Object.entries(WANTED)) {
    const entry = files.find(f => f.path === exactPath)
      || files.find(f => f.name.startsWith(MATCH_PREFIXES[outName]));
    if (!entry) {
      console.warn(`Skipped (not found): ${outName}`);
      continue;
    }
    const buf = Buffer.alloc(entry.size);
    readSync(fd, buf, 0, entry.size, headerTotalSize + entry.offset);
    if (buf.subarray(0, 4).toString('ascii') !== 'wOF2') {
      console.warn(`Skipped (invalid WOFF2 header): ${outName}`);
      continue;
    }
    writeFileSync(join(OUT_DIR, outName), buf);
    console.log(`Extracted ${outName} (${buf.length} bytes)`);
    count += 1;
  }
  console.log(`Done: extracted ${count} font file(s) into ${OUT_DIR}`);
} finally {
  closeSync(fd);
}
