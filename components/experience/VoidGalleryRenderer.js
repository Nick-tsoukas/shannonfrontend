/**
 * VoidGalleryRenderer.js - Floating Void Earth Gallery v2
 * 
 * True 3D WebGPU gallery with perspective camera, instanced frames, and interactive facts.
 * Features:
 * - Perspective projection with view/projection matrices
 * - Frames placed along a forward path in world space
 * - WASD forward/back movement works immediately
 * - Instanced rendering for frames
 * - Interactive Earth facts triggered by proximity + E key
 * - Fog, portal glow, audio reactivity
 */

import { loadGalleryTextures, createGallerySampler, createPlaceholderTexture } from './TextureLoader.js'
import { createInputController } from './InputController.js'
import * as mat4 from './math/mat4.js'
import * as vec3 from './math/vec3.js'

console.log('[VoidGalleryRenderer] Module loaded')

// Inline gallery data to avoid import issues
const earthGalleryData = [
  { id: 'earth-01', image: '/gallery/earth/benjamin-voros-phIFdC6lA4E-unsplash.jpg', title: 'Ancient Forests', fact: 'Forests absorb 2.6 billion tons of CO₂ each year. Protecting them is climate action.', sourceLabel: 'Global Forest Watch' },
  { id: 'earth-02', image: '/gallery/earth/kalen-emsley-Bkci_8qcdvQ-unsplash.jpg', title: 'Mountain Glaciers', fact: 'Glaciers hold 69% of Earth\'s freshwater. They\'re melting three times faster than 20 years ago.', sourceLabel: 'NASA' },
  { id: 'earth-03', image: '/gallery/earth/kazuend-19SC2oaVZW0-unsplash.jpg', title: 'Ocean Depths', fact: 'The ocean produces over 50% of the world\'s oxygen and absorbs 30% of our CO₂.', sourceLabel: 'NOAA' },
  { id: 'earth-04', image: '/gallery/earth/mads-schmidt-rasmussen-xfngap_DToE-unsplash.jpg', title: 'Northern Lights', fact: 'Earth\'s magnetic field protects us from solar radiation. It\'s been weakening for centuries.', sourceLabel: 'ESA' },
  { id: 'earth-05', image: '/gallery/earth/pietro-de-grandi-Q5dMq3cKqec-unsplash.jpg', title: 'Alpine Meadows', fact: 'Mountain ecosystems are home to 25% of land biodiversity. Climate change is pushing species higher.', sourceLabel: 'IPCC' },
  { id: 'earth-06', image: '/gallery/earth/sebastian-unrau-sp-p7uuT0tw-unsplash.jpg', title: 'Misty Woodlands', fact: 'A single large tree can provide a day\'s oxygen for four people.', sourceLabel: 'Arbor Day Foundation' },
  { id: 'earth-07', image: '/gallery/earth/earthspace.jpg', title: 'Our Blue Marble', fact: 'Earth is the only planet known to harbor life. 71% of its surface is water, yet only 3% is freshwater.', sourceLabel: 'NASA' },
]

