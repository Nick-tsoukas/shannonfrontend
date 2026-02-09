/**
 * WebGPURenderer.js - v2 WebGPU Experience with Scene System
 * 
 * Premium audio-reactive experience with two scenes:
 * - FOREST: Neon Forest with lotus bloom particles
 * - GALLERY: Floating Void Earth Gallery with photo portals
 * 
 * Falls back to CanvasRenderer if WebGPU is not available.
 */

import { createForestParticles, detectTier } from './ForestParticlesV2.js'
import { createSceneManager, SCENES } from './SceneManager.js'
import { createVoidGalleryRenderer } from './VoidGalleryRenderer.js'

// Vertex shader - fullscreen triangle
const VERTEX_SHADER = /* wgsl */`
struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  // Fullscreen triangle vertices
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  
  var output: VertexOutput;
  output.position = vec4f(pos[vertexIndex], 0.0, 1.0);
  output.uv = pos[vertexIndex] * 0.5 + 0.5;
  return output;
}
`

// Fragment shader - Neon Forest procedural world
const FRAGMENT_SHADER = /* wgsl */`
struct Uniforms {
  time: f32,
  _pad0: f32,
  resolution: vec2f,
  energy: vec4f,  // bass, mid, high, rms
}

@group(0) @binding(0) var<uniform> u: Uniforms;

// Hash function for noise
fn hash(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  p3 = p3 + dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Value noise
fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let sm = f * f * (3.0 - 2.0 * f);
  
  return mix(
    mix(hash(i + vec2f(0.0, 0.0)), hash(i + vec2f(1.0, 0.0)), sm.x),
    mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), sm.x),
    sm.y
  );
}

// Lightweight FBM (4 octaves for performance)
fn fbm4(p: vec2f) -> f32 {
  var value = 0.0;
  var amp = 0.5;
  var pos = p;
  
  for (var i = 0; i < 4; i++) {
    value += amp * noise(pos);
    amp *= 0.5;
    pos = pos * 2.1 + vec2f(0.1, 0.2);
  }
  
  return value;
}

// Domain warping for organic flow
fn domainWarp(p: vec2f, t: f32) -> vec2f {
  let offset1 = vec2f(
    fbm4(p + vec2f(t * 0.1, 0.0)),
    fbm4(p + vec2f(0.0, t * 0.08))
  );
  let offset2 = vec2f(
    fbm4(p + offset1 * 2.0 + vec2f(1.7, 9.2)),
    fbm4(p + offset1 * 2.0 + vec2f(8.3, 2.8))
  );
  return offset2;
}

@fragment
fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let bass = u.energy.x;
  let mid = u.energy.y;
  let high = u.energy.z;
  let rms = u.energy.w;
  
  // Aspect-corrected coordinates
  let aspect = u.resolution.x / u.resolution.y;
  var p = (uv - 0.5) * vec2f(aspect, 1.0);
  
  // Time with bass influence
  let t = u.time + bass * 0.5;
  
  // Domain warp for organic motion
  let warp = domainWarp(p * 2.0, t);
  let warpedP = p + warp * (0.15 + bass * 0.1);
  
  // Distance from center for radial effects
  let dist = length(p);
  let warpedDist = length(warpedP);
  
  // === LAYER 1: Deep void background ===
  var baseCol = vec3f(0.008, 0.0, 0.02);
  
  // === LAYER 2: Purple energy field ===
  let purpleNoise = fbm4(warpedP * 3.0 + vec2f(t * 0.05, 0.0));
  let purpleIntensity = smoothstep(0.3, 0.7, purpleNoise) * (0.3 + rms * 0.4);
  let purple = vec3f(0.4, 0.0, 0.8) * purpleIntensity;
  baseCol += purple * (1.0 - dist * 0.5);
  
  // === LAYER 3: Green energy tendrils ===
  let greenNoise = fbm4(warpedP * 4.0 - vec2f(t * 0.07, t * 0.03));
  let greenIntensity = smoothstep(0.5, 0.8, greenNoise) * (0.2 + mid * 0.3);
  let green = vec3f(0.0, 0.8, 0.4) * greenIntensity;
  baseCol += green * (0.8 - dist * 0.3);
  
  // === LAYER 4: Bass pulse ripples ===
  let ripplePhase = dist * 8.0 - t * 2.0 - bass * 3.0;
  let ripple = sin(ripplePhase) * 0.5 + 0.5;
  let rippleIntensity = ripple * bass * 0.3 * smoothstep(0.8, 0.0, dist);
  baseCol += vec3f(0.5, 0.0, 1.0) * rippleIntensity;
  
  // === LAYER 5: Center breathing glow ===
  let breathe = 1.0 + sin(t * 0.5) * 0.1 + bass * 0.3;
  let glowRadius = 0.3 * breathe;
  let glow = smoothstep(glowRadius, 0.0, warpedDist);
  let glowColor = mix(
    vec3f(0.6, 0.0, 1.0),
    vec3f(0.0, 1.0, 0.5),
    sin(t * 0.3) * 0.5 + 0.5
  );
  baseCol += glowColor * glow * (0.4 + rms * 0.6);
  
  // === LAYER 6: High frequency shimmer ===
  let shimmerNoise = noise(uv * 200.0 + vec2f(t * 10.0, 0.0));
  let shimmer = shimmerNoise * high * 0.15 * (1.0 - dist);
  baseCol += vec3f(1.0, 1.0, 1.0) * shimmer;
  
  // === LAYER 7: Subtle vignette ===
  let vignette = 1.0 - smoothstep(0.3, 1.2, dist);
  baseCol *= vignette;
  
  // === LAYER 8: Bloom-like intensity boost ===
  let bloom = 1.0 + rms * 0.5;
  baseCol *= bloom;
  
  // === LAYER 9: Film grain ===
  let grain = (hash(uv * 1000.0 + vec2f(t * 100.0, 0.0)) - 0.5) * 0.03;
  baseCol += vec3f(grain);
  
  // Final color
  var color = baseCol;
  
  // Clamp and output
  color = clamp(color, vec3f(0.0), vec3f(1.0));
  
  return vec4f(color, 1.0);
}
`

