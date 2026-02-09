import { ref } from 'vue'

const heroLayout = ref('bottom-left')
const heroImageMode = ref('ghost') // 'show' | 'ghost' | 'hide'

const layouts = [
  { value: 'bottom-left', label: 'Bottom Left', description: 'Text at bottom left corner' },
  { value: 'bottom-right', label: 'Bottom Right', description: 'Text at bottom right corner' },
  { value: 'minimal-center', label: 'Minimal', description: 'Minimal centered at bottom' },
  { value: 'split-left', label: 'Split Left', description: 'Text on left third, vertical center' }
]

export function useHeroLayout() {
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

  return {
    heroLayout,
    heroImageMode,
    layouts,
    setLayout,
    nextLayout,
    prevLayout,
    cycleImageMode,
    setImageMode
  }
}
