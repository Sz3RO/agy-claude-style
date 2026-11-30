import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { readFontFile } from './fonts.mjs';
import { applyScenePresetPatch, detectScenePreset, resolveEffectiveThemePreset } from './settings.mjs';

function findPreloadJs(env) {
  const candidates = [
    env.ANTIGRAVITY_APP_DATA_DIR && join(env.ANTIGRAVITY_APP_DATA_DIR, 'lib', 'node_modules', 'sidecar_sdk', 'preload.js'),
    join(homedir(), '.gemini', 'antigravity', 'lib', 'node_modules', 'sidecar_sdk', 'preload.js')
  ].filter(Boolean);
  for (const p of candidates) {
    if (existsSync(p)) {
      try { return readFileSync(p, 'utf8'); } catch {}
    }
  }
  return '';
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isLoopbackHost(hostHeader) {
  if (!hostHeader || typeof hostHeader !== 'string') return false;
  const trimmed = hostHeader.trim().toLowerCase();
  if (trimmed.startsWith('[')) {
    const close = trimmed.indexOf(']');
    if (close < 0) return false;
    return trimmed.slice(0, close + 1) === '[::1]';
  }
  const hostname = trimmed.split(':')[0];
  return hostname === '127.0.0.1' || hostname === 'localhost';
}

function isLoopbackOrigin(originHeader) {
  if (!originHeader) return true;
  try {
    const parsed = new URL(originHeader);
    return parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost' || parsed.hostname === '[::1]';
  } catch {
    return false;
  }
}

function readJsonBody(req, maxBytes = 96 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;
    const finish = (err, value) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(value);
    };
    req.on('data', chunk => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        finish(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) { finish(null, {}); return; }
      try { finish(null, JSON.parse(raw)); }
      catch { finish(new Error('Invalid JSON')); }
    });
    req.on('error', err => finish(err));
  });
}

