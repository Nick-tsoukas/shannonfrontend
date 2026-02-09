/**
 * vec3.js - Minimal 3D vector math utilities
 */

export function create(x = 0, y = 0, z = 0) {
  return { x, y, z }
}

export function add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

export function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

export function scale(v, s) {
  return { x: v.x * s, y: v.y * s, z: v.z * s }
}

export function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

export function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  }
}

export function length(v) {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
}

export function normalize(v) {
  const len = length(v)
  if (len === 0) return { x: 0, y: 0, z: 0 }
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

export function distance(a, b) {
  return length(sub(a, b))
}

export function lerp(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t
  }
}

export function negate(v) {
  return { x: -v.x, y: -v.y, z: -v.z }
}

export function clone(v) {
  return { x: v.x, y: v.y, z: v.z }
}

export function toArray(v) {
  return [v.x, v.y, v.z]
}

export function fromArray(arr) {
  return { x: arr[0] || 0, y: arr[1] || 0, z: arr[2] || 0 }
}

/**
 * Get forward direction from yaw and pitch (right-handed, -Z forward)
 */
export function forwardFromYawPitch(yaw, pitch) {
  const cosPitch = Math.cos(pitch)
  return {
    x: -Math.sin(yaw) * cosPitch,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cosPitch
  }
}

/**
 * Get right direction from yaw (right-handed)
 */
export function rightFromYaw(yaw) {
  return {
    x: Math.cos(yaw),
    y: 0,
    z: -Math.sin(yaw)
  }
}
