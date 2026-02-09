/**
 * AudioEngine.js - Web Audio API wrapper for audio playback and analysis
 * 
 * Provides audio playback with real-time frequency analysis for visualizations.
 */

export function createAudioEngine({ src }) {
  let audioContext = null
  let audioElement = null
  let analyser = null
  let sourceNode = null
  let dataArray = null
  let isInitialized = false

  const state = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    error: null
  }

  /**
   * Initialize the audio engine
   */
  async function init() {
    if (isInitialized) return

    try {
      // Create audio context
      audioContext = new (window.AudioContext || window.webkitAudioContext)()

      // Create audio element
      audioElement = new Audio()
      audioElement.crossOrigin = 'anonymous'
      audioElement.src = src

      // Wait for audio to be loadable
      await new Promise((resolve, reject) => {
        audioElement.addEventListener('canplaythrough', resolve, { once: true })
        audioElement.addEventListener('error', (e) => {
          reject(new Error(`Failed to load audio: ${src}`))
        }, { once: true })
        audioElement.load()
      })

      // Create analyser
      analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.8

      // Connect audio element to analyser
      sourceNode = audioContext.createMediaElementSource(audioElement)
      sourceNode.connect(analyser)
      analyser.connect(audioContext.destination)

      // Create data array for frequency data
      dataArray = new Uint8Array(analyser.frequencyBinCount)

      state.duration = audioElement.duration

      // Update state on time update
      audioElement.addEventListener('timeupdate', () => {
        state.currentTime = audioElement.currentTime
      })

      audioElement.addEventListener('ended', () => {
        state.isPlaying = false
      })

      isInitialized = true
    } catch (err) {
      state.error = err.message
      console.error('AudioEngine init error:', err)
    }
  }

  /**
   * Start playback
   */
  async function play() {
    if (!isInitialized) await init()
    if (!audioElement) return

    try {
      // Resume audio context if suspended
      if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume()
      }

      await audioElement.play()
      state.isPlaying = true
    } catch (err) {
      state.error = err.message
      console.error('AudioEngine play error:', err)
    }
  }

  /**
   * Pause playback
   */
  function pause() {
    if (audioElement) {
      audioElement.pause()
      state.isPlaying = false
    }
  }

  /**
   * Toggle play/pause
   */
  async function toggle() {
    if (state.isPlaying) {
      pause()
    } else {
      await play()
    }
  }

  /**
   * Seek to a specific time
   */
  function seek(time) {
    if (audioElement) {
      audioElement.currentTime = Math.max(0, Math.min(time, state.duration))
      state.currentTime = audioElement.currentTime
    }
  }

  /**
   * Get frequency data for visualization
   * Returns normalized values 0-1 for bass, mid, high, and rms
   */
  function getFrequencyData() {
    if (!analyser || !dataArray) {
      return { bass: 0, mid: 0, high: 0, rms: 0, raw: null }
    }

    analyser.getByteFrequencyData(dataArray)

    const binCount = dataArray.length
    const bassEnd = Math.floor(binCount * 0.1)
    const midEnd = Math.floor(binCount * 0.5)

    let bassSum = 0
    let midSum = 0
    let highSum = 0
    let totalSum = 0

    for (let i = 0; i < binCount; i++) {
      const value = dataArray[i]
      totalSum += value * value

      if (i < bassEnd) {
        bassSum += value
      } else if (i < midEnd) {
        midSum += value
      } else {
        highSum += value
      }
    }

    const bass = bassSum / (bassEnd * 255)
    const mid = midSum / ((midEnd - bassEnd) * 255)
    const high = highSum / ((binCount - midEnd) * 255)
    const rms = Math.sqrt(totalSum / binCount) / 255

    return { bass, mid, high, rms, raw: dataArray }
  }

  /**
   * Get current time
   */
  function getCurrentTime() {
    return audioElement ? audioElement.currentTime : 0
  }

  /**
   * Get duration
   */
  function getDuration() {
    return audioElement ? audioElement.duration : 0
  }

  /**
   * Cleanup
   */
  function dispose() {
    if (audioElement) {
      audioElement.pause()
      audioElement.src = ''
    }
    if (audioContext) {
      audioContext.close()
    }
  }

  return {
    state,
    init,
    play,
    pause,
    toggle,
    seek,
    getFrequencyData,
    getCurrentTime,
    getDuration,
    dispose
  }
}
