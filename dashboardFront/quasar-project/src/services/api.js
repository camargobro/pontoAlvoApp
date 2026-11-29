import { clearSession, getToken } from './auth'

const API_URL = import.meta.env.VITE_API_URL?.trim()

if (!API_URL) {
  throw new Error('VITE_API_URL não configurada. Defina a URL da API para este ambiente.')
}

export function apiUrl (path) {
  return `${API_URL}${path}`
}

export async function mensagemErroResposta (response, fallback) {
  let corpo = null
  try {
    corpo = await response.clone().json()
  } catch {
    // Respostas não JSON ainda devem exibir o status HTTP.
  }

  return corpo?.error || corpo?.erro || corpo?.message ||
    `${fallback} (HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}).`
}

export async function apiFetch (path, options = {}) {
  const headers = new Headers(options.headers || {})
  const token = getToken()

  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(apiUrl(path), { ...options, headers })

  if (response.status === 401 && token) {
    clearSession()
    window.dispatchEvent(new Event('auth-expired'))
  }

  return response
}