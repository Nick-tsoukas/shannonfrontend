<template>
  <header 
    class="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
    :class="[
      scrolled ? 'bg-[rgb(var(--bg)/0.85)] backdrop-blur-md shadow-lg' : 'bg-transparent',
      scrolled ? 'py-3' : 'py-5'
    ]"
  >
    <nav class="max-w-7xl mx-auto px-6 flex items-center justify-between">
      <!-- Logo / Brand - Only shows after scroll -->
      <a href="/" class="group flex items-center gap-2">
        <span 
          class="text-xl md:text-2xl font-bold text-[rgb(var(--fg))] tracking-tight transition-all duration-500"
          :class="scrolled ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 pointer-events-none'"
        >
          Shannon Tehya
        </span>
      </a>

      <!-- Desktop Navigation -->
      <ul class="hidden md:flex items-center gap-8">
        <li v-for="link in navLinks" :key="link.label">
          <a 
            :href="link.href"
            class="nav-link text-sm uppercase tracking-[0.15em] text-[rgb(var(--fg)/0.8)] hover:text-[rgb(var(--accent))] transition-colors duration-300 relative"
          >
            {{ link.label }}
            <span class="nav-link-underline" />
          </a>
        </li>
      </ul>

      <!-- Mobile Menu Button -->
      <button 
        @click="mobileMenuOpen = !mobileMenuOpen"
        class="md:hidden p-2 text-[rgb(var(--fg))] hover:text-[rgb(var(--accent))] transition-colors"
        aria-label="Toggle menu"
      >
        <svg 
          v-if="!mobileMenuOpen" 
          class="w-6 h-6" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        <svg 
          v-else 
          class="w-6 h-6" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </nav>

    <!-- Mobile Menu -->
    <Transition name="mobile-menu">
      <div 
        v-if="mobileMenuOpen"
        class="md:hidden absolute top-full left-0 right-0 bg-[rgb(var(--bg)/0.95)] backdrop-blur-lg border-t border-[rgb(var(--fg)/0.1)]"
      >
        <ul class="flex flex-col py-4">
          <li v-for="link in navLinks" :key="link.label">
            <a 
              :href="link.href"
              @click="mobileMenuOpen = false"
              class="block px-6 py-3 text-sm uppercase tracking-[0.15em] text-[rgb(var(--fg)/0.8)] hover:text-[rgb(var(--accent))] hover:bg-[rgb(var(--fg)/0.05)] transition-all duration-300"
            >
              {{ link.label }}
            </a>
          </li>
        </ul>
      </div>
    </Transition>
  </header>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const navLinks = [
  { label: 'Home', href: '#' },
  { label: 'About', href: '#about' },
  { label: 'Music', href: '#music' },
  { label: 'Connect', href: '#connect' }
]

const scrolled = ref(false)
const mobileMenuOpen = ref(false)

function handleScroll() {
  scrolled.value = window.scrollY > 50
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.nav-link {
  position: relative;
}

.nav-link-underline {
  position: absolute;
  bottom: -4px;
  left: 0;
  width: 0;
  height: 1px;
  background: rgb(var(--accent));
  transition: width 0.3s ease;
}

.nav-link:hover .nav-link-underline {
  width: 100%;
}

/* Mobile menu transitions */
.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transition: all 0.3s ease;
}

.mobile-menu-enter-from,
.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
