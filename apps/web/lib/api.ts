const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'

export type AppUser = { id: string; email: string; name: string | null; role: 'user' | 'admin' }

export type Certification = {
	id: string
	slug: string
	code: string
	title: string
	provider: string
	level: string
	description: string
	active: boolean
}

export type Module = {
	id: string
	certificationId: string
	slug: string
	title: string
	domain: string
	order: number
	estimatedMinutes: number
	mdxPath: string
	summary: string
}

export type Resource = {
	id: string
	moduleId: string
	type: 'video' | 'doc' | 'article' | 'github'
	title: string
	url: string
	order: number
}

export type Enrollment = {
	certId: string
	slug: string
	code: string
	title: string
	provider: string
	level: string
	enrolledAt: string
	targetDate: string | null
	progress: { total: number; done: number }
}

export type Flashcard = {
	id: string
	certificationId: string
	moduleId: string | null
	domain: string
	front: string
	back: string
	order: number
}

export type QuickQuestion = {
	id: string
	moduleId: string
	front: string
	back: string
	order: number
}

export type ExamQuestionOption = { id: string; letter: string; text: string }
export type ExamQuestionPublic = {
	id: string
	domain: string
	question: string
	multipleAnswers: boolean
	options: ExamQuestionOption[]
}
export type StartExamResult = {
	attemptId: string
	mode: 'quick' | 'full' | 'domain'
	certification: { slug: string; code: string; title: string }
	questions: ExamQuestionPublic[]
}
export type DomainBreakdown = Record<string, { total: number; correct: number }>
export type AttemptDetail = {
	attempt: {
		id: string
		mode: 'quick' | 'full' | 'domain'
		questionCount: number
		correctCount: number
		scorePct: number
		durationSec: number
		domainBreakdown: DomainBreakdown
		startedAt: string
		finishedAt: string | null
	}
	certification: { slug: string; code: string; title: string } | null
	modules: Array<{ id: string; slug: string; title: string; domain: string; summary: string }>
	items: Array<{
		questionId: string
		question: string
		domain: string
		explanation: string
		multipleAnswers: boolean
		options: Array<{ letter: string; text: string; correct: boolean }>
		selectedLetters: string[]
		correct: boolean
	}>
}

export type ModulePreview = {
	frontmatter: Record<string, any>
	body: string
	bodyChars: number
	bodyLines: number
	issues: string[]
}

export class ApiError extends Error {
	constructor(public status: number, message: string) {
		super(message)
	}
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
	const res = await fetch(`${API_URL}${path}`, {
		credentials: 'include',
		headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
		...init,
	})
	if (!res.ok) {
		let message = `Erro ${res.status}`
		try {
			const body = await res.json()
			if (body?.error) message = body.error
		} catch {}
		// Mensagens amigáveis para casos comuns
		if (res.status === 401 && /credenciais/i.test(message) === false && /unauth/i.test(message)) {
			message = 'Sessão expirada. Entre novamente.'
		}
		throw new ApiError(res.status, message)
	}
	if (res.status === 204) return undefined as T
	return (await res.json()) as T
}

