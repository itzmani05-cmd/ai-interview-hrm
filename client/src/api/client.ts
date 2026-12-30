import axios from 'axios'

// The server address: API_URL (vite.config.ts lets it through), or the older name VITE_API_BASE_URL.
const configuredUrl: string | undefined = import.meta.env.API_URL || import.meta.env.VITE_API_BASE_URL

export const API_BASE_URL = (configuredUrl || 'http://localhost:8000').replace(/\/+$/, '')

const client = axios.create({
  baseURL: API_BASE_URL,
})

client.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('bigwigs_session_token')
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (error.code === 'ERR_NETWORK') return 'Unable to reach the server. Please check your connection and try again.'
  }
  return fallback
}

export default client
