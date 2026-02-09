/**
 * ForestParticles.js - WebGPU Particle Forest Layer (v2 - Simplified)
 * 
 * Audio-reactive particle system that creates a spiritual neon forest effect.
 * Uses a simpler vertex-only approach (no compute shaders) for stability.
 * Particles are rendered as instanced billboards with procedural animation in vertex shader.
 */

// Quality tier configurations - conservative counts for stability
const TIER_CONFIG = {
  low: { particles: 5000, dprCap: 1.5 },
  mid: { particles: 15000, dprCap: 1.75 },
  high: { particles: 30000, dprCap: 2.0 },
  ultra: { particles: 50000, dprCap: 2.0 }
}

// Compute shader for particle simulation
const COMPUTE_SHADER = /* wgsl */`
struct Particle {
  position: vec4f,  // xyz = position, w = life
  velocity: vec4f,  // xyz = velocity, w = size
  seed: vec4f,      // random seeds for variation
}

struct Uniforms {
  time: f32,
  deltaTime: f32,
  particleCount: u32,
  _pad0: u32,
  resolution: vec2f,
  bass: f32,
  mid: f32,
  high: f32,
  rms: f32,
  windStrength: f32,
  growthFactor: f32,
}

struct TreeTrunk {
  position: vec2f,  // xz position
  height: f32,
  spread: f32,
}

@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> u: Uniforms;
@group(0) @binding(2) var<storage, read> trees: array<TreeTrunk>;

// Hash functions for noise
fn hash(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  p3 = p3 + dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

fn hash3(p: vec3f) -> vec3f {
  var p3 = fract(p * vec3f(0.1031, 0.1030, 0.0973));
  p3 = p3 + dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yxx) * p3.zyx);
}

// Curl-noise approximation for organic flow
fn curlNoise(p: vec3f, t: f32) -> vec3f {
  let eps = 0.01;
  let n1 = hash3(p + vec3f(eps, 0.0, 0.0) + t * 0.1);
  let n2 = hash3(p - vec3f(eps, 0.0, 0.0) + t * 0.1);
  let n3 = hash3(p + vec3f(0.0, eps, 0.0) + t * 0.1);
  let n4 = hash3(p - vec3f(0.0, eps, 0.0) + t * 0.1);
  let n5 = hash3(p + vec3f(0.0, 0.0, eps) + t * 0.1);
  let n6 = hash3(p - vec3f(0.0, 0.0, eps) + t * 0.1);
  
  return vec3f(
    (n3.z - n4.z) - (n5.y - n6.y),
    (n5.x - n6.x) - (n1.z - n2.z),
    (n1.y - n2.y) - (n3.x - n4.x)
  ) * 0.5;
}

// Find nearest tree trunk and compute attraction
fn getTreeAttraction(pos: vec3f, seed: f32) -> vec3f {
  var nearestDist = 999.0;
  var nearestTree = vec2f(0.0);
  var nearestHeight = 1.0;
  var nearestSpread = 0.3;
  
  // Find nearest tree (use seed to add variation)
  let treeOffset = u32(seed * 8.0) % 32u;
  for (var i = 0u; i < 8u; i++) {
    let idx = (i + treeOffset) % 32u;
    let tree = trees[idx];
    let dist = length(pos.xz - tree.position);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestTree = tree.position;
      nearestHeight = tree.height;
      nearestSpread = tree.spread;
    }
  }
  
  // Attraction toward trunk axis
  let toTrunk = vec2f(nearestTree.x - pos.x, nearestTree.y - pos.z);
  let trunkDist = length(toTrunk);
  
  // Height-based behavior
  let heightRatio = pos.y / nearestHeight;
  
  // Near ground: strong attraction to trunk (roots)
  // Mid height: moderate attraction (trunk)
  // Near top: spread outward (canopy)
  var attraction = vec3f(0.0);
  
  if (heightRatio < 0.3) {
    // Roots - converge toward trunk
    let strength = (1.0 - heightRatio / 0.3) * 0.5;
    attraction.x = toTrunk.x * strength;
    attraction.z = toTrunk.y * strength;
    attraction.y = 0.1; // Slight upward
  } else if (heightRatio < 0.7) {
    // Trunk - moderate attraction
    let strength = 0.2;
    attraction.x = toTrunk.x * strength;
    attraction.z = toTrunk.y * strength;
    attraction.y = 0.3; // Upward flow
  } else {
    // Canopy - spread outward
    let spreadStrength = (heightRatio - 0.7) / 0.3 * nearestSpread;
    attraction.x = -toTrunk.x * spreadStrength * 0.3;
    attraction.z = -toTrunk.y * spreadStrength * 0.3;
    attraction.y = 0.1; // Gentle upward
  }
  
  return attraction;
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) id: vec3u) {
  let idx = id.x;
  if (idx >= u.particleCount) { return; }
  
  var p = particles[idx];
  let seed = p.seed;
  
  // Time with variation per particle
  let t = u.time + seed.x * 10.0;
  let dt = u.deltaTime;
  
  // Current position
  var pos = p.position.xyz;
  var vel = p.velocity.xyz;
  var life = p.position.w;
  var size = p.velocity.w;
  
  // === FORCES ===
  
  // 1. Tree attraction field
  let treeForce = getTreeAttraction(pos, seed.y) * (0.5 + u.mid * 0.5);
  
  // 2. Curl noise flow (organic wind)
  let noisePos = pos * 2.0 + vec3f(0.0, t * 0.1, 0.0);
  let curlForce = curlNoise(noisePos, t) * u.windStrength * (0.3 + u.rms * 0.3);
  
  // 3. Upward drift (growth energy from mid/vocals)
  let upwardForce = vec3f(0.0, 0.15 + u.mid * 0.3 + u.rms * 0.2, 0.0);
  
  // 4. Bass shockwave pulses (travel upward from ground)
  let bassPhase = fract(t * 0.5 - pos.y * 2.0);
  let bassWave = smoothstep(0.0, 0.1, bassPhase) * smoothstep(0.2, 0.1, bassPhase);
  let bassForce = vec3f(0.0, bassWave * u.bass * 0.8, 0.0);
  
  // 5. High frequency sparkle jitter (subtle, near tips)
  let sparkleJitter = (hash3(pos * 100.0 + t) - 0.5) * u.high * 0.1 * smoothstep(0.5, 1.0, pos.y);
  
  // 6. Gentle sway (breathing motion)
  let swayPhase = t * 0.3 + seed.z * 6.28;
  let sway = vec3f(sin(swayPhase) * 0.02, 0.0, cos(swayPhase * 0.7) * 0.02) * (0.5 + pos.y);
  
  // Combine forces
  let totalForce = treeForce + curlForce + upwardForce + bassForce + sparkleJitter + sway;
  
  // Update velocity with damping
  vel = vel * 0.95 + totalForce * dt * 2.0;
  
  // Clamp velocity
  let maxSpeed = 0.5;
  let speed = length(vel);
  if (speed > maxSpeed) {
    vel = vel / speed * maxSpeed;
  }
  
  // Update position
  pos = pos + vel * dt;
  
  // === BOUNDARIES & RESPAWN ===
  
  // Decrease life
  life = life - dt * (0.1 + seed.w * 0.1);
  
  // Respawn if dead or out of bounds
  let needsRespawn = life <= 0.0 || pos.y > 1.5 || pos.y < -0.1 || 
                     abs(pos.x) > 1.5 || abs(pos.z) > 1.5;
  
  if (needsRespawn) {
    // Respawn at ground level
    let respawnSeed = hash3(vec3f(f32(idx), t, seed.x));
    pos.x = (respawnSeed.x - 0.5) * 2.0;
    pos.z = (respawnSeed.y - 0.5) * 2.0;
    pos.y = respawnSeed.z * 0.2; // Start near ground
    vel = vec3f(0.0, 0.05, 0.0);
    life = 3.0 + respawnSeed.z * 4.0;
    size = 0.003 + seed.w * 0.004;
  }
  
  // Size variation based on height and audio
  let dynamicSize = size * (1.0 + u.bass * 0.3) * (1.0 + (1.0 - pos.y) * 0.5);
  
  // Write back
  p.position = vec4f(pos, life);
  p.velocity = vec4f(vel, dynamicSize);
  particles[idx] = p;
}
`

