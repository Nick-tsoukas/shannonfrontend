/* ============================================
   SHANNON TEHYA MORPH ENGINE
   Continuous Visual Morph System
   
   Three Moods: Night (0) → Twilight (0.5) → Dream (1)
   ============================================ */

import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { DEFAULT_MORPH_PALETTES, getMorphPaletteName } from '~/theme/palettes'

// Singleton state - shared across all component instances
const state = reactive({
  mode: 'scroll',           // 'scroll' | 'time' | 'manual'
  manualTarget: 'night',    // 'night' | 'twilight' | 'dream'
  morph: 0,                 // Current interpolated value (0-1)
  targetMorph: 0,           // Target value to interpolate toward
  initialized: false,
  sections: new Map(),      // Registered MorphSection instances
  // Debug state
  debug: {
    sectionCount: 0,
    intersectingCount: 0,
    dominantSection: null,
    dominantTarget: null,
    scrollProgress: 0,
    usingFallback: false
  }
})

// Palettes - use imported defaults directly, reactive wrapper for Strapi override
// Keys: night, twilight, dream (no day)
const palettes = reactive({
  get night() { return DEFAULT_MORPH_PALETTES.night },
  get twilight() { return DEFAULT_MORPH_PALETTES.twilight },
  get dream() { return DEFAULT_MORPH_PALETTES.dream }
})

// Animation frame ID for cleanup
let animationFrameId = null
let timeUpdateInterval = null

/**
 * Interpolate between two RGB values
 * @param {[number, number, number]} a 
 * @param {[number, number, number]} b 
 * @param {number} t - Interpolation factor (0-1)
 * @returns {[number, number, number]}
 */
function lerpRGB(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ]
}

/**
 * Interpolate between two numbers
 * @param {number} a 
 * @param {number} b 
 * @param {number} t 
 * @returns {number}
 */
function lerp(a, b, t) {
  return a + (b - a) * t
}

/**
 * Blend two palette token sets
 * @param {Object} a - First palette
 * @param {Object} b - Second palette
 * @param {number} t - Blend factor (0-1)
 * @returns {Object} Blended palette
 */
function blendPalettes(a, b, t) {
  return {
    bg: lerpRGB(a.bg, b.bg, t),
    fg: lerpRGB(a.fg, b.fg, t),
    muted: lerpRGB(a.muted, b.muted, t),
    accent: lerpRGB(a.accent, b.accent, t),
    glow: lerpRGB(a.glow, b.glow, t),
    gradA: lerpRGB(a.gradA, b.gradA, t),
    gradB: lerpRGB(a.gradB, b.gradB, t),
    overlay: lerp(a.overlay, b.overlay, t),
    vignette: lerp(a.vignette, b.vignette, t),
    grain: lerp(a.grain, b.grain, t),
    bloom: lerp(a.bloom ?? 1, b.bloom ?? 1, t),
    letterSpacing: lerp(a.letterSpacing ?? 0, b.letterSpacing ?? 0, t)
  }
}

/**
 * Ease-in cubic for dramatic Dream ramp
 * Pulls harder near the end for dimension shift feeling
 * @param {number} t - Linear value 0-1
 * @returns {number} Eased value
 */
function easeInCubic(t) {
  return t * t * t
}

/**
 * Get blended palette based on morph value
 * Night (0) → Twilight (0.5) → Dream (1)
 * Night↔Twilight: smooth linear blend
 * Twilight↔Dream: easeInCubic for dramatic pull into Dream
 * @param {number} morph 
 * @returns {Object}
 */
function getBlendedPalette(morph) {
  const clamped = Math.max(0, Math.min(1, morph))
  
  if (clamped <= 0.5) {
    // Blend night → twilight (0 to 0.5 maps to 0 to 1)
    // Smooth linear transition
    const t = clamped * 2
    return blendPalettes(palettes.night, palettes.twilight, t)
  } else {
    // Blend twilight → dream (0.5 to 1 maps to 0 to 1)
    // Apply easeInCubic for dramatic pull into Dream dimension
    const linearT = (clamped - 0.5) * 2
    const easedT = easeInCubic(linearT)
    return blendPalettes(palettes.twilight, palettes.dream, easedT)
  }
}

