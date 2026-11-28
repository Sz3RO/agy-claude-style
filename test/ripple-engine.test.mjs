import test from 'node:test';
import assert from 'node:assert/strict';
import ripple from '../lib/ripple-engine.cjs';

test('noise, cloudClear, patchClear, and parseCssColorToRgb produce bounded outputs', () => {
  for (let i = 0; i < 50; i++) {
    const n = ripple.fractalNoise(i * 0.37, i * 0.19);
    assert.ok(Number.isFinite(n) && n >= 0 && n <= 1, `fractalNoise out of [0,1]: ${n}`);
    const c = ripple.cloudClear(i * 15, i * 21);
    assert.ok(c >= 0.22 - 1e-6 && c <= 1 + 1e-6, `cloudClear out of range: ${c}`);
    const p = ripple.patchClear(i * 11, i * 13);
    assert.ok(p >= ripple.RIPPLE.patchFloor - 1e-6 && p <= 1 + 1e-6);
    const gi = ripple.glyphIndex(i, i + 3, 5);
    assert.ok(gi >= 0 && gi < ripple.GLYPHS.length);
  }

  assert.deepEqual(ripple.parseCssColorToRgb('#D97757'), [217, 119, 87]);
  assert.deepEqual(ripple.parseCssColorToRgb('#0f8'), [0, 255, 136]);
  assert.deepEqual(ripple.parseCssColorToRgb('rgba(163, 160, 150, 0.5)'), [163, 160, 150]);
  assert.equal(ripple.parseCssColorToRgb(''), null);
});

test('2D Wave PDE field wakes on disturb, propagates finitely, and settles to 0% idle', () => {
  const rng = () => 0.5;
  const field = ripple.createWaveField(36, 20, rng);
  assert.equal(field.active(), false);

  // Advancing while calm stays calm
  field.advance(0.05);
  assert.equal(field.active(), false);

  // Disturb center
  field.disturb(18, 10, 1);
  assert.equal(field.active(), true);

  field.advance(0.04);
  let maxH = 0;
  let neighborEnergy = 0;
  for (let i = 0; i < field.height.length; i++) {
    const h = field.height[i];
    assert.ok(Number.isFinite(h), 'Wave height must remain finite');
    maxH = Math.max(maxH, Math.abs(h));
  }
  // Check neighboring cells 3 columns away got wave displacement
  neighborEnergy = Math.abs(field.height[10 * 36 + 21]) + Math.abs(field.height[10 * 36 + 15]);
  assert.ok(maxH > 0.01, `Expected noticeable wave height, got ${maxH}`);
  assert.ok(neighborEnergy > 0, 'Expected wave to propagate to neighboring cells');

  // Advance enough damped time for wave to settle completely to rest (0% idle CPU guarantee)
  for (let step = 0; step < 400 && field.active(); step++) {
    field.advance(0.05);
  }
  assert.equal(field.active(), false, 'Wave field must settle back to inactive state');
  for (let i = 0; i < field.height.length; i++) {
    assert.equal(field.height[i], 0, 'Settled field must zero out height buffer');
  }
});

test('2D Wave PDE reset() and invalid dimensions are safe', () => {
  const field = ripple.createWaveField(16, 12, () => 0.4);
  field.disturb(8, 6);
  field.advance(0.02);
  assert.equal(field.active(), true);
  field.reset();
  assert.equal(field.active(), false);

  const empty = ripple.createWaveField(0, 0);
  empty.disturb(0, 0);
  empty.advance(NaN);
  assert.equal(empty.active(), false);
});

function createMock2dCtx() {
  const ops = [];
  return {
    ops,
    setTransform(a, b, c, d, e, f) { ops.push(['setTransform', a, b, c, d, e, f]); },
    clearRect(x, y, w, h) { ops.push(['clearRect', x, y, w, h]); },
    fillText() {},
    font: '',
    textBaseline: '',
    textAlign: '',
    fillStyle: ''
  };
}