// Void background shader with audio reactivity
const VOID_SHADER = /* wgsl */`
struct VoidUniforms {
  time: f32,
  bass: f32,
  mid: f32,
  high: f32,
  resolution: vec2f,
  healPulse: f32,
  _pad: f32,
}

@group(0) @binding(0) var<uniform> u: VoidUniforms;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  var pos = array<vec2f, 3>(
    vec2f(-1.0, -1.0),
    vec2f(3.0, -1.0),
    vec2f(-1.0, 3.0)
  );
  var output: VertexOutput;
  output.position = vec4f(pos[vertexIndex], 0.999, 1.0);
  output.uv = pos[vertexIndex] * 0.5 + 0.5;
  return output;
}

fn hash(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  p3 = p3 + dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x),
    mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x),
    u.y
  );
}

@fragment
fn fs_main(input: VertexOutput) -> @location(0) vec4f {
  let uv = input.uv;
  let aspect = u.resolution.x / u.resolution.y;
  
  // Deep void base color
  var col = vec3f(0.008, 0.004, 0.02);
  
  // Nebula clouds - multiple layers
  let cloudUV1 = uv * 3.0 + vec2f(u.time * 0.02, u.time * 0.01);
  let cloudUV2 = uv * 5.0 + vec2f(-u.time * 0.015, u.time * 0.02);
  let cloud1 = noise(cloudUV1) * 0.5;
  let cloud2 = noise(cloudUV2) * 0.3;
  
  // Purple nebula - responds to bass
  let purpleIntensity = 0.08 + u.bass * 0.15;
  col += vec3f(0.12, 0.02, 0.2) * cloud1 * purpleIntensity;
  
  // Green nebula hints - responds to mid
  let greenIntensity = 0.05 + u.mid * 0.1;
  col += vec3f(0.02, 0.1, 0.06) * cloud2 * greenIntensity;
  
  // Stars - multiple layers
  for (var layer = 0; layer < 3; layer++) {
    let layerF = f32(layer);
    let starScale = 150.0 + layerF * 100.0;
    let starGrid = floor(uv * starScale);
    let starRand = hash(starGrid + layerF * 100.0);
    
    if (starRand > 0.97) {
      let starPos = fract(uv * starScale);
      let starDist = length(starPos - 0.5);
      let starBright = smoothstep(0.1, 0.0, starDist);
      
      // Twinkle with high frequency response
      let twinkle = sin(u.time * (2.0 + starRand * 3.0) + starRand * 100.0) * 0.5 + 0.5;
      let brightness = starBright * (0.3 + twinkle * 0.7 + u.high * 0.3) * (1.0 - layerF * 0.2);
      
      let starColor = mix(
        vec3f(1.0, 1.0, 1.0),
        mix(vec3f(0.8, 0.9, 1.0), vec3f(1.0, 0.9, 0.8), starRand),
        0.3
      );
      
      col += starColor * brightness;
    }
  }
  
  // Shooting stars (rare)
  let shootTime = floor(u.time * 0.3);
  let shootRand = hash(vec2f(shootTime, 0.0));
  if (shootRand > 0.75) {
    let shootProgress = fract(u.time * 0.3);
    let shootStart = vec2f(shootRand, hash(vec2f(shootTime, 1.0)));
    let shootEnd = shootStart + vec2f(0.4, -0.25);
    let shootPos = mix(shootStart, shootEnd, shootProgress);
    let shootDist = length(uv - shootPos);
    let shootBright = smoothstep(0.015, 0.0, shootDist) * (1.0 - shootProgress);
    col += vec3f(1.0, 1.0, 0.9) * shootBright * 2.0;
  }
  
  // Healing pulse (green aurora bloom when fact collected)
  if (u.healPulse > 0.01) {
    let pulseWave = sin(uv.y * 10.0 + u.time * 3.0) * 0.5 + 0.5;
    let auroraGreen = vec3f(0.1, 0.8, 0.4) * u.healPulse * pulseWave;
    let auroraBlend = smoothstep(0.3, 0.7, uv.y) * (1.0 - smoothstep(0.7, 1.0, uv.y));
    col += auroraGreen * auroraBlend * 0.5;
  }
  
  // Vignette - fog toward edges
  let vignetteCenter = uv - 0.5;
  let vignette = 1.0 - length(vignetteCenter) * 0.9;
  col *= vignette;
  
  // Depth fog gradient (darker at bottom = distant)
  col *= 0.7 + uv.y * 0.3;
  
  return vec4f(col, 1.0);
}
`

