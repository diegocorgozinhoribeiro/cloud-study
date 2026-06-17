import { Router } from 'express'
import { db, userProgress } from '@aws-study/db'
import { and, eq } from 'drizzle-orm'
import { requireAuth, type AuthedRequest } from '../middlewares/auth.js'

export const progressRouter = Router()

progressRouter.get('/', requireAuth, async (req: AuthedRequest, res, next) => {
	try {
		const rows = await db.select().from(userProgress).where(eq(userProgress.userId, req.userId!))
		res.json({ progress: rows })
	} catch (err) {
		next(err)
	}
})

progressRouter.post('/:moduleId/complete', requireAuth, async (req: AuthedRequest, res, next) => {
	try {
		const moduleId = req.params.moduleId
		await db
			.insert(userProgress)
			.values({ userId: req.userId!, moduleId, completedAt: new Date() })
			.onConflictDoUpdate({
				target: [userProgress.userId, userProgress.moduleId],
				set: { completedAt: new Date() },
			})
		res.json({ ok: true })
	} catch (err) {
		next(err)
	}
})

progressRouter.delete('/:moduleId/complete', requireAuth, async (req: AuthedRequest, res, next) => {
	try {
		await db
			.delete(userProgress)
			.where(
				and(
					eq(userProgress.userId, req.userId!),
					eq(userProgress.moduleId, req.params.moduleId),
				),
			)
		res.json({ ok: true })
	} catch (err) {
		next(err)
	}
})
