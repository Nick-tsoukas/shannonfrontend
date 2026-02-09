# Experience System Documentation

> Audio-reactive WebGPU visual experience with dual scenes

## Overview

The `/experience` page is an immersive audio-reactive visualization built with WebGPU. It features two distinct scenes that can be toggled with smooth crossfade transitions:

| Scene | Description |
|-------|-------------|
| **FOREST** | Neon Forest with procedural shaders and 12,000 lotus bloom particles |
| **GALLERY** | Floating Void Earth Gallery with cosmic background and photo portals |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        experience.vue                            │
│  (Vue component - UI, audio init, render loop orchestration)    │
└─────────────────────────────────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐    ┌──────────────────┐    ┌──────────────────┐
│ AudioEngine   │    │  EnergyMapper    │    │ WebGPURenderer   │
│ (Web Audio)   │    │  (smoothing)     │    │ (orchestrator)   │
└───────────────┘    └──────────────────┘    └──────────────────┘
                                                      │
                    ┌─────────────────────────────────┼─────────────────────────────────┐
                    ▼                                 ▼                                 ▼
          ┌──────────────────┐             ┌──────────────────┐             ┌──────────────────┐
          │  SceneManager    │             │ ForestParticlesV2│             │ VoidGallerySimple│
          │  (transitions)   │             │ (12k particles)  │             │ (photo frames)   │
          └──────────────────┘             └──────────────────┘             └──────────────────┘
                                                                                      │
                                                                    ┌─────────────────┼─────────────────┐
                                                                    ▼                                   ▼
                                                          ┌──────────────────┐             ┌──────────────────┐
                                                          │ InputController  │             │  TextureLoader   │
                                                          │ (WASD + mouse)   │             │  (image loading) │
                                                          └──────────────────┘             └──────────────────┘
```

---

## File Reference

| File | Purpose | Lines |
|------|---------|-------|
| `experience.vue` | Main Vue page component | ~440 |
| `AudioEngine.js` | Web Audio API wrapper | ~210 |
| `EnergyMapper.js` | Frequency smoothing | ~50 |
| `WebGPURenderer.js` | Main WebGPU renderer | ~540 |
| `ForestParticlesV2.js` | Lotus particle system | ~315 |
| `SceneManager.js` | Scene transitions | ~146 |
| `VoidGallerySimple.js` | Gallery renderer | ~416 |
| `InputController.js` | WASD + mouse controls | ~308 |
| `TextureLoader.js` | Texture loading | ~140 |
| `CanvasRenderer.js` | Fallback 2D renderer | ~246 |

---

## Component APIs

### AudioEngine.js

Creates a Web Audio API context for playback and frequency analysis.

```javascript
const audioEngine = createAudioEngine({ src: '/audiotest.mp3' })

await audioEngine.init()      // Initialize (requires user gesture)
await audioEngine.play()      // Start playback
audioEngine.pause()           // Pause
audioEngine.toggle()          // Toggle play/pause
audioEngine.seek(30)          // Seek to 30 seconds

const freq = audioEngine.getFrequencyData()
// Returns: { bass: 0-1, mid: 0-1, high: 0-1, rms: 0-1 }

audioEngine.getCurrentTime()  // Current playback time
audioEngine.getDuration()     // Total duration
audioEngine.dispose()         // Cleanup
```

### EnergyMapper.js

Applies exponential smoothing to prevent jittery visualizations.

```javascript
const energyState = createEnergyState(0.15) // smoothing factor

const smoothed = energyState.update(rawFreqData)
// Returns: { bass, mid, high, rms } smoothed values

energyState.get()   // Get current values
energyState.reset() // Reset to zero
```

### WebGPURenderer.js

Main renderer orchestrating all visual layers.

```javascript
const renderer = await createWebGPURenderer(canvas, {
  dprCap: 2,
  forestEnabled: true,
  galleryEnabled: true
})

