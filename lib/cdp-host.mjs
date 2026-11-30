import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { devToolsPortFile, pluginDataDir } from './paths.mjs';
import { applyScenePresetPatch, detectScenePreset, resolveEffectiveThemePreset } from './settings.mjs';
import { buildThemeCss } from './theme-css.mjs';
import { fontsForPreset, loadFontEntryBase64 } from './fonts.mjs';

const CLIENT_VERSION = '2.3.2';
const STARTUP_BURST_MS = 12000;
const FAST_POLL_MS = 120;
const STEADY_POLL_MS = 3500;
const LIB_DIR = dirname(fileURLToPath(import.meta.url));
const CRAB_ASSETS_PATH = join(LIB_DIR, 'crab-assets.cjs');
const RIPPLE_ENGINE_PATH = join(LIB_DIR, 'ripple-engine.cjs');
const MASCOT_FSM_PATH = join(LIB_DIR, 'mascot-fsm.cjs');
const CLIENT_SCRIPT_PATH = join(LIB_DIR, 'caret-client.js');
const FX_SCRIPT_PATH = join(LIB_DIR, 'fx-client.js');
const HUB_TITLE_RE = /(?:(?:^| - |\(\d+\) )Antigravity(?:\s*(?:\([^)]+\)|\[[^\]]+\]))?|(?:\s|^)(?:\((?:SSH|WSL):\s*[^)]+\)|\[(?:SSH|WSL):\s*[^\]]+\]))$/;
const HUB_PATH_RE = /^\/(?:c\/[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}|powertools|customizations|automations)(?:\/|$)/;

function isLoopbackHttpsPage(target) {
  try {
    const url = new URL(target.url);
    return target.type === 'page' && url.protocol === 'https:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  } catch {
    return false;
  }
}

export function isHubTarget(target) {
  if (!isLoopbackHttpsPage(target)) return false;
  try {
    return HUB_TITLE_RE.test(target.title || '') || HUB_PATH_RE.test(new URL(target.url).pathname);
  } catch {
    return false;
  }
}

export function connectCdp(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    const pending = new Map();
    const listeners = new Set();
    let seq = 0;
    const timeout = setTimeout(() => {
      try { socket.close(); } catch {}
      reject(new Error('CDP connection timeout'));
    }, 4000);

    const failAll = () => {
      for (const p of pending.values()) {
        clearTimeout(p.timer);
        p.reject(new Error('CDP socket closed'));
      }
      pending.clear();
    };

    socket.addEventListener('error', () => {
      clearTimeout(timeout);
      reject(new Error('CDP socket error'));
    });
    socket.addEventListener('close', failAll);
    socket.addEventListener('message', event => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      const p = pending.get(msg.id);
      if (p) {
        clearTimeout(p.timer);
        pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message || 'CDP error'));
        else p.resolve(msg.result);
      } else {
        for (const fn of listeners) {
          try { fn(msg); } catch {}
        }
      }
    });
    socket.addEventListener('open', () => {
      clearTimeout(timeout);
      resolve({
        socket,
        onEvent(fn) { listeners.add(fn); },
        send(method, params = {}) {
          if (socket.readyState !== WebSocket.OPEN) {
            return Promise.reject(new Error('CDP socket not open'));
          }
          return new Promise((res, rej) => {
            const id = ++seq;
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new Error(`${method} timed out`));
            }, 6000);
            pending.set(id, { resolve: res, reject: rej, timer });
            socket.send(JSON.stringify({ id, method, params }));
          });
        }
      });
    });
  });
}

export function buildSingleFontLoaderScript(entry) {
  return `if (window === window.top) {
    globalThis.__agyClaudeLoadedFonts ||= new Set();
    if (!globalThis.__agyClaudeLoadedFonts.has(${JSON.stringify(entry.file)})) {
      globalThis.__agyClaudeLoadedFonts.add(${JSON.stringify(entry.file)});
      (async () => {
        try {
          const bin = atob(${JSON.stringify(entry.base64)});
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const face = new FontFace(${JSON.stringify(entry.family)}, bytes, {
            weight: ${JSON.stringify(entry.weight)},
            style: ${JSON.stringify(entry.style)},
            display: 'swap'
          });
          await face.load();
          document.fonts.add(face);
        } catch {}
      })();
    }
  }`;
}

