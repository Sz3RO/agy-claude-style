(() => {
  const VERSION = '2.3.3';
  const STYLE_ID = 'agy-claude-style-css';
  const CARET_ATTR = 'data-agy-claude-caret';
  const CARET_HOST_ATTR = 'data-agy-claude-caret-host';
  const CARET_LAYER_ATTR = 'data-agy-claude-caret-layer';
  const CARET_VISIBLE_ATTR = 'data-agy-claude-caret-visible';
  const CARET_BLINK_NAME = 'agy-claude-caret-blink';
  const CARET_NATIVE_COLOR_PROP = '--agy-claude-caret-native-color';
  const FOCUS_SETTLE_MS = 120;

  const COMPOSER_SELECTOR = '[data-testid="agent-input-box"], .surface-composer-card, [aria-label="Message input"], [data-agy-original-aria-label="Message input"], [data-testid="agy-inline-edit-host"]';
  const EXCLUDED_SELECTOR = '.xterm, .monaco-editor, .monaco-diff-editor, [data-testid="agy-powertools-page"]';

  if (globalThis.__agyClaudeStyle?.version === VERSION) {
    if (globalThis.__agyClaudeStyleInit) {
      globalThis.__agyClaudeStyle.update(globalThis.__agyClaudeStyleInit);
    }
    return;
  }
  try { globalThis.__agyClaudeStyle?.dispose?.(); } catch {}
  // Clean up any stale v1.0.x fixed caret element if present
  try { document.getElementById('agy-claude-caret')?.remove(); } catch {}

  const CARET_PROBE_PROPERTIES = ['padding', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height'];
  const CARET_MIRRORED_PROPERTIES = [
    'direction', 'font-family', 'font-size', 'font-size-adjust', 'font-stretch', 'font-style',
    'font-variant', 'font-weight', 'font-feature-settings', 'font-variation-settings', 'font-kerning',
    'letter-spacing', 'word-spacing', 'line-height', 'text-align', 'text-indent', 'text-transform',
    'tab-size', 'white-space', 'word-break', 'overflow-wrap', 'hyphens',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left'
  ];

  let currentPayload = globalThis.__agyClaudeStyleInit || { settings: { enabled: true, caretMotion: 'glide' }, css: '' };
  let disposed = false;
  let styleEl = null;
  let probeHome = null;
  const DARK_THEME_CLASSES = ['dark', 'dark-theme', 'theme-dark'];
  const LIGHT_THEME_CLASSES = ['light', 'light-theme', 'theme-light'];
  const polarityDeltas = new WeakMap();

  function syncElementThemePolarity(el, want) {
    if (!el) return;
    if (want === 'native') {
      const rec = polarityDeltas.get(el);
      if (rec) {
        for (const cls of rec.added) el.classList.remove(cls);
        for (const cls of rec.removed) el.classList.add(cls);
        polarityDeltas.delete(el);
      }
      return;
    }

    let rec = polarityDeltas.get(el);
    if (!rec) {
      rec = { added: new Set(), removed: new Set() };
      polarityDeltas.set(el, rec);
    }

    const toAdd = want === 'light' ? LIGHT_THEME_CLASSES : DARK_THEME_CLASSES;
    const toRemove = want === 'light' ? DARK_THEME_CLASSES : LIGHT_THEME_CLASSES;

    for (const cls of toRemove) {
      if (el.classList.contains(cls)) {
        if (!rec.added.has(cls)) rec.removed.add(cls);
        rec.added.delete(cls);
        el.classList.remove(cls);
      }
    }
    for (const cls of toAdd) {
      if (!el.classList.contains(cls)) {
        if (!rec.removed.has(cls)) rec.added.add(cls);
        rec.removed.delete(cls);
        el.classList.add(cls);
      }
    }
  }

  function syncBodyThemePolarity(settings, effectivePreset) {
    const enabled = settings?.enabled !== false;
    const rawPreset = effectivePreset || (settings?.themePreset === 'claude-warm' ? 'claude-warm-dark' : (settings?.themePreset || 'claude-warm-dark'));
    const want = !enabled || rawPreset === 'none'
      ? 'native'
      : ((rawPreset === 'claude-warm-light' || rawPreset === 'prism-crystal') ? 'light' : 'dark');

    syncElementThemePolarity(document.documentElement, want);
    syncElementThemePolarity(document.body, want);
  }

  const osColorMq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function reportOsScheme() {
    if (!osColorMq) return;
    try {
      if (typeof globalThis.__agyClaudeBridge === 'function') {
        globalThis.__agyClaudeBridge(JSON.stringify({
          type: 'os-scheme',
          scheme: osColorMq.matches ? 'light' : 'dark'
        }));
      }
    } catch {}
  }
  const onOsSchemeChange = () => reportOsScheme();
  if (osColorMq?.addEventListener) {
    osColorMq.addEventListener('change', onOsSchemeChange);
  }
  reportOsScheme();

  const layers = new Map();
  const watchedSurfaces = new Map();
  const emptyLineSpots = new Map();
  const plainSpots = new WeakMap();
  const measuredFamilies = new Set();

  let faceGeneration = 0;
  let queued = false;
  let rafId = 0;
  let transitionRafId = 0;
  let compositionRafId = 0;
  let focusSettleTimer = 0;
  let endKeyed = false;

  function ensureStyle() {
    if (!document.head) return null;
    if (!styleEl || !styleEl.isConnected) {
      styleEl = document.getElementById(STYLE_ID);
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = STYLE_ID;
        document.head.appendChild(styleEl);
      }
    }
    return styleEl;
  }

  function ensureProbeHome() {
    if (!document.body) return null;
    if (!probeHome || !probeHome.isConnected) {
      probeHome = document.createElement('div');
      probeHome.setAttribute('aria-hidden', 'true');
      probeHome.style.cssText = 'position:fixed;top:-99999px;left:-99999px;width:0;height:0;overflow:hidden;pointer-events:none;visibility:hidden;';
      document.body.appendChild(probeHome);
    }
    return probeHome;
  }

  function caretSurfaceOf(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.closest?.(EXCLUDED_SELECTOR)) return null;
    const inComposer = el.matches?.(COMPOSER_SELECTOR) || Boolean(el.closest?.(COMPOSER_SELECTOR)) || el.getAttribute?.('data-agy-claude-playground') === 'true';
    if (!inComposer) return null;
    if (el.isContentEditable) return 'rich';
    if ((el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') && !el.disabled && !el.readOnly) return 'plain';
    return null;
  }

  function childIndex(parent, child) {
    let idx = 0;
    for (let n = parent.firstChild; n !== null; n = n.nextSibling) {
      if (n === child) return idx;
      idx += 1;
    }
    return -1;
  }

  function nearestBreak(range) {
    const container = range.startContainer;
    const offset = range.startOffset;
    if (container instanceof HTMLBRElement) return { lineBreak: container, before: offset === 0 };
    if (container instanceof Text) {
      const parent = container.parentNode;
      if (!parent) return null;
      const idx = childIndex(parent, container);
      if (idx < 0) return null;
      if (offset === container.data.length) {
        const next = parent.childNodes[idx + 1];
        if (next instanceof HTMLBRElement) return { lineBreak: next, before: true };
      }
      if (offset === 0) {
        const prev = parent.childNodes[idx - 1];
        if (prev instanceof HTMLBRElement) return { lineBreak: prev, before: false };
      }
      return null;
    }
    const next = container.childNodes[offset];
    if (next instanceof HTMLBRElement) return { lineBreak: next, before: true };
    const prev = container.childNodes[offset - 1];
    if (prev instanceof HTMLBRElement) return { lineBreak: prev, before: false };
    return null;
  }

  function takeEmptyLineSpot(copied, home) {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;';
    for (let i = 0; i < CARET_PROBE_PROPERTIES.length; i += 1) {
      probe.style.setProperty(CARET_PROBE_PROPERTIES[i], copied[i]);
    }
    probe.style.whiteSpace = 'pre-wrap';
    probe.appendChild(document.createElement('br'));
    home.appendChild(probe);
    const probeRect = probe.getBoundingClientRect();
    const br = probe.firstElementChild;
    const brRect = br ? br.getBoundingClientRect() : null;
    probe.remove();
    if (!brRect || !(brRect.height > 0)) return null;
    return { dx: brRect.left - probeRect.left, dy: brRect.top - probeRect.top, height: brRect.height };
  }

  function emptyLineBox(input, home) {
    if (!home) return null;
    const cs = getComputedStyle(input);
    const copied = CARET_PROBE_PROPERTIES.map(p => cs.getPropertyValue(p));
    const key = `${faceGeneration}\u0000${copied.join('\u0000')}`;
    let spot = emptyLineSpots.get(key);
    if (spot === undefined) {
      spot = takeEmptyLineSpot(copied, home);
      emptyLineSpots.set(key, spot);
    }
    if (!spot) return null;
    const r = input.getBoundingClientRect();
    return { left: r.left + spot.dx, top: r.top + spot.dy, height: spot.height };
  }

  function measureRich(input, range, home) {
    const rects = range.getClientRects();
    for (let i = rects.length - 1; i >= 0; i -= 1) {
      const r = rects[i];
      if (r && r.height > 0 && Number.isFinite(r.left) && Number.isFinite(r.top)) {
        return { box: { left: r.left, top: r.top, height: r.height }, field: null };
      }
    }
    const br = range.getBoundingClientRect();
    if (br && br.height > 0 && Number.isFinite(br.left) && Number.isFinite(br.top)) {
      return { box: { left: br.left, top: br.top, height: br.height }, field: null };
    }

    const anchor = nearestBreak(range);
    if (anchor) {
      const breakRect = anchor.lineBreak.getBoundingClientRect();
      if (breakRect && breakRect.height > 0) {
        if (anchor.before) {
          return { box: { left: breakRect.left, top: breakRect.top, height: breakRect.height }, field: null };
        }
        const block = anchor.lineBreak.parentElement;
        if (block) {
          const lh = Number.parseFloat(getComputedStyle(block).lineHeight);
          return {
            box: {
              left: block.getBoundingClientRect().left,
              top: breakRect.top + (Number.isFinite(lh) ? lh : breakRect.height),
              height: breakRect.height
            },
            field: null
          };
        }
      }
    }

    // Read-only 1-char neighbor probe for text nodes where Chromium collapses to 0x0
    if (range.startContainer.nodeType === 3) {
      const tn = range.startContainer;
      const off = range.startOffset;
      const len = tn.data ? tn.data.length : 0;
      if (off > 0) {
        const probe = document.createRange();
        probe.setStart(tn, off - 1);
        probe.setEnd(tn, off);
        const pr = probe.getClientRects();
        const last = pr[pr.length - 1];
        if (last && last.height > 0) {
          return { box: { left: last.right, top: last.top, height: last.height }, field: null };
        }
      } else if (len > 0) {
        const probe = document.createRange();
        probe.setStart(tn, 0);
        probe.setEnd(tn, 1);
        const pr = probe.getClientRects()[0];
        if (pr && pr.height > 0) {
          return { box: { left: pr.left, top: pr.top, height: pr.height }, field: null };
        }
      }
    }

    // Empty paragraph / empty editor fallback
    const hostBlock = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    if (hostBlock && (!hostBlock.textContent || hostBlock.textContent.length === 0)) {
      const box = emptyLineBox(hostBlock, home) || emptyLineBox(input, home);
      if (box) return { box, field: null };
    }
    return null;
  }

  function takePlainSpot(input, caretAt, isEnd, width, copied, home) {
    const mirror = document.createElement('div');
    mirror.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;margin:0;border:0;box-sizing:content-box;height:auto;overflow:hidden;';
    for (let i = 0; i < CARET_MIRRORED_PROPERTIES.length; i += 1) {
      mirror.style.setProperty(CARET_MIRRORED_PROPERTIES[i], copied[i]);
    }
    mirror.style.width = `${width}px`;
    const marker = document.createElement('span');
    mirror.textContent = input.value.slice(0, caretAt);
    marker.textContent = input.value.slice(caretAt) || '\u200b';
    mirror.appendChild(marker);
    home.appendChild(mirror);

    const mirrorRect = mirror.getBoundingClientRect();
    let spot = marker.getClientRects()[0];
    let edge = spot ? spot.left : undefined;
    const before = mirror.firstChild;
    if (isEnd && spot && before instanceof Text && caretAt > 0 && input.value[caretAt - 1] !== '\n') {
      const prev = document.createRange();
      prev.setStart(before, caretAt - 1);
      prev.setEnd(before, caretAt);
      const rects = prev.getClientRects();
      const last = rects[rects.length - 1];
      if (last && last.top < spot.top - 1) {
        spot = last;
        edge = last.right;
      }
    }
    mirror.remove();
    if (!spot || edge === undefined) return null;

    let dy = spot.top - mirrorRect.top;
    if (input instanceof HTMLInputElement) {
      const cs = getComputedStyle(input);
      const contentH = input.clientHeight - (Number.parseFloat(cs.paddingTop) || 0) - (Number.parseFloat(cs.paddingBottom) || 0);
      dy += Math.max(0, (contentH - spot.height) / 2);
    }
    let height = spot.height;
    if (!(height > 0)) {
      const cs = getComputedStyle(input);
      const lh = Number.parseFloat(cs.lineHeight);
      height = Number.isFinite(lh) ? lh : (Number.parseFloat(cs.fontSize) || 14) * 1.4;
    }
    return { dx: edge - mirrorRect.left, dy, height };
  }

  function measurePlain(input, isEnd, home) {
    if (!home) return null;
    const field = DOMRect.fromRect(input.getBoundingClientRect());
    const cs = getComputedStyle(input);
    const padX = (Number.parseFloat(cs.paddingLeft) || 0) + (Number.parseFloat(cs.paddingRight) || 0);
    const width = Math.max(0, input.clientWidth - padX);
    const caretAt = input.selectionEnd;
    if (caretAt === null) return null;
    const copied = CARET_MIRRORED_PROPERTIES.map(p => cs.getPropertyValue(p));
    const key = `${faceGeneration}\u0000${isEnd ? 'end' : 'plain'}\u0000${caretAt}\u0000${width}\u0000${input.value}\u0000${copied.join('\u0000')}`;
    const remembered = plainSpots.get(input);
    let spot = remembered && remembered.key === key ? remembered.spot : null;
    if (!remembered || remembered.key !== key) {
      spot = takePlainSpot(input, caretAt, isEnd, width, copied, home);
      plainSpots.set(input, { key, spot });
    }
    if (!spot) return null;
    return {
      box: {
        left: field.left + input.clientLeft + spot.dx - input.scrollLeft,
        top: field.top + input.clientTop + spot.dy - input.scrollTop,
        height: spot.height
      },
      field
    };
  }

  function clipToField(input, field, box) {
    const clipTop = field.top + input.clientTop;
    const clipBottom = clipTop + input.clientHeight;
    const top = Math.max(box.top, clipTop);
    const bottom = Math.min(box.top + box.height, clipBottom);
    if (bottom - top < 1) return null;
    return { left: box.left, top, height: bottom - top };
  }

  function isMotionEnabled() {
    const s = currentPayload?.settings;
    return Boolean(s && s.enabled !== false && s.caretMotion !== 'native');
  }

  function hideLayer(layer) {
    layer.caret.removeAttribute(CARET_VISIBLE_ATTR);
    layer.visible = false;
  }

  function releaseLayer(input, layer) {
    try { layer.caret.remove(); } catch {}
    input.removeAttribute(CARET_ATTR);
    if (layer.markedHost) layer.host.removeAttribute(CARET_HOST_ATTR);
  }

  // Skip all caret work unless the observed field currently holds focus (focusin/out re-sync on change)
  function inputIsActive(input) {
    const a = document.activeElement;
    return Boolean(a && (a === input || input.contains(a)));
  }

  // selectionchange fires for every text selection in the chat; only react when a caret surface is focused
  function onSelectionChange() {
    if (document.hidden) return;
    const a = document.activeElement;
    if (a instanceof HTMLElement && (layers.has(a) || caretSurfaceOf(a) !== null)) queue();
  }

  function observeRichSurface(input) {
    for (const [surface, stop] of watchedSurfaces) {
      if (surface.isConnected) continue;
      stop();
      watchedSurfaces.delete(surface);
    }
    if (watchedSurfaces.has(input)) return;
    const mo = new MutationObserver(() => {
      if (document.hidden || !inputIsActive(input)) return;
      if (isMotionEnabled()) queue();
    });
    mo.observe(input, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['contenteditable'] });
    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(() => {
        if (document.hidden || !inputIsActive(input)) return;
        if (isMotionEnabled()) queue();
      });
      ro.observe(input);
    }
    watchedSurfaces.set(input, () => {
      mo.disconnect();
      if (ro) ro.disconnect();
    });
  }

  function layerFor(input) {
    const host = input.parentElement;
    if (!host) return null;
    const known = layers.get(input);
    if (known && known.host === host) {
      if (known.caret.isConnected) return known;
      host.appendChild(known.caret);
      known.visible = false;
      return known;
    }
    if (known) {
      releaseLayer(input, known);
      layers.delete(input);
    }
    const hostCs = getComputedStyle(host);
    if (hostCs.display === 'contents') return null;
    const markedHost = hostCs.position === 'static';
    if (markedHost) host.setAttribute(CARET_HOST_ATTR, '');
    const caret = document.createElement('div');
    caret.setAttribute(CARET_LAYER_ATTR, '');
    caret.setAttribute('aria-hidden', 'true');
    host.appendChild(caret);
    if (input.isContentEditable) observeRichSurface(input);
    const layer = { caret, visible: false, host, markedHost };
    layers.set(input, layer);
    return layer;
  }

  function drawCaret(layer, box) {
    const rect = layer.host.getBoundingClientRect();
    const left = Math.round(box.left - rect.left - layer.host.clientLeft + layer.host.scrollLeft);
    const top = Math.round(box.top - rect.top - layer.host.clientTop + layer.host.scrollTop);
    const height = Math.max(12, Math.min(48, Math.round(box.height)));

    const fresh = !layer.visible;
    if (fresh) layer.caret.style.transitionProperty = 'none';
    layer.caret.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    layer.caret.style.height = `${height}px`;

    if (fresh) {
      layer.visible = true;
      layer.caret.setAttribute(CARET_VISIBLE_ATTR, '');
      if (transitionRafId) cancelAnimationFrame(transitionRafId);
      transitionRafId = requestAnimationFrame(() => {
        transitionRafId = 0;
        if (disposed) return;
        layer.caret.style.transitionProperty = '';
      });
    }

    // Restart ONLY the blink animation, leaving the GPU transform glide untouched
    if (typeof layer.caret.getAnimations === 'function') {
      for (const anim of layer.caret.getAnimations()) {
        if (anim.animationName === CARET_BLINK_NAME) {
          anim.currentTime = 0;
        }
      }
    }
  }

  function syncNow() {
    if (disposed) return;
    if (!isMotionEnabled()) {
      for (const [input, layer] of layers) releaseLayer(input, layer);
      layers.clear();
      return;
    }

    const active = document.activeElement;
    const kind = active instanceof HTMLElement ? caretSurfaceOf(active) : null;
    if (kind === 'rich' && active instanceof HTMLElement) observeRichSurface(active);

    let target = null;
    let range = null;
    const sel = document.getSelection();
    if (kind === 'rich' && active instanceof HTMLElement && active.isContentEditable && sel && sel.isCollapsed && sel.rangeCount > 0) {
      const candidate = sel.getRangeAt(0);
      if (active.contains(candidate.startContainer)) {
        target = active;
        range = candidate;
      }
    } else if (kind === 'plain' && (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) && active.selectionStart === active.selectionEnd) {
      target = active;
    }

    for (const [input, layer] of layers) {
      if (!input.isConnected) {
        releaseLayer(input, layer);
        layers.delete(input);
        const stop = watchedSurfaces.get(input);
        if (stop) { stop(); watchedSurfaces.delete(input); }
        continue;
      }
      if (input === target) continue;
      hideLayer(layer);
      input.removeAttribute(CARET_ATTR);
    }

    if (!target) return;

    const home = ensureProbeHome();
    measuredFamilies.add(getComputedStyle(target).fontFamily);
    const nativeColor = !target.hasAttribute(CARET_ATTR) ? (() => {
      const cs = getComputedStyle(target);
      return cs.caretColor === 'auto' || cs.caretColor === 'rgba(0, 0, 0, 0)' ? cs.color : cs.caretColor;
    })() : null;

    const reading = (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement)
      ? measurePlain(target, endKeyed, home)
      : (range ? measureRich(target, range, home) : null);

    const layer = layerFor(target);
    if (!layer) return;

    if (!reading) {
      target.removeAttribute(CARET_ATTR);
      hideLayer(layer);
      return;
    }

    if (nativeColor) {
      layer.caret.style.setProperty(CARET_NATIVE_COLOR_PROP, nativeColor);
    }

    const box = reading.field ? clipToField(target, reading.field, reading.box) : reading.box;
    if (!box || !(box.height > 0)) {
      target.removeAttribute(CARET_ATTR);
      hideLayer(layer);
      return;
    }

    drawCaret(layer, box);
    target.setAttribute(CARET_ATTR, '');
  }

  function queue() {
    if (disposed || queued) return;
    queued = true;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      queued = false;
      syncNow();
    });
  }

  function syncAfterFocusChange() {
    queue();
    if (focusSettleTimer) clearTimeout(focusSettleTimer);
    focusSettleTimer = setTimeout(() => {
      focusSettleTimer = 0;
      const active = document.activeElement;
      if (active instanceof HTMLElement && caretSurfaceOf(active) !== null && !active.hasAttribute(CARET_ATTR)) {
        queue();
      }
    }, FOCUS_SETTLE_MS);
  }

  const onBeforeInput = () => { endKeyed = false; };
  const onFieldInput = ev => {
    if (ev.target instanceof Element && caretSurfaceOf(ev.target) !== null) queue();
  };
  const onKeyDown = ev => {
    if (ev.key === 'Shift' || ev.key === 'Control' || ev.key === 'Meta' || ev.key === 'Alt') return;
    endKeyed = ev.key === 'End' && !ev.shiftKey;
  };
  const onPointerDown = () => { endKeyed = false; };
  const onScroll = ev => {
    const t = ev.target;
    if ((t instanceof HTMLTextAreaElement || t instanceof HTMLInputElement) && layers.has(t)) queue();
  };
  const onCompStart = () => queue();
  const onCompEnd = () => {
    if (compositionRafId) cancelAnimationFrame(compositionRafId);
    compositionRafId = requestAnimationFrame(() => {
      compositionRafId = 0;
      queue();
    });
  };
  const onFacesLoaded = () => {
    faceGeneration += 1;
    emptyLineSpots.clear();
    queue();
  };

  document.addEventListener('selectionchange', onSelectionChange);
  document.addEventListener('focusin', syncAfterFocusChange);
  document.addEventListener('focusout', syncAfterFocusChange);
  document.addEventListener('beforeinput', onBeforeInput);
  document.addEventListener('input', onFieldInput, true);
  document.addEventListener('compositionstart', onCompStart, true);
  document.addEventListener('compositionend', onCompEnd, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('resize', queue);
  if (document.fonts?.addEventListener) {
    document.fonts.addEventListener('loadingdone', onFacesLoaded);
  }

  function applyPayload(payload) {
    if (disposed || !payload || typeof payload !== 'object') return;
    currentPayload = payload;
    const s = payload.settings || {};
    const eff = payload.effectivePreset || s.themePreset || 'claude-warm-dark';
    syncBodyThemePolarity(s, eff);
    const st = ensureStyle();
    if (st) {
      st.textContent = s.enabled === false ? '' : String(payload.css || '');
    }
    if (document.documentElement) {
      document.documentElement.dataset.agyClaudeTheme = s.enabled === false ? 'off' : eff;
      document.documentElement.dataset.agyClaudeCaret = s.enabled === false ? 'native' : (s.caretMotion || 'glide');
    }
    queue();
    try { globalThis.__agyClaudeFx?.update?.(payload); } catch {}
  }

  const onDomReady = () => {
    if (!disposed) applyPayload(currentPayload);
  };

  function dispose() {
    disposed = true;
    document.removeEventListener('DOMContentLoaded', onDomReady);
    try { globalThis.__agyClaudeFx?.dispose?.(); } catch {}
    if (osColorMq?.removeEventListener) {
      osColorMq.removeEventListener('change', onOsSchemeChange);
    }
    syncBodyThemePolarity({ enabled: false, themePreset: 'none' }, 'none');
    if (rafId) cancelAnimationFrame(rafId);
    if (transitionRafId) cancelAnimationFrame(transitionRafId);
    if (compositionRafId) cancelAnimationFrame(compositionRafId);
    if (focusSettleTimer) clearTimeout(focusSettleTimer);
    document.removeEventListener('selectionchange', onSelectionChange);
    document.removeEventListener('focusin', syncAfterFocusChange);
    document.removeEventListener('focusout', syncAfterFocusChange);
    document.removeEventListener('beforeinput', onBeforeInput);
    document.removeEventListener('input', onFieldInput, true);
    document.removeEventListener('compositionstart', onCompStart, true);
    document.removeEventListener('compositionend', onCompEnd, true);
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', queue);
    if (document.fonts?.removeEventListener) {
      document.fonts.removeEventListener('loadingdone', onFacesLoaded);
    }
    for (const stop of watchedSurfaces.values()) stop();
    watchedSurfaces.clear();
    for (const [input, layer] of layers) releaseLayer(input, layer);
    layers.clear();
    if (styleEl && styleEl.isConnected) styleEl.remove();
    if (probeHome && probeHome.isConnected) probeHome.remove();
    if (document.documentElement) {
      delete document.documentElement.dataset.agyClaudeTheme;
      delete document.documentElement.dataset.agyClaudeCaret;
    }
    delete globalThis.__agyClaudeStyle;
  }

  globalThis.__agyClaudeStyle = {
    version: VERSION,
    update: applyPayload,
    dispose,
    status: () => ({
      version: VERSION,
      enabled: currentPayload?.settings?.enabled !== false,
      themePreset: currentPayload?.settings?.themePreset || 'claude-warm-dark',
      caretMotion: currentPayload?.settings?.caretMotion || 'glide',
      layerCount: layers.size
    })
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
  } else {
    applyPayload(currentPayload);
  }
})();