// Frame (portal) shaders with instancing
const FRAME_SHADER = /* wgsl */`
struct FrameUniforms {
  viewProj: mat4x4f,
  cameraPos: vec3f,
  time: f32,
  bass: f32,
  mid: f32,
  high: f32,
  highlightIndex: i32,
}

struct FrameInstance {
  posX: f32,
  posY: f32,
  posZ: f32,
  scale: f32,
  yaw: f32,
  pitch: f32,
  roll: f32,
  textureIndex: f32,
  factIndex: f32,
  seed: f32,
  _pad0: f32,
  _pad1: f32,
}

@group(0) @binding(0) var<uniform> u: FrameUniforms;
@group(0) @binding(1) var<storage, read> instances: array<FrameInstance>;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) worldPos: vec3f,
  @location(2) @interpolate(flat) textureIndex: u32,
  @location(3) @interpolate(flat) instanceIndex: u32,
  @location(4) rimFactor: f32,
  @location(5) distToCamera: f32,
}

// Quad vertices (4:3 aspect ratio frame)
const quadVerts = array<vec3f, 6>(
  vec3f(-1.0, -0.75, 0.0), vec3f(1.0, -0.75, 0.0), vec3f(1.0, 0.75, 0.0),
  vec3f(-1.0, -0.75, 0.0), vec3f(1.0, 0.75, 0.0), vec3f(-1.0, 0.75, 0.0)
);

const quadUVs = array<vec2f, 6>(
  vec2f(0.0, 1.0), vec2f(1.0, 1.0), vec2f(1.0, 0.0),
  vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(0.0, 0.0)
);

@vertex
fn vs_frame(
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32
) -> VertexOutput {
  let inst = instances[instanceIndex];
  let localPos = quadVerts[vertexIndex % 6u];
  let uv = quadUVs[vertexIndex % 6u];
  
  // Apply scale
  var pos = localPos * inst.scale;
  
  // Apply rotation (yaw around Y axis)
  let cosY = cos(inst.yaw);
  let sinY = sin(inst.yaw);
  let rotatedX = pos.x * cosY - pos.z * sinY;
  let rotatedZ = pos.x * sinY + pos.z * cosY;
  pos = vec3f(rotatedX, pos.y, rotatedZ);
  
  // Bobbing motion based on seed
  let bob = sin(u.time * 0.5 + inst.seed * 10.0) * 0.08;
  pos.y += bob;
  
  // Gentle sway
  let sway = sin(u.time * 0.3 + inst.seed * 5.0) * 0.03;
  pos.x += sway;
  
  // Apply world position
  let framePos = vec3f(inst.posX, inst.posY, inst.posZ);
  let worldPos = pos + framePos;
  
  // Distance to camera
  let toCamera = worldPos - u.cameraPos;
  let distToCamera = length(toCamera);
  
  // Calculate rim factor (distance from UV center)
  let uvCenter = uv - 0.5;
  let rimDist = max(abs(uvCenter.x), abs(uvCenter.y)) * 2.0;
  var rimFactor = smoothstep(0.75, 1.0, rimDist);
  
  // Boost rim for highlighted frame
  if (i32(instanceIndex) == u.highlightIndex) {
    rimFactor = rimFactor * 1.5 + 0.2;
  }
  
  var output: VertexOutput;
  output.position = u.viewProj * vec4f(worldPos, 1.0);
  output.uv = uv;
  output.worldPos = worldPos;
  output.textureIndex = u32(inst.textureIndex) % 12u;
  output.instanceIndex = instanceIndex;
  output.rimFactor = rimFactor;
  output.distToCamera = distToCamera;
  
  return output;
}

@group(0) @binding(2) var texSampler: sampler;
@group(0) @binding(3) var tex0: texture_2d<f32>;
@group(0) @binding(4) var tex1: texture_2d<f32>;
@group(0) @binding(5) var tex2: texture_2d<f32>;
@group(0) @binding(6) var tex3: texture_2d<f32>;
@group(0) @binding(7) var tex4: texture_2d<f32>;
@group(0) @binding(8) var tex5: texture_2d<f32>;
@group(0) @binding(9) var tex6: texture_2d<f32>;
@group(0) @binding(10) var tex7: texture_2d<f32>;
@group(0) @binding(11) var tex8: texture_2d<f32>;
@group(0) @binding(12) var tex9: texture_2d<f32>;
@group(0) @binding(13) var tex10: texture_2d<f32>;
@group(0) @binding(14) var tex11: texture_2d<f32>;

@fragment
fn fs_frame(input: VertexOutput) -> @location(0) vec4f {
  // Sample ALL textures (required for uniform control flow in WebGPU)
  let s0 = textureSample(tex0, texSampler, input.uv);
  let s1 = textureSample(tex1, texSampler, input.uv);
  let s2 = textureSample(tex2, texSampler, input.uv);
  let s3 = textureSample(tex3, texSampler, input.uv);
  let s4 = textureSample(tex4, texSampler, input.uv);
  let s5 = textureSample(tex5, texSampler, input.uv);
  let s6 = textureSample(tex6, texSampler, input.uv);
  let s7 = textureSample(tex7, texSampler, input.uv);
  let s8 = textureSample(tex8, texSampler, input.uv);
  let s9 = textureSample(tex9, texSampler, input.uv);
  let s10 = textureSample(tex10, texSampler, input.uv);
  let s11 = textureSample(tex11, texSampler, input.uv);
  
  // Select texture based on index
  let idx = input.textureIndex;
  var texColor = s0;
  if (idx == 1u) { texColor = s1; }
  else if (idx == 2u) { texColor = s2; }
  else if (idx == 3u) { texColor = s3; }
  else if (idx == 4u) { texColor = s4; }
  else if (idx == 5u) { texColor = s5; }
  else if (idx == 6u) { texColor = s6; }
  else if (idx == 7u) { texColor = s7; }
  else if (idx == 8u) { texColor = s8; }
  else if (idx == 9u) { texColor = s9; }
  else if (idx == 10u) { texColor = s10; }
  else if (idx == 11u) { texColor = s11; }
  
  // Vignette on the photo
  let uvCenter = input.uv - 0.5;
  let vignette = 1.0 - length(uvCenter) * 0.4;
  var color = texColor.rgb * vignette;
  
  // Portal rim glow (purple/green animated)
  let purple = vec3f(0.6, 0.1, 0.9);
  let green = vec3f(0.1, 0.9, 0.5);
  let rimPhase = sin(u.time * 0.5 + f32(input.instanceIndex) * 0.7) * 0.5 + 0.5;
  let rimColor = mix(purple, green, rimPhase);
  
  // Highlight boost for interactive frame
  var rimIntensity = input.rimFactor * 0.6;
  if (i32(input.instanceIndex) == u.highlightIndex) {
    rimIntensity += 0.3 + sin(u.time * 4.0) * 0.15;
  }
  
  // Shimmer on high frequencies
  let shimmer = sin(u.time * 3.0 + input.worldPos.x * 5.0) * 0.5 + 0.5;
  let shimmerBoost = u.high * 0.15 * shimmer;
  
  color += rimColor * (rimIntensity + shimmerBoost);
  
  // Depth fog - frames fade into void at distance
  let fogStart = 8.0;
  let fogEnd = 80.0;
  let fogAmount = smoothstep(fogStart, fogEnd, input.distToCamera);
  let fogColor = vec3f(0.008, 0.004, 0.02);
  color = mix(color, fogColor, fogAmount * 0.85);
  
  return vec4f(color, 1.0);
}
`

