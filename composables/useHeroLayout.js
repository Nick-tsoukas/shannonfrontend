import { ref, computed } from 'vue'

const heroLayout = ref('bottom-left')
const heroImageMode = ref('ghost') // 'show' | 'ghost' | 'hide'
const activeHero = ref('three') // 'one' | 'two' | 'three'
const heroImageOpacity = ref(1) // 0 to 1
const heroBackgroundImage = ref('/shannonhero3.avif')
const heroTextClipEnabled = ref(true) // clip-path text with petals.jpg
const heroShaderEnabled = ref(true) // shader background overlay

const backgroundImages = [
  { value: '/forest-image.jpg', label: 'Forest', position: '50% 35%' },
  { value: '/shannonhero2.webp', label: 'Shannon 2', position: '50% 50%' },
  { value: '/shannonhero3.avif', label: 'Shannon 3', position: '50% 0%' }
]

const heroComponents = [
  { value: 'one', label: 'Hero 1', description: 'Forest background, classic layout' },
  { value: 'two', label: 'Hero 2', description: 'Shannon portrait, asymmetric split' },
  { value: 'three', label: 'Hero 3', description: 'Coming soon' }
]

const layouts = [
  { value: 'bottom-left', label: 'Bottom Left', description: 'Text at bottom left corner' },
  { value: 'bottom-right', label: 'Bottom Right', description: 'Text at bottom right corner' },
  { value: 'minimal-center', label: 'Minimal', description: 'Minimal centered at bottom' },
  { value: 'split-left', label: 'Split Left', description: 'Text on left third, vertical center' }
]

export function useHeroLayout() {
  const heroImagePosition = computed(() => {
    const img = backgroundImages.find(i => i.value === heroBackgroundImage.value)
    return img?.position || '50% 50%'
  })

  function setLayout(layout) {
    if (layouts.find(l => l.value === layout)) {
      heroLayout.value = layout
    }
  }

  function nextLayout() {
    const currentIndex = layouts.findIndex(l => l.value === heroLayout.value)
    const nextIndex = (currentIndex + 1) % layouts.length
    heroLayout.value = layouts[nextIndex].value
  }

  function prevLayout() {
    const currentIndex = layouts.findIndex(l => l.value === heroLayout.value)
    const prevIndex = (currentIndex - 1 + layouts.length) % layouts.length
    heroLayout.value = layouts[prevIndex].value
  }

  function cycleImageMode() {
    const modes = ['show', 'ghost', 'hide']
    const currentIndex = modes.indexOf(heroImageMode.value)
    const nextIndex = (currentIndex + 1) % modes.length
    heroImageMode.value = modes[nextIndex]
  }

  function setImageMode(mode) {
    if (['show', 'ghost', 'hide'].includes(mode)) {
      heroImageMode.value = mode
    }
  }

  function setActiveHero(hero) {
    if (heroComponents.find(h => h.value === hero)) {
      activeHero.value = hero
    }
  }

  function setImageOpacity(opacity) {
    heroImageOpacity.value = Math.max(0, Math.min(1, opacity))
  }

  function setBackgroundImage(image) {
    if (backgroundImages.find(i => i.value === image)) {
      heroBackgroundImage.value = image
    }
  }

  function toggleTextClip() {
    heroTextClipEnabled.value = !heroTextClipEnabled.value
  }

  function toggleShader() {
    heroShaderEnabled.value = !heroShaderEnabled.value
  }

  function nextHero() {
    const currentIndex = heroComponents.findIndex(h => h.value === activeHero.value)
    const nextIndex = (currentIndex + 1) % heroComponents.length
    activeHero.value = heroComponents[nextIndex].value
  }

  function prevHero() {
    const currentIndex = heroComponents.findIndex(h => h.value === activeHero.value)
    const prevIndex = (currentIndex - 1 + heroComponents.length) % heroComponents.length
    activeHero.value = heroComponents[prevIndex].value
  }

  return {
    heroLayout,
    heroImageMode,
    heroImageOpacity,
    heroBackgroundImage,
    heroImagePosition,
    heroTextClipEnabled,
    heroShaderEnabled,
    activeHero,
    layouts,
    heroComponents,
    backgroundImages,
    setLayout,
    nextLayout,
    prevLayout,
    cycleImageMode,
    setImageMode,
    setImageOpacity,
    setBackgroundImage,
    toggleTextClip,
    toggleShader,
    setActiveHero,
    nextHero,
    prevHero
  }
}
