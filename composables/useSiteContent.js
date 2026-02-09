import { strapiFetch } from '~/utils/strapi'

/**
 * Site content composable - scaffold for Strapi integration.
 * 
 * This is where we'll add Strapi endpoints and data normalization
 * once the backend is connected. For now, all methods return null
 * when Strapi is disabled or unavailable.
 */
export function useSiteContent() {
  const config = useRuntimeConfig()

  async function getHome() {
    if (!config.public.strapiEnabled) {
      return null
    }

    try {
      const response = await strapiFetch('/api/home', { query: { populate: '*' } })
      return response?.data || null
    } catch (e) {
      console.warn('Failed to fetch home content:', e.message)
      return null
    }
  }

  return {
    getHome
  }
}
