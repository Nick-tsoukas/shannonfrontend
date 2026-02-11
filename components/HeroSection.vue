<template>
  <section ref="heroRef" class="relative h-screen w-full overflow-hidden">
    <!-- Background Image Layer with Ken Burns Effect -->
    <Transition name="hero-image">
      <div 
        v-if="heroImageMode !== 'hide'"
        class="absolute inset-0 z-0 overflow-hidden transition-opacity duration-500"
        :style="{ transform: `translateY(${parallaxOffset * 0.3}px)`, opacity: heroImageOpacity }"
      >
        <img
          :src="heroBackgroundImage"
          alt="Shannon Tehya"
          class="ken-burns w-full h-full object-cover"
          :style="{ objectPosition: heroImagePosition }"
          :class="[
            { 'ken-burns-active': isLoaded },
            heroImageMode === 'ghost' ? 'mix-blend-luminosity' : ''
          ]"
        />
      </div>
    </Transition>

    <!-- Gradient Overlays -->
    <div class="absolute inset-0 z-10 bg-gradient-to-t from-[rgb(var(--bg))] via-[rgb(var(--bg)/0.3)] to-transparent" />
    <div class="absolute inset-0 z-10 bg-gradient-to-b from-[rgb(var(--bg)/0.4)] via-transparent to-transparent" />
    <div class="absolute inset-0 z-10 bg-gradient-radial-vignette" />

    <!-- Shader Background Layer -->
    <ShaderBackground 
      v-if="heroShaderEnabled"
      class="absolute inset-0 z-15 mix-blend-screen pointer-events-none" 
      @ready="onShaderReady"
    />

    <!-- ============================================ -->
    <!-- LAYOUT A: Bottom Left (Default) -->
    <!-- ============================================ -->
    <div 
      v-if="heroLayout === 'bottom-left'"
      class="relative z-30 h-full flex flex-col justify-end pb-12 md:pb-16 lg:pb-20 px-6 md:px-12 lg:px-20"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="max-w-xl">
        <div class="hero-fade-up w-16 h-px bg-gradient-to-r from-[rgb(var(--accent))] to-transparent mb-8" style="animation-delay: 0.1s" />
        <h1 class="hero-fade-up hero-headline mb-6" style="animation-delay: 0.2s">
          <span class="block text-[rgb(var(--fg)/0.6)] text-lg md:text-xl font-light tracking-[0.2em] uppercase mb-2">Introducing</span>
          <span class="block hero-name" :class="{ 'text-clip-petals': heroTextClipEnabled }">Shannon Tehya</span>
        </h1>
        <p class="hero-fade-up text-xl md:text-2xl text-[rgb(var(--fg)/0.9)] font-light mb-8 leading-relaxed" style="animation-delay: 0.3s">
          A celebration of life, love, and live music.
        </p>
        <div class="hero-fade-up flex flex-wrap gap-4" style="animation-delay: 0.4s">
          <NuxtLink to="/experience" class="hero-btn-primary group">
            <span class="relative z-10">Enter Experience</span>
            <span class="hero-btn-icon"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg></span>
            <div class="hero-btn-glow" />
          </NuxtLink>
          <a href="#about" class="hero-btn-secondary">Learn More</a>
        </div>
      </div>
    </div>

    <!-- ============================================ -->
    <!-- LAYOUT B: Bottom Right -->
    <!-- ============================================ -->
    <div 
      v-else-if="heroLayout === 'bottom-right'"
      class="relative z-30 h-full flex flex-col justify-end items-end pb-12 md:pb-16 lg:pb-20 px-6 md:px-12 lg:px-20"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="max-w-xl text-right">
        <div class="hero-fade-up w-16 h-px bg-gradient-to-l from-[rgb(var(--accent))] to-transparent mb-8 ml-auto" style="animation-delay: 0.1s" />
        <h1 class="hero-fade-up hero-headline mb-6" style="animation-delay: 0.2s">
          <span class="block text-[rgb(var(--fg)/0.6)] text-lg md:text-xl font-light tracking-[0.2em] uppercase mb-2">Introducing</span>
          <span class="block hero-name" :class="{ 'text-clip-petals': heroTextClipEnabled }">Shannon Tehya</span>
        </h1>
        <p class="hero-fade-up text-xl md:text-2xl text-[rgb(var(--fg)/0.9)] font-light mb-8 leading-relaxed" style="animation-delay: 0.3s">
          A celebration of life, love, and live music.
        </p>
        <div class="hero-fade-up flex flex-wrap gap-4 justify-end" style="animation-delay: 0.4s">
          <NuxtLink to="/experience" class="hero-btn-primary group">
            <span class="relative z-10">Enter Experience</span>
            <span class="hero-btn-icon"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg></span>
            <div class="hero-btn-glow" />
          </NuxtLink>
          <a href="#about" class="hero-btn-secondary">Learn More</a>
        </div>
      </div>
    </div>

    <!-- ============================================ -->
    <!-- LAYOUT C: Minimal Bottom Center -->
    <!-- ============================================ -->
    <div 
      v-else-if="heroLayout === 'minimal-center'"
      class="relative z-30 h-full flex flex-col justify-end items-center pb-10 md:pb-14 px-6"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="text-center max-w-2xl">
        <h1 class="hero-fade-up mb-4" style="animation-delay: 0.2s">
          <span class="hero-name-minimal" :class="{ 'text-clip-petals': heroTextClipEnabled }">Shannon Tehya</span>
        </h1>
        <p class="hero-fade-up text-lg md:text-xl text-[rgb(var(--fg)/0.7)] font-light mb-6" style="animation-delay: 0.3s">
          Music. Movement. Community.
        </p>
        <div class="hero-fade-up flex justify-center gap-4" style="animation-delay: 0.4s">
          <NuxtLink to="/experience" class="hero-btn-minimal">Enter Experience</NuxtLink>
        </div>
      </div>
    </div>

    <!-- ============================================ -->
    <!-- LAYOUT D: Split Left (text on left third) -->
    <!-- ============================================ -->
    <div 
      v-else-if="heroLayout === 'split-left'"
      class="relative z-30 h-full flex items-center px-6 md:px-12 lg:px-20"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <div class="w-full lg:w-1/3 lg:pr-12">
        <div class="hero-fade-up w-12 h-px bg-[rgb(var(--accent))] mb-6" style="animation-delay: 0.1s" />
        <h1 class="hero-fade-up mb-4" style="animation-delay: 0.2s">
          <span class="block text-[rgb(var(--fg)/0.5)] text-sm font-light tracking-[0.3em] uppercase mb-3">Artist</span>
          <span class="block hero-name-split" :class="{ 'text-clip-petals': heroTextClipEnabled }">Shannon<br/>Tehya</span>
        </h1>
        <p class="hero-fade-up text-base md:text-lg text-[rgb(var(--fg)/0.7)] font-light mb-6 leading-relaxed" style="animation-delay: 0.3s">
          A celebration of life, love, and live music.
        </p>
        <div class="hero-fade-up" style="animation-delay: 0.4s">
          <NuxtLink to="/experience" class="hero-btn-primary group">
            <span class="relative z-10">Enter Experience</span>
            <span class="hero-btn-icon"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg></span>
            <div class="hero-btn-glow" />
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Side Accent (only for certain layouts) -->
    <div 
      v-if="heroLayout === 'bottom-left' || heroLayout === 'split-left'"
      class="absolute right-6 md:right-12 top-1/2 -translate-y-1/2 z-30 hidden lg:flex flex-col items-center gap-6 hero-fade-up"
      style="animation-delay: 0.6s"
    >
      <div class="w-px h-20 bg-gradient-to-b from-transparent via-[rgb(var(--fg)/0.3)] to-transparent" />
      <span class="text-xs uppercase tracking-[0.2em] text-[rgb(var(--fg)/0.5)] writing-vertical">Scroll</span>
      <div class="w-px h-20 bg-gradient-to-b from-transparent via-[rgb(var(--fg)/0.3)] to-transparent" />
    </div>

    <!-- Bottom Scroll Indicator (mobile) -->
    <div 
      v-if="heroLayout !== 'minimal-center'"
      class="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 hero-fade-up lg:hidden"
      style="animation-delay: 0.6s"
    >
      <div class="scroll-indicator" />
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useHeroLayout } from '~/composables/useHeroLayout'