function createMockGl({ failCompile = false, failLink = false } = {}) {
  let nextId = 1;
  const stats = {
    createdShaders: new Set(),
    deletedShaders: new Set(),
    createdPrograms: new Set(),
    deletedPrograms: new Set(),
    createdTextures: new Set(),
    deletedTextures: new Set(),
    loseContextCalls: 0,
    failLinkNow: failLink
  };
  const gl = {
    VERTEX_SHADER: 35633,
    FRAGMENT_SHADER: 35632,
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    TEXTURE0: 33984,
    TEXTURE1: 33985,
    TEXTURE_2D: 3553,
    TEXTURE_MIN_FILTER: 10241,
    TEXTURE_MAG_FILTER: 10240,
    TEXTURE_WRAP_S: 10242,
    TEXTURE_WRAP_T: 10243,
    NEAREST: 9728,
    LINEAR: 9729,
    CLAMP_TO_EDGE: 33071,
    RGBA: 6408,
    UNSIGNED_BYTE: 5121,
    COLOR_BUFFER_BIT: 16384,
    TRIANGLES: 4,
    createShader() { const s = { id: nextId++ }; stats.createdShaders.add(s); return s; },
    shaderSource() {},
    compileShader() {},
    getShaderParameter() { return !failCompile; },
    getShaderInfoLog() { return failCompile ? 'mock compile failure' : ''; },
    deleteShader(s) { stats.deletedShaders.add(s); },
    createProgram() { const p = { id: nextId++ }; stats.createdPrograms.add(p); return p; },
    attachShader() {},
    linkProgram() {},
    getProgramParameter() { return !stats.failLinkNow; },
    getProgramInfoLog() { return stats.failLinkNow ? 'mock link failure' : ''; },
    deleteProgram(p) { stats.deletedPrograms.add(p); },
    useProgram() {},
    getUniformLocation(_p, name) { return { name }; },
    createTexture() { const t = { id: nextId++ }; stats.createdTextures.add(t); return t; },
    deleteTexture(t) { stats.deletedTextures.add(t); },
    activeTexture() {},
    bindTexture() {},
    texParameteri() {},
    texImage2D() {},
    uniform1i() {},
    uniform1f() {},
    uniform2f() {},
    uniform3f() {},
    viewport() {},
    clearColor() {},
    clear() {},
    drawArrays() {},
    getExtension(name) {
      if (name === 'WEBGL_lose_context') {
        return { loseContext() { stats.loseContextCalls += 1; } };
      }
      return null;
    }
  };
  return { gl, stats };
}

