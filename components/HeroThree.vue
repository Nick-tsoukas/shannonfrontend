<template>
  <section ref="heroRef" class="relative h-screen w-full overflow-hidden">
    <!-- Background Image Layer with Zoom-Out Reveal -->
    <div 
      v-if="heroImageMode !== 'hide'"
      class="absolute inset-0 z-0 overflow-hidden"
      :style="{ opacity: heroImageOpacity }"
    >
      <img
        src="/shannonhero3.avif"
        alt="Shannon Tehya"
        class="zoom-out-reveal w-full h-full object-cover object-top"
        :class="[
          { 'zoom-out-active': isLoaded },
          heroImageMode === 'ghost' ? 'mix-blend-luminosity saturate-50' : ''
        ]"
      />
    </div>
    
    <!-- Cinematic Vignette -->
    <div class="absolute inset-0 z-5 vignette-overlay" />
    
    <!-- Subtle gradient at bottom for text readability -->
    <div class="absolute inset-x-0 bottom-0 h-1/2 z-5 bg-gradient-to-t from-[rgb(var(--bg)/0.9)] via-[rgb(var(--bg)/0.4)] to-transparent" />

    <!-- Shader Background Layer -->
    <ShaderBackground 
      v-if="heroShaderEnabled && isLoaded"
      class="absolute inset-0 z-10 mix-blend-overlay opacity-40 pointer-events-none shader-fade-in" 
      @ready="onShaderReady"
    />

    <!-- Animated Light Rays -->
    <div class="absolute inset-0 z-8 pointer-events-none overflow-hidden">
      <div class="light-ray light-ray-1" :class="{ 'ray-active': isLoaded }" />
      <div class="light-ray light-ray-2" :class="{ 'ray-active': isLoaded }" />
    </div>

    <!-- Floating Name - Centered, Ethereal -->
    <div 
      class="absolute inset-0 z-30 flex items-center justify-center pointer-events-none"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="text-center">
        <!-- Ethereal Name Treatment -->
        <h1 class="hero-fade-up relative" style="animation-delay: 1.2s">
          <span class="hero-name-ethereal" :class="{ 'text-clip-petals': heroTextClipEnabled }">Shannon Tehya</span>
          <span class="hero-name-outline" aria-hidden="true">Shannon Tehya</span>
        </h1>
      </div>
    </div>

    <!-- Bottom Content Strip -->
    <div 
      class="absolute bottom-0 left-0 right-0 z-30"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <!-- Gradient fade for content area -->
      <div class="absolute inset-0 bg-gradient-to-t from-[rgb(var(--bg))] via-[rgb(var(--bg)/0.6)] to-transparent pointer-events-none" />
      
      <div class="relative px-8 md:px-16 lg:px-24 pb-12 md:pb-16 pt-24">
        <div class="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
          <!-- Left: Tagline -->
          <div class="max-w-md">
            <p class="hero-fade-up text-sm md:text-base text-[rgb(var(--fg)/0.6)] font-light tracking-wide mb-4" style="animation-delay: 1.4s">
              <span class="text-[rgb(var(--accent))]">―</span> Recording Artist
            </p>
            <p class="hero-fade-up text-xl md:text-2xl lg:text-3xl text-[rgb(var(--fg)/0.9)] font-light leading-relaxed" style="animation-delay: 1.5s">
              Where soul meets sound
            </p>
          </div>

          <!-- Right: CTA -->
          <div class="hero-fade-up pointer-events-auto" style="animation-delay: 1.6s">
            <NuxtLink to="/experience" class="hero-btn-elegant group">
              <span class="btn-text">Enter Experience</span>
              <span class="btn-arrow">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </span>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Side Accent Line -->
    <div 
      class="absolute left-8 md:left-16 top-1/4 bottom-1/4 z-20 hero-fade-up"
      style="animation-delay: 1s"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="accent-line h-full" />
    </div>

    <!-- Scroll Hint -->
    <div 
      class="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 hero-fade-up"
      style="animation-delay: 1.8s"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="scroll-dot" />
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useHeroLayout } from '~/composables/useHeroLayout'

const { heroImageMode, heroImageOpacity, heroBackgroundImage, heroImagePosition, heroTextClipEnabled, heroShaderEnabled } = useHeroLayout()

const heroRef = ref(null)
const isLoaded = ref(false)

function onShaderReady() {
  setTimeout(() => {
    isLoaded.value = true
  }, 50)
}

onMounted(() => {
  setTimeout(() => {
    if (!isLoaded.value) {
      isLoaded.value = true
    }
  }, 500)
})
</script>

<style scoped>
/* ========================================
   ZOOM-OUT REVEAL ANIMATION
   ======================================== */
.zoom-out-reveal {
  transform: scale(1.5);
  transform-origin: 50% 20%;
  transition: none;
}

.zoom-out-active {
  animation: zoomOutReveal 6s cubic-bezier(0.25, 0.1, 0.25, 1) forwards,
             kenBurnsAfter 20s ease-in-out 6s infinite alternate;
}

@keyframes zoomOutReveal {
  0% {
    transform: scale(1.5);
    filter: blur(3px);
  }
  100% {
    transform: scale(1.1);
    filter: blur(0);
  }
}

@keyframes kenBurnsAfter {
  0% {
    transform: scale(1.1) translate(0, 0);
  }
  100% {
    transform: scale(1.15) translate(-1%, -2%);
  }
}