// Vertex shader for particle rendering
const VERTEX_SHADER = /* wgsl */`
struct Particle {
  position: vec4f,
  velocity: vec4f,
  seed: vec4f,
}

struct Uniforms {
  time: f32,
  deltaTime: f32,
  particleCount: u32,
  _pad0: u32,
  resolution: vec2f,
  bass: f32,
  mid: f32,
  high: f32,
  rms: f32,
  windStrength: f32,
  growthFactor: f32,
}

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) color: vec4f,
  @location(2) glow: f32,
}

@group(0) @binding(0) var<storage, read> particles: array<Particle>;
@group(0) @binding(1) var<uniform> u: Uniforms;

// Billboard quad vertices
const quadVertices = array<vec2f, 6>(
  vec2f(-1.0, -1.0),
  vec2f(1.0, -1.0),
  vec2f(1.0, 1.0),
  vec2f(-1.0, -1.0),
  vec2f(1.0, 1.0),
  vec2f(-1.0, 1.0)
);

@vertex
fn main(
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32
) -> VertexOutput {
  let p = particles[instanceIndex];
  let quadIdx = vertexIndex % 6u;
  let quadPos = quadVertices[quadIdx];
  
  // Particle properties
  let pos = p.position.xyz;
  let life = p.position.w;
  let size = p.velocity.w;
  let seed = p.seed;
  
  // Billboard size (larger near ground for fog effect)
  let baseSize = size * (1.0 + (1.0 - pos.y) * 0.3);
  
  // Project to screen space
  let aspect = u.resolution.x / u.resolution.y;
  var screenPos = vec2f(pos.x * 0.8, pos.y * 1.5 - 0.5);
  screenPos.x /= aspect;
  
  // Add depth-based scaling (fake perspective)
  let depth = pos.z * 0.3 + 0.7;
  screenPos = screenPos * depth;
  let finalSize = baseSize * depth;
  
  // Quad offset
  let offset = quadPos * finalSize;
  
  var output: VertexOutput;
  output.position = vec4f(screenPos + offset, pos.z * 0.5 + 0.5, 1.0);
  output.uv = quadPos * 0.5 + 0.5;
  
  // Color based on height and seed
  let heightRatio = pos.y;
  
  // Base colors: emerald green core, purple aura
  let emerald = vec3f(0.1, 0.8, 0.4);
  let purple = vec3f(0.6, 0.2, 0.9);
  let white = vec3f(1.0, 1.0, 1.0);
  
  // Mix based on height and seed
  var baseColor = mix(emerald, purple, seed.x * 0.5 + heightRatio * 0.3);
  
  // Add white sparkle for high frequencies
  let sparkle = smoothstep(0.7, 1.0, seed.y) * u.high;
  baseColor = mix(baseColor, white, sparkle * 0.5);
  
  // Alpha based on life and height (denser near ground)
  let lifeAlpha = smoothstep(0.0, 0.5, life) * smoothstep(5.0, 3.0, life);
  let heightAlpha = 0.6 + (1.0 - heightRatio) * 0.4;
  let alpha = lifeAlpha * heightAlpha * (0.3 + u.rms * 0.3);
  
  output.color = vec4f(baseColor, alpha);
  output.glow = 0.5 + u.bass * 0.3 + seed.z * 0.2;
  
  return output;
}
`

