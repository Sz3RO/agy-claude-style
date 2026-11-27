import { homedir } from 'node:os';
import { join, win32, posix } from 'node:path';

export function antigravityUserDataDir({
  platform = process.platform,
  env = process.env,
  home = homedir()
} = {}) {
  if (env.ANTIGRAVITY_USER_DATA_DIR) return env.ANTIGRAVITY_USER_DATA_DIR;
  if (platform === 'win32') {
    return win32.join(env.APPDATA || win32.join(home, 'AppData', 'Roaming'), 'Antigravity');
  }
  if (platform === 'darwin') {
    return posix.join(home, 'Library', 'Application Support', 'Antigravity');
  }
  return posix.join(env.XDG_CONFIG_HOME || posix.join(home, '.config'), 'Antigravity');
}

export function devToolsPortFile(options = {}) {
  const env = options.env || process.env;
  if (options.portFile) return options.portFile;
  if (env.ANTIGRAVITY_CDP_PORT_FILE) return env.ANTIGRAVITY_CDP_PORT_FILE;
  if (env.AGY_BROWSER_ACTIVE_PORT_FILE) return env.AGY_BROWSER_ACTIVE_PORT_FILE;
  const p = (options.platform || process.platform) === 'win32' ? win32 : posix;
  return p.join(antigravityUserDataDir(options), 'DevToolsActivePort');
}

export function pluginDataDir(home = homedir()) {
  return join(home, '.gemini', 'antigravity', 'plugin_data', 'agy-claude-style');
}
