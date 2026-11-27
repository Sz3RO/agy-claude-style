(() => {
  const FX_VERSION = '2.0.2';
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

  // Clean-room crisp pixel SVG sprites (16x12 grid, shape-rendering="crispEdges")
  function svgClawd(blink = false, frame = 0, mini = false) {
    const w = mini ? 20 : 32;
    const h = mini ? 15 : 24;
    const legShift = frame % 2 === 1 ? 1 : 0;
    const eyeFill = blink ? '#D97757' : '#1A1917';
    const eyeH = blink ? 1 : 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 16 12" shape-rendering="crispEdges">
      <rect x="3" y="2" width="10" height="6" fill="#D97757"/>
      <rect x="2" y="3" width="12" height="4" fill="#D97757"/>
      <rect x="4" y="1" width="8" height="1" fill="#E68A6B"/>
      <rect x="0" y="${2 - legShift}" width="2" height="2" fill="#C15F3C"/>
      <rect x="1" y="4" width="1" height="2" fill="#C15F3C"/>
      <rect x="14" y="${2 - legShift}" width="2" height="2" fill="#C15F3C"/>
      <rect x="14" y="4" width="1" height="2" fill="#C15F3C"/>
      <rect x="5" y="${blink ? 5 : 4}" width="2" height="${eyeH}" fill="${eyeFill}"/>
      <rect x="9" y="${blink ? 5 : 4}" width="2" height="${eyeH}" fill="${eyeFill}"/>
      ${blink ? '' : '<rect x="5" y="4" width="1" height="1" fill="#FAF9F5"/><rect x="9" y="4" width="1" height="1" fill="#FAF9F5"/>'}
      <rect x="${3 + legShift}" y="8" width="2" height="2" fill="#B85332"/>
      <rect x="${6 - legShift}" y="8" width="1" height="3" fill="#B85332"/>
      <rect x="${9 + legShift}" y="8" width="1" height="3" fill="#B85332"/>
      <rect x="${11 - legShift}" y="8" width="2" height="2" fill="#B85332"/>
    </svg>`;
  }

  function svgPrismCat(blink = false, frame = 0) {
    const tailY = frame % 2 === 1 ? 4 : 5;
    const eyeH = blink ? 1 : 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24" viewBox="0 0 16 12" shape-rendering="crispEdges">
      <rect x="3" y="1" width="2" height="2" fill="#A78BFA"/>
      <rect x="10" y="1" width="2" height="2" fill="#A78BFA"/>
      <rect x="4" y="2" width="1" height="1" fill="#F472B6"/>
      <rect x="10" y="2" width="1" height="1" fill="#F472B6"/>
      <rect x="3" y="3" width="9" height="6" fill="#A78BFA"/>
      <rect x="2" y="4" width="11" height="4" fill="#9B7DF2"/>
      <rect x="5" y="${blink ? 6 : 5}" width="1" height="${eyeH}" fill="#14111B"/>
      <rect x="9" y="${blink ? 6 : 5}" width="1" height="${eyeH}" fill="#14111B"/>
      <rect x="7" y="6" width="1" height="1" fill="#F9A8D4"/>
      <rect x="13" y="${tailY}" width="2" height="1" fill="#C4B5FD"/>
      <rect x="14" y="${tailY - 1}" width="1" height="2" fill="#C4B5FD"/>
      <rect x="4" y="9" width="2" height="2" fill="#7C5CD6"/>
      <rect x="9" y="9" width="2" height="2" fill="#7C5CD6"/>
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

  /* ==================== 2. PIXEL MASCOT COMPANION ==================== */
  let mascotEl = null;
  let mascotTimer = 0;
  let mascotFrame = 0;
  let mascotOffset = 0;
  let mascotDir = 1;
  let mascotHopY = 0;
  let mascotBlink = false;
  let mascotLastActive = Date.now();
  let mascotClicks = [];
  let mascotRainbowUntil = 0;
  let mascotBubbleTimer = 0;

  function showMascotBubble(text, ms = 1100) {
    if (!mascotEl) return;
    const b = mascotEl.querySelector('.agy-cs-mascot-bubble');
    if (!b) return;
    b.textContent = text;
    b.dataset.show = 'true';
    clearTimeout(mascotBubbleTimer);
    mascotBubbleTimer = setTimeout(() => { b.dataset.show = 'false'; }, ms);
  }

  function renderMascotSprite() {
    if (!mascotEl) return;
    const mode = settings.mascotMode || 'clawd';
    const body = mascotEl.querySelector('.agy-cs-mascot-svg');
    if (!body) return;
    if (mode === 'cat') {
      body.innerHTML = svgPrismCat(mascotBlink, mascotFrame);
    } else if (mode === 'stack') {
      body.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;line-height:0;">
        <div style="margin-bottom:-4px;">${svgClawd(mascotBlink, mascotFrame + 1, true)}</div>
        <div>${svgClawd(mascotBlink, mascotFrame, false)}</div>
      </div>`;
    } else {
      body.innerHTML = svgClawd(mascotBlink, mascotFrame, false);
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
    const isStack = settings.mascotMode === 'stack';
    const spriteH = isStack ? 34 : 23;
    const baseRight = Math.min(r.right - 56, r.right - 22);
    const x = Math.round(baseRight - mascotOffset);
    const bob = (mascotFrame % 2 === 0 ? 0 : -1) - mascotHopY;
    const y = Math.round(r.top - spriteH + 3 + bob);
    mascotEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    mascotEl.dataset.rainbow = Date.now() < mascotRainbowUntil ? 'true' : 'false';
  }

  function tickMascot() {
    if (disposed || !mascotEl || document.hidden) return;
    const idleMs = Date.now() - mascotLastActive;
    const sleeping = idleMs > 120000;
    const comp = document.querySelector('[data-testid="agent-input-box"]');
    const working = Boolean(comp && comp.querySelector('button[aria-label*="Stop" i], [data-testid*="stop" i]'));

    mascotFrame += 1;
    mascotBlink = sleeping ? true : (mascotFrame % 9 === 0);
    if (mascotHopY > 0) mascotHopY = Math.max(0, mascotHopY - 4);

    if (working) {
      mascotOffset = Math.max(0, Math.min(34, mascotOffset + mascotDir * 4));
      if (mascotOffset >= 34 || mascotOffset <= 0) mascotDir *= -1;
      if (mascotFrame % 7 === 0) showMascotBubble('⚡ coding', 900);
    } else if (sleeping) {
      if (mascotFrame % 8 === 0) showMascotBubble('zzZ', 1600);
    } else if (mascotFrame % 5 === 0) {
      mascotOffset = Math.max(0, Math.min(28, mascotOffset + mascotDir * 2));
      if (mascotOffset >= 28 || mascotOffset <= 0) mascotDir *= -1;
    }

    renderMascotSprite();
    positionMascot();
  }

  function syncMascotMount() {
    const want = settings.enabled !== false && settings.mascotMode && settings.mascotMode !== 'off';
    if (!want || !document.body) {
      if (mascotTimer) { clearInterval(mascotTimer); mascotTimer = 0; }
      if (mascotEl && mascotEl.isConnected) mascotEl.remove();
      mascotEl = null;
      return;
    }
    if (!mascotEl || !mascotEl.isConnected) {
      mascotEl = document.createElement('div');
      mascotEl.id = 'agy-cs-mascot';
      mascotEl.title = 'Clawd companion — click để tương tác (5× nhanh để bật Rainbow Prism!)';
      mascotEl.innerHTML = '<div class="agy-cs-mascot-bubble"></div><div class="agy-cs-mascot-svg"></div>';
      mascotEl.addEventListener('click', ev => {
        ev.stopPropagation();
        const now = Date.now();
        mascotLastActive = now;
        mascotHopY = 9;
        mascotClicks = mascotClicks.filter(t => now - t < 1800);
        mascotClicks.push(now);
        if (mascotClicks.length >= 5) {
          mascotClicks = [];
          mascotRainbowUntil = now + 4500;
          showMascotBubble('✦ PRISM MODE!', 2200);
        } else {
          const replies = ['♥', '✦', '(•‿•)', 'hi бро!'];
          showMascotBubble(replies[mascotClicks.length % replies.length], 950);
        }
        positionMascot();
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
  const GLYPHS = ['·', ':', '+', '*', '✦', '∘'];

  function hasBrowserHole() {
    return Boolean(document.querySelector('.browser-hole-ancestor'));
  }

  function ensureRippleCanvas() {
    const want = settings.enabled !== false && settings.homeRipple !== false;
    if (!want || !document.body || hasBrowserHole()) {
      if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
      if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
      rippleCanvas = null;
      rippleCtx = null;
      return null;
    }
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (!conv) return null;
    const rect = conv.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return null;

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

    ripples = ripples.filter(rp => (now - rp.born) < 1350);
    rippleCtx.setTransform(info.dpr, 0, 0, info.dpr, 0, 0);
    rippleCtx.clearRect(0, 0, info.w, info.h);
    if (!ripples.length) return;

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#D97757';
    const step = 28;
    rippleCtx.font = '11px ui-monospace, Consolas, monospace';
    rippleCtx.textAlign = 'center';
    rippleCtx.textBaseline = 'middle';
    rippleCtx.fillStyle = accent;

    for (const rp of ripples) {
      const age = (now - rp.born) / 1000;
      const radius = age * 260;
      const band = 42;
      const decay = Math.max(0, 1 - age / 1.35) * rp.strength;
      const minX = Math.max(step, Math.floor((rp.x - radius - band) / step) * step);
      const maxX = Math.min(info.w - step, Math.ceil((rp.x + radius + band) / step) * step);
      const minY = Math.max(step, Math.floor((rp.y - radius - band) / step) * step);
      const maxY = Math.min(info.h - step, Math.ceil((rp.y + radius + band) / step) * step);

      for (let gx = minX; gx <= maxX; gx += step) {
        for (let gy = minY; gy <= maxY; gy += step) {
          const dist = Math.hypot(gx - rp.x, gy - rp.y);
          const delta = Math.abs(dist - radius);
          if (delta > band) continue;
          const wave = Math.cos((delta / band) * (Math.PI / 2));
          const alpha = wave * decay * 0.32;
          if (alpha < 0.02) continue;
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
    spawnRipple(ev.clientX, ev.clientY, 1);
  };
  const onComposerType = ev => {
    mascotLastActive = Date.now();
    if (mascotEl && ev.target?.closest?.('[data-testid="agent-input-box"]')) {
      mascotHopY = 3;
      positionMascot();
    }
  };
  document.addEventListener('pointerdown', onCanvasPointerDown, true);
  document.addEventListener('input', onComposerType, true);

  /* ==================== 4. LONG CODE BLOCK AUTO-COLLAPSE ==================== */
  let codeScanQueued = false;

  function scanCodeBlocks() {
    codeScanQueued = false;
    if (disposed) return;
    const conv = document.querySelector('[data-testid="conversation-view"]');
    if (!conv) return;
    const enable = settings.enabled !== false && settings.codeBlockCollapse !== false;
    const pres = conv.querySelectorAll('pre');
    for (const pre of pres) {
      if (pre.closest('.xterm, .monaco-editor')) continue;
      if (!enable) {
        pre.removeAttribute('data-agy-cs-collapsible');
        pre.removeAttribute('data-agy-cs-collapsed');
        const oldBtn = pre.querySelector(':scope > .agy-cs-code-toggle');
        if (oldBtn) oldBtn.remove();
        continue;
      }
      if (pre.hasAttribute('data-agy-cs-collapsible')) continue;
      if (pre.scrollHeight < 440) continue;
      const lines = (pre.textContent || '').split('\n').length;
      pre.setAttribute('data-agy-cs-collapsible', 'true');
      pre.setAttribute('data-agy-cs-collapsed', 'true');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'agy-cs-code-toggle';
      btn.textContent = `Mở rộng code (${lines} dòng)`;
      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        const collapsed = pre.getAttribute('data-agy-cs-collapsed') === 'true';
        pre.setAttribute('data-agy-cs-collapsed', collapsed ? 'false' : 'true');
        btn.textContent = collapsed ? 'Thu gọn code' : `Mở rộng code (${lines} dòng)`;
      });
      pre.appendChild(btn);
    }
  }

  function queueCodeScan() {
    if (disposed || codeScanQueued) return;
    codeScanQueued = true;
    requestAnimationFrame(scanCodeBlocks);
  }

  const mo = new MutationObserver(() => {
    positionMascot();
    if (hasBrowserHole() && rippleCanvas && rippleCanvas.isConnected) {
      rippleCanvas.remove();
      rippleCanvas = null;
      rippleCtx = null;
    }
    queueCodeScan();
  });
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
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
    if (mascotBubbleTimer) clearTimeout(mascotBubbleTimer);
    if (rippleRaf) cancelAnimationFrame(rippleRaf);
    document.removeEventListener('click', onDocClickClosePop, true);
    document.removeEventListener('pointerdown', onCanvasPointerDown, true);
    document.removeEventListener('input', onComposerType, true);
    document.removeEventListener('scroll', positionMascot, true);
    document.removeEventListener('visibilitychange', onVisChange);
    window.removeEventListener('resize', onWinResize, true);
    if (topbarRoot && topbarRoot.isConnected) topbarRoot.remove();
    if (mascotEl && mascotEl.isConnected) mascotEl.remove();
    if (rippleCanvas && rippleCanvas.isConnected) rippleCanvas.remove();
    for (const pre of document.querySelectorAll('pre[data-agy-cs-collapsible]')) {
      pre.removeAttribute('data-agy-cs-collapsible');
      pre.removeAttribute('data-agy-cs-collapsed');
      pre.querySelector(':scope > .agy-cs-code-toggle')?.remove();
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
