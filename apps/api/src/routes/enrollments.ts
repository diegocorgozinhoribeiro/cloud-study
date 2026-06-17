import { Router } from 'express'
import { db, enrollments, certifications, modules, userProgress } from '@aws-study/db'
import { and, eq, inArray } from 'drizzle-orm'
import { requireAuth, type AuthedRequest } from '../middlewares/auth.js'

export const enrollmentsRouter = Router()

enrollmentsRouter.use(requireAuth)

enrollmentsRouter.get('/', async (req: AuthedRequest, res, next) => {
	try {
		const rows = await db
			.select({
				certId: certifications.id,
				slug: certifications.slug,
				code: certifications.code,
				title: certifications.title,
				provider: certifications.provider,
				level: certifications.level,
				enrolledAt: enrollments.enrolledAt,
				targetDate: enrollments.targetDate,
			})
			.from(enrollments)
			.innerJoin(certifications, eq(certifications.id, enrollments.certificationId))
			.where(eq(enrollments.userId, req.userId!))

		// compute progresso por trilha
		const certIds = rows.map((r) => r.certId)
		let progressMap: Record<string, { total: number; done: number }> = {}
		if (certIds.length) {
			const mods = await db
				.select({ id: modules.id, certificationId: modules.certificationId })
				.from(modules)
				.where(inArray(modules.certificationId, certIds))
			const completed = await db
				.select({ moduleId: userProgress.moduleId })
				.from(userProgress)
				.where(eq(userProgress.userId, req.userId!))
			const doneSet = new Set(completed.map((c) => c.moduleId))
			progressMap = mods.reduce<Record<string, { total: number; done: number }>>((acc, m) => {
				const k = m.certificationId
				if (!acc[k]) acc[k] = { total: 0, done: 0 }
				acc[k].total += 1
				if (doneSet.has(m.id)) acc[k].done += 1
				return acc
			}, {})
		}

		res.json({
			enrollments: rows.map((r) => ({
				...r,
				progress: progressMap[r.certId] ?? { total: 0, done: 0 },
			})),
		})
	} catch (err) {
		next(err)
	}
})

enrollmentsRouter.post('/:certSlug', async (req: AuthedRequest, res, next) => {
	try {
		const [cert] = await db
			.select()
			.from(certifications)
			.where(eq(certifications.slug, req.params.certSlug))
			.limit(1)
		if (!cert) return res.status(404).json({ error: 'Certificação não encontrada' })

		await db
			.insert(enrollments)
			.values({ userId: req.userId!, certificationId: cert.id })
			.onConflictDoNothing()
		res.status(201).json({ ok: true, certificationId: cert.id })
	} catch (err) {
		next(err)
	}
})

enrollmentsRouter.delete('/:certSlug', async (req: AuthedRequest, res, next) => {
	try {
		const [cert] = await db
			.select()
			.from(certifications)
			.where(eq(certifications.slug, req.params.certSlug))
			.limit(1)
		if (!cert) return res.status(404).json({ error: 'Certificação não encontrada' })
		await db
			.delete(enrollments)
			.where(
				and(
					eq(enrollments.userId, req.userId!),
					eq(enrollments.certificationId, cert.id),
				),
			)
		res.json({ ok: true })
	} catch (err) {
		next(err)
	}
})
