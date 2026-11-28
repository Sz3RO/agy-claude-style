// 2D Wave PDE + Fractal Noise Character-Matrix Ripple Sea engine.
// Adapted from 0DNANCY/agy-claude-style ripple-core.js (MIT License).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.__agyCsRippleEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const RIPPLE = Object.freeze({
    fontSize: 10,
    cellWidth: 7,
    cellHeight: 15,
    changeRate: 2,
    digitRatio: 0.3,
    cloudScale: 100,
    cloudCoverage: 1,
    cloudSoftness: 0.1,
    cloudDrift: 8,
    idleAlphaLight: 0.16,
    idleAlphaDark: 0.15,
    speedNear: 1100,
    speedFar: 80,
    speedFalloff: 240,
    damping: 1,
    borderCells: 6,
    turbulence: 0.45,
    turbulenceScale: 180,
    sourceFrequency: 6,
    sourceRadius: 36,
    sourceAmplitude: 1.4,
    waveGain: 3.5,
    glowDecay: 1.2,
    glowAlpha: 0.3,
    waveAlpha: 0.85,
    patchScale: 60,
    patchFloor: 0.3
  });

  const WAVE_STEP = 1 / 600;
  const MAX_ADVANCE = 0.05;
  const REST_HEIGHT = 0.003;
  const DIGITS = '0123456789';
  const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const GLYPHS = DIGITS + LETTERS;
  const COVERAGE_TO_THRESHOLD = 0.39;
  const INVISIBLE_ALPHA = 0.01;

  function hash(a, b) {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function valueNoise(x, y) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const top = hash(x0, y0) + (hash(x0 + 1, y0) - hash(x0, y0)) * sx;
    const bottom = hash(x0, y0 + 1) + (hash(x0 + 1, y0 + 1) - hash(x0, y0 + 1)) * sx;
    return top + (bottom - top) * sy;
  }

  function fractalNoise(x, y) {
    return (
      valueNoise(x, y) * 4 +
      valueNoise(x * 2.1 + 7, y * 2.1 + 3) * 2 +
      valueNoise(x * 4.3 + 13, y * 4.3 + 11)
    ) / 7;
  }

  function glyphIndex(column, row, tick) {
    const digit = hash(column * 7 + tick * 13, row * 11 + tick * 3) < RIPPLE.digitRatio;
    const pick = hash(column * 131 + tick, row * 197 + tick * 7);
    return digit ? Math.floor(pick * DIGITS.length) : DIGITS.length + Math.floor(pick * LETTERS.length);
  }

  function smooth(value) {
    const clamped = Math.max(0, Math.min(1, value));
    return clamped * clamped * (3 - 2 * clamped);
  }

  function cloudClear(x, y) {
    const noise = fractalNoise(x / RIPPLE.cloudScale, y / RIPPLE.cloudScale);
    const threshold = 0.5 + (RIPPLE.cloudCoverage - 0.5) * COVERAGE_TO_THRESHOLD;
    const cloud = smooth((noise - threshold + RIPPLE.cloudSoftness) / (2 * RIPPLE.cloudSoftness));
    return 0.22 + 0.78 * cloud;
  }

  function patchClear(x, y) {
    const noise = fractalNoise(x / RIPPLE.patchScale + 31, y / RIPPLE.patchScale + 17);
    return RIPPLE.patchFloor + (1 - RIPPLE.patchFloor) * smooth((noise - 0.35) / 0.3);
  }

  function createWaveField(columns, rows, random = Math.random) {
    const safeCols = Math.max(0, Math.min(512, Math.floor(columns || 0)));
    const safeRows = Math.max(0, Math.min(512, Math.floor(rows || 0)));
    const cells = safeCols * safeRows;
    const height = new Float32Array(cells);
    const velocity = new Float32Array(cells);
    const speedSquared = new Float32Array(cells);
    const speedFactor = new Float32Array(cells);
    const damping = new Float32Array(cells);
    const seed = random() * 1000;
    const { cellWidth, cellHeight } = RIPPLE;
    const widthSquared = cellWidth * cellWidth;
    const heightSquared = cellHeight * cellHeight;
    let sources = [];
    let moving = false;
    let behind = 0;

    for (let row = 0; row < safeRows; row++) {
      for (let column = 0; column < safeCols; column++) {
        const cell = row * safeCols + column;
        const noise = fractalNoise(
          (column * cellWidth) / RIPPLE.turbulenceScale + seed,
          (row * cellHeight) / RIPPLE.turbulenceScale + seed
        );
        speedFactor[cell] = Math.min(1.4, Math.max(0.3, 1 + RIPPLE.turbulence * (noise - 0.5) * 3.2));
        const edge = Math.min(column, row, safeCols - 1 - column, safeRows - 1 - row);
        const border = Math.max(0, 1 - edge / RIPPLE.borderCells) ** 2;
        damping[cell] = RIPPLE.damping + border * 12;
      }
    }

    function raiseSpeeds(column, row) {
      for (let r = 0; r < safeRows; r++) {
        for (let c = 0; c < safeCols; c++) {
          const cell = r * safeCols + c;
          const distance = Math.hypot((c - column) * cellWidth, (r - row) * cellHeight);
          const speed = (RIPPLE.speedFar + (RIPPLE.speedNear - RIPPLE.speedFar) * Math.exp(-distance / RIPPLE.speedFalloff)) * speedFactor[cell];
          const squared = speed * speed;
          if (squared > speedSquared[cell]) speedSquared[cell] = squared;
        }
      }
    }

    function drive() {
      for (let s = 0; s < sources.length; s++) {
        const source = sources[s];
        const envelope = Math.sin((Math.PI * source.time) / source.duration);
        const rate = Math.cos(2 * Math.PI * RIPPLE.sourceFrequency * source.time) * 2 * Math.PI * RIPPLE.sourceFrequency;
        const radius = RIPPLE.sourceRadius * source.radiusScale;
        const reachColumns = Math.ceil((radius * 3) / cellWidth);
        const reachRows = Math.ceil((radius * 3) / cellHeight);
        for (let r = Math.max(0, source.row - reachRows); r <= Math.min(safeRows - 1, source.row + reachRows); r++) {
          for (let c = Math.max(0, source.column - reachColumns); c <= Math.min(safeCols - 1, source.column + reachColumns); c++) {
            const dx = (c - source.column) * cellWidth;
            const dy = (r - source.row) * cellHeight;
            const gauss = Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius));
            height[r * safeCols + c] += RIPPLE.sourceAmplitude * source.amplitudeScale * envelope * rate * gauss * WAVE_STEP;
          }
        }
        source.time += WAVE_STEP;
      }
      sources = sources.filter(source => source.time < source.duration);
    }

    function step() {
      for (let r = 0; r < safeRows; r++) {
        for (let c = 0; c < safeCols; c++) {
          const cell = r * safeCols + c;
          const here = height[cell];
          const left = height[c > 0 ? cell - 1 : cell];
          const right = height[c < safeCols - 1 ? cell + 1 : cell];
          const above = height[r > 0 ? cell - safeCols : cell];
          const below = height[r < safeRows - 1 ? cell + safeCols : cell];
          const laplacian = (left + right - 2 * here) / widthSquared + (above + below - 2 * here) / heightSquared;
          velocity[cell] += (speedSquared[cell] * laplacian - damping[cell] * velocity[cell]) * WAVE_STEP;
        }
      }
      let peak = 0;
      for (let cell = 0; cell < cells; cell++) {
        height[cell] += velocity[cell] * WAVE_STEP;
        height[cell] *= 1 - 0.35 * WAVE_STEP;
        const a = Math.abs(height[cell]);
        if (a > peak) peak = a;
      }
      drive();
      moving = sources.length > 0 || peak > REST_HEIGHT;
      if (!moving) {
        height.fill(0);
        velocity.fill(0);
        speedSquared.fill(0);
      }
    }

    return {
      columns: safeCols,
      rows: safeRows,
      height,
      active: () => moving,
      reset() {
        sources = [];
        moving = false;
        behind = 0;
        height.fill(0);
        velocity.fill(0);
        speedSquared.fill(0);
      },
      disturb(column, row, scale = 1) {
        if (safeCols <= 0 || safeRows <= 0) return;
        const c = Math.max(0, Math.min(safeCols - 1, Math.floor(column)));
        const r = Math.max(0, Math.min(safeRows - 1, Math.floor(row)));
        raiseSpeeds(c, r);
        sources.push({
          column: c,
          row: r,
          time: 0,
          duration: (1 + Math.floor(random() * 2)) / RIPPLE.sourceFrequency,
          radiusScale: (0.7 + random() * 1.1) * Math.max(0.5, Math.min(1.5, scale)),
          amplitudeScale: (0.6 + random() * 0.8) * Math.max(0.4, Math.min(1.5, scale))
        });
        if (sources.length > 6) sources.shift();
        moving = true;
      },
      advance(seconds) {
        if (!moving && sources.length === 0) {
          behind = 0;
          return;
        }
        if (!Number.isFinite(seconds) || seconds <= 0) return;
        behind += Math.min(seconds, MAX_ADVANCE);
        while (behind >= WAVE_STEP) {
          step();
          behind -= WAVE_STEP;
        }
      }
    };
  }

  function parseCssColorToRgb(cssColor) {
    const s = String(cssColor || '').trim();
    if (!s) return null;
    if (s[0] === '#') {
      const hex = s.slice(1);
      if (hex.length === 3) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16)
        ];
      }
      if (hex.length >= 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16)
        ];
      }
    }
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
    if (m) return [Math.round(Number(m[1])), Math.round(Number(m[2])), Math.round(Number(m[3]))];
    return null;
  }

  const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D cells;