// Fragment shader for particle rendering
const FRAGMENT_SHADER = /* wgsl */`
struct FragmentInput {
  @location(0) uv: vec2f,
  @location(1) color: vec4f,
  @location(2) glow: f32,
}

@fragment
fn main(input: FragmentInput) -> @location(0) vec4f {
  // Soft circular falloff
  let center = input.uv - 0.5;
  let dist = length(center) * 2.0;
  
  // Core glow
  let coreFalloff = 1.0 - smoothstep(0.0, 0.5, dist);
  
  // Outer glow (softer, larger)
  let outerFalloff = 1.0 - smoothstep(0.0, 1.0, dist);
  
  // Combine with glow intensity
  let intensity = coreFalloff * 0.8 + outerFalloff * 0.3 * input.glow;
  
  // Edge sparkle (subtle rim)
  let edgeSparkle = smoothstep(0.4, 0.6, dist) * smoothstep(0.8, 0.6, dist) * 0.3;
  
  // Final color
  var color = input.color.rgb * intensity;
  color += vec3f(1.0) * edgeSparkle * input.glow;
  
  let alpha = input.color.a * (intensity + edgeSparkle);
  
  // Discard nearly invisible pixels
  if (alpha < 0.01) { discard; }
  
  return vec4f(color, alpha);
}
`