function renderHtml(version) {
  const safeVersionHtml = escapeHtml(version);
  const safeVersionJs = JSON.stringify(String(version)).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Claude Style</title>
  <script src="/preload.js"></script>
  <style>
    @font-face {
      font-family: "AgyJetBrainsMonoNF";
      src: url("/fonts/JetBrainsMonoNerdFont-Regular.ttf") format("truetype");
      font-weight: 100 599;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "AgyJetBrainsMonoNF";
      src: url("/fonts/JetBrainsMonoNerdFont-Bold.ttf") format("truetype");
      font-weight: 600 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "AgyJetBrainsMonoNF";
      src: url("/fonts/JetBrainsMonoNerdFont-Italic.ttf") format("truetype");
      font-weight: 100 900;
      font-style: italic;
      font-display: swap;
    }
    @font-face {
      font-family: "AgyAnthropicSans";
      src: url("/fonts/AnthropicSans-Roman-Variable.woff2") format("woff2");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "AgyAnthropicInterface";
      src: url("/fonts/AnthropicInterface-Variable.woff2") format("woff2");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    /* Fully namespaced (--cs-*) so Antigravity's /preload.js tokens never collide */
    :root {
      --cs-bg: #1B1A18;
      --cs-surface: #242320;
      --cs-surface-2: #2D2C28;
      --cs-surface-hover: #34332E;
      --cs-fg: #F1F0E8;
      --cs-muted: #A6A398;
      --cs-subtle: #827F75;
      --cs-accent: #D97757;
      --cs-accent-fg: #191817;
      --cs-accent-hover: #E48566;
      --cs-accent-soft: color-mix(in srgb, var(--cs-accent) 16%, transparent);
      --cs-border: rgba(241, 240, 232, 0.10);
      --cs-border-strong: rgba(241, 240, 232, 0.18);
      --cs-ok: #5EC287;
      --cs-ok-soft: rgba(94, 194, 135, 0.14);
      --cs-warn: #E8B15C;
      --cs-warn-soft: rgba(232, 177, 92, 0.14);
      --cs-track: #3B3A35;
      --cs-knob: #D8D6CD;
      --cs-pg-bg: #1B1A18;
      --cs-font: "AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "Segoe UI Variable Text", "Noto Sans", monospace, sans-serif;
    }

    html[data-panel-theme="light"],
    body[data-panel-theme="light"] {
      --cs-bg: #FAF9F5;
      --cs-surface: #FFFFFF;
      --cs-surface-2: #F3F1EA;
      --cs-surface-hover: #EBE7DC;
      --cs-fg: #1F1E1C;
      --cs-muted: #666259;
      --cs-subtle: #8C877C;
      --cs-accent: #C15F3C;
      --cs-accent-fg: #FAF9F5;
      --cs-accent-hover: #AD5130;
      --cs-accent-soft: color-mix(in srgb, var(--cs-accent) 13%, transparent);
      --cs-border: rgba(31, 30, 28, 0.11);
      --cs-border-strong: rgba(31, 30, 28, 0.20);
      --cs-ok: #2D8A56;
      --cs-ok-soft: rgba(45, 138, 86, 0.12);
      --cs-warn: #B2761F;
      --cs-warn-soft: rgba(178, 118, 31, 0.12);
      --cs-track: #D5D0C3;
      --cs-knob: #FFFFFF;
      --cs-pg-bg: #FAF9F5;
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      background: var(--cs-bg) !important;
      color: var(--cs-fg) !important;
      font-family: var(--cs-font) !important;
      font-size: 13px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    button, input, select, textarea:not(#customCss) { font-family: var(--cs-font) !important; }

    .shell {
      max-width: 680px;
      margin: 0 auto;
      padding: 18px 16px 28px;
    }

    /* Header */
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--cs-border);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-mark {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--cs-accent-soft);
      border: 1px solid color-mix(in srgb, var(--cs-accent) 35%, transparent);
      display: grid;
      place-items: center;
      color: var(--cs-accent);
      font-size: 15px;
      flex-shrink: 0;
    }
    .brand-title {
      font-size: 15px;
      font-weight: 600;
      color: var(--cs-fg);
      letter-spacing: -0.01em;
    }
    .brand-ver {
      font-size: 11px;
      color: var(--cs-muted);
      background: var(--cs-surface-2);
      border: 1px solid var(--cs-border);
      padding: 1px 7px;
      border-radius: 999px;
      margin-left: 4px;
      font-weight: 500;
    }
    .header-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .status-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 500;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--cs-border);
      background: var(--cs-surface);
      color: var(--cs-muted);
    }
    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--cs-warn);
    }
    .status-pill.ok {
      color: var(--cs-ok);
      background: var(--cs-ok-soft);
      border-color: rgba(94, 194, 135, 0.32);
    }
    .status-pill.ok .status-dot { background: var(--cs-ok); }
    .status-pill.warn {
      color: var(--cs-warn);
      background: var(--cs-warn-soft);
      border-color: rgba(232, 177, 92, 0.32);
    }

    /* Cards & Sections */
    .card {
      background: var(--cs-surface);
      border: 1px solid var(--cs-border);
      border-radius: 14px;
      padding: 16px;
      margin-bottom: 14px;
    }
    .card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;
    }
    .card-title {
      margin: 0;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--cs-muted);
    }

    /* Rows */
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 10px 0;
      border-top: 1px solid var(--cs-border);
    }
    .row:first-of-type { border-top: none; padding-top: 0; }
    .row:last-of-type { padding-bottom: 0; }
    .row-info { min-width: 0; flex: 1; }
    .row-label {
      display: block;
      font-size: 13px;
      font-weight: 500;
      color: var(--cs-fg);
    }
    .row-desc {
      display: block;
      font-size: 11.5px;
      color: var(--cs-muted);
      margin-top: 2px;
    }

    /* Scene Preset Strip */
    .scene-strip {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 14px;
    }
    .scene-btn {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 9px 11px;
      border-radius: 11px;
      background: var(--cs-surface-2);
      border: 1.5px solid var(--cs-border);
      color: var(--cs-fg);
      cursor: pointer;
      text-align: left;
      transition: border-color 140ms ease, background-color 140ms ease, transform 100ms ease;
    }
    .scene-btn:hover {
      background: var(--cs-surface-hover);
      border-color: var(--cs-border-strong);
    }
    .scene-btn:active { transform: translateY(1px); }
    .scene-btn[data-active="true"] {
      border-color: var(--cs-accent);
      background: linear-gradient(135deg, color-mix(in srgb, var(--cs-accent) 16%, transparent), color-mix(in srgb, var(--cs-accent) 4%, transparent));
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--cs-accent) 24%, transparent);
    }
    .scene-title {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--cs-fg);
    }
    .scene-sub {
      font-size: 10.5px;
      color: var(--cs-muted);
    }

    /* Select inputs for OS light/dark pairing */
    .cs-select {
      background: var(--cs-bg);
      color: var(--cs-fg);
      border: 1px solid var(--cs-border-strong);
      border-radius: 8px;
      padding: 5px 9px;
      font-size: 12px;
      outline: none;
      cursor: pointer;
    }
    .cs-select:focus { border-color: var(--cs-accent); }
    .os-pair-row {
      display: none;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      padding: 10px 12px;
      margin: 6px 0 12px;
      border-radius: 10px;
      background: var(--cs-surface-2);
      border: 1px solid var(--cs-border);
    }
    .os-pair-row[data-show="true"] { display: grid; }
    .os-pair-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .os-pair-label {
      font-size: 11px;
      color: var(--cs-muted);
      font-weight: 500;
    }

    /* Theme Swatch Grid */
    .theme-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    @media (max-width: 440px) {
      .theme-grid { grid-template-columns: 1fr; }
    }
    .theme-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 10px 12px;
      border-radius: 11px;
      background: var(--cs-surface-2);
      border: 1.5px solid var(--cs-border);
      cursor: pointer;
      text-align: left;
      color: var(--cs-fg);
      transition: border-color 140ms ease, background-color 140ms ease, transform 120ms ease;
    }
    .theme-card:hover {
      background: var(--cs-surface-hover);
      border-color: var(--cs-border-strong);
    }
    .theme-card[data-active="true"] {
      border-color: var(--cs-accent);
      background: linear-gradient(135deg, color-mix(in srgb, var(--cs-accent) 14%, transparent), color-mix(in srgb, var(--cs-accent) 4%, transparent));
      box-shadow: 0 0 0 1px color-mix(in srgb, var(--cs-accent) 25%, transparent);
    }
    .swatch {
      width: 34px;
      height: 26px;
      border-radius: 7px;
      overflow: hidden;
      display: flex;
      border: 1px solid rgba(255,255,255,0.14);
      flex-shrink: 0;
    }
    .swatch-s { width: 32%; height: 100%; }
    .swatch-b { flex: 1; height: 100%; position: relative; }
    .swatch-dot {
      position: absolute;
      right: 4px;
      bottom: 4px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }
    .theme-name {
      display: block;
      font-size: 12.5px;
      font-weight: 600;
      color: var(--cs-fg);
    }
    .theme-sub {
      display: block;
      font-size: 11px;
      color: var(--cs-muted);
    }

    /* Toggle Switch */
    .switch {
      position: relative;
      display: inline-block;
      width: 38px;
      height: 22px;
      flex-shrink: 0;
    }
    .switch input {
      opacity: 0;
      width: 0;
      height: 0;
      position: absolute;
    }
    .slider-track {
      position: absolute;
      inset: 0;
      background: var(--cs-track);
      border: 1px solid var(--cs-border-strong);
      border-radius: 999px;
      cursor: pointer;
      transition: background-color 160ms ease, border-color 160ms ease;
    }
    .slider-track::after {
      content: "";
      position: absolute;
      width: 16px;
      height: 16px;
      left: 2px;
      top: 2px;
      border-radius: 50%;
      background: var(--cs-knob);
      transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease;
    }
    .switch input:checked + .slider-track {
      background: var(--cs-accent);
      border-color: var(--cs-accent);
    }
    .switch input:checked + .slider-track::after {
      transform: translateX(16px);
      background: #FFFFFF;
    }

    /* Segmented Control */
    .seg {
      display: inline-flex;
      background: var(--cs-bg);
      border: 1px solid var(--cs-border);
      border-radius: 9px;
      padding: 2px;
      gap: 2px;
    }
    .seg button {
      background: transparent;
      color: var(--cs-muted);
      border: none;
      border-radius: 7px;
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease;
    }
    .seg button:hover { color: var(--cs-fg); }
    .seg button[data-active="true"] {
      background: var(--cs-accent);
      color: var(--cs-accent-fg);
      font-weight: 600;
    }

    /* Range & Color Inputs */
    .range-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .range-val {
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      color: var(--cs-fg);
      background: var(--cs-bg);
      border: 1px solid var(--cs-border);
      border-radius: 6px;
      padding: 2px 7px;
      min-width: 52px;
      text-align: center;
    }
    input[type="range"] {
      -webkit-appearance: none;
      appearance: none;
      width: 136px;
      height: 5px;
      border-radius: 999px;
      background: var(--cs-track);
      outline: none;
      cursor: pointer;
    }
    input[type="range"]::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 15px;
      height: 15px;
      border-radius: 50%;
      background: var(--cs-accent);
      border: 2px solid #FAF9F5;
      box-shadow: 0 1px 4px rgba(0,0,0,0.45);
      cursor: pointer;
    }
    input[type="color"] {
      width: 30px;
      height: 28px;
      padding: 2px;
      background: var(--cs-bg);
      border: 1px solid var(--cs-border-strong);
      border-radius: 7px;
      cursor: pointer;
    }

    /* Live Playground */
    .playground {
      position: relative;
      margin-top: 12px;
    }
    #caret-playground {
      width: 100%;
      min-height: 64px;
      resize: vertical;
      padding: 11px 13px;
      border-radius: 12px;
      background: var(--cs-pg-bg);
      color: var(--cs-fg);
      border: 1px solid color-mix(in srgb, var(--cs-accent) 34%, transparent);
      font-family: inherit;
      font-size: 13px;
      line-height: 1.55;
      outline: none;
      transition: border-color 140ms ease, box-shadow 160ms ease;
    }
    #caret-playground::placeholder { color: var(--cs-subtle); }
    #caret-playground:focus {
      border-color: var(--cs-accent);
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--cs-accent) 18%, transparent);
    }
    @keyframes pg-blink { 50% { opacity: 0; } }
    #pg-caret {
      position: absolute;
      top: 0; left: 0;
      width: 2px; height: 19px;
      border-radius: 1px;
      background: var(--cs-accent);
      pointer-events: none;
      visibility: hidden;
      will-change: transform;
      transition: transform 80ms ease;
      animation: pg-blink 1000ms step-end infinite;
      z-index: 20;
    }

    /* Custom CSS & Buttons */
    #customCss {
      width: 100%;
      min-height: 86px;
      resize: vertical;
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--cs-bg);
      color: var(--cs-fg);
      border: 1px solid var(--cs-border);
      font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      outline: none;
    }
    #customCss::placeholder { color: var(--cs-subtle); }
    #customCss:focus { border-color: var(--cs-accent); }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 10px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      border-radius: 8px;
      padding: 7px 14px;
      font-family: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
    }
    .btn:active { transform: translateY(1px); }
    .btn-primary {
      background: var(--cs-accent);
      color: var(--cs-accent-fg);
      border: 1px solid transparent;
    }
    .btn-primary:hover { background: var(--cs-accent-hover); }
    .btn-secondary {
      background: var(--cs-surface-2);
      color: var(--cs-fg);
      border: 1px solid var(--cs-border-strong);
    }
    .btn-secondary:hover { background: var(--cs-surface-hover); }
    .btn-ghost {
      background: transparent;
      color: var(--cs-muted);
      border: 1px solid var(--cs-border);
      padding: 4px 10px;
      font-size: 11.5px;
      font-weight: 500;
    }
    .btn-ghost:hover { color: var(--cs-fg); background: var(--cs-surface-2); }

    .footer-note {
      font-size: 11.5px;
      color: var(--cs-muted);
      margin-top: 10px;
    }
    .update-banner {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px 14px;
      margin-bottom: 14px;
      border-radius: 13px;
      background: linear-gradient(135deg, color-mix(in srgb, var(--cs-accent) 18%, var(--cs-surface)), var(--cs-surface));
      border: 1.5px solid color-mix(in srgb, var(--cs-accent) 55%, var(--cs-border));
    }
    .update-banner[data-show="true"] { display: flex; }
    .update-banner-info { min-width: 0; flex: 1; }
    .update-banner-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--cs-fg);
    }
    .update-banner-sub {
      font-size: 11.5px;
      color: var(--cs-muted);
      margin-top: 2px;
    }
    .update-banner-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    a.btn { text-decoration: none; }
    .toast {
      position: fixed;
      right: 16px;
      bottom: 16px;
      background: var(--cs-surface-2);
      color: var(--cs-fg);
      border: 1px solid color-mix(in srgb, var(--cs-accent) 45%, transparent);
      border-radius: 10px;
      padding: 8px 13px;
      font-size: 12px;
      font-weight: 500;
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
      opacity: 0;
      transform: translateY(6px);
      pointer-events: none;
      transition: opacity 160ms ease, transform 160ms ease;
      z-index: 999;
    }
    .toast[data-show="true"] {
      opacity: 1;
      transform: translateY(0);
    }
  </style>
