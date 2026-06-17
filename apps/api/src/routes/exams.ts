import { Router } from 'express'
import { z } from 'zod'
import { eq, desc, asc, and, inArray, sql } from 'drizzle-orm'
import { db, certifications, examQuestions, examOptions, examAttempts, examAnswers, modules } from '@aws-study/db'
import { requireAuth } from '../middlewares/auth.js'

export const examsRouter = Router()

/** Helper - shuffle */
function shuffle<T>(arr: T[]): T[] {
	const a = [...arr]
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		;[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}

/** POST /exams/:certSlug/start - start a new attempt. Returns shuffled questions WITHOUT correct flags. */
const startSchema = z.object({
	mode: z.enum(['quick', 'full', 'domain']).default('full'),
	domain: z.string().optional(),
	count: z.number().int().min(5).max(65).optional(),
})

examsRouter.post('/:certSlug/start', requireAuth, async (req, res, next) => {
	try {
		const { mode, domain, count } = startSchema.parse(req.body ?? {})
		const userId = req.userId!

		const [cert] = await db.select().from(certifications).where(eq(certifications.slug, req.params.certSlug)).limit(1)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })

		const conditions = [eq(examQuestions.certificationId, cert.id)]
		if (mode === 'domain' && domain) conditions.push(eq(examQuestions.domain, domain))
		const all = await db.select().from(examQuestions).where(and(...conditions))
		if (all.length === 0) return res.status(400).json({ error: 'no_questions' })

		const target = mode === 'quick' ? Math.min(count ?? 10, all.length) : mode === 'domain' ? Math.min(count ?? all.length, all.length) : all.length
		const picked = shuffle(all).slice(0, target)

		const [attempt] = await db.insert(examAttempts).values({
			userId,
			certificationId: cert.id,
			mode,
			questionCount: picked.length,
		}).returning()

		// Load options for all picked questions, omit `correct` flag
		const opts = await db.select().from(examOptions).where(inArray(examOptions.questionId, picked.map((q) => q.id)))
		const byQ = new Map<string, { id: string; letter: string; text: string }[]>()
		for (const o of opts) {
			const list = byQ.get(o.questionId) ?? []
			list.push({ id: o.id, letter: o.letter, text: o.text })
			byQ.set(o.questionId, list)
		}

		res.status(201).json({
			attemptId: attempt.id,
			mode: attempt.mode,
			certification: { slug: cert.slug, code: cert.code, title: cert.title },
			questions: picked.map((q) => ({
				id: q.id,
				domain: q.domain,
				question: q.question,
				multipleAnswers: q.multipleAnswers,
				options: (byQ.get(q.id) ?? []).sort((a, b) => a.letter.localeCompare(b.letter)),
			})),
		})
	} catch (e) {
		next(e)
	}
})

/** POST /exams/attempts/:id/submit - submit answers, compute score, return full result. */
const submitSchema = z.object({
	answers: z.array(z.object({
		questionId: z.string().uuid(),
		selectedLetters: z.array(z.string()).default([]),
	})),
	durationSec: z.number().int().min(0).default(0),
})

examsRouter.post('/attempts/:id/submit', requireAuth, async (req, res, next) => {
	try {
		const userId = req.userId!
		const { answers, durationSec } = submitSchema.parse(req.body)

		const [attempt] = await db.select().from(examAttempts).where(eq(examAttempts.id, req.params.id)).limit(1)
		if (!attempt) return res.status(404).json({ error: 'attempt_not_found' })
		if (attempt.userId !== userId) return res.status(403).json({ error: 'forbidden' })
		if (attempt.finishedAt) return res.status(400).json({ error: 'already_finished' })

		const qIds = answers.map((a) => a.questionId)
		const qs = qIds.length
			? await db.select().from(examQuestions).where(inArray(examQuestions.id, qIds))
			: []
		const opts = qIds.length
			? await db.select().from(examOptions).where(inArray(examOptions.questionId, qIds))
			: []
		const correctByQ = new Map<string, string[]>()
		for (const o of opts) {
			if (o.correct) {
				const arr = correctByQ.get(o.questionId) ?? []
				arr.push(o.letter)
				correctByQ.set(o.questionId, arr)
			}
		}
		const domainByQ = new Map<string, string>(qs.map((q) => [q.id, q.domain]))

		let correctCount = 0
		const breakdown: Record<string, { total: number; correct: number }> = {}
		for (const a of answers) {
			const expected = (correctByQ.get(a.questionId) ?? []).slice().sort()
			const given = a.selectedLetters.slice().sort()
			const correct = expected.length > 0 && expected.length === given.length && expected.every((l, i) => l === given[i])
			if (correct) correctCount++

			const dom = domainByQ.get(a.questionId) ?? 'unknown'
			if (!breakdown[dom]) breakdown[dom] = { total: 0, correct: 0 }
			breakdown[dom].total++
			if (correct) breakdown[dom].correct++

			await db.insert(examAnswers).values({
				attemptId: attempt.id,
				questionId: a.questionId,
				selectedLetters: a.selectedLetters,
				correct,
			})
		}

		const scorePct = answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0
		await db.update(examAttempts).set({
			correctCount,
			scorePct,
			durationSec,
			domainBreakdown: breakdown,
			finishedAt: new Date(),
		}).where(eq(examAttempts.id, attempt.id))

		res.json({ attemptId: attempt.id, correctCount, scorePct, breakdown })
	} catch (e) {
		next(e)
	}
})

