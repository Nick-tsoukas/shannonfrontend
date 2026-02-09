/* ============================================
   SHANNON TEHYA MORPH PALETTES
   Deep Purple Signature • Strapi-Ready Data Model
   
   Three Moods: Night → Twilight → Dream
   ============================================ */

/**
 * RGB tuple type: [red, green, blue] where each value is 0-255
 * @typedef {[number, number, number]} RGB
 */

/**
 * Palette tokens for a single mood state
 * @typedef {Object} PaletteTokens
 * @property {RGB} bg - Background color
 * @property {RGB} fg - Foreground/text color
 * @property {RGB} muted - Muted text color
 * @property {RGB} accent - Primary accent color
 * @property {RGB} glow - Glow/bloom color
 * @property {RGB} gradA - Gradient start color
 * @property {RGB} gradB - Gradient end color
 * @property {number} overlay - Overlay intensity (0-1)
 * @property {number} vignette - Vignette intensity (0-1)
 * @property {number} grain - Grain intensity (0-1)
 * @property {number} bloom - Bloom intensity multiplier
 * @property {number} letterSpacing - Letter spacing in em
 */

/**
 * Complete morph palette set containing all three moods
 * @typedef {Object} MorphPaletteSet
 * @property {PaletteTokens} night - Night mood (morph = 0.0) - Cinematic baseline
 * @property {PaletteTokens} twilight - Twilight mood (morph = 0.5) - Sunset/blue hour
 * @property {PaletteTokens} dream - Dream mood (morph = 1.0) - Electric neon void
 */

// TODO: Replace DEFAULT_MORPH_PALETTES with data fetched from Strapi
// Example: const palettes = await $fetch('/api/theme-config')
// The Strapi content type should mirror the MorphPaletteSet structure
// This allows full CMS control over the visual identity
// Use setPalettes(palettesFromCMS) to inject without changing engine logic

/**
 * Default morph palettes - Shannon's deep purple signature
 * @type {MorphPaletteSet}
 */
export const DEFAULT_MORPH_PALETTES = {
  /**
   * NIGHT (morph = 0.0) - Cinematic deep dark stage
   * Very dark, subtle violet undertones, minimal glow
   * The calm baseline - moody and cinematic
   */
  night: {
    bg: [8, 6, 16],             // Very dark purple-black
    fg: [220, 215, 230],        // Soft white with violet
    muted: [100, 90, 130],      // Darker muted violet
    accent: [120, 60, 180],     // Darker violet accent
    glow: [100, 60, 160],       // Subtle purple glow
    gradA: [12, 8, 24],         // Very dark violet
    gradB: [18, 12, 32],        // Slightly lighter but still dark
    overlay: 0.08,
    vignette: 0.2,
    grain: 0.02,
    bloom: 0.5,
    letterSpacing: 0
  },

  /**
   * TWILIGHT (morph = 0.5) - Dusk / Blue hour
   * Darker than before, subtle purple undertones
   * Moody cinematic blue hour - not too bright
   */
  twilight: {
    bg: [14, 10, 28],           // Dark purple
    fg: [235, 230, 245],        // Soft white
    muted: [140, 120, 160],     // Muted violet
    accent: [160, 70, 150],     // Darker rose-violet
    glow: [140, 80, 180],       // Subtle purple glow
    gradA: [22, 14, 42],        // Dark dusk purple
    gradB: [32, 18, 55],        // Twilight violet
    overlay: 0.12,
    vignette: 0.3,
    grain: 0.03,
    bloom: 0.9,
    letterSpacing: 0.02
  },

  /**
   * DREAM (morph = 1.0) - Electric black neon surreal
   * Electric void with neon green + neon purple, optional cyan
   * Dimension shift - completely different from Twilight
   */
  dream: {
    bg: [2, 0, 8],              // True black void
    fg: [255, 255, 255],        // Pure white
    muted: [180, 220, 200],     // Ethereal mint-violet
    accent: [0, 255, 128],      // Neon green (electric)
    glow: [180, 0, 255],        // Neon purple glow
    gradA: [0, 10, 20],         // Deep void with cyan hint
    gradB: [20, 0, 40],         // Purple edge
    overlay: 0.5,
    vignette: 0.85,
    grain: 0.1,
    bloom: 2.5,                 // Strong bloom intensity
    letterSpacing: 0.1          // More letter spacing in em
  }
}

/**
 * Palette names for UI display
 */
export const PALETTE_NAMES = {
  night: 'Night',
  twilight: 'Twilight',
  dream: 'Dream'
}

/**
 * Morph value to palette name mapping
 * @param {number} morph - Current morph value (0-1)
 * @returns {string} Active palette name
 */
export function getMorphPaletteName(morph) {
  if (morph < 0.25) return 'night'
  if (morph < 0.75) return 'twilight'
  return 'dream'
}