export const api = {
	me: () => request<{ user: AppUser }>('/auth/me'),
	login: (email: string, password: string) =>
		request<{ user: AppUser }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
	register: (email: string, password: string, name?: string) =>
		request<{ user: AppUser }>('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, name }) }),
	logout: () => request<{ ok: true }>('/auth/logout', { method: 'POST' }),

	certifications: () => request<{ certifications: Certification[] }>('/certifications'),
	certification: (slug: string) =>
		request<{ certification: Certification; modules: Module[]; resources: Resource[] }>(`/certifications/${slug}`),

	listEnrollments: () => request<{ enrollments: Enrollment[] }>('/enrollments'),
	enroll: (slug: string) => request<{ ok: true }>(`/enrollments/${slug}`, { method: 'POST' }),
	unenroll: (slug: string) => request<{ ok: true }>(`/enrollments/${slug}`, { method: 'DELETE' }),

	listProgress: () => request<{ completedModuleIds: string[] }>('/progress'),
	completeModule: (moduleId: string) => request<{ ok: true }>(`/progress/${moduleId}/complete`, { method: 'POST' }),
	uncompleteModule: (moduleId: string) => request<{ ok: true }>(`/progress/${moduleId}/complete`, { method: 'DELETE' }),

	// flashcards do certificado inteiro
	flashcards: (certSlug: string) =>
		request<{ certification: { id: string; slug: string; code: string; title: string }; flashcards: Flashcard[] }>(`/flashcards/${certSlug}`),
	adminCreateFlashcard: (data: { certificationId: string; domain: string; front: string; back: string; order?: number }) =>
		request<Flashcard>('/flashcards', { method: 'POST', body: JSON.stringify(data) }),
	adminDeleteFlashcard: (id: string) => request<void>(`/flashcards/${id}`, { method: 'DELETE' }),

	// flashcards e perguntas rápidas POR MÓDULO
	moduleFlashcards: (certSlug: string, moduleSlug: string) =>
		request<{
			certification: { id: string; slug: string; code: string; title: string }
			module: { id: string; slug: string; title: string; domain: string; order: number }
			flashcards: Flashcard[]
		}>(`/modules/${certSlug}/${moduleSlug}/flashcards`),
	moduleQuickQuestions: (certSlug: string, moduleSlug: string) =>
		request<{
			certification: { id: string; slug: string; code: string; title: string }
			module: { id: string; slug: string; title: string; domain: string; order: number }
			quickQuestions: QuickQuestion[]
		}>(`/modules/${certSlug}/${moduleSlug}/quick-questions`),

	// exams
	startExam: (certSlug: string, opts: { mode: 'quick' | 'full' | 'domain'; domain?: string; count?: number }) =>
		request<StartExamResult>(`/exams/${certSlug}/start`, { method: 'POST', body: JSON.stringify(opts) }),
	submitExam: (attemptId: string, answers: Array<{ questionId: string; selectedLetters: string[] }>, durationSec: number) =>
		request<{ attemptId: string; correctCount: number; scorePct: number; breakdown: DomainBreakdown }>(
			`/exams/attempts/${attemptId}/submit`,
			{ method: 'POST', body: JSON.stringify({ answers, durationSec }) },
		),
	getAttempt: (attemptId: string) => request<AttemptDetail>(`/exams/attempts/${attemptId}`),
	examHistory: (certSlug: string) =>
		request<{ attempts: AttemptDetail['attempt'][] }>(`/exams/${certSlug}/history`),

	// admin certs/modulos legacy
	adminCerts: () => request<{ certifications: Certification[] }>('/admin/certifications'),
	adminCreateCert: (data: Partial<Certification>) =>
		request<{ certification: Certification }>('/admin/certifications', { method: 'POST', body: JSON.stringify(data) }),
	adminUpdateCert: (id: string, data: Partial<Certification>) =>
		request<{ certification: Certification }>(`/admin/certifications/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
	adminDeleteCert: (id: string) => request<{ ok: true }>(`/admin/certifications/${id}`, { method: 'DELETE' }),

	adminModules: (certificationId?: string) =>
		request<{ modules: Module[] }>(`/admin/modules${certificationId ? `?certificationId=${certificationId}` : ''}`),
	adminCreateModule: (data: Partial<Module>) =>
		request<{ module: Module }>('/admin/modules', { method: 'POST', body: JSON.stringify(data) }),
	adminUpdateModule: (id: string, data: Partial<Module>) =>
		request<{ module: Module }>(`/admin/modules/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
	adminDeleteModule: (id: string) => request<{ ok: true }>(`/admin/modules/${id}`, { method: 'DELETE' }),

	adminResources: (moduleId?: string) =>
		request<{ resources: Resource[] }>(`/admin/resources${moduleId ? `?moduleId=${moduleId}` : ''}`),
	adminCreateResource: (data: Partial<Resource>) =>
		request<{ resource: Resource }>('/admin/resources', { method: 'POST', body: JSON.stringify(data) }),
	adminDeleteResource: (id: string) => request<{ ok: true }>(`/admin/resources/${id}`, { method: 'DELETE' }),

	// ----- Admin: upload/preview/edit de módulos via MDX -----
	adminModulePreview: (content: string) =>
		request<ModulePreview>('/admin/modules/preview', { method: 'POST', body: JSON.stringify({ content }) }),
	adminModuleImport: (data: {
		certificationSlug: string
		content: string
		flashcards?: { front: string; back: string }[]
		quickQuestions?: { front: string; back: string }[]
		replaceContent?: boolean
	}) =>
		request<{ ok: true; module: { id: string; slug: string; title: string; mdxPath: string }; flashcardsInserted: number; quickQuestionsInserted: number }>(
			'/admin/modules/import',
			{ method: 'POST', body: JSON.stringify(data) },
		),
	adminModuleSource: (certSlug: string, moduleSlug: string) =>
		request<{
			module: Module
			content: string
			flashcards: { front: string; back: string }[]
			quickQuestions: { front: string; back: string }[]
		}>(`/admin/modules/${certSlug}/${moduleSlug}/source`),
}
