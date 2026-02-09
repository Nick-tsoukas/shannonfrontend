/**
 * ForestParticlesV2.js - Breathtaking Neon Lotus
 * 
 * A stunning audio-reactive lotus bloom with thousands of particles.
 * Dances to the music, blends with the background, and sparkles with energy.
 */

// Particle count for the flower - going all out!
const PARTICLE_COUNT = 12000

// Vertex shader - audio-reactive lotus bloom
const VERTEX_SHADER = /* wgsl */`
struct Uniforms {
  time: f32,
  aspectRatio: f32,
  bass: f32,
  mid: f32,
  high: f32,
  rms: f32,
  _pad0: f32,
  _pad1: f32,
}

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) color: vec4f,
}

@group(0) @binding(0) var<uniform> u: Uniforms;

// Hash function
fn hash(n: f32) -> f32 {
  return fract(sin(n) * 43758.5453123);
}

// Quad vertices for billboard
const quadVerts = array<vec2f, 6>(
  vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
  vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0)
);

@vertex
fn main(
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32
) -> VertexOutput {
  let quadIdx = vertexIndex % 6u;
  let quadPos = quadVerts[quadIdx];
  
  // Particle seed
  let seed = f32(instanceIndex);
  let totalParticles = 12000.0;
  let normalizedIdx = seed / totalParticles;
  
  // Random values
  let r1 = hash(seed);
  let r2 = hash(seed + 111.0);
  let r3 = hash(seed + 222.0);
  let r4 = hash(seed + 333.0);
  let r5 = hash(seed + 444.0);
  let r6 = hash(seed + 555.0);
  
  // Audio energy
  let bass = u.bass;
  let mid = u.mid;
  let high = u.high;
  let rms = u.rms;
  
  // Flower centered on screen
  let flowerCenterY = 0.0;
  
  // Particle types: 45% petals, 15% inner glow, 15% sparkles, 15% aura, 10% energy trails
  let isPetal = normalizedIdx < 0.45;
  let isInnerGlow = normalizedIdx >= 0.45 && normalizedIdx < 0.60;
  let isSparkle = normalizedIdx >= 0.60 && normalizedIdx < 0.75;
  let isAura = normalizedIdx >= 0.75 && normalizedIdx < 0.90;
  let isEnergyTrail = normalizedIdx >= 0.90;
  
  var x: f32;
  var y: f32;
  var size: f32;
  var col: vec3f;
  var alpha: f32;
  
  if (isPetal) {
    // PETALS - multiple layers of lotus petals, dancing to bass
    let petalIdx = normalizedIdx / 0.45;
    
    // 12 petals in a circle, multiple layers
    let petalCount = 12.0;
    let petalNum = floor(r1 * petalCount);
    let baseAngle = (petalNum / petalCount) * 6.28318;
    
    // Layer (inner, middle, outer, outermost)
    let layer = floor(r2 * 4.0);
    let layerRadius = 0.06 + layer * 0.055;
    let layerAngleOffset = layer * 0.15;
    
    // Petal shape
    let petalProgress = r3;
    let petalLength = layerRadius + petalProgress * 0.1;
    let petalWidth = sin(petalProgress * 3.14159) * 0.035 * (1.0 - layer * 0.1);
    
    let angle = baseAngle + layerAngleOffset;
    
    // Petal position with width variation
    let perpAngle = angle + 1.5708;
    let petalX = cos(angle) * petalLength + cos(perpAngle) * petalWidth * (r4 - 0.5);
    let petalY = sin(angle) * petalLength * 0.5 + petalProgress * 0.06 + sin(perpAngle) * petalWidth * (r4 - 0.5) * 0.3;
    
    x = petalX;
    y = flowerCenterY + petalY;
    
    // BASS PULSE - petals expand and contract with bass
    let bassPulse = 1.0 + bass * 0.25;
    x *= bassPulse;
    y = flowerCenterY + (y - flowerCenterY) * bassPulse;
    
    // Breathing animation
    let breathe = 1.0 + sin(u.time * 0.5 + petalNum * 0.5) * 0.04;
    x *= breathe;
    y = flowerCenterY + (y - flowerCenterY) * breathe;
    
    // MID frequency sway - petals dance side to side
    let sway = sin(u.time * 1.5 + angle * 2.0) * 0.015 * (1.0 + mid * 2.0);
    x += sway;
    
    // Color - blend with background (purple/green theme)
    let deepPurple = vec3f(0.4, 0.05, 0.6);
    let magenta = vec3f(0.85, 0.15, 0.55);
    let pink = vec3f(1.0, 0.5, 0.75);
    let neonGreen = vec3f(0.2, 0.9, 0.5);
    
    col = mix(deepPurple, magenta, petalProgress);
    col = mix(col, pink, layer / 4.0 * 0.4);
    // Add green tint on bass hits
    col = mix(col, neonGreen, bass * 0.15 * (1.0 - petalProgress));
    
    // Brightness boost with RMS
    col *= 1.0 + rms * 0.4;
    
    size = 0.004 + (1.0 - petalProgress * 0.4) * 0.003 + bass * 0.002;
    alpha = 0.4 + (1.0 - layer / 4.0) * 0.35 + rms * 0.2;
    
  } else if (isInnerGlow) {
    // INNER GLOW - pulsing center that reacts to all frequencies
    let glowIdx = (normalizedIdx - 0.45) / 0.15;
    
    // Circular distribution
    let angle = r1 * 6.28318 + u.time * 0.3;
    let baseRadius = sqrt(r2) * 0.05;
    
    // Pulse with bass
    let pulse = 1.0 + bass * 0.5 + sin(u.time * 2.5 + r3 * 6.28) * 0.15;
    let radius = baseRadius * pulse;
    
    x = cos(angle) * radius;
    y = flowerCenterY + sin(angle) * radius * 0.6;
    
    // Rotate faster with mid
    let rotSpeed = 0.3 + mid * 0.5;
    x = cos(angle + u.time * rotSpeed) * radius;
    y = flowerCenterY + sin(angle + u.time * rotSpeed) * radius * 0.6;
    
    // Golden core with white on highs
    let gold = vec3f(1.0, 0.85, 0.3);
    let white = vec3f(1.0, 1.0, 0.95);
    let cyan = vec3f(0.4, 1.0, 0.9);
    
    col = mix(gold, white, r4 * 0.5 + high * 0.5);
    col = mix(col, cyan, high * 0.3);
    col *= 1.0 + rms * 0.5;
    
    size = 0.005 + r3 * 0.005 + bass * 0.004;
    alpha = 0.7 + rms * 0.3;
    
  } else if (isSparkle) {
    // SPARKLES - react to high frequencies
    let sparkleIdx = (normalizedIdx - 0.60) / 0.15;
    
    // Orbit around flower
    let baseAngle = r1 * 6.28318;
    let baseRadius = 0.12 + r2 * 0.18;
    
    // Speed up orbit with mid
    let orbitSpeed = 0.15 + mid * 0.3;
    let angle = baseAngle + u.time * orbitSpeed;
    
    // Radius pulses with bass
    let radius = baseRadius * (1.0 + bass * 0.2) + sin(u.time * 0.7 + r4 * 6.28) * 0.04;
    
    x = cos(angle) * radius;
    y = flowerCenterY + sin(angle) * radius * 0.55 + (r4 - 0.5) * 0.12;
    
    // Float upward with high frequencies
    y += high * 0.08 * r5;
    
    // Twinkle intensifies with highs
    let twinkle = sin(u.time * 5.0 + seed * 12.0) * 0.5 + 0.5;
    let highTwinkle = twinkle * (0.5 + high * 1.5);
    
    // White/pink/cyan sparkles
    let sparkleWhite = vec3f(1.0, 1.0, 1.0);
    let sparklePink = vec3f(1.0, 0.7, 0.85);
    let sparkleCyan = vec3f(0.5, 1.0, 0.95);
    
    col = mix(sparklePink, sparkleWhite, highTwinkle);
    col = mix(col, sparkleCyan, r5 * 0.4);
    
    size = 0.003 + highTwinkle * 0.005;
    alpha = highTwinkle * 0.9;
    
  } else if (isAura) {
    // AURA - soft outer glow that blends with background
    let auraIdx = (normalizedIdx - 0.75) / 0.15;
    
    // Large soft particles around the flower
    let angle = r1 * 6.28318 + u.time * 0.05;
    let baseRadius = 0.25 + r2 * 0.2;
    
    // Breathe with bass
    let radius = baseRadius * (1.0 + bass * 0.15);
    
    x = cos(angle) * radius + sin(u.time * 0.2 + r3 * 6.28) * 0.03;
    y = flowerCenterY + sin(angle) * radius * 0.5 + (r4 - 0.5) * 0.15;
    
    // Soft purple/green aura matching background
    let auraPurple = vec3f(0.35, 0.05, 0.5);
    let auraGreen = vec3f(0.1, 0.5, 0.35);
    let auraMagenta = vec3f(0.6, 0.1, 0.45);
    
    // Blend based on position and time
    let colorBlend = sin(angle + u.time * 0.1) * 0.5 + 0.5;
    col = mix(auraPurple, auraGreen, colorBlend * 0.4);
    col = mix(col, auraMagenta, r5 * 0.3);
    col *= 0.8 + rms * 0.4;
    
    size = 0.015 + r3 * 0.01;
    alpha = 0.15 + rms * 0.1;
    
  } else {
    // ENERGY TRAILS - flowing particles that dance with music
    let trailIdx = (normalizedIdx - 0.90) / 0.10;
    
    // Spiral outward from center
    let spiralAngle = r1 * 6.28318 + u.time * (0.5 + mid * 0.8);
    let spiralProgress = fract(r2 + u.time * (0.2 + bass * 0.3));
    let spiralRadius = spiralProgress * 0.3;
    
    x = cos(spiralAngle + spiralProgress * 3.0) * spiralRadius;
    y = flowerCenterY + sin(spiralAngle + spiralProgress * 3.0) * spiralRadius * 0.5;
    
    // Add wave motion with mid
    x += sin(u.time * 2.0 + spiralProgress * 6.28) * 0.02 * mid;
    y += cos(u.time * 1.5 + spiralProgress * 6.28) * 0.015 * mid;
    
    // Color trails - green to purple gradient
    let trailGreen = vec3f(0.2, 1.0, 0.6);
    let trailPurple = vec3f(0.7, 0.2, 0.9);
    let trailCyan = vec3f(0.3, 0.95, 0.85);
    
    col = mix(trailGreen, trailPurple, spiralProgress);
    col = mix(col, trailCyan, high * 0.5);
    col *= 1.0 + rms * 0.6;
    
    // Fade out at edges
    let trailFade = 1.0 - spiralProgress;
    size = 0.004 + trailFade * 0.003;
    alpha = trailFade * 0.6 * (0.5 + rms * 0.5);
  }
  
  // Apply aspect ratio
  var pos = vec2f(x / u.aspectRatio, y);
  
  // Billboard offset
  let offset = quadPos * size;
  
  var output: VertexOutput;
  output.position = vec4f(pos + offset, 0.5, 1.0);
  output.uv = quadPos * 0.5 + 0.5;
  output.color = vec4f(col, alpha);
  
  return output;
}
`

