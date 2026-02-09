export function useMediaUrl(input) {
  const config = useRuntimeConfig()
  const strapiUrl = config.public.strapiUrl

  if (!input) {
    return ''
  }

  if (typeof input === 'string') {
    if (input.startsWith('http')) {
      return input
    }
    if (input.startsWith('/')) {
      return input
    }
    return ''
  }

  const url = input?.data?.attributes?.url || input?.url
  if (!url) {
    return ''
  }

  if (url.startsWith('http')) {
    return url
  }

  return `${strapiUrl}${url}`
}
