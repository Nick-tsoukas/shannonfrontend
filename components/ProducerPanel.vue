<template>
  <Teleport to="body">
    <Transition name="panel">
      <div
        v-if="visible"
        class="fixed bottom-6 right-6 z-50 w-80 rounded-2xl morph-glass morph-glow-border p-4 max-h-[90vh] overflow-y-auto"
      >
        <!-- Header -->
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-semibold tracking-wide uppercase text-[rgb(var(--fg))]">
            Morph Engine
          </h3>
          <button
            @click="visible = false"
            class="w-6 h-6 rounded-full flex items-center justify-center text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--fg)/0.1)] transition-colors"
          >
            ✕
          </button>
        </div>

        <!-- Mode Toggle -->
        <div class="mb-4">
          <label class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider mb-2 block">
            Mode
          </label>
          <div class="flex gap-1 p-1 rounded-lg bg-[rgb(var(--fg)/0.05)]">
            <button
              v-for="m in modes"
              :key="m.value"
              @click="setMode(m.value)"
              :class="[
                'flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-all',
                state.mode === m.value
                  ? 'bg-[rgb(var(--accent))] text-white shadow-lg'
                  : 'text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]'
              ]"
            >
              {{ m.label }}
            </button>
          </div>
        </div>

        <!-- Manual Palette Selection -->
        <Transition name="fade">
          <div v-if="state.mode === 'manual'" class="mb-4">
            <label class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider mb-2 block">
              Palette
            </label>
            <div class="flex gap-2">
              <button
                v-for="p in paletteOptions"
                :key="p.value"
                @click="setManualTarget(p.value)"
                :class="[
                  'flex-1 py-2 px-3 text-xs font-medium rounded-lg border transition-all',
                  state.manualTarget === p.value
                    ? 'border-[rgb(var(--accent))] bg-[rgb(var(--accent)/0.15)] text-[rgb(var(--accent))]'
                    : 'border-[rgb(var(--fg)/0.1)] text-[rgb(var(--muted))] hover:border-[rgb(var(--fg)/0.2)]'
                ]"
              >
                {{ p.label }}
              </button>
            </div>
          </div>
        </Transition>

        <!-- Stats Display -->
        <div class="grid grid-cols-2 gap-3 pt-3 border-t border-[rgb(var(--fg)/0.1)]">
          <div>
            <div class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider mb-1">
              Morph
            </div>
            <div class="text-lg font-mono font-bold text-[rgb(var(--fg))]">
              {{ morphPercent }}%
            </div>
          </div>
          <div>
            <div class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider mb-1">
              Target
            </div>
            <div class="text-lg font-mono font-bold text-[rgb(var(--accent))]">
              {{ targetPercent }}%
            </div>
          </div>
        </div>

        <!-- Active Palette Indicator -->
        <div class="mt-3 pt-3 border-t border-[rgb(var(--fg)/0.1)]">
          <div class="flex items-center justify-between">
            <span class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider">
              Active
            </span>
            <span class="text-sm font-semibold text-[rgb(var(--glow))] morph-glow-text">
              {{ currentPaletteName }}
            </span>
          </div>
        </div>

        <!-- Hero Component Selector -->
        <div class="mt-3 pt-3 border-t border-[rgb(var(--fg)/0.1)]">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider">
              Hero Component
            </span>
            <div class="flex gap-1">
              <button 
                @click="prevHero"
                class="w-6 h-6 rounded flex items-center justify-center text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--fg)/0.1)] transition-colors"
              >
                ←
              </button>
              <button 
                @click="nextHero"
                class="w-6 h-6 rounded flex items-center justify-center text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--fg)/0.1)] transition-colors"
              >
                →
              </button>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-1">
            <button
              v-for="hero in heroComponents"
              :key="hero.value"
              @click="setActiveHero(hero.value)"
              :title="hero.description"
              :class="[
                'py-1.5 px-1 text-[10px] font-medium rounded transition-all truncate',
                activeHero === hero.value
                  ? 'bg-[rgb(var(--accent))] text-white'
                  : 'bg-[rgb(var(--fg)/0.05)] text-[rgb(var(--muted))] hover:bg-[rgb(var(--fg)/0.1)]'
              ]"
            >
              {{ hero.label }}
            </button>
          </div>
          
          <!-- Image Opacity Slider -->
          <div class="mt-3">
            <div class="flex items-center justify-between mb-1">
              <span class="text-[10px] text-[rgb(var(--muted))] uppercase tracking-wider">
                Image Opacity
              </span>
              <span class="text-[10px] font-mono text-[rgb(var(--fg))]">
                {{ Math.round(heroImageOpacity * 100) }}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              :value="heroImageOpacity * 100"
              @input="setImageOpacity($event.target.value / 100)"
              class="opacity-slider w-full"
            />
          </div>

          <!-- Background Image Selector -->
          <div class="mt-3">
            <div class="flex items-center justify-between mb-1">
              <span class="text-[10px] text-[rgb(var(--muted))] uppercase tracking-wider">
                Background Image
              </span>
            </div>
            <div class="grid grid-cols-3 gap-1">
              <button
                v-for="img in backgroundImages"
                :key="img.value"
                @click="setBackgroundImage(img.value)"
                :class="[
                  'py-1.5 px-1 text-[10px] font-medium rounded transition-all truncate',
                  heroBackgroundImage === img.value
                    ? 'bg-[rgb(var(--accent))] text-white'
                    : 'bg-[rgb(var(--fg)/0.05)] text-[rgb(var(--muted))] hover:bg-[rgb(var(--fg)/0.1)]'
                ]"
              >
                {{ img.label }}
              </button>
            </div>
          </div>

          <!-- Effect Toggles -->
          <div class="mt-3 flex gap-2">
            <button
              @click="toggleTextClip"
              :class="[
                'flex-1 py-1.5 px-2 text-[10px] font-medium rounded transition-all',
                heroTextClipEnabled
                  ? 'bg-[rgb(var(--accent))] text-white'
                  : 'bg-[rgb(var(--fg)/0.05)] text-[rgb(var(--muted))] hover:bg-[rgb(var(--fg)/0.1)]'
              ]"
            >
              Petals Text
            </button>
            <button
              @click="toggleShader"
              :class="[
                'flex-1 py-1.5 px-2 text-[10px] font-medium rounded transition-all',
                heroShaderEnabled
                  ? 'bg-[rgb(var(--accent))] text-white'
                  : 'bg-[rgb(var(--fg)/0.05)] text-[rgb(var(--muted))] hover:bg-[rgb(var(--fg)/0.1)]'
              ]"
            >
              Shader
            </button>
          </div>
        </div>

        <!-- Hero Layout Selector (for Hero 1) -->
        <div v-if="activeHero === 'one'" class="mt-3 pt-3 border-t border-[rgb(var(--fg)/0.1)]">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider">
              Hero 1 Layout
            </span>
            <div class="flex gap-1">
              <button 
                @click="cycleImageMode"
                :title="`Image: ${heroImageMode}`"
                :class="[
                  'px-2 h-6 rounded flex items-center justify-center transition-colors text-[10px] font-medium uppercase',
                  heroImageMode === 'show' 
                    ? 'text-[rgb(var(--accent))] bg-[rgb(var(--accent)/0.15)]' 
                    : heroImageMode === 'ghost'
                    ? 'text-[rgb(var(--glow))] bg-[rgb(var(--glow)/0.15)]'
                    : 'text-[rgb(var(--muted))] bg-[rgb(var(--fg)/0.05)]'
                ]"
              >
                {{ heroImageMode === 'show' ? 'IMG' : heroImageMode === 'ghost' ? 'GHO' : 'OFF' }}
              </button>
              <button 
                @click="prevLayout"
                class="w-6 h-6 rounded flex items-center justify-center text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--fg)/0.1)] transition-colors"
              >
                ←
              </button>
              <button 
                @click="nextLayout"
                class="w-6 h-6 rounded flex items-center justify-center text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))] hover:bg-[rgb(var(--fg)/0.1)] transition-colors"
              >
                →
              </button>
            </div>
          </div>
          <div class="grid grid-cols-4 gap-1">
            <button
              v-for="layout in heroLayouts"
              :key="layout.value"
              @click="setHeroLayout(layout.value)"
              :title="layout.description"
              :class="[
                'py-1.5 px-1 text-[10px] font-medium rounded transition-all truncate',
                heroLayout === layout.value
                  ? 'bg-[rgb(var(--accent))] text-white'
                  : 'bg-[rgb(var(--fg)/0.05)] text-[rgb(var(--muted))] hover:bg-[rgb(var(--fg)/0.1)]'
              ]"
            >
              {{ layout.label.split(' ')[0] }}
            </button>
          </div>
        </div>

        <!-- Morph Progress Bar -->
        <div class="mt-3">
          <div class="h-1.5 rounded-full bg-[rgb(var(--fg)/0.1)] overflow-hidden">
            <div
              class="h-full rounded-full bg-gradient-to-r from-[rgb(var(--accent))] to-[rgb(var(--glow))] transition-all duration-100"
              :style="{ width: `${morphPercent}%` }"
            />
          </div>
          <div class="flex justify-between mt-1 text-[10px] text-[rgb(var(--muted))]">
            <span>Night</span>
            <span>Twilight</span>
            <span>Dream</span>
          </div>
        </div>

        <!-- DEBUG: Scroll Mode Details -->
        <div v-if="state.mode === 'scroll'" class="mt-3 pt-3 border-t border-[rgb(var(--fg)/0.1)]">
          <div class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider mb-2">
            Scroll Debug
          </div>
          
          <div class="space-y-1 text-xs font-mono">
            <div class="flex justify-between">
              <span class="text-[rgb(var(--muted))]">Sections:</span>
              <span class="text-[rgb(var(--fg))]">{{ debugInfo.sectionCount }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[rgb(var(--muted))]">Intersecting:</span>
              <span class="text-[rgb(var(--fg))]">{{ debugInfo.intersectingCount }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[rgb(var(--muted))]">Scroll %:</span>
              <span class="text-[rgb(var(--fg))]">{{ (debugInfo.scrollProgress * 100).toFixed(0) }}%</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[rgb(var(--muted))]">Dominant:</span>
              <span class="text-[rgb(var(--accent))]">{{ debugInfo.dominantTarget || 'none' }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[rgb(var(--muted))]">Fallback:</span>
              <span :class="debugInfo.usingFallback ? 'text-yellow-400' : 'text-[rgb(var(--fg))]'">
                {{ debugInfo.usingFallback ? 'YES' : 'no' }}
              </span>
            </div>
          </div>

          <!-- Section List -->
          <div v-if="debugInfo.sections && debugInfo.sections.length > 0" class="mt-2 pt-2 border-t border-[rgb(var(--fg)/0.05)]">
            <div class="text-[10px] text-[rgb(var(--muted))] uppercase tracking-wider mb-1">
              Sections
            </div>
            <div class="space-y-1">
              <div 
                v-for="sec in debugInfo.sections" 
                :key="sec.id"
                class="flex items-center gap-2 text-[10px] font-mono"
              >
                <span 
                  class="w-2 h-2 rounded-full"
                  :class="sec.ratio > 0.1 ? 'bg-green-400' : 'bg-[rgb(var(--muted))]'"
                />
                <span class="text-[rgb(var(--muted))]">{{ sec.target }}</span>
                <span class="text-[rgb(var(--fg))]">{{ (sec.ratio * 100).toFixed(0) }}%</span>
                <span class="text-[rgb(var(--accent))]">→{{ sec.targetMorph }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useMorphTheme } from '~/composables/useMorphTheme'
import { useHeroLayout } from '~/composables/useHeroLayout'
import { useIntroSection } from '~/composables/useIntroSection'

const {
  state,
  currentPaletteName,
  morphPercent,
  targetPercent,
  setMode,
  setManualTarget,
  getDebugInfo
} = useMorphTheme()

const {
  heroLayout,
  heroImageMode,
  heroImageOpacity,
  heroBackgroundImage,
  heroTextClipEnabled,
  heroShaderEnabled,
  activeHero,
  layouts: heroLayouts,
  heroComponents,
  backgroundImages,
  setLayout: setHeroLayout,
  nextLayout,
  prevLayout,
  cycleImageMode,
  setImageOpacity,
  setBackgroundImage,
  toggleTextClip,
  toggleShader,
  setActiveHero,
  nextHero,
  prevHero
} = useHeroLayout()

const {
  showIntroShader,
  toggleIntroShader
} = useIntroSection()

// Reactive debug info
const debugInfo = computed(() => getDebugInfo())

const visible = ref(false)

const modes = [
  { value: 'scroll', label: 'Scroll' },
  { value: 'time', label: 'Time' },
  { value: 'manual', label: 'Manual' }
]

const paletteOptions = [
  { value: 'night', label: 'Night' },
  { value: 'twilight', label: 'Twilight' },
  { value: 'dream', label: 'Dream' }
]

// Check for ?panel=1 query param
function checkQueryParam() {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  if (params.get('panel') === '1') {
    visible.value = true
  }
}

// Keyboard shortcut handler
function handleKeydown(e) {
  if (e.key === 'p' || e.key === 'P') {
    // Don't trigger if typing in an input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
    visible.value = !visible.value
  }
}

onMounted(() => {
  checkQueryParam()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
/* Panel enter/leave transitions */
.panel-enter-active,
.panel-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}

/* Fade transition for manual palette section */
.fade-enter-active,
.fade-leave-active {
  transition: all 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* Opacity slider styling */
.opacity-slider {
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  border-radius: 3px;
  background: rgba(var(--fg), 0.1);
  outline: none;
  cursor: pointer;
}

.opacity-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgb(var(--accent));
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(var(--accent), 0.3);
  transition: transform 0.15s ease;
}

.opacity-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
}

.opacity-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgb(var(--accent));
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 6px rgba(var(--accent), 0.3);
}
</style>
