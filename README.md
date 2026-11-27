# agy-claude-style

Claude Code Desktop theme, Vietnamese-safe typography, and GPU-composited **Glides along** composer caret motion plugin for **Antigravity 2.0**.

## Features
- **4 Theme Presets:**
  - `Claude Warm Dark` (Warm Charcoal `#262624` + Terracotta `#D97757`)
  - `Claude Warm Light` (Warm Parchment `#FAF9F5` + Clay `#C15F3C`, with full `--shell`/`--glass`/body-class polarity sync)
  - `Claude Midnight` (Obsidian `#161615` + Ember `#E07D5C`)
  - `Native Antigravity` (keep native colors, use Gliding Caret only)
- **GPU-Composited `Glides along` Composer Caret:**
  - Ported from `dsh-claude-style`'s compositor-thread `transition: transform 80ms ease` model (`requestAnimationFrame` measurement, `position: absolute` anchored inside the composer host, crisp `1000ms step-end` blink reset without interrupting glide transitions).
  - Handles `contenteditable` rich composers (read-only measurement without mutating Lexical/React DOM), `<textarea>` fields, IME composition, and automatic native fallback on text selection.
  - Configurable duration (`35–160ms`), easing (`Standard`, `Glide`, `Settle`), width, custom color, and terracotta glow (enabled by default).
- **Typography Presets (Default: `JetBrains NF`):**
  - `JetBrains NF` (default — `JetBrainsMono Nerd Font` with `Segoe UI Variable` / `Noto Sans` fallback)
  - `Claude` (local Claude Desktop `AnthropicSans` / `AnthropicSerif` / `AnthropicMono` loaded via `FontFace` API)
  - `Claude+JB` (Claude Desktop prose + `JetBrainsMono Nerd Font` code)
  - `Native` (Antigravity default fonts)
- **Live Sidecar Panel & Auto-Reload:**
  - Built-in control panel (`SIDECAR_UI_ENTRYPOINT_AUX_PANE`) with theme swatches, toggles, segmented controls, live caret playground, and custom CSS hot-reload.
  - Non-invasive CDP injection — never modifies `app.asar`.

## Installation
1. Clone this repository into your global Antigravity plugins directory:
   ```bash
   git clone https://github.com/Sz3RO/agy-claude-style.git ~/.gemini/config/plugins/agy-claude-style
   ```
2. Ensure Antigravity 2.0 is running with its local CDP debug port (`--remote-debugging-port=0`, automatically enabled if `agy-powertools` is installed).
3. All fonts (`JetBrainsMonoNerdFont` Regular/Bold/Italic + Claude Desktop `Anthropic*` variable `.woff2`) are bundled directly in `assets/fonts/` and loaded via relative plugin paths (`FontFace` API) — no OS font installation required on Windows, macOS, or Linux. (To re-extract updated Claude Desktop fonts locally on Windows/macOS, run `node scripts/extract-claude-fonts.mjs`.)
4. Open the **Claude Style** panel in Antigravity's auxiliary pane to customize presets, caret motion, and custom CSS.

## Credits
- GPU `Glides along` caret architecture inspired by [Nwflower/dsh-claude-style](https://github.com/Nwflower/dsh-claude-style).
- Non-invasive Antigravity 2.0 Sidecar + CDP pattern inspired by [WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools).
