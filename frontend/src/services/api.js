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
      return 'This is taking longer than expected. Please try again in a moment.'
    }

    if (!error.response) {
      return 'CareerPilot is temporarily unavailable. Please try again shortly.'
    }

    const { status, data } = error.response
    const errorCode = data?.error_code
    const serverMessage =
      data?.error ||
      data?.message ||
      (Array.isArray(data?.errors) ? data.errors.join(', ') : null)

    if (status === 401 || status === 403) {
      if (errorCode === 'token_expired') {
        return 'Your session has expired. Please sign in again.'
      }
      if (errorCode === 'invalid_credentials') {
        return 'Invalid username or password. Please check and try again.'
      }
      return serverMessage || 'Please sign in to continue.'
    }

    if (status === 429) {
      const retry = data?.retry_after_seconds
      return retry
        ? `We are handling a lot of requests right now. Please wait ${retry} seconds and try again.`
        : 'Too many requests right now. Please pause briefly and try again.'
    }

    if (status === 404) {
      return 'We could not find what you were looking for. Please refresh and try again.'
    }
    if (status === 400 || status === 422) {
      return serverMessage || 'Please check your details and try again.'
    }
    if (status >= 500) {
      return 'CareerPilot is temporarily unavailable. Please try again shortly.'
    }

    return serverMessage || fallbackMessage || 'Something went wrong. Please try again.'
  }

  return error?.message || fallbackMessage || 'Something went wrong. Please try again.'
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

export async function queryRagKnowledge(query, engine = 'hybrid', topK = 5, context = {}) {
  const response = await apiClient.post('/api/rag/query', {
    query,
    engine,
    top_k: topK,
    ...context,
  })
  return response.data
}

export default apiClient