export async function createWebGPURenderer(canvas, { dprCap = 2, forestEnabled = true, galleryEnabled = true } = {}) {
  let device = null
  let context = null
  let pipeline = null
  let uniformBuffer = null
  let bindGroup = null
  let animationId = null
  let width = 0
  let height = 0
  let dpr = 1
  let format = null
  let forestParticles = null
  let galleryRenderer = null
  let sceneManager = null
  let lastTime = 0
  const tier = detectTier()

  const state = {
    isSupported: false,
    error: null,
    forestEnabled,
    galleryEnabled,
    tier
  }

  // Check WebGPU support
  if (!navigator.gpu) {
    state.error = 'WebGPU not supported in this browser'
    return { state, start: () => {}, stop: () => {}, render: () => {} }
  }

  try {
    // Request adapter
    const adapter = await navigator.gpu.requestAdapter()
    if (!adapter) {
      state.error = 'No WebGPU adapter found'
      return { state, start: () => {}, stop: () => {}, render: () => {} }
    }

    // Request device
    device = await adapter.requestDevice()
    
    // Configure canvas context
    context = canvas.getContext('webgpu')
    format = navigator.gpu.getPreferredCanvasFormat()
    
    // Initial resize
    resize()

    // Create shader modules
    const vertexModule = device.createShaderModule({
      code: VERTEX_SHADER
    })

    const fragmentModule = device.createShaderModule({
      code: FRAGMENT_SHADER
    })

    // Create uniform buffer (aligned to 16 bytes)
    // Layout: time(4) + pad(4) + resolution(8) + energy(16) = 32 bytes
    uniformBuffer = device.createBuffer({
      size: 32,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    })

    // Create bind group layout
    const bindGroupLayout = device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: GPUShaderStage.FRAGMENT,
        buffer: { type: 'uniform' }
      }]
    })

    // Create pipeline layout
    const pipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [bindGroupLayout]
    })

    // Create render pipeline
    pipeline = device.createRenderPipeline({
      layout: pipelineLayout,
      vertex: {
        module: vertexModule,
        entryPoint: 'main'
      },
      fragment: {
        module: fragmentModule,
        entryPoint: 'main',
        targets: [{ format }]
      },
      primitive: {
        topology: 'triangle-list'
      }
    })

    // Create bind group
    bindGroup = device.createBindGroup({
      layout: bindGroupLayout,
      entries: [{
        binding: 0,
        resource: { buffer: uniformBuffer }
      }]
    })

    // Create forest particles (optional layer)
    if (forestEnabled) {
      try {
        forestParticles = await createForestParticles(device, format, { tier })
      } catch (err) {
        console.warn('Forest particles failed to init:', err)
      }
    }

    // Create scene manager
    sceneManager = createSceneManager({ galleryEnabled: true })

    // Create void gallery renderer v2
    try {
      console.log('[WebGPU] Creating VoidGalleryRenderer...')
      galleryRenderer = await createVoidGalleryRenderer(device, format, canvas)
      console.log('[WebGPU] VoidGalleryRenderer created:', galleryRenderer)
      state.galleryEnabled = true
    } catch (err) {
      console.error('[WebGPU] Gallery failed to init:', err)
      state.galleryEnabled = false
    }

    state.isSupported = true

  } catch (err) {
    state.error = `WebGPU initialization failed: ${err.message}`
    return { state, start: () => {}, stop: () => {}, render: () => {} }
  }

  /**
   * Resize canvas and reconfigure context
   */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, dprCap)
    width = window.innerWidth
    height = window.innerHeight

    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    if (context && device) {
      context.configure({
        device,
        format,
        alphaMode: 'opaque'
      })
    }
  }

  /**
   * Render a frame
   * @param {Object} params
   * @param {number} params.t - Time in seconds
   * @param {Object} params.energy - Energy bands { bass, mid, high, rms }
   */
  // Gallery state for UI
  let galleryState = null

  function render({ t, energy }) {
    if (!device || !context || !pipeline) return

    // Calculate delta time
    const dt = lastTime > 0 ? (t - lastTime) : 0.016
    lastTime = t

    // Update scene manager
    const sceneState = sceneManager ? sceneManager.update(dt) : { scene: SCENES.FOREST, mix: 0 }
    const { mix } = sceneState

    // Enable/disable gallery controls based on scene
    if (galleryRenderer && galleryRenderer.isEnabled) {
      if (mix > 0.5 && !galleryRenderer.isEnabled()) {
        galleryRenderer.enable()
      } else if (mix <= 0.5 && galleryRenderer.isEnabled()) {
        galleryRenderer.disable()
      }
    }

    // Get current texture
    const textureView = context.getCurrentTexture().createView()

    // Create command encoder
    const commandEncoder = device.createCommandEncoder()

    // Render based on scene mix
    // console.log('[WebGPU] Rendering scene, mix:', mix)
    if (mix < 0.5) {
      // FOREST scene
      const renderPass = commandEncoder.beginRenderPass({
        colorAttachments: [{
          view: textureView,
          clearValue: { r: 0.008, g: 0, b: 0.02, a: 1 },
          loadOp: 'clear',
          storeOp: 'store'
        }]
      })

      const uniformData = new Float32Array([
        t,                    // time
        0,                    // padding
        width * dpr,          // resolution.x
        height * dpr,         // resolution.y
        energy.bass || 0,     // energy.x
        energy.mid || 0,      // energy.y
        energy.high || 0,     // energy.z
        energy.rms || 0       // energy.w
      ])

      device.queue.writeBuffer(uniformBuffer, 0, uniformData)

      // Update forest particles
      if (forestParticles && state.forestEnabled) {
        forestParticles.update({
          t,
          energy,
          width: width * dpr,
          height: height * dpr
        })
      }

      // Draw base shader
      renderPass.setPipeline(pipeline)
      renderPass.setBindGroup(0, bindGroup)
      renderPass.draw(3)

      // Draw forest particles
      if (forestParticles && state.forestEnabled) {
        forestParticles.render(renderPass)
      }

      renderPass.end()
    } else {
      // GALLERY scene - uses its own render passes
      if (galleryRenderer) {
        // console.log('[WebGPU] Rendering gallery scene')
        galleryState = galleryRenderer.update({
          t,
          dt,
          energy,
          width: width * dpr,
          height: height * dpr
        })
        galleryRenderer.render(commandEncoder, textureView)
      } else {
        console.warn('[WebGPU] No gallery renderer, falling back to forest')
        // Fallback - just draw forest if gallery failed
        const renderPass = commandEncoder.beginRenderPass({
          colorAttachments: [{
            view: textureView,
            clearValue: { r: 0.008, g: 0, b: 0.02, a: 1 },
            loadOp: 'clear',
            storeOp: 'store'
          }]
        })
        const uniformData = new Float32Array([
          t, 0, width * dpr, height * dpr,
          energy.bass || 0, energy.mid || 0, energy.high || 0, energy.rms || 0
        ])
        device.queue.writeBuffer(uniformBuffer, 0, uniformData)
        renderPass.setPipeline(pipeline)
        renderPass.setBindGroup(0, bindGroup)
        renderPass.draw(3)
        renderPass.end()
      }
    }

    // Submit commands
    device.queue.submit([commandEncoder.finish()])
  }

  /**
   * Start render loop
   */
  function start(loopFn) {
    resize()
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

  /**
   * Toggle forest particles
   */
  function toggleForest() {
    state.forestEnabled = !state.forestEnabled
    return state.forestEnabled
  }

  /**
   * Get particle count
   */
  function getParticleCount() {
    return forestParticles ? forestParticles.getParticleCount() : 0
  }

  /**
   * Toggle between FOREST and GALLERY scenes
   */
  function toggleScene() {
    if (!sceneManager) return SCENES.FOREST
    return sceneManager.toggle()
  }

  /**
   * Set the current scene
   */
  function setScene(scene) {
    if (!sceneManager) return
    sceneManager.setScene(scene)
  }

  /**
   * Get scene manager state
   */
  function getSceneState() {
    if (!sceneManager) return { scene: SCENES.FOREST, mix: 0, galleryEnabled: false }
    return sceneManager.getState()
  }

  /**
   * Get gallery state
   */
  function getGalleryState() {
    if (!galleryRenderer) return null
    
    // Get full state from gallery renderer
    const gState = galleryRenderer.getState ? galleryRenderer.getState() : {}
    
    return {
      enabled: galleryRenderer.isEnabled ? galleryRenderer.isEnabled() : false,
      loadError: gState.loadError || null,
      camera: gState.camera || null,
      frameCount: gState.frameCount || 0,
      collectedFacts: gState.collectedFacts || 0,
      totalFacts: gState.totalFacts || 0,
      nearestFrame: gState.nearestFrame || null,
      canInteract: gState.canInteract || false,
      showFactOverlay: gState.showFactOverlay || false,
      currentFact: gState.currentFact || null
    }
  }

  /**
   * Dismiss fact overlay in gallery
   */
  function dismissFact() {
    if (galleryRenderer && galleryRenderer.dismissFact) {
      galleryRenderer.dismissFact()
    }
  }

  return {
    state,
    render,
    start,
    stop,
    resize,
    toggleForest,
    getParticleCount,
    toggleScene,
    setScene,
    getSceneState,
    getGalleryState,
    dismissFact,
    SCENES
  }
}
