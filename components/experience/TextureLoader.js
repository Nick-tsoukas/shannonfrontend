/**
 * TextureLoader.js - Load images into WebGPU textures
 * 
 * Handles fetching images and creating GPU textures for the gallery.
 */

/**
 * Load a single image as a WebGPU texture
 */
export async function loadTexture(device, url) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status}`)
    }
    
    const blob = await response.blob()
    const imageBitmap = await createImageBitmap(blob)
    
    const texture = device.createTexture({
      size: [imageBitmap.width, imageBitmap.height, 1],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | 
             GPUTextureUsage.COPY_DST | 
             GPUTextureUsage.RENDER_ATTACHMENT
    })
    
    device.queue.copyExternalImageToTexture(
      { source: imageBitmap },
      { texture },
      [imageBitmap.width, imageBitmap.height]
    )
    
    imageBitmap.close()
    
    return {
      texture,
      width: imageBitmap.width,
      height: imageBitmap.height,
      success: true
    }
  } catch (err) {
    console.warn(`Failed to load texture: ${url}`, err)
    return {
      texture: null,
      width: 0,
      height: 0,
      success: false,
      error: err.message
    }
  }
}

/**
 * Create a placeholder gradient texture
 */
export function createPlaceholderTexture(device, width = 256, height = 256) {
  const texture = device.createTexture({
    size: [width, height, 1],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | 
           GPUTextureUsage.COPY_DST
  })
  
  // Create gradient data
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const u = x / width
      const v = y / height
      
      // Purple to green gradient
      data[i + 0] = Math.floor((0.4 + u * 0.3) * 255) // R
      data[i + 1] = Math.floor((0.1 + v * 0.4) * 255) // G
      data[i + 2] = Math.floor((0.6 + u * 0.2) * 255) // B
      data[i + 3] = 255 // A
    }
  }
  
  device.queue.writeTexture(
    { texture },
    data,
    { bytesPerRow: width * 4 },
    [width, height]
  )
  
  return texture
}

/**
 * Load multiple gallery images from a data array
 * @param {GPUDevice} device - WebGPU device
 * @param {Array} galleryData - Array of { image: '/path/to/image.jpg', ... }
 */
export async function loadGalleryTextures(device, galleryData) {
  const textures = []
  const errors = []
  
  // Load images from gallery data
  for (let i = 0; i < galleryData.length; i++) {
    const item = galleryData[i]
    const url = item.image
    const result = await loadTexture(device, url)
    
    if (result.success) {
      textures.push({
        texture: result.texture,
        width: result.width,
        height: result.height,
        index: i,
        id: item.id
      })
    } else {
      errors.push({ url, error: result.error, index: i })
      // Create placeholder for failed image
      textures.push({
        texture: createPlaceholderTexture(device),
        width: 256,
        height: 256,
        index: i,
        id: item.id,
        isPlaceholder: true
      })
    }
  }
  
  return {
    textures,
    errors,
    textureCount: textures.length,
    hasErrors: errors.length > 0
  }
}

/**
 * Load gallery textures from legacy format (basePath + count)
 * @deprecated Use loadGalleryTextures with galleryData instead
 */
export async function loadGalleryTexturesLegacy(device, basePath = '/gallery/earth/', count = 6) {
  const knownImages = [
    'benjamin-voros-phIFdC6lA4E-unsplash.jpg',
    'kalen-emsley-Bkci_8qcdvQ-unsplash.jpg',
    'kazuend-19SC2oaVZW0-unsplash.jpg',
    'mads-schmidt-rasmussen-xfngap_DToE-unsplash.jpg',
    'pietro-de-grandi-Q5dMq3cKqec-unsplash.jpg',
    'sebastian-unrau-sp-p7uuT0tw-unsplash.jpg'
  ]
  
  const galleryData = knownImages.slice(0, count).map((filename, i) => ({
    id: `legacy-${i}`,
    image: `${basePath}${filename}`
  }))
  
  return loadGalleryTextures(device, galleryData)
}

/**
 * Create a sampler for gallery textures
 */
export function createGallerySampler(device) {
  return device.createSampler({
    magFilter: 'linear',
    minFilter: 'linear',
    mipmapFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge'
  })
}
