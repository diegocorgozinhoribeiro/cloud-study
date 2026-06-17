import { Router } from 'express'
import { eq, and, sql } from 'drizzle-orm'
import { db, certifications, modules, flashcards, moduleQuickQuestions, resources } from '@aws-study/db'

export const moduleContentRouter = Router()

async function loadCertAndModule(certSlug: string, moduleSlug: string) {
	const [cert] = await db.select().from(certifications).where(eq(certifications.slug, certSlug)).limit(1)
	if (!cert) return { cert: null, mod: null }
	const [mod] = await db
		.select()
		.from(modules)
		.where(and(eq(modules.slug, moduleSlug), eq(modules.certificationId, cert.id)))
		.limit(1)
	return { cert, mod: mod ?? null }
}

// Ordena em JS pra evitar conflito com a palavra reservada "order" no PostgreSQL
// (o asc() do drizzle estava gerando "... order asc" sem quoting em alguns casos).
function sortByOrderThenCreated<T extends { order: number; createdAt: any }>(arr: T[]): T[] {
	return [...arr].sort((a, b) => {
		const d = (a.order ?? 0) - (b.order ?? 0)
		if (d !== 0) return d
		const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0
		const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0
		return ta - tb
	})
}

/**
 * GET /modules/:certSlug/:moduleSlug/flashcards
 */
moduleContentRouter.get('/:certSlug/:moduleSlug/flashcards', async (req, res, next) => {
	try {
		const { cert, mod } = await loadCertAndModule(req.params.certSlug, req.params.moduleSlug)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })
		if (!mod) return res.status(404).json({ error: 'module_not_found' })
		const raw = await db.select().from(flashcards).where(eq(flashcards.moduleId, mod.id))
		res.json({
			certification: { id: cert.id, slug: cert.slug, code: cert.code, title: cert.title },
			module: { id: mod.id, slug: mod.slug, title: mod.title, domain: mod.domain, order: mod.order },
			flashcards: sortByOrderThenCreated(raw),
		})
	} catch (e) {
		next(e)
	}
})

/**
 * GET /modules/:certSlug/:moduleSlug/quick-questions
 */
moduleContentRouter.get('/:certSlug/:moduleSlug/quick-questions', async (req, res, next) => {
	try {
		const { cert, mod } = await loadCertAndModule(req.params.certSlug, req.params.moduleSlug)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })
		if (!mod) return res.status(404).json({ error: 'module_not_found' })
		const raw = await db.select().from(moduleQuickQuestions).where(eq(moduleQuickQuestions.moduleId, mod.id))
		res.json({
			certification: { id: cert.id, slug: cert.slug, code: cert.code, title: cert.title },
			module: { id: mod.id, slug: mod.slug, title: mod.title, domain: mod.domain, order: mod.order },
			quickQuestions: sortByOrderThenCreated(raw),
		})
	} catch (e) {
		next(e)
	}
})

/**
 * GET /modules/:certSlug/:moduleSlug/resources
 */
moduleContentRouter.get('/:certSlug/:moduleSlug/resources', async (req, res, next) => {
	try {
		const { cert, mod } = await loadCertAndModule(req.params.certSlug, req.params.moduleSlug)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })
		if (!mod) return res.status(404).json({ error: 'module_not_found' })
		const raw = await db.select().from(resources).where(eq(resources.moduleId, mod.id))
		res.json({
			certification: { id: cert.id, slug: cert.slug, code: cert.code, title: cert.title },
			module: { id: mod.id, slug: mod.slug, title: mod.title, domain: mod.domain, order: mod.order },
			resources: sortByOrderThenCreated(raw),
		})
	} catch (e) {
		next(e)
	}
})