uniform sampler2D atlas;
uniform vec2 size;
uniform vec2 grid;
uniform vec2 cellPixels;
uniform vec2 atlasCell;
uniform float glyphCount;
uniform vec3 ink;
uniform vec3 wave;
out vec4 color;
void main() {
  vec2 position = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 cell = min(floor(position / cellPixels), grid - 1.0);
  vec2 local = position - cell * cellPixels;
  vec4 data = texelFetch(cells, ivec2(cell), 0);
  float glyph = floor(data.r * 255.0 + 0.5);
  vec2 inAtlas = vec2(glyph * atlasCell.x + local.x * atlasCell.x / cellPixels.x, local.y * atlasCell.y / cellPixels.y);
  float coverage = texture(atlas, inAtlas / vec2(glyphCount * atlasCell.x, atlasCell.y)).a;
  float alpha = data.g * coverage;
  color = vec4(mix(ink, wave, data.b) * alpha, alpha);
}`;

  function createWebGL2Renderer(canvas, columns, rows, state = {}) {
    let gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        preserveDrawingBuffer: false
      });
    } catch (err) {
      state.contextBound = false;
      state.error = err?.message || String(err);
      return null;
    }
    if (!gl) {
      state.contextBound = false;
      state.error = 'webgl2 context unavailable';
      return null;
    }
    state.contextBound = true;
    const atlasCanvas = canvas.ownerDocument.createElement('canvas');
    const atlasContext = atlasCanvas.getContext('2d');
    if (!atlasContext) {
      state.error = 'atlas 2d context unavailable';
      return null;
    }
    const data = new Uint8Array(columns * rows * 4);
    let program = null;
    let cellTexture = null;
    let atlasTexture = null;
    let uniforms = null;
    let atlasKey = '';

    function compile(type, source) {
      const sh = gl.createShader(type);
      if (!sh) throw new Error('createShader failed');
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh) || 'shader compile error';
        try { gl.deleteShader(sh); } catch {}
        throw new Error(log);
      }
      return sh;
    }

    function createTex(unit, filter) {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }

    function build() {
      let vs = null;
      let fs = null;
      let nextProgram = null;
      let nextCellTex = null;
      let nextAtlasTex = null;
      try {
        nextProgram = gl.createProgram();
        if (!nextProgram) throw new Error('createProgram failed');
        vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
        fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        gl.attachShader(nextProgram, vs);
        gl.attachShader(nextProgram, fs);
        gl.linkProgram(nextProgram);
        if (!gl.getProgramParameter(nextProgram, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(nextProgram) || 'program link error');
        }
        gl.deleteShader(vs);
        vs = null;
        gl.deleteShader(fs);
        fs = null;
        gl.useProgram(nextProgram);
        const nextUniforms = {};
        for (const name of ['cells', 'atlas', 'size', 'grid', 'cellPixels', 'atlasCell', 'glyphCount', 'ink', 'wave']) {
          nextUniforms[name] = gl.getUniformLocation(nextProgram, name);
        }
        nextCellTex = createTex(0, gl.NEAREST);
        nextAtlasTex = createTex(1, gl.LINEAR);
        gl.uniform1i(nextUniforms.cells, 0);
        gl.uniform1i(nextUniforms.atlas, 1);
        program = nextProgram;
        uniforms = nextUniforms;
        cellTexture = nextCellTex;
        atlasTexture = nextAtlasTex;
        atlasKey = '';
      } catch (err) {
        try { if (vs) gl.deleteShader(vs); } catch {}
        try { if (fs) gl.deleteShader(fs); } catch {}
        try { if (nextProgram) gl.deleteProgram(nextProgram); } catch {}
        try { if (nextCellTex) gl.deleteTexture(nextCellTex); } catch {}
        try { if (nextAtlasTex) gl.deleteTexture(nextAtlasTex); } catch {}
        throw err;
      }
    }

    function buildAtlas(font, dpr) {
      const key = font + '|' + dpr;
      if (key === atlasKey) return;
      const width = Math.ceil(RIPPLE.cellWidth * dpr);
      const height = Math.ceil(RIPPLE.cellHeight * dpr);
      atlasCanvas.width = width * GLYPHS.length;
      atlasCanvas.height = height;
      atlasContext.setTransform(width / RIPPLE.cellWidth, 0, 0, height / RIPPLE.cellHeight, 0, 0);
      atlasContext.clearRect(0, 0, RIPPLE.cellWidth * GLYPHS.length, RIPPLE.cellHeight);
      atlasContext.font = `${RIPPLE.fontSize}px ${font}`;
      atlasContext.textBaseline = 'middle';
      atlasContext.textAlign = 'center';
      atlasContext.fillStyle = '#fff';
      for (let i = 0; i < GLYPHS.length; i++) {
        atlasContext.fillText(GLYPHS[i], i * RIPPLE.cellWidth + RIPPLE.cellWidth / 2, RIPPLE.cellHeight / 2);
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
      gl.uniform2f(uniforms.atlasCell, width, height);
      gl.uniform1f(uniforms.glyphCount, GLYPHS.length);
      atlasKey = key;
    }

    try {
      build();
      state.error = null;
    } catch (err) {
      state.error = err?.message || String(err);
      try {
        atlasCanvas.width = 0;
        atlasCanvas.height = 0;
      } catch {}
      return null;
    }

    return {
      mode: 'webgl2',
      data,
      build,
      clear() {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      },
      draw(palette, dprX, dprY = dprX) {
        const atlasDpr = Math.max(dprX, dprY);
        buildAtlas(palette.fontFamily, atlasDpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uniforms.size, canvas.width, canvas.height);
        gl.uniform2f(uniforms.grid, columns, rows);
        gl.uniform2f(uniforms.cellPixels, RIPPLE.cellWidth * dprX, RIPPLE.cellHeight * dprY);
        gl.uniform3f(uniforms.ink, palette.ink[0] / 255, palette.ink[1] / 255, palette.ink[2] / 255);
        gl.uniform3f(uniforms.wave, palette.wave[0] / 255, palette.wave[1] / 255, palette.wave[2] / 255);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, cellTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, columns, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose(opts = {}) {
        try {
          if (program) gl.deleteProgram(program);
          if (cellTexture) gl.deleteTexture(cellTexture);
          if (atlasTexture) gl.deleteTexture(atlasTexture);
        } catch {}
        program = null;
        cellTexture = null;
        atlasTexture = null;
        atlasKey = '';
        try {
          atlasCanvas.width = 0;
          atlasCanvas.height = 0;
        } catch {}
        if (opts && opts.loseContext) {
          try {
            gl.getExtension('WEBGL_lose_context')?.loseContext();
          } catch {}
        }
      }
    };
  }

  function create2DRenderer(canvas, columns, rows) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const data = new Uint8Array(columns * rows * 4);
    return {
      mode: '2d',
      data,
      build() {},
      clear() {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      },
      draw(palette, dprX, dprY = dprX) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dprX, 0, 0, dprY, 0, 0);
        ctx.font = `${RIPPLE.fontSize}px ${palette.fontFamily}`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < columns; c++) {
            const at = (r * columns + c) * 4;
            const alpha = data[at + 1] / 255;
            if (alpha <= 0) continue;
            const mix = data[at + 2] / 255;
            const rr = Math.round(palette.ink[0] + (palette.wave[0] - palette.ink[0]) * mix);
            const gg = Math.round(palette.ink[1] + (palette.wave[1] - palette.ink[1]) * mix);
            const bb = Math.round(palette.ink[2] + (palette.wave[2] - palette.ink[2]) * mix);
            ctx.fillStyle = `rgba(${rr},${gg},${bb},${alpha.toFixed(3)})`;
            ctx.fillText(GLYPHS[data[at]] || '0', c * RIPPLE.cellWidth + RIPPLE.cellWidth / 2, r * RIPPLE.cellHeight + RIPPLE.cellHeight / 2);
          }
        }
      },
      dispose() {}
    };
  }

  function createGlyphField(canvas, columns, rows, waves, options = {}) {
    let activeCanvas = canvas;
    const glState = { contextBound: false, error: null };
    let renderer = null;
    let lastError = null;
    if (columns > 0 && rows > 0 && activeCanvas) {
      renderer = createWebGL2Renderer(activeCanvas, columns, rows, glState);
      if (!renderer) {
        lastError = glState.error || null;
        if (glState.contextBound && typeof options.onFallbackCanvas === 'function') {
          const replacement = options.onFallbackCanvas();
          if (replacement) activeCanvas = replacement;
        }
        renderer = create2DRenderer(activeCanvas, columns, rows);
        if (!renderer && !lastError) lastError = '2d context unavailable';
      }
    }
    const { cellWidth, cellHeight } = RIPPLE;
    const cells = columns * rows;
    const glow = new Float32Array(cells);
    const patch = new Float32Array(cells);
    const glyphs = new Uint8Array(cells);
    const cloudColumns = new Map();
    let lastTick = -1;
    let lastDraw = 0;
    let glowing = false;
    let stale = true;

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        patch[row * columns + column] = patchClear(
          column * cellWidth + cellWidth / 2,
          row * cellHeight + cellHeight / 2
        );
      }
    }

    function onContextLost(e) { e.preventDefault(); }
    function onContextRestored() {
      if (renderer) {
        try {
          renderer.build();
          lastError = null;
        } catch (err) {
          lastError = err?.message || String(err);
        }
      }
      stale = true;
    }
    if (activeCanvas && activeCanvas.addEventListener && renderer && renderer.mode === 'webgl2') {
      activeCanvas.addEventListener('webglcontextlost', onContextLost);
      activeCanvas.addEventListener('webglcontextrestored', onContextRestored);
    }

    function tickAt(now, still) {
      return still ? 0 : Math.floor((now / 1000) * RIPPLE.changeRate);
    }

    function cloudColumn(absolute) {
      let col = cloudColumns.get(absolute);
      if (!col) {
        col = new Float32Array(rows);
        for (let row = 0; row < rows; row++) {
          col[row] = cloudClear(absolute * cellWidth + cellWidth / 2, row * cellHeight + cellHeight / 2);
        }
        cloudColumns.set(absolute, col);
      }
      return col;
    }

    return {
      mode: renderer ? renderer.mode : 'none',
      get error() { return lastError; },
      canvas: activeCanvas,
      invalidate() { stale = true; },
      clear() {
        glow.fill(0);
        glowing = false;
        if (renderer) renderer.clear();
      },
      busy: () => waves.active() || glowing,
      needsDraw(now, still, showCloud = true) {
        if (waves.active() || glowing) return true;
        if (!showCloud) return stale;
        return stale || tickAt(now, still) !== lastTick;
      },
      draw(now, palette, still, showCloud = true) {
        if (!renderer || columns <= 0 || rows <= 0) return;
        const tick = tickAt(now, still);
        if (tick !== lastTick) {
          for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
              glyphs[row * columns + column] = glyphIndex(column, row, tick);
            }
          }
        }
        const drift = Math.floor(((still ? 0 : now / 1000) * RIPPLE.cloudDrift) / cellWidth);
        for (const abs of cloudColumns.keys()) if (abs < drift) cloudColumns.delete(abs);
        const dt = lastDraw > 0 ? Math.min(Math.max(0, (now - lastDraw) / 1000), 0.1) : 0.016;
        const decay = Math.exp(-dt / RIPPLE.glowDecay);
        const idleAlpha = showCloud ? (palette.dark ? RIPPLE.idleAlphaDark : RIPPLE.idleAlphaLight) : 0;
        const { data } = renderer;

        let brightest = 0;
        for (let column = 0; column < columns; column++) {
          const clouds = showCloud ? cloudColumn(column + drift) : null;
          for (let row = 0; row < rows; row++) {
            const cell = row * columns + column;
            const strength = Math.tanh(RIPPLE.waveGain * Math.abs(waves.height[cell]));
            const shown = Math.max(glow[cell] * decay, strength);
            const lit = shown < 0.01 ? 0 : shown;
            glow[cell] = lit;
            let alpha = clouds ? idleAlpha * clouds[row] : 0;
            if (lit > 0) {
              if (lit > brightest) brightest = lit;
              alpha = Math.min(1, alpha + patch[cell] * (lit * RIPPLE.glowAlpha + strength * RIPPLE.waveAlpha));
            }
            const at = cell * 4;
            data[at] = glyphs[cell];
            data[at + 1] = alpha < INVISIBLE_ALPHA ? 0 : Math.round(alpha * 255);
            data[at + 2] = lit > 0 ? Math.round(strength * 255) : 0;
          }
        }
        const dprX = activeCanvas.width / (columns * cellWidth);
        const dprY = activeCanvas.height / (rows * cellHeight);
        renderer.draw(palette, dprX, dprY);
        glowing = brightest > 0;
        lastTick = tick;
        lastDraw = now;
        stale = false;
      },
      dispose(opts = {}) {
        if (activeCanvas && activeCanvas.removeEventListener && renderer && renderer.mode === 'webgl2') {
          activeCanvas.removeEventListener('webglcontextlost', onContextLost);
          activeCanvas.removeEventListener('webglcontextrestored', onContextRestored);
        }
        if (renderer) renderer.dispose(opts);
      }
    };
  }

  return {
    RIPPLE,
    GLYPHS,
    WAVE_STEP,
    REST_HEIGHT,
    hash,
    valueNoise,
    fractalNoise,
    glyphIndex,
    cloudClear,
    patchClear,
    createWaveField,
    parseCssColorToRgb,
    createGlyphField
  };
});
