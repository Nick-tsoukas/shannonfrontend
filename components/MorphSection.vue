<template>
  <section ref="sectionRef" class="morph-section" :style="sectionStyle">
    <slot />
    <!-- Debug badge (only when panel is open) -->
    <div 
      v-if="showDebug" 
      class="absolute top-2 left-2 z-50 px-2 py-1 rounded text-xs font-mono bg-black/70 text-white"
    >
      {{ props.target || 'custom' }} | {{ (currentRatio * 100).toFixed(0) }}%
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useMorphTheme } from '~/composables/useMorphTheme'

const props = defineProps({
  /** Target palette: 'night' | 'twilight' | 'dream' */
  target: {
    type: String,
    default: null,
    validator: (v) => v === null || ['night', 'twilight', 'dream'].includes(v)
  },
  /** Direct target morph value (0-1), overrides target prop */
  targetMorph: {
    type: Number,
    default: null
  },
  /** Priority weight for intersection calculations */
  priority: {
    type: Number,
    default: 1
  },
  /** Minimum height for the section (ensures it can intersect) */
  minHeight: {
    type: String,
    default: null
  },
  /** Show debug badge */
  debug: {
    type: Boolean,
    default: false
  }
})

const sectionRef = ref(null)
const sectionId = ref(`morph-section-${Math.random().toString(36).slice(2, 9)}`)
const currentRatio = ref(0)
const showDebug = ref(false)

const { registerSection, updateSectionRatio, unregisterSection } = useMorphTheme()

// Compute actual target morph value
// Night (0) → Twilight (0.5) → Dream (1)
const computedTargetMorph = computed(() => {
  if (props.targetMorph !== null) {
    return props.targetMorph
  }
  if (props.target) {
    switch (props.target) {
      case 'night': return 0
      case 'twilight': return 0.5
      case 'dream': return 1
    }
  }
  return 0 // Default to night
})

// Section style with optional min-height
const sectionStyle = computed(() => {
  if (props.minHeight) {
    return { minHeight: props.minHeight }
  }
  return {}
})

let observer = null

// Check for debug panel query param
function checkDebugMode() {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  showDebug.value = props.debug || params.get('panel') === '1'
}

onMounted(() => {
  checkDebugMode()
  
  // Register this section with the morph engine
  registerSection(sectionId.value, {
    targetMorph: computedTargetMorph.value,
    priority: props.priority,
    target: props.target || `custom-${computedTargetMorph.value}`
  })
  
  // Set up IntersectionObserver with permissive thresholds
  // Using rootMargin to account for headers/overlays
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        currentRatio.value = entry.intersectionRatio
        updateSectionRatio(sectionId.value, entry.intersectionRatio)
      }
    },
    {
      // Permissive thresholds for better detection
      threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0],
      // Shrink the root by 10% top/bottom to prevent sticky header dominance
      rootMargin: '-10% 0px -10% 0px'
    }
  )
  
  if (sectionRef.value) {
    observer.observe(sectionRef.value)
    console.log(`[MorphSection] Observing: ${sectionId.value}, target: ${props.target}, morph: ${computedTargetMorph.value}`)
  }
})

onUnmounted(() => {
  if (observer && sectionRef.value) {
    observer.unobserve(sectionRef.value)
    observer.disconnect()
  }
  unregisterSection(sectionId.value)
})

// Listen for 'P' key to toggle debug
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'p' || e.key === 'P') {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        showDebug.value = !showDebug.value
      }
    }
  })
}
</script>

<style scoped>
.morph-section {
  position: relative;
}
</style>
