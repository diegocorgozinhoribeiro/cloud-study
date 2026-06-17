import { Router } from 'express'
import { db, certifications, modules, resources } from '@aws-study/db'
import { eq, asc } from 'drizzle-orm'

export const certsRouter = Router()

certsRouter.get('/', async (_req, res, next) => {
	try {
		const rows = await db.select().from(certifications).where(eq(certifications.active, true))
		res.json({ certifications: rows })
	} catch (err) {
		next(err)
	}
})

certsRouter.get('/:slug', async (req, res, next) => {
	try {
		const [cert] = await db
			.select()
			.from(certifications)
			.where(eq(certifications.slug, req.params.slug))
			.limit(1)
		if (!cert) return res.status(404).json({ error: 'Certificação não encontrada' })

		const mods = await db
			.select()
			.from(modules)
			.where(eq(modules.certificationId, cert.id))
			.orderBy(asc(modules.order))

		const modIds = mods.map((m) => m.id)
		const rsrcs = modIds.length
			? await db.select().from(resources).where(
					// drizzle inArray
					(await import('drizzle-orm')).inArray(resources.moduleId, modIds),
				)
			: []

		res.json({
			certification: cert,
			modules: mods.map((m) => ({
				...m,
				resources: rsrcs.filter((r) => r.moduleId === m.id),
			})),
		})
	} catch (err) {
		next(err)
	}
})
