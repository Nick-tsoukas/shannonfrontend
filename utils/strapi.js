export async function strapiFetch(path, { query, method, body, headers } = {}) {
  const config = useRuntimeConfig()
  const baseUrl = config.public.strapiUrl

  let url = `${baseUrl}${path}`

  if (query && typeof query === 'object') {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        params.append(key, String(value))
      }
    }
    const qs = params.toString()
    if (qs) {
      url += `?${qs}`
    }
  }

  const response = await fetch(url, {
    method: method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  })

  if (!response.ok) {
    throw new Error(`Strapi fetch failed: ${response.status} ${response.statusText} at ${path}`)
  }

  return response.json()
}
