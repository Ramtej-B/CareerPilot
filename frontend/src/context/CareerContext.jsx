import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import {
  API_BASE_URL,
  adaptRoadmap,
  checkBackendHealth,
  extractApiError,
  fetchRagStatus,
  fetchRoadmapDetails,
  generateCareerPlan,
  generateSkillAssessment,
  ingestRagDocument,
  listSavedRoadmaps,
  parseSkillsInput,
  queryRagKnowledge,
  sendMentorMessage,
  submitSkillAssessment,
  toggleRoadmapTask,
} from '../services/api'

const CareerContext = createContext(null)

const DEFAULT_TARGET_DATE = (() => {
  const dt = new Date()
  dt.setDate(dt.getDate() + 30)
  return dt.toISOString().slice(0, 10)
})()

const INITIAL_FORM_VALUES = {
  careerGoal: '',
  educationLevel: '',
  educationalBackground: '',
  skillsInput: '',
  proficiencyLevel: 'beginner',
  workExperience: '',
  targetCountry: '',
  preferredIndustry: '',
  desiredSpecialization: '',
  studyHours: '2',
  duration: '30',
  targetCompletionDate: DEFAULT_TARGET_DATE,
  learningBudget: '',
  preferredLanguage: 'English',
  learningStyle: 'Balanced',
  availableResources: '',
  careerObjective: 'employment',
  ragEngine: 'chromadb',
}

