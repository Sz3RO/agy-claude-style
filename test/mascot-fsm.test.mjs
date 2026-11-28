import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import fsm from '../lib/mascot-fsm.cjs';
import crabAssets from '../lib/crab-assets.cjs';

const ROOT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');

test('crab-assets provides all 19 dual-layer pixel sprite sheets with matching PNG dimensions', () => {
  const required = [
    'idle', 'idle-look', 'idle-wave', 'idle-laptop',
    'thinking', 'typing', 'music', 'conducting', 'building',
    'error', 'happy', 'notification', 'compacting',
    'sleeping', 'waking', 'poke-left', 'poke-right', 'tickle', 'drag'
  ];
  assert.equal(Object.keys(crabAssets.CRAB_SHEETS).length, 19);
  for (const key of required) {
    const sheet = crabAssets.CRAB_SHEETS[key];
    const urls = crabAssets.CRAB_SHEET_URLS[key];
    assert.ok(sheet && sheet.frames > 0 && Array.isArray(sheet.box) && sheet.box.length === 4, `Valid sheet for ${key}`);
    assert.ok(urls?.body?.startsWith('data:image/png;base64,'), `Body sprite PNG for ${key}`);
    assert.ok(urls?.ink?.startsWith('data:image/png;base64,'), `Ink mask PNG for ${key}`);

    const cols = sheet.columns || 8;
    const rows = Math.ceil(sheet.frames / cols);
    const expW = (sheet.box[2] + crabAssets.CRAB_GUTTER * 2) * cols;
    const expH = (sheet.box[3] + crabAssets.CRAB_GUTTER * 2) * rows;
    const bodyBuf = Buffer.from(urls.body.split(',')[1], 'base64');
    const inkBuf = Buffer.from(urls.ink.split(',')[1], 'base64');
    assert.equal(bodyBuf.readUInt32BE(16), expW, `${key} body PNG width mismatch`);
    assert.equal(bodyBuf.readUInt32BE(20), expH, `${key} body PNG height mismatch`);
    assert.equal(inkBuf.readUInt32BE(16), expW, `${key} ink PNG width mismatch`);
    assert.equal(inkBuf.readUInt32BE(20), expH, `${key} ink PNG height mismatch`);
  }
});

test('levelFromActiveInfo enforces error > notification > thinking > typing > idle priority', () => {
  assert.equal(fsm.levelFromActiveInfo({ hasError: true, isThinking: true, isRunning: true }).state, 'error');
  assert.equal(fsm.levelFromActiveInfo({ needsAttention: true, isThinking: true, isRunning: true }).state, 'notification');
  assert.equal(fsm.levelFromActiveInfo({ isThinking: true, isRunning: true }).state, 'thinking');
  assert.equal(fsm.levelFromActiveInfo({ isRunning: true }).state, 'typing');
  assert.equal(fsm.levelFromActiveInfo({}).state, 'idle');
});

test('FSM handles sleeping -> waking -> idle, happy/error moments, and reaction priority', () => {
  const t0 = 100_000;
  const stage = fsm.freshStage(t0);
  const idle = fsm.levelFromActiveInfo({});
  const noExtras = { extrasAllowed: false, extras: [], random: () => 0.5 };

  // Idle initially
  assert.equal(fsm.decideStage(stage, t0, idle, noExtras).key, 'idle');

  // Sleeps after SLEEP_AFTER_MS
  const sleepy = fsm.decideStage(stage, t0 + fsm.SLEEP_AFTER_MS + 10, idle, noExtras);
  assert.equal(sleepy.key, 'sleeping');
  assert.equal(stage.asleep, true);

  // Waking up plays 'waking' once, then finishes back to idle
  const woke = fsm.wakeStage(stage, t0 + fsm.SLEEP_AFTER_MS + 500);
  assert.equal(woke, true);
  const wakingDecision = fsm.decideStage(stage, t0 + fsm.SLEEP_AFTER_MS + 500, idle, noExtras);
  assert.equal(wakingDecision.key, 'waking');
  assert.equal(wakingDecision.mode, 'once');

  fsm.finishStage(stage, 'waking', t0 + fsm.SLEEP_AFTER_MS + 1500, () => 0.5);
  assert.equal(stage.waking, false);
  assert.equal(fsm.decideStage(stage, t0 + fsm.SLEEP_AFTER_MS + 1500, idle, noExtras).key, 'idle');

  // Happy completion moment holds until expiry
  const t1 = t0 + 100_000;
  assert.equal(fsm.takeMoment(stage, 'happy', t1), true);
  assert.equal(fsm.decideStage(stage, t1 + 1000, idle, noExtras).key, 'happy');
  assert.equal(fsm.decideStage(stage, t1 + fsm.MOMENTS.happy.holdMs + 50, idle, noExtras).key, 'idle');

  // Reaction overrides thinking/error
  const errLevel = fsm.levelFromActiveInfo({ hasError: true });
  fsm.triggerReaction(stage, 'tickle', 'once', t1 + 6000);
  const react = fsm.decideStage(stage, t1 + 6000, errLevel, noExtras);
  assert.equal(react.key, 'tickle');
  assert.equal(react.priority, fsm.REACTION_PRIORITY);
  stage.reaction.fresh = false;
  fsm.finishStage(stage, 'tickle', t1 + 7000, () => 0.5);
  assert.equal(fsm.decideStage(stage, t1 + 7000, errLevel, noExtras).key, 'error');
});