</head>
<body>
  <div class="shell">
    <div class="header">
      <div class="brand">
        <div class="brand-mark">✦</div>
        <div>
          <span class="brand-title">Claude Style</span>
          <span class="brand-ver">v${safeVersionHtml}</span>
        </div>
      </div>
      <div class="header-right">
        <span id="cdp-badge" class="status-pill warn"><span class="status-dot"></span><span id="cdp-text">Connecting…</span></span>
        <button id="restartBtn" class="btn btn-ghost" title="Khởi động lại tiến trình sidecar">Reload</button>
      </div>
    </div>

    <div id="updateBanner" class="update-banner" role="status">
      <div class="update-banner-info">
        <div class="update-banner-title" id="updateBannerTitle">Có bản cập nhật mới</div>
        <div class="update-banner-sub" id="updateBannerSub"></div>
      </div>
      <div class="update-banner-actions">
        <button type="button" id="updateApplyBtn" class="btn btn-primary">Cập nhật ngay</button>
        <a id="updateReleaseLink" class="btn btn-secondary" href="https://github.com/Sz3RO/agy-claude-style" target="_blank" rel="noopener noreferrer">GitHub</a>
        <button type="button" id="updateDismissBtn" class="btn btn-ghost">Bỏ qua</button>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">Scene Presets · 1 chạm</h3>
        <span id="sceneBadge" class="brand-ver">Custom</span>
      </div>
      <div class="scene-strip" id="sceneStrip">
        <button type="button" class="scene-btn" data-scene="full">
          <span class="scene-title">✦ Full Visuals</span>
          <span class="scene-sub">Glass · Spring · 2D Ripple · Mascot</span>
        </button>
        <button type="button" class="scene-btn" data-scene="focus">
          <span class="scene-title">◎ Deep Focus</span>
          <span class="scene-sub">Sạch mắt · Spring + Glide Caret</span>
        </button>
        <button type="button" class="scene-btn" data-scene="eco">
          <span class="scene-title">⚡ Silent Eco</span>
          <span class="scene-sub">0% FX nền · Nhẹ pin tối đa</span>
        </button>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">Theme &amp; Bề mặt</h3>
        <label class="switch" title="Bật/tắt toàn bộ plugin">
          <input id="enabled" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>

      <div class="row" style="padding-top:0;border-top:none;margin-bottom:8px;">
        <div class="row-info">
          <span class="row-label">Auto Follow OS Light/Dark</span>
          <span class="row-desc" id="osSchemeHint">Tự đổi giữa preset Tối / Sáng theo chế độ hệ điều hành</span>
        </div>
        <label class="switch" title="Tự đồng bộ Light/Dark theo OS">
          <input id="themeFollowOs" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>

      <div class="os-pair-row" id="osPairRow">
        <label class="os-pair-field">
          <span class="os-pair-label">Preset khi OS tối (Dark)</span>
          <select id="themeDarkPreset" class="cs-select">
            <option value="claude-warm-dark">Claude Warm Dark</option>
            <option value="claude-midnight">Claude Midnight</option>
            <option value="prism-obsidian">Prism Obsidian</option>
            <option value="aurora-gemini">Aurora Gemini</option>
            <option value="aurora-emerald">Aurora Emerald</option>
            <option value="aurora-amethyst">Aurora Amethyst</option>
          </select>
        </label>
        <label class="os-pair-field">
          <span class="os-pair-label">Preset khi OS sáng (Light)</span>
          <select id="themeLightPreset" class="cs-select">
            <option value="claude-warm-light">Claude Warm Light</option>
            <option value="prism-crystal">Prism Crystal</option>
          </select>
        </label>
      </div>

      <div class="theme-grid" id="themeGrid">
        <button type="button" class="theme-card" data-preset="claude-warm-dark">
          <span class="swatch">
            <span class="swatch-s" style="background:#1F1E1C"></span>
            <span class="swatch-b" style="background:#262624"><span class="swatch-dot" style="background:#D97757"></span></span>
          </span>
          <span><span class="theme-name">Claude Warm Dark</span><span class="theme-sub">Charcoal ấm · Terracotta</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="claude-warm-light">
          <span class="swatch">
            <span class="swatch-s" style="background:#F3F1EA"></span>
            <span class="swatch-b" style="background:#FAF9F5"><span class="swatch-dot" style="background:#C15F3C"></span></span>
          </span>
          <span><span class="theme-name">Claude Warm Light</span><span class="theme-sub">Parchment sáng · Clay</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="claude-midnight">
          <span class="swatch">
            <span class="swatch-s" style="background:#111110"></span>
            <span class="swatch-b" style="background:#161615"><span class="swatch-dot" style="background:#E07D5C"></span></span>
          </span>
          <span><span class="theme-name">Claude Midnight</span><span class="theme-sub">Obsidian sâu · Ember</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="prism-obsidian">
          <span class="swatch">
            <span class="swatch-s" style="background:#09090B"></span>
            <span class="swatch-b" style="background:#0E0E11"><span class="swatch-dot" style="background:#4F8BFF"></span></span>
          </span>
          <span><span class="theme-name">Prism Obsidian</span><span class="theme-sub">Deep Space · Optical Blue</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="prism-crystal">
          <span class="swatch">
            <span class="swatch-s" style="background:#E8EEF6"></span>
            <span class="swatch-b" style="background:#F4F7FB"><span class="swatch-dot" style="background:#2563EB"></span></span>
          </span>
          <span><span class="theme-name">Prism Crystal</span><span class="theme-sub">Daylight Cool · Sapphire</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="aurora-gemini">
          <span class="swatch">
            <span class="swatch-s" style="background:#0D0E14"></span>
            <span class="swatch-b" style="background:linear-gradient(135deg,#1A2444,#24193A)"><span class="swatch-dot" style="background:#7AA2F7"></span></span>
          </span>
          <span><span class="theme-name">Aurora Gemini</span><span class="theme-sub">Kính mờ cực quang · Xanh tím</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="aurora-emerald">
          <span class="swatch">
            <span class="swatch-s" style="background:#091011"></span>
            <span class="swatch-b" style="background:linear-gradient(135deg,#102C2E,#112233)"><span class="swatch-dot" style="background:#2DD4BF"></span></span>
          </span>
          <span><span class="theme-name">Aurora Emerald</span><span class="theme-sub">Kính mờ ngọc lục bảo · Cyan</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="aurora-amethyst">
          <span class="swatch">
            <span class="swatch-s" style="background:#0E0C14"></span>
            <span class="swatch-b" style="background:linear-gradient(135deg,#25193D,#2D172B)"><span class="swatch-dot" style="background:#B794F4"></span></span>
          </span>
          <span><span class="theme-name">Aurora Amethyst</span><span class="theme-sub">Kính mờ thạch anh tím · Violet</span></span>
        </button>
        <button type="button" class="theme-card" data-preset="none">
          <span class="swatch">
            <span class="swatch-s" style="background:#2B2D31"></span>
            <span class="swatch-b" style="background:#1E1F22"><span class="swatch-dot" style="background:#7AA2F7"></span></span>
          </span>
          <span><span class="theme-name">Native Antigravity</span><span class="theme-sub">Giữ màu gốc · Chỉ chạy FX/Caret</span></span>
        </button>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Bộ font chữ</span>
          <span class="row-desc">Font Claude Desktop trích từ máy bạn · fallback tiếng Việt chuẩn</span>
        </div>
        <div class="seg" id="fontSeg">
          <button type="button" data-font="claude">Claude</button>
          <button type="button" data-font="claude-jb">Claude+JB</button>
          <button type="button" data-font="jetbrains">JetBrains NF</button>
          <button type="button" data-font="native">Native</button>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Typography kiểu Claude</span>
          <span class="row-desc">Tiêu đề Anthropic Serif / Noto Serif và khoảng dòng thoáng</span>
        </div>
        <label class="switch">
          <input id="editorialTypography" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>
      <div class="row">
        <div class="row-info">
          <span class="row-label">Floating Composer Card</span>
          <span class="row-desc">Bo tròn 18px, đổ bóng mềm và viền phát sáng nhẹ khi focus</span>
        </div>
        <label class="switch">
          <input id="floatingComposer" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>
      <div class="row">
        <div class="row-info">
          <span class="row-label">Optical Glassmorphism</span>
          <span class="row-desc">Hiệu ứng kính mờ, viền phản quang đỉnh và ánh nền cực quang dịu</span>
        </div>
        <label class="switch">
          <input id="opticalGlass" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>
      <div class="row">
        <div class="row-info">
          <span class="row-label">Damped-Spring Choreography</span>
          <span class="row-desc">Chuyển động lò xo tắt dần cho tin nhắn, sidebar hover và nút bấm</span>
        </div>
        <label class="switch">
          <input id="springChoreography" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">Ambient FX · Mascot &amp; Workbench</h3>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Linh vật Pixel (trên ô nhập)</span>
          <span class="row-desc">Clawd 19 hoạt ảnh đa trạng thái (thinking / typing / error / happy / waking / sleeping) · click / double-click / kéo ném</span>
        </div>
        <div class="seg" id="mascotSeg">
          <button type="button" data-mascot="clawd">Clawd</button>
          <button type="button" data-mascot="cat">Cat</button>
          <button type="button" data-mascot="stack">Stack</button>
          <button type="button" data-mascot="off">Tắt</button>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Kích thước linh vật</span>
          <span class="row-desc">S (1×) · M (2× chuẩn pixel, mặc định) · L (3× cho màn hình 2K/4K)</span>
        </div>
        <div class="seg" id="mascotSizeSeg">
          <button type="button" data-msize="sm">S</button>
          <button type="button" data-msize="md">M</button>
          <button type="button" data-msize="lg">L</button>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Nút đổi theme nhanh trên Top-Bar</span>
          <span class="row-desc">Capsule kính mờ góc trên phải, chuyển theme, OS Auto &amp; Scene Preset tức thì</span>
        </div>
        <label class="switch">
          <input id="topBarSwitcher" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Character-Matrix Ripple Sea (2D Wave PDE)</span>
          <span class="row-desc">Biển mây ký tự + sóng 2D WebGL2 ở trang chủ; tự đóng băng 0% CPU khi cuộn chat</span>
        </div>
        <label class="switch">
          <input id="homeRipple" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Tự thu gọn Code Block dài</span>
          <span class="row-desc">Thu gọn khối code &gt;440px kèm nút mở rộng ngay trong khung chat</span>
        </div>
        <label class="switch">
          <input id="codeBlockCollapse" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Cắt khoảng trống thừa cuối hội thoại</span>
          <span class="row-desc">Sửa lỗi native Antigravity chừa khoảng trống lớn (75cqh) dưới tin nhắn cuối</span>
        </div>
        <label class="switch">
          <input id="compactBottomSpace" type="checkbox" />
          <span class="slider-track"></span>
        </label>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">Composer Caret Motion · GPU Glide</h3>
        <div class="seg" id="motionSeg">
          <button type="button" data-motion="glide">Glides along</button>
          <button type="button" data-motion="native">Native</button>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Thời gian trượt</span>
          <span class="row-desc">Chuẩn dsh-claude-style là 80ms trên GPU compositor</span>
        </div>
        <div class="range-wrap">
          <input id="caretDurationMs" type="range" min="35" max="160" step="5" />
          <span class="range-val" id="durVal">80ms</span>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Đường cong chuyển động</span>
          <span class="row-desc">Standard (ease) khớp 1:1 với bản gốc dsh</span>
        </div>
        <div class="seg" id="easingSeg">
          <button type="button" data-easing="ease">Standard</button>
          <button type="button" data-easing="glide">Glide</button>
          <button type="button" data-easing="settle">Settle</button>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Độ dày con trỏ</span>
          <span class="row-desc">Bề rộng vạch con trỏ tính theo pixel</span>
        </div>
        <div class="range-wrap">
          <input id="caretWidth" type="range" min="1" max="4" step="0.5" />
          <span class="range-val" id="widthVal">2px</span>
        </div>
      </div>

      <div class="row">
        <div class="row-info">
          <span class="row-label">Màu con trỏ &amp; hiệu ứng glow</span>
          <span class="row-desc">Tự theo màu điểm nhấn theme hoặc chọn màu riêng</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="seg" id="colorModeSeg">
            <button type="button" data-colormode="accent">Theme</button>
            <button type="button" data-colormode="custom">Custom</button>
          </div>
          <input id="caretCustomColor" type="color" value="#D97757" />
          <label class="switch" title="Bật/tắt phát sáng nhẹ">
            <input id="caretGlow" type="checkbox" />
            <span class="slider-track"></span>
          </label>
        </div>
      </div>

      <div class="playground">
        <textarea id="caret-playground" placeholder="Gõ nhanh hoặc nhấn giữ phím mũi tên ở đây để test độ mượt GPU Glides along..."></textarea>
        <div id="pg-caret"></div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h3 class="card-title">Cập nhật &amp; Custom CSS</h3>
      </div>
      <div class="row" style="padding-top:0;border-top:none;margin-bottom:10px;">
        <div class="row-info">
          <span class="row-label">Tự động kiểm tra cập nhật</span>
          <span class="row-desc" id="updateStatusLine">Đang dùng v${safeVersionHtml} · tự kiểm tra bản mới trên GitHub</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <button type="button" id="checkUpdateBtn" class="btn btn-ghost">Kiểm tra ngay</button>
          <label class="switch" title="Tự động kiểm tra bản mới định kỳ">
            <input id="autoCheckUpdates" type="checkbox" />
            <span class="slider-track"></span>
          </label>
        </div>
      </div>
      <textarea id="customCss" placeholder="/* Thêm CSS ghi đè tùy ý cho Antigravity 2.0 */"></textarea>
      <div class="actions">
        <button id="saveCss" class="btn btn-primary">Áp dụng CSS</button>
        <button id="resetBtn" class="btn btn-secondary">Khôi phục mặc định</button>
      </div>
      <div class="footer-note" id="status-hint">Đang kiểm tra kết nối CDP…</div>
    </div>
  </div>

  <div id="toast" class="toast">Đã lưu &amp; áp dụng</div>

  <script>
    (() => {
      const PAGE_VERSION = ${safeVersionJs};
      const token = new URLSearchParams(location.search).get('token') || '';
      const headers = () => token
        ? { 'Content-Type': 'application/json', 'x-sidecar-token': token }
        : { 'Content-Type': 'application/json' };
      const el = id => document.getElementById(id);
      const EASINGS = {
        ease: 'ease',
        glide: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
        settle: 'cubic-bezier(0.22, 1, 0.36, 1)'
      };
      let state = null;
      let toastTimer = 0;

      function showToast(msg) {
        const t = el('toast');
        t.textContent = msg;
        t.dataset.show = 'true';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { t.dataset.show = 'false'; }, 1600);
      }

      function setActive(container, attr, value) {
        for (const btn of container.querySelectorAll('[' + attr + ']')) {
          btn.dataset.active = btn.getAttribute(attr) === value ? 'true' : 'false';
        }
      }

      const PANEL_FONTS = {
        jetbrains: '"AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "Segoe UI Variable Text", "Noto Sans", monospace, sans-serif',
        claude: '"AgyAnthropicSans", "AgyAnthropicInterface", "Segoe UI Variable Text", "Noto Sans", "Segoe UI", system-ui, sans-serif',
        'claude-jb': '"AgyAnthropicSans", "AgyAnthropicInterface", "Segoe UI Variable Text", "Noto Sans", "Segoe UI", system-ui, sans-serif',
        native: '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif'
      };
      const PANEL_ACCENTS = {
        'claude-warm-dark': '#D97757',
        'claude-warm-light': '#C15F3C',
        'claude-midnight': '#E07D5C',
        'prism-obsidian': '#4F8BFF',
        'prism-crystal': '#2563EB',
        'aurora-gemini': '#7AA2F7',
        'aurora-emerald': '#2DD4BF',
        'aurora-amethyst': '#B794F4',
        none: '#D97757'
      };
      const PANEL_ACCENT_FGS = {
        'claude-warm-dark': '#191817',
        'claude-warm-light': '#FAF9F5',
        'claude-midnight': '#141312',
        'prism-obsidian': '#09090B',
        'prism-crystal': '#FFFFFF',
        'aurora-gemini': '#0F111A',
        'aurora-emerald': '#071314',
        'aurora-amethyst': '#130F1B',
        none: '#191817'
      };

      const browserOsScheme = () => (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
      let currentOsScheme = browserOsScheme();
      let currentScene = 'custom';
      let cdpConnected = false;

      function resolveEffective(s) {
        if (!s || s.enabled === false) return 'none';
        if (s.themeFollowOs) return currentOsScheme === 'light' ? (s.themeLightPreset || 'claude-warm-light') : (s.themeDarkPreset || 'claude-warm-dark');
        return s.themePreset || 'claude-warm-dark';
      }

      function fillForm(s, meta) {
        state = s;
        if (meta && meta.cdp) cdpConnected = Boolean(meta.cdp.connected);
        if (!cdpConnected) {
          currentOsScheme = browserOsScheme();
        } else if (meta && meta.osScheme) {
          currentOsScheme = meta.osScheme;
        }
        if (meta && meta.scenePreset) currentScene = meta.scenePreset;
        const eff = resolveEffective(s);
        const isLightPanel = s.enabled !== false && (eff === 'claude-warm-light' || eff === 'prism-crystal');
        const pTheme = isLightPanel ? 'light' : 'dark';
        document.documentElement.dataset.panelTheme = pTheme;
        document.body.dataset.panelTheme = pTheme;
        const activeFont = s.enabled === false ? PANEL_FONTS.native : (PANEL_FONTS[s.fontPreset || 'jetbrains'] || PANEL_FONTS.jetbrains);
        document.documentElement.style.setProperty('--cs-font', activeFont);
        const accent = PANEL_ACCENTS[eff] || '#D97757';
        const accentFg = PANEL_ACCENT_FGS[eff] || (isLightPanel ? '#FFFFFF' : '#191817');
        const accentHover = 'color-mix(in srgb, ' + accent + ' 86%, ' + (isLightPanel ? '#000000' : '#FFFFFF') + ')';
        document.documentElement.style.setProperty('--cs-accent', accent);
        document.documentElement.style.setProperty('--cs-accent-fg', accentFg);
        document.documentElement.style.setProperty('--cs-accent-hover', accentHover);
        el('enabled').checked = s.enabled;
        el('themeFollowOs').checked = Boolean(s.themeFollowOs);
        el('osPairRow').dataset.show = s.themeFollowOs ? 'true' : 'false';
        el('themeDarkPreset').value = s.themeDarkPreset || 'claude-warm-dark';
        el('themeLightPreset').value = s.themeLightPreset || 'claude-warm-light';
        el('osSchemeHint').textContent = s.themeFollowOs
          ? ('Đang theo OS (' + currentOsScheme.toUpperCase() + ') → ' + eff)
          : 'Tự đổi giữa preset Tối / Sáng theo chế độ hệ điều hành';
        setActive(el('sceneStrip'), 'data-scene', currentScene);
        const sceneNames = { full: 'Full Visuals', focus: 'Deep Focus', eco: 'Silent Eco', custom: 'Custom' };
        el('sceneBadge').textContent = sceneNames[currentScene] || 'Custom';
        setActive(el('themeGrid'), 'data-preset', s.enabled === false ? (s.themePreset || 'claude-warm-dark') : eff);
        setActive(el('fontSeg'), 'data-font', s.fontPreset || 'jetbrains');
        setActive(el('mascotSeg'), 'data-mascot', s.mascotMode || 'clawd');
        setActive(el('mascotSizeSeg'), 'data-msize', s.mascotSize || 'md');
        el('editorialTypography').checked = s.editorialTypography;
        el('floatingComposer').checked = s.floatingComposer;
        el('opticalGlass').checked = s.opticalGlass !== false;
        el('springChoreography').checked = s.springChoreography !== false;
        el('topBarSwitcher').checked = s.topBarSwitcher !== false;
        el('homeRipple').checked = s.homeRipple !== false;
        el('codeBlockCollapse').checked = s.codeBlockCollapse !== false;
        el('compactBottomSpace').checked = s.compactBottomSpace !== false;
        el('autoCheckUpdates').checked = s.autoCheckUpdates !== false;
        setActive(el('motionSeg'), 'data-motion', s.caretMotion);
        el('caretDurationMs').value = s.caretDurationMs;
        el('durVal').textContent = s.caretDurationMs + 'ms';
        setActive(el('easingSeg'), 'data-easing', s.caretEasing);
        el('caretWidth').value = s.caretWidth;
        el('widthVal').textContent = s.caretWidth + 'px';
        el('caretGlow').checked = s.caretGlow;
        setActive(el('colorModeSeg'), 'data-colormode', s.caretColorMode);
        el('caretCustomColor').value = s.caretCustomColor;
        el('caretCustomColor').style.display = s.caretColorMode === 'custom' ? 'inline-block' : 'none';
        el('customCss').value = s.customCss || '';
        applyPgStyle();
      }

      async function patch(data, label) {
        const res = await fetch('/api/settings', { method: 'POST', headers: headers(), body: JSON.stringify(data) });
        if (res.ok) {
          const out = await res.json();
          if (out.settings) fillForm(out.settings, out);
          if (label) showToast(label);
        }
      }

      let latestUpdate = null;
      let currentBootId = '';

      function renderUpdateUi(upd) {
        if (!upd || typeof upd !== 'object') return;
        latestUpdate = upd;
        const banner = el('updateBanner');
        const showBanner = Boolean(upd.updateAvailable && upd.latestVersion);
        banner.dataset.show = showBanner ? 'true' : 'false';
        if (showBanner) {
          el('updateBannerTitle').textContent = '✦ Có bản mới v' + upd.latestVersion + ' (đang dùng v' + (upd.currentVersion || PAGE_VERSION) + ')';
          el('updateBannerSub').textContent = upd.updating
            ? 'Đang chạy git pull --ff-only và khởi động lại sidecar…'
            : (upd.lastError || (upd.canAutoUpdate ? 'Bấm Cập nhật ngay để tự kéo bản mới (giữ nguyên settings & font local).' : 'Bản cài không phải git clone — hãy tải bản mới trên GitHub.'));
          const applyBtn = el('updateApplyBtn');
          applyBtn.style.display = upd.canAutoUpdate ? 'inline-flex' : 'none';
          applyBtn.disabled = Boolean(upd.updating);
          applyBtn.textContent = upd.updating ? 'Đang cập nhật…' : 'Cập nhật ngay';
          const link = el('updateReleaseLink');
          if (upd.releaseUrl) link.href = upd.releaseUrl;
          el('updateDismissBtn').style.display = upd.shouldNotify ? 'inline-flex' : 'none';
        }
        const statusLine = el('updateStatusLine');
        if (upd.lastError) {
          statusLine.textContent = 'Lỗi kiểm tra cập nhật: ' + upd.lastError;
        } else if (upd.updateAvailable && upd.latestVersion) {
          statusLine.textContent = 'Đã có bản mới v' + upd.latestVersion + ' (hiện tại v' + (upd.currentVersion || PAGE_VERSION) + ')';
        } else if (upd.checkedAt) {
          statusLine.textContent = 'Đang dùng bản mới nhất v' + (upd.currentVersion || PAGE_VERSION);
        } else {
          statusLine.textContent = 'Đang dùng v' + PAGE_VERSION + ' · tự kiểm tra bản mới trên GitHub';
        }
      }

      async function waitForSidecarReload(prevBootId) {
        const deadline = Date.now() + 8000;
        const statusHeaders = token ? { 'x-sidecar-token': token } : {};
        await new Promise(r => setTimeout(r, 500));
        while (Date.now() < deadline) {
          try {
            const r = await fetch('/api/status', { headers: statusHeaders });
            if (r.ok) {
              const d = await r.json().catch(() => null);
              if (d && (!prevBootId || d.bootId !== prevBootId || d.version !== PAGE_VERSION)) {
                location.reload();
                return;
              }
            }
          } catch {}
          await new Promise(r => setTimeout(r, 300));
        }
        // Do NOT blindly call location.reload() onto a dead old port (Antigravity may have assigned a new port)
        el('status-hint').textContent = 'Sidecar đã khởi động lại trên cổng mới — hãy đóng và mở lại tab Claude Style.';
        showToast('Đóng và mở lại tab Claude Style để hoàn tất');
      }

      async function refreshStatus() {
        try {
          const statusHeaders = token ? { 'x-sidecar-token': token } : {};
          const res = await fetch('/api/status', { headers: statusHeaders });
          if (!res.ok) return;
          const data = await res.json();
          if (data.bootId) currentBootId = data.bootId;
          if (data.version && data.version !== PAGE_VERSION) {
            location.reload();
            return;
          }
          if (data.update) renderUpdateUi(data.update);
          if (data.settings && document.activeElement !== el('customCss')) {
            const nextKey = JSON.stringify({ s: data.settings, os: data.osScheme, sc: data.scenePreset });
            const prevKey = state ? JSON.stringify({ s: state, os: currentOsScheme, sc: currentScene }) : '';
            if (nextKey !== prevKey) fillForm(data.settings, data);
          }
          const badge = el('cdp-badge');
          const txt = el('cdp-text');
          if (data.cdp?.connected) {
            txt.textContent = 'Connected (' + data.cdp.windowCount + ')';
            badge.className = 'status-pill ok';
            el('status-hint').textContent = 'Đang kết nối CDP port ' + data.cdp.cdpPort + ' (OS ' + (data.osScheme || 'dark') + ') — mọi thay đổi áp dụng ngay lên Antigravity.';
          } else {
            txt.textContent = 'Waiting CDP';
            badge.className = 'status-pill warn';
            el('status-hint').textContent = 'Chưa thấy cổng debug CDP — chạy "node scripts/cdp-doctor.mjs check" hoặc bật agy-powertools.';
          }
        } catch {}
      }

      el('sceneStrip').addEventListener('click', async ev => {
        const btn = ev.target.closest('[data-scene]');
        if (!btn) return;
        const scene = btn.getAttribute('data-scene');
        const res = await fetch('/api/scene', { method: 'POST', headers: headers(), body: JSON.stringify({ scene }) });
        if (res.ok) {
          const out = await res.json();
          if (out.settings) fillForm(out.settings, out);
          showToast('Đã áp dụng Scene: ' + scene);
        }
      });

      el('themeGrid').addEventListener('click', ev => {
        const card = ev.target.closest('[data-preset]');
        if (card) void patch({ themeFollowOs: false, themePreset: card.getAttribute('data-preset') }, 'Đã đổi theme');
      });
      el('themeDarkPreset').addEventListener('change', () => void patch({ themeDarkPreset: el('themeDarkPreset').value }, 'Đã đổi preset Tối'));
      el('themeLightPreset').addEventListener('change', () => void patch({ themeLightPreset: el('themeLightPreset').value }, 'Đã đổi preset Sáng'));
      el('fontSeg').addEventListener('click', ev => {
        const btn = ev.target.closest('[data-font]');
        if (btn) void patch({ fontPreset: btn.getAttribute('data-font') }, 'Đã đổi bộ font');
      });
      el('mascotSeg').addEventListener('click', ev => {
        const btn = ev.target.closest('[data-mascot]');
        if (btn) void patch({ mascotMode: btn.getAttribute('data-mascot') }, 'Đã đổi linh vật');
      });
      el('mascotSizeSeg').addEventListener('click', ev => {
        const btn = ev.target.closest('[data-msize]');
        if (btn) void patch({ mascotSize: btn.getAttribute('data-msize') }, 'Đã đổi kích thước');
      });
      el('motionSeg').addEventListener('click', ev => {
        const btn = ev.target.closest('[data-motion]');
        if (btn) void patch({ caretMotion: btn.getAttribute('data-motion') }, 'Đã đổi chế độ con trỏ');
      });
      el('easingSeg').addEventListener('click', ev => {
        const btn = ev.target.closest('[data-easing]');
        if (btn) void patch({ caretEasing: btn.getAttribute('data-easing') }, 'Đã đổi easing');
      });
      el('colorModeSeg').addEventListener('click', ev => {
        const btn = ev.target.closest('[data-colormode]');
        if (btn) void patch({ caretColorMode: btn.getAttribute('data-colormode') });
      });

      for (const id of ['enabled', 'themeFollowOs', 'editorialTypography', 'floatingComposer', 'opticalGlass', 'springChoreography', 'topBarSwitcher', 'homeRipple', 'codeBlockCollapse', 'compactBottomSpace', 'autoCheckUpdates', 'caretGlow']) {
        el(id).addEventListener('change', () => void patch({ [id]: el(id).checked }, 'Đã cập nhật'));
      }
      el('checkUpdateBtn').addEventListener('click', async () => {
        const btn = el('checkUpdateBtn');
        btn.disabled = true;
        btn.textContent = 'Đang kiểm tra…';
        try {
          const res = await fetch('/api/update/check', { method: 'POST', headers: headers(), body: '{}' });
          if (res.ok) {
            const out = await res.json();
            if (out.update) renderUpdateUi(out.update);
            showToast(out.update?.updateAvailable ? ('Có bản mới v' + out.update.latestVersion) : 'Đang dùng bản mới nhất');
          }
        } finally {
          btn.disabled = false;
          btn.textContent = 'Kiểm tra ngay';
        }
      });
      el('updateApplyBtn').addEventListener('click', async () => {
        const btn = el('updateApplyBtn');
        btn.disabled = true;
        btn.textContent = 'Đang cập nhật…';
        showToast('Đang tải bản cập nhật…');
        try {
          const res = await fetch('/api/update/apply', { method: 'POST', headers: headers(), body: '{}' });
          const out = await res.json().catch(() => ({}));
          if (out.state) renderUpdateUi(out.state);
          if (out.ok && out.updated) {
            showToast(out.message || 'Đã cập nhật — đang tải lại…');
            await waitForSidecarReload(currentBootId);
            return;
          }
          showToast(out.message || out.error || 'Không thể tự cập nhật');
        } catch {
          showToast('Lỗi kết nối khi cập nhật');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Cập nhật ngay';
        }
      });
      el('updateDismissBtn').addEventListener('click', async () => {
        const ver = latestUpdate?.latestVersion || '';
        const res = await fetch('/api/update/dismiss', { method: 'POST', headers: headers(), body: JSON.stringify({ version: ver }) });
        if (res.ok) {
          const out = await res.json();
          if (out.update) renderUpdateUi(out.update);
          showToast('Đã ẩn nhắc cho v' + ver);
        }
      });
      el('caretCustomColor').addEventListener('change', () => void patch({ caretCustomColor: el('caretCustomColor').value }));
      el('caretDurationMs').addEventListener('input', () => { el('durVal').textContent = el('caretDurationMs').value + 'ms'; });
      el('caretDurationMs').addEventListener('change', () => void patch({ caretDurationMs: Number(el('caretDurationMs').value) }));
      el('caretWidth').addEventListener('input', () => { el('widthVal').textContent = el('caretWidth').value + 'px'; });
      el('caretWidth').addEventListener('change', () => void patch({ caretWidth: Number(el('caretWidth').value) }));
      el('saveCss').addEventListener('click', () => void patch({ customCss: el('customCss').value }, 'Đã áp dụng Custom CSS'));
      el('resetBtn').addEventListener('click', async () => {
        const res = await fetch('/api/reset', { method: 'POST', headers: headers(), body: '{}' });
        if (res.ok) {
          const out = await res.json();
          if (out.settings) fillForm(out.settings, out);
          showToast('Đã khôi phục mặc định');
        }
      });
      el('restartBtn').addEventListener('click', async () => {
        const btn = el('restartBtn');
        btn.disabled = true;
        btn.textContent = 'Reloading…';
        showToast('Đang tải lại theme & CDP…');
        try {
          const res = await fetch('/api/restart', { method: 'POST', headers: headers(), body: '{}' });
          if (res.ok) {
            const out = await res.json().catch(() => ({}));
            if (out.settings) fillForm(out.settings, out);
            if (out.update) renderUpdateUi(out.update);
            await refreshStatus();
            showToast('Đã reload sạch theme & CDP');
          } else {
            showToast('Reload thất bại');
          }
        } catch {
          showToast('Lỗi kết nối khi reload');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Reload';
        }
      });

      // GPU CSS-transition playground matching dsh-claude-style
      const pg = el('caret-playground');
      const caret = el('pg-caret');
      const mirror = document.createElement('div');
      mirror.style.cssText = 'position:fixed;top:-9999px;left:-9999px;visibility:hidden;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:break-word;';
      document.body.appendChild(mirror);
      let pgVisible = false, pgQueued = false;

      function applyPgStyle() {
        const s = state || { fontPreset: 'jetbrains', caretDurationMs: 80, caretEasing: 'ease', caretWidth: 2, caretGlow: true, caretColorMode: 'accent', caretCustomColor: '#D97757' };
        const color = s.caretColorMode === 'custom' ? s.caretCustomColor : (PANEL_ACCENTS[resolveEffective(s)] || '#D97757');
        caret.style.width = s.caretWidth + 'px';
        caret.style.background = color;
        caret.style.boxShadow = s.caretGlow ? '0 0 8px ' + color : 'none';
        caret.style.transition = 'transform ' + s.caretDurationMs + 'ms ' + (EASINGS[s.caretEasing] || 'ease');
      }

      function syncPg() {
        pgQueued = false;
        const s = state || { caretMotion: 'glide' };
        if (document.activeElement !== pg || s.caretMotion === 'native' || pg.selectionStart !== pg.selectionEnd) {
          pg.style.caretColor = 'auto';
          caret.style.visibility = 'hidden';
          pgVisible = false;
          return;
        }
        applyPgStyle();
        pg.style.caretColor = 'transparent';
        const cs = getComputedStyle(pg);
        for (const p of ['font', 'padding', 'border', 'boxSizing', 'lineHeight', 'letterSpacing', 'wordSpacing', 'tabSize']) mirror.style[p] = cs[p];
        const r = pg.getBoundingClientRect();
        const pr = pg.parentElement.getBoundingClientRect();
        mirror.style.width = r.width + 'px';
        mirror.textContent = pg.value.slice(0, pg.selectionStart);
        const sp = document.createElement('span');
        sp.textContent = pg.value.slice(pg.selectionStart) || '\\u200b';
        mirror.appendChild(sp);
        const mr = mirror.getBoundingClientRect();
        const sr = sp.getClientRects()[0];
        if (!sr) return;
        const x = Math.round((r.left - pr.left) + (sr.left - mr.left) - pg.scrollLeft);
        const y = Math.round((r.top - pr.top) + (sr.top - mr.top) - pg.scrollTop);
        const fresh = !pgVisible;
        if (fresh) caret.style.transitionProperty = 'none';
        caret.style.height = Math.round(sr.height || 19) + 'px';
        caret.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
        if (fresh) {
          pgVisible = true;
          caret.style.visibility = 'visible';
          requestAnimationFrame(() => { caret.style.transitionProperty = ''; });
        }
        if (typeof caret.getAnimations === 'function') {
          for (const a of caret.getAnimations()) {
            if (a.animationName === 'pg-blink') a.currentTime = 0;
          }
        }
      }
      const qPg = () => { if (!pgQueued) { pgQueued = true; requestAnimationFrame(syncPg); } };
      for (const ev of ['focus', 'blur', 'input', 'keyup', 'keydown', 'mouseup', 'scroll', 'selectionchange']) {
        pg.addEventListener(ev, qPg);
      }

      void refreshStatus();
      setInterval(refreshStatus, 3500);
    })();
  </script>
