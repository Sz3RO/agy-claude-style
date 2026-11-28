# agy-claude-style

**Native Antigravity 2.0 Sidecar Plugin** — Optical Claude / Prism / Aurora themes, Auto OS Light/Dark sync, 1-click Scene Presets, GPU-composited `Glides along` composer caret, 19-state pixel mascot (`Clawd` / `Cat` / `Stack`), WebGL2 2D wave Character-Matrix Ripple Sea, and bundled offline `JetBrainsMono Nerd Font` (SIL OFL 1.1) with optional local Claude Desktop variable font extraction.

Zero npm runtime dependencies · Non-invasive CDP live injection (never patches `app.asar`) · Cleanly coexists with `agy-powertools` · MIT License.

---

## Highlights (`v2.3.0`)

- **Auto-Update & Old-Version Reminder**:
  - Periodically checks GitHub (`raw.githubusercontent.com` with Releases fallback, 6-hour cache, delayed 8s after boot so cold-start paint stays instant) and notifies users running an older version via both the Sidecar Panel banner and a dismissible in-app toast / Top-Bar badge.
  - One-click **Update Now** safely runs `git pull --ff-only` (only when the working tree is clean, preserving local settings and optional Claude Desktop fonts) and auto-restarts the sidecar.

- **Compact Conversation Bottom Space**:
  - Trims Antigravity's native excessive `min-height: calc(75cqh - 50px)` spacer below the last turn to a clean `48px` bottom padding (toggleable in settings).

- **Fast-Paint Startup (`120ms` burst-poll + deferred font upload)**:
  - Injects the lightweight theme stylesheet immediately upon CDP attach in parallel with page setup, while uploading offline fonts in the background so cold-start theme flash is minimized without modifying `app.asar`.

- **9 Curated Themes + Auto Follow OS Light/Dark**:
  - Dark: `Claude Warm Dark` (default), `Claude Midnight`, `Prism Obsidian`, `Aurora Gemini`, `Aurora Emerald`, `Aurora Amethyst`.
  - Light: `Claude Warm Light`, `Prism Crystal`.
  - Native: `Native Antigravity` (keeps host colors while running Caret & FX).
  - **Auto Follow OS Light/Dark**: pairs your favorite dark preset and light preset and switches live when Windows / macOS / Linux toggles system appearance.
- **3 Scene Presets (1-Click)**:
  - **Full Visuals**: Optical Glassmorphism + Damped-Spring Choreography + 2D Ripple Sea + Pixel Mascot + Caret Glow.
  - **Deep Focus**: Clean matte canvas + Spring Choreography + GPU Gliding Caret (no ripple/mascot distractions).
  - **Silent Eco**: Minimal GPU/battery overhead (disables glass, springs, ripple, mascot, and caret glow).
- **2D Wave PDE + Fractal Noise Character-Matrix Ripple Sea**:
  - True 2D wave equation solver (`WAVE_STEP = 1/600`) with turbulent speed field, absorbing borders, drifting character clouds, and WebGL2 GPU shader (with Canvas 2D fallback).
  - **Smart 0% Idle CPU**: Ambient character clouds run on the Home / empty screen; inside active conversations, ambient rendering freezes and the RAF loop stops completely as soon as click ripples settle or while scrolling chat.
- **19-Animation Pixel Mascot (`Clawd` / `Cat` / `Stack`)**:
  - Dual-layer `body` + `ink` pixel sprite sheets with priority finite state machine: `idle`, `idle-look`, `idle-wave`, `idle-laptop`, `thinking`, `typing`, `notification` (when waiting on Q&A / permission card), `error`, `happy` (on turn completion), `sleeping` (after 60s idle), and `waking`.
  - Interactive: click left/right (`poke-left` / `poke-right`), double-click (`tickle`), right-click (wave), drag-and-drop spring throw, 5× rapid click Rainbow Prism Easter egg, and automatic tuck-away when slash-command menus or takeover cards open.