test('triggerReaction clears waking so clicking a sleeping mascot does not replay waking afterward', () => {
  const t0 = 50_000;
  const stage = fsm.freshStage(t0);
  const idle = fsm.levelFromActiveInfo({});
  const noExtras = { extrasAllowed: false, extras: [], random: () => 0.5 };

  // Enter sleeping
  fsm.decideStage(stage, t0 + fsm.SLEEP_AFTER_MS + 10, idle, noExtras);
  assert.equal(stage.asleep, true);

  // Trigger click reaction directly on sleeping mascot
  const tClick = t0 + fsm.SLEEP_AFTER_MS + 100;
  fsm.triggerReaction(stage, 'poke-left', 'once', tClick);
  assert.equal(stage.asleep, false);
  assert.equal(stage.waking, false, 'triggerReaction must clear waking flag');

  const d1 = fsm.decideStage(stage, tClick, idle, noExtras);
  assert.equal(d1.key, 'poke-left');
  stage.reaction.fresh = false;
  fsm.finishStage(stage, 'poke-left', tClick + 800, () => 0.5);

  const d2 = fsm.decideStage(stage, tClick + 800, idle, noExtras);
  assert.equal(d2.key, 'idle', 'Must return to idle after poke-left rather than replaying waking');
});

test('nextDecisionAt schedules exact timed completion for once animations (reduced-motion safety)', () => {
  const t0 = 10_000;
  const stage = fsm.freshStage(t0);
  const idle = fsm.levelFromActiveInfo({});
  const playMs = key => (crabAssets.CRAB_SHEETS[key]?.frames || 10) * crabAssets.CRAB_FRAME_MS;

  fsm.triggerReaction(stage, 'poke-right', 'once', t0);
  const picked = fsm.decideStage(stage, t0, idle, { extrasAllowed: false, extras: [] });
  stage.reaction.fresh = false;
  stage.current = { key: picked.key, mode: picked.mode, priority: picked.priority, start: t0, done: false };

  const expectedEnd = t0 + playMs('poke-right');
  const nextAt = fsm.nextDecisionAt(stage, t0, false, playMs);
  assert.equal(nextAt, expectedEnd);

  // Complete on timer fire without frame loop
  stage.current.done = true;
  fsm.finishStage(stage, 'poke-right', expectedEnd, () => 0.5);
  const after = fsm.decideStage(stage, expectedEnd, idle, { extrasAllowed: false, extras: [] });
  assert.equal(after.key, 'idle');
});

test('cellSize and frameOffset compute exact integer pixel-aligned transforms across integer scales', () => {
  const sheet = crabAssets.CRAB_SHEETS.idle;
  const [cw, ch] = fsm.cellSize(sheet, crabAssets.CRAB_GUTTER);
  assert.equal(cw, sheet.box[2] + 2);
  assert.equal(ch, sheet.box[3] + 2);
  assert.equal(fsm.frameOffset(sheet, 0, 1, 2), 'translate3d(-2px, -2px, 0)');
  assert.equal(fsm.frameOffset(sheet, 1, 1, 2), `translate3d(${-(cw + 1) * 2}px, -2px, 0)`);
  assert.equal(fsm.frameOffset(sheet, 8, 1, 2), `translate3d(-2px, ${-(ch + 1) * 2}px, 0)`);

  for (const scale of [1, 2, 3]) {
    for (const [key, s] of Object.entries(crabAssets.CRAB_SHEETS)) {
      const tr = fsm.frameOffset(s, Math.min(3, s.frames - 1), crabAssets.CRAB_GUTTER, scale);
      assert.match(tr, /^translate3d\(-?\d+px, -?\d+px, 0\)$/, `${key}@${scale}x must be integer px: ${tr}`);
    }
  }
});

test('fx-client.js wires integer scales, reduced-motion timer, MO filter, and fallback canvas', () => {
  const pkgVersion = JSON.parse(readFileSync(join(ROOT_DIR, 'package.json'), 'utf8')).version;
  const src = readFileSync(join(ROOT_DIR, 'lib', 'fx-client.js'), 'utf8');
  assert.ok(src.includes(`const FX_VERSION = '${pkgVersion}';`), `FX_VERSION must match package.json (${pkgVersion})`);
  assert.match(src, /CRAB_SCALES\s*=\s*\{\s*sm:\s*1,\s*md:\s*2,\s*lg:\s*3\s*\}/);
  assert.match(src, /nextDecisionAt/);
  assert.match(src, /isPluginOwnNode/);
  assert.match(src, /onFallbackCanvas/);
  assert.match(src, /loseContext:\s*true/);
  assert.match(src, /loseContext:\s*false/);
  assert.match(src, /pointercancel/);
  assert.match(src, /aria-expanded/);
  assert.match(src, /mascotTucked/);
  assert.match(src, /rippleError/);
});
