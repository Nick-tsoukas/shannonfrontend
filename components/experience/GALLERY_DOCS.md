# Void Earth Gallery Documentation

> Immersive 3D drift-through gallery with interactive Earth facts

## Overview

The Void Earth Gallery v2 is a true 3D WebGPU experience featuring:
- **Perspective camera** with view/projection matrices
- **36 instanced photo frames** spread along a forward path in world space
- **WASD forward/back movement** relative to view direction
- **Mouse look** via pointer lock for immersive exploration
- **Interactive Earth facts** triggered by proximity + E key
- **Healing pulse effect** when collecting facts
- **Audio-reactive visuals** - stars twinkle with highs, nebulae pulse with bass
- **Depth fog** - distant frames fade into the void

---

## Files

| File | Purpose |
|------|---------|
| `VoidGalleryRenderer.js` | Main gallery renderer v2 (instanced 3D frames) |
| `InputController.js` | 3D camera movement with WASD + mouse look |
| `TextureLoader.js` | Loads gallery images into WebGPU textures |
| `math/mat4.js` | 4x4 matrix utilities (perspective, view, multiply) |
| `math/vec3.js` | 3D vector utilities (add, sub, normalize, etc.) |

---

## VoidGalleryRenderer.js (v2)

### Architecture

```
createVoidGalleryRenderer(device, format, canvas)
│
├── Void Background Pipeline
│   ├── VOID_SHADER (WGSL) - audio-reactive with healing pulse
│   ├── voidUniformBuffer (32 bytes)
│   └── voidBindGroup
│
├── Frame Pipeline (Instanced)
│   ├── FRAME_SHADER (WGSL) - vertex + fragment in one module
│   ├── frameUniformBuffer (96 bytes - viewProj + camera + audio)
│   ├── instanceBuffer (storage buffer with 36 frame instances)
│   ├── frameBindGroup (12 textures bound)
│   └── depthTexture (for proper 3D sorting)
│
├── InputController
│   └── 3D camera with WASD + mouse look + E/R keys
│
└── Facts System
    ├── Proximity detection
    ├── E key interaction
    └── Healing pulse effect
```

### Void Shader

The void background is a procedural shader with audio reactivity:

1. **Deep void base** - Dark purple/black gradient
2. **Nebula clouds** - Hash-based noise, pulses with bass
3. **Stars** - 3 layers of twinkling stars, shimmer with highs
4. **Shooting stars** - Rare animated streaks
5. **Vignette** - Edge darkening for depth
6. **Healing pulse** - Green aurora bloom when collecting facts

```wgsl
struct VoidUniforms {
  time: f32,
  bass: f32,
  mid: f32,
  high: f32,
  resolution: vec2f,
  healPulse: f32,
  _pad: f32,
}
```

### Frame Shader (Instanced)

All 36 frames are rendered in a single draw call using instancing:

1. **Bobbing animation** - Gentle up/down motion per seed
2. **Gentle sway** - Subtle horizontal drift
3. **Portal rim glow** - Purple/green animated edge glow
4. **Highlight effect** - Brighter glow when interactable
5. **Depth fog** - Distant frames fade into void
6. **Shimmer** - Audio-reactive sparkle on high frequencies

```wgsl
struct FrameUniforms {
  viewProj: mat4x4f,     // View-projection matrix
  cameraPos: vec3f,      // Camera position for fog
  time: f32,
  bass: f32,
  mid: f32,
  high: f32,
  highlightIndex: i32,   // Frame to highlight (-1 = none)
}

struct FrameInstance {
  posX, posY, posZ: f32, // World position
  scale: f32,
  yaw, pitch, roll: f32, // Rotation
  textureIndex: f32,     // Which texture (0-11)
  factIndex: f32,        // Which fact to show
  seed: f32,             // Random seed for animation
}
```

### Frame Layout

36 frames spread along a forward path (Z = -8 to -200):

```javascript
// Frames arranged in 3 lanes with randomness
const lane = (i % 3) - 1  // -1, 0, 1
const x = lane * 6 + random(-1.5, 1.5)
const y = random(-2, 2) + sin(i * 0.5) * 1.5
const z = -8 - (i / 36) * 180
```

### API

```javascript
const gallery = await createVoidGalleryRenderer(device, format, canvas)

// Update each frame (returns interaction state)
const state = gallery.update({
  t: timestamp,
  dt: deltaTime,
  energy: { bass, mid, high },
  width: canvasWidth,
  height: canvasHeight
})
// state = { nearestFrame, canInteract, showFactOverlay, currentFact, ... }

// Render (uses own render passes with depth)
gallery.render(commandEncoder, textureView)

// Enable/disable controls
gallery.enable()
gallery.disable()
gallery.isEnabled()

// Get full state
gallery.getState()
// { enabled, camera, frameCount, collectedFacts, totalFacts, ... }

// Cleanup
gallery.dispose()
```

---

## Controls

| Key | Action |
|-----|--------|
| **W** | Move forward into the void |
| **S** | Move backward |
| **A** | Strafe left |
| **D** | Strafe right |
| **Mouse** | Look around (click to lock) |
| **F** | Interact with nearby frame (collect fact) |
| **R** | Return to forest scene |
| **ESC** | Release mouse lock |

---

## Facts System