// Fragment shader - soft glow particles
const FRAGMENT_SHADER = /* wgsl */`
struct FragmentInput {
  @location(0) uv: vec2f,
  @location(1) color: vec4f,
}

@fragment
fn main(input: FragmentInput) -> @location(0) vec4f {
  let center = input.uv - 0.5;
  let dist = length(center) * 2.0;
  
  // Soft circular glow
  let core = 1.0 - smoothstep(0.0, 0.4, dist);
  let glow = 1.0 - smoothstep(0.0, 1.0, dist);
  
  let intensity = core * 0.9 + glow * 0.4;
  
  if (intensity < 0.02) { discard; }
  
  let col = input.color.rgb * intensity * 1.2; // boost brightness
  let alpha = input.color.a * intensity;
  
  return vec4f(col, alpha);
}
`

/**
 * Create the forest particles system
 */
export async function createForestParticles(device, format, { tier = 'mid' } = {}) {
  const particleCount = PARTICLE_COUNT
  
  let uniformBuffer = null
  let renderPipeline = null
  let bindGroup = null
  let enabled = true

  // Create uniform buffer (32 bytes - time, aspectRatio, bass, mid, high, rms, 2 padding)
  uniformBuffer = device.createBuffer({
    size: 32,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })

  // Create shaders
  const vertexModule = device.createShaderModule({ code: VERTEX_SHADER })
  const fragmentModule = device.createShaderModule({ code: FRAGMENT_SHADER })

  // Bind group layout
  const bindGroupLayout = device.createBindGroupLayout({
    entries: [{
      binding: 0,
      visibility: GPUShaderStage.VERTEX,
      buffer: { type: 'uniform' }
    }]
  })

  // Render pipeline with additive blending
  renderPipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    vertex: { module: vertexModule, entryPoint: 'main' },
    fragment: {
      module: fragmentModule,
      entryPoint: 'main',
      targets: [{
        format,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' }
  })

  // Bind group
  bindGroup = device.createBindGroup({
    layout: bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: uniformBuffer } }]
  })

  /**
   * Update uniforms with audio data for reactivity
   */
  function update({ t, energy, width, height }) {
    if (!enabled) return
    
    const aspectRatio = width / height
    
    const data = new Float32Array([
      t,
      aspectRatio,
      energy?.bass || 0,
      energy?.mid || 0,
      energy?.high || 0,
      energy?.rms || 0,
      0, // padding
      0  // padding
    ])
    
    device.queue.writeBuffer(uniformBuffer, 0, data)
  }

  /**
   * Render particles
   */
  function render(renderPass) {
    if (!enabled) return
    
    renderPass.setPipeline(renderPipeline)
    renderPass.setBindGroup(0, bindGroup)
    renderPass.draw(6, particleCount) // 6 verts per quad, instanced
  }

  function toggle() {
    enabled = !enabled
    return enabled
  }

  function setEnabled(value) {
    enabled = value
  }

  return {
    update,
    render,
    toggle,
    setEnabled,
    isEnabled: () => enabled,
    getParticleCount: () => particleCount
  }
}

/**
 * Detect quality tier
 */
export function detectTier() {
  if (typeof window === 'undefined') return 'mid'
  const dpr = window.devicePixelRatio || 1
  if (dpr > 2 || window.innerWidth < 768) return 'low'
  if (window.innerWidth > 1920) return 'high'
  return 'mid'
}