renderer.start((timestamp) => {
  renderer.render({ t: timestamp / 1000, energy })
})

renderer.toggleForest()  // Toggle forest particles
renderer.toggleScene()   // Toggle FOREST ↔ GALLERY
renderer.setScene('gallery')
renderer.getSceneState() // { scene, mix, isTransitioning }
renderer.getGalleryState()
renderer.getParticleCount()
renderer.stop()
```

### SceneManager.js

Manages smooth crossfade transitions between scenes.

```javascript
import { createSceneManager, SCENES } from './SceneManager.js'

const sceneManager = createSceneManager({ galleryEnabled: true })

const state = sceneManager.update(dt)
// Returns: { scene, mix, rawMix, isTransitioning }

sceneManager.toggle()           // Toggle scenes
sceneManager.setScene(SCENES.GALLERY)
sceneManager.getState()
sceneManager.isGalleryEnabled()
```

---

## Controls

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| **E** | Toggle FOREST ↔ GALLERY |
| **F** | Toggle forest particles on/off |
| **Space** | Play/Pause audio |

### Gallery Navigation (when in GALLERY scene)

| Key | Action |
|-----|--------|
| **W / ↑** | Move forward |
| **S / ↓** | Move backward |
| **A** | Strafe left |
| **D** | Strafe right |
| **Q / ←** | Rotate left |
| **E / →** | Rotate right |
| **Space** | Move up |
| **Shift** | Move down |
| **Click** | Enable pointer lock (mouse look) |
| **ESC** | Release pointer lock |

---

## Query Parameters

| Param | Values | Example | Description |
|-------|--------|---------|-------------|
| `scene` | `forest`, `gallery` | `?scene=gallery` | Force initial scene |
| `gallery` | `0`, `1` | `?gallery=0` | Disable/enable gallery |

---

## Required Assets

### Audio
Place audio file at: `/public/audiotest.mp3`

### Gallery Images
Place images at: `/public/gallery/earth/`

Expected filenames:
- `benjamin-voros-phIFdC6lA4E-unsplash.jpg`
- `kalen-emsley-Bkci_8qcdvQ-unsplash.jpg`
- `kazuend-19SC2oaVZW0-unsplash.jpg`
- `mads-schmidt-rasmussen-xfngap_DToE-unsplash.jpg`
- `pietro-de-grandi-Q5dMq3cKqec-unsplash.jpg`
- `sebastian-unrau-sp-p7uuT0tw-unsplash.jpg`

---

## Render Pipeline

```
1. User clicks "Enter Experience"
   └─► audioEngine.init() + play()
   └─► startRenderLoop()

2. Each frame (requestAnimationFrame):
   └─► audioEngine.getFrequencyData()
   └─► energyState.update(freqData)
   └─► sceneManager.update(dt)
   └─► renderer.render({ t, energy })
       ├─► If mix < 0.5: Render FOREST
       │   ├─► Draw base shader (Neon Forest background)
       │   └─► Draw forest particles (12k lotus blooms)
       └─► If mix >= 0.5: Render GALLERY
           ├─► Draw void background (stars, nebulae)
           └─► Draw photo frames (6 floating portals)
```

---

## Technical Details

### WebGPU Shaders

- **Vertex Shader**: Fullscreen triangle (3 vertices)
- **Fragment Shader**: Procedural Neon Forest with:
  - Radial gradient background
  - Noise-based energy visualization
  - Audio-reactive color shifts

### Forest Particles
- 12,000 lotus bloom particles
- Instanced rendering
- Audio-reactive size and color
- Tier-based quality (low/medium/high)

### Gallery Renderer
- Void background with procedural stars
- 6 floating photo frames with portal glow
- WASD movement with smooth velocity
- Pointer lock for mouse look

---

## Browser Support

- **WebGPU**: Chrome 113+, Edge 113+, Firefox (behind flag)
- **Fallback**: Canvas 2D renderer (CanvasRenderer.js)
