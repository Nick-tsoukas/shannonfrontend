/**
 * EnergyMapper.js - Smooth energy state management
 * 
 * Smooths raw frequency data for more pleasing visualizations.
 */

export function createEnergyState(smoothing = 0.15) {
  let bass = 0
  let mid = 0
  let high = 0
  let rms = 0

  /**
   * Update energy values with smoothing
   */
  function update(raw) {
    if (!raw) return get()

    // Exponential smoothing
    bass = bass + (raw.bass - bass) * smoothing
    mid = mid + (raw.mid - mid) * smoothing
    high = high + (raw.high - high) * smoothing
    rms = rms + (raw.rms - rms) * smoothing

    return get()
  }

  /**
   * Get current smoothed energy values
   */
  function get() {
    return { bass, mid, high, rms }
  }

  /**
   * Reset all values
   */
  function reset() {
    bass = 0
    mid = 0
    high = 0
    rms = 0
  }

  return {
    update,
    get,
    reset
  }
}
