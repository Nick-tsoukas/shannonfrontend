<template>
  <canvas 
    ref="canvasRef" 
    class="absolute inset-0 w-full h-full z-0"
    :class="{ 'pointer-events-none': true }"
  />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useMorphTheme } from '~/composables/useMorphTheme'

const props = defineProps({
  /** Enable reduced motion mode */
  reducedMotion: {
    type: Boolean,
    default: false
  }
})

const canvasRef = ref(null)
const { state } = useMorphTheme()

const emit = defineEmits(['ready'])

let gl = null
let program = null
let animationId = null
let startTime = 0
let prefersReducedMotion = false

// Vertex shader - simple fullscreen quad
const vertexShaderSource = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

// Fragment shader - 4-layer premium aesthetic
const fragmentShaderSource = `
  precision highp float;
  
  varying vec2 v_uv;
  
  uniform float u_time;
  uniform float u_morph;
  uniform vec2 u_resolution;
  uniform float u_reducedMotion;
  
  // Palette colors (RGB 0-1)
  uniform vec3 u_colorA;      // gradA - primary gradient color
  uniform vec3 u_colorB;      // gradB - secondary gradient color
  uniform vec3 u_void;        // true black for Dream
  uniform vec3 u_neonPurple;  // neon purple for Dream
  uniform vec3 u_neonGreen;   // neon green for Dream
  
  // Effect intensities
  uniform float u_grainStrength;
  uniform float u_glowIntensity;
  
  // ============================================
  // NOISE FUNCTIONS
  // ============================================
  
  // Simple hash for pseudo-random
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  
  // Value noise
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f); // smoothstep
    
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  
  // Fractal Brownian Motion (layered noise)
  float fbm(vec2 p, int octaves) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    
    for (int i = 0; i < 4; i++) {
      if (i >= octaves) break;
      value += amplitude * noise(p * frequency);
      frequency *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }
  
  // ============================================
  // LAYER A: BASE GRADIENT FIELD
  // ============================================
  
  vec3 baseGradient(vec2 uv, float time) {
    // Radial gradient from center
    vec2 center = vec2(0.5, 0.4); // slightly above center
    float radial = length(uv - center);
    
    // Vertical gradient (darker at bottom)
    float vertical = uv.y;
    
    // Combine for smooth gradient field
    float gradientMix = radial * 0.5 + (1.0 - vertical) * 0.5;
    gradientMix = smoothstep(0.0, 1.0, gradientMix);
    
    // Deep purple base colors
    vec3 colorTop = vec3(0.12, 0.06, 0.22);    // #1F0F38 - deep violet
    vec3 colorBottom = vec3(0.05, 0.02, 0.12); // #0D0520 - near black purple
    
    // Blend based on gradient
    vec3 baseColor = mix(colorTop, colorBottom, gradientMix);
    
    // Add subtle animated purple haze
    float haze = fbm(uv * 1.5 + time * 0.02, 2);
    vec3 purpleHaze = vec3(0.18, 0.08, 0.28) * haze * 0.3;
    
    return baseColor + purpleHaze;
  }
  
  // ============================================
  // LAYER B: DOMAIN WARP (subtle distortion)
  // ============================================
  
  vec2 domainWarp(vec2 uv, float time, float intensity) {
    // Low-frequency noise for smooth warping - faster movement
    float warpX = fbm(uv * 2.0 + time * 0.12, 3) - 0.5;
    float warpY = fbm(uv * 2.0 + vec2(100.0) + time * 0.1, 3) - 0.5;
    
    // Scale warp by intensity
    return uv + vec2(warpX, warpY) * intensity;
  }
  
  // ============================================
  // LAYER C: NEON EDGE ENERGY (Dream ramp)
  // ============================================
  
  vec3 neonEdgeEnergy(vec2 uv, float time, float dreamRamp) {
    if (dreamRamp < 0.01) return vec3(0.0);
    
    // Create flowing neon contours using noise
    float n1 = fbm(uv * 3.0 + time * 0.08, 4);
    float n2 = fbm(uv * 4.0 - time * 0.06 + vec2(50.0), 4);
    
    // Edge detection via noise gradient
    float edge1 = abs(n1 - 0.5) * 2.0;
    float edge2 = abs(n2 - 0.5) * 2.0;
    
    // Create soft neon bands
    float neonBand1 = smoothstep(0.3, 0.0, edge1);
    float neonBand2 = smoothstep(0.35, 0.0, edge2);
    
    // Neon colors
    vec3 purple = u_neonPurple * neonBand1;
    vec3 green = u_neonGreen * neonBand2 * 0.7;
    
    // Combine with soft blend
    vec3 neon = purple + green * 0.8;
    
    // Apply dream ramp intensity (squared for dramatic pull)
    float intensity = dreamRamp * dreamRamp * 1.5;
    
    return neon * intensity;
  }
  
  // ============================================
  // LAYER D: FILM GRAIN
  // ============================================
  
  float filmGrain(vec2 uv, float time) {
    // Stable-ish grain (slow time evolution)
    float grainTime = floor(time * 8.0) / 8.0; // quantize time
    return hash(uv * u_resolution + grainTime) * 2.0 - 1.0;
  }
  
  // ============================================
  // CENTER CALM MASK (keep text readable)
  // ============================================
  
  float centerCalmMask(vec2 uv) {
    vec2 center = vec2(0.5, 0.45);
    float dist = length((uv - center) * vec2(1.0, 1.3)); // elliptical
    return smoothstep(0.0, 0.55, dist);
  }
  
  // ============================================
  // MAIN
  // ============================================
  
  void main() {
    vec2 uv = v_uv;
    float time = u_time * (1.0 - u_reducedMotion * 0.95); // near-freeze if reduced motion
    
    // HERO SHADER - Always active, SCREEN blend (black=invisible, bright=adds light)
    
    float warpIntensity = 0.03;
    vec2 warpedUV = domainWarp(uv, time, warpIntensity);
    float calmMask = centerCalmMask(uv);
    
    // Flowing aurora bands - faster movement
    float n1 = fbm(warpedUV * 3.0 + time * 0.15, 3);
    float n2 = fbm(warpedUV * 4.0 - time * 0.12 + vec2(100.0), 3);
    
    float band1 = smoothstep(0.35, 0.5, n1) * smoothstep(0.65, 0.5, n1);
    float band2 = smoothstep(0.4, 0.55, n2) * smoothstep(0.7, 0.55, n2);
    
    // Neon colors - visible purple and cyan glow
    vec3 neonPurple = vec3(0.25, 0.1, 0.35) * band1;
    vec3 neonCyan = vec3(0.1, 0.2, 0.25) * band2;
    
    // Push to edges
    neonPurple *= calmMask;
    neonCyan *= calmMask;
    
    // Subtle ambient glow - faster drift
    float ambientNoise = fbm(warpedUV * 2.0 + time * 0.1, 2);
    vec3 ambient = vec3(0.08, 0.04, 0.12) * ambientNoise;
    
    // Center halo
    float centerGlow = 1.0 - calmMask;
    centerGlow = centerGlow * centerGlow * 0.15;
    vec3 halo = vec3(0.12, 0.08, 0.15) * centerGlow;
    
    // Combine - start black (no effect)
    vec3 color = vec3(0.0);
    color += ambient;
    color += neonPurple;
    color += neonCyan;
    color += halo;
    
    // Film grain
    float grain = filmGrain(uv, time) * 0.02;
    color += max(grain, 0.0) * 0.1;
    
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`