/**
 * Generate tree trunk positions
 */
function generateTreePositions(count) {
  const trees = new Float32Array(count * 4) // vec2 position + height + spread
  
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
    const radius = 0.3 + Math.random() * 0.6
    
    trees[i * 4 + 0] = Math.cos(angle) * radius // x
    trees[i * 4 + 1] = Math.sin(angle) * radius // z
    trees[i * 4 + 2] = 0.6 + Math.random() * 0.4 // height
    trees[i * 4 + 3] = 0.2 + Math.random() * 0.3 // spread
  }
  
  return trees
}

/**
 * Initialize particle data
 */
function initializeParticles(count) {
  const data = new Float32Array(count * 12) // 3 vec4s per particle
  
  for (let i = 0; i < count; i++) {
    const offset = i * 12
    
    // Position (xyz) + life (w)
    data[offset + 0] = (Math.random() - 0.5) * 2 // x
    data[offset + 1] = Math.random() * 0.5       // y (start low)
    data[offset + 2] = (Math.random() - 0.5) * 2 // z
    data[offset + 3] = Math.random() * 5 + 1     // life
    
    // Velocity (xyz) + size (w)
    data[offset + 4] = 0
    data[offset + 5] = 0.02 + Math.random() * 0.03
    data[offset + 6] = 0
    data[offset + 7] = 0.002 + Math.random() * 0.004 // size
    
    // Seeds (random values for variation)
    data[offset + 8] = Math.random()
    data[offset + 9] = Math.random()
    data[offset + 10] = Math.random()
    data[offset + 11] = Math.random()
  }
  
  return data
}

/**
 * Create the forest particles system
 */
