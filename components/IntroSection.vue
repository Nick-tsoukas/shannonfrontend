<template>
  <section class="relative min-h-screen flex items-center justify-center px-6 py-24 overflow-hidden">
    <!-- Content -->
    <div class="relative z-10 text-center max-w-3xl mx-auto">
      <div class="inline-block px-4 py-1 rounded-full bg-[rgb(var(--accent)/0.1)] text-[rgb(var(--accent))] text-sm font-medium mb-6 morph-transition">
        The Artist
      </div>
      <h2 class="text-4xl md:text-6xl font-bold text-[rgb(var(--fg))] mb-6 morph-transition" style="font-family: var(--font-display);">
        Shannon
      </h2>
      <p class="text-lg md:text-xl text-[rgb(var(--muted))] leading-relaxed morph-transition mb-8">
        A sonic journey through neon-lit dreamscapes. Where electronic beats meet raw emotion, 
        and every track tells a story that resonates deep within.
      </p>
      <div class="flex flex-wrap justify-center gap-4">
        <a 
          href="/experience" 
          class="px-6 py-3 rounded-full bg-[rgb(var(--accent))] text-white font-medium hover:opacity-90 transition-opacity"
        >
          Listen Now
        </a>
        <a 
          href="#" 
          class="px-6 py-3 rounded-full border border-[rgb(var(--fg)/0.2)] text-[rgb(var(--fg))] font-medium hover:bg-[rgb(var(--fg)/0.05)] transition-colors"
        >
          Learn More
        </a>
      </div>
    </div>
  </section>
</template>

<script setup>
</script>