/* Shader fade in */
.shader-fade-in {
  animation: shaderFadeIn 2s ease-out forwards;
}

@keyframes shaderFadeIn {
  0% {
    opacity: 0;
  }
  100% {
    opacity: 0.4;
  }
}

/* ========================================
   CINEMATIC VIGNETTE
   ======================================== */
.vignette-overlay {
  background: radial-gradient(
    ellipse 80% 60% at 50% 40%,
    transparent 0%,
    rgba(var(--bg), 0.2) 50%,
    rgba(var(--bg), 0.7) 100%
  );
}

/* ========================================
   LIGHT RAYS
   ======================================== */
.light-ray {
  position: absolute;
  background: linear-gradient(
    180deg,
    rgba(var(--accent), 0.1) 0%,
    transparent 100%
  );
  opacity: 0;
  transform-origin: top center;
}

.light-ray-1 {
  top: -20%;
  left: 30%;
  width: 200px;
  height: 120%;
  transform: rotate(-15deg) scaleY(0);
}

.light-ray-2 {
  top: -20%;
  right: 20%;
  width: 150px;
  height: 100%;
  transform: rotate(10deg) scaleY(0);
}

.ray-active.light-ray-1 {
  animation: rayReveal 3s cubic-bezier(0.16, 1, 0.3, 1) 0.5s forwards;
}

.ray-active.light-ray-2 {
  animation: rayReveal 3s cubic-bezier(0.16, 1, 0.3, 1) 0.8s forwards;
}

@keyframes rayReveal {
  0% {
    opacity: 0;
    transform: rotate(var(--ray-rotate, -15deg)) scaleY(0);
  }
  50% {
    opacity: 0.6;
  }
  100% {
    opacity: 0.3;
    transform: rotate(var(--ray-rotate, -15deg)) scaleY(1);
  }
}

/* ========================================
   ETHEREAL NAME TYPOGRAPHY
   ======================================== */
.hero-name-ethereal {
  display: block;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(2.5rem, 10vw, 7rem);
  font-weight: 200;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: rgba(var(--fg), 0.95);
  text-shadow: 
    0 0 80px rgba(var(--accent), 0.3),
    0 0 40px rgba(var(--fg), 0.1);
  position: relative;
  z-index: 2;
}

/* Petals text clip effect */
.text-clip-petals {
  background: url('/petals.jpg') center/cover !important;
  -webkit-background-clip: text !important;
  background-clip: text !important;
  -webkit-text-fill-color: transparent !important;
  color: transparent !important;
  text-shadow: none !important;
}

.hero-name-outline {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  font-family: var(--font-display), sans-serif;
  font-size: clamp(2.5rem, 10vw, 7rem);
  font-weight: 200;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: transparent;
  -webkit-text-stroke: 1px rgba(var(--accent), 0.3);
  z-index: 1;
  transform: translate(4px, 4px);
  animation: outlineFloat 6s ease-in-out infinite;
}

@keyframes outlineFloat {
  0%, 100% {
    transform: translate(4px, 4px);
  }
  50% {
    transform: translate(6px, 2px);
  }
}

/* ========================================
   ACCENT LINE
   ======================================== */
.accent-line {
  width: 1px;
  background: linear-gradient(
    to bottom,
    transparent,
    rgba(var(--accent), 0.5) 20%,
    rgba(var(--accent), 0.5) 80%,
    transparent
  );
  animation: lineGlow 3s ease-in-out infinite;
}

@keyframes lineGlow {
  0%, 100% {
    opacity: 0.5;
    box-shadow: 0 0 10px rgba(var(--accent), 0.3);
  }
  50% {
    opacity: 1;
    box-shadow: 0 0 20px rgba(var(--accent), 0.5);
  }
}

/* ========================================
   FADE UP ANIMATION
   ======================================== */
.hero-fade-up {
  opacity: 0;
  transform: translateY(40px);
}

.hero-loaded .hero-fade-up {
  animation: fadeUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes fadeUp {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ========================================
   ELEGANT BUTTON
   ======================================== */
.hero-btn-elegant {
  display: inline-flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.5rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgb(var(--fg));
  background: transparent;
  border: 1px solid rgba(var(--fg), 0.2);
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-elegant .btn-text {
  transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-elegant .btn-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(var(--accent), 0.1);
  color: rgb(var(--accent));
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-elegant:hover {
  border-color: rgb(var(--accent));
  background: rgba(var(--accent), 0.05);
}

.hero-btn-elegant:hover .btn-arrow {
  background: rgb(var(--accent));
  color: white;
  transform: translateX(4px);
}

/* ========================================
   SCROLL DOT
   ======================================== */
.scroll-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgb(var(--accent));
  animation: scrollPulse 2s ease-in-out infinite;
}

@keyframes scrollPulse {
  0%, 100% {
    transform: translateY(0);
    opacity: 1;
    box-shadow: 0 0 0 0 rgba(var(--accent), 0.4);
  }
  50% {
    transform: translateY(8px);
    opacity: 0.6;
    box-shadow: 0 0 0 8px rgba(var(--accent), 0);
  }
}

/* ========================================
   REDUCED MOTION
   ======================================== */
@media (prefers-reduced-motion: reduce) {
  .zoom-out-active {
    animation: none;
    transform: scale(1);
    filter: none;
  }
  
  .ray-active {
    animation: none;
  }
}
</style>