// Compile shader
function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(shader))
    gl.deleteShader(shader)
    return null
  }
  return shader
}

// Create program
function createProgram(gl, vertexShader, fragmentShader) {
  const program = gl.createProgram()
  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)
  
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }
  return program
}

// Convert RGB array [0-255] to normalized [0-1]
function normalizeRGB(rgb) {
  if (!rgb || rgb.length !== 3) return [0, 0, 0]
  return rgb.map(v => v / 255)
}

// Get current palette colors from CSS variables
function getColorsFromCSS() {
  // Default colors matching Night palette
  const defaults = {
    colorA: [0.094, 0.071, 0.176],  // #18122D - dark violet
    colorB: [0.125, 0.086, 0.216],  // #201637 - slightly lighter
    void: [0.008, 0, 0.031],        // #020008 - true black void
    neonPurple: [0.7, 0, 1],        // #B400FF
    neonGreen: [0, 1, 0.5],         // #00FF80
    grain: 0.025,
    glow: 0.8
  }
  
  if (typeof document === 'undefined') {
    return defaults
  }
  
  const style = getComputedStyle(document.documentElement)
  
  // Parse CSS variables (space-separated RGB)
  const parseRGB = (varName, fallback) => {
    const val = style.getPropertyValue(varName).trim()
    if (!val) return fallback
    const parts = val.split(' ').map(Number).filter(n => !isNaN(n))
    if (parts.length !== 3) return fallback
    return parts.map(v => v / 255)
  }
  
  const parseFloatVar = (varName, fallback) => {
    const val = style.getPropertyValue(varName).trim()
    const num = parseFloat(val)
    return isNaN(num) ? fallback : num
  }
  
  return {
    colorA: parseRGB('--gradA', defaults.colorA),
    colorB: parseRGB('--gradB', defaults.colorB),
    void: defaults.void,
    neonPurple: defaults.neonPurple,
    neonGreen: defaults.neonGreen,
    grain: parseFloatVar('--grain', defaults.grain),
    glow: parseFloatVar('--bloom', defaults.glow)
  }
}

