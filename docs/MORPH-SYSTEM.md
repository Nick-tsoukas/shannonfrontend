# Shannon Tehya Morph System Documentation

> A continuous visual morph engine that transitions between three moods: Night, Twilight, and Dream.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [File Structure](#file-structure)
4. [Palettes](#palettes)
5. [Morph Engine](#morph-engine)
6. [CSS Variables](#css-variables)
7. [Components](#components)
8. [Modes](#modes)
9. [How It Works](#how-it-works)
10. [Strapi Integration](#strapi-integration)
11. [Troubleshooting](#troubleshooting)

---

## Overview

The Morph System is NOT a simple light/dark theme toggle. It's a **continuous visual morph engine** that smoothly interpolates between three palette states based on scroll position, time of day, or manual override.

### The Three Moods

| Mood | Morph Value | Character |
|------|-------------|-----------|
| **Night** | `0.0` | Deep purple-black, cinematic violet, controlled glow |
| **Twilight** | `0.5` | Purple dusk, rose-violet accents, blue hour feeling |
| **Dream** | `1.0` | Electric black void, neon green + purple, heavy bloom |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     PALETTES (Data)                         │
│                  theme/palettes.js                          │
│       Night ←──────── Twilight ←──────── Dream               │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   MORPH ENGINE                              │
│            composables/useMorphTheme.js                     │
│                                                             │
│  ┌─────────┐    ┌─────────────┐    ┌──────────────┐        │
│  │  Mode   │───▶│ targetMorph │───▶│ morph (0-1)  │        │
│  └─────────┘    └─────────────┘    └──────┬───────┘        │
│   scroll│time│manual                      │                 │
│                                           ▼                 │
│                              ┌────────────────────┐         │
│                              │ blendPalettes()    │         │
│                              │ Night↔Twilight↔Dream│        │
│                              └─────────┬──────────┘         │
│                                        │                    │
│                                        ▼                    │
│                              ┌────────────────────┐         │
│                              │ applyTokens()      │         │
│                              │ → CSS Variables    │         │
│                              └────────────────────┘         │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   CSS LAYER                                 │
│            assets/css/morph-theme.css                       │
│                                                             │
│  --bg, --fg, --accent, --glow, --vignette, --bloom, etc.   │
│                                                             │
│  .morph-ambient  │  .morph-vignette  │  .morph-bloom       │
│  .morph-grain    │  .morph-glow-text │  .morph-chromatic   │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   COMPONENTS                                │
│                                                             │
│  MorphSection.vue  ─── Drives scroll-based morphing         │
│  ProducerPanel.vue ─── Debug/control panel (press P)        │
│  HeroSection.vue   ─── Uses morph CSS variables             │
└─────────────────────────────────────────────────────────────┘
```

---

## File Structure

```
front/
├── assets/css/
│   └── morph-theme.css      # CSS variables + ambient layers
├── theme/
│   └── palettes.js          # Palette data (Strapi-ready)
├── composables/
│   └── useMorphTheme.js     # Core morph engine
├── components/
│   ├── MorphSection.vue     # Scroll-driven section wrapper
│   └── ProducerPanel.vue    # Debug control panel
├── plugins/
│   └── morph-theme.client.js # Initializes engine on client
└── docs/
    └── MORPH-SYSTEM.md      # This file
```

---

## Palettes

### Location: `theme/palettes.js`

Each palette contains these tokens:

```javascript
{
  // Colors (RGB arrays)
  bg: [r, g, b],        // Background
  fg: [r, g, b],        // Foreground/text
  muted: [r, g, b],     // Muted text
  accent: [r, g, b],    // Primary accent
  glow: [r, g, b],      // Glow/bloom color
  gradA: [r, g, b],     // Gradient start
  gradB: [r, g, b],     // Gradient end
  
  // Effect intensities (0-1)
  overlay: 0.0-1.0,     // Overlay opacity
  vignette: 0.0-1.0,    // Vignette strength
  grain: 0.0-1.0,       // Grain opacity
  bloom: 0.5-2.0,       // Bloom intensity multiplier
  letterSpacing: 0-0.1  // Letter spacing in em
}
```

### Current Palette Values

---

## � NIGHT (morph = 0.0)

**Mood:** Cinematic deep purple stage. Shannon under the stage lights — intense, focused, magnetic.

| Token | RGB | Hex | Description |
|-------|-----|-----|-------------|
| **bg** | `18, 14, 32` | `#120E20` | Deep purple-black |
| **fg** | `230, 225, 240` | `#E6E1F0` | Soft white with violet |
| **muted** | `130, 120, 160` | `#8278A0` | Muted violet |
| **accent** | `147, 75, 235` | `#934BEB` | Electric violet |
| **glow** | `140, 90, 230` | `#8C5AE6` | Neon purple glow |
| **gradA** | `24, 18, 45` | `#18122D` | Dark violet |
| **gradB** | `32, 22, 55` | `#201637` | Slightly lighter violet |

| Effect | Value | Description |
|--------|-------|-------------|
| overlay | `0.1` | Subtle |
| vignette | `0.15` | Light edge darkening |
| grain | `0.025` | Minimal texture |
| bloom | `0.8` | Controlled glow |
| letterSpacing | `0` | Normal |

---

## � TWILIGHT (morph = 0.5)

**Mood:** Sunset / Blue hour / Purple dusk. The sky fades to night — cinematic, nostalgic, deeply purple.

| Token | RGB | Hex | Description |
|-------|-----|-----|-------------|
| **bg** | `28, 20, 48` | `#1C1430` | Deeper purple with warmth |
| **fg** | `245, 240, 250` | `#F5F0FA` | Brighter white |
| **muted** | `180, 150, 190` | `#B496BE` | Warmer muted violet |
| **accent** | `200, 80, 180` | `#C850B4` | Rose-violet (sunset pink) |
| **glow** | `180, 100, 220` | `#B464DC` | Warm purple glow |
| **gradA** | `45, 25, 70` | `#2D1946` | Dusk purple |
| **gradB** | `60, 30, 90` | `#3C1E5A` | Twilight violet with rose |

| Effect | Value | Description |
|--------|-------|-------------|
| overlay | `0.15` | Moderate |
| vignette | `0.25` | Noticeable edge darkening |
| grain | `0.04` | Subtle texture |
| bloom | `1.2` | Enhanced glow |
| letterSpacing | `0.02em` | Slightly wider |

---

## ✨ DREAM (morph = 1.0)

**Mood:** Electric black neon surreal. Shannon in the dream state — transcendent, otherworldly, infinite.

| Token | RGB | Hex | Description |
|-------|-----|-----|-------------|
| **bg** | `2, 0, 8` | `#020008` | True black void |
| **fg** | `255, 255, 255` | `#FFFFFF` | Pure white |
| **muted** | `180, 220, 200` | `#B4DCC8` | Ethereal mint-violet |
| **accent** | `0, 255, 128` | `#00FF80` | **Neon green (electric)** |
| **glow** | `180, 0, 255` | `#B400FF` | **Neon purple glow** |
| **gradA** | `0, 10, 20` | `#000A14` | Deep void with cyan hint |
| **gradB** | `20, 0, 40` | `#140028` | Purple edge |

| Effect | Value | Description |
|--------|-------|-------------|
| overlay | `0.5` | Heavy |
| vignette | `0.85` | Strong edge darkening |
| grain | `0.1` | Visible texture |
| bloom | `2.5` | **Intense glow** |
| letterSpacing | `0.1em` | Wider, ethereal |

---

## Visual Comparison

```
NIGHT                  TWILIGHT               DREAM
─────────────────────────────────────────────────────────────
Background:
#120E20 (purple-black) #1C1430 (dusk purple)  #020008 (void)
███████████████        ███████████████        ███████████████

Accent:
#934BEB (violet)       #C850B4 (rose-violet)  #00FF80 (neon green)
███████████████        ███████████████        ███████████████

Glow:
#8C5AE6 (neon purple)  #B464DC (warm purple)  #B400FF (electric purple)
███████████████        ███████████████        ███████████████

Bloom:     0.8×              1.2×                  2.5×
Vignette:  15%               25%                   85%
```

---

## Color Philosophy

- **Purple is the core identity** across all moods
- **Night:** Deep purple-black with violet accents — cinematic baseline
- **Twilight:** Warm rose-violet dusk — blue hour feeling
- **Dream:** Electric neon void — dimension shift with green + purple

The transition from Twilight to Dream is the most dramatic:
- Background goes from dusk purple to true black void
- Accent shifts from rose-violet to electric neon green
- Glow intensifies from warm purple to electric purple
- Bloom more than doubles in intensity

---

## Morph Engine

### Location: `composables/useMorphTheme.js`

### State

```javascript
state = {
  mode: 'scroll' | 'time' | 'manual',
  manualTarget: 'night' | 'twilight' | 'dream',
  morph: 0.0-1.0,           // Current interpolated value
  targetMorph: 0.0-1.0,     // Target to animate toward
  initialized: false,
  sections: Map             // Registered MorphSection instances
}
```

### Key Functions

| Function | Purpose |
|----------|---------|
| `init()` | Starts the animation loop and loads saved settings |
| `setMode(mode)` | Switch between scroll/time/manual modes |
| `setManualTarget(target)` | Set night/twilight/dream in manual mode |
| `registerSection(id, config)` | Register a MorphSection for scroll tracking |
| `updateSectionRatio(id, ratio)` | Update intersection ratio from IntersectionObserver |
| `blendPalettes(a, b, t)` | Interpolate between two palettes |
| `applyTokens(tokens)` | Write blended values to CSS variables |

### Interpolation

The morph value (0-1) maps to palettes like this:

```
morph: 0.0 ────────── 0.5 ────────── 1.0
       │              │              │
      Night ────────Twilight────────Dream
       
0.0-0.5: Linear blend Night → Twilight (smooth)
0.5-1.0: EaseInCubic blend Twilight → Dream (dramatic pull)
```

The Dream transition uses `easeInCubic(t) = t * t * t` for a dramatic pull into the Dream dimension — it ramps slowly at first, then accelerates hard toward full Dream mode.

### Animation Loop

```javascript
function animationLoop() {
  // Smooth interpolation (easing factor 0.08)
  state.morph += (state.targetMorph - state.morph) * 0.08
  
  // Get blended palette
  const blended = getBlendedPalette(state.morph)
  
  // Apply to CSS
  applyTokens(blended)
  
  requestAnimationFrame(animationLoop)
}
```

---

## CSS Variables

### Location: `assets/css/morph-theme.css`

### Variables Set by Engine

```css
:root {
  /* Colors (space-separated RGB for use with rgb()) */
  --bg: 250 248 255;
  --fg: 30 20 50;
  --muted: 120 100 140;
  --accent: 138 43 226;
  --glow: 180 100 255;
  --gradA: 240 230 255;
  --gradB: 220 200 245;
  
  /* Effect intensities */
  --overlay: 0.05;
  --vignette: 0.15;
  --grain: 0.03;
  --bloom: 1;
  --letter-spacing: 0em;
}
```

### Using Variables in Components

```html
<!-- Tailwind arbitrary values -->
<div class="bg-[rgb(var(--bg))]">
<p class="text-[rgb(var(--fg))]">
<span class="text-[rgb(var(--accent))]">
<div class="border-[rgb(var(--fg)/0.1)]">
```

### Ambient Layer Classes

| Class | Purpose |
|-------|---------|
| `.morph-ambient` | Full-screen gradient background |
| `.morph-vignette` | Radial vignette overlay |
| `.morph-grain` | Subtle noise texture |
| `.morph-bloom` | Glow/bloom effect layer |

### Utility Classes

| Class | Purpose |
|-------|---------|
| `.morph-transition` | Smooth color transitions |
| `.morph-glow-text` | Text glow effect (scales with bloom) |
| `.morph-chromatic` | Chromatic aberration text effect |
| `.morph-glow-border` | Glowing border effect |
| `.morph-glass` | Frosted glass panel effect |

---

## Components

### MorphSection.vue

Wraps content sections and drives scroll-based morphing.

```vue
<MorphSection target="dream" :priority="1">
  <!-- Content here -->
</MorphSection>
```

**Props:**
- `target`: `'night' | 'twilight' | 'dream'` — Target palette
- `targetMorph`: `number (0-1)` — Direct morph value (overrides target)
- `priority`: `number` — Weight for intersection calculations
- `minHeight`: `string` — Minimum height (e.g., '100vh')

**How it works:**
1. Registers with morph engine on mount
2. Creates IntersectionObserver with 21 thresholds (0, 0.05, 0.1, ... 1.0)
3. Reports intersection ratio to engine
4. Engine calculates weighted average of all visible sections

### ProducerPanel.vue

Debug control panel for testing morph modes.

**Access:**
- Press `P` key to toggle
- Add `?panel=1` to URL

**Features:**
- Mode toggle (Scroll/Time/Manual)
- Manual palette selection
- Live morph percentage display
- Progress bar visualization

---

## Modes

### 1. Scroll Mode (Default)

The morph value is determined by which `MorphSection` components are visible.

```
┌─────────────────────┐
│   Hero (Night)      │ ← 80% visible, priority 1.5
├─────────────────────┤
│   Night Section     │ ← 20% visible, priority 1
├─────────────────────┤
│   Twilight Section  │ ← 0% visible
├─────────────────────┤
│   Dream Section     │ ← 0% visible
└─────────────────────┘

Weighted average uses squared ratios for stronger dominance.
Dream snap rule: If Dream section is ≥20% visible, force targetMorph = 1.0
```

### 2. Time Mode

Automatic based on hour of day:

| Time | Morph | Palette |
|------|-------|---------|
| 5am - 5pm | 0.0 | Night (calm baseline) |
| 5pm - 8pm | 0.5 | Twilight (sunset/blue hour) |
| 8pm - midnight | 0.0 | Night |
| midnight - 5am | 1.0 | Dream |

Updates every 60 seconds. Schedule can be overridden via Strapi.

### 3. Manual Mode

Direct control via ProducerPanel or API:

```javascript
const { setMode, setManualTarget } = useMorphTheme()
setMode('manual')
setManualTarget('dream')
```

---

## How It Works

### Initialization Flow

```
1. App loads
2. morph-theme.client.js plugin runs
3. Calls useMorphTheme().init()
4. Loads saved mode/target from localStorage
5. Starts requestAnimationFrame loop
6. MorphSection components register themselves
7. IntersectionObserver reports visibility
8. Engine calculates targetMorph
9. Animation loop interpolates morph → targetMorph
10. blendPalettes() creates interpolated tokens
11. applyTokens() writes to document.documentElement.style
12. CSS variables update → UI morphs
```

### Persistence

Settings saved to localStorage:
- `st_morph_mode` — Current mode
- `st_morph_manualTarget` — Manual target palette

---

## Strapi Integration

The system is designed for CMS control. To integrate with Strapi v4:

### 1. Create Strapi Content Type

```javascript
// Strapi: api/theme-config/content-types/theme-config/schema.json
{
  "kind": "singleType",
  "collectionName": "theme_configs",
  "attributes": {
    "night": { "type": "json" },
    "twilight": { "type": "json" },
    "dream": { "type": "json" }
  }
}
```

### 2. Fetch and Apply

```javascript
// In a plugin or composable
const { setPalettes } = useMorphTheme()
const config = useRuntimeConfig()

if (config.public.strapiEnabled) {
  const data = await $fetch(`${config.public.strapiUrl}/api/theme-config`)
  setPalettes(data)
}
```

### 3. Runtime Config

```javascript
// nuxt.config.js
runtimeConfig: {
  public: {
    strapiUrl: 'http://localhost:1337',
    strapiEnabled: false
  }
}
```

---

## Troubleshooting

### Palette changes not applying

**Cause:** Singleton state cached at module load.

**Fix:** Hard refresh browser (Ctrl+Shift+R)

### Dream looks same as Night

**Check:**
1. Open ProducerPanel (press P)
2. Switch to Manual mode
3. Select Dream
4. Verify morph reaches 100%

If still same, the palette values may need more contrast. Current Dream uses:
- `bg: [2, 0, 8]` (near black)
- `accent: [255, 0, 200]` (hot magenta)
- `glow: [0, 255, 255]` (cyan)

### Scroll mode not working

**Check:**
1. MorphSection components are wrapping content
2. Sections have `target` prop set
3. Mode is set to 'scroll' in ProducerPanel

### Grain causing flicker

The grain is now static (no animation). If you see flicker, check for other animated elements or conflicting CSS.

---

## Quick Reference

### Add a new morph section

```vue
<MorphSection target="night" :priority="1" class="min-h-screen">
  <YourContent />
</MorphSection>
```

### Style with morph variables

```html
<div class="bg-[rgb(var(--bg))] text-[rgb(var(--fg))]">
  <h1 class="text-[rgb(var(--accent))] morph-glow-text">
    Title
  </h1>
</div>
```

### Access morph state in component

```javascript
const { state, morphPercent, currentPaletteName } = useMorphTheme()
// state.morph — current value 0-1
// morphPercent — current value as percentage
// currentPaletteName — 'night' | 'twilight' | 'dream'
```

### Force a specific palette

```javascript
const { setMode, setManualTarget } = useMorphTheme()
setMode('manual')
setManualTarget('dream')
```

---

*Last updated: February 2026*
