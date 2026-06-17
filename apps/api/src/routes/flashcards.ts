import { Router } from 'express'
import { z } from 'zod'
import { eq, asc, and } from 'drizzle-orm'
import { db, certifications, flashcards } from '@aws-study/db'
import { requireAdmin } from '../middlewares/auth.js'

export const flashcardsRouter = Router()

/** GET /flashcards/:certSlug - public */
flashcardsRouter.get('/:certSlug', async (req, res, next) => {
	try {
		const [cert] = await db.select().from(certifications).where(eq(certifications.slug, req.params.certSlug)).limit(1)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })
		const cards = await db
			.select()
			.from(flashcards)
			.where(eq(flashcards.certificationId, cert.id))
			.orderBy(asc(flashcards.order), asc(flashcards.createdAt))
		res.json({ certification: { id: cert.id, slug: cert.slug, code: cert.code, title: cert.title }, flashcards: cards })
	} catch (e) {
		next(e)
	}
})

const createSchema = z.object({
	certificationId: z.string().uuid(),
	domain: z.string().min(1),
	front: z.string().min(1),
	back: z.string().min(1),
	order: z.number().int().optional(),
})

flashcardsRouter.post('/', requireAdmin, async (req, res, next) => {
	try {
		const parsed = createSchema.parse(req.body)
		const [row] = await db.insert(flashcards).values(parsed).returning()
		res.status(201).json(row)
	} catch (e) {
		next(e)
	}
})

flashcardsRouter.patch('/:id', requireAdmin, async (req, res, next) => {
	try {
		const parsed = createSchema.partial().parse(req.body)
		const [row] = await db.update(flashcards).set(parsed).where(eq(flashcards.id, req.params.id)).returning()
		res.json(row)
	} catch (e) {
		next(e)
	}
})

flashcardsRouter.delete('/:id', requireAdmin, async (req, res, next) => {
	try {
		await db.delete(flashcards).where(eq(flashcards.id, req.params.id))
		res.status(204).end()
	} catch (e) {
		next(e)
	}
})
