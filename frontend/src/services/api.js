import axios from 'axios'

const rawBaseUrl = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://127.0.0.1:5000')
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

const TOKEN_STORAGE_KEY = 'careerpilot_auth_token'
const USER_STORAGE_KEY = 'careerpilot_auth_user'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setStoredAuth(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token)
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredAuth() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000,
})

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url = error?.config?.url || ''
    const isAuthEndpoint = url.includes('/api/auth/login') || url.includes('/api/auth/register')
    if (status === 401 && !isAuthEndpoint) {
      const code = error?.response?.data?.error_code || 'auth_required'
      const message =
        error?.response?.data?.error ||
        (code === 'token_expired'
          ? 'Your session has expired. Please sign in again.'
          : 'Authentication required. Please sign in to continue.')
      clearStoredAuth()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('careerpilot:auth-expired', {
            detail: { code, message },
          })
        )
      }
    }
    return Promise.reject(error)
  }
)

export function extractApiError(error, fallbackMessage) {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'The request timed out while waiting for the AI agents. Please try again.'
    }

    if (!error.response) {
      const target = API_BASE_URL || window.location.origin
      return `Unable to reach the CareerPilot backend at ${target}. Make sure the Flask server is running.`
    }

    const { status, data } = error.response
    const errorCode = data?.error_code
    const serverMessage =
      data?.error ||
      data?.message ||
      (Array.isArray(data?.errors) ? data.errors.join(', ') : null)

    if (status === 401 || status === 403) {
      if (errorCode === 'token_expired') {
        return serverMessage || 'Your session has expired. Please sign in again.'
      }
      if (errorCode === 'invalid_credentials') {
        return serverMessage || 'Invalid username or password.'
      }
      return serverMessage || 'Authentication required. Please sign in to continue.'
    }

    if (status === 429) {
      if (errorCode === 'groq_rate_limit') {
        return serverMessage || 'Groq AI rate limit reached. Please wait a moment and try again.'
      }
      const retry = data?.retry_after_seconds
      return retry
        ? `API rate limit exceeded. Please wait ${retry} seconds and try again.`
        : serverMessage || 'Too many requests. Please slow down and try again.'
    }

    if (serverMessage) {
      return serverMessage
    }

    if (status === 404) {
      return 'Requested resource or endpoint was not found on the backend (404).'
    }
    if (status === 400 || status === 422) {
      return 'Invalid request payload. Please verify your career planning inputs.'
    }
    if (status >= 500) {
      return `Backend server error (${status}). Please check the Flask server logs.`
    }

    return `Request failed with status ${status}.`
  }

  return error?.message || fallbackMessage
}

export async function loginUser(username, password) {
  const response = await apiClient.post('/api/auth/login', { username, password })
  return response.data
}

export async function registerUser(username, password) {
  const response = await apiClient.post('/api/auth/register', { username, password })
  return response.data
}

export async function fetchCurrentUser() {
  const response = await apiClient.get('/api/auth/me')
  return response.data
}

export async function logoutUser() {
  try {
    await apiClient.post('/api/auth/logout')
  } catch {
    // Best-effort server logout
  } finally {
    clearStoredAuth()
  }
}

export function parseSkillsInput(skillsInput) {
  if (typeof skillsInput !== 'string') return []
  const seen = new Set()
  const result = []

  for (const rawSkill of skillsInput.split(',')) {
    const trimmed = rawSkill.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      result.push(trimmed)
    }
  }

  return result
}

export async function checkBackendHealth() {
  const response = await apiClient.get('/api/health', { timeout: 25000 })
  return response.data
}

export async function generateCareerPlan(payload) {
  const response = await apiClient.post('/api/generate-plan', payload)
  return response.data
}

export async function listSavedRoadmaps() {
  const response = await apiClient.get('/api/roadmaps')
  return response.data
}

export async function fetchRoadmapDetails(roadmapId) {
  const response = await apiClient.get(`/api/roadmaps/${roadmapId}`)
  return response.data
}

export async function toggleRoadmapTask(roadmapId, taskId, completed) {
  const response = await apiClient.post(
    `/api/roadmaps/${roadmapId}/tasks/${taskId}/toggle`,
    { completed }
  )
  return response.data
}

export async function generateSkillAssessment(
  roadmapId,
  skillId,
  assessmentType = 'quiz'
) {
  const response = await apiClient.post(
    `/api/roadmaps/${roadmapId}/assessments/generate`,
    { skill_id: skillId, assessment_type: assessmentType }
  )
  return response.data
}

export async function submitSkillAssessment(roadmapId, payload) {
  const response = await apiClient.post(
    `/api/roadmaps/${roadmapId}/assessments/submit`,
    payload
  )
  return response.data
}

export async function adaptRoadmap(roadmapId, payload) {
  const response = await apiClient.post(`/api/roadmaps/${roadmapId}/adapt`, payload)
  return response.data
}

export async function sendMentorMessage(roadmapId, message) {
  const response = await apiClient.post(`/api/roadmaps/${roadmapId}/mentor`, {
    message,
  })
  return response.data
}

export async function fetchRagStatus() {
  const response = await apiClient.get('/api/rag/status')
  return response.data
}

export async function ingestRagDocument(payload) {
  const response = await apiClient.post('/api/rag/ingest', payload)
  return response.data
}

export async function queryRagKnowledge(query, engine = 'chromadb', topK = 4) {
  const response = await apiClient.post('/api/rag/query', {
    query,
    engine,
    top_k: topK,
  })
  return response.data
}

export default apiClient