/**
 * Apply palette tokens to CSS variables
 * @param {Object} tokens 
 */
function applyTokens(tokens) {
  if (typeof document === 'undefined') return
  
  const root = document.documentElement.style
  
  // RGB values as space-separated for CSS rgb() usage
  root.setProperty('--bg', tokens.bg.join(' '))
  root.setProperty('--fg', tokens.fg.join(' '))
  root.setProperty('--muted', tokens.muted.join(' '))
  root.setProperty('--accent', tokens.accent.join(' '))
  root.setProperty('--glow', tokens.glow.join(' '))
  root.setProperty('--gradA', tokens.gradA.join(' '))
  root.setProperty('--gradB', tokens.gradB.join(' '))
  
  // Numeric values
  root.setProperty('--overlay', tokens.overlay.toString())
  root.setProperty('--vignette', tokens.vignette.toString())
  root.setProperty('--grain', tokens.grain.toString())
  root.setProperty('--bloom', tokens.bloom.toString())
  root.setProperty('--letter-spacing', `${tokens.letterSpacing}em`)
}

/**
 * Time schedule for morph modes (can be overridden by Strapi later)
 * @type {Object}
 */
const TIME_SCHEDULE = {
  twilight: { start: 17, end: 20 },  // 5pm - 8pm (sunset/blue hour)
  night: { start: 20, end: 24 },     // 8pm - midnight
  dream: { start: 0, end: 5 },       // midnight - 5am
  // 5am - 5pm defaults to night (calm cinematic baseline)
}

/**
 * Get target morph based on current hour (time mode)
 * Night (0) → Twilight (0.5) → Dream (1)
 * @returns {number}
 */
function getTimeMorph() {
  const hour = new Date().getHours()
  
  // Twilight: 5pm - 8pm (sunset/blue hour)
  if (hour >= TIME_SCHEDULE.twilight.start && hour < TIME_SCHEDULE.twilight.end) {
    return 0.5
  }
  // Night: 8pm - midnight
  if (hour >= TIME_SCHEDULE.night.start && hour < TIME_SCHEDULE.night.end) {
    return 0
  }
  // Dream: midnight - 5am
  if (hour >= TIME_SCHEDULE.dream.start && hour < TIME_SCHEDULE.dream.end) {
    return 1
  }
  // Default (5am - 5pm): Night baseline (calm cinematic)
  return 0
}

/**
 * Get target morph from manual selection
 * @param {string} target 
 * @returns {number}
 */
function getManualMorph(target) {
  switch (target) {
    case 'night': return 0
    case 'twilight': return 0.5
    case 'dream': return 1
    default: return 0
  }
}

/**
 * Calculate target morph from registered sections
 * Uses weighted average with squared ratio for stronger dominance
 * Includes Dream snap rule and fallback scroll mapping
 * @returns {number}
 */