// Uniform locations cache
let uniforms = {}

function initGL() {
  const canvas = canvasRef.value
  if (!canvas) {
    console.error('[ShaderBackground] Canvas ref not found')
    return false
  }
  
  console.log('[ShaderBackground] Initializing WebGL...')
  
  gl = canvas.getContext('webgl', { 
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    preserveDrawingBuffer: false
  })
  
  if (!gl) {
    console.warn('[ShaderBackground] WebGL not supported')
    return false
  }
  
  console.log('[ShaderBackground] WebGL context created')
  
  // Compile shaders
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource)
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource)
  
  if (!vertexShader || !fragmentShader) return false
  
  program = createProgram(gl, vertexShader, fragmentShader)
  if (!program) return false
  
  gl.useProgram(program)
  
  // Create fullscreen quad
  const positions = new Float32Array([
    -1, -1,
     1, -1,
    -1,  1,
     1,  1
  ])
  
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW)
  
  const positionLoc = gl.getAttribLocation(program, 'a_position')
  gl.enableVertexAttribArray(positionLoc)
  gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0)
  
  // Cache uniform locations
  uniforms = {
    time: gl.getUniformLocation(program, 'u_time'),
    morph: gl.getUniformLocation(program, 'u_morph'),
    resolution: gl.getUniformLocation(program, 'u_resolution'),
    reducedMotion: gl.getUniformLocation(program, 'u_reducedMotion'),
    colorA: gl.getUniformLocation(program, 'u_colorA'),
    colorB: gl.getUniformLocation(program, 'u_colorB'),
    void: gl.getUniformLocation(program, 'u_void'),
    neonPurple: gl.getUniformLocation(program, 'u_neonPurple'),
    neonGreen: gl.getUniformLocation(program, 'u_neonGreen'),
    grainStrength: gl.getUniformLocation(program, 'u_grainStrength'),
    glowIntensity: gl.getUniformLocation(program, 'u_glowIntensity')
  }
  
  console.log('[ShaderBackground] Shader program created successfully')
  return true
}

function resize() {
  const canvas = canvasRef.value
  if (!canvas || !gl) return
  
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = canvas.clientWidth * dpr
  const height = canvas.clientHeight * dpr
  
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
    gl.viewport(0, 0, width, height)
  }
}

function render(timestamp) {
  if (!gl || !program) return
  
  resize()
  
  const time = (timestamp - startTime) / 1000
  const colors = getColorsFromCSS()
  
  // Set uniforms
  gl.uniform1f(uniforms.time, time)
  gl.uniform1f(uniforms.morph, state.morph)
  gl.uniform2f(uniforms.resolution, canvasRef.value.width, canvasRef.value.height)
  gl.uniform1f(uniforms.reducedMotion, prefersReducedMotion ? 1.0 : 0.0)
  
  gl.uniform3fv(uniforms.colorA, colors.colorA)
  gl.uniform3fv(uniforms.colorB, colors.colorB)
  gl.uniform3fv(uniforms.void, colors.void)
  gl.uniform3fv(uniforms.neonPurple, colors.neonPurple)
  gl.uniform3fv(uniforms.neonGreen, colors.neonGreen)
  
  gl.uniform1f(uniforms.grainStrength, colors.grain)
  gl.uniform1f(uniforms.glowIntensity, colors.glow)
  
  // Draw
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  
  animationId = requestAnimationFrame(render)
}

function checkReducedMotion() {
  if (typeof window === 'undefined') return false
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion = mq.matches || props.reducedMotion
  
  mq.addEventListener('change', (e) => {
    prefersReducedMotion = e.matches || props.reducedMotion
  })
}

onMounted(() => {
  checkReducedMotion()
  
  if (initGL()) {
    startTime = performance.now()
    animationId = requestAnimationFrame(render)
    
    window.addEventListener('resize', resize)
    
    // Emit ready after first frame renders
    requestAnimationFrame(() => {
      emit('ready')
    })
  } else {
    // Emit ready even if WebGL fails (graceful degradation)
    emit('ready')
  }
})

onUnmounted(() => {
  if (animationId) {
    cancelAnimationFrame(animationId)
  }
  window.removeEventListener('resize', resize)
  
  if (gl && program) {
    gl.deleteProgram(program)
  }
})

// Watch for reduced motion prop changes
watch(() => props.reducedMotion, (val) => {
  prefersReducedMotion = val
})
</script>

<style scoped>
canvas {
  display: block;
  background: transparent;
}
</style>