function createLockingCanvas(width, height, { glFactory, ctx2d } = {}) {
  let boundMode = null;
  const listeners = new Map();
  const atlasCanvases = [];
  const canvas = {
    width,
    height,
    atlasCanvases,
    ownerDocument: {
      createElement(tag) {
        assert.equal(tag, 'canvas');
        const ac = {
          width: 0,
          height: 0,
          getContext(kind) { return kind === '2d' ? createMock2dCtx() : null; }
        };
        atlasCanvases.push(ac);
        return ac;
      }
    },
    getContext(kind) {
      if (boundMode && boundMode !== kind) return null;
      if (kind === 'webgl2') {
        const gl = glFactory ? glFactory() : null;
        if (gl) boundMode = 'webgl2';
        return gl;
      }
      if (kind === '2d') {
        const ctx = ctx2d || createMock2dCtx();
        boundMode = '2d';
        return ctx;
      }
      return null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    emit(type, ev = {}) {
      for (const fn of listeners.get(type) || []) fn(ev);
    },
    listenerCount(type) {
      return (listeners.get(type) || new Set()).size;
    }
  };
  return canvas;
}

test('createGlyphField swaps to a fresh canvas when WebGL2 fails after context bind', () => {
  const { gl, stats } = createMockGl({ failCompile: true });
  const lockedCanvas = createLockingCanvas(140, 150, { glFactory: () => gl });
  const fallbackCtx = createMock2dCtx();
  const freshCanvas = createLockingCanvas(141, 151, { glFactory: () => null, ctx2d: fallbackCtx });

  let fallbackCalled = 0;
  const waves = ripple.createWaveField(16, 8, () => 0.5);
  const field = ripple.createGlyphField(lockedCanvas, 16, 8, waves, {
    onFallbackCanvas() {
      fallbackCalled += 1;
      return freshCanvas;
    }
  });

  assert.equal(fallbackCalled, 1, 'Expected onFallbackCanvas to supply an unlocked canvas');
  assert.equal(field.mode, '2d', 'Expected clean fallback to 2D renderer');
  assert.equal(field.canvas, freshCanvas);
  assert.match(String(field.error || ''), /mock compile failure/);
  // Failed shader & program must have been deleted immediately
  assert.equal(stats.deletedShaders.size, stats.createdShaders.size);
  assert.equal(stats.deletedPrograms.size, stats.createdPrograms.size);

  // Fractional DPR 2D draw clears full canvas under identity transform before applying (dprX, dprY)
  field.draw(1000, { dark: true, ink: [160, 160, 160], wave: [217, 119, 87], fontFamily: 'monospace' }, false, true);
  assert.deepEqual(fallbackCtx.ops[0], ['setTransform', 1, 0, 0, 1, 0, 0]);
  assert.deepEqual(fallbackCtx.ops[1], ['clearRect', 0, 0, 141, 151]);
  assert.equal(fallbackCtx.ops[2][0], 'setTransform');
  assert.ok(Math.abs(fallbackCtx.ops[2][1] - 141 / (16 * ripple.RIPPLE.cellWidth)) < 1e-6);
  assert.ok(Math.abs(fallbackCtx.ops[2][4] - 151 / (8 * ripple.RIPPLE.cellHeight)) < 1e-6);

  field.dispose({ loseContext: true });
});

test('WebGL2 renderer deletes shaders after link, handles context restore errors, and gates loseContext()', () => {
  const { gl, stats } = createMockGl();
  const canvas = createLockingCanvas(140, 150, { glFactory: () => gl });
  const waves = ripple.createWaveField(16, 8, () => 0.5);
  const field = ripple.createGlyphField(canvas, 16, 8, waves);

  assert.equal(field.mode, 'webgl2');
  assert.equal(field.error, null);
  assert.equal(stats.createdShaders.size, 2);
  assert.equal(stats.deletedShaders.size, 2, 'Shaders must be deleted right after linkProgram');
  assert.equal(canvas.listenerCount('webglcontextlost'), 1);
  assert.equal(canvas.listenerCount('webglcontextrestored'), 1);

  field.draw(1000, { dark: true, ink: [160, 160, 160], wave: [217, 119, 87], fontFamily: 'monospace' }, false, true);
  assert.ok(canvas.atlasCanvases[0].width > 0);

  // Context restore failure must not throw unhandled error
  stats.failLinkNow = true;
  assert.doesNotThrow(() => canvas.emit('webglcontextrestored'));
  assert.match(String(field.error || ''), /mock link failure/);
  assert.equal(stats.deletedShaders.size, stats.createdShaders.size);

  // Resize dispose keeps WebGL context alive (loseContext: false) and zeroes atlas buffer
  field.dispose({ loseContext: false });
  assert.equal(stats.loseContextCalls, 0);
  assert.equal(canvas.atlasCanvases[0].width, 0);
  assert.equal(canvas.atlasCanvases[0].height, 0);
  assert.equal(canvas.listenerCount('webglcontextlost'), 0);
  assert.equal(canvas.listenerCount('webglcontextrestored'), 0);

  // Full destroy calls WEBGL_lose_context
  stats.failLinkNow = false;
  const field2 = ripple.createGlyphField(canvas, 16, 8, waves);
  field2.dispose({ loseContext: true });
  assert.equal(stats.loseContextCalls, 1);
});
