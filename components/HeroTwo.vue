<template>
  <section ref="heroRef" class="relative h-screen w-full overflow-hidden">
    <!-- Background Image Layer - Full Bleed with Dramatic Crop -->
    <Transition name="hero-image">
      <div 
        v-if="heroImageMode !== 'hide'"
        class="absolute inset-0 z-0 overflow-hidden transition-opacity duration-700"
        :style="{ opacity: heroImageOpacity }"
      >
        <img
          :src="heroBackgroundImage"
          alt="Shannon Tehya"
          class="hero-zoom w-full h-full object-cover"
          :style="{ objectPosition: heroImagePosition }"
          :class="[
            { 'hero-zoom-active': isLoaded },
            heroImageMode === 'ghost' ? 'mix-blend-luminosity saturate-50' : ''
          ]"
        />
      </div>
    </Transition>

    <!-- Cinematic Letterbox Bars -->
    <div class="absolute top-0 left-0 right-0 h-16 md:h-24 bg-gradient-to-b from-[rgb(var(--bg))] to-transparent z-10" />
    <div class="absolute bottom-0 left-0 right-0 h-32 md:h-48 bg-gradient-to-t from-[rgb(var(--bg))] via-[rgb(var(--bg)/0.8)] to-transparent z-10" />
    
    <!-- Side Vignettes -->
    <div class="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-[rgb(var(--bg)/0.7)] to-transparent z-10" />
    <div class="absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-[rgb(var(--bg)/0.5)] to-transparent z-10" />

    <!-- Shader Background Layer -->
    <ShaderBackground 
      v-if="heroShaderEnabled"
      class="absolute inset-0 z-15 mix-blend-overlay opacity-60 pointer-events-none" 
      @ready="onShaderReady"
    />

    <!-- Floating Accent Elements -->
    <div class="absolute inset-0 z-20 pointer-events-none overflow-hidden">
      <!-- Diagonal accent line -->
      <div 
        class="absolute top-0 right-1/4 w-px h-[60vh] bg-gradient-to-b from-transparent via-[rgb(var(--accent)/0.4)] to-transparent transform rotate-12 origin-top"
        :class="{ 'accent-reveal': isLoaded }"
      />
      <!-- Horizontal accent -->
      <div 
        class="absolute bottom-1/3 left-0 w-1/2 h-px bg-gradient-to-r from-[rgb(var(--accent)/0.6)] via-[rgb(var(--accent)/0.2)] to-transparent"
        :class="{ 'accent-reveal-h': isLoaded }"
      />
    </div>

    <!-- Main Content - Asymmetric Split Layout -->
    <div 
      class="relative z-30 h-full flex items-end lg:items-center"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <!-- Left Content Panel -->
      <div class="w-full lg:w-2/5 px-6 md:px-12 lg:px-16 pb-20 lg:pb-0">
        <!-- Decorative top element -->
        <div class="hero-fade-up flex items-center gap-4 mb-8" style="animation-delay: 0.1s">
          <div class="w-8 h-8 rounded-full border border-[rgb(var(--accent)/0.5)] flex items-center justify-center">
            <div class="w-2 h-2 rounded-full bg-[rgb(var(--accent))] animate-pulse" />
          </div>
          <div class="h-px flex-1 max-w-24 bg-gradient-to-r from-[rgb(var(--accent)/0.5)] to-transparent" />
        </div>

        <!-- Artist Label -->
        <div class="hero-fade-up mb-4" style="animation-delay: 0.15s">
          <span class="inline-block px-3 py-1 text-[10px] font-semibold tracking-[0.3em] uppercase text-[rgb(var(--accent))] border border-[rgb(var(--accent)/0.3)] rounded-full">
            Recording Artist
          </span>
        </div>

        <!-- Name - Stacked Typography -->
        <h1 class="hero-fade-up mb-6" style="animation-delay: 0.2s">
          <span class="block text-[rgb(var(--fg)/0.5)] text-sm md:text-base font-light tracking-[0.4em] uppercase mb-2">
            The Sound of
          </span>
          <span class="block hero-name-stacked" :class="{ 'text-clip-petals': heroTextClipEnabled }">
            <span class="block">Shannon</span>
            <span class="block" :class="heroTextClipEnabled ? '' : 'text-[rgb(var(--accent))]'" style="margin-top: -0.5rem;">Tehya</span>
          </span>
        </h1>

        <!-- Tagline with decorative quotes -->
        <div class="hero-fade-up relative mb-10" style="animation-delay: 0.3s">
          <span class="absolute -left-4 -top-2 text-4xl text-[rgb(var(--accent)/0.3)] font-serif">"</span>
          <p class="text-lg md:text-xl lg:text-2xl text-[rgb(var(--fg)/0.85)] font-light italic leading-relaxed pl-2">
            Where soul meets sound,<br class="hidden md:block" />
            and music becomes memory.
          </p>
          <span class="absolute -right-2 bottom-0 text-4xl text-[rgb(var(--accent)/0.3)] font-serif">"</span>
        </div>

        <!-- CTA Buttons - Vertical Stack on Mobile -->
        <div class="hero-fade-up flex flex-col sm:flex-row gap-4" style="animation-delay: 0.4s">
          <NuxtLink to="/experience" class="hero-btn-glow-border group">
            <span class="relative z-10 flex items-center gap-3">
              <span class="w-8 h-8 rounded-full bg-[rgb(var(--accent))] flex items-center justify-center group-hover:scale-110 transition-transform">
                <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z"/>
                </svg>
              </span>
              <span class="font-medium tracking-wide">Enter Experience</span>
            </span>
          </NuxtLink>
          <a href="#music" class="hero-btn-ghost">
            <span>Explore Music</span>
            <svg class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>

      <!-- Right Side - Stats/Social (Desktop Only) -->
      <div class="hidden lg:flex absolute right-8 xl:right-16 top-1/2 -translate-y-1/2 flex-col items-end gap-8">
        <div class="hero-fade-up text-right" style="animation-delay: 0.5s">
          <div class="text-3xl font-bold text-[rgb(var(--fg))]">2.5M+</div>
          <div class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider">Monthly Listeners</div>
        </div>
        <div class="hero-fade-up text-right" style="animation-delay: 0.55s">
          <div class="text-3xl font-bold text-[rgb(var(--fg))]">50+</div>
          <div class="text-xs text-[rgb(var(--muted))] uppercase tracking-wider">Live Shows</div>
        </div>
        <div class="hero-fade-up flex gap-3 mt-4" style="animation-delay: 0.6s">
          <a href="#" class="social-icon">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
          </a>
          <a href="#" class="social-icon">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>
          </a>
          <a href="#" class="social-icon">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/></svg>
          </a>
        </div>
      </div>
    </div>

    <!-- Bottom Navigation Hint -->
    <div 
      class="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 hero-fade-up"
      style="animation-delay: 0.7s"
      :class="{ 'hero-loaded': isLoaded }"
    >
      <span class="text-[10px] uppercase tracking-[0.2em] text-[rgb(var(--muted))]">Discover</span>
      <div class="scroll-line" />
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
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
  // Fallback: show content after 500ms
  setTimeout(() => {
    if (!isLoaded.value) {
      isLoaded.value = true
    }
  }, 500)
})
</script>