function getSectionMorph() {
  state.debug.sectionCount = state.sections.size
  
  if (state.sections.size === 0) {
    state.debug.usingFallback = true
    return getScrollFallback()
  }
  
  let totalWeight = 0
  let weightedSum = 0
  let intersectingCount = 0
  let dominantSection = null
  let dominantWeight = 0
  let dreamIntersecting = false
  let dreamRatio = 0
  
  for (const [id, section] of state.sections) {
    if (section.ratio > 0.01) { // Minimum threshold to count as intersecting
      intersectingCount++
      
      // Squared ratio for stronger dominance of highly visible sections
      const weight = (section.ratio * section.ratio) * (section.priority || 1)
      weightedSum += section.targetMorph * weight
      totalWeight += weight
      
      // Track dominant section for debug
      if (weight > dominantWeight) {
        dominantWeight = weight
        dominantSection = id
      }
      
      // Track Dream section specifically
      if (section.targetMorph === 1) {
        dreamIntersecting = true
        dreamRatio = Math.max(dreamRatio, section.ratio)
      }
    }
  }
  
  state.debug.intersectingCount = intersectingCount
  state.debug.dominantSection = dominantSection
  
  // DREAM SNAP RULE: If Dream section is visible enough, force Dream
  if (dreamIntersecting && dreamRatio >= 0.2) {
    console.log('[MorphEngine] Dream snap rule triggered, ratio:', dreamRatio)
    state.debug.dominantTarget = 'dream (snap)'
    state.debug.usingFallback = false
    return 1.0
  }
  
  // If no meaningful intersections, use fallback
  if (totalWeight < 0.01) {
    state.debug.usingFallback = true
    state.debug.dominantTarget = 'fallback'
    return getScrollFallback()
  }
  
  state.debug.usingFallback = false
  const sectionMorph = weightedSum / totalWeight
  
  // Blend with fallback for robustness (80% section, 20% scroll position)
  const fallback = getScrollFallback()
  const blendedMorph = sectionMorph * 0.85 + fallback * 0.15
  
  state.debug.dominantTarget = sectionMorph.toFixed(2)
  
  return blendedMorph
}

/**
 * Fallback scroll-based morph calculation
 * Maps scroll position 0-100% to morph 0-1
 * @returns {number}
 */
function getScrollFallback() {
  if (typeof window === 'undefined') return 0.5
  
  const scrollY = window.scrollY || window.pageYOffset
  const docHeight = document.documentElement.scrollHeight
  const viewportHeight = window.innerHeight
  const maxScroll = Math.max(1, docHeight - viewportHeight)
  
  const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll))
  state.debug.scrollProgress = scrollProgress
  
  // Map scroll 0-1 to morph 0-1 (NOT capped at 0.5!)
  return scrollProgress
}

/**
 * Animation loop - smooth interpolation
 */
function animationLoop() {
  // Smooth interpolation toward target
  const diff = state.targetMorph - state.morph
  if (Math.abs(diff) > 0.001) {
    state.morph += diff * 0.08
    state.morph = Math.max(0, Math.min(1, state.morph))
  }
  
  // Apply blended palette
  const blended = getBlendedPalette(state.morph)
  applyTokens(blended)
  
  animationFrameId = requestAnimationFrame(animationLoop)
}

/**
 * Update target based on current mode
 */
function updateTarget() {
  switch (state.mode) {
    case 'manual':
      state.targetMorph = getManualMorph(state.manualTarget)
      break
    case 'time':
      state.targetMorph = getTimeMorph()
      break
    case 'scroll':
      const sectionMorph = getSectionMorph()
      if (sectionMorph !== null) {
        state.targetMorph = sectionMorph
      }
      // If no sections, keep current target
      break
  }
}

/**
 * Save settings to localStorage
 */
function saveSettings() {
  if (typeof localStorage === 'undefined') return
  
  localStorage.setItem('st_morph_mode', state.mode)
  localStorage.setItem('st_morph_manualTarget', state.manualTarget)
}

/**
 * Load settings from localStorage
 */
function loadSettings() {
  if (typeof localStorage === 'undefined') return
  
  const savedMode = localStorage.getItem('st_morph_mode')
  const savedTarget = localStorage.getItem('st_morph_manualTarget')
  
  if (savedMode && ['scroll', 'time', 'manual'].includes(savedMode)) {
    state.mode = savedMode
  }
  if (savedTarget && ['night', 'twilight', 'dream'].includes(savedTarget)) {
    state.manualTarget = savedTarget
  }
}

/**
 * Main composable export
 */
