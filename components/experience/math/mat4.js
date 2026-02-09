/**
 * mat4.js - Minimal 4x4 matrix math utilities
 * 
 * Matrices are stored as Float32Array in column-major order (WebGPU/OpenGL convention)
 * Layout: [m00, m10, m20, m30, m01, m11, m21, m31, m02, m12, m22, m32, m03, m13, m23, m33]
 */

/**
 * Create identity matrix
 */
export function identity() {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ])
}

/**
 * Create a perspective projection matrix (right-handed, clip space Z: 0 to 1 for WebGPU)
 */
export function perspective(fovY, aspect, near, far) {
  const f = 1.0 / Math.tan(fovY / 2)
  const rangeInv = 1.0 / (near - far)
  
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, far * rangeInv, -1,
    0, 0, near * far * rangeInv, 0
  ])
}

/**
 * Create translation matrix
 */
export function translate(x, y, z) {
  return new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    x, y, z, 1
  ])
}

/**
 * Create rotation matrix around Y axis (yaw)
 */
export function rotateY(angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return new Float32Array([
    c, 0, -s, 0,
    0, 1, 0, 0,
    s, 0, c, 0,
    0, 0, 0, 1
  ])
}

/**
 * Create rotation matrix around X axis (pitch)
 */
export function rotateX(angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return new Float32Array([
    1, 0, 0, 0,
    0, c, s, 0,
    0, -s, c, 0,
    0, 0, 0, 1
  ])
}

/**
 * Create rotation matrix around Z axis (roll)
 */
export function rotateZ(angle) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return new Float32Array([
    c, s, 0, 0,
    -s, c, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ])
}

/**
 * Create scale matrix
 */
export function scale(x, y, z) {
  return new Float32Array([
    x, 0, 0, 0,
    0, y, 0, 0,
    0, 0, z, 0,
    0, 0, 0, 1
  ])
}

/**
 * Multiply two 4x4 matrices: result = a * b
 */
export function multiply(a, b) {
  const result = new Float32Array(16)
  
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      let sum = 0
      for (let k = 0; k < 4; k++) {
        sum += a[row + k * 4] * b[k + col * 4]
      }
      result[row + col * 4] = sum
    }
  }
  
  return result
}

/**
 * Multiply multiple matrices in order: m1 * m2 * m3 * ...
 */
export function multiplyAll(...matrices) {
  if (matrices.length === 0) return identity()
  let result = matrices[0]
  for (let i = 1; i < matrices.length; i++) {
    result = multiply(result, matrices[i])
  }
  return result
}

/**
 * Create a view matrix from position, yaw, and pitch
 * Right-handed coordinate system: -Z is forward
 */
export function makeViewMatrix(position, yaw, pitch) {
  // Camera rotation: first pitch (X), then yaw (Y)
  const cosPitch = Math.cos(pitch)
  const sinPitch = Math.sin(pitch)
  const cosYaw = Math.cos(yaw)
  const sinYaw = Math.sin(yaw)
  
  // Right vector
  const rx = cosYaw
  const ry = 0
  const rz = -sinYaw
  
  // Up vector (after pitch)
  const ux = sinYaw * sinPitch
  const uy = cosPitch
  const uz = cosYaw * sinPitch
  
  // Forward vector (after pitch and yaw, negated for view matrix)
  const fx = sinYaw * cosPitch
  const fy = -sinPitch
  const fz = cosYaw * cosPitch
  
  // Translation (dot products with negated position)
  const tx = -(rx * position.x + ry * position.y + rz * position.z)
  const ty = -(ux * position.x + uy * position.y + uz * position.z)
  const tz = -(fx * position.x + fy * position.y + fz * position.z)
  
  return new Float32Array([
    rx, ux, fx, 0,
    ry, uy, fy, 0,
    rz, uz, fz, 0,
    tx, ty, tz, 1
  ])
}

/**
 * Create a model matrix from position, rotation (yaw, pitch, roll), and uniform scale
 */
export function makeModelMatrix(position, rotation, uniformScale) {
  const { yaw = 0, pitch = 0, roll = 0 } = rotation || {}
  
  // Combine rotations: roll * pitch * yaw
  const cy = Math.cos(yaw), sy = Math.sin(yaw)
  const cp = Math.cos(pitch), sp = Math.sin(pitch)
  const cr = Math.cos(roll), sr = Math.sin(roll)
  
  // Rotation matrix (ZXY order: roll, pitch, yaw)
  const r00 = cy * cr + sy * sp * sr
  const r01 = cp * sr
  const r02 = -sy * cr + cy * sp * sr
  
  const r10 = -cy * sr + sy * sp * cr
  const r11 = cp * cr
  const r12 = sy * sr + cy * sp * cr
  
  const r20 = sy * cp
  const r21 = -sp
  const r22 = cy * cp
  
  const s = uniformScale || 1
  
  return new Float32Array([
    r00 * s, r01 * s, r02 * s, 0,
    r10 * s, r11 * s, r12 * s, 0,
    r20 * s, r21 * s, r22 * s, 0,
    position.x, position.y, position.z, 1
  ])
}

/**
 * Transform a vec3 by a mat4 (assumes w=1, returns xyz)
 */
export function transformPoint(m, v) {
  const x = m[0] * v.x + m[4] * v.y + m[8] * v.z + m[12]
  const y = m[1] * v.x + m[5] * v.y + m[9] * v.z + m[13]
  const z = m[2] * v.x + m[6] * v.y + m[10] * v.z + m[14]
  const w = m[3] * v.x + m[7] * v.y + m[11] * v.z + m[15]
  
  if (w !== 0 && w !== 1) {
    return { x: x / w, y: y / w, z: z / w }
  }
  return { x, y, z }
}

/**
 * Transform a direction (vec3) by a mat4 (ignores translation)
 */
export function transformDirection(m, v) {
  return {
    x: m[0] * v.x + m[4] * v.y + m[8] * v.z,
    y: m[1] * v.x + m[5] * v.y + m[9] * v.z,
    z: m[2] * v.x + m[6] * v.y + m[10] * v.z
  }
}
