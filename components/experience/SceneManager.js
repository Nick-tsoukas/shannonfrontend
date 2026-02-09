/**
 * SceneManager.js - Scene switching system for FOREST and GALLERY
 * 
 * Manages smooth crossfade transitions between scenes.
 * Supports query params and keyboard shortcuts.
 */

export const SCENES = {
  FOREST: 'forest',
  GALLERY: 'gallery'
}

/**
 * Create the scene manager
 */
export function createSceneManager({ initialScene = null, galleryEnabled = true } = {}) {
  // Parse query params for initial scene
  let currentScene = SCENES.FOREST
  let targetScene = SCENES.FOREST
  let mix = 0 // 0 = FOREST, 1 = GALLERY
  let transitionSpeed = 0.8 // units per second (1.5-2.5s transition)
  
  // Check query params
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search)
    
    // ?gallery=0 disables gallery completely
    if (params.get('gallery') === '0') {
      galleryEnabled = false
    }
    
    // ?gallery=1 forces gallery start
    if (params.get('gallery') === '1' && galleryEnabled) {
      currentScene = SCENES.GALLERY
      targetScene = SCENES.GALLERY
      mix = 1
    }
    
    // ?scene=forest|gallery
    const sceneParam = params.get('scene')
    if (sceneParam === 'gallery' && galleryEnabled) {
      currentScene = SCENES.GALLERY
      targetScene = SCENES.GALLERY
      mix = 1
    } else if (sceneParam === 'forest') {
      currentScene = SCENES.FOREST
      targetScene = SCENES.FOREST
      mix = 0
    }
    
    // Override with initialScene if provided
    if (initialScene && galleryEnabled) {
      if (initialScene === SCENES.GALLERY) {
        currentScene = SCENES.GALLERY
        targetScene = SCENES.GALLERY
        mix = 1
      }
    }
  }

  /**
   * Smoothstep for smooth transitions
   */
  function smoothstep(t) {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }

  /**
   * Update the scene transition
   * @param {number} dt - Delta time in seconds
   */
  function update(dt) {
    const targetMix = targetScene === SCENES.GALLERY ? 1 : 0
    
    if (Math.abs(mix - targetMix) > 0.001) {
      const direction = targetMix > mix ? 1 : -1
      mix += direction * transitionSpeed * dt
      mix = Math.max(0, Math.min(1, mix))
      
      // Update current scene based on mix
      if (mix >= 0.5 && currentScene !== SCENES.GALLERY) {
        currentScene = SCENES.GALLERY
      } else if (mix < 0.5 && currentScene !== SCENES.FOREST) {
        currentScene = SCENES.FOREST
      }
    } else {
      mix = targetMix
    }
    
    return {
      scene: currentScene,
      mix: smoothstep(mix),
      rawMix: mix,
      isTransitioning: Math.abs(mix - targetMix) > 0.001
    }
  }

  /**
   * Set the target scene
   */
  function setScene(scene) {
    if (!galleryEnabled && scene === SCENES.GALLERY) return
    targetScene = scene
  }

  /**
   * Toggle between FOREST and GALLERY
   */
  function toggle() {
    if (!galleryEnabled) return currentScene
    targetScene = targetScene === SCENES.FOREST ? SCENES.GALLERY : SCENES.FOREST
    return targetScene
  }

  /**
   * Get current state
   */
  function getState() {
    return {
      scene: currentScene,
      targetScene,
      mix: smoothstep(mix),
      rawMix: mix,
      galleryEnabled,
      isTransitioning: Math.abs(mix - (targetScene === SCENES.GALLERY ? 1 : 0)) > 0.001
    }
  }

  /**
   * Check if gallery is enabled
   */
  function isGalleryEnabled() {
    return galleryEnabled
  }

  return {
    update,
    setScene,
    toggle,
    getState,
    isGalleryEnabled,
    SCENES
  }
}
