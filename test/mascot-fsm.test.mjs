import test from 'node:test';
import assert from 'node:assert/strict';
import fsm from '../lib/mascot-fsm.cjs';
import crabAssets from '../lib/crab-assets.cjs';

test('crab-assets provides all 19 dual-layer pixel sprite sheets', () => {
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

test('cellSize and frameOffset compute exact pixel-aligned transforms across scales', () => {
  const sheet = crabAssets.CRAB_SHEETS.idle;
  const [cw, ch] = fsm.cellSize(sheet, crabAssets.CRAB_GUTTER);
  assert.equal(cw, sheet.box[2] + 2);
  assert.equal(ch, sheet.box[3] + 2);
  assert.equal(fsm.frameOffset(sheet, 0, 1, 2), 'translate3d(-2px, -2px, 0)');
  assert.equal(fsm.frameOffset(sheet, 1, 1, 2), `translate3d(${-(cw + 1) * 2}px, -2px, 0)`);
  assert.equal(fsm.frameOffset(sheet, 8, 1, 2), `translate3d(-2px, ${-(ch + 1) * 2}px, 0)`);
});