</body>
</html>`;
}

export function startSidecarUi({
  port,
  token = process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN || '',
  version = '2.3.2',
  settingsStore,
  cdpHost,
  updater,
  onRestart,
  env = process.env
} = {}) {
  const bootId = `${process.pid}-${Date.now()}`;
  const resolvedPort = port === undefined
    ? Number(env.ANTIGRAVITY_SIDECAR_WEB_PORT || -1)
    : Number(port);
  if (!Number.isInteger(resolvedPort) || resolvedPort < 0 || resolvedPort > 65535) {
    return Promise.resolve(async () => {});
  }
  if (port === undefined && resolvedPort === 0) {
    return Promise.resolve(async () => {});
  }
  const preloadJs = findPreloadJs(env);
  const authorized = (req, url) => {
    if (url.pathname === '/preload.js') return true;
    if (!token) {
      if (req.method !== 'GET') {
        const ct = String(req.headers['content-type'] || '').toLowerCase();
        if (!ct.includes('application/json')) return false;
        if (!isLoopbackHost(req.headers.host)) return false;
        if (!isLoopbackOrigin(req.headers.origin)) return false;
      }
      return true;
    }
    return (req.headers['x-sidecar-token'] || url.searchParams.get('token')) === token;
  };

  const server = createServer(async (req, res) => {
    try {
      const rawUrl = req.url || '/';
      if (!rawUrl.startsWith('/') || rawUrl.startsWith('//')) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Invalid URL' }));
        return;
      }
      const boundPort = server.address()?.port ?? resolvedPort;
      let url;
      try {
        url = new URL(rawUrl, `http://127.0.0.1:${boundPort}`);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Invalid URL' }));
        return;
      }
      if (req.method !== 'GET' && !authorized(req, url)) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'unauthorized' }));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/preload.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        res.end(preloadJs);
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/fonts/')) {
        const fileName = url.pathname.slice('/fonts/'.length);
        const font = readFontFile(fileName);
        if (font) {
          res.writeHead(200, { 'Content-Type': font.contentType, 'Cache-Control': 'public, max-age=86400' });
          res.end(font.data);
          return;
        }
      }

      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(renderHtml(version));
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/status') {
        if (!authorized(req, url)) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'unauthorized' }));
          return;
        }
        const curSettings = settingsStore.get();
        const cdp = cdpHost.status();
        const osScheme = cdp.osScheme || 'dark';
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({
          version,
          bootId,
          settings: curSettings,
          osScheme,
          effectivePreset: resolveEffectiveThemePreset(curSettings, osScheme),
          scenePreset: detectScenePreset(curSettings),
          cdp,
          update: updater?.getState?.() || null
        }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/update/check') {
        try {
          const update = updater ? await updater.checkNow({ force: true }) : null;
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true, update }));
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: err?.message || 'Update check failed' }));
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/update/apply') {
        try {
          if (!updater) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, updated: false, message: 'Updater unavailable' }));
            return;
          }
          const result = await updater.applyUpdate();
          res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify(result));
          if (result.ok && result.updated && typeof onRestart === 'function') {
            setTimeout(() => { void onRestart(); }, 120);
          }
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, updated: false, error: err?.message || 'Update failed' }));
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/update/dismiss') {
        try {
          const body = await readJsonBody(req);
          const ver = typeof body?.version === 'string' && body.version.trim()
            ? body.version.trim()
            : (updater?.getState?.()?.latestVersion || '');
          const saved = ver ? settingsStore.set({ dismissedUpdateVersion: ver }) : settingsStore.get();
          await cdpHost.pushSettings(saved);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: true, settings: saved, update: updater?.getState?.() || null }));
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err?.message || 'Bad request' }));
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/scene') {
        try {
          const body = await readJsonBody(req);
          const scenePatch = applyScenePresetPatch(settingsStore.get(), body?.scene);
          if (!scenePatch) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'Unknown scene preset' }));
            return;
          }
          const saved = settingsStore.set(scenePatch);
          await cdpHost.pushSettings(saved);
          const cdp = cdpHost.status();
          const osScheme = cdp.osScheme || 'dark';
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            ok: true,
            settings: saved,
            osScheme,
            effectivePreset: resolveEffectiveThemePreset(saved, osScheme),
            scenePreset: detectScenePreset(saved),
            cdp
          }));
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err?.message || 'Bad request' }));
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/settings') {
        try {
          const body = await readJsonBody(req);
          const saved = settingsStore.set(body);
          await cdpHost.pushSettings(saved);
          const cdp = cdpHost.status();
          const osScheme = cdp.osScheme || 'dark';
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            ok: true,
            settings: saved,
            osScheme,
            effectivePreset: resolveEffectiveThemePreset(saved, osScheme),
            scenePreset: detectScenePreset(saved),
            cdp
          }));
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err?.message || 'Bad request' }));
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/reset') {
        try {
          const saved = settingsStore.reset();
          await cdpHost.pushSettings(saved);
          const cdp = cdpHost.status();
          const osScheme = cdp.osScheme || 'dark';
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            ok: true,
            settings: saved,
            osScheme,
            effectivePreset: resolveEffectiveThemePreset(saved, osScheme),
            scenePreset: detectScenePreset(saved),
            cdp
          }));
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: err?.message || 'Reset failed' }));
          }
        }
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/restart') {
        try {
          if (typeof cdpHost?.reload === 'function') {
            await cdpHost.reload();
          } else {
            settingsStore.reload?.();
            await cdpHost.pushSettings(settingsStore.get());
          }
          const curSettings = settingsStore.get();
          const cdp = cdpHost.status();
          const osScheme = cdp.osScheme || 'dark';
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({
            ok: true,
            reloaded: true,
            bootId,
            settings: curSettings,
            osScheme,
            effectivePreset: resolveEffectiveThemePreset(curSettings, osScheme),
            scenePreset: detectScenePreset(curSettings),
            cdp,
            update: updater?.getState?.() || null
          }));
        } catch (err) {
          if (!res.headersSent && !res.destroyed) {
            res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: err?.message || 'Reload failed' }));
          }
        }
        return;
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    } catch (err) {
      if (!res.headersSent && !res.destroyed) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: err?.message || 'Internal error' }));
      }
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(resolvedPort, '127.0.0.1', () => {
      const close = () => new Promise(done => {
        server.close(() => done());
        server.closeIdleConnections?.();
        server.closeAllConnections?.();
      });
      close.port = server.address()?.port ?? resolvedPort;
      resolve(close);
    });
  });
}