export function computePollDelayMs({ connected = false, elapsedMs = 0 } = {}) {
  if (!connected && elapsedMs >= 0 && elapsedMs < STARTUP_BURST_MS) {
    return FAST_POLL_MS;
  }
  return STEADY_POLL_MS;
}

export function buildFastPaintScript(settings, { osScheme = 'dark' } = {}) {
  if (!settings || settings.enabled === false) return '';
  const css = buildThemeCss(settings, { osScheme });
  if (!css) return '';
  const effectivePreset = resolveEffectiveThemePreset(settings, osScheme);
  return `if (window === window.top) {
  try {
    var _r = document.head || document.documentElement;
    if (_r) {
      var _s = document.getElementById('agy-claude-style-css');
      if (!_s) {
        _s = document.createElement('style');
        _s.id = 'agy-claude-style-css';
        _r.appendChild(_s);
      }
      _s.textContent = ${JSON.stringify(css)};
    }
    if (document.documentElement) {
      document.documentElement.dataset.agyClaudeTheme = ${JSON.stringify(effectivePreset)};
    }
  } catch {}
}`;
}

async function ensureFontsInClient(client, fontPreset) {
  client.loadedFonts ||= new Set();
  if (client.uploadingFonts) {
    await client.uploadingFonts;
  }
  const run = (async () => {
    for (const spec of fontsForPreset(fontPreset)) {
      if (client.loadedFonts.has(spec.file)) continue;
      const entry = loadFontEntryBase64(spec);
      if (!entry) continue;
      const expr = buildSingleFontLoaderScript(entry);
      try {
        const res = await client.send('Runtime.evaluate', { expression: expr });
        if (!res?.exceptionDetails) {
          client.loadedFonts.add(spec.file);
        }
      } catch {}
    }
  })();
  client.uploadingFonts = run;
  try {
    await run;
  } finally {
    if (client.uploadingFonts === run) client.uploadingFonts = null;
  }
}

export function buildPayload(settings, { osScheme = 'dark', update = null } = {}) {
  const effectivePreset = resolveEffectiveThemePreset(settings, osScheme);
  return {
    settings,
    osScheme,
    effectivePreset,
    scenePreset: detectScenePreset(settings),
    update,
    css: buildThemeCss(settings, { osScheme })
  };
}

export function buildInjectedSource(settings, { osScheme = 'dark', update = null } = {}) {
  const crabCode = readFileSync(CRAB_ASSETS_PATH, 'utf8');
  const rippleCode = readFileSync(RIPPLE_ENGINE_PATH, 'utf8');
  const mascotCode = readFileSync(MASCOT_FSM_PATH, 'utf8');
  const clientCode = readFileSync(CLIENT_SCRIPT_PATH, 'utf8');
  const fxCode = readFileSync(FX_SCRIPT_PATH, 'utf8');
  const payload = buildPayload(settings, { osScheme, update });
  return `if (window === window.top) {\n  globalThis.__agyClaudeStyleInit = ${JSON.stringify(payload)};\n  ${crabCode}\n  ${rippleCode}\n  ${mascotCode}\n  ${clientCode}\n  ${fxCode}\n}`;
}

async function captureDiag(client, dataDir) {
  try {
    const res = await client.send('Runtime.evaluate', {
      expression: `(() => {
        const comp = document.querySelector('[data-testid="agent-input-box"]');
        const p = document.querySelector('[data-testid="conversation-view"] p');
        const loadedFonts = [];
        for (const f of document.fonts) {
          if (f.family.includes('Agy')) loadedFonts.push(f.family + ':' + f.weight + ':' + f.style + '=' + f.status);
        }
        return {
          version: globalThis.__agyClaudeStyle?.version || '',
          fxVersion: globalThis.__agyClaudeFx?.version || '',
          activeThemeAttr: document.documentElement.dataset.agyClaudeTheme || '',
          bodyFont: getComputedStyle(document.body).fontFamily,
          compFont: comp ? getComputedStyle(comp).fontFamily : null,
          pFont: p ? getComputedStyle(p).fontFamily : null,
          fx: globalThis.__agyClaudeFx?.diag?.() || null,
          loadedAgyFonts: loadedFonts
        };
      })()`,
      returnByValue: true
    });
    if (res?.result?.value) {
      mkdirSync(dataDir, { recursive: true });
      writeFileSync(join(dataDir, 'dom-diag.json'), JSON.stringify(res.result.value, null, 2), 'utf8');
    }
  } catch {}
}

