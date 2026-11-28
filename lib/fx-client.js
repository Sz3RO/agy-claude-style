(() => {
  const FX_VERSION = '2.2.0';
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

  // Pixel-art scale factors: Clawd native canvas is 52x36px -> 78/104/130px; Cat SVG widths 44/58/74px
  const CRAB_SCALES = { sm: 1.5, md: 2, lg: 2.5 };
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
  const reducedMotionMq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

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
        <button type="button" class="agy-cs-topbar-pill" id="agy-cs-tb-btn" title="Đổi nhanh Claude / Prism / Aurora Theme & Scene">
          <span class="agy-cs-topbar-dot"></span>
          <span id="agy-cs-tb-label">Theme</span>
        </button>
        <div class="agy-cs-topbar-pop" id="agy-cs-tb-pop"></div>
      `;
      document.body.appendChild(topbarRoot);
      topbarRoot.querySelector('#agy-cs-tb-btn').addEventListener('click', ev => {
        ev.stopPropagation();
        topbarOpen = !topbarOpen;
        const pop = topbarRoot?.querySelector('#agy-cs-tb-pop');
        if (pop) pop.dataset.open = topbarOpen ? 'true' : 'false';
      });
    }

    const curPreset = effectivePreset === 'claude-warm' ? 'claude-warm-dark' : (effectivePreset || 'claude-warm-dark');
    const curItem = THEME_LIST.find(t => t.id === curPreset) || THEME_LIST[0];
    const lbl = topbarRoot.querySelector('#agy-cs-tb-label');
    if (lbl) {
      const shortName = curItem.label.replace('Claude ', '').replace('Aurora ', '').replace('Prism ', '');
      lbl.textContent = settings.themeFollowOs ? `Auto · ${shortName}` : shortName;
    }

    const pop = topbarRoot.querySelector('#agy-cs-tb-pop');
    if (!pop) return;
    pop.dataset.open = topbarOpen ? 'true' : 'false';
    const itemsHtml = THEME_LIST.map(t =>
      `<button type="button" class="agy-cs-pop-item" data-preset="${t.id}" data-active="${!settings.themeFollowOs && t.id === curPreset}">
        <span>${t.label}</span>
        <span class="agy-cs-pop-sw" style="background:${t.dot}"></span>
      </button>`
    ).join('');
    const nextMascot = settings.mascotMode === 'off' ? 'clawd' : 'off';
    pop.innerHTML = `
      <div class="agy-cs-pop-sec">Theme Preset</div>
      <button type="button" class="agy-cs-pop-item" data-toggle="themeFollowOs" data-active="${Boolean(settings.themeFollowOs)}"><span>Auto Follow OS</span><span>${settings.themeFollowOs ? 'ON' : 'OFF'}</span></button>
      ${itemsHtml}
      <div class="agy-cs-pop-sep"></div>
      <div class="agy-cs-pop-sec">Scene Preset</div>
      <div class="agy-cs-pop-scene-row">
        <button type="button" class="agy-cs-pop-chip" data-scene="full">Full</button>
        <button type="button" class="agy-cs-pop-chip" data-scene="focus">Focus</button>
        <button type="button" class="agy-cs-pop-chip" data-scene="eco">Eco</button>
      </div>
      <div class="agy-cs-pop-sep"></div>
      <div class="agy-cs-pop-sec">Quick FX</div>
      <button type="button" class="agy-cs-pop-item" data-toggle="opticalGlass" data-active="${Boolean(settings.opticalGlass)}"><span>Optical Glass</span><span>${settings.opticalGlass ? 'ON' : 'OFF'}</span></button>
      <button type="button" class="agy-cs-pop-item" data-toggle="mascotMode" data-val="${nextMascot}" data-active="${settings.mascotMode !== 'off'}"><span>Pixel Mascot</span><span>${settings.mascotMode !== 'off' ? settings.mascotMode : 'OFF'}</span></button>
      <button type="button" class="agy-cs-pop-item" data-toggle="homeRipple" data-active="${Boolean(settings.homeRipple)}"><span>2D Ripple Sea</span><span>${settings.homeRipple ? 'ON' : 'OFF'}</span></button>
    `;
    pop.onclick = ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.dataset.preset) {
        sendPatch({ themeFollowOs: false, themePreset: btn.dataset.preset });
        topbarOpen = false;
        pop.dataset.open = 'false';
      } else if (btn.dataset.scene) {
        sendBridge({ type: 'scene', scene: btn.dataset.scene });
        topbarOpen = false;
        pop.dataset.open = 'false';
      } else if (btn.dataset.toggle === 'mascotMode') {
        sendPatch({ mascotMode: btn.dataset.val });
      } else if (btn.dataset.toggle) {
        const k = btn.dataset.toggle;
        sendPatch({ [k]: !settings[k] });
      }
    };
  }

  const onDocClickClosePop = ev => {
    if (!topbarOpen || !topbarRoot) return;
    if (!topbarRoot.contains(ev.target)) {
      topbarOpen = false;
      const pop = topbarRoot.querySelector('#agy-cs-tb-pop');
      if (pop) pop.dataset.open = 'false';
    }
  };
  document.addEventListener('click', onDocClickClosePop, true);

  /* ==================== 2. MULTI-STATE PIXEL MASCOT (19-SHEET CLAWD + CAT + STACK) ==================== */
  let mascotEl = null;
  let mascotStage = mascotFsm ? mascotFsm.freshStage(Date.now()) : null;
  let mascotAnimRaf = 0;
  let mascotPollTimer = 0;
  let mascotPhysRaf = 0;
  let mascotBubbleTimer = 0;
  let mascotRainbowUntil = 0;
  let mascotLastFrameAt = 0;
  let mascotFrameIdx = 0;
  let mascotActiveAnimKey = 'idle';
  let mascotActiveMode = 'loop';
  let mascotCatFrame = 0;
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

  function spawnSparks(cx, cy, symbols = ['♥', '✦', '★'], count = 6) {
    if (!document.body) return;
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

  function stepMascotPhysics() {
    mascotPhysRaf = 0;
    if (disposed || !mascotEl || dragging) return;
    const k = 0.16;
    const damp = 0.74;
    velX = (velX - dynX * k) * damp;
    velY = (velY - dynY * k) * damp;
    dynX += velX;
    dynY += velY;
    if (Math.abs(dynX) < 0.2 && Math.abs(dynY) < 0.2 && Math.abs(velX) < 0.2 && Math.abs(velY) < 0.2) {
      dynX = 0; dynY = 0; velX = 0; velY = 0;
      positionMascot();
      return;
    }
    positionMascot();
    mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
  }

  function kickMascot(vy = -7, vx = 0) {
    velY += vy;
    velX += vx;
    if (!mascotPhysRaf && !dragging) mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
  }

  function detectAgentState() {
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    const isRunning = Boolean(comp && comp.querySelector('button[aria-label*="Stop" i], [data-testid*="stop" i]'));
    const takeoverVisible = Boolean(document.querySelector('[data-testid="interaction-takeover-card"]'));
    let isThinking = false;
    let hasError = false;
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (conv) {
      if (isRunning) {
        const thinkingEl = conv.querySelector('[data-testid*="thinking" i], [aria-label*="Thinking" i], [data-state="thinking"]');
        if (thinkingEl) {
          isThinking = true;
        } else {
          const responses = conv.querySelectorAll('[data-testid="agent-response"]');
          const lastResp = responses[responses.length - 1];
          if (lastResp && lastResp.querySelector('.animate-pulse, .animate-spin, [role="progressbar"]')) {
            isThinking = true;
          }
        }
      }
      const alerts = conv.querySelectorAll('[role="alert"], [data-testid*="error" i]');
      if (alerts.length > 0) {
        const lastAlert = alerts[alerts.length - 1];
        const ar = lastAlert.getBoundingClientRect?.();
        if (ar && ar.height > 8 && ar.bottom > 0 && ar.top < window.innerHeight) {
          hasError = true;
        }
      }
    }
    return { isRunning, isThinking, hasError, needsAttention: takeoverVisible };
  }

  function shouldTuckMascot() {
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    if (!comp) return true;
    if (comp.querySelector('[data-testid="slash-command-menu"], [role="listbox"], [role="option"]')) return true;
    const takeover = document.querySelector('[data-testid="interaction-takeover-card"]');
    if (takeover) {
      const tr = takeover.getBoundingClientRect();
      const cr = comp.getBoundingClientRect();
      if (tr.height > 12 && Math.abs(tr.bottom - cr.top) < 80) return true;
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

    stageEl.style.width = `${Math.round(52 * scale)}px`;
    stageEl.style.height = `${Math.round(36 * scale)}px`;

    sprite.style.left = `${Math.round(sheet.box[0] * scale)}px`;
    sprite.style.top = `${Math.round(sheet.box[1] * scale)}px`;
    sprite.style.width = `${Math.round(sheet.box[2] * scale)}px`;
    sprite.style.height = `${Math.round(sheet.box[3] * scale)}px`;

    strip.style.width = `${Math.round(cw * cols * scale)}px`;
    strip.style.height = `${Math.round(ch * rows * scale)}px`;
    strip.style.backgroundSize = `${Math.round(cw * cols * scale)}px auto`;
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

  function renderMascotFrame() {
    if (!mascotEl) return;
    ensureMascotDomStructure();
    const mode = settings.mascotMode || 'clawd';
    const sizeKey = settings.mascotSize || 'md';
    const scale = CRAB_SCALES[sizeKey] || CRAB_SCALES.md;
    const catW = CAT_WIDTHS[sizeKey] || CAT_WIDTHS.md;

    if (mode === 'clawd' || mode === 'stack') {
      const stageEl = mascotEl.querySelector('.agy-cs-crab-stage');
      applyCrabSheetVars(stageEl, mascotActiveAnimKey, mascotFrameIdx, scale);
    }
    if (mode === 'cat' || mode === 'stack') {
      const catSlot = mascotEl.querySelector('.agy-cs-cat-slot');
      if (catSlot) {
        const w = mode === 'stack' ? Math.round(catW * 0.76) : catW;
        const blink = mascotActiveAnimKey !== 'sleeping' && (mascotCatFrame % 9 === 0);
        catSlot.innerHTML = svgPrismCat({
          width: w,
          state: mascotActiveAnimKey,
          blink,
          frame: mascotCatFrame
        });
      }
    }
  }

  function stepMascotFsm(now) {
    if (!mascotFsm || !mascotStage) return;
    const info = detectAgentState();
    if (wasRunning && !info.isRunning) {
      mascotFsm.takeMoment(mascotStage, info.hasError ? 'error' : 'happy', now);
      if (!info.hasError) {
        showMascotBubble('✓ xong rồi!', 1500);
        kickMascot(-6, 0);
      } else {
        showMascotBubble('! có lỗi', 1800);
      }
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
      }
    }
  }

  function positionMascot() {
    if (!mascotEl) return;
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    if (!comp || document.hidden) {
      mascotEl.style.display = 'none';
      return;
    }
    const r = comp.getBoundingClientRect();
    if (r.width < 120 || r.height < 20 || r.top < 40) {
      mascotEl.style.display = 'none';
      return;
    }
    mascotEl.style.display = 'block';
    mascotEl.dataset.tucked = shouldTuckMascot() ? 'true' : 'false';

    const mode = settings.mascotMode || 'clawd';
    const sizeKey = settings.mascotSize || 'md';
    const scale = CRAB_SCALES[sizeKey] || CRAB_SCALES.md;
    const catW = CAT_WIDTHS[sizeKey] || CAT_WIDTHS.md;
    const boxW = mode === 'cat' ? catW : Math.round(52 * scale);
    const boxH = mode === 'cat'
      ? Math.round(catW * 0.75)
      : (mode === 'stack' ? Math.round(36 * scale + catW * 0.56) : Math.round(36 * scale));

    const baseX = r.right - boxW - 10;
    const baseY = r.top - boxH + 4;
    const x = Math.round(baseX + dynX);
    const y = Math.round(baseY + dynY);
    mascotEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    mascotEl.dataset.rainbow = Date.now() < mascotRainbowUntil ? 'true' : 'false';
  }

  function mascotLoop(now) {
    mascotAnimRaf = 0;
    if (disposed || !mascotEl || document.hidden) return;
    const frameMs = crabAssets?.CRAB_FRAME_MS || 80;
    const still = Boolean(reducedMotionMq?.matches);

    if (!still && now - mascotLastFrameAt >= frameMs) {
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
    } else if (still) {
      const sheet = crabAssets?.CRAB_SHEETS?.[mascotActiveAnimKey];
      mascotFrameIdx = sheet?.still || 0;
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
    window.removeEventListener('pointermove', onMascotPointerMove, true);
    window.removeEventListener('pointerup', onMascotPointerUp, true);
    if (mascotFsm && mascotStage) mascotFsm.clearReaction(mascotStage, 'drag');
    if (dragMoved) {
      if (mascotFsm && mascotStage) {
        mascotFsm.takeMoment(mascotStage, 'happy', Date.now());
        stepMascotFsm(Date.now());
      }
      showMascotBubble('wheee!', 900);
      if (!mascotPhysRaf) mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
    }
  };

  function syncMascotMount() {
    const want = settings.enabled !== false && settings.mascotMode && settings.mascotMode !== 'off';
    if (!want || !document.body) {
      if (mascotPollTimer) { clearInterval(mascotPollTimer); mascotPollTimer = 0; }
      if (mascotAnimRaf) { cancelAnimationFrame(mascotAnimRaf); mascotAnimRaf = 0; }
      if (mascotPhysRaf) { cancelAnimationFrame(mascotPhysRaf); mascotPhysRaf = 0; }
      if (mascotEl && mascotEl.isConnected) mascotEl.remove();
      mascotEl = null;
      return;
    }
    if (!mascotEl || !mascotEl.isConnected) {
      mascotStage = mascotFsm ? mascotFsm.freshStage(Date.now()) : null;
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
      });

      mascotEl.addEventListener('click', ev => {
        ev.stopPropagation();
        if (dragMoved) { dragMoved = false; return; }
        const now = Date.now();
        const mr = mascotEl.getBoundingClientRect();
        const clickedLeft = ev.clientX < (mr.left + mr.width / 2);
        kickMascot(-8.5, clickedLeft ? 2.2 : -2.2);
        spawnSparks(mr.left + mr.width / 2, mr.top + 8, ['♥', '✦', '★'], 6);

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
          spawnSparks(mr.left + mr.width / 2, mr.top + 6, ['✦', '★', '◆', '♥'], 12);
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
        const mr = mascotEl.getBoundingClientRect();
        kickMascot(-10, 0);
        spawnSparks(mr.left + mr.width / 2, mr.top + 6, ['♥', '♥', '✦', '♪'], 9);
        if (mascotFsm && mascotStage) {
          mascotFsm.triggerReaction(mascotStage, 'tickle', 'once', now);
          stepMascotFsm(now);
        }
        showMascotBubble('hehe~ ♥', 1100);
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
    if (!mascotAnimRaf && !document.hidden) {
      mascotAnimRaf = requestAnimationFrame(mascotLoop);
    }
  }

  /* ==================== 3. 2D WAVE PDE + FRACTAL CLOUD RIPPLE SEA (HOME AMBIENT + CHAT 0% IDLE CPU) ==================== */
  let rippleCanvas = null;
  let rippleWaves = null;
  let rippleField = null;
  let rippleCols = 0;
  let rippleRows = 0;
  let rippleRaf = 0;
  let rippleLastNow = 0;
  let rippleScrollFrozenUntil = 0;
  let rippleRect = null;

  function detectRippleHost() {
    const home = document.querySelector('.agy-home');
    if (home) {
      const r = home.getBoundingClientRect();
      if (r.width >= 160 && r.height >= 160) return { el: home, rect: r, isHome: true };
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
    const isLight = document.body?.classList.contains('light') && !document.body?.classList.contains('dark');
    const inkRgb = rippleCore?.parseCssColorToRgb(cs.getPropertyValue('--muted-foreground')) || (isLight ? [110, 106, 97] : [163, 160, 150]);
    const waveRgb = rippleCore?.parseCssColorToRgb(cs.getPropertyValue('--primary')) || [217, 119, 87];
    const fontFamily = cs.getPropertyValue('--font-mono').trim() || 'ui-monospace, Consolas, monospace';
    return { dark: !isLight, ink: inkRgb, wave: waveRgb, fontFamily };
  }

  function destroyRipple() {
    if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
    if (rippleField) { try { rippleField.dispose(); } catch {} rippleField = null; }
    rippleWaves = null;
    rippleCols = 0;
    rippleRows = 0;
    rippleRect = null;
    if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
    rippleCanvas = null;
  }

  function ensureRippleSurface() {
    const want = rippleCore && settings.enabled !== false && settings.homeRipple !== false;
    if (!want || !document.body) {
      destroyRipple();
      return null;
    }
    const host = detectRippleHost();
    if (!host) {
      if (rippleCanvas) rippleCanvas.style.display = 'none';
      return null;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(host.rect.width);
    const h = Math.round(host.rect.height);
    const cols = Math.max(8, Math.min(260, Math.floor(w / rippleCore.RIPPLE.cellWidth)));
    const rows = Math.max(8, Math.min(140, Math.floor(h / rippleCore.RIPPLE.cellHeight)));

    if (!rippleCanvas || !rippleCanvas.isConnected) {
      rippleCanvas = document.createElement('canvas');
      rippleCanvas.id = 'agy-cs-ripple-canvas';
      document.body.appendChild(rippleCanvas);
    }
    rippleCanvas.style.display = 'block';
    rippleCanvas.style.left = `${Math.round(host.rect.left)}px`;
    rippleCanvas.style.top = `${Math.round(host.rect.top)}px`;
    rippleCanvas.style.width = `${w}px`;
    rippleCanvas.style.height = `${h}px`;

    const pxW = Math.round(cols * rippleCore.RIPPLE.cellWidth * dpr);
    const pxH = Math.round(rows * rippleCore.RIPPLE.cellHeight * dpr);
    if (!rippleField || !rippleWaves || cols !== rippleCols || rows !== rippleRows || rippleCanvas.width !== pxW || rippleCanvas.height !== pxH) {
      if (rippleField) { try { rippleField.dispose(); } catch {} }
      rippleCanvas.width = pxW;
      rippleCanvas.height = pxH;
      rippleCols = cols;
      rippleRows = rows;
      rippleWaves = rippleCore.createWaveField(cols, rows);
      rippleField = rippleCore.createGlyphField(rippleCanvas, cols, rows, rippleWaves);
    }
    rippleRect = host.rect;
    return host;
  }

  function scheduleRippleLoop() {
    if (disposed || document.hidden || rippleRaf) return;
    rippleLastNow = performance.now();
    rippleRaf = requestAnimationFrame(stepRippleLoop);
  }

  function stepRippleLoop(now) {
    rippleRaf = 0;
    if (disposed || document.hidden || settings.enabled === false || settings.homeRipple === false) return;

    const host = ensureRippleSurface();
    if (!host || !rippleWaves || !rippleField) return;

    const scrolling = !host.isHome && now < rippleScrollFrozenUntil;
    if (scrolling) {
      rippleWaves.reset();
      rippleField.clear();
      return;
    }

    const dt = rippleLastNow > 0 ? Math.min(0.05, Math.max(0, (now - rippleLastNow) / 1000)) : 0.016;
    rippleLastNow = now;
    const still = Boolean(reducedMotionMq?.matches) || !host.isHome;
    const showCloud = host.isHome;

    if (rippleWaves.active()) {
      rippleWaves.advance(dt);
    }

    if (rippleField.needsDraw(now, still, showCloud)) {
      rippleField.draw(now, readRipplePalette(), still, showCloud);
    }

    // Zero idle CPU in active conversations: stop RAF completely as soon as waves & glow finish!
    if (host.isHome && !reducedMotionMq?.matches) {
      rippleRaf = requestAnimationFrame(stepRippleLoop);
    } else if (rippleField.busy()) {
      rippleRaf = requestAnimationFrame(stepRippleLoop);
    } else if (!host.isHome) {
      rippleField.clear();
    }
  }

  function spawnRipple(clientX, clientY, scale = 1) {
    if (disposed || document.hidden || !rippleCore || settings.enabled === false || settings.homeRipple === false) return;
    if (performance.now() < rippleScrollFrozenUntil) return;
    const host = ensureRippleSurface();
    if (!host || !rippleWaves || !rippleField || !rippleRect) return;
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
      if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
      rippleField?.clear();
    }
  }

  const onCanvasPointerDown = ev => {
    if (ev.target?.closest?.('button, a, input, textarea, [contenteditable="true"], #agy-cs-topbar-root, #agy-cs-mascot, .xterm, .monaco-editor')) return;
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
    positionMascot();
    const t = ev.target;
    if (t instanceof Element && (t.matches?.('[data-testid="autoscroll-viewport"]') || t.closest?.('[data-testid="conversation-view"]'))) {
      rippleScrollFrozenUntil = performance.now() + 320;
      if (rippleRaf && rippleField && !detectRippleHost()?.isHome) {
        cancelAnimationFrame(rippleRaf);
        rippleRaf = 0;
        rippleWaves?.reset();
        rippleField.clear();
      }
    }
  };

  document.addEventListener('pointerdown', onCanvasPointerDown, true);
  document.addEventListener('input', onComposerType, true);
  document.addEventListener('keydown', onComposerKey, true);
  document.addEventListener('scroll', onViewportScroll, { capture: true, passive: true });

  /* ==================== 4. LONG CODE BLOCK AUTO-COLLAPSE ==================== */
  let codeScanQueued = false;

  function scanCodeBlocks() {
    codeScanQueued = false;
    if (disposed) return;
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (!conv) return;
    const enable = settings.enabled !== false && settings.codeBlockCollapse !== false;
    const targets = new Set();
    for (const el of conv.querySelectorAll('.md-code-surface')) targets.add(el);
    for (const pre of conv.querySelectorAll('pre')) {
      if (pre.closest('.md-code-surface, .xterm, .monaco-editor') || pre.querySelector('.md-code-surface')) continue;
      targets.add(pre);
    }
    for (const box of targets) {
      if (!enable) {
        box.removeAttribute('data-agy-cs-collapsible');
        box.removeAttribute('data-agy-cs-collapsed');
        box.querySelector(':scope > .agy-cs-code-toggle')?.remove();
        continue;
      }
      if (box.hasAttribute('data-agy-cs-collapsible')) continue;
      if (box.scrollHeight < 340) continue;
      const codeNode = box.querySelector('code') || box;
      const lines = (codeNode.textContent || '').split('\n').length;
      box.setAttribute('data-agy-cs-collapsible', 'true');
      box.setAttribute('data-agy-cs-collapsed', 'true');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-cs-code-toggle';
      btn.textContent = `Mở rộng code (${lines} dòng)`;
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        const collapsed = box.getAttribute('data-agy-cs-collapsed') === 'true';
        box.setAttribute('data-agy-cs-collapsed', collapsed ? 'false' : 'true');
        btn.textContent = collapsed ? 'Thu gọn code' : `Mở rộng code (${lines} dòng)`;
      });
      box.appendChild(btn);
    }
  }

  function queueCodeScan() {
    if (disposed || codeScanQueued) return;
    codeScanQueued = true;
    requestAnimationFrame(scanCodeBlocks);
  }

  let moSyncTimer = 0;
  const mo = new MutationObserver(() => {
    positionMascot();
    queueCodeScan();
    if (!moSyncTimer) {
      moSyncTimer = setTimeout(() => {
        moSyncTimer = 0;
        if (!disposed) syncRippleState();
      }, 180);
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
      if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
      if (mascotAnimRaf) { cancelAnimationFrame(mascotAnimRaf); mascotAnimRaf = 0; }
    } else {
      positionMascot();
      syncRippleState();
      if (mascotEl && !mascotAnimRaf) mascotAnimRaf = requestAnimationFrame(mascotLoop);
    }
  };
  window.addEventListener('resize', onWinResize, true);
  document.addEventListener('visibilitychange', onVisChange);

  function update(payload) {
    if (!payload || typeof payload !== 'object') return;
    settings = payload.settings || {};
    effectivePreset = payload.effectivePreset || settings.themePreset || 'claude-warm-dark';
    renderTopbar();
    syncMascotMount();
    syncRippleState();
    queueCodeScan();
  }

  function dispose() {
    disposed = true;
    mo.disconnect();
    if (moSyncTimer) clearTimeout(moSyncTimer);
    if (mascotPollTimer) clearInterval(mascotPollTimer);
    if (mascotAnimRaf) cancelAnimationFrame(mascotAnimRaf);
    if (mascotPhysRaf) cancelAnimationFrame(mascotPhysRaf);
    if (mascotBubbleTimer) clearTimeout(mascotBubbleTimer);
    destroyRipple();
    window.removeEventListener('pointermove', onMascotPointerMove, true);
    window.removeEventListener('pointerup', onMascotPointerUp, true);
    document.removeEventListener('click', onDocClickClosePop, true);
    document.removeEventListener('pointerdown', onCanvasPointerDown, true);
    document.removeEventListener('input', onComposerType, true);
    document.removeEventListener('keydown', onComposerKey, true);
    document.removeEventListener('scroll', onViewportScroll, true);
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('resize', onWinResize, true);
    if (topbarRoot && topbarRoot.isConnected) topbarRoot.remove();
    if (mascotEl && mascotEl.isConnected) mascotEl.remove();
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
        rippleHostFound: Boolean(host),
        rippleMode: rippleField?.mode || 'inactive',
        rippleRunning: Boolean(rippleRaf),
        isHome: Boolean(host?.isHome)
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => update(globalThis.__agyClaudeStyleInit), { once: true });
  } else {
    update(globalThis.__agyClaudeStyleInit);
  }
})();
