import { Router } from 'express'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { z } from 'zod'
import { eq, and, asc } from 'drizzle-orm'
import {
	db,
	certifications,
	modules,
	resources,
	flashcards,
	moduleQuickQuestions,
} from '@aws-study/db'
import { requireAuth, requireAdmin } from '../middlewares/auth.js'

export const adminModulesRouter = Router()
adminModulesRouter.use(requireAuth, requireAdmin)

// Root do monorepo: apps/api/src/routes -> ../../../..
const REPO_ROOT = path.resolve(process.cwd(), '..', '..')
const CONTENT_ROOT = path.join(REPO_ROOT, 'packages', 'content')

type VideoRef = { title: string; url: string }
type ResourceRef = { title: string; url: string }

type FM = {
	slug?: string
	title?: string
	domain?: string
	order?: number
	estimatedMinutes?: number
	summary?: string
	videos?: VideoRef[]
	resources?: ResourceRef[]
}

function stripBom(s: string) {
	return s.replace(/^\uFEFF/, '')
}

/**
 * POST /admin/modules/preview
 * Body: { content: string }
 * Recebe o texto bruto de um MDX/MD, parseia frontmatter e devolve preview estruturado.
 * Não grava nada. Pra usar no admin antes de salvar.
 */
adminModulesRouter.post('/preview', async (req, res, next) => {
	try {
		const content = stripBom(String(req.body?.content ?? ''))
		if (!content.trim()) return res.status(400).json({ error: 'Conteúdo vazio.' })
		const parsed = matter(content)
		const fm = parsed.data as FM
		const issues: string[] = []
		if (!fm.slug) issues.push('frontmatter.slug ausente')
		if (!fm.title) issues.push('frontmatter.title ausente')
		if (!fm.domain) issues.push('frontmatter.domain ausente')
		if (typeof fm.order !== 'number') issues.push('frontmatter.order ausente ou inválido')
		if (typeof fm.estimatedMinutes !== 'number') issues.push('frontmatter.estimatedMinutes ausente ou inválido')
		if (!fm.summary) issues.push('frontmatter.summary ausente')
		res.json({
			frontmatter: fm,
			body: parsed.content,
			bodyChars: parsed.content.length,
			bodyLines: parsed.content.split('\n').length,
			issues,
		})
	} catch (e: any) {
		res.status(400).json({ error: `Falha ao parsear MDX: ${e?.message ?? e}` })
	}
})

const importSchema = z.object({
	certificationSlug: z.string().min(2),
	content: z.string().min(20),
	flashcards: z
		.array(z.object({ front: z.string().min(1), back: z.string().min(1) }))
		.optional()
		.default([]),
	quickQuestions: z
		.array(z.object({ front: z.string().min(1), back: z.string().min(1) }))
		.optional()
		.default([]),
	/** Se true, sobrescreve flashcards/perguntas existentes do módulo. Default true. */
	replaceContent: z.boolean().optional().default(true),
})

/**
 * POST /admin/modules/import
 * Importa (cria ou atualiza) um módulo completo a partir de MDX + opcionalmente flashcards e perguntas rápidas.
 * Grava o arquivo .mdx em packages/content/<certSlug>/<NN-slug>.mdx e cria/atualiza a linha em DB.
 */
