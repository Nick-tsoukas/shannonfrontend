<template>
  <div class="experience-page">
    <!-- Fullscreen Canvas -->
    <canvas ref="canvasRef" class="fixed inset-0 w-full h-full" />

    <!-- Tap to Begin Overlay -->
    <Transition name="fade">
      <div 
        v-if="!started" 
        class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90"
        :class="rendererReady ? 'cursor-pointer' : 'cursor-wait'"
        @click="rendererReady && beginExperience()"
      >
        <div class="text-center px-6">
          <h1 class="text-4xl md:text-6xl font-bold text-white mb-4" style="font-family: var(--font-display);">
            Enter Experience
          </h1>
          <p class="text-xl md:text-2xl text-purple-300 mb-8">
            {{ rendererReady ? 'Tap to begin "Change"' : 'Loading...' }}
          </p>
          <p class="text-sm text-gray-500">
            🎧 Headphones recommended
          </p>
        </div>
      </div>
    </Transition>

    <!-- Error Overlay -->
    <div 
      v-if="error" 
      class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95"
    >
      <div class="text-center px-6 max-w-lg">
        <div class="text-6xl mb-6">⚠️</div>
        <h2 class="text-2xl font-bold text-red-400 mb-4">Audio Not Found</h2>
        <p class="text-gray-300 mb-6">{{ error }}</p>
        <NuxtLink 
          to="/" 
          class="inline-block px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors"
        >
          Back to Home
        </NuxtLink>
      </div>
    </div>

    <!-- Debug Overlay -->
    <div 
      v-if="started && !error" 
      class="fixed top-4 right-4 z-40 flex flex-col items-end gap-1 text-xs font-mono"
    >
      <div 
        class="px-3 py-1 rounded-full"
        :class="rendererType === 'WebGPU' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'"
      >
        {{ rendererType }}
      </div>
      <div 
        v-if="rendererType === 'WebGPU' && particleCount > 0"
        class="px-3 py-1 rounded-full"
        :class="forestEnabled ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'"
      >
        {{ forestEnabled ? `✨ ${particleCount.toLocaleString()}` : '✨ OFF' }}
      </div>
      <div 
        v-if="rendererType === 'WebGPU' && galleryEnabled"
        class="px-3 py-1 rounded-full"
        :class="currentScene === 'gallery' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-gray-500/20 text-gray-400'"
      >
        {{ currentScene === 'gallery' ? '🌍 Gallery' : '🌲 Forest' }}
      </div>
    </div>

    <!-- Gallery Toggle Button -->
    <Transition name="fade">
      <button
        v-if="started && !error && rendererType === 'WebGPU' && galleryEnabled"
        @click="toggleScene"
        class="fixed top-4 left-4 z-40 px-4 py-2 rounded-full text-sm font-medium transition-all"
        :class="currentScene === 'gallery' 
          ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30' 
          : 'bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30'"
      >
        {{ currentScene === 'gallery' ? '← Return to Forest' : 'Enter Earth Gallery →' }}
      </button>
    </Transition>

    <!-- Gallery Navigation Hint -->
    <Transition name="fade">
      <div
        v-if="started && !error && currentScene === 'gallery' && showGalleryHint"
        class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 text-center pointer-events-none"
      >
        <div class="bg-black/70 backdrop-blur-sm rounded-xl px-8 py-6 text-white">
          <p class="text-lg mb-2">Click to navigate</p>
          <p class="text-sm text-gray-400">WASD to move • Mouse to look</p>
          <p class="text-xs text-gray-500 mt-2">ESC to release cursor</p>
        </div>
      </div>
    </Transition>

    <!-- Fullscreen Earth Fact Overlay -->
    <Transition name="fact-fullscreen">
      <div
        v-if="started && !error && currentScene === 'gallery' && currentFact"
        class="fixed inset-0 z-50 flex items-center justify-center"
        @click="dismissFact"
      >
        <!-- Darkened background -->
        <div class="absolute inset-0 bg-black/85 backdrop-blur-sm" />
        
        <!-- Content container -->
        <div class="relative z-10 w-full max-w-4xl mx-4 flex flex-col md:flex-row items-center gap-8 p-6">
          <!-- Image -->
          <div class="fact-image-container w-full md:w-1/2 aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl shadow-green-500/20 border border-green-500/20">
            <img 
              :src="currentFact.image" 
              :alt="currentFact.title"
              class="w-full h-full object-cover"
            />
          </div>
          
          <!-- Fact text -->
          <div class="fact-text-container w-full md:w-1/2 text-center md:text-left">
            <div class="text-5xl mb-4 animate-pulse">🌍</div>
            <h3 class="text-2xl md:text-3xl font-bold text-green-400 mb-4">{{ currentFact.title }}</h3>
            <p class="text-white/90 text-lg md:text-xl leading-relaxed mb-6">{{ currentFact.fact }}</p>
            <p v-if="currentFact.sourceLabel" class="text-sm text-gray-500 mb-6">— {{ currentFact.sourceLabel }}</p>
            <p class="text-xs text-gray-600 animate-pulse">Press any key or click to continue...</p>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Interaction Prompt -->
    <Transition name="fade">
      <div
        v-if="started && !error && currentScene === 'gallery' && canInteract && !currentFact"
        class="fixed bottom-32 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
      >
        <div class="bg-black/70 backdrop-blur-sm rounded-full px-6 py-3 text-white flex items-center gap-3">
          <span class="text-green-400 font-bold">F</span>
          <span>Press to learn about Earth</span>
        </div>
      </div>
    </Transition>

    <!-- Facts Progress -->
    <Transition name="fade">
      <div
        v-if="started && !error && currentScene === 'gallery'"
        class="fixed top-4 left-1/2 -translate-x-1/2 z-40"
      >
        <div class="bg-black/50 backdrop-blur-sm rounded-full px-4 py-2 text-sm text-white/80">
          🌱 {{ collectedFacts }} / {{ totalFacts }} Earth Facts
        </div>
      </div>
    </Transition>

    <!-- Missing Images Warning -->
    <Transition name="fade">
      <div
        v-if="started && !error && currentScene === 'gallery' && galleryLoadError"
        class="fixed bottom-24 left-4 z-40 max-w-sm"
      >
        <div class="bg-yellow-500/20 backdrop-blur-sm rounded-lg px-4 py-3 text-yellow-400 text-sm">
          <p class="font-medium mb-1">📁 Gallery images not found</p>
          <p class="text-xs text-yellow-300/70">
            Add images to /public/gallery/earth/ (01.jpg, 02.jpg, etc.)
          </p>
        </div>
      </div>
    </Transition>

    <!-- Controls -->
    <Transition name="slide-up">
      <div 
        v-if="started && !error" 
        class="fixed bottom-0 left-0 right-0 z-40 p-4 md:p-6"
      >
        <div class="max-w-xl mx-auto">
          <!-- Progress Bar -->
          <div 
            class="h-1 bg-white/10 rounded-full mb-4 cursor-pointer overflow-hidden"
            @click="seekTo"
            ref="progressBarRef"
          >
            <div 
              class="h-full bg-gradient-to-r from-purple-500 to-green-400 rounded-full transition-all duration-100"
              :style="{ width: `${progress}%` }"
            />
          </div>

          <!-- Controls Row -->
          <div class="flex items-center justify-between">
            <!-- Back Link -->
            <NuxtLink 
              to="/" 
              class="text-white/50 hover:text-white text-sm transition-colors"
            >
              ← Back
            </NuxtLink>

            <!-- Play/Pause -->
            <button 
              @click="togglePlayback"
              class="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <svg v-if="!isPlaying" class="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <svg v-else class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
              </svg>
            </button>

            <!-- Time Display -->
            <div class="text-white/50 text-sm font-mono">
              {{ formatTime(currentTime) }} / {{ formatTime(duration) }}
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { createAudioEngine } from '~/components/experience/AudioEngine'
import { createEnergyState } from '~/components/experience/EnergyMapper'
import { createCanvasRenderer } from '~/components/experience/CanvasRenderer'
import { createWebGPURenderer } from '~/components/experience/WebGPURenderer'