- **GPU-Composited `Glides along` Composer Caret**:
  - Ported from `dsh-claude-style`'s compositor model (`transition: transform 80ms ease; will-change: transform`, blink-only animation reset via `getAnimations()`, IME-safe, configurable speed/easing/width/glow).
- **Antigravity 2.30+ UI Polish & GPU Safety**:
  - Covers `.agy-aux-tab`, `.agy-sidebar-row[data-selected="true"]`, `.agy-row-actions`, `[data-testid="interaction-takeover-card"]` (`ask_question` / permission cards), `[data-testid="side-question-panel"]`, and unified `.md-code-surface` code blocks without double outer borders.
  - Explicitly disables `backdrop-filter` on `.xterm`, `[data-testid="bottom-terminal-panel"]`, and `[data-testid="terminal-tab-surface"]` to prevent terminal GPU lag, and preserves `.browser-hole-ancestor` transparency for embedded browser tabs.
- **Offline Fonts (SIL OFL 1.1 Bundled + Optional Local Claude Fonts)**:
  - Bundles `JetBrainsMonoNerdFont` (`Regular`, `Bold`, `Italic`, licensed under SIL OFL 1.1 — see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)) in `assets/fonts/`, loaded via relative plugin paths + `FontFace` API so it renders identically on fresh Windows / macOS / Linux setups without installing OS fonts.
  - Proprietary Claude Desktop variable fonts (`assets/fonts/Anthropic*.woff2`) are **not** redistributed in this repository; users with Claude Desktop installed locally can optionally extract them for personal local use with `node scripts/extract-claude-fonts.mjs`.

---

## Installation

### 1. Install into Antigravity 2.0 Plugins Directory

Clone this repository directly into your Antigravity plugins folder:

```bash
# Windows (PowerShell)
git clone https://github.com/Sz3RO/agy-claude-style.git "$HOME\.gemini\config\plugins\agy-claude-style"

# macOS / Linux
git clone https://github.com/Sz3RO/agy-claude-style.git "$HOME/.gemini/config/plugins/agy-claude-style"
```

Then enable **Claude Style & Gliding Caret** in **Customizations → Plugins** (or `agy plugin enable agy-claude-style`), and open **Claude Style** from the right Auxiliary Pane **`+`** menu.

### 2. Optional: Extract Local Claude Desktop Fonts

If you have Claude Desktop installed and want to enable the `Claude` / `Claude + JetBrainsMono` font presets locally:

```bash
cd ~/.gemini/config/plugins/agy-claude-style
node scripts/extract-claude-fonts.mjs
```

### 3. Standalone CDP Setup (for users WITHOUT `agy-powertools`)

Antigravity needs its local Chrome DevTools Protocol port enabled (`--remote-debugging-port`) so the sidecar can inject styles and FX without modifying application files. If you already run `agy-powertools`, CDP is enabled automatically.

If you do **not** use `agy-powertools`, run the built-in CDP Doctor script:

```bash
cd ~/.gemini/config/plugins/agy-claude-style

# Show CLI usage and all available flags
node scripts/cdp-doctor.mjs --help

# Check whether Antigravity's CDP port is active and reachable (exit 0 if ready, 2 if unreachable)
node scripts/cdp-doctor.mjs check
node scripts/cdp-doctor.mjs check --json

# Print the exact launch command for your OS
node scripts/cdp-doctor.mjs launch-cmd --port 9222

# Windows only: preview adding --remote-debugging-port to Desktop / Start Menu shortcuts
node scripts/cdp-doctor.mjs patch-shortcut --port 9222
# Apply shortcut change once preview looks right:
node scripts/cdp-doctor.mjs patch-shortcut --port 9222 --apply

# Preview (or add --confirm to execute) launching Antigravity with remote debugging enabled
node scripts/cdp-doctor.mjs launch --port 9222
node scripts/cdp-doctor.mjs launch --port 9222 --confirm
```

---