export function useMorphTheme() {
  // Computed values
  const currentPaletteName = computed(() => getMorphPaletteName(state.morph))
  const morphPercent = computed(() => Math.round(state.morph * 100))
  const targetPercent = computed(() => Math.round(state.targetMorph * 100))
  
  /**
   * Set morph mode
   * @param {'scroll' | 'time' | 'manual'} mode 
   */
  function setMode(mode) {
    if (['scroll', 'time', 'manual'].includes(mode)) {
      state.mode = mode
      updateTarget()
      saveSettings()
    }
  }
  
  /**
   * Set manual target palette
   * @param {'night' | 'twilight' | 'dream'} target 
   */
  function setManualTarget(target) {
    if (['night', 'twilight', 'dream'].includes(target)) {
      state.manualTarget = target
      if (state.mode === 'manual') {
        updateTarget()
      }
      saveSettings()
    }
  }
  
  /**
   * Set scroll target morph directly (for scroll-based control)
   * @param {number} value 
   */
  function setScrollTargetMorph(value) {
    if (state.mode === 'scroll') {
      state.targetMorph = Math.max(0, Math.min(1, value))
    }
  }
  
  /**
   * Register a MorphSection
   * @param {string} id 
   * @param {Object} config 
   */
  function registerSection(id, config) {
    const targetMorph = config.targetMorph ?? 0.5
    console.log(`[MorphEngine] Section registered: ${id}, target: ${targetMorph}, priority: ${config.priority}`)
    state.sections.set(id, {
      targetMorph,
      priority: config.priority ?? 1,
      ratio: 0,
      target: config.target || 'unknown'
    })
    state.debug.sectionCount = state.sections.size
  }
  
  /**
   * Update section intersection ratio
   * @param {string} id 
   * @param {number} ratio 
   */
  function updateSectionRatio(id, ratio) {
    const section = state.sections.get(id)
    if (section) {
      const prevRatio = section.ratio
      section.ratio = ratio
      
      // Log significant changes
      if (Math.abs(ratio - prevRatio) > 0.1) {
        console.log(`[MorphEngine] Section ${id} ratio: ${ratio.toFixed(2)}, target: ${section.targetMorph}`)
      }
      
      if (state.mode === 'scroll') {
        updateTarget()
      }
    }
  }
  
  /**
   * Unregister a MorphSection
   * @param {string} id 
   */
  function unregisterSection(id) {
    console.log(`[MorphEngine] Section unregistered: ${id}`)
    state.sections.delete(id)
    state.debug.sectionCount = state.sections.size
  }
  
  /**
   * Get debug info for ProducerPanel
   * @returns {Object}
   */
  function getDebugInfo() {
    const sections = []
    for (const [id, section] of state.sections) {
      sections.push({
        id: id.slice(-6),
        target: section.target,
        targetMorph: section.targetMorph,
        ratio: section.ratio,
        priority: section.priority
      })
    }
    return {
      ...state.debug,
      sections
    }
  }
  
  /**
   * Update palettes (for Strapi integration)
   * Accepts { night, twilight, dream } palette objects
   * Call this with data fetched from Strapi CMS
   * @param {Object} newPalettes 
   */
  function setPalettes(newPalettes) {
    // Strapi-ready: inject palettes without changing engine logic
    if (newPalettes.night) Object.assign(palettes.night, newPalettes.night)
    if (newPalettes.twilight) Object.assign(palettes.twilight, newPalettes.twilight)
    if (newPalettes.dream) Object.assign(palettes.dream, newPalettes.dream)
  }
  
  /**
   * Initialize the morph engine
   */
  function init() {
    if (state.initialized) return
    
    loadSettings()
    updateTarget()
    
    // Start animation loop
    animationFrameId = requestAnimationFrame(animationLoop)
    
    // Time mode update interval
    timeUpdateInterval = setInterval(() => {
      if (state.mode === 'time') {
        updateTarget()
      }
    }, 60000)
    
    state.initialized = true
  }
  
  /**
   * Cleanup (call on app unmount if needed)
   */
  function destroy() {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId)
    }
    if (timeUpdateInterval) {
      clearInterval(timeUpdateInterval)
    }
    state.initialized = false
  }
  
  return {
    // State (reactive)
    state,
    palettes,
    
    // Computed
    currentPaletteName,
    morphPercent,
    targetPercent,
    
    // Methods
    setMode,
    setManualTarget,
    setScrollTargetMorph,
    registerSection,
    updateSectionRatio,
    unregisterSection,
    setPalettes,
    init,
    destroy,
    getDebugInfo
  }
}
