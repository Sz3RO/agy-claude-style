import { CARET_EASINGS } from './settings.mjs';

const PALETTES = {
  'claude-warm-dark': {
    colorScheme: 'dark',
    bg: '#262624',
    fg: '#ECEBE4',
    card: '#30302E',
    cardFg: '#ECEBE4',
    cardBorder: 'rgba(236, 235, 228, 0.11)',
    popover: '#2B2A27',
    popoverFg: '#ECEBE4',
    primary: '#D97757',
    primaryFg: '#191817',
    cta: '#D97757',
    ctaFg: '#191817',
    secondary: '#343330',
    secondaryFg: '#ECEBE4',
    muted: '#2F2E2B',
    mutedFg: '#A3A096',
    placeholder: '#8B887E',
    accent: '#3A3935',
    accentFg: '#F4F3EC',
    border: 'rgba(236, 235, 228, 0.11)',
    input: 'rgba(236, 235, 228, 0.16)',
    ring: 'rgba(217, 119, 87, 0.48)',
    sidebar: '#1F1E1C',
    sidebarFg: '#DFDDD5',
    sidebarSecondary: 'rgba(236, 235, 228, 0.10)',
    sidebarMuted: 'rgba(236, 235, 228, 0.06)',
    sidebarAccent: '#2C2B28',
    sidebarBorder: 'rgba(236, 235, 228, 0.08)',
    shell: '#1A1917',
    shellCanvas: '#1A1917',
    glass: '#22211E',
    glassBorder: 'rgba(236, 235, 228, 0.10)',
    glassHighlight: 'rgba(236, 235, 228, 0.08)',
    scrim: 'rgba(0, 0, 0, 0.62)',
    codeBg: '#1D1C1A',
    bubbleBg: '#363531',
    bubbleFg: '#F2F1EA',
    composerBg: '#30302E',
    panelBg: '#22211F',
    scrollThumb: 'rgba(163, 160, 150, 0.28)'
  },
  'claude-midnight': {
    colorScheme: 'dark',
    bg: '#161615',
    fg: '#F0EFEA',
    card: '#1F1F1D',
    cardFg: '#F0EFEA',
    cardBorder: 'rgba(240, 239, 234, 0.10)',
    popover: '#1B1B19',
    popoverFg: '#F0EFEA',
    primary: '#E07D5C',
    primaryFg: '#141312',
    cta: '#E07D5C',
    ctaFg: '#141312',
    secondary: '#262523',
    secondaryFg: '#F0EFEA',
    muted: '#22211F',
    mutedFg: '#9A978D',
    placeholder: '#7D7A71',
    accent: '#2C2B28',
    accentFg: '#F7F6F1',
    border: 'rgba(240, 239, 234, 0.10)',
    input: 'rgba(240, 239, 234, 0.15)',
    ring: 'rgba(224, 125, 92, 0.48)',
    sidebar: '#111110',
    sidebarFg: '#DFDDD5',
    sidebarSecondary: 'rgba(240, 239, 234, 0.09)',
    sidebarMuted: 'rgba(240, 239, 234, 0.05)',
    sidebarAccent: '#21201E',
    sidebarBorder: 'rgba(240, 239, 234, 0.07)',
    shell: '#0E0E0D',
    shellCanvas: '#0E0E0D',
    glass: '#141413',
    glassBorder: 'rgba(240, 239, 234, 0.09)',
    glassHighlight: 'rgba(240, 239, 234, 0.07)',
    scrim: 'rgba(0, 0, 0, 0.68)',
    codeBg: '#121211',
    bubbleBg: '#272623',
    bubbleFg: '#F5F4EE',
    composerBg: '#1F1F1D',
    panelBg: '#141413',
    scrollThumb: 'rgba(154, 151, 141, 0.28)'
  },
  'claude-warm-light': {
    colorScheme: 'light',
    bg: '#FAF9F5',
    fg: '#1F1E1C',
    card: '#FFFFFF',
    cardFg: '#1F1E1C',
    cardBorder: 'rgba(31, 30, 28, 0.12)',
    popover: '#FFFFFF',
    popoverFg: '#1F1E1C',
    primary: '#C15F3C',
    primaryFg: '#FAF9F5',
    cta: '#C15F3C',
    ctaFg: '#FAF9F5',
    secondary: '#EFECE4',
    secondaryFg: '#2A2825',
    muted: '#F2EFE7',
    mutedFg: '#6E6A61',
    placeholder: '#8C877C',
    accent: '#ECE7DC',
    accentFg: '#1F1E1C',
    border: 'rgba(31, 30, 28, 0.12)',
    input: 'rgba(31, 30, 28, 0.15)',
    ring: 'rgba(193, 95, 60, 0.42)',
    sidebar: '#F3F1EA',
    sidebarFg: '#2A2825',
    sidebarSecondary: '#E6E1D6',
    sidebarMuted: '#ECE8DF',
    sidebarAccent: '#E8E4DA',
    sidebarBorder: 'rgba(31, 30, 28, 0.09)',
    shell: '#EFECE4',
    shellCanvas: '#EFECE4',
    glass: '#F7F5EE',
    glassBorder: 'rgba(31, 30, 28, 0.11)',
    glassHighlight: 'rgba(255, 255, 255, 0.72)',
    scrim: 'rgba(31, 30, 28, 0.26)',
    codeBg: '#F3F1EA',
    bubbleBg: '#EFECE4',
    bubbleFg: '#1F1E1C',
    composerBg: '#FFFFFF',
    panelBg: '#F6F4ED',
    scrollThumb: 'rgba(110, 106, 97, 0.28)'
  }
};