// Constants
const FRAME_COUNT = 36 // Number of frames in the gallery
const TEXTURE_COUNT = 12 // Max textures we can bind
const INSTANCE_STRIDE = 12 // Floats per instance

/**
 * Create the void gallery renderer v2
 */
export async function createVoidGalleryRenderer(device, format, canvas) {
  console.log('[VoidGallery] Creating renderer...')
  
  // State
  let enabled = false
  let inputController = null
  let highlightedFrameIndex = -1
  let healPulse = 0
  let lastWidth = 0
  let lastHeight = 0
  
  // Collected facts
  const collectedFacts = new Set()
  
  // Interaction state
  let nearestFrame = null
  let canInteract = false
  let showFactOverlay = false
  let factOverlayTimer = 0
  let currentFact = null
  
  // Frame instances data
  const frameInstances = []
  
  // Generate frames along a forward path
  function generateFrameInstances() {
    frameInstances.length = 0
    const textureCount = earthGalleryData.length
    
    for (let i = 0; i < FRAME_COUNT; i++) {
      const seed = Math.random()
      
      // Z position: spread from -8 to -200
      const z = -8 - (i / FRAME_COUNT) * 180
      
      // X position: lanes with some randomness, keep center navigable
      const lane = (i % 3) - 1 // -1, 0, 1
      const laneOffset = lane * 6
      const xRandom = (Math.random() - 0.5) * 3
      const x = laneOffset + xRandom
      
      // Y position: gentle variation
      const y = (Math.random() - 0.5) * 4 + Math.sin(i * 0.5) * 1.5
      
      // Scale: varied sizes
      const scale = 1.2 + Math.random() * 1.0
      
      // Rotation: slight yaw toward center
      const yaw = Math.atan2(-x, -z) * 0.3 + (Math.random() - 0.5) * 0.2
      const pitch = (Math.random() - 0.5) * 0.1
      const roll = (Math.random() - 0.5) * 0.05
      
      // Texture and fact index (cycle through available)
      const textureIndex = i % textureCount
      const factIndex = i % textureCount
      
      frameInstances.push({
        position: { x, y, z },
        scale,
        yaw,
        pitch,
        roll,
        textureIndex,
        factIndex,
        seed
      })
    }
  }
  
  generateFrameInstances()
  console.log('[VoidGallery] Generated', frameInstances.length, 'frame instances')
  
  // Create input controller
  inputController = createInputController(canvas)
  inputController.setPosition(0, 0, 2) // Start slightly in front
  console.log('[VoidGallery] Input controller created')
  
  // Set up interaction callback
  inputController.setOnInteract(() => {
    if (canInteract && nearestFrame !== null) {
      collectFact(nearestFrame)
    }
  })
  
  // Load textures from gallery data
  let textures = []
  let loadError = null
  
  try {
    console.log('[VoidGallery] Loading textures from', earthGalleryData.length, 'gallery items')
    const result = await loadGalleryTextures(device, earthGalleryData)
    textures = result.textures.map(t => t.texture)
    console.log('[VoidGallery] Loaded', textures.length, 'textures')
    if (result.hasErrors) {
      loadError = `Some images failed to load`
      console.warn('[VoidGallery] Load errors:', result.errors)
    }
  } catch (err) {
    console.error('[VoidGallery] Failed to load gallery textures:', err)
    loadError = err.message
  }
  
  // Ensure we have TEXTURE_COUNT textures (pad with placeholders)
  while (textures.length < TEXTURE_COUNT) {
    textures.push(createPlaceholderTexture(device))
  }
  
  // Create sampler
  const sampler = createGallerySampler(device)
  
  // Create void uniform buffer (32 bytes: time, bass, mid, high, resolution.xy, healPulse, pad)
  const voidUniformBuffer = device.createBuffer({
    size: 32,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })
  
  // Create frame uniform buffer
  // Layout: viewProj (64) + cameraPos (12) + time (4) + bass (4) + mid (4) + high (4) + highlightIndex (4) + pad (4) = 96 bytes
  const frameUniformBuffer = device.createBuffer({
    size: 96,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })
  
  // Create instance storage buffer
  const instanceBufferSize = FRAME_COUNT * INSTANCE_STRIDE * 4
  const instanceBuffer = device.createBuffer({
    size: instanceBufferSize,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
  })
  
  // Upload instance data
  function uploadInstanceData() {
    const data = new Float32Array(FRAME_COUNT * INSTANCE_STRIDE)
    for (let i = 0; i < frameInstances.length; i++) {
      const inst = frameInstances[i]
      const offset = i * INSTANCE_STRIDE
      data[offset + 0] = inst.position.x
      data[offset + 1] = inst.position.y
      data[offset + 2] = inst.position.z
      data[offset + 3] = inst.scale
      data[offset + 4] = inst.yaw
      data[offset + 5] = inst.pitch
      data[offset + 6] = inst.roll
      data[offset + 7] = inst.textureIndex
      data[offset + 8] = inst.factIndex
      data[offset + 9] = inst.seed
      data[offset + 10] = 0 // pad
      data[offset + 11] = 0 // pad
    }
    device.queue.writeBuffer(instanceBuffer, 0, data)
  }
  uploadInstanceData()
  
  // Create void shader module and pipeline
  const voidShaderModule = device.createShaderModule({ code: VOID_SHADER })
  
  const voidBindGroupLayout = device.createBindGroupLayout({
    entries: [{
      binding: 0,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      buffer: { type: 'uniform' }
    }]
  })
  
  console.log('[VoidGallery] Creating void pipeline...')
  const voidPipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [voidBindGroupLayout] }),
    vertex: { module: voidShaderModule, entryPoint: 'vs_main' },
    fragment: {
      module: voidShaderModule,
      entryPoint: 'fs_main',
      targets: [{ format }]
    },
    primitive: { topology: 'triangle-list' }
  })
  console.log('[VoidGallery] Void pipeline created')
  
  const voidBindGroup = device.createBindGroup({
    layout: voidBindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: voidUniformBuffer } }]
  })
  
  // Create frame shader module and pipeline
  const frameShaderModule = device.createShaderModule({ code: FRAME_SHADER })
  
  // Build texture entries for bind group layout
  const textureEntries = []
  for (let i = 0; i < TEXTURE_COUNT; i++) {
    textureEntries.push({
      binding: 3 + i,
      visibility: GPUShaderStage.FRAGMENT,
      texture: {}
    })
  }
  
  const frameBindGroupLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      ...textureEntries
    ]
  })
  
  console.log('[VoidGallery] Creating frame pipeline...')
  const framePipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [frameBindGroupLayout] }),
    vertex: { module: frameShaderModule, entryPoint: 'vs_frame' },
    fragment: {
      module: frameShaderModule,
      entryPoint: 'fs_frame',
      targets: [{ format }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: true,
      depthCompare: 'less'
    }
  })
  console.log('[VoidGallery] Frame pipeline created')
  
  // Build texture entries for bind group
  const textureBindEntries = textures.map((tex, i) => ({
    binding: 3 + i,
    resource: tex.createView()
  }))
  
  const frameBindGroup = device.createBindGroup({
    layout: frameBindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: frameUniformBuffer } },
      { binding: 1, resource: { buffer: instanceBuffer } },
      { binding: 2, resource: sampler },
      ...textureBindEntries
    ]
  })
  
  // Depth texture
  let depthTexture = null
  let depthTextureView = null
  
  function ensureDepthTexture(width, height) {
    if (depthTexture && lastWidth === width && lastHeight === height) return
    
    if (depthTexture) depthTexture.destroy()
    
    depthTexture = device.createTexture({
      size: [width, height],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT
    })
    depthTextureView = depthTexture.createView()
    lastWidth = width
    lastHeight = height
  }
  
  /**
   * Find nearest interactable frame
   */
  function findNearestFrame(camera) {
    const camPos = camera.position
    const forward = camera.forward || vec3.forwardFromYawPitch(camera.yaw, camera.pitch)
    
    let nearest = null
    let nearestDist = Infinity
    
    for (let i = 0; i < frameInstances.length; i++) {
      const frame = frameInstances[i]
      const framePos = frame.position
      
      // Distance check
      const dist = vec3.distance(camPos, framePos)
      if (dist > 12.0) continue // Too far
      
      // View cone check (dot product with forward)
      const toFrame = vec3.normalize(vec3.sub(framePos, camPos))
      const dot = vec3.dot(forward, toFrame)
      if (dot < 0.5) continue // Not in view
      
      if (dist < nearestDist) {
        nearestDist = dist
        nearest = {
          index: i,
          distance: dist,
          frame,
          factData: earthGalleryData[frame.factIndex] || null
        }
      }
    }
    
    return nearest
  }
  
  /**
   * Collect a fact - pauses movement until dismissed
   */
  function collectFact(frameInfo) {
    if (!frameInfo || !frameInfo.factData) return
    
    const factId = frameInfo.factData.id
    if (collectedFacts.has(factId)) return
    
    collectedFacts.add(factId)
    currentFact = frameInfo.factData
    showFactOverlay = true
    factOverlayTimer = 999 // Don't auto-dismiss, wait for user
    healPulse = 1.0 // Trigger healing pulse
    
    // Pause movement by disabling input
    if (inputController) {
      inputController.disable()
    }
  }
  
  /**
   * Dismiss fact overlay and resume movement
   */
  function dismissFact() {
    showFactOverlay = false
    currentFact = null
    factOverlayTimer = 0
    
    // Resume movement
    if (inputController) {
      inputController.enable()
    }
  }
  
  /**
   * Update the gallery
   */
  let updateCount = 0
  function update({ dt, t, energy, width, height }) {
    updateCount++
    if (updateCount <= 3) {
      console.log('[VoidGallery] update() called', { enabled, dt, t, width, height })
    }
    if (!enabled) return { nearestFrame: null, canInteract: false }
    
    // Update input controller
    const camera = inputController.update(dt)
    
    // Ensure depth texture
    ensureDepthTexture(width, height)
    
    // Find nearest interactable frame
    nearestFrame = findNearestFrame(camera)
    canInteract = nearestFrame !== null && nearestFrame.distance < 8.0
    highlightedFrameIndex = canInteract ? nearestFrame.index : -1
    
    // Decay heal pulse
    if (healPulse > 0) {
      healPulse *= Math.exp(-2.0 * dt)
      if (healPulse < 0.01) healPulse = 0
    }
    
    // Decay fact overlay
    if (showFactOverlay) {
      factOverlayTimer -= dt
      if (factOverlayTimer <= 0) {
        showFactOverlay = false
        currentFact = null
      }
    }
    
    // Update void uniforms
    const voidData = new Float32Array([
      t,
      energy?.bass || 0,
      energy?.mid || 0,
      energy?.high || 0,
      width,
      height,
      healPulse,
      0
    ])
    device.queue.writeBuffer(voidUniformBuffer, 0, voidData)
    
    // Build view-projection matrix
    const aspectRatio = width / height
    const projMatrix = mat4.perspective(Math.PI / 3, aspectRatio, 0.1, 500)
    const viewMatrix = mat4.makeViewMatrix(camera.position, camera.yaw, camera.pitch)
    const viewProjMatrix = mat4.multiply(projMatrix, viewMatrix)
    
    // Update frame uniforms
    const frameData = new Float32Array(24)
    frameData.set(viewProjMatrix, 0)
    frameData[16] = camera.position.x
    frameData[17] = camera.position.y
    frameData[18] = camera.position.z
    frameData[19] = t
    frameData[20] = energy?.bass || 0
    frameData[21] = energy?.mid || 0
    frameData[22] = energy?.high || 0
    // highlightIndex as int32
    const intView = new Int32Array(frameData.buffer)
    intView[23] = highlightedFrameIndex
    
    device.queue.writeBuffer(frameUniformBuffer, 0, frameData)
    
    return {
      nearestFrame,
      canInteract,
      showFactOverlay,
      currentFact,
      camera,
      collectedCount: collectedFacts.size,
      totalFacts: earthGalleryData.length
    }
  }
  
  /**
   * Render the gallery
   */
  let renderCount = 0
  function render(commandEncoder, textureView) {
    renderCount++
    if (renderCount <= 3) {
      console.log('[VoidGallery] render() called', { commandEncoder: !!commandEncoder, textureView: !!textureView })
    }
    // Render void background
    const voidPass = commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: textureView,
        clearValue: { r: 0.008, g: 0.004, b: 0.02, a: 1 },
        loadOp: 'clear',
        storeOp: 'store'
      }]
    })
    
    voidPass.setPipeline(voidPipeline)
    voidPass.setBindGroup(0, voidBindGroup)
    voidPass.draw(3)
    voidPass.end()
    
    // Render frames with depth
    if (depthTextureView) {
      const framePass = commandEncoder.beginRenderPass({
        colorAttachments: [{
          view: textureView,
          loadOp: 'load',
          storeOp: 'store'
        }],
        depthStencilAttachment: {
          view: depthTextureView,
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'store'
        }
      })
      
      framePass.setPipeline(framePipeline)
      framePass.setBindGroup(0, frameBindGroup)
      framePass.draw(6, FRAME_COUNT) // 6 vertices per quad, FRAME_COUNT instances
      framePass.end()
    }
  }
  
  /**
   * Enable gallery
   */
  function enable() {
    console.log('[VoidGallery] enable() called')
    enabled = true
    inputController.enable()
  }
  
  /**
   * Disable gallery
   */
  function disable() {
    console.log('[VoidGallery] disable() called')
    enabled = false
    inputController.disable()
  }
  
  /**
   * Check if enabled
   */
  function isEnabled() {
    return enabled
  }
  
  /**
   * Get gallery state
   */
  function getState() {
    return {
      enabled,
      loadError,
      camera: inputController.getCamera(),
      frameCount: FRAME_COUNT,
      collectedFacts: collectedFacts.size,
      totalFacts: earthGalleryData.length,
      nearestFrame,
      canInteract,
      showFactOverlay,
      currentFact
    }
  }
  
  /**
   * Dispose resources
   */
  function dispose() {
    inputController.dispose()
    if (depthTexture) depthTexture.destroy()
  }
  
  console.log('[VoidGallery] Renderer created successfully')
  
  return {
    update,
    render,
    enable,
    disable,
    isEnabled,
    getState,
    dismissFact,
    dispose
  }
}