export function startCdpHost({ settingsStore, updater, onRestart, portFile, dataDir = pluginDataDir() } = {}) {
  const activePortFile = devToolsPortFile({ portFile });
  const clients = new Map();
  let startedAt = Date.now();
  let stopped = false;
  let polling = false;
  let pollTimer = null;
  let lastError = '';
  let lastPort = 0;
  let osScheme = 'dark';
  let pushChain = Promise.resolve();
  let pendingPushSettings = null;
  const currentUpdateState = () => (updater?.getState?.() || null);

  async function handleBridgeMessage(rawPayload) {
    let msg;
    try { msg = JSON.parse(rawPayload); } catch { return; }
    if (msg?.type === 'patch' && msg.patch && typeof msg.patch === 'object') {
      const saved = settingsStore.set(msg.patch);
      await pushSettings(saved);
    } else if (msg?.type === 'scene' && typeof msg.scene === 'string') {
      const scenePatch = applyScenePresetPatch(settingsStore.get(), msg.scene);
      if (scenePatch) {
        const saved = settingsStore.set(scenePatch);
        await pushSettings(saved);
      }
    } else if (msg?.type === 'os-scheme' && (msg.scheme === 'dark' || msg.scheme === 'light')) {
      if (msg.scheme !== osScheme) {
        osScheme = msg.scheme;
        const cur = settingsStore.get();
        if (cur.themeFollowOs) {
          await pushSettings(cur);
        }
      }
    } else if (msg?.type === 'update-dismiss') {
      const ver = typeof msg.version === 'string' && msg.version.trim()
        ? msg.version.trim()
        : (currentUpdateState()?.latestVersion || '');
      if (ver) {
        const saved = settingsStore.set({ dismissedUpdateVersion: ver });
        await pushSettings(saved);
      }
    } else if (msg?.type === 'update-apply' && updater) {
      const res = await updater.applyUpdate();
      await pushSettings(settingsStore.get());
      if (res?.ok && res?.updated && typeof onRestart === 'function') {
        setTimeout(() => { void onRestart(); }, 150);
      }
    }
  }

  async function attach(target) {
    const client = await connectCdp(target.webSocketDebuggerUrl);
    if (stopped) {
      try { client.socket.close(); } catch {}
      return;
    }
    try {
      client.endpoint = target.webSocketDebuggerUrl;
      client.title = target.title || '';
      const curSettings = settingsStore.get();
      const curSnapshot = JSON.stringify(curSettings);
      client.onEvent(ev => {
        if (ev.method === 'Runtime.bindingCalled' && ev.params?.name === '__agyClaudeBridge') {
          void handleBridgeMessage(ev.params.payload);
        } else if (
          (ev.method === 'Page.frameNavigated' && !ev.params?.frame?.parentId) ||
          ev.method === 'Runtime.executionContextsCleared'
        ) {
          client.loadedFonts?.clear();
        }
      });

      const prevOsScheme = osScheme;
      const setupCalls = [
        client.send('Page.enable'),
        client.send('Runtime.enable'),
        client.send('Runtime.addBinding', { name: '__agyClaudeBridge' }).catch(() => {})
      ];
      // Fast-path: paint theme CSS immediately on frame 0 without waiting for enable/fonts/FX
      if (!curSettings.themeFollowOs) {
        const fastCss = buildFastPaintScript(curSettings, { osScheme });
        if (fastCss) {
          setupCalls.unshift(client.send('Runtime.evaluate', { expression: fastCss }).catch(() => {}));
        }
      }
      const mqPromise = client.send('Runtime.evaluate', {
        expression: 'window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"',
        returnByValue: true
      }).catch(() => null);
      setupCalls.push(mqPromise);

      const results = await Promise.all(setupCalls);
      const mqRes = results[results.length - 1];
      if (mqRes?.result?.value === 'light' || mqRes?.result?.value === 'dark') {
        osScheme = mqRes.result.value;
      }
      if (stopped) {
        try { client.socket.close(); } catch {}
        return;
      }
      if (curSettings.themeFollowOs) {
        const fastCss = buildFastPaintScript(curSettings, { osScheme });
        if (fastCss) {
          void client.send('Runtime.evaluate', { expression: fastCss }).catch(() => {});
        }
      }

      // Inject full client + FX immediately (do NOT block first paint on multi-MB base64 fonts)
      const source = buildInjectedSource(curSettings, { osScheme, update: currentUpdateState() });
      const [added, evaluated] = await Promise.all([
        client.send('Page.addScriptToEvaluateOnNewDocument', { source }),
        client.send('Runtime.evaluate', { expression: source })
      ]);
      client.scriptId = added?.identifier || '';
      if (evaluated?.exceptionDetails) {
        throw new Error(evaluated.exceptionDetails.text || 'Inject evaluation error');
      }
      if (stopped) {
        try {
          if (client.scriptId) {
            await client.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: client.scriptId }).catch(() => {});
          }
          await client.send('Runtime.evaluate', { expression: 'globalThis.__agyClaudeStyle?.dispose?.(); globalThis.__agyClaudeFx?.dispose?.();' }).catch(() => {});
        } finally {
          try { client.socket.close(); } catch {}
        }
        return;
      }
      clients.set(target.id, client);

      // Upload bundled offline fonts in background right after theme & FX are live
      void ensureFontsInClient(client, curSettings.fontPreset)
        .then(() => { if (!stopped && clients.get(target.id) === client) return captureDiag(client, dataDir); })
        .catch(() => {});

      // Re-sync if settings changed mid-attach or if attach detected a new OS scheme while other windows exist
      const latestSettings = settingsStore.get();
      if (
        JSON.stringify(latestSettings) !== curSnapshot ||
        (osScheme !== prevOsScheme && latestSettings.themeFollowOs && clients.size > 1)
      ) {
        void pushSettings(latestSettings);
      }
    } catch (err) {
      try { client.socket.close(); } catch {}
      throw err;
    }
  }

  async function applySettingsToClients(nextSettings) {
    if (stopped) return;
    const update = currentUpdateState();
    const payload = buildPayload(nextSettings, { osScheme, update });
    const source = buildInjectedSource(nextSettings, { osScheme, update });
    for (const [id, client] of [...clients.entries()]) {
      if (stopped) break;
      try {
        if (client.scriptId) {
          await client.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: client.scriptId }).catch(() => {});
        }
        const added = await client.send('Page.addScriptToEvaluateOnNewDocument', { source });
        client.scriptId = added?.identifier || '';
        const evalRes = await client.send('Runtime.evaluate', {
          expression: `if (globalThis.__agyClaudeStyle?.version === ${JSON.stringify(CLIENT_VERSION)} && globalThis.__agyClaudeFx?.version === ${JSON.stringify(CLIENT_VERSION)}) { globalThis.__agyClaudeStyle.update(${JSON.stringify(payload)}); } else { ${source} }`
        });
        if (evalRes?.exceptionDetails) {
          lastError = evalRes.exceptionDetails.text || 'Update evaluation error';
        }
        await ensureFontsInClient(client, nextSettings.fontPreset);
        await captureDiag(client, dataDir);
      } catch (err) {
        lastError = err?.message || String(err);
        try { client.socket.close(); } catch {}
        clients.delete(id);
      }
    }
  }

  function pushSettings(nextSettings) {
    pendingPushSettings = nextSettings;
    const runNext = async () => {
      if (stopped || !pendingPushSettings) return;
      const targetSettings = pendingPushSettings;
      pendingPushSettings = null;
      await applySettingsToClients(targetSettings);
    };
    pushChain = pushChain.then(runNext, runNext);
    return pushChain;
  }

  async function poll() {
    if (stopped || polling) return;
    polling = true;
    try {
      const raw = readFileSync(activePortFile, 'utf8');
      const port = Number(raw.split(/\r?\n/)[0]);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Invalid DevToolsActivePort');
      }
      lastPort = port;
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(4000)
      });
      if (!res.ok) throw new Error(`CDP HTTP ${res.status}`);
      const targets = await res.json();
      if (!Array.isArray(targets)) throw new Error('Invalid CDP target list');

      const hubs = targets.filter(isHubTarget);
      const currentIds = new Set(hubs.map(t => t.id));

      for (const target of hubs) {
        if (stopped) break;
        let client = clients.get(target.id);
        try {
          if (client && client.endpoint !== target.webSocketDebuggerUrl) {
            try { client.socket.close(); } catch {}
            clients.delete(target.id);
            client = null;
          }
          if (!client) {
            await attach(target);
          } else {
            const check = await client.send('Runtime.evaluate', {
              expression: '`${globalThis.__agyClaudeStyle?.version || ""}|${globalThis.__agyClaudeFx?.version || ""}|${globalThis.__agyClaudeLoadedFonts?.size || 0}`',
              returnByValue: true
            });
            const [styleVer = '', fxVer = '', loadedCountStr = '0'] = String(check?.result?.value || '').split('|');
            const loadedFontCount = Number(loadedCountStr) || 0;
            const cur = settingsStore.get();
            const expectedFonts = fontsForPreset(cur.fontPreset).filter(spec => loadFontEntryBase64(spec) !== null).length;

            if (styleVer !== CLIENT_VERSION || fxVer !== CLIENT_VERSION) {
              const source = buildInjectedSource(cur, { osScheme, update: currentUpdateState() });
              const evalRes = await client.send('Runtime.evaluate', { expression: source });
              if (evalRes?.exceptionDetails) {
                throw new Error(evalRes.exceptionDetails.text || 'Re-inject evaluation error');
              }
              client.loadedFonts?.clear();
              await ensureFontsInClient(client, cur.fontPreset);
              await captureDiag(client, dataDir);
            } else if (expectedFonts > 0 && loadedFontCount < expectedFonts && !client.uploadingFonts) {
              client.loadedFonts?.clear();
              await ensureFontsInClient(client, cur.fontPreset);
              await captureDiag(client, dataDir);
            }
          }
        } catch (err) {
          lastError = err?.message || String(err);
          try { clients.get(target.id)?.socket?.close(); } catch {}
          clients.delete(target.id);
        }
      }

      for (const [id, client] of clients) {
        if (!currentIds.has(id)) {
          try { client.socket.close(); } catch {}
          clients.delete(id);
        }
      }
      lastError = '';
    } catch (err) {
      lastError = err?.message || String(err);
    } finally {
      polling = false;
      scheduleNextPoll();
    }
  }

  function scheduleNextPoll() {
    if (stopped) return;
    if (pollTimer) clearTimeout(pollTimer);
    const delay = computePollDelayMs({
      connected: clients.size > 0,
      elapsedMs: Date.now() - startedAt
    });
    pollTimer = setTimeout(() => {
      pollTimer = null;
      void poll();
    }, delay);
    pollTimer.unref?.();
  }

  void poll();

  async function reload() {
    if (stopped) return;
    settingsStore.reload?.();
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = null;
    }
    const existing = [...clients.values()];
    clients.clear();
    await Promise.allSettled(existing.map(async client => {
      try {
        if (client.scriptId) {
          await client.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: client.scriptId }).catch(() => {});
        }
        await client.send('Runtime.evaluate', {
          expression: 'globalThis.__agyClaudeStyle?.dispose?.(); globalThis.__agyClaudeFx?.dispose?.();'
        }).catch(() => {});
      } catch {}
      try { client.socket.close(); } catch {}
    }));
    startedAt = Date.now();
    // Wait briefly if a previous poll cycle is finishing, then re-attach cleanly
    let waitTries = 0;
    while (polling && waitTries < 20) {
      await new Promise(r => setTimeout(r, 50));
      waitTries += 1;
    }
    await poll();
  }

  return {
    pushSettings,
    pushUpdateInfo() {
      if (stopped || clients.size === 0) return Promise.resolve();
      return pushSettings(settingsStore.get());
    },
    reload,
    status() {
      return {
        connected: clients.size > 0,
        windowCount: clients.size,
        cdpPort: lastPort,
        portFile: activePortFile,
        osScheme,
        lastError
      };
    },
    async stop() {
      stopped = true;
      pendingPushSettings = null;
      if (pollTimer) {
        clearTimeout(pollTimer);
        pollTimer = null;
      }
      await Promise.allSettled([...clients.values()].map(async client => {
        try {
          if (client.scriptId) {
            await client.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: client.scriptId });
          }
          await client.send('Runtime.evaluate', { expression: 'globalThis.__agyClaudeStyle?.dispose?.(); globalThis.__agyClaudeFx?.dispose?.();' });
        } catch {}
        try { client.socket.close(); } catch {}
      }));
      clients.clear();
    }
  };
}
