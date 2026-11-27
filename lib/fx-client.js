(() => {
  const FX_VERSION = '2.1.1';
  if (globalThis.__agyClaudeFx?.version === FX_VERSION) {
    if (globalThis.__agyClaudeStyleInit) globalThis.__agyClaudeFx.update(globalThis.__agyClaudeStyleInit);
    return;
  }
  try { globalThis.__agyClaudeFx?.dispose?.(); } catch {}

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

  const SIZE_WIDTHS = { sm: 40, md: 56, lg: 72 };

  // Crisp pixel-art SVGs (16x12 grid, scaled cleanly to 40/56/72px)
  function svgClawd({ width = 56, blink = false, happy = false, sleep = false, frame = 0, tint = '#D97757' } = {}) {
    const height = Math.round(width * 0.75);
    const step = frame % 2;
    const clawY = happy ? 1 : (2 - step);
    const eyes = sleep
      ? '<rect x="4" y="5" width="3" height="1" fill="#1A1917"/><rect x="9" y="5" width="3" height="1" fill="#1A1917"/>'
      : happy
        ? '<rect x="4" y="4" width="1" height="1" fill="#1A1917"/><rect x="5" y="3" width="1" height="1" fill="#1A1917"/><rect x="6" y="4" width="1" height="1" fill="#1A1917"/><rect x="9" y="4" width="1" height="1" fill="#1A1917"/><rect x="10" y="3" width="1" height="1" fill="#1A1917"/><rect x="11" y="4" width="1" height="1" fill="#1A1917"/>'
        : blink
          ? '<rect x="5" y="5" width="2" height="1" fill="#1A1917"/><rect x="9" y="5" width="2" height="1" fill="#1A1917"/>'
          : '<rect x="5" y="4" width="2" height="2" fill="#1A1917"/><rect x="9" y="4" width="2" height="2" fill="#1A1917"/><rect x="5" y="4" width="1" height="1" fill="#FAF9F5"/><rect x="9" y="4" width="1" height="1" fill="#FAF9F5"/>';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 16 12" shape-rendering="crispEdges" style="display:block;image-rendering:pixelated;">
      <rect x="4" y="1" width="8" height="1" fill="#EE9A7E"/>
      <rect x="3" y="2" width="10" height="6" fill="${tint}"/>
      <rect x="2" y="3" width="12" height="4" fill="${tint}"/>
      <rect x="0" y="${clawY}" width="2" height="2" fill="#C15F3C"/>
      <rect x="1" y="${clawY + 2}" width="1" height="2" fill="#C15F3C"/>
      <rect x="14" y="${clawY}" width="2" height="2" fill="#C15F3C"/>
      <rect x="14" y="${clawY + 2}" width="1" height="2" fill="#C15F3C"/>
      ${eyes}
      <rect x="4" y="6" width="1" height="1" fill="#F4A58A"/>
      <rect x="11" y="6" width="1" height="1" fill="#F4A58A"/>
      <rect x="${3 + step}" y="8" width="2" height="2" fill="#B24E2D"/>
      <rect x="${6 - step}" y="8" width="1" height="3" fill="#B24E2D"/>
      <rect x="${9 + step}" y="8" width="1" height="3" fill="#B24E2D"/>
      <rect x="${11 - step}" y="8" width="2" height="2" fill="#B24E2D"/>
    </svg>`;
  }

  function svgPrismCat({ width = 56, blink = false, happy = false, sleep = false, frame = 0 } = {}) {
    const height = Math.round(width * 0.75);
    const step = frame % 2;
    const tailY = step === 1 ? 4 : 5;
    const eyes = sleep || blink
      ? '<rect x="5" y="6" width="2" height="1" fill="#14111B"/><rect x="9" y="6" width="2" height="1" fill="#14111B"/>'
      : happy
        ? '<rect x="5" y="5" width="2" height="1" fill="#14111B"/><rect x="9" y="5" width="2" height="1" fill="#14111B"/>'
        : '<rect x="5" y="5" width="2" height="2" fill="#14111B"/><rect x="9" y="5" width="2" height="2" fill="#14111B"/><rect x="5" y="5" width="1" height="1" fill="#FFFFFF"/><rect x="9" y="5" width="1" height="1" fill="#FFFFFF"/>';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 16 12" shape-rendering="crispEdges" style="display:block;image-rendering:pixelated;">
      <rect x="3" y="1" width="2" height="2" fill="#A78BFA"/>
      <rect x="10" y="1" width="2" height="2" fill="#A78BFA"/>
      <rect x="4" y="2" width="1" height="1" fill="#F472B6"/>
      <rect x="10" y="2" width="1" height="1" fill="#F472B6"/>
      <rect x="3" y="3" width="9" height="6" fill="#A78BFA"/>
      <rect x="2" y="4" width="11" height="4" fill="#9B7DF2"/>
      ${eyes}
      <rect x="7" y="7" width="1" height="1" fill="#F9A8D4"/>
      <rect x="13" y="${tailY}" width="2" height="1" fill="#C4B5FD"/>
      <rect x="14" y="${tailY - 1}" width="1" height="2" fill="#C4B5FD"/>
      <rect x="${4 + step}" y="9" width="2" height="2" fill="#7C5CD6"/>
      <rect x="${9 - step}" y="9" width="2" height="2" fill="#7C5CD6"/>
    </svg>`;
  }

  let disposed = false;
  let settings = (globalThis.__agyClaudeStyleInit && globalThis.__agyClaudeStyleInit.settings) || {};

  function sendPatch(patch) {
    try {
      if (typeof globalThis.__agyClaudeBridge === 'function') {
        globalThis.__agyClaudeBridge(JSON.stringify({ type: 'patch', patch }));
      }
    } catch {}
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
        <button type="button" class="agy-cs-topbar-pill" id="agy-cs-tb-btn" title="Đổi nhanh Claude / Prism / Aurora Theme">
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

    const curPreset = settings.themePreset === 'claude-warm' ? 'claude-warm-dark' : (settings.themePreset || 'claude-warm-dark');
    const curItem = THEME_LIST.find(t => t.id === curPreset) || THEME_LIST[0];
    const lbl = topbarRoot.querySelector('#agy-cs-tb-label');
    if (lbl) lbl.textContent = curItem.label.replace('Claude ', '').replace('Aurora ', '').replace('Prism ', '');

    const pop = topbarRoot.querySelector('#agy-cs-tb-pop');
    if (!pop) return;
    pop.dataset.open = topbarOpen ? 'true' : 'false';
    const itemsHtml = THEME_LIST.map(t =>
      `<button type="button" class="agy-cs-pop-item" data-preset="${t.id}" data-active="${t.id === curPreset}">
        <span>${t.label}</span>
        <span class="agy-cs-pop-sw" style="background:${t.dot}"></span>
      </button>`
    ).join('');
    const nextMascot = settings.mascotMode === 'off' ? 'clawd' : 'off';
    pop.innerHTML = `
      <div class="agy-cs-pop-sec">Theme Preset</div>
      ${itemsHtml}
      <div class="agy-cs-pop-sep"></div>
      <div class="agy-cs-pop-sec">Quick FX</div>
      <button type="button" class="agy-cs-pop-item" data-toggle="opticalGlass" data-active="${Boolean(settings.opticalGlass)}"><span>Optical Glass</span><span>${settings.opticalGlass ? 'ON' : 'OFF'}</span></button>
      <button type="button" class="agy-cs-pop-item" data-toggle="mascotMode" data-val="${nextMascot}" data-active="${settings.mascotMode !== 'off'}"><span>Pixel Mascot</span><span>${settings.mascotMode !== 'off' ? settings.mascotMode : 'OFF'}</span></button>
      <button type="button" class="agy-cs-pop-item" data-toggle="homeRipple" data-active="${Boolean(settings.homeRipple)}"><span>Character Ripple</span><span>${settings.homeRipple ? 'ON' : 'OFF'}</span></button>
    `;
    pop.onclick = ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.dataset.preset) {
        sendPatch({ themePreset: btn.dataset.preset });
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

  /* ==================== 2. PIXEL MASCOT COMPANION (WITH DRAG + SPRING BOUNCE) ==================== */
  let mascotEl = null;
  let mascotTimer = 0;
  let mascotPhysRaf = 0;
  let mascotFrame = 0;
  let mascotPatrolX = 18;
  let mascotDir = 1;
  let mascotBlink = false;
  let mascotHappyUntil = 0;
  let mascotLastActive = Date.now();
  let mascotClicks = [];
  let mascotRainbowUntil = 0;
  let mascotBubbleTimer = 0;

  // Damped spring state for hop & drag-release bounce
  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0, dragStartY = 0;
  let dynX = 0, dynY = 0, velX = 0, velY = 0;

  function spawnSparks(cx, cy, symbols = ['♥', '✦', '★'], count = 5) {
    if (!document.body) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#D97757';
    for (let i = 0; i < count; i++) {
      const sp = document.createElement('div');
      sp.className = 'agy-cs-spark';
      sp.textContent = symbols[i % symbols.length];
      sp.style.left = `${Math.round(cx + (Math.random() - 0.5) * 18)}px`;
      sp.style.top = `${Math.round(cy - 4)}px`;
      sp.style.color = i % 2 === 0 ? accent : '#F472B6';
      sp.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 48)}px`);
      sp.style.setProperty('--dy', `${Math.round(-22 - Math.random() * 28)}px`);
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

  function renderMascotSprite() {
    if (!mascotEl) return;
    const mode = settings.mascotMode || 'clawd';
    const w = SIZE_WIDTHS[settings.mascotSize] || SIZE_WIDTHS.md;
    const body = mascotEl.querySelector('.agy-cs-mascot-svg');
    if (!body) return;
    const sleep = (Date.now() - mascotLastActive) > 120000;
    const happy = Date.now() < mascotHappyUntil;
    const opts = { width: w, blink: mascotBlink, happy, sleep, frame: mascotFrame };

    if (mode === 'cat') {
      body.innerHTML = svgPrismCat(opts);
    } else if (mode === 'stack') {
      const midW = Math.round(w * 0.78);
      const topW = Math.round(w * 0.56);
      body.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;line-height:0;">
        <div style="margin-bottom:-${Math.round(topW * 0.14)}px;">${svgClawd({ ...opts, width: topW, frame: mascotFrame + 1, tint: '#E88B6C' })}</div>
        <div style="margin-bottom:-${Math.round(midW * 0.15)}px;">${svgPrismCat({ ...opts, width: midW, frame: mascotFrame + 1 })}</div>
        <div>${svgClawd(opts)}</div>
      </div>`;
    } else {
      body.innerHTML = svgClawd(opts);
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
    const w = SIZE_WIDTHS[settings.mascotSize] || SIZE_WIDTHS.md;
    const mode = settings.mascotMode || 'clawd';
    const spriteH = mode === 'stack' ? Math.round(w * 1.52) : Math.round(w * 0.75);
    const maxPatrol = Math.max(12, Math.min(90, Math.round(r.width * 0.18)));
    const clampedPatrol = Math.min(mascotPatrolX, maxPatrol);
    const baseX = r.right - w - 18 - clampedPatrol;
    const baseY = r.top - spriteH + 5;
    const bob = (dragging || Math.abs(dynY) > 1) ? 0 : (mascotFrame % 2 === 0 ? 0 : -1.5);
    const x = Math.round(baseX + dynX);
    const y = Math.round(baseY + dynY + bob);
    mascotEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    mascotEl.dataset.rainbow = Date.now() < mascotRainbowUntil ? 'true' : 'false';
  }

  function tickMascot() {
    if (disposed || !mascotEl || document.hidden || dragging) return;
    const idleMs = Date.now() - mascotLastActive;
    const sleeping = idleMs > 120000;
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    const working = Boolean(comp && comp.querySelector('button[aria-label*="Stop" i], [data-testid*="stop" i]'));

    mascotFrame += 1;
    mascotBlink = sleeping ? true : (mascotFrame % 8 === 0);

    if (working) {
      mascotPatrolX = Math.max(0, Math.min(72, mascotPatrolX + mascotDir * 6));
      if (mascotPatrolX >= 72 || mascotPatrolX <= 0) mascotDir *= -1;
      if (mascotFrame % 6 === 0) showMascotBubble('⚡ coding', 900);
    } else if (sleeping) {
      if (mascotFrame % 7 === 0) showMascotBubble('zzZ', 1600);
    } else if (mascotFrame % 4 === 0) {
      mascotPatrolX = Math.max(0, Math.min(56, mascotPatrolX + mascotDir * 3));
      if (mascotPatrolX >= 56 || mascotPatrolX <= 0) mascotDir *= -1;
    }

    renderMascotSprite();
    positionMascot();
  }

  const onMascotPointerMove = ev => {
    if (!dragging) return;
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    dynX = dx;
    dynY = dy;
    positionMascot();
  };

  const onMascotPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener('pointermove', onMascotPointerMove, true);
    window.removeEventListener('pointerup', onMascotPointerUp, true);
    if (dragMoved) {
      mascotHappyUntil = Date.now() + 900;
      showMascotBubble('wheee!', 850);
      if (!mascotPhysRaf) mascotPhysRaf = requestAnimationFrame(stepMascotPhysics);
    }
  };

  function syncMascotMount() {
    const want = settings.enabled !== false && settings.mascotMode && settings.mascotMode !== 'off';
    if (!want || !document.body) {
      if (mascotTimer) { clearInterval(mascotTimer); mascotTimer = 0; }
      if (mascotPhysRaf) { cancelAnimationFrame(mascotPhysRaf); mascotPhysRaf = 0; }
      if (mascotEl && mascotEl.isConnected) mascotEl.remove();
      mascotEl = null;
      return;
    }
    if (!mascotEl || !mascotEl.isConnected) {
      mascotEl = document.createElement('div');
      mascotEl.id = 'agy-cs-mascot';
      mascotEl.title = 'Click để tương tác · Kéo thả để ném lò xo · Click 5× bật Rainbow Prism!';
      mascotEl.innerHTML = '<div class="agy-cs-mascot-bubble"></div><div class="agy-cs-mascot-svg"></div>';
      mascotEl.addEventListener('pointerdown', ev => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        dragging = true;
        dragMoved = false;
        dragStartX = ev.clientX - dynX;
        dragStartY = ev.clientY - dynY;
        mascotLastActive = Date.now();
        window.addEventListener('pointermove', onMascotPointerMove, true);
        window.addEventListener('pointerup', onMascotPointerUp, true);
      });
      mascotEl.addEventListener('click', ev => {
        ev.stopPropagation();
        if (dragMoved) { dragMoved = false; return; }
        const now = Date.now();
        mascotLastActive = now;
        mascotHappyUntil = now + 1100;
        kickMascot(-9.5, (Math.random() - 0.5) * 3);
        const mr = mascotEl.getBoundingClientRect();
        spawnSparks(mr.left + mr.width / 2, mr.top, ['♥', '✦', '★'], 6);
        mascotClicks = mascotClicks.filter(t => now - t < 1800);
        mascotClicks.push(now);
        if (mascotClicks.length >= 5) {
          mascotClicks = [];
          mascotRainbowUntil = now + 5000;
          showMascotBubble('✦ RAINBOW PRISM!', 2200);
          spawnSparks(mr.left + mr.width / 2, mr.top, ['✦', '★', '◆', '♥'], 12);
        } else {
          const replies = ['♥', '✦', '(^‿^)', 'hi бро!'];
          showMascotBubble(replies[mascotClicks.length % replies.length], 950);
        }
        renderMascotSprite();
      });
      document.body.appendChild(mascotEl);
    }
    renderMascotSprite();
    positionMascot();
    if (!mascotTimer) {
      mascotTimer = setInterval(tickMascot, 420);
    }
  }

  /* ==================== 3. CHARACTER-MATRIX RIPPLE SEA (0% IDLE CPU) ==================== */
  let rippleCanvas = null;
  let rippleCtx = null;
  let ripples = [];
  let rippleRaf = 0;
  const GLYPHS = ['·', ':', '∘', '+', '*', '✦', '◈'];

  function ensureRippleCanvas() {
    const want = settings.enabled !== false && settings.homeRipple !== false;
    if (!want || !document.body) {
      if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
      if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
      rippleCanvas = null;
      rippleCtx = null;
      return null;
    }
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (!conv) return null;
    const rect = conv.getBoundingClientRect();
    if (rect.width < 120 || rect.height < 120) return null;

    if (!rippleCanvas || !rippleCanvas.isConnected) {
      rippleCanvas = document.createElement('canvas');
      rippleCanvas.id = 'agy-cs-ripple-canvas';
      document.body.appendChild(rippleCanvas);
      rippleCtx = rippleCanvas.getContext('2d');
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    rippleCanvas.style.left = `${Math.round(rect.left)}px`;
    rippleCanvas.style.top = `${Math.round(rect.top)}px`;
    rippleCanvas.style.width = `${w}px`;
    rippleCanvas.style.height = `${h}px`;
    if (rippleCanvas.width !== Math.round(w * dpr) || rippleCanvas.height !== Math.round(h * dpr)) {
      rippleCanvas.width = Math.round(w * dpr);
      rippleCanvas.height = Math.round(h * dpr);
    }
    return { rect, dpr, w, h };
  }

  function spawnRipple(clientX, clientY, strength = 1) {
    if (disposed || document.hidden || settings.enabled === false || settings.homeRipple === false) return;
    const info = ensureRippleCanvas();
    if (!info) return;
    const x = clientX - info.rect.left;
    const y = clientY - info.rect.top;
    if (x < 0 || y < 0 || x > info.w || y > info.h) return;
    ripples.push({ x, y, born: performance.now(), strength });
    if (ripples.length > 6) ripples.shift();
    if (!rippleRaf) rippleRaf = requestAnimationFrame(drawRipples);
  }

  function drawRipples(now) {
    rippleRaf = 0;
    if (disposed || document.hidden || !ripples.length) {
      if (rippleCtx && rippleCanvas) rippleCtx.clearRect(0, 0, rippleCanvas.width, rippleCanvas.height);
      return;
    }
    const info = ensureRippleCanvas();
    if (!info || !rippleCtx) { ripples = []; return; }

    ripples = ripples.filter(rp => (now - rp.born) < 1450);
    rippleCtx.setTransform(info.dpr, 0, 0, info.dpr, 0, 0);
    rippleCtx.clearRect(0, 0, info.w, info.h);
    if (!ripples.length) return;

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#D97757';
    const step = 22;
    rippleCtx.font = '600 12px ui-monospace, Consolas, monospace';
    rippleCtx.textAlign = 'center';
    rippleCtx.textBaseline = 'middle';
    rippleCtx.fillStyle = accent;

    for (const rp of ripples) {
      const age = (now - rp.born) / 1000;
      const r1 = age * 280;
      const r2 = Math.max(0, (age - 0.14) * 240);
      const band = 46;
      const decay = Math.max(0, 1 - age / 1.45) * rp.strength;
      const maxR = r1 + band;
      const minX = Math.max(step, Math.floor((rp.x - maxR) / step) * step);
      const maxX = Math.min(info.w - step, Math.ceil((rp.x + maxR) / step) * step);
      const minY = Math.max(step, Math.floor((rp.y - maxR) / step) * step);
      const maxY = Math.min(info.h - step, Math.ceil((rp.y + maxR) / step) * step);

      for (let gx = minX; gx <= maxX; gx += step) {
        for (let gy = minY; gy <= maxY; gy += step) {
          const dist = Math.hypot(gx - rp.x, gy - rp.y);
          let wave = 0;
          const d1 = Math.abs(dist - r1);
          if (d1 < band) wave = Math.max(wave, Math.cos((d1 / band) * (Math.PI / 2)));
          if (r2 > 0) {
            const d2 = Math.abs(dist - r2);
            if (d2 < band * 0.8) wave = Math.max(wave, Math.cos((d2 / (band * 0.8)) * (Math.PI / 2)) * 0.65);
          }
          if (wave < 0.05) continue;
          const alpha = wave * decay * 0.56;
          if (alpha < 0.03) continue;
          const gi = Math.min(GLYPHS.length - 1, Math.floor(wave * GLYPHS.length));
          rippleCtx.globalAlpha = alpha;
          rippleCtx.fillText(GLYPHS[gi], gx, gy);
        }
      }
    }
    rippleCtx.globalAlpha = 1;
    rippleRaf = requestAnimationFrame(drawRipples);
  }

  const onCanvasPointerDown = ev => {
    if (ev.target?.closest?.('button, a, input, textarea, [contenteditable="true"], #agy-cs-topbar-root, #agy-cs-mascot')) return;
    if (!ev.target?.closest?.('[data-testid="conversation-view"]')) return;
    spawnRipple(ev.clientX, ev.clientY, 1);
  };
  const onComposerType = ev => {
    mascotLastActive = Date.now();
    if (mascotEl && ev.target?.closest?.('[data-testid="agent-input-box"]')) {
      kickMascot(-2.6, 0);
    }
  };
  const onComposerKey = ev => {
    if (ev.key === 'Enter' && !ev.shiftKey && ev.target?.closest?.('[data-testid="agent-input-box"]')) {
      mascotLastActive = Date.now();
      mascotHappyUntil = Date.now() + 900;
      kickMascot(-7, 0);
      const comp = document.querySelector('[data-testid="agent-input-box"]');
      if (comp) {
        const cr = comp.getBoundingClientRect();
        spawnRipple(cr.left + cr.width / 2, cr.top - 12, 0.75);
      }
    }
  };
  document.addEventListener('pointerdown', onCanvasPointerDown, true);
  document.addEventListener('input', onComposerType, true);
  document.addEventListener('keydown', onComposerKey, true);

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

  const mo = new MutationObserver(() => {
    positionMascot();
    queueCodeScan();
  });
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true });
  }

  const onWinResize = () => {
    positionMascot();
    if (ripples.length) ensureRippleCanvas();
  };
  const onVisChange = () => {
    if (document.hidden) {
      if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
    } else {
      positionMascot();
    }
  };
  window.addEventListener('resize', onWinResize, true);
  document.addEventListener('scroll', positionMascot, true);
  document.addEventListener('visibilitychange', onVisChange);

  function update(payload) {
    if (!payload || typeof payload !== 'object') return;
    settings = payload.settings || {};
    renderTopbar();
    syncMascotMount();
    if (settings.enabled === false || settings.homeRipple === false) {
      ripples = [];
      ensureRippleCanvas();
    }
    queueCodeScan();
  }

  function dispose() {
    disposed = true;
    mo.disconnect();
    if (mascotTimer) clearInterval(mascotTimer);
    if (mascotPhysRaf) cancelAnimationFrame(mascotPhysRaf);
    if (mascotBubbleTimer) clearTimeout(mascotBubbleTimer);
    if (rippleRaf) cancelAnimationFrame(rippleRaf);
    window.removeEventListener('pointermove', onMascotPointerMove, true);
    window.removeEventListener('pointerup', onMascotPointerUp, true);
    document.removeEventListener('click', onDocClickClosePop, true);
    document.removeEventListener('pointerdown', onCanvasPointerDown, true);
    document.removeEventListener('input', onComposerType, true);
    document.removeEventListener('keydown', onComposerKey, true);
    document.removeEventListener('scroll', positionMascot, true);
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('resize', onWinResize, true);
    if (topbarRoot && topbarRoot.isConnected) topbarRoot.remove();
    if (mascotEl && mascotEl.isConnected) mascotEl.remove();
    if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
    for (const el of document.querySelectorAll('[data-agy-cs-collapsible]')) {
      el.removeAttribute('data-agy-cs-collapsible');
      el.removeAttribute('data-agy-cs-collapsed');
      el.querySelector(':scope > .agy-cs-code-toggle')?.remove();
    }
    delete globalThis.__agyClaudeFx;
  }

  globalThis.__agyClaudeFx = { version: FX_VERSION, update, dispose };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => update(globalThis.__agyClaudeStyleInit), { once: true });
  } else {
    update(globalThis.__agyClaudeStyleInit);
  }
})();
