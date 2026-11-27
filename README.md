# agy-claude-style

Optical UI themes (Claude, Prism & Aurora Glass), damped-spring choreography, GPU-composited **Glides along** composer caret, interactive pixel mascots, character-matrix ripple sea, and bundled **JetBrainsMono Nerd Font + Claude Desktop** fonts for **Antigravity 2.0**.

Designed as a **zero-dependency Native Sidecar Plugin** that coexists cleanly with `agy-powertools` and preserves Antigravity's `.browser-hole-ancestor` embedded browser transparency.

## Features
- **9 Curated Themes (Dark, Light, Optical & Aurora Glass):**
  - `Claude Warm Dark` (`#262624` + Terracotta `#D97757`)
  - `Claude Warm Light` (`#FAF9F5` + Clay `#C15F3C`)
  - `Claude Midnight` (`#161615` + Ember `#E07D5C`)
  - `Prism Obsidian` (`#0E0E11` + Optical Blue `#4F8BFF`)
  - `Prism Crystal` (`#F4F7FB` + Sapphire `#2563EB`)
  - `Aurora Gemini`, `Aurora Emerald`, `Aurora Amethyst` (frosted aurora glass variants)
  - `Native Antigravity` (keep native colors, run FX & Gliding Caret only)
- **Optical Glassmorphism & Damped-Spring Choreography:**
  - Frosted glass composer/popovers with subtle specular top highlights and soft aurora canvas glow.
  - Damped-spring message entrances, sidebar hover nudge, and tactile button micro-bounce (respects `prefers-reduced-motion`).
- **Top-Bar Quick Theme Capsule:**
  - Compact glass switcher in the top-right header to flip themes and FX on the fly (synced bidirectionally to `settings.json` over CDP `Runtime.addBinding`).
- **Interactive Pixel Mascots (`Clawd`, `Prism Cat`, `Mini Stack`):**
  - Perched cleanly above the composer; blinks, patrols, hops while typing, shows coding sparks when the agent is working, sleeps (`zzZ`) when idle, and triggers a **Rainbow Prism** Easter egg on 5 rapid clicks. Pauses automatically when hidden (0% CPU).
- **Character-Matrix Ripple Sea:**
  - Subtle symbol ripples radiating from clicks on empty chat canvas (0% idle CPU; auto-hides when embedded browser panes are active).
- **Long Code Block Auto-Collapse:**
  - Collapses `<pre>` blocks taller than `440px` with a sticky expand/collapse pill showing line count.
- **GPU-Composited `Glides along` Composer Caret:**
  - Compositor-thread `transition: transform 80ms ease` with configurable duration (`35–160ms`), easing (`Standard`, `Glide`, `Settle`), width, color, and terracotta glow (enabled by default).
- **Bundled Self-Contained Fonts (Default: `JetBrains NF`):**
  - Bundles `JetBrainsMonoNerdFont` (`Regular`, `Bold`, `Italic`) and Claude Desktop variable `.woff2` fonts in `assets/fonts/`, loaded via relative paths (`FontFace` API) — no OS font installation required.

## Installation
1. Clone into your global Antigravity plugins folder:
   ```bash
   git clone https://github.com/Sz3RO/agy-claude-style.git ~/.gemini/config/plugins/agy-claude-style
   ```
2. Ensure Antigravity 2.0 is running with its local CDP debug port (`--remote-debugging-port=0`, enabled automatically if `agy-powertools` is installed).
3. Open the **Claude Style** panel in Antigravity's auxiliary pane (or use the top-bar capsule) to customize themes, fonts, mascot, FX, and custom CSS.

## Acknowledgements & Inspiration
Clean-room original implementation inspired by ideas from:
- [Nwflower/dsh-claude-style](https://github.com/Nwflower/dsh-claude-style) (GPU compositor `Glides along` caret design)
- [RMvdesi/obsidian-prism](https://github.com/RMvdesi/obsidian-prism) (Optical UI, damped-spring choreography, pixel mascot & workbench polish ideas)
- [WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools) (non-invasive Antigravity 2.0 Sidecar + CDP integration pattern)