export async function createForestParticles(device, format, { tier = 'mid' } = {}) {
  const config = TIER_CONFIG[tier] || TIER_CONFIG.mid
  let particleCount = config.particles
  
  // Buffers
  let particleBuffer = null
  let uniformBuffer = null
  let treeBuffer = null
  
  // Pipelines
  let computePipeline = null
  let renderPipeline = null
  
  // Bind groups
  let computeBindGroup = null
  let renderBindGroup = null
  
  // State
  let lastTime = 0
  let enabled = true

  /**
   * Initialize or reinitialize buffers
   */
  function initBuffers() {
    // Particle storage buffer
    const particleData = initializeParticles(particleCount)
    particleBuffer = device.createBuffer({
      size: particleData.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      mappedAtCreation: true
    })
    new Float32Array(particleBuffer.getMappedRange()).set(particleData)
    particleBuffer.unmap()
    
    // Uniform buffer (aligned to 16 bytes)
    // time(4) + deltaTime(4) + particleCount(4) + pad(4) + resolution(8) + bass(4) + mid(4) + high(4) + rms(4) + wind(4) + growth(4) = 48 bytes
    uniformBuffer = device.createBuffer({
      size: 48,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    })
    
    // Tree trunk buffer
    const treeData = generateTreePositions(NUM_TREES)
    treeBuffer = device.createBuffer({
      size: treeData.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
      mappedAtCreation: true
    })
    new Float32Array(treeBuffer.getMappedRange()).set(treeData)
    treeBuffer.unmap()
  }

  /**
   * Create compute pipeline
   */
  function createComputePipeline() {
    const computeModule = device.createShaderModule({ code: COMPUTE_SHADER })
    
    const bindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
      ]
    })
    
    computePipeline = device.createComputePipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
      compute: { module: computeModule, entryPoint: 'main' }
    })
    
    computeBindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: particleBuffer } },
        { binding: 1, resource: { buffer: uniformBuffer } },
        { binding: 2, resource: { buffer: treeBuffer } }
      ]
    })
  }

  /**
   * Create render pipeline
   */
  function createRenderPipeline() {
    const vertexModule = device.createShaderModule({ code: VERTEX_SHADER })
    const fragmentModule = device.createShaderModule({ code: FRAGMENT_SHADER })
    
    const bindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
        { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } }
      ]
    })
    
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
    
    renderBindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: particleBuffer } },
        { binding: 1, resource: { buffer: uniformBuffer } }
      ]
    })
  }

  // Initialize
  initBuffers()
  createComputePipeline()
  createRenderPipeline()

  /**
   * Update uniforms and dispatch compute
   */
  function update({ t, energy, width, height }) {
    if (!enabled) return
    
    const deltaTime = Math.min(t - lastTime, 0.1) // Cap delta to avoid jumps
    lastTime = t
    
    // Update uniforms
    const uniformData = new Float32Array([
      t,
      deltaTime,
      particleCount,
      0, // padding
      width,
      height,
      energy.bass || 0,
      energy.mid || 0,
      energy.high || 0,
      energy.rms || 0,
      0.5, // wind strength
      1.0  // growth factor
    ])
    
    device.queue.writeBuffer(uniformBuffer, 0, uniformData)
  }

  /**
   * Dispatch compute shader
   */
  function dispatchCompute(commandEncoder) {
    if (!enabled) return
    
    const computePass = commandEncoder.beginComputePass()
    computePass.setPipeline(computePipeline)
    computePass.setBindGroup(0, computeBindGroup)
    computePass.dispatchWorkgroups(Math.ceil(particleCount / WORKGROUP_SIZE))
    computePass.end()
  }

  /**
   * Render particles
   */
  function render(renderPass) {
    if (!enabled) return
    
    renderPass.setPipeline(renderPipeline)
    renderPass.setBindGroup(0, renderBindGroup)
    renderPass.draw(6, particleCount) // 6 vertices per quad, instanced
  }

  /**
   * Set quality tier
   */
  function setTier(newTier) {
    const newConfig = TIER_CONFIG[newTier]
    if (!newConfig || newConfig.particles === particleCount) return
    
    particleCount = newConfig.particles
    initBuffers()
    createComputePipeline()
    createRenderPipeline()
  }

  /**
   * Toggle enabled state
   */
  function toggle() {
    enabled = !enabled
    return enabled
  }

  /**
   * Set enabled state
   */
  function setEnabled(value) {
    enabled = value
  }

  return {
    update,
    dispatchCompute,
    render,
    setTier,
    toggle,
    setEnabled,
    isEnabled: () => enabled,
    getParticleCount: () => particleCount,
    getTier: () => tier
  }
}

/**
 * Detect appropriate quality tier based on device
 */
export function detectTier() {
  if (typeof window === 'undefined') return 'mid'
  
  const dpr = window.devicePixelRatio || 1
  const width = window.innerWidth
  const height = window.innerHeight
  const pixels = width * height * dpr * dpr
  
  // Mobile or high DPR = lower tier
  if (dpr > 2 || width < 768) return 'low'
  
  // Large screens with normal DPR = higher tier
  if (pixels > 4000000 && dpr <= 1.5) return 'high'
  
  return 'mid'
}

/**
 * Get DPR cap for tier
 */
export function getTierDprCap(tier) {
  return TIER_CONFIG[tier]?.dprCap || 1.75
}