// Audio source - Shannon's song
const AUDIO_SRC = '/growtogether.mp3'

// Refs
const canvasRef = ref(null)
const progressBarRef = ref(null)

// State
const started = ref(false)
const isPlaying = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const error = ref(null)
const rendererType = ref('') // 'WebGPU' or 'Canvas'
const forestEnabled = ref(true)
const particleCount = ref(0)
const rendererReady = ref(false)

// Gallery state
const galleryEnabled = ref(false)
const currentScene = ref('forest')
const showGalleryHint = ref(true)
const galleryLoadError = ref(null)

// Facts state
const canInteract = ref(false)
const currentFact = ref(null)
const collectedFacts = ref(0)
const totalFacts = ref(7)

// Progress computed
const progress = computed(() => {
  if (duration.value === 0) return 0
  return (currentTime.value / duration.value) * 100
})

// Engine instances (client-only)
let audioEngine = null
let energyState = null
let renderer = null
let timeUpdateInterval = null

/**
 * Format seconds to mm:ss
 */
function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Begin the experience (user gesture required)
 */
async function beginExperience() {
  console.log('[Experience] beginExperience called, audioEngine:', !!audioEngine)
  if (!audioEngine) return

  try {
    console.log('[Experience] Initializing audio...')
    await audioEngine.init()
    
    if (audioEngine.state.error) {
      console.log('[Experience] Audio error:', audioEngine.state.error)
      error.value = audioEngine.state.error
      return
    }

    console.log('[Experience] Playing audio...')
    await audioEngine.play()
    started.value = true
    isPlaying.value = true
    
    console.log('[Experience] Calling startRenderLoop...')
    // Start render loop
    startRenderLoop()
    
    // Start time updates
    timeUpdateInterval = setInterval(() => {
      currentTime.value = audioEngine.getCurrentTime()
      duration.value = audioEngine.getDuration()
      isPlaying.value = audioEngine.state.isPlaying
    }, 100)
    
  } catch (err) {
    error.value = `Failed to start audio: ${err.message}`
  }
}