export function resolveCaretColor(settings) {
  if (settings?.caretColorMode === 'custom' && settings?.caretCustomColor) {
    return settings.caretCustomColor;
  }
  const preset = settings?.themePreset === 'claude-warm' ? 'claude-warm-dark' : settings?.themePreset;
  if (PALETTES[preset]) return PALETTES[preset].primary;
  return 'var(--agy-claude-caret-native-color, var(--primary, #D97757))';
}

export function buildThemeCss(settings) {
  if (!settings || settings.enabled === false) return '';

  const parts = [];
  const preset = settings.themePreset === 'claude-warm'
    ? 'claude-warm-dark'
    : (settings.themePreset || 'claude-warm-dark');
  const p = PALETTES[preset] || null;
  const caretColor = resolveCaretColor(settings);
  const caretWidth = Number(settings.caretWidth) || 2;
  const caretDurationMs = Number(settings.caretDurationMs) || 80;
  const caretEase = CARET_EASINGS[settings.caretEasing] || CARET_EASINGS.ease;
  const caretGlow = settings.caretGlow === true;

  if (p) {
    parts.push(`
/* Claude Code Desktop Theme (${preset}) */
:root,
html,
body,
.dark,
.light,
.dark-theme,
.light-theme,
.theme-dark,
.theme-light,
[data-theme="dark"],
[data-theme="light"] {
  color-scheme: ${p.colorScheme} !important;
  --background: ${p.bg} !important;
  --foreground: ${p.fg} !important;
  --card: ${p.card} !important;
  --card-foreground: ${p.cardFg} !important;
  --card-border: ${p.cardBorder} !important;
  --popover: ${p.popover} !important;
  --popover-foreground: ${p.popoverFg} !important;
  --primary: ${p.primary} !important;
  --primary-foreground: ${p.primaryFg} !important;
  --cta: ${p.cta} !important;
  --cta-foreground: ${p.ctaFg} !important;
  --secondary: ${p.secondary} !important;
  --secondary-foreground: ${p.secondaryFg} !important;
  --muted: ${p.muted} !important;
  --muted-foreground: ${p.mutedFg} !important;
  --placeholder: ${p.placeholder} !important;
  --accent: ${p.accent} !important;
  --accent-foreground: ${p.accentFg} !important;
  --border: ${p.border} !important;
  --input: ${p.input} !important;
  --ring: ${p.ring} !important;
  --focus-ring-offset-color: ${p.bg} !important;
  --focus-ring-color: color-mix(in srgb, ${p.primary} 40%, transparent) !important;
  --sidebar: ${p.sidebar} !important;
  --sidebar-foreground: ${p.sidebarFg} !important;
  --sidebar-secondary: ${p.sidebarSecondary} !important;
  --sidebar-muted: ${p.sidebarMuted} !important;
  --sidebar-primary: ${p.primary} !important;
  --sidebar-primary-foreground: ${p.primaryFg} !important;
  --sidebar-accent: ${p.sidebarAccent} !important;
  --sidebar-accent-foreground: ${p.fg} !important;
  --sidebar-border: ${p.sidebarBorder} !important;
  /* Antigravity 2.0 shell & glass tokens */
  --shell: ${p.shell} !important;
  --shell-canvas: ${p.shellCanvas} !important;
  --glass: ${p.glass} !important;
  --glass-border: ${p.glassBorder} !important;
  --glass-highlight: ${p.glassHighlight} !important;
  --scrim: ${p.scrim} !important;
  /* Tailwind v4 color tokens */
  --color-background: ${p.bg} !important;
  --color-foreground: ${p.fg} !important;
  --color-card: ${p.card} !important;
  --color-card-foreground: ${p.cardFg} !important;
  --color-popover: ${p.popover} !important;
  --color-popover-foreground: ${p.popoverFg} !important;
  --color-primary: ${p.primary} !important;
  --color-primary-foreground: ${p.primaryFg} !important;
  --color-secondary: ${p.secondary} !important;
  --color-secondary-foreground: ${p.secondaryFg} !important;
  --color-muted: ${p.muted} !important;
  --color-muted-foreground: ${p.mutedFg} !important;
  --color-accent: ${p.accent} !important;
  --color-accent-foreground: ${p.accentFg} !important;
  --color-border: ${p.border} !important;
  --color-input: ${p.input} !important;
  --color-ring: ${p.ring} !important;
  --color-sidebar: ${p.sidebar} !important;
  --color-sidebar-foreground: ${p.sidebarFg} !important;
  --color-sidebar-accent: ${p.sidebarAccent} !important;
  --color-sidebar-border: ${p.sidebarBorder} !important;
}

/* Main chat canvas & panels — never paint over Electron .browser-hole-ancestor transparency */
body {
  color: ${p.fg} !important;
  -webkit-font-smoothing: antialiased;
}

[data-testid="conversation-view"]:not(.browser-hole-ancestor) {
  background-color: ${p.bg} !important;
  color: ${p.fg} !important;
}

.agy-shell:not(.browser-hole-ancestor),
.agy-inset-shell:not(.browser-hole-ancestor) {
  background-color: ${p.shell} !important;
  color: ${p.fg} !important;
}

/* Sidebar & active/hovered conversation rows */
aside,
.bg-sidebar,
[role="navigation"][aria-label="Sidebar"],
[role="navigation"][data-agy-original-aria-label="Sidebar"] {
  background-color: ${p.sidebar} !important;
  color: ${p.sidebarFg} !important;
  border-color: ${p.sidebarBorder} !important;
}

[data-testid="conversation-row-sidebar"][aria-current="page"],
[data-testid="conversation-row-sidebar"][data-active="true"],
[data-testid="conversation-row-sidebar"].bg-sidebar-secondary {
  background-color: ${p.sidebarSecondary} !important;
  color: ${p.fg} !important;
}

[data-testid="conversation-row-sidebar"]:hover {
  background-color: ${p.sidebarMuted} !important;
}

/* Right overview / auxiliary panel (preserve embedded browser hole) */
[data-testid="overview-panel-host"]:not(.browser-hole-ancestor):not(:has(.browser-hole-ancestor)) {
  background-color: ${p.panelBg} !important;
  color: ${p.fg} !important;
  border-color: ${p.border} !important;
}

/* User message bubbles (respect agy-powertools custom bubble tint if active) */
html:not([data-agy-user-bubble]) [data-testid="user-message-bubble"] {
  background-color: ${p.bubbleBg} !important;
  color: ${p.bubbleFg} !important;
  border-color: ${p.border} !important;
}

/* Code blocks */
pre:not(.xterm *) {
  background-color: ${p.codeBg} !important;
  border-color: ${p.border} !important;
}

code:not(.monaco-editor *):not(.xterm *) {
  border-color: ${p.border} !important;
}

/* Subtle scrollbars */
::-webkit-scrollbar {
  width: 7px;
  height: 7px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: ${p.scrollThumb};
  border-radius: 999px;
}
::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, ${p.primary} 60%, transparent);
}
`);
  }

  const fontPreset = settings.fontPreset || 'jetbrains';
  const FONT_STACKS = {
    claude: {
      sans: '"AgyAnthropicSans", "AgyAnthropicInterface", "Segoe UI Variable Text", "Noto Sans", "Segoe UI", system-ui, sans-serif',
      serif: '"AgyAnthropicSerif", "Noto Serif", "Segoe UI Variable Display", "Noto Sans", serif',
      mono: '"AgyAnthropicMono", "AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "Consolas", ui-monospace, monospace'
    },
    'claude-jb': {
      sans: '"AgyAnthropicSans", "AgyAnthropicInterface", "Segoe UI Variable Text", "Noto Sans", "Segoe UI", system-ui, sans-serif',
      serif: '"AgyAnthropicSerif", "Noto Serif", "Segoe UI Variable Display", "Noto Sans", serif',
      mono: '"AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "JetBrainsMono NFM", "Consolas", ui-monospace, monospace'
    },
    jetbrains: {
      sans: '"AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "Segoe UI Variable Text", "Noto Sans", monospace, sans-serif',
      serif: '"AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "Noto Sans", monospace, sans-serif',
      mono: '"AgyJetBrainsMonoNF", "JetBrainsMono Nerd Font", "JetBrainsMono NF", "JetBrainsMono NFM", "Consolas", ui-monospace, monospace'
    }
  };
  const fs = FONT_STACKS[fontPreset] || null;

  if (fs) {
    parts.push(`
/* Claude Desktop & Vietnamese-safe Typography (${fontPreset}) */
:root,
html,
body {
  --font-sans: var(--agy-custom-font, ${fs.sans}) !important;
  --font-mono: ${fs.mono} !important;
}

body,
[data-testid="agent-input-box"],
[data-testid="agent-input-box"] :is(textarea, input, [contenteditable="true"], p, div, span):not(code, pre, .google-symbols, .google-symbols *, .codicon, .codicon *, [class*="material-symbols"], [class*="material-symbols"] *),
[data-testid="user-message-bubble"],
[data-testid="conversation-view"] :is(p, li, blockquote, textarea, [contenteditable="true"]):not(code, pre, .google-symbols, .codicon, [class*="material-symbols"]) {
  font-family: var(--font-sans) !important;
}

code:not(.xterm *):not(.google-symbols):not(.codicon):not([class*="material-symbols"]),
pre:not(.xterm *),
kbd,
samp {
  font-family: var(--font-mono) !important;
}
`);
    if (settings.editorialTypography) {
      parts.push(`
[data-testid="conversation-view"] h1,
[data-testid="conversation-view"] h2,
[data-testid="conversation-view"] h3 {
  font-family: var(--agy-custom-font, ${fs.serif}) !important;
  letter-spacing: -0.015em;
  font-weight: 500;
}
[data-testid="conversation-view"] p,
[data-testid="conversation-view"] li {
  line-height: 1.66;
}
`);
    }
  } else if (settings.editorialTypography) {
    parts.push(`
[data-testid="conversation-view"] p,
[data-testid="conversation-view"] li {
  line-height: 1.66;
}
`);
  }

  if (settings.floatingComposer) {
    const composerBg = p ? p.composerBg : 'var(--card)';
    const composerFg = p ? p.fg : 'var(--foreground)';
    const isLight = p?.colorScheme === 'light';
    const borderRest = isLight ? 'rgba(31, 30, 28, 0.14)' : 'var(--border)';
    const shadowRest = isLight
      ? '0 4px 18px rgba(31, 30, 28, 0.08), 0 1px 2px rgba(31, 30, 28, 0.05)'
      : '0 4px 20px rgba(0, 0, 0, 0.18), 0 1px 2px rgba(0, 0, 0, 0.10)';
    const shadowFocus = isLight
      ? '0 6px 24px rgba(31, 30, 28, 0.11), 0 0 0 1px color-mix(in srgb, var(--primary) 35%, transparent)'
      : '0 6px 26px rgba(0, 0, 0, 0.22), 0 0 0 1px color-mix(in srgb, var(--primary) 30%, transparent)';
    parts.push(`
/* Floating Composer Card */
[data-testid="agent-input-box"],
.surface-composer-card {
  border-radius: 18px !important;
  background-color: ${composerBg} !important;
  color: ${composerFg} !important;
  border: 1px solid ${borderRest} !important;
  outline-color: ${borderRest} !important;
  box-shadow: ${shadowRest} !important;
  transition: border-color 140ms ease, box-shadow 160ms ease !important;
}

[data-testid="agent-input-box"]:focus-within,
.surface-composer-card:focus-within {
  border-color: color-mix(in srgb, var(--primary) 55%, ${borderRest}) !important;
  box-shadow: ${shadowFocus} !important;
}
`);
  }

  // Exact GPU-composited gliding caret model ported from dsh-claude-style
  parts.push(`
/* Composer Glides-along Caret (GPU compositor transition) */
[data-agy-claude-caret],
[data-agy-claude-caret] * {
  caret-color: transparent !important;
}

[data-agy-claude-caret-host] {
  position: relative !important;
}

@keyframes agy-claude-caret-blink {
  50% { opacity: 0; }
}

[data-agy-claude-caret-layer][data-agy-claude-caret-layer] {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  grid-area: auto !important;
  box-sizing: content-box !important;
  width: ${caretWidth}px !important;
  min-width: 0 !important;
  max-width: none !important;
  min-height: 0 !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 1px !important;
  visibility: hidden;
  pointer-events: none !important;
  z-index: 40 !important;
  background: ${caretColor} !important;
  ${caretGlow ? `box-shadow: 0 0 8px color-mix(in srgb, ${caretColor} 58%, transparent), 0 0 2px ${caretColor} !important;` : 'box-shadow: none !important;'}
  transition: transform ${caretDurationMs}ms ${caretEase};
  will-change: transform;
  animation: agy-claude-caret-blink 1000ms step-end infinite;
}

[data-agy-claude-caret-layer][data-agy-claude-caret-layer][data-agy-claude-caret-visible] {
  visibility: visible;
}

@media (prefers-reduced-motion: reduce) {
  [data-agy-claude-caret-layer][data-agy-claude-caret-layer] {
    transition: none;
    animation: none;
  }
}
`);

  if (settings.customCss && settings.customCss.trim()) {
    parts.push(`\n/* User Custom CSS */\n${settings.customCss}\n`);
  }

  return parts.join('\n');
}