When approaching a frame within 8 units:
1. Frame rim glows brighter (highlighted)
2. Press **F** to collect the fact
3. Fact overlay appears for 3 seconds
4. Healing pulse effect ripples through void
5. Fact is marked as collected (won't trigger again)

---

## InputController.js

### Movement System

The input controller provides smooth, velocity-based movement:

```
Input → Acceleration → Velocity → Position
         (moveSpeed)   (friction)
```

- **Acceleration**: Applied when keys are held
- **Friction**: Exponential decay when keys released
- **Yaw rotation**: Transforms movement direction

### Camera State

```javascript
{
  position: { x, y, z },  // World position
  yaw: number,            // Left/right rotation (radians)
  pitch: number,          // Up/down rotation (radians)
  velocity: { x, y, z },  // Current velocity
  forward: { x, y, z },   // Forward direction vector
  isPointerLocked: boolean,
  enabled: boolean
}
```

### Settings

```javascript
const moveSpeed = 8.0        // Movement speed
const friction = 4.0         // Velocity decay rate
const mouseSensitivity = 0.002
const maxPitch = Math.PI / 2 - 0.1  // ~80 degrees
const driftSpeed = 0.3       // Gentle forward drift
const bobAmount = 0.02       // Camera bob when moving
```

### Key Bindings

| Input | Action |
|-------|--------|
| W | Move forward (in view direction) |
| S | Move backward |
| A | Strafe left |
| D | Strafe right |
| E | Interact with nearby frame |
| R | Return to forest scene |
| Click | Request pointer lock |
| ESC | Exit pointer lock |

### Pointer Lock

When pointer lock is active:
- Mouse movement controls yaw/pitch
- Cursor is hidden
- Movement is relative (no screen bounds)

```javascript
// Request pointer lock
inputController.requestPointerLock()

// Exit pointer lock
inputController.exitPointerLock()

// Check state
inputController.getState().isPointerLocked
```

---

## TextureLoader.js

### Loading Gallery Images

```javascript
import { loadGalleryTextures, createGallerySampler, createPlaceholderTexture } from './TextureLoader.js'

// Gallery data with images and facts
const galleryData = [
  { id: 'earth-01', image: '/gallery/earth/forest.jpg', title: 'Forests', fact: '...' },
  { id: 'earth-02', image: '/gallery/earth/glacier.jpg', title: 'Glaciers', fact: '...' },
  // ...
]

// Load textures from gallery data
const result = await loadGalleryTextures(device, galleryData)
// Returns: { textures: [{ texture, width, height, index, id }], errors: [], hasErrors: bool }

// Create sampler for textures
const sampler = createGallerySampler(device)

// Create placeholder if image fails
const placeholder = createPlaceholderTexture(device)
```

### Expected Images

Place images in `/public/gallery/earth/`:

| Filename | Description |
|----------|-------------|
| `benjamin-voros-phIFdC6lA4E-unsplash.jpg` | Earth/nature photo |
| `kalen-emsley-Bkci_8qcdvQ-unsplash.jpg` | Earth/nature photo |
| `kazuend-19SC2oaVZW0-unsplash.jpg` | Earth/nature photo |
| `mads-schmidt-rasmussen-xfngap_DToE-unsplash.jpg` | Earth/nature photo |
| `pietro-de-grandi-Q5dMq3cKqec-unsplash.jpg` | Earth/nature photo |
| `sebastian-unrau-sp-p7uuT0tw-unsplash.jpg` | Earth/nature photo |

### Placeholder Texture

If an image fails to load, a 64x64 purple/green gradient placeholder is used:

```javascript
// Creates a gradient texture
const placeholder = createPlaceholderTexture(device)
```

---

## Integration with WebGPURenderer

The gallery is integrated into the main renderer:

```javascript
// In WebGPURenderer.js

// Create gallery
galleryRenderer = await createSimpleGallery(device, format, canvas)

// In render loop
if (mix >= 0.5) {
  // GALLERY scene
  galleryRenderer.update({ t, dt, energy, width, height })
  galleryRenderer.render(renderPass)
}

// Enable/disable based on scene
if (mix > 0.5 && !galleryRenderer.isEnabled()) {
  galleryRenderer.enable()
} else if (mix <= 0.5 && galleryRenderer.isEnabled()) {
  galleryRenderer.disable()
}
```

---

## Customization

### Adding More Frames

1. Add image to `/public/gallery/earth/`
2. Add filename to `TextureLoader.js` `knownImages` array
3. Add position to `VoidGallerySimple.js` `framePositions` array

### Changing Frame Layout

Modify `framePositions` in `VoidGallerySimple.js`:

```javascript
const framePositions = [
  { x: -2.0, y: 1.0, scale: 1.5 },  // x: horizontal, y: vertical
  // Add more positions...
]
```

### Adjusting Movement Speed

In `InputController.js`:

```javascript
const moveSpeed = 5.0   // Faster movement
const friction = 3.0    // Less friction (more sliding)
```

### Changing Void Colors

In `VoidGallerySimple.js` `VOID_SHADER`:

```wgsl
// Base color
var col = vec3f(0.01, 0.005, 0.03);  // Deep purple

// Nebula colors
col += vec3f(0.15, 0.02, 0.25) * cloud1;  // Purple nebula
col += vec3f(0.02, 0.12, 0.08) * cloud2;  // Green nebula
```

---

## Performance Notes

- **6 draw calls** for frames (one per texture)
- **1 draw call** for void background
- **Instancing not used** - could optimize for more frames
- **Textures loaded async** - placeholders shown until ready
- **Input polling** - 60fps update rate

---

## Debugging

### Check if gallery is enabled
```javascript
console.log(galleryRenderer.isEnabled())
```

### Check camera position
```javascript
const state = inputController.getState()
console.log(state.position, state.rotation)
```

### Check loaded textures
```javascript
const result = await loadGalleryTextures(device, '/gallery/earth/', 6)
console.log('Loaded:', result.textures.length, 'Errors:', result.errors)
```
