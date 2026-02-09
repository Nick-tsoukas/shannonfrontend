/**
 * VoidGallerySimple.js - Void Gallery with Floating Photo Frames
 * 
 * A WebGPU gallery with a cosmic void background and floating photo portals.
 */

import { loadGalleryTextures, createGallerySampler, createPlaceholderTexture } from './TextureLoader.js'
import { createInputController } from './InputController.js'

// Void background shader
const VOID_SHADER = /* wgsl */`
struct Uniforms {
  time: f32,
  aspectRatio: f32,
  bass: f32,
  _pad: f32,
}

@group(0) @binding(0) var<uniform> u: Uniforms;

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
  output.position = vec4f(pos[vertexIndex], 0.0, 1.0);
  output.uv = pos[vertexIndex] * 0.5 + 0.5;
  return output;
}

fn hash(p: vec2f) -> f32 {
  var p3 = fract(vec3f(p.x, p.y, p.x) * 0.1031);
  p3 = p3 + dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

@fragment
fn fs_main(input: VertexOutput) -> @location(0) vec4f {
  let uv = input.uv;
  
  // Deep void base color
  var col = vec3f(0.01, 0.005, 0.03);
  
  // Nebula clouds
  let cloudUV = uv * 3.0 + vec2f(u.time * 0.02, u.time * 0.01);
  let cloud1 = hash(floor(cloudUV * 10.0)) * 0.5;
  let cloud2 = hash(floor(cloudUV * 20.0 + 5.0)) * 0.3;
  
  // Purple nebula
  col += vec3f(0.15, 0.02, 0.25) * cloud1 * smoothstep(0.3, 0.7, hash(floor(uv * 5.0)));
  
  // Green nebula hints
  col += vec3f(0.02, 0.12, 0.08) * cloud2 * smoothstep(0.5, 0.8, hash(floor(uv * 7.0 + 10.0)));
  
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
      
      // Twinkle
      let twinkle = sin(u.time * (2.0 + starRand * 3.0) + starRand * 100.0) * 0.5 + 0.5;
      let brightness = starBright * (0.3 + twinkle * 0.7) * (1.0 - layerF * 0.2);
      
      // Star color
      let starColor = mix(
        vec3f(1.0, 1.0, 1.0),
        mix(vec3f(0.8, 0.9, 1.0), vec3f(1.0, 0.9, 0.8), starRand),
        0.3
      );
      
      col += starColor * brightness;
    }
  }
  
  // Shooting stars (rare)
  let shootTime = floor(u.time * 0.5);
  let shootRand = hash(vec2f(shootTime, 0.0));
  if (shootRand > 0.7) {
    let shootProgress = fract(u.time * 0.5);
    let shootStart = vec2f(shootRand, hash(vec2f(shootTime, 1.0)));
    let shootEnd = shootStart + vec2f(0.3, -0.2);
    let shootPos = mix(shootStart, shootEnd, shootProgress);
    let shootDist = length(uv - shootPos);
    let shootBright = smoothstep(0.02, 0.0, shootDist) * (1.0 - shootProgress);
    col += vec3f(1.0, 1.0, 0.9) * shootBright * 2.0;
  }
  
  // Vignette
  let vignetteCenter = uv - 0.5;
  let vignette = 1.0 - length(vignetteCenter) * 0.8;
  col *= vignette;
  
  // Bass pulse - subtle color shift
  col += vec3f(0.05, 0.0, 0.1) * u.bass * 0.3;
  
  return vec4f(col, 1.0);
}
`

// Frame shader for photo portals
const FRAME_SHADER = /* wgsl */`
struct FrameUniforms {
  time: f32,
  aspectRatio: f32,
  frameIndex: f32,
  _pad: f32,
  position: vec3f,
  scale: f32,
}

@group(0) @binding(0) var<uniform> u: FrameUniforms;
@group(0) @binding(1) var frameSampler: sampler;
@group(0) @binding(2) var frameTexture: texture_2d<f32>;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vs_frame(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
  // Quad vertices (two triangles)
  var positions = array<vec2f, 6>(
    vec2f(-1.0, -0.75), vec2f(1.0, -0.75), vec2f(1.0, 0.75),
    vec2f(-1.0, -0.75), vec2f(1.0, 0.75), vec2f(-1.0, 0.75)
  );
  var uvs = array<vec2f, 6>(
    vec2f(0.0, 1.0), vec2f(1.0, 1.0), vec2f(1.0, 0.0),
    vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(0.0, 0.0)
  );
  
  let localPos = positions[vertexIndex];
  let uv = uvs[vertexIndex];
  
  // Apply scale and position
  var pos = localPos * u.scale * 0.15;
  
  // Bobbing animation
  let bob = sin(u.time * 0.5 + u.frameIndex * 1.5) * 0.02;
  pos.y += bob;
  
  // Position in screen space (simple 2D positioning)
  pos.x += u.position.x * 0.3;
  pos.y += u.position.y * 0.2;
  
  // Aspect ratio correction
  pos.x /= u.aspectRatio;
  
  var output: VertexOutput;
  output.position = vec4f(pos, 0.5, 1.0);
  output.uv = uv;
  return output;
}

@fragment
fn fs_frame(input: VertexOutput) -> @location(0) vec4f {
  let texColor = textureSample(frameTexture, frameSampler, input.uv);
  
  // Vignette
  let uvCenter = input.uv - 0.5;
  let vignette = 1.0 - length(uvCenter) * 0.4;
  
  // Portal rim glow
  let rimDist = max(abs(uvCenter.x), abs(uvCenter.y)) * 2.0;
  let rim = smoothstep(0.7, 1.0, rimDist);
  let purple = vec3f(0.6, 0.1, 0.9);
  let green = vec3f(0.1, 0.9, 0.5);
  let rimColor = mix(purple, green, sin(u.time * 0.5 + u.frameIndex) * 0.5 + 0.5);
  
  var color = texColor.rgb * vignette;
  color += rimColor * rim * 0.6;
  
  return vec4f(color, 1.0);
}
`