/**
 * Toggle play/pause
 */
function togglePlayback() {
  if (!audioEngine) return
  audioEngine.toggle()
  isPlaying.value = audioEngine.state.isPlaying
}

/**
 * Seek to position in progress bar
 */
function seekTo(event) {
  if (!audioEngine || !progressBarRef.value) return
  
  const rect = progressBarRef.value.getBoundingClientRect()
  const percent = (event.clientX - rect.left) / rect.width
  const time = percent * audioEngine.getDuration()
  audioEngine.seek(time)
}

/**
 * Start the render loop
 */
let frameCount = 0
function startRenderLoop() {
  console.log('[Experience] startRenderLoop called, renderer:', !!renderer, 'audioEngine:', !!audioEngine)
  if (!renderer || !audioEngine) {
    console.log('[Experience] Missing renderer or audioEngine, aborting')
    return
  }
  console.log('[Experience] Starting render loop')

  renderer.start((timestamp) => {
    frameCount++
    if (frameCount <= 5) {
      console.log('[Experience] Render frame', frameCount)
    }
    
    // Get frequency data
    const freqData = audioEngine.getFrequencyData()
    
    // Compute smoothed energy
    const energy = energyState.update(freqData)
    
    // Render frame
    renderer.render({
      t: timestamp / 1000,
      energy
    })
    
    // Update gallery facts state from renderer (throttled)
    if (frameCount % 10 === 0 && renderer.getGalleryState && currentScene.value === 'gallery') {
      const gState = renderer.getGalleryState()
      if (gState) {
        canInteract.value = gState.canInteract || false
        currentFact.value = gState.currentFact || null
        collectedFacts.value = gState.collectedFacts || 0
        totalFacts.value = gState.totalFacts || 6
      }
    }
  })
}

