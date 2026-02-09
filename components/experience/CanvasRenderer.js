/**
 * CanvasRenderer.js - v0 Canvas 2D Renderer
 * 
 * THIS IS V0 - A placeholder Canvas 2D renderer for the audio-reactive experience.
 * Will be replaced with WebGPU/Three.js particle goddess renderer in future versions.
 * The AudioEngine and EnergyMapper modules will remain intact during upgrade.
 * 
 * Current implementation: "Neon Forest" energy world
 * - Dark background with purple/green radial gradient
 * - Center breathing glow responding to bass/rms
 * - Ring shockwaves on transient peaks
 * - Drifting particles influenced by high frequencies
 */

export function createCanvasRenderer(canvas, { dprCap = 2 } = {}) {
  const ctx = canvas.getContext('2d')
  let width = 0
  let height = 0
  let dpr = 1
  let animationId = null
  let particles = []
  let shockwaves = []
  
  // Colors
  const colors = {
    bg: '#020008',
    purple: '#8B00FF',
    green: '#00FF80',
    cyan: '#00D4FF',
    white: '#FFFFFF'
  }

  /**
   * Resize canvas to viewport
   */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, dprCap)
    width = window.innerWidth
    height = window.innerHeight
    
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    
    ctx.scale(dpr, dpr)
  }

  /**
   * Initialize particles
   */
  function initParticles(count = 60) {
    particles = []
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 1,
        alpha: Math.random() * 0.5 + 0.2,
        hue: Math.random() > 0.5 ? 280 : 160 // purple or green
      })
    }
  }

  /**
   * Add a shockwave ring
   */
  function addShockwave() {
    shockwaves.push({
      x: width / 2,
      y: height / 2,
      radius: 50,
      maxRadius: Math.min(width, height) * 0.6,
      alpha: 0.6,
      speed: 8
    })
  }

  /**
   * Update and draw particles
   */
  function drawParticles(energy) {
    const { high, rms } = energy
    
    particles.forEach(p => {
      // Update position with energy influence
      p.x += p.vx + (Math.random() - 0.5) * high * 2
      p.y += p.vy + (Math.random() - 0.5) * high * 2
      
      // Wrap around screen
      if (p.x < 0) p.x = width
      if (p.x > width) p.x = 0
      if (p.y < 0) p.y = height
      if (p.y > height) p.y = 0
      
      // Draw particle
      const size = p.size * (1 + rms * 0.5)
      const alpha = p.alpha * (0.5 + high * 0.5)
      
      ctx.beginPath()
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2)
      ctx.fillStyle = `hsla(${p.hue}, 100%, 70%, ${alpha})`
      ctx.fill()
    })
  }

  /**
   * Update and draw shockwaves
   */
  function drawShockwaves() {
    shockwaves = shockwaves.filter(sw => {
      sw.radius += sw.speed
      sw.alpha *= 0.96
      
      if (sw.alpha < 0.01 || sw.radius > sw.maxRadius) {
        return false
      }
      
      ctx.beginPath()
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(139, 0, 255, ${sw.alpha})`
      ctx.lineWidth = 2
      ctx.stroke()
      
      return true
    })
  }

  /**
   * Draw center breathing glow
   */
  function drawCenterGlow(energy) {
    const { bass, rms } = energy
    const cx = width / 2
    const cy = height / 2
    
    // Base size responds to bass
    const baseSize = Math.min(width, height) * 0.15
    const size = baseSize * (1 + bass * 0.8 + rms * 0.4)
    
    // Outer glow
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 2)
    gradient.addColorStop(0, `rgba(139, 0, 255, ${0.3 + rms * 0.3})`)
    gradient.addColorStop(0.3, `rgba(0, 255, 128, ${0.15 + bass * 0.2})`)
    gradient.addColorStop(0.6, `rgba(139, 0, 255, ${0.05 + rms * 0.1})`)
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    
    ctx.beginPath()
    ctx.arc(cx, cy, size * 2, 0, Math.PI * 2)
    ctx.fillStyle = gradient
    ctx.fill()
    
    // Inner bright core
    const coreGradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5)
    coreGradient.addColorStop(0, `rgba(255, 255, 255, ${0.4 + bass * 0.4})`)
    coreGradient.addColorStop(0.5, `rgba(139, 0, 255, ${0.3 + rms * 0.3})`)
    coreGradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    
    ctx.beginPath()
    ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2)
    ctx.fillStyle = coreGradient
    ctx.fill()
  }

  /**
   * Draw background gradient
   */
  function drawBackground(energy) {
    const { rms } = energy
    
    // Dark base
    ctx.fillStyle = colors.bg
    ctx.fillRect(0, 0, width, height)
    
    // Subtle radial gradient
    const cx = width / 2
    const cy = height / 2
    const radius = Math.max(width, height) * 0.8
    
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    gradient.addColorStop(0, `rgba(20, 0, 40, ${0.3 + rms * 0.2})`)
    gradient.addColorStop(0.5, `rgba(10, 0, 20, ${0.2 + rms * 0.1})`)
    gradient.addColorStop(1, 'rgba(2, 0, 8, 0)')
    
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
  }

  /**
   * Main render function
   */
  function render({ t, energy }) {
    // Reset transform for new frame
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    
    // Draw layers
    drawBackground(energy)
    drawCenterGlow(energy)
    drawShockwaves()
    drawParticles(energy)
    
    // Trigger shockwave on peak
    if (energy.isPeak) {
      addShockwave()
    }
  }

  /**
   * Start render loop
   */
  function start(loopFn) {
    resize()
    initParticles()
    
    window.addEventListener('resize', resize)
    
    function loop(timestamp) {
      loopFn(timestamp)
      animationId = requestAnimationFrame(loop)
    }
    
    animationId = requestAnimationFrame(loop)
  }

  /**
   * Stop render loop
   */
  function stop() {
    if (animationId) {
      cancelAnimationFrame(animationId)
      animationId = null
    }
    window.removeEventListener('resize', resize)
  }

  return {
    render,
    start,
    stop,
    resize,
    addShockwave
  }
}