const { heroLayout, heroImageMode, heroImageOpacity, heroBackgroundImage, heroImagePosition, heroTextClipEnabled, heroShaderEnabled } = useHeroLayout()

const heroRef = ref(null)
const parallaxOffset = ref(0)
const isLoaded = ref(false)
const shaderReady = ref(false)

function onShaderReady() {
  shaderReady.value = true
  // Trigger content fade-in after shader is ready
  setTimeout(() => {
    isLoaded.value = true
  }, 50)
}

let ticking = false

function handleScroll() {
  if (!ticking) {
    requestAnimationFrame(() => {
      const scrollY = window.scrollY
      const heroHeight = heroRef.value?.offsetHeight || window.innerHeight
      
      if (scrollY < heroHeight) {
        parallaxOffset.value = scrollY * 0.3
      }
      ticking = false
    })
    ticking = true
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  
  // Fallback: if shader doesn't emit ready within 500ms, show content anyway
  setTimeout(() => {
    if (!isLoaded.value) {
      isLoaded.value = true
    }
  }, 500)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
/* Radial vignette overlay */
.bg-gradient-radial-vignette {
  background: radial-gradient(
    ellipse 100% 80% at 50% 30%,
    transparent 0%,
    rgba(var(--bg), 0.2) 40%,
    rgba(var(--bg), 0.6) 100%
  );
}

/* Hero name - large display text */
.hero-name {
  font-family: var(--font-display), sans-serif;
  font-size: clamp(3rem, 10vw, 7rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.02em;
  color: rgb(var(--fg));
  text-shadow: 
    0 0 60px rgba(var(--accent), 0.2),
    0 0 120px rgba(var(--accent), 0.1);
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

/* Fade up animation */
.hero-fade-up {
  opacity: 0;
  transform: translateY(30px);
}

.hero-loaded .hero-fade-up {
  animation: fadeUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes fadeUp {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Primary CTA Button */
.hero-btn-primary {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: white;
  background: rgb(var(--accent));
  border-radius: 0;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-primary:hover {
  padding-right: 2.25rem;
  background: rgb(var(--accent));
  box-shadow: 
    0 20px 40px rgba(var(--accent), 0.25),
    0 0 0 1px rgba(var(--accent), 0.5);
}

.hero-btn-icon {
  display: flex;
  align-items: center;
  transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-primary:hover .hero-btn-icon {
  transform: translateX(4px);
}

.hero-btn-glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.15) 0%,
    transparent 50%
  );
  opacity: 0;
  transition: opacity 0.3s ease;
}

.hero-btn-primary:hover .hero-btn-glow {
  opacity: 1;
}

/* Secondary CTA Button */
.hero-btn-secondary {
  display: inline-flex;
  align-items: center;
  padding: 1rem 1.75rem;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: rgb(var(--fg));
  background: transparent;
  border: 1px solid rgba(var(--fg), 0.25);
  border-radius: 0;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-secondary:hover {
  background: rgba(var(--fg), 0.05);
  border-color: rgb(var(--accent));
  color: rgb(var(--accent));
}

/* Vertical text for scroll indicator */
.writing-vertical {
  writing-mode: vertical-rl;
  text-orientation: mixed;
}

/* Scroll indicator animation */
.scroll-indicator {
  width: 24px;
  height: 40px;
  border: 1px solid rgba(var(--fg), 0.3);
  border-radius: 12px;
  position: relative;
}

.scroll-indicator::before {
  content: '';
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  width: 4px;
  height: 8px;
  background: rgb(var(--fg));
  border-radius: 2px;
  animation: scrollBounce 1.5s ease-in-out infinite;
}

@keyframes scrollBounce {
  0%, 100% {
    transform: translateX(-50%) translateY(0);
    opacity: 1;
  }
  50% {
    transform: translateX(-50%) translateY(12px);
    opacity: 0.5;
  }
}

/* ============================================ */
/* LAYOUT VARIANT STYLES */
/* ============================================ */

/* Minimal layout name - clean geometric */
.hero-name-minimal {
  font-family: var(--font-display), sans-serif;
  font-size: clamp(2.5rem, 10vw, 6rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  color: rgb(var(--fg));
  text-shadow: 0 0 80px rgba(var(--accent), 0.25);
}

/* Split layout name */
.hero-name-split {
  font-family: var(--font-display), sans-serif;
  font-size: clamp(2.5rem, 6vw, 4.5rem);
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  color: rgb(var(--fg));
  text-shadow: 0 0 40px rgba(var(--accent), 0.2);
}

/* Minimal button style */
.hero-btn-minimal {
  display: inline-flex;
  align-items: center;
  padding: 0.75rem 2rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgb(var(--fg));
  background: transparent;
  border: 1px solid rgba(var(--fg), 0.3);
  border-radius: 50px;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-minimal:hover {
  background: rgba(var(--fg), 0.1);
  border-color: rgb(var(--accent));
  color: rgb(var(--accent));
  transform: translateY(-2px);
}

/* Ken Burns Effect - Slow cinematic zoom and pan */
.ken-burns {
  transform: scale(1) translate(0, 0);
  transition: none;
}

.ken-burns-active {
  animation: kenBurns 25s ease-in-out infinite alternate;
}

@keyframes kenBurns {
  0% {
    transform: scale(1) translate(0, 0);
  }
  100% {
    transform: scale(1.15) translate(-2%, -3%);
  }
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  .ken-burns-active {
    animation: none;
    transform: scale(1.05);
  }
}

/* Hero image transition */
.hero-image-enter-active,
.hero-image-leave-active {
  transition: opacity 0.5s ease;
}

.hero-image-enter-from,
.hero-image-leave-to {
  opacity: 0;
}
</style>