// Lifecycle
onMounted(async () => {
  if (process.client) {
    // Create audio engine
    audioEngine = createAudioEngine({ src: AUDIO_SRC })
    
    // Create energy state manager
    energyState = createEnergyState(0.15)
    
    // Try WebGPU first, fallback to Canvas
    if (canvasRef.value) {
      // Attempt WebGPU
      if (navigator.gpu) {
        try {
          const webgpuRenderer = await createWebGPURenderer(canvasRef.value, { 
            dprCap: 2,
            forestEnabled: true,
            galleryEnabled: true
          })
          if (webgpuRenderer.state.isSupported) {
            renderer = webgpuRenderer
            rendererType.value = 'WebGPU'
            forestEnabled.value = webgpuRenderer.state.forestEnabled
            particleCount.value = webgpuRenderer.getParticleCount()
            galleryEnabled.value = webgpuRenderer.state.galleryEnabled
            
            // Check gallery state
            const galleryState = webgpuRenderer.getGalleryState()
            if (galleryState && galleryState.loadError) {
              galleryLoadError.value = galleryState.loadError
            }
          } else {
            renderer = createCanvasRenderer(canvasRef.value, { dprCap: 2 })
            rendererType.value = 'Canvas'
          }
        } catch (err) {
          console.warn('WebGPU error:', err)
          renderer = createCanvasRenderer(canvasRef.value, { dprCap: 2 })
          rendererType.value = 'Canvas'
        }
      } else {
        // No WebGPU support, use Canvas
        renderer = createCanvasRenderer(canvasRef.value, { dprCap: 2 })
        rendererType.value = 'Canvas'
      }
      
      // Mark renderer as ready
      rendererReady.value = true
      console.log('[Experience] Renderer ready:', !!renderer)
    }
    
    // Add keyboard listeners
    window.addEventListener('keydown', handleKeydown)
    
    // Check for audio error after a moment
    setTimeout(() => {
      if (audioEngine && audioEngine.state.error) {
        error.value = audioEngine.state.error
      }
    }, 1000)
  }
})

/**
 * Toggle between forest and gallery scenes
 */
function toggleScene() {
  if (renderer && renderer.toggleScene) {
    const newScene = renderer.toggleScene()
    currentScene.value = newScene
    
    // Hide gallery hint after first toggle
    if (newScene === 'gallery') {
      setTimeout(() => {
        showGalleryHint.value = false
      }, 5000)
    }
  }
}

/**
 * Dismiss fact overlay and resume movement
 */
function dismissFact() {
  if (renderer && renderer.dismissFact) {
    renderer.dismissFact()
  }
  currentFact.value = null
}

/**
 * Handle keyboard shortcuts
 */
function handleKeydown(e) {
  // If fact is showing, any key dismisses it
  if (currentFact.value) {
    dismissFact()
    return
  }
  
  // E key - toggle scene (forest <-> gallery)
  if (e.key === 'e' || e.key === 'E') {
    toggleScene()
  }
}

onBeforeUnmount(() => {
  // Cleanup
  window.removeEventListener('keydown', handleKeydown)
  if (timeUpdateInterval) {
    clearInterval(timeUpdateInterval)
  }
  if (renderer) {
    renderer.stop()
  }
  if (audioEngine) {
    audioEngine.dispose()
  }
})
</script>

<style scoped>
.experience-page {
  position: fixed;
  inset: 0;
  background: #020008;
  overflow: hidden;
}

/* Fade transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* Slide up transition */
.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s ease;
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

/* Fullscreen fact transition */
.fact-fullscreen-enter-active {
  transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.fact-fullscreen-leave-active {
  transition: all 0.4s ease-out;
}

.fact-fullscreen-enter-from {
  opacity: 0;
}

.fact-fullscreen-leave-to {
  opacity: 0;
}

.fact-fullscreen-enter-active .fact-image-container {
  animation: image-reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.fact-fullscreen-enter-active .fact-text-container {
  animation: text-reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards;
  opacity: 0;
}

@keyframes image-reveal {
  from {
    opacity: 0;
    transform: scale(0.8) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes text-reveal {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
</style>