<style scoped>
/* Stacked name typography */
.hero-name-stacked {
  font-family: var(--font-display), sans-serif;
  font-size: clamp(3rem, 12vw, 6rem);
  font-weight: 800;
  line-height: 0.85;
  letter-spacing: -0.03em;
  color: rgb(var(--fg));
  text-shadow: 
    0 0 80px rgba(var(--accent), 0.15),
    0 4px 30px rgba(0, 0, 0, 0.3);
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

/* Accent line reveal */
.accent-reveal {
  animation: revealLine 1.5s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards;
  opacity: 0;
  transform: scaleY(0) rotate(12deg);
  transform-origin: top;
}

@keyframes revealLine {
  to {
    opacity: 1;
    transform: scaleY(1) rotate(12deg);
  }
}

.accent-reveal-h {
  animation: revealLineH 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.5s forwards;
  opacity: 0;
  transform: scaleX(0);
  transform-origin: left;
}

@keyframes revealLineH {
  to {
    opacity: 1;
    transform: scaleX(1);
  }
}

/* Glow border button */
.hero-btn-glow-border {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 0.875rem 1.5rem;
  font-size: 0.875rem;
  color: rgb(var(--fg));
  background: rgba(var(--bg), 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(var(--accent), 0.4);
  border-radius: 50px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-btn-glow-border::before {
  content: '';
  position: absolute;
  inset: -2px;
  background: linear-gradient(135deg, rgb(var(--accent)), rgb(var(--glow)), rgb(var(--accent)));
  border-radius: 52px;
  opacity: 0;
  z-index: -1;
  transition: opacity 0.4s ease;
}

.hero-btn-glow-border:hover {
  border-color: transparent;
  transform: translateY(-2px);
  box-shadow: 0 20px 40px rgba(var(--accent), 0.2);
}

.hero-btn-glow-border:hover::before {
  opacity: 0.5;
}

/* Ghost button */
.hero-btn-ghost {
  display: inline-flex;
  align-items: center;
  padding: 0.875rem 1.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(var(--fg)/0.8);
  background: transparent;
  border: none;
  transition: all 0.3s ease;
}

.hero-btn-ghost:hover {
  color: rgb(var(--accent));
}

/* Social icons */
.social-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(var(--fg), 0.05);
  color: rgb(var(--muted));
  transition: all 0.3s ease;
}

.social-icon:hover {
  background: rgba(var(--accent), 0.15);
  color: rgb(var(--accent));
  transform: translateY(-2px);
}

/* Scroll line indicator */
.scroll-line {
  width: 1px;
  height: 40px;
  background: linear-gradient(to bottom, rgb(var(--accent)), transparent);
  animation: scrollPulse 2s ease-in-out infinite;
}

@keyframes scrollPulse {
  0%, 100% {
    opacity: 1;
    transform: scaleY(1);
  }
  50% {
    opacity: 0.5;
    transform: scaleY(0.7);
  }
}

/* Hero zoom effect - subtle slow zoom */
.hero-zoom {
  transform: scale(1);
  transition: none;
}

.hero-zoom-active {
  animation: heroZoom 20s ease-out forwards;
}

@keyframes heroZoom {
  0% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

/* Hero image transition */
.hero-image-enter-active,
.hero-image-leave-active {
  transition: opacity 0.7s ease;
}

.hero-image-enter-from,
.hero-image-leave-to {
  opacity: 0;
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  .hero-zoom-active {
    animation: none;
    transform: scale(1);
  }
  
  .accent-reveal,
  .accent-reveal-h {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
