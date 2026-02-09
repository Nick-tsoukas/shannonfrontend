/**
 * InputController.js - WASD movement + mouse look for gallery navigation
 * 
 * Desktop-first controls with pointer lock for immersive navigation.
 * True 3D camera with forward/back movement in view direction.
 */

import * as vec3 from './math/vec3.js'

/**
 * Create the input controller
 */
export function createInputController(canvas) {
  // Camera state
  let position = { x: 0, y: 0, z: 0 }
  
  // Velocity for smooth movement
  let velocity = { x: 0, y: 0, z: 0 }
  
  // Rotation (yaw/pitch in radians)
  let yaw = 0   // left/right rotation around Y
  let pitch = 0 // up/down rotation around X
  
  // Movement settings
  const moveSpeed = 8.0
  const friction = 4.0
  const mouseSensitivity = 0.002
  const maxPitch = Math.PI / 2 - 0.1
  const driftSpeed = 0.3 // Gentle forward drift
  const bobAmount = 0.02
  const bobSpeed = 8.0
  
  // Key states
  const keys = {
    forward: false,  // W
    backward: false, // S
    left: false,     // A
    right: false,    // D
    up: false,       // Space
    down: false,     // Shift
    rotateLeft: false,  // Q or Left Arrow
    rotateRight: false, // Right Arrow (E is now interact)
    interact: false, // E key
    returnToForest: false // R key
  }
  
  // Pointer lock state
  let isPointerLocked = false
  let enabled = false
  
  // Interaction callback
  let onInteract = null
  let onReturnToForest = null
  
  // Walking state for camera bob
  let walkTime = 0
  
  /**
   * Handle keydown
   */
  function onKeyDown(e) {
    if (!enabled) return
    
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.forward = true
        break
      case 'KeyS':
      case 'ArrowDown':
        keys.backward = true
        break
      case 'KeyA':
        keys.left = true
        break
      case 'KeyD':
        keys.right = true
        break
      case 'KeyQ':
      case 'ArrowLeft':
        keys.rotateLeft = true
        break
      case 'ArrowRight':
        keys.rotateRight = true
        break
      case 'KeyF':
        keys.interact = true
        if (onInteract) onInteract()
        break
      case 'KeyR':
        keys.returnToForest = true
        if (onReturnToForest) onReturnToForest()
        break
      case 'Space':
        keys.up = true
        e.preventDefault()
        break
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.down = true
        break
    }
  }
  
  /**
   * Handle keyup
   */
  function onKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.forward = false
        break
      case 'KeyS':
      case 'ArrowDown':
        keys.backward = false
        break
      case 'KeyA':
        keys.left = false
        break
      case 'KeyD':
        keys.right = false
        break
      case 'KeyQ':
      case 'ArrowLeft':
        keys.rotateLeft = false
        break
      case 'ArrowRight':
        keys.rotateRight = false
        break
      case 'KeyF':
        keys.interact = false
        break
      case 'KeyR':
        keys.returnToForest = false
        break
      case 'Space':
        keys.up = false
        break
      case 'ShiftLeft':
      case 'ShiftRight':
        keys.down = false
        break
    }
  }
  
  /**
   * Handle mouse movement (pointer lock)
   */
  function onMouseMove(e) {
    if (!enabled || !isPointerLocked) return
    
    yaw -= e.movementX * mouseSensitivity
    pitch -= e.movementY * mouseSensitivity
    
    // Clamp pitch
    pitch = Math.max(-maxPitch, Math.min(maxPitch, pitch))
  }
  
  /**
   * Handle pointer lock change
   */
  function onPointerLockChange() {
    isPointerLocked = document.pointerLockElement === canvas
  }
  
  /**
   * Request pointer lock
   */
  function requestPointerLock() {
    if (canvas && enabled) {
      canvas.requestPointerLock()
    }
  }
  
  /**
   * Exit pointer lock
   */
  function exitPointerLock() {
    if (document.pointerLockElement) {
      document.exitPointerLock()
    }
  }
  
  /**
   * Handle canvas click to request pointer lock
   */
  function onCanvasClick() {
    if (enabled && !isPointerLocked) {
      requestPointerLock()
    }
  }
  
  /**
   * Update camera position and rotation
   * @param {number} dt - Delta time in seconds
   */
  function update(dt) {
    if (!enabled) return getCamera()
    
    // Keyboard yaw rotation (fallback if no mouse look)
    const rotateSpeed = 2.0
    if (keys.rotateLeft) yaw += rotateSpeed * dt
    if (keys.rotateRight) yaw -= rotateSpeed * dt
    
    // Get forward and right vectors based on yaw (and optionally pitch for flying)
    const forward = vec3.forwardFromYawPitch(yaw, 0) // Keep movement horizontal
    const right = vec3.rightFromYaw(yaw)
    
    // Build input direction
    let inputDir = { x: 0, y: 0, z: 0 }
    
    if (keys.forward) inputDir = vec3.add(inputDir, forward)
    if (keys.backward) inputDir = vec3.sub(inputDir, forward)
    if (keys.left) inputDir = vec3.sub(inputDir, right)
    if (keys.right) inputDir = vec3.add(inputDir, right)
    if (keys.up) inputDir.y += 1
    if (keys.down) inputDir.y -= 1
    
    // Check if moving
    const isMoving = vec3.length(inputDir) > 0.01
    
    // Normalize input direction
    if (isMoving) {
      inputDir = vec3.normalize(inputDir)
    } else {
      // Apply gentle forward drift when not moving
      inputDir = vec3.scale(forward, driftSpeed / moveSpeed)
    }
    
    // Apply acceleration
    const accel = vec3.scale(inputDir, moveSpeed * dt * 10)
    velocity = vec3.add(velocity, accel)
    
    // Apply friction
    const frictionFactor = Math.exp(-friction * dt)
    velocity = vec3.scale(velocity, frictionFactor)
    
    // Update position
    position = vec3.add(position, vec3.scale(velocity, dt))
    
    // Camera bob when walking
    if (isMoving) {
      walkTime += dt * bobSpeed * vec3.length(velocity)
    } else {
      walkTime *= 0.95 // Fade out bob
    }
    
    return getCamera()
  }
  
  /**
   * Get camera state for rendering
   */
  function getCamera() {
    // Calculate camera bob offset
    const bobOffset = Math.sin(walkTime) * bobAmount
    
    return {
      position: {
        x: position.x,
        y: position.y + bobOffset,
        z: position.z
      },
      yaw,
      pitch,
      velocity: vec3.clone(velocity),
      isPointerLocked,
      enabled,
      forward: vec3.forwardFromYawPitch(yaw, pitch)
    }
  }
  
  /**
   * Get current state (legacy compatibility)
   */
  function getState() {
    return getCamera()
  }
  
  /**
   * Set camera position
   */
  function setPosition(x, y, z) {
    position = { x, y, z }
    velocity = { x: 0, y: 0, z: 0 }
  }
  
  /**
   * Set camera rotation
   */
  function setRotation(newYaw, newPitch) {
    yaw = newYaw
    pitch = newPitch || 0
  }
  
  /**
   * Set interaction callback
   */
  function setOnInteract(callback) {
    onInteract = callback
  }
  
  /**
   * Set return to forest callback
   */
  function setOnReturnToForest(callback) {
    onReturnToForest = callback
  }
  
  /**
   * Enable the controller
   */
  function enable() {
    enabled = true
  }
  
  /**
   * Disable the controller
   */
  function disable() {
    enabled = false
    exitPointerLock()
    // Reset keys
    Object.keys(keys).forEach(k => keys[k] = false)
  }
  
  /**
   * Initialize event listeners
   */
  function init() {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    
    if (canvas) {
      canvas.addEventListener('click', onCanvasClick)
    }
  }
  
  /**
   * Cleanup event listeners
   */
  function dispose() {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('pointerlockchange', onPointerLockChange)
    
    if (canvas) {
      canvas.removeEventListener('click', onCanvasClick)
    }
    
    exitPointerLock()
  }
  
  // Initialize on creation
  init()
  
  return {
    update,
    getState,
    getCamera,
    setPosition,
    setRotation,
    setOnInteract,
    setOnReturnToForest,
    enable,
    disable,
    requestPointerLock,
    exitPointerLock,
    dispose
  }
}