## Development & Automated Tests

Requires **Node.js >= 22** (zero external npm packages needed):

```bash
npm test
npm run cdp:check
```

The sidecar (`sidecars/theme/main.mjs`) watches plugin source file timestamps and exits cleanly when files change so Antigravity's `restart_policy: "always"` automatically respawns it with fresh modules. The Aux Pane UI also auto-reloads whenever the sidecar version updates.

---

## Project Layout

```text
agy-claude-style/
├── .github/workflows/ci.yml       # Ubuntu + Windows Node 22 CI workflow
├── .gitattributes                 # Consistent LF line endings & binary font rules
├── .gitignore                     # Ignores node_modules and locally extracted Anthropic fonts
├── plugin.json                    # Antigravity 2.0 plugin manifest
├── package.json                   # Package metadata, engines (>=22) & node --test scripts
├── LICENSE                        # MIT License
├── THIRD_PARTY_NOTICES.md         # SIL OFL 1.1 & third-party MIT notices
├── assets/
│   ├── logo.svg                   # Plugin icon
│   └── fonts/                     # Bundled JetBrainsMono NF (SIL OFL 1.1); optional local Claude fonts
├── lib/
│   ├── paths.mjs                  # Cross-platform DevToolsActivePort & plugin_data paths
│   ├── fonts.mjs                  # Relative offline font registry & FontFace loader helpers
│   ├── settings.mjs               # Atomic settings store, Auto OS Light/Dark, Scene Presets
│   ├── theme-css.mjs              # Theme palettes, Antigravity 2.30+ CSS, terminal & hole guards
│   ├── crab-assets.cjs            # 19 dual-layer pixel crab sprite sheets (MIT)
│   ├── ripple-engine.cjs          # 2D wave PDE + fractal-noise WebGL2/2D ripple engine (MIT)
│   ├── mascot-fsm.cjs             # Priority finite state machine for pixel mascot (MIT)
│   ├── caret-client.js            # GPU Glides-along caret + OS color-scheme watcher
│   ├── fx-client.js               # Top-bar switcher, 19-state mascot, 2D ripple, code collapse
│   ├── cdp-host.mjs               # Non-invasive CDP target attach & live push bridge
│   └── sidecar-ui.mjs             # Auxiliary Pane settings web UI
├── sidecars/theme/
│   ├── sidecar.json               # Sidecar entrypoint config
│   └── main.mjs                   # Sidecar daemon + hot-restart watcher
├── scripts/
│   ├── cdp-doctor.mjs             # Standalone cross-platform CDP diagnostic & launcher CLI
│   └── extract-claude-fonts.mjs   # Opt-in helper to extract local Claude Desktop variable fonts
└── test/                          # Automated node:test suites (zero external deps)
```

---

## Credits & License

Licensed under the [MIT License](./LICENSE). Full third-party copyright notices and license texts (including SIL OFL 1.1 for bundled JetBrainsMono Nerd Font and MIT notices for adapted modules) are provided in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

Special thanks to the open-source projects whose work inspired and informed parts of this plugin:
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) & [Nerd Fonts](https://github.com/ryanoasis/nerd-fonts) (SIL OFL 1.1 / MIT) — Bundled `JetBrainsMonoNerdFont` offline font family.
- [Nwflower/dsh-claude-style](https://github.com/Nwflower/dsh-claude-style) — GPU `Glides along` composer caret architecture, Claude warm aesthetic, and original pixel crab sprite lineage.
- [0DNANCY/agy-claude-style](https://github.com/0DNANCY/agy-claude-style) (MIT) — 2D wave PDE character-matrix ripple algorithm (`ripple-core.js`), mascot priority FSM (`mascot-core.js`), and dual-layer pixel crab sheets (`crab-assets.js`).
- [MCRYII/antigravity-custom-themes](https://github.com/MCRYII/antigravity-custom-themes) (MIT) — Antigravity 2.30+ DOM & terminal GPU-performance insights.
