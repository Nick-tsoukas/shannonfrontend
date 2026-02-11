<template>
  <div class="relative min-h-screen">
    <!-- Transparent Header -->
    <AppHeader />

    <!-- Ambient Layers -->
    <div class="morph-ambient" />
    <div class="morph-bloom" />
    <div class="morph-vignette" />
    <div class="morph-grain" />

    <!-- Hero Section - Night baseline -->
    <MorphSection target="night" :priority="1.5" min-height="100vh">
      <Transition name="hero-swap" mode="out-in">
        <HeroSection v-if="activeHero === 'one'" key="hero-one" />
        <HeroTwo v-else-if="activeHero === 'two'" key="hero-two" />
        <HeroThree v-else-if="activeHero === 'three'" key="hero-three" />
      </Transition>
    </MorphSection>

    <!-- Intro Section - with toggleable shader -->
    <MorphSection target="night" :priority="1" min-height="100vh">
      <IntroSection />
    </MorphSection>

    <!-- Twilight Section - Sunset / Blue hour -->
    <MorphSection target="twilight" :priority="1" min-height="100vh" class="flex items-center justify-center px-6 py-24">
      <div class="text-center max-w-3xl mx-auto">
        <div class="inline-block px-4 py-1 rounded-full bg-[rgb(var(--accent)/0.1)] text-[rgb(var(--accent))] text-sm font-medium mb-6 morph-transition">
          Twilight Mode
        </div>
        <h2 class="text-4xl md:text-6xl font-bold text-[rgb(var(--fg))] mb-6 morph-transition">
          Purple Dusk
        </h2>
        <p class="text-lg md:text-xl text-[rgb(var(--muted))] leading-relaxed morph-transition">
          The sky fades to night. Warm rose and amber blend into cool violet. 
          This is Shannon in the blue hour—cinematic, nostalgic, and deeply purple.
        </p>
      </div>
    </MorphSection>

    <!-- Dream Section - Electric neon void -->
    <MorphSection target="dream" :priority="2" min-height="100vh" class="flex items-center justify-center px-6 py-24">
      <div class="text-center max-w-3xl mx-auto">
        <div class="inline-block px-4 py-1 rounded-full bg-[rgb(var(--accent)/0.15)] text-[rgb(var(--accent))] text-sm font-medium mb-6 morph-glow-text morph-transition">
          Dream Mode
        </div>
        <h2 class="text-4xl md:text-6xl font-bold text-[rgb(var(--fg))] mb-6 morph-chromatic morph-transition">
          Electric Void
        </h2>
        <p class="text-lg md:text-xl text-[rgb(var(--muted))] leading-relaxed morph-transition">
          Descend into the sonic void. Neon green pulses against electric purple glow. 
          This is Shannon in the dream state—transcendent, otherworldly, and infinite.
        </p>
        
        <!-- Dream Mode Accent Element -->
        <div class="mt-12 flex justify-center gap-6">
          <div class="w-4 h-4 rounded-full bg-[rgb(var(--accent))] animate-pulse morph-glow-border" />
          <div class="w-4 h-4 rounded-full bg-[rgb(var(--glow))] animate-pulse delay-100 morph-glow-border" />
          <div class="w-4 h-4 rounded-full bg-[rgb(var(--accent))] animate-pulse delay-200 morph-glow-border" />
        </div>
      </div>
    </MorphSection>

    <!-- Footer Section - Dream priority to maintain Dream at bottom -->
    <MorphSection target="dream" :priority="1" class="py-24 px-6">
      <div class="text-center">
        <p class="text-sm text-[rgb(var(--muted))] morph-transition">
          Press <kbd class="px-2 py-1 rounded bg-[rgb(var(--fg)/0.1)] text-[rgb(var(--fg))] font-mono text-xs">P</kbd> to open Producer Panel
        </p>
      </div>
    </MorphSection>

    <!-- Producer Panel -->
    <ProducerPanel />
  </div>
</template>

<script setup>
import { useHeroLayout } from '~/composables/useHeroLayout'

const { activeHero } = useHeroLayout()
</script>

<style>
/* Delay utilities for pulse animation */
.delay-100 {
  animation-delay: 100ms;
}
.delay-200 {
  animation-delay: 200ms;
}

/* Hero swap transition */
.hero-swap-enter-active,
.hero-swap-leave-active {
  transition: opacity 0.5s ease, transform 0.5s ease;
}

.hero-swap-enter-from {
  opacity: 0;
  transform: scale(1.02);
}

.hero-swap-leave-to {
  opacity: 0;
  transform: scale(0.98);
}
</style>
