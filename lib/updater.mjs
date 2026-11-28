import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { pluginDataDir } from './paths.mjs';

const execFileAsync = promisify(execFile);

export const DEFAULT_REPO = 'Sz3RO/agy-claude-style';
export const DEFAULT_BRANCH = 'main';
export const CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 hours

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

export function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const m = SEMVER_RE.exec(raw.trim());
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] || ''
  };
}

export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;
  if (pa.prerelease === pb.prerelease) return 0;
  if (!pa.prerelease) return 1; // stable > prerelease
  if (!pb.prerelease) return -1;
  return pa.prerelease > pb.prerelease ? 1 : -1;
}

export function shouldNotifyUpdate(updateState, settings) {
  if (!updateState || !updateState.updateAvailable || !updateState.latestVersion) return false;
  if (settings && settings.enabled === false) return false;
  if (settings?.dismissedUpdateVersion && settings.dismissedUpdateVersion === updateState.latestVersion) {
    return false;
  }
  return true;
}

export async function fetchLatestRemoteVersion({
  repo = DEFAULT_REPO,
  branch = DEFAULT_BRANCH,
  fetchImpl = globalThis.fetch
} = {}) {
  const rawUrl = `https://raw.githubusercontent.com/${repo}/${branch}/package.json`;
  const repoUrl = `https://github.com/${repo}`;
  try {
    const res = await fetchImpl(rawUrl, {
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const pkg = await res.json();
      if (typeof pkg?.version === 'string' && parseSemver(pkg.version)) {
        return {
          latestVersion: pkg.version.trim().replace(/^v/, ''),
          releaseUrl: `${repoUrl}/commits/${branch}`,
          source: 'raw-package'
        };
      }
    }
  } catch {}

  const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
  const res = await fetchImpl(apiUrl, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'agy-claude-style-updater' },
    signal: AbortSignal.timeout(6000)
  });
  if (!res.ok) {
    throw new Error(`Update check HTTP ${res.status}`);
  }
  const rel = await res.json();
  const tag = String(rel?.tag_name || '').trim().replace(/^v/, '');
  if (!parseSemver(tag)) {
    throw new Error('Remote release version could not be parsed');
  }
  return {
    latestVersion: tag,
    releaseUrl: typeof rel?.html_url === 'string' && rel.html_url ? rel.html_url : `${repoUrl}/releases`,
    source: 'github-release'
  };
}