/** GET /exams/attempts/:id - full detailed result */
examsRouter.get('/attempts/:id', requireAuth, async (req, res, next) => {
	try {
		const userId = req.userId!
		const [attempt] = await db.select().from(examAttempts).where(eq(examAttempts.id, req.params.id)).limit(1)
		if (!attempt) return res.status(404).json({ error: 'not_found' })
		if (attempt.userId !== userId) return res.status(403).json({ error: 'forbidden' })

		const [cert] = await db.select().from(certifications).where(eq(certifications.id, attempt.certificationId)).limit(1)
		const answers = await db.select().from(examAnswers).where(eq(examAnswers.attemptId, attempt.id))
		const qIds = answers.map((a) => a.questionId)
		const qs = qIds.length ? await db.select().from(examQuestions).where(inArray(examQuestions.id, qIds)) : []
		const opts = qIds.length ? await db.select().from(examOptions).where(inArray(examOptions.questionId, qIds)) : []
		const optsByQ = new Map<string, typeof opts>()
		for (const o of opts) {
			const arr = optsByQ.get(o.questionId) ?? []
			arr.push(o)
			optsByQ.set(o.questionId, arr)
		}
		const qById = new Map(qs.map((q) => [q.id, q]))

		// Suggest modules to revisit by weakest domain
		const mods = cert ? await db.select().from(modules).where(eq(modules.certificationId, cert.id)).orderBy(asc(modules.order)) : []

		res.json({
			attempt: {
				id: attempt.id,
				mode: attempt.mode,
				questionCount: attempt.questionCount,
				correctCount: attempt.correctCount,
				scorePct: attempt.scorePct,
				durationSec: attempt.durationSec,
				domainBreakdown: attempt.domainBreakdown,
				startedAt: attempt.startedAt,
				finishedAt: attempt.finishedAt,
			},
			certification: cert ? { slug: cert.slug, code: cert.code, title: cert.title } : null,
			modules: mods.map((m) => ({ id: m.id, slug: m.slug, title: m.title, domain: m.domain, summary: m.summary })),
			items: answers.map((a) => {
				const q = qById.get(a.questionId)
				const os = (optsByQ.get(a.questionId) ?? []).sort((x, y) => x.letter.localeCompare(y.letter))
				return {
					questionId: a.questionId,
					question: q?.question ?? '',
					domain: q?.domain ?? '',
					explanation: q?.explanation ?? '',
					multipleAnswers: q?.multipleAnswers ?? false,
					options: os.map((o) => ({ letter: o.letter, text: o.text, correct: o.correct })),
					selectedLetters: a.selectedLetters,
					correct: a.correct,
				}
			}),
		})
	} catch (e) {
		next(e)
	}
})

/** GET /exams/:certSlug/history - list user's attempts */
examsRouter.get('/:certSlug/history', requireAuth, async (req, res, next) => {
	try {
		const userId = req.userId!
		const [cert] = await db.select().from(certifications).where(eq(certifications.slug, req.params.certSlug)).limit(1)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })
		const rows = await db
			.select()
			.from(examAttempts)
			.where(and(eq(examAttempts.userId, userId), eq(examAttempts.certificationId, cert.id)))
			.orderBy(desc(examAttempts.startedAt))
			.limit(20)
		res.json({ attempts: rows })
	} catch (e) {
		next(e)
	}
})
