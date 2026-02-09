/* ============================================
   MORPH THEME CLIENT PLUGIN
   Initializes the morph engine on client-side
   ============================================ */

import '~/assets/css/morph-theme.css'
import { useMorphTheme } from '~/composables/useMorphTheme'

export default defineNuxtPlugin(() => {
  const { init } = useMorphTheme()
  
  // Initialize the morph engine
  init()
})