export function createUpdater({
  rootDir,
  currentVersion,
  repo = DEFAULT_REPO,
  branch = DEFAULT_BRANCH,
  dataDir = pluginDataDir(),
  settingsStore,
  fetchImpl = globalThis.fetch,
  execFileImpl = execFileAsync,
  existsFn = existsSync,
  nowFn = () => Date.now(),
  onStateChange
} = {}) {
  const statePath = join(dataDir, 'update-state.json');
  const isGitRepo = Boolean(rootDir && existsFn(join(rootDir, '.git')));
  let checking = false;
  let updating = false;

  let state = {
    currentVersion: String(currentVersion || '0.0.0'),
    latestVersion: '',
    updateAvailable: false,
    canAutoUpdate: isGitRepo,
    releaseUrl: `https://github.com/${repo}`,
    checkedAt: 0,
    checking: false,
    updating: false,
    lastError: '',
    lastUpdateResult: ''
  };

  // Restore persisted cache (only if still relevant for currentVersion)
  try {
    if (existsFn(statePath)) {
      const saved = JSON.parse(readFileSync(statePath, 'utf8'));
      if (saved && typeof saved === 'object' && typeof saved.latestVersion === 'string' && parseSemver(saved.latestVersion)) {
        state.latestVersion = saved.latestVersion;
        state.checkedAt = Number(saved.checkedAt) || 0;
        state.releaseUrl = typeof saved.releaseUrl === 'string' && saved.releaseUrl ? saved.releaseUrl : state.releaseUrl;
        state.updateAvailable = compareSemver(state.latestVersion, state.currentVersion) > 0;
      }
    }
  } catch {}

  function persistCache() {
    try {
      mkdirSync(dataDir, { recursive: true });
      const tmp = `${statePath}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify({
        latestVersion: state.latestVersion,
        releaseUrl: state.releaseUrl,
        checkedAt: state.checkedAt
      }, null, 2), 'utf8');
      renameSync(tmp, statePath);
    } catch {}
  }

  function snapshot() {
    const s = settingsStore?.get?.();
    const notify = shouldNotifyUpdate(state, s);
    return {
      ...state,
      checking,
      updating,
      shouldNotify: notify
    };
  }

  function emitChange() {
    if (typeof onStateChange === 'function') {
      try { onStateChange(snapshot()); } catch {}
    }
  }

  async function checkNow({ force = false } = {}) {
    const curSettings = settingsStore?.get?.();
    if (!force && curSettings && curSettings.autoCheckUpdates === false) {
      return snapshot();
    }
    const now = nowFn();
    if (!force && state.checkedAt > 0 && (now - state.checkedAt) < CHECK_COOLDOWN_MS) {
      return snapshot();
    }
    if (checking) return snapshot();

    checking = true;
    state.lastError = '';
    try {
      const remote = await fetchLatestRemoteVersion({ repo, branch, fetchImpl });
      state.latestVersion = remote.latestVersion;
      state.releaseUrl = remote.releaseUrl;
      state.checkedAt = nowFn();
      state.updateAvailable = compareSemver(remote.latestVersion, state.currentVersion) > 0;
      state.lastError = '';
      persistCache();
    } catch (err) {
      state.lastError = err?.message || String(err);
    } finally {
      checking = false;
    }
    emitChange();
    return snapshot();
  }

  async function applyUpdate() {
    if (updating) {
      return { ok: false, updated: false, message: 'Đang cập nhật, vui lòng chờ…', state: snapshot() };
    }
    if (!isGitRepo || !rootDir) {
      return {
        ok: false,
        updated: false,
        message: 'Thư mục cài đặt không phải git clone — hãy tải bản mới từ GitHub.',
        state: snapshot()
      };
    }

    updating = true;
    state.lastError = '';
    state.lastUpdateResult = '';
    emitChange();

    try {
      const gitOpts = { cwd: rootDir, timeout: 25000, windowsHide: true };
      const st = await execFileImpl('git', ['status', '--porcelain'], gitOpts);
      const dirty = String(st?.stdout || '').trim();
      if (dirty) {
        const msg = 'Thư mục plugin đang có thay đổi local chưa commit — hãy commit hoặc stash trước khi tự cập nhật.';
        state.lastError = msg;
        return { ok: false, updated: false, message: msg, state: snapshot() };
      }

      const beforeRes = await execFileImpl('git', ['rev-parse', 'HEAD'], gitOpts);
      const beforeSha = String(beforeRes?.stdout || '').trim();

      await execFileImpl('git', ['fetch', 'origin', branch], gitOpts);
      await execFileImpl('git', ['pull', '--ff-only', 'origin', branch], gitOpts);

      const afterRes = await execFileImpl('git', ['rev-parse', 'HEAD'], gitOpts);
      const afterSha = String(afterRes?.stdout || '').trim();

      let nextVersion = state.currentVersion;
      try {
        const pkg = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));
        if (typeof pkg?.version === 'string' && parseSemver(pkg.version)) {
          nextVersion = pkg.version.trim();
        }
      } catch {}

      const updated = Boolean(afterSha && beforeSha && afterSha !== beforeSha) || compareSemver(nextVersion, state.currentVersion) > 0;
      state.currentVersion = nextVersion;
      if (state.latestVersion) {
        state.updateAvailable = compareSemver(state.latestVersion, nextVersion) > 0;
      } else {
        state.updateAvailable = false;
      }
      state.lastError = '';
      state.lastUpdateResult = updated
        ? `Đã cập nhật lên v${nextVersion} — đang khởi động lại sidecar…`
        : `Đã ở phiên bản mới nhất (v${nextVersion}).`;

      return {
        ok: true,
        updated,
        newVersion: nextVersion,
        message: state.lastUpdateResult,
        state: snapshot()
      };
    } catch (err) {
      const detail = String(err?.stderr || err?.message || err).trim().split(/\r?\n/)[0];
      const msg = `Cập nhật thất bại: ${detail}`;
      state.lastError = msg;
      return { ok: false, updated: false, message: msg, state: snapshot() };
    } finally {
      updating = false;
      emitChange();
    }
  }

  return {
    getState: snapshot,
    checkNow,
    applyUpdate
  };
}
