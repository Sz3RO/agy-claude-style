// Priority Finite State Machine for Pixel Mascot Companion.
// Adapted from 0DNANCY/agy-claude-style mascot-core.js (MIT License).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.__agyCsMascotFsm = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const MIN_SHOW_MS = 1000;
  const SLEEP_AFTER_MS = 60000;
  const EXTRA_MIN_MS = 18000;
  const EXTRA_SPAN_MS = 20000;
  const REACTION_PRIORITY = 10;
  const CRAB_EXTRAS = Object.freeze(['idle-look', 'idle-wave', 'idle-laptop']);

  const MOMENTS = Object.freeze({
    error: Object.freeze({ state: 'error', animation: 'error', priority: 8, holdMs: 4800 }),
    happy: Object.freeze({ state: 'happy', animation: 'happy', priority: 5, holdMs: 4500 }),
    attention: Object.freeze({ state: 'attention', animation: 'notification', priority: 6, holdMs: 5000 })
  });

  function freshStage(now = Date.now()) {
    return {
      sessionId: null,
      level: { state: 'idle', animation: 'idle', priority: 1 },
      moment: null,
      queued: null,
      reaction: null,
      extra: null,
      waking: false,
      asleep: false,
      quietSince: now,
      nextExtraAt: 0,
      current: null,
      clicks: []
    };
  }

  function startMoment(stage, name, now) {
    const next = MOMENTS[name];
    stage.moment = {
      state: next.state,
      animation: next.animation,
      priority: next.priority,
      until: now + next.holdMs
    };
  }

  function takeMoment(stage, name, now) {
    if (!MOMENTS[name]) return false;
    if (stage.moment !== null && now < stage.moment.until && stage.moment.priority > MOMENTS[name].priority) {
      stage.queued = name;
      return false;
    }
    startMoment(stage, name, now);
    return true;
  }

  function wakeStage(stage, now) {
    stage.quietSince = now;
    if (stage.asleep) {
      stage.asleep = false;
      stage.waking = true;
      stage.extra = null;
      return true;
    }
    return false;
  }

  function triggerReaction(stage, key, mode = 'once', now = Date.now()) {
    wakeStage(stage, now);
    stage.waking = false;
    stage.extra = null;
    stage.reaction = { key, mode, fresh: true };
  }

  function clearReaction(stage, key) {
    if (stage.reaction && (!key || stage.reaction.key === key)) {
      stage.reaction = null;
    }
  }

  function levelFromActiveInfo(info) {
    if (!info) return { state: 'idle', animation: 'idle', priority: 1 };
    if (info.hasError) return { state: 'error', animation: 'error', priority: 8 };
    if (info.needsAttention) return { state: 'notification', animation: 'notification', priority: 7 };
    if (info.isThinking) return { state: 'thinking', animation: 'thinking', priority: 6 };
    if (info.isRunning) return { state: 'typing', animation: 'typing', priority: 5 };
    return { state: 'idle', animation: 'idle', priority: 1 };
  }

  function decideStage(stage, now, level, around = { extrasAllowed: true, extras: CRAB_EXTRAS, random: Math.random }) {
    if (stage.moment !== null && now >= stage.moment.until) {
      stage.moment = null;
      if (stage.queued !== null) startMoment(stage, stage.queued, now);
      stage.queued = null;
    }
    if (stage.reaction !== null) {
      return { key: stage.reaction.key, mode: stage.reaction.mode, priority: REACTION_PRIORITY };
    }
    const held = stage.moment;
    const pick = held !== null && held.priority >= level.priority ? held : level;
    if (pick.state !== 'idle') {
      if (stage.asleep) {
        stage.asleep = false;
        stage.waking = false;
      }
      stage.extra = null;
      stage.nextExtraAt = 0;
      stage.quietSince = now;
      return { key: pick.animation, mode: 'loop', priority: pick.priority };
    }
    if (!stage.asleep && !stage.waking && now - stage.quietSince >= SLEEP_AFTER_MS) {
      stage.asleep = true;
      stage.extra = null;
    }
    if (stage.asleep) return { key: 'sleeping', mode: 'loop', priority: 1 };
    if (stage.waking) return { key: 'waking', mode: 'once', priority: 2 };
    if (stage.extra === null && around.extrasAllowed && Array.isArray(around.extras) && around.extras.length > 0) {
      const rnd = typeof around.random === 'function' ? around.random : Math.random;
      if (stage.nextExtraAt === 0) {
        stage.nextExtraAt = now + EXTRA_MIN_MS + rnd() * EXTRA_SPAN_MS;
      } else if (now >= stage.nextExtraAt) {
        stage.extra = around.extras[Math.floor(rnd() * around.extras.length)];
      }
    }
    if (stage.extra !== null) return { key: stage.extra, mode: 'once', priority: 1 };
    return { key: 'idle', mode: 'loop', priority: 1 };
  }

  function finishStage(stage, key, now, random = Math.random) {
    if (stage.reaction !== null && stage.reaction.key === key && !stage.reaction.fresh) {
      stage.reaction = null;
    }
    if (stage.extra === key) {
      stage.extra = null;
      stage.nextExtraAt = now + EXTRA_MIN_MS + random() * EXTRA_SPAN_MS;
    }
    if (key === 'waking') {
      stage.waking = false;
      stage.quietSince = now;
    }
  }

  function switchSettles(stage, next, now) {
    const current = stage.current;
    return (
      current === null ||
      current.mode !== 'loop' ||
      current.priority === REACTION_PRIORITY ||
      next.priority > current.priority ||
      now - current.start >= MIN_SHOW_MS
    );
  }

  function nextDecisionAt(stage, now, waitSettle, playMs) {
    let at = Infinity;
    if (stage.moment !== null) at = Math.min(at, stage.moment.until);
    if (waitSettle && stage.current !== null) at = Math.min(at, stage.current.start + MIN_SHOW_MS);
    if (stage.current !== null && stage.current.mode === 'once' && stage.current.done !== true) {
      at = Math.min(at, stage.current.start + playMs(stage.current.key));
    }
    if (!stage.asleep && !stage.waking && stage.level !== null && stage.level.state === 'idle') {
      at = Math.min(at, stage.quietSince + SLEEP_AFTER_MS);
    }
    if (stage.extra === null && stage.nextExtraAt > now) at = Math.min(at, stage.nextExtraAt);
    return at;
  }

  function cellSize(sheet, gutter) {
    return [sheet.box[2] + gutter * 2, sheet.box[3] + gutter * 2];
  }

  function frameOffset(sheet, frame, gutter, scale = 2) {
    const [cw, ch] = cellSize(sheet, gutter);
    const cols = sheet.columns || 8;
    const x = -((frame % cols) * cw + gutter) * scale;
    const y = -(Math.floor(frame / cols) * ch + gutter) * scale;
    return `translate3d(${x}px, ${y}px, 0)`;
  }

  return {
    MIN_SHOW_MS,
    SLEEP_AFTER_MS,
    EXTRA_MIN_MS,
    EXTRA_SPAN_MS,
    REACTION_PRIORITY,
    CRAB_EXTRAS,
    MOMENTS,
    freshStage,
    takeMoment,
    wakeStage,
    triggerReaction,
    clearReaction,
    levelFromActiveInfo,
    decideStage,
    finishStage,
    switchSettles,
    nextDecisionAt,
    cellSize,
    frameOffset
  };
});
