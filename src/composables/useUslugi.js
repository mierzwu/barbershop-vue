import { ref } from 'vue'
import { apiUrl } from '../config/api.js'

// Module-level cache – shared across all component instances
const uslugi = ref([])
const loading = ref(false)
const error = ref('')

export function useUslugi() {
  async function fetchUslugi() {
    loading.value = true
    error.value = ''
    try {
      const res = await fetch(apiUrl('/api/uslugi'))
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      uslugi.value = await res.json()
    } catch (err) {
      error.value = 'Nie udało się załadować usług.'
      throw err
    } finally {
      loading.value = false
    }
  }

  return { uslugi, loading, error, fetchUslugi }
}
