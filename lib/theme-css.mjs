import { CARET_EASINGS, resolveEffectiveThemePreset } from './settings.mjs';

export const PALETTES = {
  'claude-warm-dark': {
    label: 'Claude Warm Dark',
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
    glassHighlight: 'rgba(255, 250, 240, 0.09)',
    scrim: 'rgba(0, 0, 0, 0.62)',
    codeBg: '#1D1C1A',
    bubbleBg: '#363531',
    bubbleFg: '#F2F1EA',
    composerBg: '#30302E',
    panelBg: '#22211F',
    scrollThumb: 'rgba(163, 160, 150, 0.28)',
    auroraGlow: 'radial-gradient(ellipse 75% 45% at 50% -10%, rgba(217, 119, 87, 0.08), transparent 70%)'
  },
  'claude-warm-light': {
    label: 'Claude Warm Light',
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
    glassHighlight: 'rgba(255, 255, 255, 0.78)',
    scrim: 'rgba(31, 30, 28, 0.26)',
    codeBg: '#F3F1EA',
    bubbleBg: '#EFECE4',
    bubbleFg: '#1F1E1C',
    composerBg: '#FFFFFF',
    panelBg: '#F6F4ED',
    scrollThumb: 'rgba(110, 106, 97, 0.28)',
    auroraGlow: 'radial-gradient(ellipse 75% 45% at 50% -10%, rgba(193, 95, 60, 0.06), transparent 70%)'
  },
  'claude-midnight': {
    label: 'Claude Midnight',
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
    glassHighlight: 'rgba(255, 250, 240, 0.08)',
    scrim: 'rgba(0, 0, 0, 0.68)',
    codeBg: '#121211',
    bubbleBg: '#272623',
    bubbleFg: '#F5F4EE',
    composerBg: '#1F1F1D',
    panelBg: '#141413',
    scrollThumb: 'rgba(154, 151, 141, 0.28)',
    auroraGlow: 'radial-gradient(ellipse 70% 40% at 50% -10%, rgba(224, 125, 92, 0.08), transparent 70%)'
  },
  'prism-obsidian': {
    label: 'Prism Obsidian',
    colorScheme: 'dark',
    bg: '#0E0E11',
    fg: '#ECEDF2',
    card: '#16161B',
    cardFg: '#ECEDF2',
    cardBorder: 'rgba(148, 163, 184, 0.14)',
    popover: '#141419',
    popoverFg: '#ECEDF2',
    primary: '#4F8BFF',
    primaryFg: '#09090B',
    cta: '#4F8BFF',
    ctaFg: '#FFFFFF',
    secondary: '#1D1E25',
    secondaryFg: '#E2E5EF',
    muted: '#181920',
    mutedFg: '#8E94A8',
    placeholder: '#6B7285',
    accent: '#22242E',
    accentFg: '#F6F7FB',
    border: 'rgba(148, 163, 184, 0.13)',
    input: 'rgba(148, 163, 184, 0.18)',
    ring: 'rgba(79, 139, 255, 0.48)',
    sidebar: '#09090B',
    sidebarFg: '#CFD4E3',
    sidebarSecondary: 'rgba(148, 163, 184, 0.12)',
    sidebarMuted: 'rgba(148, 163, 184, 0.06)',
    sidebarAccent: '#16171E',
    sidebarBorder: 'rgba(148, 163, 184, 0.09)',
    shell: '#070709',
    shellCanvas: '#070709',
    glass: 'rgba(18, 19, 26, 0.84)',
    glassBorder: 'rgba(148, 163, 184, 0.16)',
    glassHighlight: 'rgba(219, 234, 254, 0.11)',
    scrim: 'rgba(0, 0, 0, 0.72)',
    codeBg: '#0B0B0E',
    bubbleBg: '#1C1E28',
    bubbleFg: '#F1F3FA',
    composerBg: 'rgba(22, 23, 30, 0.88)',
    panelBg: '#0B0B0F',
    scrollThumb: 'rgba(148, 163, 184, 0.25)',
    auroraGlow: 'radial-gradient(ellipse 75% 45% at 50% -12%, rgba(79, 139, 255, 0.12), transparent 68%)'
  },
  'prism-crystal': {
    label: 'Prism Crystal',
    colorScheme: 'light',
    bg: '#F4F7FB',
    fg: '#141B29',
    card: '#FFFFFF',
    cardFg: '#141B29',
    cardBorder: 'rgba(30, 58, 110, 0.11)',
    popover: '#FFFFFF',
    popoverFg: '#141B29',
    primary: '#2563EB',
    primaryFg: '#FFFFFF',
    cta: '#2563EB',
    ctaFg: '#FFFFFF',
    secondary: '#E7EEF7',
    secondaryFg: '#1E293B',
    muted: '#ECF2F9',
    mutedFg: '#5B6B82',
    placeholder: '#7D8DA6',
    accent: '#E1EAF6',
    accentFg: '#0F172A',
    border: 'rgba(30, 58, 110, 0.11)',
    input: 'rgba(30, 58, 110, 0.15)',
    ring: 'rgba(37, 99, 235, 0.42)',
    sidebar: '#E8EEF6',
    sidebarFg: '#1E293B',
    sidebarSecondary: '#D8E3F2',
    sidebarMuted: '#E0E9F5',
    sidebarAccent: '#DCE6F3',
    sidebarBorder: 'rgba(30, 58, 110, 0.09)',
    shell: '#E3EAF4',
    shellCanvas: '#E3EAF4',
    glass: 'rgba(255, 255, 255, 0.82)',
    glassBorder: 'rgba(30, 58, 110, 0.12)',
    glassHighlight: 'rgba(255, 255, 255, 0.90)',
    scrim: 'rgba(15, 23, 42, 0.24)',
    codeBg: '#EBF1F8',
    bubbleBg: '#E4ECF8',
    bubbleFg: '#141B29',
    composerBg: 'rgba(255, 255, 255, 0.92)',
    panelBg: '#EDF2F9',
    scrollThumb: 'rgba(91, 107, 130, 0.26)',
    auroraGlow: 'radial-gradient(ellipse 75% 45% at 50% -12%, rgba(37, 99, 235, 0.09), transparent 68%)'
  },
  'aurora-gemini': {
    label: 'Aurora Gemini',
    colorScheme: 'dark',
    bg: '#12131A',
    fg: '#EEF0F8',
    card: '#1A1C26',
    cardFg: '#EEF0F8',
    cardBorder: 'rgba(165, 180, 252, 0.15)',
    popover: '#171923',
    popoverFg: '#EEF0F8',
    primary: '#7AA2F7',
    primaryFg: '#0F111A',
    cta: '#7AA2F7',
    ctaFg: '#0F111A',
    secondary: '#222534',
    secondaryFg: '#E6E9F5',
    muted: '#1C1F2C',
    mutedFg: '#949BB5',
    placeholder: '#707793',
    accent: '#262A3C',
    accentFg: '#F8F9FD',
    border: 'rgba(165, 180, 252, 0.13)',
    input: 'rgba(165, 180, 252, 0.18)',
    ring: 'rgba(122, 162, 247, 0.50)',
    sidebar: '#0D0E14',
    sidebarFg: '#D5DAE9',
    sidebarSecondary: 'rgba(122, 162, 247, 0.14)',
    sidebarMuted: 'rgba(165, 180, 252, 0.07)',
    sidebarAccent: '#181B27',
    sidebarBorder: 'rgba(165, 180, 252, 0.09)',
    shell: '#0A0B10',
    shellCanvas: '#0A0B10',
    glass: 'rgba(22, 24, 36, 0.80)',
    glassBorder: 'rgba(165, 180, 252, 0.17)',
    glassHighlight: 'rgba(199, 210, 254, 0.12)',
    scrim: 'rgba(5, 6, 12, 0.72)',
    codeBg: '#0E1017',
    bubbleBg: '#212536',
    bubbleFg: '#F1F3FB',
    composerBg: 'rgba(26, 28, 39, 0.84)',
    panelBg: '#0F1017',
    scrollThumb: 'rgba(148, 155, 181, 0.28)',
    auroraGlow: 'radial-gradient(ellipse 48% 36% at 24% -6%, rgba(96, 165, 250, 0.15), transparent 70%), radial-gradient(ellipse 46% 34% at 76% -8%, rgba(192, 132, 252, 0.14), transparent 70%)'
  },
  'aurora-emerald': {
    label: 'Aurora Emerald',
    colorScheme: 'dark',
    bg: '#0E1617',
    fg: '#E9F4F3',
    card: '#152022',
    cardFg: '#E9F4F3',
    cardBorder: 'rgba(94, 234, 212, 0.14)',
    popover: '#121C1E',
    popoverFg: '#E9F4F3',
    primary: '#2DD4BF',
    primaryFg: '#071314',
    cta: '#2DD4BF',
    ctaFg: '#071314',
    secondary: '#1B292C',
    secondaryFg: '#E2F0EF',
    muted: '#162326',
    mutedFg: '#88A6A5',
    placeholder: '#648181',
    accent: '#1F3034',
    accentFg: '#F2FAFA',
    border: 'rgba(94, 234, 212, 0.12)',
    input: 'rgba(94, 234, 212, 0.18)',
    ring: 'rgba(45, 212, 191, 0.48)',
    sidebar: '#091011',
    sidebarFg: '#CBE0DF',
    sidebarSecondary: 'rgba(45, 212, 191, 0.13)',
    sidebarMuted: 'rgba(94, 234, 212, 0.06)',
    sidebarAccent: '#132022',
    sidebarBorder: 'rgba(94, 234, 212, 0.08)',
    shell: '#070D0E',
    shellCanvas: '#070D0E',
    glass: 'rgba(18, 28, 30, 0.82)',
    glassBorder: 'rgba(94, 234, 212, 0.16)',
    glassHighlight: 'rgba(153, 246, 228, 0.11)',
    scrim: 'rgba(4, 10, 11, 0.72)',
    codeBg: '#0B1213',
    bubbleBg: '#19292B',
    bubbleFg: '#ECF7F6',
    composerBg: 'rgba(20, 31, 33, 0.85)',
    panelBg: '#0B1214',
    scrollThumb: 'rgba(136, 166, 165, 0.28)',
    auroraGlow: 'radial-gradient(ellipse 52% 38% at 30% -8%, rgba(45, 212, 191, 0.15), transparent 70%), radial-gradient(ellipse 46% 32% at 75% -6%, rgba(56, 189, 248, 0.11), transparent 70%)'
  },
  'aurora-amethyst': {
    label: 'Aurora Amethyst',
    colorScheme: 'dark',
    bg: '#14111B',
    fg: '#F1EEF8',
    card: '#1D1928',
    cardFg: '#F1EEF8',
    cardBorder: 'rgba(196, 181, 253, 0.15)',
    popover: '#191523',
    popoverFg: '#F1EEF8',
    primary: '#B794F4',
    primaryFg: '#130F1B',
    cta: '#B794F4',
    ctaFg: '#130F1B',
    secondary: '#252034',
    secondaryFg: '#ECE8F7',
    muted: '#201B2C',
    mutedFg: '#9F96B8',
    placeholder: '#7A7194',
    accent: '#2B253C',
    accentFg: '#FAF8FF',
    border: 'rgba(196, 181, 253, 0.13)',
    input: 'rgba(196, 181, 253, 0.18)',
    ring: 'rgba(183, 148, 244, 0.50)',
    sidebar: '#0E0C14',
    sidebarFg: '#DDD7EE',
    sidebarSecondary: 'rgba(183, 148, 244, 0.14)',
    sidebarMuted: 'rgba(196, 181, 253, 0.07)',
    sidebarAccent: '#1A1625',
    sidebarBorder: 'rgba(196, 181, 253, 0.09)',
    shell: '#0B0910',
    shellCanvas: '#0B0910',
    glass: 'rgba(26, 22, 37, 0.82)',
    glassBorder: 'rgba(196, 181, 253, 0.17)',
    glassHighlight: 'rgba(233, 213, 255, 0.11)',
    scrim: 'rgba(8, 6, 14, 0.72)',
    codeBg: '#100D16',
    bubbleBg: '#251F34',
    bubbleFg: '#F4F1FC',
    composerBg: 'rgba(29, 25, 40, 0.85)',
    panelBg: '#100D17',
    scrollThumb: 'rgba(159, 150, 184, 0.28)',
    auroraGlow: 'radial-gradient(ellipse 52% 38% at 28% -8%, rgba(183, 148, 244, 0.16), transparent 70%), radial-gradient(ellipse 46% 32% at 75% -8%, rgba(244, 114, 182, 0.11), transparent 70%)'
  }
};

