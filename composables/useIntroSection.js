import { ref } from 'vue'

const showIntroShader = ref(true)

export function useIntroSection() {
  function toggleIntroShader() {
    showIntroShader.value = !showIntroShader.value
  }

  return {
    showIntroShader,
    toggleIntroShader
  }
}