/**
 * Create a void gallery renderer with floating photo frames
 */
export async function createSimpleGallery(device, format, canvas) {
  let voidPipeline = null
  let framePipeline = null
  let voidUniformBuffer = null
  let frameUniformBuffers = [] // One per frame
  let voidBindGroup = null
  let frameBindGroups = []
  let textures = []
  let sampler = null
  let enabled = false
  let inputController = null
  
  // Camera offset for movement
  let cameraX = 0
  let cameraY = 0

  // Frame positions (spread across screen)
  const framePositions = [
    { x: -1.5, y: 0.8, scale: 1.2 },
    { x: 1.2, y: 0.5, scale: 1.0 },
    { x: -0.8, y: -0.6, scale: 1.4 },
    { x: 1.5, y: -0.3, scale: 1.1 },
    { x: 0.0, y: 0.9, scale: 0.9 },
    { x: -1.8, y: -0.2, scale: 1.3 },
  ]

  // Load textures
  try {
    const result = await loadGalleryTextures(device, '/gallery/earth/', 6)
    textures = result.textures
  } catch (err) {
    console.warn('Failed to load gallery textures:', err)
    for (let i = 0; i < 6; i++) {
      textures.push(createPlaceholderTexture(device))
    }
  }

  // Ensure we have 6 textures
  while (textures.length < 6) {
    textures.push(createPlaceholderTexture(device))
  }

  // Create sampler
  sampler = createGallerySampler(device)

  // Create void uniform buffer
  voidUniformBuffer = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  })

  // Create frame uniform buffers (one per frame, 32 bytes each)
  for (let i = 0; i < framePositions.length; i++) {
    frameUniformBuffers.push(device.createBuffer({
      size: 32,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }))
  }

  // Create void shader module and pipeline
  const voidShaderModule = device.createShaderModule({ code: VOID_SHADER })

  const voidBindGroupLayout = device.createBindGroupLayout({
    entries: [{
      binding: 0,
      visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
      buffer: { type: 'uniform' }
    }]
  })

  voidPipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [voidBindGroupLayout] }),
    vertex: { module: voidShaderModule, entryPoint: 'vs_main' },
    fragment: {
      module: voidShaderModule,
      entryPoint: 'fs_main',
      targets: [{ format }]
    },
    primitive: { topology: 'triangle-list' }
  })

  voidBindGroup = device.createBindGroup({
    layout: voidBindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: voidUniformBuffer } }]
  })

  // Create frame shader module and pipeline
  const frameShaderModule = device.createShaderModule({ code: FRAME_SHADER })

  const frameBindGroupLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: {} }
    ]
  })

  framePipeline = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [frameBindGroupLayout] }),
    vertex: { module: frameShaderModule, entryPoint: 'vs_frame' },
    fragment: {
      module: frameShaderModule,
      entryPoint: 'fs_frame',
      targets: [{ 
        format,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' }
  })

  // Create bind groups for each frame (one per texture, each with its own uniform buffer)
  for (let i = 0; i < textures.length && i < frameUniformBuffers.length; i++) {
    const bindGroup = device.createBindGroup({
      layout: frameBindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: frameUniformBuffers[i] } },
        { binding: 1, resource: sampler },
        { binding: 2, resource: textures[i].createView() }
      ]
    })
    frameBindGroups.push(bindGroup)
  }

  let currentTime = 0
  let currentAspect = 1

  // Create input controller if canvas provided
  if (canvas) {
    inputController = createInputController(canvas)
  }

  /**
   * Update uniforms
   */
  function update({ t, dt, energy, width, height }) {
    currentTime = t
    currentAspect = width / height
    
    // Update input controller and get camera position
    if (inputController && enabled) {
      const camState = inputController.update(dt || 0.016)
      cameraX = camState.position.x
      cameraY = camState.position.y
    }
    
    const voidData = new Float32Array([
      t,
      currentAspect,
      energy?.bass || 0,
      0
    ])
    device.queue.writeBuffer(voidUniformBuffer, 0, voidData)
  }

  /**
   * Render the void and frames
   */
  function render(renderPass) {
    // Draw void background
    renderPass.setPipeline(voidPipeline)
    renderPass.setBindGroup(0, voidBindGroup)
    renderPass.draw(3)

    // Draw photo frames
    renderPass.setPipeline(framePipeline)
    
    for (let i = 0; i < framePositions.length && i < frameBindGroups.length; i++) {
      const frame = framePositions[i]
      
      // Apply camera offset to frame position
      const frameX = frame.x - cameraX * 0.5
      const frameY = frame.y - cameraY * 0.5
      
      // Update this frame's uniform buffer
      const frameData = new Float32Array([
        currentTime,
        currentAspect,
        i,
        0,
        frameX,
        frameY,
        0,
        frame.scale
      ])
      device.queue.writeBuffer(frameUniformBuffers[i], 0, frameData)
      
      renderPass.setBindGroup(0, frameBindGroups[i])
      renderPass.draw(6)
    }
  }

  function enable() { 
    enabled = true
    if (inputController) inputController.enable()
  }
  
  function disable() { 
    enabled = false
    if (inputController) inputController.disable()
  }
  
  function isEnabled() { return enabled }
  
  function dispose() {
    if (inputController) inputController.dispose()
  }

  return {
    update,
    render,
    enable,
    disable,
    isEnabled,
    dispose
  }
}