export function resolveCaretColor(settings, { osScheme = 'dark' } = {}) {
  if (settings?.caretColorMode === 'custom' && settings?.caretCustomColor) {
    return settings.caretCustomColor;
  }
  const preset = resolveEffectiveThemePreset(settings, osScheme);
  if (PALETTES[preset]) return PALETTES[preset].primary;
  return 'var(--agy-claude-caret-native-color, var(--primary, #D97757))';
}

export function buildThemeCss(settings, { osScheme = 'dark' } = {}) {
  if (!settings || settings.enabled === false) return '';

  const parts = [];
  const preset = resolveEffectiveThemePreset(settings, osScheme);
  const p = PALETTES[preset] || null;
  const caretColor = resolveCaretColor(settings, { osScheme });
  const caretWidth = Number(settings.caretWidth) || 2;
  const caretDurationMs = Number(settings.caretDurationMs) || 80;
  const caretEase = CARET_EASINGS[settings.caretEasing] || CARET_EASINGS.ease;
  const caretGlow = settings.caretGlow === true;

  if (p) {
    const rowHoverBg = `color-mix(in srgb, ${p.sidebarFg} 8%, ${p.sidebar})`;
    const rowSelectedBg = `color-mix(in srgb, ${p.primary} 15%, ${p.sidebar})`;
    parts.push(`
/* Theme (${preset}${settings.themeFollowOs ? ', auto-' + osScheme : ''}) */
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
  /* Antigravity 2.30+ shell & glass tokens */
  --shell: ${p.shell} !important;
  --shell-canvas: ${p.shellCanvas} !important;
  --glass: ${p.glass} !important;
  --glass-border: ${p.glassBorder} !important;
  --glass-highlight: ${p.glassHighlight} !important;
  --scrim: ${p.scrim} !important;
  /* Tailwind v4 color tokens (covers bg-card-border, bg-sidebar-secondary, bg-shell, etc.) */
  --color-background: ${p.bg} !important;
  --color-foreground: ${p.fg} !important;
  --color-card: ${p.card} !important;
  --color-card-foreground: ${p.cardFg} !important;
  --color-card-border: ${p.cardBorder} !important;
  --color-popover: ${p.popover} !important;
  --color-popover-foreground: ${p.popoverFg} !important;
  --color-primary: ${p.primary} !important;
  --color-primary-foreground: ${p.primaryFg} !important;
  --color-cta: ${p.cta} !important;
  --color-cta-foreground: ${p.ctaFg} !important;
  --color-secondary: ${p.secondary} !important;
  --color-secondary-foreground: ${p.secondaryFg} !important;
  --color-muted: ${p.muted} !important;
  --color-muted-foreground: ${p.mutedFg} !important;
  --color-placeholder: ${p.placeholder} !important;
  --color-accent: ${p.accent} !important;
  --color-accent-foreground: ${p.accentFg} !important;
  --color-border: ${p.border} !important;
  --color-input: ${p.input} !important;
  --color-ring: ${p.ring} !important;
  --color-sidebar: ${p.sidebar} !important;
  --color-sidebar-foreground: ${p.sidebarFg} !important;
  --color-sidebar-secondary: ${p.sidebarSecondary} !important;
  --color-sidebar-muted: ${p.sidebarMuted} !important;
  --color-sidebar-primary: ${p.primary} !important;
  --color-sidebar-primary-foreground: ${p.primaryFg} !important;
  --color-sidebar-accent: ${p.sidebarAccent} !important;
  --color-sidebar-accent-foreground: ${p.fg} !important;
  --color-sidebar-border: ${p.sidebarBorder} !important;
  --color-shell: ${p.shell} !important;
  --color-shell-canvas: ${p.shellCanvas} !important;
  --color-glass: ${p.glass} !important;
  --color-glass-border: ${p.glassBorder} !important;
  /* Readable syntax highlighting tokens for both dark & light themes */
  --syntax-default-fg: ${p.fg} !important;
  --syntax-comment: ${p.colorScheme === 'light' ? '#7A756B' : '#96938A'} !important;
  --syntax-punctuation: ${p.colorScheme === 'light' ? '#4B4842' : '#D5D2C8'} !important;
  --syntax-keyword: ${p.colorScheme === 'light' ? '#B44B2A' : '#E58A6B'} !important;
  --syntax-string: ${p.colorScheme === 'light' ? '#2A7B4F' : '#8FD49E'} !important;
  --syntax-number: ${p.colorScheme === 'light' ? '#7C4DFF' : '#C4A7FF'} !important;
  --syntax-function: ${p.colorScheme === 'light' ? '#2563EB' : '#82B1FF'} !important;
  --syntax-class-name: ${p.colorScheme === 'light' ? '#B06A00' : '#F2C97D'} !important;
  --syntax-property: ${p.colorScheme === 'light' ? '#A63A50' : '#F48FB1'} !important;
  --syntax-operator: ${p.colorScheme === 'light' ? '#3B3832' : '#E2DFD5'} !important;
  --syntax-variable: ${p.colorScheme === 'light' ? '#1F1E1C' : '#ECEBE4'} !important;
}

/* Main chat canvas & panels — never paint over Electron .browser-hole-ancestor transparency */
body {
  color: ${p.fg} !important;
  -webkit-font-smoothing: antialiased;
}

[data-testid="conversation-view"]:not(.browser-hole-ancestor),
.agy-home:not(.browser-hole-ancestor) {
  background-color: ${p.bg} !important;
  background-image: ${settings.opticalGlass ? p.auroraGlow : 'none'} !important;
  background-attachment: local !important;
  color: ${p.fg} !important;
}

.agy-shell:not(.browser-hole-ancestor),
.agy-inset-shell:not(.browser-hole-ancestor),
.agy-sheet:not(.browser-hole-ancestor) {
  background-color: ${p.shell} !important;
  color: ${p.fg} !important;
}

/* Sidebar & Antigravity 2.30+ .agy-sidebar-row polish */
aside,
.bg-sidebar,
[role="navigation"][aria-label="Sidebar"],
[role="navigation"][data-agy-original-aria-label="Sidebar"] {
  background-color: ${p.sidebar} !important;
  color: ${p.sidebarFg} !important;
  border-color: ${p.sidebarBorder} !important;
}

[data-testid="conversation-row-sidebar"],
.agy-sidebar-row {
  position: relative;
  font-variant-numeric: tabular-nums;
}

[data-testid="conversation-row-sidebar"]:hover,
.agy-sidebar-row:hover {
  background-color: ${rowHoverBg} !important;
  --row-bg: ${rowHoverBg} !important;
}

[data-testid="conversation-row-sidebar"][aria-current="page"],
[data-testid="conversation-row-sidebar"][data-active="true"],
[data-testid="conversation-row-sidebar"][data-selected="true"],
[data-testid="conversation-row-sidebar"].bg-sidebar-secondary,
.agy-sidebar-row[aria-current="page"],
.agy-sidebar-row[data-active="true"],
.agy-sidebar-row[data-selected="true"],
.agy-sidebar-row.bg-sidebar-secondary {
  background-color: ${rowSelectedBg} !important;
  --row-bg: ${rowSelectedBg} !important;
  color: ${p.fg} !important;
  font-weight: 500;
}

[data-testid="conversation-row-sidebar"][aria-current="page"]::before,
[data-testid="conversation-row-sidebar"][data-active="true"]::before,
[data-testid="conversation-row-sidebar"][data-selected="true"]::before,
[data-testid="conversation-row-sidebar"].bg-sidebar-secondary::before,
.agy-sidebar-row[aria-current="page"]::before,
.agy-sidebar-row[data-active="true"]::before,
.agy-sidebar-row[data-selected="true"]::before,
.agy-sidebar-row.bg-sidebar-secondary::before {
  content: "";
  position: absolute;
  left: 2px;
  top: 6px;
  bottom: 6px;
  width: 2.5px;
  border-radius: 999px;
  background: ${p.primary};
  pointer-events: none;
}

/* Smooth opaque fade behind sidebar row actions so icons never collide with truncated titles */
.agy-sidebar-row .agy-row-actions,
[data-testid="conversation-row-sidebar"] .agy-row-actions {
  background: linear-gradient(90deg, transparent 0%, var(--row-bg, ${p.sidebar}) 28%, var(--row-bg, ${p.sidebar}) 100%) !important;
}

/* Antigravity 2.30+ Aux Pane Tabs (.agy-aux-tab) & hover close buttons */
.agy-aux-tab {
  background-color: color-mix(in srgb, ${p.card} 76%, transparent) !important;
  color: ${p.mutedFg} !important;
  border: 1px solid ${p.border} !important;
  border-radius: 7px !important;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}
.agy-aux-tab:hover {
  background-color: ${p.accent} !important;
  color: ${p.fg} !important;
}
.agy-aux-tab[data-active="true"],
.agy-aux-tab[aria-selected="true"] {
  background-color: ${p.card} !important;
  color: ${p.fg} !important;
  border-color: color-mix(in srgb, ${p.primary} 48%, ${p.border}) !important;
}
.agy-aux-tab:hover .agy-hover-actions,
.agy-aux-tab:hover .agy-hover-actions button,
.agy-aux-tab:focus-within .agy-hover-actions,
.agy-aux-tab:focus-within .agy-hover-actions button {
  pointer-events: auto !important;
}

/* Right overview / auxiliary panel (preserve embedded browser hole) */
[data-testid="overview-panel-host"]:not(.browser-hole-ancestor) {
  color: ${p.fg} !important;
  border-color: ${p.border} !important;
}

/* Ask-Question / Permission Takeover Card & Side-Question Panel (preserve Tailwind v4 layout & z-index) */
[data-testid="interaction-takeover-card"],
[data-testid="side-question-panel"] {
  background-color: ${p.card} !important;
  color: ${p.cardFg} !important;
  border-color: ${p.cardBorder} !important;
  box-shadow: 0 10px 28px rgba(0, 0, 0, ${p.colorScheme === 'light' ? '0.10' : '0.28'}) !important;
}
[data-testid="interaction-takeover-card"] button[aria-pressed="true"],
[data-testid="interaction-takeover-card"] [data-state="checked"] {
  border-color: ${p.primary} !important;
  background-color: color-mix(in srgb, ${p.primary} 15%, ${p.card}) !important;
}

/* User message bubbles (respect agy-powertools custom bubble tint if active) */
html:not([data-agy-user-bubble]) [data-testid="user-message-bubble"] {
  background-color: ${p.bubbleBg} !important;
  color: ${p.bubbleFg} !important;
  border-color: ${p.border} !important;
}

/* Unified Code Block Surface (.md-code-surface) & standalone pre (scoped inside conversation-view) */
[data-testid="conversation-view"] pre:has(> .md-code-surface) {
  background-color: transparent !important;
  border: none !important;
  padding: 0 !important;
}

.md-code-surface {
  background-color: ${p.codeBg} !important;
  border-color: ${p.cardBorder} !important;
  overflow: clip;
}

.md-code-surface pre {
  background-color: transparent !important;
  border-color: transparent !important;
}

[data-testid="conversation-view"] pre:not(.xterm *):not(:has(> .md-code-surface)):not(.md-code-surface pre) {
  background-color: ${p.codeBg} !important;
  border-color: ${p.border} !important;
}

code:not(.monaco-editor *):not(.xterm *) {
  border-color: ${p.border} !important;
}

/* Composer & conversation card 1px outer frame (.surface-composer, bg-card-border) */
.surface-composer,
.bg-card-border {
  background-color: ${p.cardBorder} !important;
}

/* Terminal & xterm surfaces: solid fast paint, NEVER offscreen GPU backdrop-filter blur */
[data-testid="bottom-terminal-panel"],
[data-testid="terminal-tab-surface"] {
  background-color: ${p.codeBg} !important;
  border-color: ${p.border} !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
.xterm,
.xterm *,
[data-testid="bottom-terminal-panel"] *,
[data-testid="terminal-tab-surface"] * {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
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

  // Floating Composer Card (emitted BEFORE Optical Glass so opticalGlass translucency & specular shadow win)
  if (settings.floatingComposer) {
    const composerBg = p ? p.composerBg : 'var(--card)';
    const composerFg = p ? p.fg : 'var(--foreground)';
    const isLight = p?.colorScheme === 'light';
    const borderRest = isLight ? 'rgba(31, 30, 28, 0.14)' : 'var(--border)';
    const hi = p ? p.glassHighlight : 'rgba(255, 255, 255, 0.08)';
    const shadowRest = isLight
      ? `inset 0 1px 0 ${hi}, 0 4px 18px rgba(31, 30, 28, 0.08), 0 1px 2px rgba(31, 30, 28, 0.05)`
      : `inset 0 1px 0 ${hi}, 0 4px 20px rgba(0, 0, 0, 0.20), 0 1px 2px rgba(0, 0, 0, 0.10)`;
    const shadowFocus = isLight
      ? `inset 0 1px 0 ${hi}, 0 8px 26px rgba(31, 30, 28, 0.12), 0 0 0 1px color-mix(in srgb, var(--primary) 35%, transparent)`
      : `inset 0 1px 0 ${hi}, 0 8px 28px rgba(0, 0, 0, 0.26), 0 0 0 1px color-mix(in srgb, var(--primary) 35%, transparent)`;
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
  transition: border-color 140ms ease, box-shadow 180ms ease, transform 200ms cubic-bezier(0.22, 1.15, 0.36, 1) !important;
}

[data-testid="agent-input-box"]:focus-within,
.surface-composer-card:focus-within {
  border-color: color-mix(in srgb, var(--primary) 55%, ${borderRest}) !important;
  box-shadow: ${shadowFocus} !important;
}
`);
  }

  // Optical Glassmorphism polish (emitted AFTER floatingComposer; strictly scoped away from .xterm / terminal / scroll viewports)
  if (settings.opticalGlass) {
    const hi = p ? p.glassHighlight : 'rgba(255, 255, 255, 0.14)';
    const isLight = p?.colorScheme === 'light';
    const cardGlass = p
      ? `color-mix(in srgb, ${p.card} ${isLight ? '78%' : '72%'}, transparent)`
      : 'color-mix(in srgb, var(--card) 74%, transparent)';
    const bubbleGlass = p
      ? `color-mix(in srgb, ${p.bubbleBg} ${isLight ? '82%' : '74%'}, transparent)`
      : 'color-mix(in srgb, var(--card) 76%, transparent)';
    const ambientAurora = p
      ? p.auroraGlow
      : 'radial-gradient(ellipse 75% 45% at 50% -10%, rgba(217, 119, 87, 0.10), transparent 70%)';
    parts.push(`
/* Optical Glass Surfaces (translucent frosted glass + specular top edge; excludes terminals & scrolling bubbles) */
[data-testid="conversation-view"]:not(.browser-hole-ancestor),
.agy-home:not(.browser-hole-ancestor) {
  background-image: ${ambientAurora} !important;
  background-repeat: no-repeat !important;
}

[data-testid="agent-input-box"],
.surface-composer-card {
  background-color: ${cardGlass} !important;
  backdrop-filter: blur(18px) saturate(165%) !important;
  -webkit-backdrop-filter: blur(18px) saturate(165%) !important;
  box-shadow: inset 0 1px 0 ${hi}, inset 0 0 0 0.5px ${hi}, 0 10px 32px rgba(0, 0, 0, ${isLight ? '0.10' : '0.28'}) !important;
}

[data-testid="agent-input-box"]:focus-within,
.surface-composer-card:focus-within {
  box-shadow: inset 0 1px 0 ${hi}, inset 0 0 0 0.5px ${hi}, 0 12px 34px rgba(0, 0, 0, ${isLight ? '0.14' : '0.32'}), 0 0 0 1px color-mix(in srgb, var(--primary) 38%, transparent) !important;
}

html:not([data-agy-user-bubble]) [data-testid="user-message-bubble"] {
  background-color: ${bubbleGlass} !important;
  box-shadow: inset 0 1px 0 ${hi}, 0 2px 10px rgba(0, 0, 0, ${isLight ? '0.05' : '0.16'}) !important;
}

[role="menu"]:not(.xterm *):not([data-testid="bottom-terminal-panel"] *):not([data-testid="terminal-tab-surface"] *),
[role="listbox"]:not(.xterm *):not([data-testid="bottom-terminal-panel"] *):not([data-testid="terminal-tab-surface"] *),
[data-radix-popper-content-wrapper] > div:not(.xterm *):not([data-testid="bottom-terminal-panel"] *):not([data-testid="terminal-tab-surface"] *) {
  background-color: ${cardGlass} !important;
  backdrop-filter: blur(18px) saturate(160%) !important;
  -webkit-backdrop-filter: blur(18px) saturate(160%) !important;
  box-shadow: inset 0 1px 0 ${hi}, 0 16px 40px rgba(0, 0, 0, 0.34) !important;
}
`);
  }

  // Damped-Spring Choreography (tactile overshoot spring physics)
  if (settings.springChoreography) {
    parts.push(`
/* Damped-Spring Choreography */
@keyframes agy-cs-spring-enter {
  0% { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.982); }
  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

[data-testid="user-input-step"],
[data-testid="agent-response"] {
  animation: agy-cs-spring-enter 320ms cubic-bezier(0.22, 1.24, 0.36, 1) both;
}

[data-testid="conversation-row-sidebar"],
.agy-sidebar-row {
  transition: transform 220ms cubic-bezier(0.22, 1.28, 0.36, 1), background-color 140ms ease !important;
}

[data-testid="conversation-row-sidebar"]:hover,
.agy-sidebar-row:hover {
  transform: translate3d(4px, 0, 0);
}

[data-testid="agent-input-box"]:focus-within,
.surface-composer-card:focus-within {
  transform: translate3d(0, -1px, 0);
}

[data-testid="agent-input-box"] button,
.agy-cs-topbar-pill {
  transition: transform 190ms cubic-bezier(0.22, 1.4, 0.36, 1), background-color 140ms ease, border-color 140ms ease, box-shadow 160ms ease !important;
}

[data-testid="agent-input-box"] button:hover,
.agy-cs-topbar-pill:hover {
  transform: scale(1.04);
}

[data-testid="agent-input-box"] button:active,
.agy-cs-topbar-pill:active {
  transform: scale(0.92) !important;
}

@media (prefers-reduced-motion: reduce) {
  [data-testid="user-input-step"],
  [data-testid="agent-response"] {
    animation: none !important;
  }
  [data-testid="conversation-row-sidebar"]:hover,
  .agy-sidebar-row:hover,
  [data-testid="agent-input-box"]:focus-within,
  .surface-composer-card:focus-within,
  [data-testid="agent-input-box"] button:hover,
  [data-testid="agent-input-box"] button:active,
  .agy-cs-topbar-pill:hover,
  .agy-cs-topbar-pill:active {
    transform: none !important;
  }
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
/* Typography (${fontPreset}) — applied across UI while preserving icon fonts, Monaco & xterm */
:root,
html,
body {
  --font-sans: ${fs.sans} !important;
  --font-mono: ${fs.mono} !important;
}

body,
:is(.font-sans, button, input, textarea, select, [contenteditable="true"], p, li, blockquote, a, label, h1, h2, h3, h4, h5, h6):not(code, code *, pre, pre *, kbd, samp, .font-mono, .font-mono *, .xterm, .xterm *, .monaco-editor, .monaco-editor *, .google-symbols, .google-symbols *, .codicon, .codicon *, [class*="material-symbols"], [class*="material-symbols"] *),
[data-testid="agent-input-box"] :is(div, span):not(code, code *, pre, pre *, .google-symbols, .google-symbols *, .codicon, .codicon *, [class*="material-symbols"], [class*="material-symbols"] *),
[data-testid="conversation-row-sidebar"] :is(div, span):not(.google-symbols, .codicon, [class*="material-symbols"]),
.agy-sidebar-row :is(div, span):not(.google-symbols, .codicon, [class*="material-symbols"]) {
  font-family: var(--font-sans) !important;
}

code:not(.xterm *):not(.monaco-editor *):not(.google-symbols):not(.codicon):not([class*="material-symbols"]),
pre:not(.xterm *):not(.monaco-editor *),
kbd,
samp,
.font-mono:not(.xterm *):not(.monaco-editor *) {
  font-family: var(--font-mono) !important;
}

/* Integrated terminal (pwsh.exe etc.): apply the mono preset (JetBrains Mono NF has the Nerd glyphs) to xterm's DOM text layer + measure element */
.xterm,
.xterm .xterm-rows,
.xterm .xterm-rows span,
.xterm .xterm-char-measure-element,
.xterm .xterm-helper-textarea {
  font-family: var(--font-mono) !important;
}
`);
    if (settings.editorialTypography) {
      parts.push(`
[data-testid="conversation-view"] h1,
[data-testid="conversation-view"] h2,
[data-testid="conversation-view"] h3 {
  font-family: ${fs.serif} !important;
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

  // Interactive widgets CSS (Top-bar switcher, 19-sheet Pixel Mascot, 2D Ripple Canvas, Code Block Collapse)
  const topbarPillBlur = settings.opticalGlass ? 'blur(12px)' : 'none';
  const topbarPopBlur = settings.opticalGlass ? 'blur(16px)' : 'none';
  parts.push(`
/* Top-Bar Quick Theme Capsule */
#agy-cs-topbar-root {
  position: fixed;
  top: 4px;
  right: 152px;
  z-index: 2147482500;
  font-family: var(--font-sans, system-ui, sans-serif);
  -webkit-app-region: no-drag;
}
.agy-cs-topbar-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--border, rgba(255,255,255,0.14));
  background: ${settings.opticalGlass ? 'var(--glass, rgba(28,28,28,0.82))' : 'var(--card, #242320)'};
  color: var(--foreground, #ECEBE4);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  backdrop-filter: ${topbarPillBlur};
  -webkit-backdrop-filter: ${topbarPillBlur};
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);
}
.agy-cs-topbar-pill:hover {
  border-color: var(--primary, #D97757);
}
.agy-cs-topbar-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--primary, #D97757);
  box-shadow: 0 0 6px var(--primary, #D97757);
}
.agy-cs-topbar-pop {
  position: absolute;
  top: 28px;
  right: 0;
  width: 234px;
  max-height: calc(100vh - 44px);
  overflow-y: auto;
  padding: 8px;
  border-radius: 12px;
  border: 1px solid var(--border, rgba(255,255,255,0.14));
  background: var(--popover, #242320);
  color: var(--popover-foreground, #ECEBE4);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36);
  backdrop-filter: ${topbarPopBlur};
  -webkit-backdrop-filter: ${topbarPopBlur};
  display: none;
  flex-direction: column;
  gap: 3px;
  transform-origin: top right;
  animation: agy-cs-pop-in 180ms cubic-bezier(0.22, 1.2, 0.36, 1) both;
}
.agy-cs-topbar-pop[data-open="true"] { display: flex; }
@keyframes agy-cs-pop-in {
  from { opacity: 0; transform: scale(0.95) translateY(-4px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
.agy-cs-pop-sec {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted-foreground, #999);
  padding: 4px 6px 2px;
}
.agy-cs-pop-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 5px 8px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
}
.agy-cs-pop-item:hover {
  background: var(--accent, rgba(255,255,255,0.08));
}
.agy-cs-pop-item[data-active="true"] {
  background: color-mix(in srgb, var(--primary, #D97757) 18%, transparent);
  border-color: color-mix(in srgb, var(--primary, #D97757) 45%, transparent);
  font-weight: 600;
}
.agy-cs-pop-scene-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 2px 2px 4px;
}
.agy-cs-pop-chip {
  padding: 4px 6px;
  border-radius: 7px;
  border: 1px solid var(--border, rgba(255,255,255,0.12));
  background: var(--secondary, rgba(255,255,255,0.06));
  color: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}
.agy-cs-pop-chip:hover {
  border-color: var(--primary, #D97757);
  color: var(--primary, #D97757);
}
.agy-cs-pop-chip[data-active="true"] {
  background: color-mix(in srgb, var(--primary, #D97757) 18%, transparent);
  border-color: color-mix(in srgb, var(--primary, #D97757) 55%, transparent);
  color: var(--primary, #D97757);
}
.agy-cs-pop-sw {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.22);
  flex-shrink: 0;
}
.agy-cs-pop-sep {
  height: 1px;
  background: var(--border, rgba(255,255,255,0.1));
  margin: 4px 2px;
}

/* Pixel Mascot Companion perched on Composer (19-sheet dual-layer Clawd + Cat + Stack) */
#agy-cs-mascot {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2147482400;
  pointer-events: none;
  user-select: none;
  touch-action: none;
  will-change: transform, opacity;
  transform-origin: center bottom;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.28));
  transition: filter 180ms ease, opacity 140ms ease;
}
#agy-cs-mascot .agy-cs-crab-sprite,
#agy-cs-mascot .agy-cs-cat-slot {
  pointer-events: auto;
  cursor: grab;
}
#agy-cs-mascot .agy-cs-crab-sprite:active,
#agy-cs-mascot .agy-cs-cat-slot:active {
  cursor: grabbing;
}
#agy-cs-mascot[data-tucked="true"],
#agy-cs-mascot[data-tucked="true"] * {
  opacity: 0 !important;
  pointer-events: none !important;
}
#agy-cs-mascot:hover {
  filter: drop-shadow(0 3px 8px color-mix(in srgb, var(--primary, #D97757) 55%, rgba(0,0,0,0.3)));
}
@keyframes agy-cs-rainbow {
  0% { filter: hue-rotate(0deg) drop-shadow(0 0 8px #D97757); }
  100% { filter: hue-rotate(360deg) drop-shadow(0 0 8px #D97757); }
}
#agy-cs-mascot[data-rainbow="true"] {
  animation: agy-cs-rainbow 1.2s linear infinite;
}
.agy-cs-crab-stage {
  position: relative;
  overflow: visible;
  image-rendering: pixelated;
}
.agy-cs-crab-sprite {
  position: absolute;
  overflow: hidden;
  image-rendering: pixelated;
}
.agy-cs-crab-strip {
  position: relative;
  display: block;
  background-repeat: no-repeat;
  image-rendering: pixelated;
  will-change: transform;
}
.agy-cs-crab-strip::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--muted-foreground, #88929f);
  -webkit-mask: var(--agy-cs-crab-ink, none) no-repeat 0 0 / 100% 100%;
  mask: var(--agy-cs-crab-ink, none) no-repeat 0 0 / 100% 100%;
  image-rendering: pixelated;
}
.agy-cs-stack-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 0;
}
.agy-cs-stack-top {
  margin-bottom: -14px;
  z-index: 2;
}
.agy-cs-mascot-bubble {
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%) translateY(-4px);
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  background: var(--popover, #242320);
  color: var(--primary, #D97757);
  border: 1px solid var(--border, rgba(255,255,255,0.14));
  pointer-events: none;
  opacity: 0;
  transition: opacity 180ms ease, transform 200ms cubic-bezier(0.22, 1.2, 0.36, 1);
}
.agy-cs-mascot-bubble[data-show="true"] {
  opacity: 1;
  transform: translateX(-50%) translateY(-8px);
}

/* 2D Character-Matrix Ripple Sea Canvas (clipped strictly to home/conversation-view) */
#agy-cs-ripple-canvas {
  position: fixed;
  pointer-events: none;
  z-index: 1;
}

/* Mascot click particle sparks */
@keyframes agy-cs-spark-up {
  0% { opacity: 1; transform: translate3d(0, 0, 0) scale(0.7); }
  100% { opacity: 0; transform: translate3d(var(--dx, 0px), var(--dy, -26px), 0) scale(1.25); }
}
.agy-cs-spark {
  position: fixed;
  pointer-events: none;
  z-index: 2147482450;
  font-size: 13px;
  font-weight: 700;
  animation: agy-cs-spark-up 680ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@media (prefers-reduced-motion: reduce) {
  .agy-cs-topbar-pop,
  #agy-cs-mascot[data-rainbow="true"],
  .agy-cs-spark {
    animation: none !important;
  }
  .agy-cs-topbar-pill:hover,
  .agy-cs-topbar-pill:active {
    transform: none !important;
  }
}

.agy-cs-topbar-pill[data-has-update="true"] {
  border-color: var(--primary, #D97757);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary, #D97757) 40%, transparent), 0 2px 10px rgba(0, 0, 0, 0.22);
}
.agy-cs-pop-update {
  background: color-mix(in srgb, var(--primary, #D97757) 16%, transparent) !important;
  border-color: color-mix(in srgb, var(--primary, #D97757) 45%, transparent) !important;
  color: var(--primary, #D97757) !important;
  font-weight: 600 !important;
}

/* In-app floating update reminder toast */
#agy-cs-update-toast {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 2147482460;
  max-width: 340px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 11px 13px;
  border-radius: 13px;
  background: var(--popover, #242320);
  color: var(--popover-foreground, #ECEBE4);
  border: 1px solid color-mix(in srgb, var(--primary, #D97757) 52%, var(--border, rgba(255,255,255,0.16)));
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36);
  font-family: var(--font-sans, system-ui, sans-serif);
  animation: agy-cs-pop-in 200ms cubic-bezier(0.22, 1.2, 0.36, 1) both;
}
.agy-cs-upd-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--popover-foreground, #ECEBE4);
}
.agy-cs-upd-sub {
  font-size: 11px;
  color: var(--muted-foreground, #A3A096);
  margin-top: 2px;
}
.agy-cs-upd-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.agy-cs-upd-btn {
  border-radius: 8px;
  padding: 5px 11px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
}
.agy-cs-upd-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}
.agy-cs-upd-primary {
  background: var(--primary, #D97757);
  color: var(--primary-foreground, #191817);
}
.agy-cs-upd-ghost {
  background: transparent;
  color: var(--muted-foreground, #A3A096);
  border-color: var(--border, rgba(255,255,255,0.14));
}
.agy-cs-upd-ghost:hover {
  color: var(--popover-foreground, #ECEBE4);
}
@media (prefers-reduced-motion: reduce) {
  #agy-cs-update-toast {
    animation: none !important;
  }
}

/* Long Code Block Auto-Collapse (supports both .md-code-surface and standalone pre) */
[data-agy-cs-collapsible="true"] {
  position: relative !important;
}
[data-agy-cs-collapsed="true"] {
  max-height: 280px !important;
  overflow: hidden !important;
}
[data-agy-cs-collapsed="true"]::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 76px;
  pointer-events: none;
  background: linear-gradient(to bottom, transparent, ${p ? p.codeBg : 'var(--card)'});
}
.agy-cs-code-toggle {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--primary, #D97757) 45%, var(--border, rgba(255,255,255,0.16)));
  background: var(--popover, #242320);
  color: var(--foreground, #ECEBE4);
  font-family: var(--font-sans, system-ui, sans-serif);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  z-index: 8;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32);
}
[data-agy-cs-collapsed="false"] > .agy-cs-code-toggle {
  position: sticky;
  bottom: 10px;
  margin: 6px auto 6px;
  display: flex;
  width: fit-content;
  left: auto;
  transform: none;
}
.agy-cs-code-toggle:hover {
  border-color: var(--primary, #D97757);
  color: var(--primary, #D97757);
}
`);

  if (settings.compactBottomSpace !== false) {
    parts.push(`
/* Fix Antigravity native excessive bottom spacer (min-height: calc(75cqh - 50px)) on the last turn */
[data-testid="autoscroll-viewport"] .flex.items-start[style*="min-height"][style*="cqh"],
[data-testid="autoscroll-viewport"] .flex.items-start[style*="min-height"][style*="vh"] {
  min-height: 0 !important;
  padding-bottom: 48px !important;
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

  // Panel drag-resize fast path: fx-client sets html[data-agy-cs-resizing] while a resize handle is dragged.
  // Heavy per-frame repaint effects are suspended so layout stays at native speed, then restored on release.
  parts.push(`
html[data-agy-cs-resizing] [data-agy-claude-caret-layer],
html[data-agy-cs-resizing] #agy-cs-mascot {
  visibility: hidden !important;
}
html[data-agy-cs-resizing] [data-agy-claude-caret-layer],
html[data-agy-cs-resizing] [data-testid="agent-input-box"],
html[data-agy-cs-resizing] .surface-composer-card {
  transition: none !important;
}
html[data-agy-cs-resizing] [data-testid="agent-input-box"],
html[data-agy-cs-resizing] .surface-composer-card,
html[data-agy-cs-resizing] [role="menu"],
html[data-agy-cs-resizing] [role="listbox"],
html[data-agy-cs-resizing] [data-radix-popper-content-wrapper] > div {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
html[data-agy-cs-resizing] [data-testid="conversation-view"],
html[data-agy-cs-resizing] .agy-home {
  background-image: none !important;
}
`);

  if (settings.customCss && settings.customCss.trim()) {
    parts.push(`\n/* User Custom CSS */\n${settings.customCss}\n`);
  }

  return parts.join('\n');
}
