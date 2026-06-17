import { Router } from 'express'
import { z } from 'zod'
import { db, certifications, modules, resources } from '@aws-study/db'
import { eq, asc } from 'drizzle-orm'
import { requireAuth, requireAdmin } from '../middlewares/auth.js'

export const adminRouter = Router()

adminRouter.use(requireAuth, requireAdmin)

// ---------- Certifications ----------

const certSchema = z.object({
	slug: z.string().min(2),
	code: z.string().min(2),
	title: z.string().min(2),
	provider: z.string().min(2),
	level: z.string().min(2),
	description: z.string().default(''),
	active: z.boolean().default(true),
})

adminRouter.get('/certifications', async (_req, res, next) => {
	try {
		const rows = await db.select().from(certifications).orderBy(asc(certifications.code))
		res.json({ certifications: rows })
	} catch (err) {
		next(err)
	}
})

adminRouter.post('/certifications', async (req, res, next) => {
	try {
		const payload = certSchema.parse(req.body)
		const [cert] = await db.insert(certifications).values(payload).returning()
		res.status(201).json({ certification: cert })
	} catch (err) {
		next(err)
	}
})

adminRouter.patch('/certifications/:id', async (req, res, next) => {
	try {
		const payload = certSchema.partial().parse(req.body)
		const [cert] = await db
			.update(certifications)
			.set(payload)
			.where(eq(certifications.id, req.params.id))
			.returning()
		if (!cert) return res.status(404).json({ error: 'Certificação não encontrada' })
		res.json({ certification: cert })
	} catch (err) {
		next(err)
	}
})

adminRouter.delete('/certifications/:id', async (req, res, next) => {
	try {
		await db.delete(certifications).where(eq(certifications.id, req.params.id))
		res.json({ ok: true })
	} catch (err) {
		next(err)
	}
})

// ---------- Modules ----------

const moduleSchema = z.object({
	certificationId: z.string().uuid(),
	slug: z.string().min(2),
	title: z.string().min(2),
	domain: z.string().min(2),
	order: z.number().int().min(0),
	estimatedMinutes: z.number().int().min(0).default(30),
	mdxPath: z.string().min(2),
	summary: z.string().default(''),
})

adminRouter.get('/modules', async (req, res, next) => {
	try {
		const certId = req.query.certificationId as string | undefined
		const rows = certId
			? await db.select().from(modules).where(eq(modules.certificationId, certId)).orderBy(asc(modules.order))
			: await db.select().from(modules).orderBy(asc(modules.order))
		res.json({ modules: rows })
	} catch (err) {
		next(err)
	}
})

adminRouter.post('/modules', async (req, res, next) => {
	try {
		const payload = moduleSchema.parse(req.body)
		const [mod] = await db.insert(modules).values(payload).returning()
		res.status(201).json({ module: mod })
	} catch (err) {
		next(err)
	}
})

adminRouter.patch('/modules/:id', async (req, res, next) => {
	try {
		const payload = moduleSchema.partial().parse(req.body)
		const [mod] = await db.update(modules).set(payload).where(eq(modules.id, req.params.id)).returning()
		if (!mod) return res.status(404).json({ error: 'Módulo não encontrado' })
		res.json({ module: mod })
	} catch (err) {
		next(err)
	}
})

adminRouter.delete('/modules/:id', async (req, res, next) => {
	try {
		await db.delete(modules).where(eq(modules.id, req.params.id))
		res.json({ ok: true })
	} catch (err) {
		next(err)
	}
})

// ---------- Resources ----------

const resourceSchema = z.object({
	moduleId: z.string().uuid(),
	type: z.enum(['video', 'doc', 'article', 'github']),
	title: z.string().min(2),
	url: z.string().url(),
	order: z.number().int().min(0).default(0),
})

adminRouter.get('/resources', async (req, res, next) => {
	try {
		const moduleId = req.query.moduleId as string | undefined
		const rows = moduleId
			? await db.select().from(resources).where(eq(resources.moduleId, moduleId)).orderBy(asc(resources.order))
			: await db.select().from(resources).orderBy(asc(resources.order))
		res.json({ resources: rows })
	} catch (err) {
		next(err)
	}
})

adminRouter.post('/resources', async (req, res, next) => {
	try {
		const payload = resourceSchema.parse(req.body)
		const [r] = await db.insert(resources).values(payload).returning()
		res.status(201).json({ resource: r })
	} catch (err) {
		next(err)
	}
})

adminRouter.delete('/resources/:id', async (req, res, next) => {
	try {
		await db.delete(resources).where(eq(resources.id, req.params.id))
		res.json({ ok: true })
	} catch (err) {
		next(err)
	}
})