export function CareerProvider({ children }) {
  const { isAuthenticated } = useAuth()
  const [formValues, setFormValues] = useState(INITIAL_FORM_VALUES)
  const [planResult, setPlanResult] = useState(null)
  const [savedRoadmaps, setSavedRoadmaps] = useState([])
  const [versions, setVersions] = useState([])
  const [assessmentAttempts, setAssessmentAttempts] = useState([])
  const [mentorMessages, setMentorMessages] = useState([])
  const [ragStatus, setRagStatus] = useState(null)
  const [lastAdaptationNotice, setLastAdaptationNotice] = useState('')

  const [isGenerating, setIsGenerating] = useState(false)
  const [isMutating, setIsMutating] = useState(false)
  const [generationError, setGenerationError] = useState('')

  const [backendStatus, setBackendStatus] = useState({
    state: 'checking',
    message: 'Checking backend connection...',
    details: null,
    lastChecked: null,
    apiUrl: API_BASE_URL,
  })

  const refreshSavedRoadmaps = useCallback(async () => {
    try {
      const data = await listSavedRoadmaps()
      if (Array.isArray(data?.roadmaps)) {
        setSavedRoadmaps(data.roadmaps)
      }
    } catch {
      // Non-fatal if backend is offline
    }
  }, [])

  const refreshRagStatus = useCallback(async () => {
    try {
      const data = await fetchRagStatus()
      setRagStatus(data)
    } catch {
      // Non-fatal if backend is offline
    }
  }, [])

  const runHealthProbe = useCallback(async () => {
    try {
      const data = await checkBackendHealth()
      const isHealthy = data?.status === 'healthy' || data?.status === 'ok'
      setBackendStatus({
        state: isHealthy ? 'connected' : 'offline',
        message: isHealthy
          ? 'Flask + LangGraph API online'
          : `Unexpected health status: ${data?.status || 'unknown'}`,
        details: data,
        lastChecked: new Date().toISOString(),
        apiUrl: API_BASE_URL,
      })
      if (isHealthy && isAuthenticated) {
        refreshSavedRoadmaps()
      }
    } catch (error) {
      setBackendStatus({
        state: 'offline',
        message: extractApiError(error, 'Backend unreachable'),
        details: null,
        lastChecked: new Date().toISOString(),
        apiUrl: API_BASE_URL,
      })
    }
  }, [isAuthenticated, refreshSavedRoadmaps])

  useEffect(() => {
    if (isAuthenticated) {
      refreshSavedRoadmaps()
    } else {
      setPlanResult(null)
      setSavedRoadmaps([])
      setVersions([])
      setAssessmentAttempts([])
      setMentorMessages([])
      setRagStatus(null)
      setGenerationError('')
    }
  }, [isAuthenticated, refreshSavedRoadmaps])

  const refreshHealth = useCallback(async () => {
    setBackendStatus((prev) => ({
      ...prev,
      state: 'checking',
      message: 'Checking backend connection...',
    }))
    await runHealthProbe()
  }, [runHealthProbe])

  useEffect(() => {
    let isMounted = true
    const run = async () => {
      if (!isMounted) return
      await runHealthProbe()
    }
    run()
    const intervalId = setInterval(run, 30000)
    return () => {
      isMounted = false
      clearInterval(intervalId)
    }
  }, [runHealthProbe])

  const hydrateRoadmap = useCallback((roadmapObj, extra = {}) => {
    if (!roadmapObj) return
    setPlanResult({
      ...roadmapObj,
      plan: roadmapObj.markdown_plan || roadmapObj.plan || '',
      study_hours: roadmapObj.user_profile?.study_hours ?? roadmapObj.study_hours,
      duration: roadmapObj.user_profile?.duration ?? roadmapObj.duration,
      skills: roadmapObj.user_profile?.skills ?? roadmapObj.skills ?? [],
      generatedAt: roadmapObj.updated_at || roadmapObj.created_at,
    })
    if (Array.isArray(extra.versions)) setVersions(extra.versions)
    if (Array.isArray(extra.assessment_attempts)) {
      setAssessmentAttempts(extra.assessment_attempts)
    }
    if (Array.isArray(extra.mentor_messages)) {
      setMentorMessages(extra.mentor_messages)
    }
  }, [])

  const loadRoadmapById = useCallback(
    async (roadmapId) => {
      setGenerationError('')
      setIsMutating(true)
      try {
        const data = await fetchRoadmapDetails(roadmapId)
        hydrateRoadmap(data.roadmap, {
          versions: data.versions || [],
          assessment_attempts: data.assessment_attempts || [],
          mentor_messages: data.mentor_messages || [],
        })
        return data.roadmap
      } catch (error) {
        setGenerationError(extractApiError(error, 'Failed to load saved roadmap.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [hydrateRoadmap]
  )

  const submitCareerPlan = useCallback(
    async (values) => {
      setFormValues(values)
      setGenerationError('')
      setLastAdaptationNotice('')
      setIsGenerating(true)

      const skills = parseSkillsInput(values.skillsInput)
      const payload = {
        career_goal: values.careerGoal.trim(),
        education_level: values.educationLevel.trim(),
        educational_background: values.educationalBackground.trim(),
        skills,
        proficiency_level: values.proficiencyLevel || 'beginner',
        work_experience: values.workExperience.trim(),
        target_country: values.targetCountry.trim(),
        preferred_industry: values.preferredIndustry.trim(),
        desired_specialization: values.desiredSpecialization.trim(),
        study_hours: Number(values.studyHours),
        duration: Number(values.duration),
        target_completion_date: values.targetCompletionDate || null,
        learning_budget: values.learningBudget.trim(),
        preferred_language: values.preferredLanguage.trim() || 'English',
        learning_style: values.learningStyle || 'Balanced',
        available_resources: values.availableResources.trim(),
        career_objective: values.careerObjective || 'employment',
        rag_engine: values.ragEngine || 'chromadb',
      }

      try {
        const data = await generateCareerPlan(payload)
        const roadmap = data?.roadmap
        if (roadmap) {
          hydrateRoadmap(roadmap, {
            versions: [
              {
                version: roadmap.version || 1,
                adaptation_reason: 'Initial universal AI roadmap generated',
                created_at: roadmap.created_at,
                career_goal: roadmap.career_goal,
                readiness_score: roadmap.readiness_metrics?.preparation_readiness_score || 0,
              },
            ],
            assessment_attempts: [],
            mentor_messages: [],
          })
          refreshSavedRoadmaps()
          return roadmap
        }

        if (!data || typeof data.plan !== 'string' || !data.plan.trim()) {
          throw new Error('The backend returned an empty career plan.')
        }

        const fallbackResult = {
          status: data.status || 'success',
          career_goal: data.career_goal || payload.career_goal,
          plan: data.plan,
          finish_reason: data.finish_reason || 'stop',
          skills: payload.skills,
          study_hours: payload.study_hours,
          duration: payload.duration,
          generatedAt: new Date().toISOString(),
        }
        setPlanResult(fallbackResult)
        return fallbackResult
      } catch (error) {
        const message = extractApiError(
          error,
          'Failed to generate your career roadmap. Please try again.'
        )
        setGenerationError(message)
        return null
      } finally {
        setIsGenerating(false)
      }
    },
    [hydrateRoadmap, refreshSavedRoadmaps]
  )

  const handleToggleTask = useCallback(
    async (taskId, completed) => {
      if (!planResult?.roadmap_id) return null
      setIsMutating(true)
      setGenerationError('')
      try {
        const data = await toggleRoadmapTask(planResult.roadmap_id, taskId, completed)
        hydrateRoadmap(data.roadmap, { versions: data.versions })
        if (data.adaptation_reason) setLastAdaptationNotice(data.adaptation_reason)
        refreshSavedRoadmaps()
        return data
      } catch (error) {
        setGenerationError(extractApiError(error, 'Failed to update task progress.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [hydrateRoadmap, planResult?.roadmap_id, refreshSavedRoadmaps]
  )

  const handleGenerateAssessment = useCallback(
    async (skillId, assessmentType = 'quiz') => {
      if (!planResult?.roadmap_id) return null
      setIsMutating(true)
      setGenerationError('')
      try {
        const data = await generateSkillAssessment(
          planResult.roadmap_id,
          skillId,
          assessmentType
        )
        hydrateRoadmap(data.roadmap)
        return data.assessment
      } catch (error) {
        setGenerationError(extractApiError(error, 'Failed to generate assessment.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [hydrateRoadmap, planResult?.roadmap_id]
  )

  const handleSubmitAssessment = useCallback(
    async (payload) => {
      if (!planResult?.roadmap_id) return null
      setIsMutating(true)
      setGenerationError('')
      try {
        const data = await submitSkillAssessment(planResult.roadmap_id, payload)
        hydrateRoadmap(data.roadmap, {
          versions: data.versions,
          assessment_attempts: data.assessment_attempts,
        })
        if (data.adaptation_reason) setLastAdaptationNotice(data.adaptation_reason)
        refreshSavedRoadmaps()
        return data
      } catch (error) {
        setGenerationError(extractApiError(error, 'Failed to submit assessment.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [hydrateRoadmap, planResult?.roadmap_id, refreshSavedRoadmaps]
  )

  const handleAdaptRoadmap = useCallback(
    async (payload) => {
      if (!planResult?.roadmap_id) return null
      setIsMutating(true)
      setGenerationError('')
      try {
        const data = await adaptRoadmap(planResult.roadmap_id, payload)
        hydrateRoadmap(data.roadmap, { versions: data.versions })
        if (data.adaptation_reason) setLastAdaptationNotice(data.adaptation_reason)
        refreshSavedRoadmaps()
        return data
      } catch (error) {
        setGenerationError(extractApiError(error, 'Failed to adapt roadmap.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [hydrateRoadmap, planResult?.roadmap_id, refreshSavedRoadmaps]
  )

  const handleSendMentorMessage = useCallback(
    async (message) => {
      if (!planResult?.roadmap_id) return null
      setIsMutating(true)
      setGenerationError('')
      try {
        const data = await sendMentorMessage(planResult.roadmap_id, message)
        hydrateRoadmap(data.roadmap, {
          mentor_messages: data.messages,
        })
        if (data.adaptation?.reason) {
          setLastAdaptationNotice(data.adaptation.reason)
        }
        return data
      } catch (error) {
        setGenerationError(extractApiError(error, 'AI Mentor request failed.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    [hydrateRoadmap, planResult?.roadmap_id]
  )

  const handleIngestRagDocument = useCallback(
    async (docPayload) => {
      setIsMutating(true)
      try {
        const data = await ingestRagDocument(docPayload)
        if (data.rag_status) setRagStatus(data.rag_status)
        return data
      } catch (error) {
        setGenerationError(extractApiError(error, 'Failed to index document into RAG.'))
        return null
      } finally {
        setIsMutating(false)
      }
    },
    []
  )

  const handleQueryRag = useCallback(async (query, engine = 'chromadb', topK = 4) => {
    try {
      return await queryRagKnowledge(query, engine, topK)
    } catch (error) {
      setGenerationError(extractApiError(error, 'RAG query failed.'))
      return null
    }
  }, [])

  const clearPlan = useCallback(() => {
    setPlanResult(null)
    setVersions([])
    setAssessmentAttempts([])
    setMentorMessages([])
    setLastAdaptationNotice('')
    setGenerationError('')
  }, [])

  const value = {
    formValues,
    setFormValues,
    planResult,
    savedRoadmaps,
    versions,
    assessmentAttempts,
    mentorMessages,
    ragStatus,
    lastAdaptationNotice,
    setLastAdaptationNotice,
    isGenerating,
    isMutating,
    generationError,
    setGenerationError,
    backendStatus,
    refreshHealth,
    refreshSavedRoadmaps,
    refreshRagStatus,
    loadRoadmapById,
    submitCareerPlan,
    handleToggleTask,
    handleGenerateAssessment,
    handleSubmitAssessment,
    handleAdaptRoadmap,
    handleSendMentorMessage,
    handleIngestRagDocument,
    handleQueryRag,
    clearPlan,
  }

  return <CareerContext.Provider value={value}>{children}</CareerContext.Provider>
}

export function useCareer() {
  const context = useContext(CareerContext)
  if (!context) {
    throw new Error('useCareer must be used within a CareerProvider')
  }
  return context
}