adminModulesRouter.post('/import', async (req, res, next) => {
	try {
		const payload = importSchema.parse(req.body)
		const content = stripBom(payload.content)
		const parsed = matter(content)
		const fm = parsed.data as FM

		if (!fm.slug) return res.status(400).json({ error: 'frontmatter.slug é obrigatório.' })
		if (!fm.title) return res.status(400).json({ error: 'frontmatter.title é obrigatório.' })
		if (!fm.domain) return res.status(400).json({ error: 'frontmatter.domain é obrigatório.' })
		if (typeof fm.order !== 'number') return res.status(400).json({ error: 'frontmatter.order é obrigatório.' })
		if (typeof fm.estimatedMinutes !== 'number') return res.status(400).json({ error: 'frontmatter.estimatedMinutes é obrigatório.' })
		if (!fm.summary) return res.status(400).json({ error: 'frontmatter.summary é obrigatório.' })

		const [cert] = await db
			.select()
			.from(certifications)
			.where(eq(certifications.slug, payload.certificationSlug))
			.limit(1)
		if (!cert) return res.status(404).json({ error: 'Certificação não encontrada.' })

		// 1) Grava o arquivo MDX em disco
		const certContentDir = path.join(CONTENT_ROOT, cert.slug)
		await fs.mkdir(certContentDir, { recursive: true })
		const nn = String(fm.order).padStart(2, '0')
		const mdxFileName = `${nn}-${fm.slug}.mdx`
		const mdxAbsPath = path.join(certContentDir, mdxFileName)
		await fs.writeFile(mdxAbsPath, content, 'utf8')
		const mdxRelPath = `${cert.slug}/${mdxFileName}`

		// 2) Upsert do módulo
		const [existingModule] = await db
			.select()
			.from(modules)
			.where(and(eq(modules.slug, fm.slug), eq(modules.certificationId, cert.id)))
			.limit(1)
		let moduleId: string
		if (existingModule) {
			await db
				.update(modules)
				.set({
					title: fm.title,
					domain: fm.domain,
					order: fm.order,
					estimatedMinutes: fm.estimatedMinutes,
					mdxPath: mdxRelPath,
					summary: fm.summary,
				})
				.where(eq(modules.id, existingModule.id))
			moduleId = existingModule.id
		} else {
			const [row] = await db
				.insert(modules)
				.values({
					certificationId: cert.id,
					slug: fm.slug,
					title: fm.title,
					domain: fm.domain,
					order: fm.order,
					estimatedMinutes: fm.estimatedMinutes,
					mdxPath: mdxRelPath,
					summary: fm.summary,
				})
				.returning({ id: modules.id })
			moduleId = row.id
		}

		// 3) Recursos (vídeos + docs) do frontmatter — limpa e reinsere
		await db.delete(resources).where(eq(resources.moduleId, moduleId))
		let idx = 0
		for (const v of fm.videos ?? []) {
			await db.insert(resources).values({
				moduleId,
				type: 'video',
				title: v.title,
				url: v.url,
				order: idx++,
			})
		}
		for (const r of fm.resources ?? []) {
			await db.insert(resources).values({
				moduleId,
				type: 'doc',
				title: r.title,
				url: r.url,
				order: idx++,
			})
		}

		// 4) Flashcards e perguntas rápidas (se enviados)
		if (payload.replaceContent) {
			await db.delete(flashcards).where(eq(flashcards.moduleId, moduleId))
			await db.delete(moduleQuickQuestions).where(eq(moduleQuickQuestions.moduleId, moduleId))
		}
		let fi = 0
		for (const f of payload.flashcards) {
			await db.insert(flashcards).values({
				certificationId: cert.id,
				moduleId,
				domain: fm.slug,
				front: f.front,
				back: f.back,
				order: fi++,
			})
		}
		let qi = 0
		for (const q of payload.quickQuestions) {
			await db.insert(moduleQuickQuestions).values({
				moduleId,
				front: q.front,
				back: q.back,
				order: qi++,
			})
		}

		res.json({
			ok: true,
			module: { id: moduleId, slug: fm.slug, title: fm.title, mdxPath: mdxRelPath },
			flashcardsInserted: fi,
			quickQuestionsInserted: qi,
		})
	} catch (e: any) {
		if (e?.issues) return res.status(400).json({ error: 'Validação falhou', issues: e.issues })
		next(e)
	}
})

/**
 * GET /admin/modules/:certSlug/:moduleSlug/source
 * Devolve o MDX bruto do módulo (pra editar no admin).
 */
adminModulesRouter.get('/:certSlug/:moduleSlug/source', async (req, res, next) => {
	try {
		const [cert] = await db.select().from(certifications).where(eq(certifications.slug, req.params.certSlug)).limit(1)
		if (!cert) return res.status(404).json({ error: 'cert_not_found' })
		const [mod] = await db
			.select()
			.from(modules)
			.where(and(eq(modules.slug, req.params.moduleSlug), eq(modules.certificationId, cert.id)))
			.limit(1)
		if (!mod) return res.status(404).json({ error: 'module_not_found' })
		const abs = path.join(CONTENT_ROOT, mod.mdxPath)
		try {
			const content = await fs.readFile(abs, 'utf8')
			// Carrega flashcards e quick questions desse módulo
			const [cards, quick] = await Promise.all([
				db.select().from(flashcards).where(eq(flashcards.moduleId, mod.id)).orderBy(asc(flashcards.order)),
				db.select().from(moduleQuickQuestions).where(eq(moduleQuickQuestions.moduleId, mod.id)).orderBy(asc(moduleQuickQuestions.order)),
			])
			res.json({
				module: mod,
				content,
				flashcards: cards.map((c) => ({ front: c.front, back: c.back })),
				quickQuestions: quick.map((q) => ({ front: q.front, back: q.back })),
			})
		} catch {
			res.status(404).json({ error: 'Arquivo MDX não existe no disco.' })
		}
	} catch (e) {
		next(e)
	}
})
