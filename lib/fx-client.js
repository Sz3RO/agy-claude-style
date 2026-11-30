(() => {
  const FX_VERSION = '2.3.3';
  if (globalThis.__agyClaudeFx?.version === FX_VERSION) {
    if (globalThis.__agyClaudeStyleInit) globalThis.__agyClaudeFx.update(globalThis.__agyClaudeStyleInit);
    return;
  }
  try { globalThis.__agyClaudeFx?.dispose?.(); } catch {}

  const rippleCore = globalThis.__agyCsRippleEngine || null;
  const mascotFsm = globalThis.__agyCsMascotFsm || null;
  const crabAssets = globalThis.__agyCsCrabAssets || null;

  const THEME_LIST = [
    { id: 'claude-warm-dark', label: 'Claude Warm Dark', dot: '#D97757' },
    { id: 'claude-warm-light', label: 'Claude Warm Light', dot: '#C15F3C' },
    { id: 'claude-midnight', label: 'Claude Midnight', dot: '#E07D5C' },
    { id: 'prism-obsidian', label: 'Prism Obsidian', dot: '#4F8BFF' },
    { id: 'prism-crystal', label: 'Prism Crystal', dot: '#2563EB' },
    { id: 'aurora-gemini', label: 'Aurora Gemini', dot: '#7AA2F7' },
    { id: 'aurora-emerald', label: 'Aurora Emerald', dot: '#2DD4BF' },
    { id: 'aurora-amethyst', label: 'Aurora Amethyst', dot: '#B794F4' },
    { id: 'none', label: 'Native Antigravity', dot: '#888888' }
  ];

  // Crisp integer pixel-art scales: Clawd native stage 52x36px -> 52/104/156px; Cat SVG widths 44/58/74px
  const CRAB_SCALES = { sm: 1, md: 2, lg: 3 };
  const CAT_WIDTHS = { sm: 44, md: 58, lg: 74 };

  function svgPrismCat({ width = 58, state = 'idle', blink = false, frame = 0 } = {}) {
    const height = Math.round(width * 0.75);
    const step = frame % 2;
    const isSleep = state === 'sleeping';
    const isHappy = state === 'happy' || state === 'tickle';
    const isError = state === 'error';
    const isThinking = state === 'thinking';
    const isWaking = state === 'waking';
    const isTyping = state === 'typing';
    const tailY = (isTyping || isHappy) ? (step === 1 ? 3 : 5) : (step === 1 ? 4 : 5);
    const earLift = isWaking ? 0 : 1;

    let eyes = '<rect x="5" y="5" width="2" height="2" fill="#14111B"/><rect x="9" y="5" width="2" height="2" fill="#14111B"/><rect x="5" y="5" width="1" height="1" fill="#FFFFFF"/><rect x="9" y="5" width="1" height="1" fill="#FFFFFF"/>';
    if (isSleep || blink) {
      eyes = '<rect x="5" y="6" width="2" height="1" fill="#14111B"/><rect x="9" y="6" width="2" height="1" fill="#14111B"/>';
    } else if (isHappy) {
      eyes = '<rect x="5" y="5" width="1" height="1" fill="#14111B"/><rect x="6" y="4" width="1" height="1" fill="#14111B"/><rect x="9" y="4" width="1" height="1" fill="#14111B"/><rect x="10" y="5" width="1" height="1" fill="#14111B"/>';
    } else if (isError) {
      eyes = '<rect x="5" y="5" width="2" height="2" fill="#EF4444"/><rect x="9" y="5" width="2" height="2" fill="#EF4444"/>';
    } else if (isThinking) {
      eyes = '<rect x="5" y="5" width="2" height="2" fill="#14111B"/><rect x="9" y="5" width="2" height="2" fill="#14111B"/><rect x="6" y="5" width="1" height="1" fill="#FFFFFF"/><rect x="10" y="5" width="1" height="1" fill="#FFFFFF"/>';
    }

    const extra = isError
      ? '<rect x="13" y="2" width="1" height="2" fill="#38BDF8"/><rect x="13" y="4" width="1" height="1" fill="#7DD3FC"/>'
      : isThinking
        ? `<rect x="13" y="${step === 0 ? 1 : 2}" width="2" height="1" fill="#E9D5FF"/><rect x="14" y="3" width="1" height="1" fill="#C4B5FD"/>`
        : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 16 12" shape-rendering="crispEdges" style="display:block;image-rendering:pixelated;">
      <rect x="3" y="${earLift}" width="2" height="2" fill="#A78BFA"/>
      <rect x="10" y="${earLift}" width="2" height="2" fill="#A78BFA"/>
      <rect x="4" y="${earLift + 1}" width="1" height="1" fill="#F472B6"/>
      <rect x="10" y="${earLift + 1}" width="1" height="1" fill="#F472B6"/>
      <rect x="3" y="3" width="9" height="6" fill="#A78BFA"/>
      <rect x="2" y="4" width="11" height="4" fill="#9B7DF2"/>
      ${eyes}
      <rect x="7" y="7" width="1" height="1" fill="#F9A8D4"/>
      <rect x="13" y="${tailY}" width="2" height="1" fill="#C4B5FD"/>
      <rect x="14" y="${tailY - 1}" width="1" height="2" fill="#C4B5FD"/>
      ${extra}
      <rect x="${4 + (isSleep ? 0 : step)}" y="9" width="2" height="2" fill="#7C5CD6"/>
      <rect x="${9 - (isSleep ? 0 : step)}" y="9" width="2" height="2" fill="#7C5CD6"/>
    </svg>`;
  }

  let disposed = false;
  let settings = (globalThis.__agyClaudeStyleInit && globalThis.__agyClaudeStyleInit.settings) || {};
  let effectivePreset = (globalThis.__agyClaudeStyleInit && globalThis.__agyClaudeStyleInit.effectivePreset) || settings.themePreset || 'claude-warm-dark';
  let activeScenePreset = (globalThis.__agyClaudeStyleInit && globalThis.__agyClaudeStyleInit.scenePreset) || '';
  let updateState = (globalThis.__agyClaudeStyleInit && globalThis.__agyClaudeStyleInit.update) || null;
  let lastActiveMascotMode = (settings.mascotMode && settings.mascotMode !== 'off') ? settings.mascotMode : 'clawd';
  const reducedMotionMq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function isReducedMotion() {
    return Boolean(reducedMotionMq?.matches);
  }

  function sendBridge(msg) {
    try {
      if (typeof globalThis.__agyClaudeBridge === 'function') {
        globalThis.__agyClaudeBridge(JSON.stringify(msg));
      }
    } catch {}
  }

  function sendPatch(patch) {
    sendBridge({ type: 'patch', patch });
  }

  /* ==================== 1. TOP-BAR QUICK SWITCHER ==================== */
  let topbarRoot = null;
  let topbarOpen = false;

  function setTopbarOpen(open) {
    topbarOpen = Boolean(open);
    if (!topbarRoot) return;
    const pop = topbarRoot.querySelector('#agy-cs-tb-pop');
    if (pop) pop.dataset.open = topbarOpen ? 'true' : 'false';
    const btn = topbarRoot.querySelector('#agy-cs-tb-btn');
    if (btn) btn.setAttribute('aria-expanded', topbarOpen ? 'true' : 'false');
  }

  function renderTopbar() {
    const want = settings.enabled !== false && settings.topBarSwitcher !== false;
    if (!want || !document.body) {
      if (topbarRoot && topbarRoot.isConnected) topbarRoot.remove();
      topbarRoot = null;
      topbarOpen = false;
      return;
    }
    if (!topbarRoot || !topbarRoot.isConnected) {
      topbarRoot = document.createElement('div');
      topbarRoot.id = 'agy-cs-topbar-root';
      topbarRoot.innerHTML = `
        <button type="button" class="agy-cs-topbar-pill" id="agy-cs-tb-btn" aria-haspopup="menu" aria-expanded="false" title="Đổi nhanh Claude / Prism / Aurora Theme & Scene">
          <span class="agy-cs-topbar-dot"></span>
          <span id="agy-cs-tb-label">Theme</span>
        </button>
        <div class="agy-cs-topbar-pop" id="agy-cs-tb-pop" role="menu"></div>
      `;
      document.body.appendChild(topbarRoot);
      topbarRoot.querySelector('#agy-cs-tb-btn').addEventListener('click', ev => {
        ev.stopPropagation();
        setTopbarOpen(!topbarOpen);
      });
    }

    const curPreset = effectivePreset === 'claude-warm' ? 'claude-warm-dark' : (effectivePreset || 'claude-warm-dark');
    const curItem = THEME_LIST.find(t => t.id === curPreset) || THEME_LIST[0];
    const lbl = topbarRoot.querySelector('#agy-cs-tb-label');
    if (lbl) {
      const shortName = curItem.label.replace('Claude ', '').replace('Aurora ', '').replace('Prism ', '');
      lbl.textContent = settings.themeFollowOs ? `Auto · ${shortName}` : shortName;
    }
    const tbBtn = topbarRoot.querySelector('#agy-cs-tb-btn');
    const hasUpdate = Boolean(updateState?.shouldNotify && updateState?.latestVersion);
    if (tbBtn) tbBtn.dataset.hasUpdate = hasUpdate ? 'true' : 'false';

    const pop = topbarRoot.querySelector('#agy-cs-tb-pop');
    if (!pop) return;
    setTopbarOpen(topbarOpen);
    const itemsHtml = THEME_LIST.map(t =>
      `<button type="button" class="agy-cs-pop-item" data-preset="${t.id}" data-active="${!settings.themeFollowOs && t.id === curPreset}">
        <span>${t.label}</span>
        <span class="agy-cs-pop-sw" style="background:${t.dot}"></span>
      </button>`
    ).join('');
    const curMascotMode = settings.mascotMode || 'clawd';
    if (curMascotMode !== 'off') lastActiveMascotMode = curMascotMode;
    const nextMascot = curMascotMode === 'off' ? lastActiveMascotMode : 'off';
    const glassOn = settings.opticalGlass !== false;
    const rippleOn = settings.homeRipple !== false;
    const updateHtml = hasUpdate
      ? `<button type="button" class="agy-cs-pop-item agy-cs-pop-update" data-update-action="${updateState.canAutoUpdate ? 'apply' : 'open'}"><span>⬆ Bản mới v${String(updateState.latestVersion).replace(/[<>&"']/g, '')}</span><span>${updateState.updating ? '…' : 'Cập nhật'}</span></button><div class="agy-cs-pop-sep"></div>`
      : '';
    pop.innerHTML = `
      ${updateHtml}
      <div class="agy-cs-pop-sec">Theme Preset</div>
      <button type="button" class="agy-cs-pop-item" data-toggle="themeFollowOs" data-active="${Boolean(settings.themeFollowOs)}"><span>Auto Follow OS</span><span>${settings.themeFollowOs ? 'ON' : 'OFF'}</span></button>
      ${itemsHtml}
      <div class="agy-cs-pop-sep"></div>
      <div class="agy-cs-pop-sec">Scene Preset</div>
      <div class="agy-cs-pop-scene-row">
        <button type="button" class="agy-cs-pop-chip" data-scene="full" data-active="${activeScenePreset === 'full'}">Full</button>
        <button type="button" class="agy-cs-pop-chip" data-scene="focus" data-active="${activeScenePreset === 'focus'}">Focus</button>
        <button type="button" class="agy-cs-pop-chip" data-scene="eco" data-active="${activeScenePreset === 'eco'}">Eco</button>
      </div>
      <div class="agy-cs-pop-sep"></div>
      <div class="agy-cs-pop-sec">Quick FX</div>
      <button type="button" class="agy-cs-pop-item" data-toggle="opticalGlass" data-active="${glassOn}"><span>Optical Glass</span><span>${glassOn ? 'ON' : 'OFF'}</span></button>
      <button type="button" class="agy-cs-pop-item" data-toggle="mascotMode" data-val="${nextMascot}" data-active="${curMascotMode !== 'off'}"><span>Pixel Mascot</span><span>${curMascotMode !== 'off' ? curMascotMode : 'OFF'}</span></button>
      <button type="button" class="agy-cs-pop-item" data-toggle="homeRipple" data-active="${rippleOn}"><span>2D Ripple Sea</span><span>${rippleOn ? 'ON' : 'OFF'}</span></button>
    `;
    pop.onclick = ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.dataset.updateAction === 'apply') {
        sendBridge({ type: 'update-apply' });
        setTopbarOpen(false);
      } else if (btn.dataset.updateAction === 'open') {
        if (updateState?.releaseUrl) window.open(updateState.releaseUrl, '_blank', 'noopener,noreferrer');
        setTopbarOpen(false);
      } else if (btn.dataset.preset) {
        sendPatch({ themeFollowOs: false, themePreset: btn.dataset.preset });
        setTopbarOpen(false);
      } else if (btn.dataset.scene) {
        sendBridge({ type: 'scene', scene: btn.dataset.scene });
        setTopbarOpen(false);
      } else if (btn.dataset.toggle === 'mascotMode') {
        sendPatch({ mascotMode: btn.dataset.val });
      } else if (btn.dataset.toggle) {
        const k = btn.dataset.toggle;
        const curVal = (k === 'opticalGlass' || k === 'homeRipple') ? (settings[k] !== false) : Boolean(settings[k]);
        sendPatch({ [k]: !curVal });
      }
    };
  }

  const onDocClickClosePop = ev => {
    if (!topbarOpen || !topbarRoot) return;
    if (!topbarRoot.contains(ev.target)) {
      setTopbarOpen(false);
    }
  };
  const onDocKeyDownClosePop = ev => {
    if (!topbarOpen || ev.key !== 'Escape') return;
    setTopbarOpen(false);
    topbarRoot?.querySelector?.('#agy-cs-tb-btn')?.focus?.();
  };
  document.addEventListener('click', onDocClickClosePop, true);
  document.addEventListener('keydown', onDocKeyDownClosePop, true);

  /* ==================== 2. MULTI-STATE PIXEL MASCOT (19-SHEET CLAWD + CAT + STACK) ==================== */
  let mascotEl = null;
  let mascotStage = mascotFsm ? mascotFsm.freshStage(Date.now()) : null;
  let mascotAnimRaf = 0;
  let mascotPollTimer = 0;
  let mascotDecisionTimer = 0;
  let mascotPhysRaf = 0;
  let mascotBubbleTimer = 0;
  let mascotRainbowUntil = 0;
  let mascotLastFrameAt = 0;
  let mascotFrameIdx = 0;
  let mascotActiveAnimKey = 'idle';
  let mascotActiveMode = 'loop';
  let mascotCatFrame = 0;
  let lastCatSvgKey = '';
  let wasRunning = false;
  let clickCountBurst = [];

  // Damped spring state for hop & drag-release bounce
  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dynX = 0;
  let dynY = 0;
  let velX = 0;
  let velY = 0;

  function mascotPlayMs(key) {
    const sheet = crabAssets?.CRAB_SHEETS?.[key] || crabAssets?.CRAB_SHEETS?.idle;
    const frames = sheet ? sheet.frames : 12;
    const frameMs = crabAssets?.CRAB_FRAME_MS || 80;
    return frames * frameMs;
  }

  function clearMascotDragListeners() {
    window.removeEventListener('pointermove', onMascotPointerMove, true);
    window.removeEventListener('pointerup', onMascotPointerUp, true);
    window.removeEventListener('pointercancel', onMascotPointerUp, true);
    window.removeEventListener('blur', onMascotPointerUp);
  }

  function spawnSparks(cx, cy, symbols = ['♥', '✦', '★'], count = 6) {
    if (!document.body || isReducedMotion()) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#D97757';
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('div');
      sp.className = 'agy-cs-spark';
      sp.textContent = symbols[i % symbols.length];
      sp.style.left = `${Math.round(cx + (Math.random() - 0.5) * 22)}px`;
      sp.style.top = `${Math.round(cy - 4)}px`;
      sp.style.color = i % 2 === 0 ? accent : '#F472B6';
      sp.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 52)}px`);
      sp.style.setProperty('--dy', `${Math.round(-22 - Math.random() * 30)}px`);
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 700);
    }
  }

  function showMascotBubble(text, ms = 1200) {
    if (!mascotEl) return;
    const b = mascotEl.querySelector('.agy-cs-mascot-bubble');
    if (!b) return;
    b.textContent = text;
    b.dataset.show = 'true';
    clearTimeout(mascotBubbleTimer);
    mascotBubbleTimer = setTimeout(() => { b.dataset.show = 'false'; }, ms);
  }

  function hasMascotMotion() {
    return Math.abs(dynX) >= 0.2 || Math.abs(dynY) >= 0.2 || Math.abs(velX) >= 0.2 || Math.abs(velY) >= 0.2;
  }

  function stepMascotPhysics() {
    mascotPhysRaf = 0;
    if (disposed || !mascotEl || dragging) return;
    const k = 0.16;
    const damp = 0.74;
    velX = (velX - dynX * k) * damp;
    velY = (velY - dynY * k) * damp;
    dynX += velX;
    dynY += velY;
    if (!hasMascotMotion()) {
      dynX = 0; dynY = 0; velX = 0; velY = 0;
      positionMascot();
      return;
    }
    positionMascot();
    mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
  }

  function kickMascot(vy = -7, vx = 0) {
    if (isReducedMotion()) return;
    velY += vy;
    velX += vx;
    if (!mascotPhysRaf && !dragging) mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
  }

  let domVersion = 0;
  let detectCache = null;
  const DETECT_CACHE_TTL_MS = 3000;

  function detectAgentState() {
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    const isRunning = Boolean(comp && comp.querySelector('button[aria-label*="Stop" i], [data-testid*="stop" i]'));
    const takeoverVisible = Boolean(document.querySelector('[data-testid="interaction-takeover-card"]'));
    // Idle + DOM unchanged since last scan: reuse (avoids scanning every response in long sessions)
    const nowTs = Date.now();
    if (!isRunning && detectCache && detectCache.ver === domVersion && nowTs - detectCache.ts < DETECT_CACHE_TTL_MS) {
      return { isRunning: false, isThinking: false, hasError: detectCache.hasError, needsAttention: takeoverVisible };
    }
    let isThinking = false;
    let hasError = false;
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (conv) {
      const responses = conv.querySelectorAll('[data-testid="agent-response"]');
      const lastResp = responses[responses.length - 1] || null;
      if (isRunning) {
        const thinkingEl = (lastResp || conv).querySelector('[data-testid*="thinking" i], [aria-label*="Thinking" i], [data-state="thinking"]');
        if (thinkingEl) {
          isThinking = true;
        } else if (lastResp && lastResp.querySelector('.animate-pulse, .animate-spin, [role="progressbar"]')) {
          isThinking = true;
        }
      }
      if (lastResp) {
        const alerts = lastResp.querySelectorAll('[role="alert"], [data-testid*="error" i]');
        if (alerts.length > 0) {
          const lastAlert = alerts[alerts.length - 1];
          const ar = lastAlert.getBoundingClientRect?.();
          if (ar && ar.height > 8 && ar.bottom > 0 && ar.top < window.innerHeight) {
            hasError = true;
          }
        }
      }
    }
    if (!isRunning) detectCache = { ver: domVersion, ts: nowTs, hasError };
    return { isRunning, isThinking, hasError, needsAttention: takeoverVisible };
  }

  function rectsOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function shouldTuckMascot(mascotBox) {
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    if (!comp) return true;
    if (comp.querySelector('[data-testid="slash-command-menu"], [role="listbox"], [role="option"]')) return true;
    if (document.querySelector('[role="dialog"][aria-modal="true"], [data-testid="slash-command-menu"]')) return true;
    if (mascotBox) {
      const blockers = document.querySelectorAll('[data-radix-popper-content-wrapper], [data-testid="side-question-panel"]');
      for (let i = 0; i < blockers.length; i++) {
        const br = blockers[i].getBoundingClientRect?.();
        if (!br || br.width < 8 || br.height < 8) continue;
        if (rectsOverlap(mascotBox, br)) return true;
      }
    }
    return false;
  }

  function applyCrabSheetVars(stageEl, key, frame, scale) {
    if (!crabAssets || !stageEl) return;
    const sheet = crabAssets.CRAB_SHEETS[key] || crabAssets.CRAB_SHEETS.idle;
    const urls = crabAssets.CRAB_SHEET_URLS[key] || crabAssets.CRAB_SHEET_URLS.idle;
    if (!sheet || !urls) return;
    const gutter = crabAssets.CRAB_GUTTER || 1;
    const [cw, ch] = mascotFsm ? mascotFsm.cellSize(sheet, gutter) : [sheet.box[2] + gutter * 2, sheet.box[3] + gutter * 2];
    const cols = sheet.columns || 8;
    const rows = Math.ceil(sheet.frames / cols);
    const sprite = stageEl.querySelector('.agy-cs-crab-sprite');
    const strip = stageEl.querySelector('.agy-cs-crab-strip');
    if (!sprite || !strip) return;

    const stripW = Math.round(cw * cols * scale);
    const stripH = Math.round(ch * rows * scale);
    stageEl.style.width = `${Math.round(52 * scale)}px`;
    stageEl.style.height = `${Math.round(36 * scale)}px`;

    sprite.style.left = `${Math.round(sheet.box[0] * scale)}px`;
    sprite.style.top = `${Math.round(sheet.box[1] * scale)}px`;
    sprite.style.width = `${Math.round(sheet.box[2] * scale)}px`;
    sprite.style.height = `${Math.round(sheet.box[3] * scale)}px`;

    strip.style.width = `${stripW}px`;
    strip.style.height = `${stripH}px`;
    strip.style.backgroundSize = `${stripW}px ${stripH}px`;
    if (strip.dataset.sheetKey !== key) {
      strip.dataset.sheetKey = key;
      strip.style.backgroundImage = `url("${urls.body}")`;
      strip.style.setProperty('--agy-cs-crab-ink', `url("${urls.ink}")`);
    }
    const clampedFrame = Math.max(0, Math.min(sheet.frames - 1, frame));
    strip.style.transform = mascotFsm
      ? mascotFsm.frameOffset(sheet, clampedFrame, gutter, scale)
      : `translate3d(${-((clampedFrame % cols) * cw + gutter) * scale}px, ${-(Math.floor(clampedFrame / cols) * ch + gutter) * scale}px, 0)`;
  }

  function ensureMascotDomStructure() {
    if (!mascotEl) return;
    const mode = settings.mascotMode || 'clawd';
    const wrap = mascotEl.querySelector('.agy-cs-mascot-body');
    if (!wrap || wrap.dataset.mode === mode) return;
    wrap.dataset.mode = mode;
    lastCatSvgKey = '';

    if (mode === 'cat') {
      wrap.innerHTML = '<div class="agy-cs-cat-slot"></div>';
    } else if (mode === 'stack') {
      wrap.innerHTML = `
        <div class="agy-cs-stack-wrap">
          <div class="agy-cs-cat-slot agy-cs-stack-top"></div>
          <div class="agy-cs-crab-stage">
            <div class="agy-cs-crab-sprite"><span class="agy-cs-crab-strip"></span></div>
          </div>
        </div>
      `;
    } else {
      wrap.innerHTML = `
        <div class="agy-cs-crab-stage">
          <div class="agy-cs-crab-sprite"><span class="agy-cs-crab-strip"></span></div>
        </div>
      `;
    }
  }

  function getMascotMetrics() {
    const mode = settings.mascotMode || 'clawd';
    const sizeKey = settings.mascotSize || 'md';
    const scale = CRAB_SCALES[sizeKey] || CRAB_SCALES.md;
    const catW = CAT_WIDTHS[sizeKey] || CAT_WIDTHS.md;
    const stackCatW = Math.round(catW * 0.76);
    const stackCatH = Math.round(stackCatW * 0.75);
    const crabHeadroom = 20 * scale;
    const boxW = mode === 'cat' ? catW : Math.round(52 * scale);
    const boxH = mode === 'cat'
      ? Math.round(catW * 0.75)
      : (mode === 'stack' ? Math.max(Math.round(36 * scale), stackCatH + Math.round(16 * scale)) : Math.round(36 * scale));
    return { mode, sizeKey, scale, catW, stackCatW, stackCatH, crabHeadroom, boxW, boxH };
  }

  function renderMascotFrame() {
    if (!mascotEl) return;
    ensureMascotDomStructure();
    const { mode, scale, catW, stackCatW, stackCatH, crabHeadroom } = getMascotMetrics();
    const still = isReducedMotion();
    const sheet = crabAssets?.CRAB_SHEETS?.[mascotActiveAnimKey] || crabAssets?.CRAB_SHEETS?.idle;
    const effectiveFrame = still ? (sheet?.still || 0) : mascotFrameIdx;

    if (mode === 'clawd' || mode === 'stack') {
      const stageEl = mascotEl.querySelector('.agy-cs-crab-stage');
      applyCrabSheetVars(stageEl, mascotActiveAnimKey, effectiveFrame, scale);
    }
    if (mode === 'cat' || mode === 'stack') {
      const catSlot = mascotEl.querySelector('.agy-cs-cat-slot');
      if (catSlot) {
        const w = mode === 'stack' ? stackCatW : catW;
        if (mode === 'stack') {
          const topPad = Math.max(0, crabHeadroom - stackCatH);
          catSlot.style.position = 'relative';
          catSlot.style.left = `${Math.round(10 * scale)}px`;
          catSlot.style.marginTop = `${topPad}px`;
          catSlot.style.marginBottom = `${-crabHeadroom}px`;
        } else {
          catSlot.style.position = '';
          catSlot.style.left = '';
          catSlot.style.marginTop = '';
          catSlot.style.marginBottom = '';
        }
        const catFrame = still ? 0 : mascotCatFrame;
        const blink = !still && mascotActiveAnimKey !== 'sleeping' && (catFrame % 9 === 0);
        const svgKey = `${w}|${mascotActiveAnimKey}|${blink ? 1 : 0}|${catFrame % 2}`;
        if (svgKey !== lastCatSvgKey) {
          lastCatSvgKey = svgKey;
          catSlot.innerHTML = svgPrismCat({
            width: w,
            state: mascotActiveAnimKey,
            blink,
            frame: catFrame
          });
        }
      }
    }

    const bubble = mascotEl.querySelector('.agy-cs-mascot-bubble');
    if (bubble) {
      if (mode === 'cat') {
        bubble.style.left = '50%';
        bubble.style.bottom = '100%';
      } else {
        bubble.style.left = `${Math.round(36 * scale)}px`;
        const topOffset = mode === 'stack' ? (16 * scale + stackCatH + 4) : (16 * scale + 6);
        bubble.style.bottom = `${Math.round(topOffset)}px`;
      }
    }
  }

  function scheduleMascotDecisionTimer(now) {
    if (mascotDecisionTimer) {
      clearTimeout(mascotDecisionTimer);
      mascotDecisionTimer = 0;
    }
    if (disposed || !mascotEl || !mascotFsm || !mascotStage || document.hidden) return;
    const at = mascotFsm.nextDecisionAt(mascotStage, now, false, mascotPlayMs);
    if (!Number.isFinite(at)) return;
    const delay = Math.max(16, Math.min(60000, Math.ceil(at - now)));
    mascotDecisionTimer = setTimeout(() => {
      mascotDecisionTimer = 0;
      if (disposed || !mascotEl || document.hidden) return;
      const t = Date.now();
      stepMascotFsm(t);
      renderMascotFrame();
    }, delay);
  }

  function stepMascotFsm(now) {
    if (!mascotFsm || !mascotStage) return;
    const curSessionId = typeof location === 'object' ? `${location.pathname || ''}${location.search || ''}` : '';
    if (mascotStage.sessionId !== null && mascotStage.sessionId !== curSessionId) {
      wasRunning = false;
      mascotStage.moment = null;
      mascotStage.queued = null;
    }
    mascotStage.sessionId = curSessionId;

    // Ensure 'once' animations always complete on schedule even under prefers-reduced-motion or hidden loops
    if (mascotStage.current && mascotStage.current.mode === 'once' && mascotStage.current.done !== true) {
      if (now >= mascotStage.current.start + mascotPlayMs(mascotStage.current.key)) {
        mascotStage.current.done = true;
        mascotFsm.finishStage(mascotStage, mascotStage.current.key, now, Math.random);
      }
    }

    const info = detectAgentState();
    if (wasRunning && !info.isRunning) {
      mascotFsm.takeMoment(mascotStage, info.hasError ? 'error' : 'happy', now);
      if (!info.hasError) {
        showMascotBubble('✓ xong rồi!', 1500);
        kickMascot(-6, 0);
      } else {
        showMascotBubble('! có lỗi', 1800);
      }
      queueCodeScan();
    }
    wasRunning = info.isRunning;

    const level = mascotFsm.levelFromActiveInfo(info);
    mascotStage.level = level;
    const next = mascotFsm.decideStage(mascotStage, now, level, {
      extrasAllowed: !dragging,
      extras: mascotFsm.CRAB_EXTRAS,
      random: Math.random
    });

    const cur = mascotStage.current;
    const isFreshReaction = Boolean(mascotStage.reaction && mascotStage.reaction.fresh);
    if (!cur || cur.key !== next.key || isFreshReaction) {
      if (isFreshReaction || mascotFsm.switchSettles(mascotStage, next, now)) {
        if (mascotStage.reaction && mascotStage.reaction.key === next.key) {
          mascotStage.reaction.fresh = false;
        }
        mascotStage.current = { key: next.key, mode: next.mode, priority: next.priority, start: now, done: false };
        mascotActiveAnimKey = next.key;
        mascotActiveMode = next.mode;
        mascotFrameIdx = 0;
        if (next.key === 'thinking') showMascotBubble('✦ thinking…', 1100);
        else if (next.key === 'notification') showMascotBubble('? chờ бро duyệt', 1600);
        else if (next.key === 'waking') showMascotBubble('ohayo!', 950);
        if (isReducedMotion()) renderMascotFrame();
      }
    }
    scheduleMascotDecisionTimer(now);
  }

  function isMascotAnimRunnable() {
    return Boolean(
      !disposed &&
      mascotEl &&
      !document.hidden &&
      !isReducedMotion() &&
      mascotEl.style.display !== 'none' &&
      mascotEl.dataset.tucked !== 'true'
    );
  }

  function syncMascotAnimLoop() {
    if (isMascotAnimRunnable()) {
      if (!mascotAnimRaf) mascotAnimRaf = requestAnimationFrame(mascotLoop);
    } else if (mascotAnimRaf) {
      cancelAnimationFrame(mascotAnimRaf);
      mascotAnimRaf = 0;
    }
  }

  function positionMascot() {
    if (!mascotEl) return;
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    if (!comp || document.hidden) {
      mascotEl.style.display = 'none';
      syncMascotAnimLoop();
      return;
    }
    const r = comp.getBoundingClientRect();
    if (r.width < 120 || r.height < 20 || r.top < 40) {
      mascotEl.style.display = 'none';
      syncMascotAnimLoop();
      return;
    }
    mascotEl.style.display = 'block';

    const { boxW, boxH } = getMascotMetrics();
    let baseX = r.right - boxW - 10;
    let baseY = r.top - boxH + 4;
    let forceTuck = false;

    const takeover = document.querySelector('[data-testid="interaction-takeover-card"]');
    if (takeover) {
      const tr = takeover.getBoundingClientRect();
      if (tr.height > 12 && tr.width > 40 && Math.abs(tr.bottom - r.top) < 120) {
        const aboveY = tr.top - boxH + 4;
        if (aboveY >= 36) {
          baseX = tr.right - boxW - 10;
          baseY = aboveY;
        } else {
          forceTuck = true;
        }
      }
    }

    const x = Math.round(baseX + dynX);
    const y = Math.round(baseY + dynY);
    const mascotBox = { left: x, top: y, right: x + boxW, bottom: y + boxH };
    mascotEl.dataset.tucked = (forceTuck || shouldTuckMascot(mascotBox)) ? 'true' : 'false';
    mascotEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    mascotEl.dataset.rainbow = Date.now() < mascotRainbowUntil ? 'true' : 'false';
    syncMascotAnimLoop();
  }

  function mascotLoop(now) {
    mascotAnimRaf = 0;
    if (!isMascotAnimRunnable()) return;
    const frameMs = crabAssets?.CRAB_FRAME_MS || 80;

    if (now - mascotLastFrameAt >= frameMs) {
      mascotLastFrameAt = now;
      const sheet = crabAssets?.CRAB_SHEETS?.[mascotActiveAnimKey] || crabAssets?.CRAB_SHEETS?.idle;
      const totalFrames = sheet ? sheet.frames : 24;
      mascotFrameIdx += 1;
      if (mascotFrameIdx % 4 === 0) mascotCatFrame += 1;
      if (mascotFrameIdx >= totalFrames) {
        if (mascotActiveMode === 'once') {
          mascotFrameIdx = totalFrames - 1;
          if (mascotStage && mascotStage.current) mascotStage.current.done = true;
          if (mascotFsm && mascotStage) {
            mascotFsm.finishStage(mascotStage, mascotActiveAnimKey, Date.now(), Math.random);
            stepMascotFsm(Date.now());
          }
        } else {
          mascotFrameIdx = 0;
        }
      }
      renderMascotFrame();
    }
    mascotAnimRaf = requestAnimationFrame(mascotLoop);
  }

  const onMascotPointerMove = ev => {
    if (!dragging) return;
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 4) {
      if (!dragMoved) {
        dragMoved = true;
        if (mascotFsm && mascotStage) {
          mascotFsm.triggerReaction(mascotStage, 'drag', 'loop', Date.now());
          stepMascotFsm(Date.now());
        }
      }
    }
    dynX = dx;
    dynY = dy;
    positionMascot();
  };

  const onMascotPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    clearMascotDragListeners();
    if (mascotFsm && mascotStage) mascotFsm.clearReaction(mascotStage, 'drag');
    if (dragMoved) {
      if (mascotFsm && mascotStage) {
        mascotFsm.takeMoment(mascotStage, 'happy', Date.now());
        stepMascotFsm(Date.now());
      }
      showMascotBubble('wheee!', 900);
      if (!mascotPhysRaf) mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
    } else if (hasMascotMotion() && !mascotPhysRaf) {
      mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
    }
  };

  function getMascotHitRect() {
    if (!mascotEl) return null;
    const hitEl = mascotEl.querySelector('.agy-cs-crab-sprite') || mascotEl.querySelector('.agy-cs-cat-slot') || mascotEl;
    return hitEl.getBoundingClientRect();
  }

  function syncMascotMount() {
    const want = settings.enabled !== false && settings.mascotMode && settings.mascotMode !== 'off';
    if (!want || !document.body) {
      if (mascotPollTimer) { clearInterval(mascotPollTimer); mascotPollTimer = 0; }
      if (mascotDecisionTimer) { clearTimeout(mascotDecisionTimer); mascotDecisionTimer = 0; }
      if (mascotAnimRaf) { cancelAnimationFrame(mascotAnimRaf); mascotAnimRaf = 0; }
      if (mascotPhysRaf) { cancelAnimationFrame(mascotPhysRaf); mascotPhysRaf = 0; }
      if (mascotBubbleTimer) { clearTimeout(mascotBubbleTimer); mascotBubbleTimer = 0; }
      dragging = false;
      dragMoved = false;
      dynX = 0; dynY = 0; velX = 0; velY = 0;
      lastCatSvgKey = '';
      clearMascotDragListeners();
      if (mascotEl && mascotEl.isConnected) mascotEl.remove();
      mascotEl = null;
      return;
    }
    if (!mascotEl || !mascotEl.isConnected) {
      mascotStage = mascotFsm ? mascotFsm.freshStage(Date.now()) : null;
      lastCatSvgKey = '';
      mascotEl = document.createElement('div');
      mascotEl.id = 'agy-cs-mascot';
      mascotEl.title = 'Click trái/phải để chọc · Double-click để cù · Chuột phải vẫy tay · Kéo thả ném lò xo · Click 5× Rainbow Prism!';
      mascotEl.innerHTML = '<div class="agy-cs-mascot-bubble"></div><div class="agy-cs-mascot-body"></div>';

      mascotEl.addEventListener('pointerdown', ev => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        dragging = true;
        dragMoved = false;
        dragStartX = ev.clientX - dynX;
        dragStartY = ev.clientY - dynY;
        if (mascotFsm && mascotStage) mascotFsm.wakeStage(mascotStage, Date.now());
        window.addEventListener('pointermove', onMascotPointerMove, true);
        window.addEventListener('pointerup', onMascotPointerUp, true);
        window.addEventListener('pointercancel', onMascotPointerUp, true);
        window.addEventListener('blur', onMascotPointerUp);
      });

      mascotEl.addEventListener('click', ev => {
        ev.stopPropagation();
        if (dragMoved) { dragMoved = false; return; }
        const now = Date.now();
        const mr = getMascotHitRect();
        if (!mr) return;
        const clickedLeft = ev.clientX < (mr.left + mr.width / 2);
        kickMascot(-8.5, clickedLeft ? 2.2 : -2.2);
        spawnSparks(mr.left + mr.width / 2, mr.top + 4, ['♥', '✦', '★'], 6);

        clickCountBurst = clickCountBurst.filter(t => now - t < 1800);
        clickCountBurst.push(now);
        if (clickCountBurst.length >= 5) {
          clickCountBurst = [];
          mascotRainbowUntil = now + 5000;
          if (mascotFsm && mascotStage) {
            mascotFsm.triggerReaction(mascotStage, 'happy', 'once', now);
            stepMascotFsm(now);
          }
          showMascotBubble('✦ RAINBOW PRISM!', 2200);
          spawnSparks(mr.left + mr.width / 2, mr.top + 4, ['✦', '★', '◆', '♥'], 12);
        } else {
          if (mascotFsm && mascotStage) {
            mascotFsm.triggerReaction(mascotStage, clickedLeft ? 'poke-left' : 'poke-right', 'once', now);
            stepMascotFsm(now);
          }
          const replies = ['♥', '✦', '(^‿^)', 'hi бро!'];
          showMascotBubble(replies[clickCountBurst.length % replies.length], 950);
        }
        renderMascotFrame();
      });

      mascotEl.addEventListener('dblclick', ev => {
        ev.stopPropagation();
        const now = Date.now();
        const mr = getMascotHitRect();
        if (!mr) return;
        if (!isReducedMotion()) {
          velY = Math.min(velY, -10);
          velX = 0;
          if (!mascotPhysRaf && !dragging) mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
        }
        spawnSparks(mr.left + mr.width / 2, mr.top + 4, ['♥', '♥', '✦', '♪'], 5);
        if (mascotFsm && mascotStage) {
          mascotFsm.triggerReaction(mascotStage, 'tickle', 'once', now);
          stepMascotFsm(now);
        }
        showMascotBubble('hehe~ ♥', 1100);
        renderMascotFrame();
      });

      mascotEl.addEventListener('contextmenu', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        const now = Date.now();
        kickMascot(-6, 0);
        if (mascotFsm && mascotStage) {
          mascotFsm.triggerReaction(mascotStage, 'idle-wave', 'once', now);
          stepMascotFsm(now);
        }
        showMascotBubble('o/ hi!', 1000);
        renderMascotFrame();
      });

      document.body.appendChild(mascotEl);
    }
    ensureMascotDomStructure();
    stepMascotFsm(Date.now());
    renderMascotFrame();
    positionMascot();
    if (!mascotPollTimer) {
      mascotPollTimer = setInterval(() => {
        if (disposed || document.hidden || !mascotEl) return;
        stepMascotFsm(Date.now());
        positionMascot();
      }, 650);
    }
    syncMascotAnimLoop();
  }

  /* ==================== 3. 2D WAVE PDE + FRACTAL CLOUD RIPPLE SEA (HOME AMBIENT + CHAT 0% IDLE CPU) ==================== */
  let rippleCanvas = null;
  let rippleWaves = null;
  let rippleField = null;
  let rippleHostEl = null;
  let rippleIsHome = false;
  let rippleResizeObserver = null;
  let rippleCols = 0;
  let rippleRows = 0;
  let rippleRaf = 0;
  let rippleHomeTimer = 0;
  let rippleLastNow = 0;
  let rippleScrollFrozenUntil = 0;
  let rippleRect = null;
  let ripplePaletteCache = null;
  let rippleError = null;

  function detectRippleHost() {
    const home = document.querySelector('.agy-home');
    if (home) {
      const r = home.getBoundingClientRect();
      if (r.width >= 160 && r.height >= 160 && r.bottom > 0 && r.top < window.innerHeight) {
        return { el: home, rect: r, isHome: true };
      }
    }
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (!conv) return null;
    const r = conv.getBoundingClientRect();
    if (r.width < 160 || r.height < 160) return null;
    const hasMessages = Boolean(conv.querySelector('[data-testid="user-input-step"], [data-testid="agent-response"]'));
    const hasGreeting = Boolean(document.querySelector('[data-testid="home-greeting"]'));
    return { el: conv, rect: r, isHome: hasGreeting || !hasMessages };
  }

  function readRipplePalette() {
    const cs = getComputedStyle(document.documentElement);
    const isLight = (document.body?.classList.contains('light') && !document.body?.classList.contains('dark'))
      || (document.documentElement?.classList.contains('light') && !document.documentElement?.classList.contains('dark'))
      || document.documentElement?.dataset?.theme === 'light';
    const inkRgb = rippleCore?.parseCssColorToRgb(cs.getPropertyValue('--muted-foreground')) || (isLight ? [110, 106, 97] : [163, 160, 150]);
    const waveRgb = rippleCore?.parseCssColorToRgb(cs.getPropertyValue('--primary')) || [217, 119, 87];
    const fontFamily = cs.getPropertyValue('--font-mono').trim() || 'ui-monospace, Consolas, monospace';
    return { dark: !isLight, ink: inkRgb, wave: waveRgb, fontFamily };
  }

  function getRipplePalette() {
    if (!ripplePaletteCache) ripplePaletteCache = readRipplePalette();
    return ripplePaletteCache;
  }

  function stopRippleTimers() {
    if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
    if (rippleHomeTimer) { clearTimeout(rippleHomeTimer); rippleHomeTimer = 0; }
  }

  function destroyRipple() {
    stopRippleTimers();
    if (rippleResizeObserver) {
      try { rippleResizeObserver.disconnect(); } catch {}
      rippleResizeObserver = null;
    }
    if (rippleField) {
      try { rippleField.dispose({ loseContext: true }); } catch {}
      rippleField = null;
    }
    rippleWaves = null;
    rippleHostEl = null;
    rippleIsHome = false;
    rippleCols = 0;
    rippleRows = 0;
    rippleRect = null;
    ripplePaletteCache = null;
    rippleError = null;
    if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
    rippleCanvas = null;
  }

  function applyRippleCanvasBox(canvas, left, top, cssW, cssH, pxW, pxH) {
    canvas.style.display = 'block';
    canvas.style.left = `${left}px`;
    canvas.style.top = `${top}px`;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
  }

  function ensureRippleSurface() {
    const want = rippleCore && settings.enabled !== false && settings.homeRipple !== false;
    if (!want || !document.body) {
      destroyRipple();
      return null;
    }
    const host = detectRippleHost();
    if (!host) {
      stopRippleTimers();
      rippleHostEl = null;
      rippleIsHome = false;
      rippleRect = null;
      if (rippleCanvas) rippleCanvas.style.display = 'none';
      return null;
    }

    if (host.el !== rippleHostEl) {
      if (rippleResizeObserver) {
        try { rippleResizeObserver.disconnect(); } catch {}
        rippleResizeObserver = null;
      }
      rippleHostEl = host.el;
      if (typeof ResizeObserver === 'function') {
        rippleResizeObserver = new ResizeObserver(() => {
          if (!disposed) syncRippleState();
        });
        rippleResizeObserver.observe(host.el);
      }
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(host.rect.width);
    const h = Math.round(host.rect.height);
    const cols = Math.max(8, Math.min(260, Math.floor(w / rippleCore.RIPPLE.cellWidth)));
    const rows = Math.max(8, Math.min(140, Math.floor(h / rippleCore.RIPPLE.cellHeight)));
    const cssW = cols * rippleCore.RIPPLE.cellWidth;
    const cssH = rows * rippleCore.RIPPLE.cellHeight;
    const left = Math.round(host.rect.left + Math.floor((w - cssW) / 2));
    const top = Math.round(host.rect.top + Math.floor((h - cssH) / 2));
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);

    if (!rippleCanvas || !rippleCanvas.isConnected) {
      rippleCanvas = document.createElement('canvas');
      rippleCanvas.id = 'agy-cs-ripple-canvas';
      document.body.appendChild(rippleCanvas);
    }

    const needsRebuild = !rippleField || !rippleWaves || cols !== rippleCols || rows !== rippleRows || rippleCanvas.width !== pxW || rippleCanvas.height !== pxH;
    applyRippleCanvasBox(rippleCanvas, left, top, cssW, cssH, pxW, pxH);

    if (needsRebuild) {
      if (rippleField) { try { rippleField.dispose({ loseContext: false }); } catch {} }
      rippleCols = cols;
      rippleRows = rows;
      rippleWaves = rippleCore.createWaveField(cols, rows);
      rippleField = rippleCore.createGlyphField(rippleCanvas, cols, rows, rippleWaves, {
        onFallbackCanvas() {
          if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
          const fresh = document.createElement('canvas');
          fresh.id = 'agy-cs-ripple-canvas';
          document.body.appendChild(fresh);
          applyRippleCanvasBox(fresh, left, top, cssW, cssH, pxW, pxH);
          rippleCanvas = fresh;
          return fresh;
        }
      });
      rippleError = rippleField?.error || null;
    }
    rippleIsHome = host.isHome;
    rippleRect = { left, top, width: cssW, height: cssH };
    return host;
  }

  function scheduleRippleLoop() {
    if (disposed || document.hidden || rippleRaf) return;
    if (rippleHomeTimer) {
      clearTimeout(rippleHomeTimer);
      rippleHomeTimer = 0;
    }
    rippleLastNow = performance.now();
    rippleRaf = requestAnimationFrame(stepRippleLoop);
  }

  function scheduleHomeAmbientTick() {
    if (disposed || document.hidden || rippleRaf || rippleHomeTimer || !rippleIsHome || isReducedMotion()) return;
    const intervalMs = Math.max(120, Math.round(1000 / (rippleCore?.RIPPLE?.changeRate || 2)));
    rippleHomeTimer = setTimeout(() => {
      rippleHomeTimer = 0;
      if (!disposed && !document.hidden && rippleIsHome && !isReducedMotion()) {
        scheduleRippleLoop();
      }
    }, intervalMs);
  }

  function stepRippleLoop(now) {
    rippleRaf = 0;
    if (disposed || document.hidden || settings.enabled === false || settings.homeRipple === false) return;
    if (!rippleHostEl || !rippleHostEl.isConnected || !rippleWaves || !rippleField) return;

    const scrolling = !rippleIsHome && now < rippleScrollFrozenUntil;
    if (scrolling) {
      rippleWaves.reset();
      rippleField.clear();
      return;
    }

    const dt = rippleLastNow > 0 ? Math.min(0.05, Math.max(0, (now - rippleLastNow) / 1000)) : 0.016;
    rippleLastNow = now;
    const still = isReducedMotion() || !rippleIsHome;
    const showCloud = rippleIsHome;

    if (rippleWaves.active()) {
      rippleWaves.advance(dt);
    }

    if (rippleField.needsDraw(now, still, showCloud)) {
      rippleField.draw(now, getRipplePalette(), still, showCloud);
    }

    // Smooth 60fps only while waves/glow are active; idle home uses low-frequency timer; active chat uses 0% idle CPU.
    if (rippleField.busy()) {
      rippleRaf = requestAnimationFrame(stepRippleLoop);
    } else if (rippleIsHome && !isReducedMotion()) {
      scheduleHomeAmbientTick();
    } else if (!rippleIsHome) {
      rippleField.clear();
    }
  }

  function spawnRipple(clientX, clientY, scale = 1) {
    if (disposed || document.hidden || !rippleCore || settings.enabled === false || settings.homeRipple === false) return;
    if (!rippleIsHome && performance.now() < rippleScrollFrozenUntil) return;
    if (!rippleField || !rippleWaves || !rippleRect || !rippleHostEl || !rippleHostEl.isConnected) {
      const host = ensureRippleSurface();
      if (!host) return;
    }
    if (!rippleWaves || !rippleField || !rippleRect) return;
    if (!rippleIsHome && performance.now() < rippleScrollFrozenUntil) return;
    const x = clientX - rippleRect.left;
    const y = clientY - rippleRect.top;
    if (x < 0 || y < 0 || x > rippleRect.width || y > rippleRect.height) return;
    const col = (x / rippleRect.width) * rippleCols;
    const row = (y / rippleRect.height) * rippleRows;
    rippleWaves.disturb(col, row, scale);
    rippleField.invalidate();
    scheduleRippleLoop();
  }

  function syncRippleState() {
    if (settings.enabled === false || settings.homeRipple === false) {
      destroyRipple();
      return;
    }
    const host = ensureRippleSurface();
    if (!host) return;
    if (rippleField) rippleField.invalidate();
    if (host.isHome) {
      scheduleRippleLoop();
    } else if (!rippleField?.busy()) {
      stopRippleTimers();
      rippleField?.clear();
    }
  }

  const onCanvasPointerDown = ev => {
    if (ev.button !== 0) return;
    if (ev.target?.closest?.('button, a, input, textarea, select, label, summary, pre, code, [contenteditable="true"], [role="button"], [role="menuitem"], [role="option"], [data-testid="interaction-takeover-card"], [data-testid="side-question-panel"], #agy-cs-topbar-root, #agy-cs-mascot, .xterm, .monaco-editor')) return;
    if (!ev.target?.closest?.('.agy-home, [data-testid="conversation-view"]')) return;
    spawnRipple(ev.clientX, ev.clientY, 1);
  };

  const onComposerType = ev => {
    if (mascotFsm && mascotStage) mascotFsm.wakeStage(mascotStage, Date.now());
    if (mascotEl && ev.target?.closest?.('[data-testid="agent-input-box"]')) {
      kickMascot(-2.4, 0);
    }
  };

  const onComposerKey = ev => {
    if (ev.key === 'Enter' && !ev.shiftKey && ev.target?.closest?.('[data-testid="agent-input-box"]')) {
      const now = Date.now();
      if (mascotFsm && mascotStage) {
        mascotFsm.wakeStage(mascotStage, now);
        stepMascotFsm(now);
      }
      kickMascot(-6.5, 0);
      const comp = document.querySelector('[data-testid="agent-input-box"]');
      if (comp) {
        const cr = comp.getBoundingClientRect();
        spawnRipple(cr.left + cr.width / 2, cr.top - 16, 0.85);
      }
    }
  };

  const onViewportScroll = ev => {
    const t = ev.target;
    const isConvScroll = t instanceof Element && (t.matches?.('[data-testid="autoscroll-viewport"]') || t.closest?.('[data-testid="conversation-view"]'));
    if (mascotEl) {
      const comp = document.querySelector('[data-testid="agent-input-box"]');
      if (t === document || t === document.documentElement || t === document.body || (t instanceof Element && comp && (t.contains(comp) || isConvScroll))) {
        positionMascot();
      }
    }
    if (isConvScroll && !rippleIsHome) {
      rippleScrollFrozenUntil = performance.now() + 320;
      if (rippleRaf && rippleField) {
        stopRippleTimers();
        rippleWaves?.reset();
        rippleField.clear();
      }
    }
  };

  document.addEventListener('pointerdown', onCanvasPointerDown, true);

  /* Panel drag-resize fast path: flag <html> while a resize handle is held so CSS can suspend heavy effects */
  const RESIZE_HANDLE_SEL = '[role="separator"], [data-panel-resize-handle-id], [data-resize-handle], [class*="resizer" i], [class*="resize-handle" i], [class*="gutter" i], [class*="sash" i]';
  let resizingActive = false;
  const endPanelResize = () => {
    if (!resizingActive) return;
    resizingActive = false;
    document.documentElement.removeAttribute('data-agy-cs-resizing');
    window.removeEventListener('pointerup', endPanelResize, true);
    window.removeEventListener('pointercancel', endPanelResize, true);
    window.removeEventListener('blur', endPanelResize);
    if (!disposed) { positionMascot(); queueCodeScan(); }
  };
  const onPanelResizeDown = ev => {
    if (resizingActive || ev.button !== 0 || !(ev.target instanceof Element)) return;
    if (ev.target.closest('#agy-cs-mascot')) return;
    let isHandle = Boolean(ev.target.closest(RESIZE_HANDLE_SEL));
    if (!isHandle) {
      const cur = getComputedStyle(ev.target).cursor || '';
      isHandle = /resize/.test(cur);
    }
    if (!isHandle) return;
    resizingActive = true;
    document.documentElement.setAttribute('data-agy-cs-resizing', '');
    window.addEventListener('pointerup', endPanelResize, true);
    window.addEventListener('pointercancel', endPanelResize, true);
    window.addEventListener('blur', endPanelResize);
  };
  document.addEventListener('pointerdown', onPanelResizeDown, true);
  document.addEventListener('input', onComposerType, true);
  document.addEventListener('keydown', onComposerKey, true);
  document.addEventListener('scroll', onViewportScroll, { capture: true, passive: true });

  /* ==================== 4. LONG CODE BLOCK AUTO-COLLAPSE ==================== */
  let codeScanQueued = false;
  let codeScanRaf = 0;
  let codeSeen = new WeakSet();

  function countCodeLines(box) {
    const codeNode = box.querySelector('code');
    let text = '';
    if (codeNode) {
      text = codeNode.textContent || '';
    } else {
      for (let n = box.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 1 && n.classList?.contains('agy-cs-code-toggle')) continue;
        text += n.textContent || '';
      }
    }
    const trimmed = text.replace(/\r?\n$/, '');
    return trimmed ? trimmed.split(/\r?\n/).length : 0;
  }

  function attachCodeToggle(box) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'agy-cs-code-toggle';
    btn.style.userSelect = 'none';
    const isCollapsed = box.getAttribute('data-agy-cs-collapsed') === 'true';
    btn.textContent = isCollapsed ? `Mở rộng code (${countCodeLines(box)} dòng)` : 'Thu gọn code';
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const collapsed = box.getAttribute('data-agy-cs-collapsed') === 'true';
      box.setAttribute('data-agy-cs-collapsed', collapsed ? 'false' : 'true');
      btn.textContent = collapsed ? 'Thu gọn code' : `Mở rộng code (${countCodeLines(box)} dòng)`;
    });
    box.appendChild(btn);
  }

  function scanCodeBlocks() {
    codeScanQueued = false;
    codeScanRaf = 0;
    if (disposed) return;
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (!conv) return;
    const enable = settings.enabled !== false && settings.codeBlockCollapse !== false;
    const targets = new Set();
    for (const el of conv.querySelectorAll('.md-code-surface')) {
      if (enable && codeSeen.has(el)) continue;
      targets.add(el);
    }
    for (const pre of conv.querySelectorAll('pre')) {
      if (enable && codeSeen.has(pre)) continue;
      if (pre.closest('.md-code-surface, .xterm, .monaco-editor') || pre.querySelector('.md-code-surface')) continue;
      targets.add(pre);
    }

    if (!enable) {
      codeSeen = new WeakSet();
      for (const box of targets) {
        box.removeAttribute('data-agy-cs-collapsible');
        box.removeAttribute('data-agy-cs-collapsed');
        box.querySelector(':scope > .agy-cs-code-toggle')?.remove();
      }
      return;
    }

    const comp = document.querySelector('[data-testid="agent-input-box"]');
    const isStreaming = Boolean(comp && comp.querySelector('button[aria-label*="Stop" i], [data-testid*="stop" i]'));
    const responses = conv.querySelectorAll('[data-testid="agent-response"]');
    const streamingResp = isStreaming && responses.length > 0 ? responses[responses.length - 1] : null;

    // Pass 1 (READ ONLY): measure heights & detect detached toggle buttons before mutating DOM
    const toCollapse = [];
    const toReattach = [];
    for (const box of targets) {
      if (box.hasAttribute('data-agy-cs-collapsible')) {
        if (!box.querySelector(':scope > .agy-cs-code-toggle')) {
          toReattach.push(box);
        }
        continue;
      }
      if (streamingResp && streamingResp.contains(box)) continue;
      if (box.scrollHeight >= 340) {
        toCollapse.push(box);
      } else {
        // Measured once and short: never re-measure (avoids forced layout on every scan)
        codeSeen.add(box);
      }
    }

    // Pass 2 (WRITE ONLY): apply collapsible state & toggle buttons
    for (let i = 0; i < toReattach.length; i++) {
      attachCodeToggle(toReattach[i]);
    }
    for (let i = 0; i < toCollapse.length; i++) {
      const box = toCollapse[i];
      box.setAttribute('data-agy-cs-collapsible', 'true');
      box.setAttribute('data-agy-cs-collapsed', 'true');
      attachCodeToggle(box);
    }
  }

  function queueCodeScan() {
    if (disposed || codeScanQueued) return;
    codeScanQueued = true;
    codeScanRaf = requestAnimationFrame(scanCodeBlocks);
  }

  function isPluginOwnNode(node) {
    if (!node) return false;
    const el = node.nodeType === 1 ? node : node.parentElement;
    if (!el || typeof el.closest !== 'function') return false;
    return Boolean(el.closest('#agy-cs-mascot, #agy-cs-topbar-root, #agy-cs-ripple-canvas, #agy-cs-update-toast, .agy-cs-spark, .agy-cs-code-toggle'));
  }

  let moSyncTimer = 0;
  const MO_FLUSH_MS = 300;
  const mo = new MutationObserver(records => {
    let hasExternal = false;
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (isPluginOwnNode(rec.target)) continue;
      let allOwn = true;
      for (let j = 0; j < rec.addedNodes.length; j++) {
        if (!isPluginOwnNode(rec.addedNodes[j])) { allOwn = false; break; }
      }
      if (allOwn) {
        for (let j = 0; j < rec.removedNodes.length; j++) {
          if (!isPluginOwnNode(rec.removedNodes[j])) { allOwn = false; break; }
        }
      }
      if (!allOwn) {
        hasExternal = true;
        break;
      }
    }
    if (!hasExternal) return;
    domVersion++;
    // Throttled trailing flush: streaming fires hundreds of mutations/sec; coalesce them.
    if (!moSyncTimer && !document.hidden) {
      moSyncTimer = setTimeout(() => {
        moSyncTimer = 0;
        if (disposed || document.hidden) return;
        positionMascot();
        queueCodeScan();
        syncRippleState();
      }, MO_FLUSH_MS);
    }
  });
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true });
  }

  const onWinResize = () => {
    positionMascot();
    syncRippleState();
  };

  const onVisChange = () => {
    if (document.hidden) {
      stopRippleTimers();
      if (mascotAnimRaf) { cancelAnimationFrame(mascotAnimRaf); mascotAnimRaf = 0; }
      if (mascotDecisionTimer) { clearTimeout(mascotDecisionTimer); mascotDecisionTimer = 0; }
    } else {
      positionMascot();
      syncRippleState();
      if (mascotEl) {
        stepMascotFsm(Date.now());
        renderMascotFrame();
        syncMascotAnimLoop();
      }
    }
  };

  const onReducedMotionChange = () => {
    if (disposed) return;
    if (mascotEl) {
      renderMascotFrame();
      syncMascotAnimLoop();
      scheduleMascotDecisionTimer(Date.now());
    }
    syncRippleState();
  };

  window.addEventListener('resize', onWinResize, true);
  document.addEventListener('visibilitychange', onVisChange);
  if (reducedMotionMq?.addEventListener) {
    reducedMotionMq.addEventListener('change', onReducedMotionChange);
  }

  /* ==================== 5. IN-APP UPDATE REMINDER TOAST ==================== */
  let updateToastEl = null;

  function renderUpdateToast() {
    const show = Boolean(
      settings.enabled !== false &&
      updateState &&
      updateState.shouldNotify &&
      updateState.latestVersion &&
      document.body
    );
    if (!show) {
      if (updateToastEl && updateToastEl.isConnected) updateToastEl.remove();
      updateToastEl = null;
      return;
    }
    if (!updateToastEl || !updateToastEl.isConnected) {
      updateToastEl = document.createElement('div');
      updateToastEl.id = 'agy-cs-update-toast';
      updateToastEl.setAttribute('role', 'status');
      updateToastEl.innerHTML = `
        <div class="agy-cs-upd-text">
          <div class="agy-cs-upd-title"></div>
          <div class="agy-cs-upd-sub"></div>
        </div>
        <div class="agy-cs-upd-actions">
          <button type="button" class="agy-cs-upd-btn agy-cs-upd-primary" id="agy-cs-upd-go"></button>
          <button type="button" class="agy-cs-upd-btn agy-cs-upd-ghost" id="agy-cs-upd-skip">Để sau</button>
        </div>
      `;
      updateToastEl.querySelector('#agy-cs-upd-go').addEventListener('click', ev => {
        ev.stopPropagation();
        if (!updateState || updateState.updating) return;
        if (updateState.canAutoUpdate) {
          sendBridge({ type: 'update-apply' });
        } else if (updateState.releaseUrl) {
          window.open(updateState.releaseUrl, '_blank', 'noopener,noreferrer');
        }
      });
      updateToastEl.querySelector('#agy-cs-upd-skip').addEventListener('click', ev => {
        ev.stopPropagation();
        if (updateState?.latestVersion) {
          sendBridge({ type: 'update-dismiss', version: updateState.latestVersion });
        }
      });
      document.body.appendChild(updateToastEl);
    }
    const titleEl = updateToastEl.querySelector('.agy-cs-upd-title');
    const subEl = updateToastEl.querySelector('.agy-cs-upd-sub');
    const goBtn = updateToastEl.querySelector('#agy-cs-upd-go');
    if (titleEl) titleEl.textContent = `✦ Claude Style v${updateState.latestVersion} đã có bản mới`;
    if (subEl) {
      subEl.textContent = updateState.updating
        ? 'Đang kéo bản cập nhật và khởi động lại sidecar…'
        : (updateState.lastError || `Bản đang cài: v${updateState.currentVersion}`);
    }
    if (goBtn) {
      goBtn.disabled = Boolean(updateState.updating);
      goBtn.textContent = updateState.updating
        ? 'Đang cập nhật…'
        : (updateState.canAutoUpdate ? 'Cập nhật ngay' : 'Mở GitHub');
    }
  }

  function update(payload) {
    if (disposed || !payload || typeof payload !== 'object') return;
    settings = payload.settings || {};
    effectivePreset = payload.effectivePreset || settings.themePreset || 'claude-warm-dark';
    activeScenePreset = payload.scenePreset || '';
    if ('update' in payload) updateState = payload.update || null;
    if (settings.mascotMode && settings.mascotMode !== 'off') {
      lastActiveMascotMode = settings.mascotMode;
    }
    ripplePaletteCache = null;
    codeSeen = new WeakSet();
    detectCache = null;
    renderTopbar();
    renderUpdateToast();
    syncMascotMount();
    syncRippleState();
    queueCodeScan();
  }

  const onDomReady = () => update(globalThis.__agyClaudeStyleInit);

  function dispose() {
    disposed = true;
    mo.disconnect();
    if (moSyncTimer) clearTimeout(moSyncTimer);
    if (mascotPollTimer) clearInterval(mascotPollTimer);
    if (mascotDecisionTimer) clearTimeout(mascotDecisionTimer);
    if (mascotAnimRaf) cancelAnimationFrame(mascotAnimRaf);
    if (mascotPhysRaf) cancelAnimationFrame(mascotPhysRaf);
    if (mascotBubbleTimer) clearTimeout(mascotBubbleTimer);
    if (codeScanRaf) cancelAnimationFrame(codeScanRaf);
    destroyRipple();
    clearMascotDragListeners();
    document.removeEventListener('DOMContentLoaded', onDomReady);
    document.removeEventListener('click', onDocClickClosePop, true);
    document.removeEventListener('keydown', onDocKeyDownClosePop, true);
    document.removeEventListener('pointerdown', onCanvasPointerDown, true);
    document.removeEventListener('pointerdown', onPanelResizeDown, true);
    endPanelResize();
    document.removeEventListener('input', onComposerType, true);
    document.removeEventListener('keydown', onComposerKey, true);
    document.removeEventListener('scroll', onViewportScroll, true);
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('resize', onWinResize, true);
    if (reducedMotionMq?.removeEventListener) {
      reducedMotionMq.removeEventListener('change', onReducedMotionChange);
    }
    if (topbarRoot && topbarRoot.isConnected) topbarRoot.remove();
    if (mascotEl && mascotEl.isConnected) mascotEl.remove();
    if (updateToastEl && updateToastEl.isConnected) updateToastEl.remove();
    updateToastEl = null;
    for (const el of document.querySelectorAll('[data-agy-cs-collapsible]')) {
      el.removeAttribute('data-agy-cs-collapsible');
      el.removeAttribute('data-agy-cs-collapsed');
      el.querySelector(':scope > .agy-cs-code-toggle')?.remove();
    }
    delete globalThis.__agyClaudeFx;
  }

  globalThis.__agyClaudeFx = {
    version: FX_VERSION,
    update,
    dispose,
    diag: () => {
      const host = detectRippleHost();
      return {
        hasRippleCore: Boolean(rippleCore),
        hasMascotFsm: Boolean(mascotFsm),
        hasCrabAssets: Boolean(crabAssets),
        mascotMounted: Boolean(mascotEl && mascotEl.isConnected),
        mascotSheetKey: mascotEl?.querySelector?.('.agy-cs-crab-strip')?.dataset?.sheetKey || null,
        mascotState: mascotActiveAnimKey,
        mascotMode: settings.mascotMode || 'clawd',
        mascotSize: settings.mascotSize || 'md',
        mascotTucked: mascotEl?.dataset?.tucked === 'true',
        rippleHostFound: Boolean(host),
        rippleMode: rippleField?.mode || 'inactive',
        rippleRunning: Boolean(rippleRaf || rippleHomeTimer),
        rippleError,
        isHome: Boolean(host?.isHome)
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
  } else {
    update(globalThis.__agyClaudeStyleInit);
  }
})();
