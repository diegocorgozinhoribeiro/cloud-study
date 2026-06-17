import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { eq } from 'drizzle-orm'
import {
	db,
	certifications,
	modules,
	flashcards,
	moduleQuickQuestions,
	examQuestions,
	examOptions,
	resources,
} from './index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const dataDir = resolve(__dirname, 'data')

type ParsedQuestion = {
	number?: number
	source?: string
	question: string
	options: { letter: string; text: string }[]
	correctLetters: string[]
	multipleAnswers?: boolean
	explanation: string
	domain: string
	difficulty?: 'easy' | 'medium' | 'hard'
}
type QuestionsFile = { questions: ParsedQuestion[]; flashcards: { number: number; front: string; back: string }[] }
type ExtraFlashcards = { flashcards: { domain: string; front: string; back: string }[] }
type ExtraQuestionsFile = { questions: ParsedQuestion[] }
type ModuleEntry = {
	order: number
	slug: string
	title: string
	domain: string
	domainSlug: string
	estimatedMinutes: number
	mdxPath: string
	summary: string
	resources: { type: string; title: string; url: string }[]
	flashcards: { front: string; back: string }[]
	quickQuestions: { front: string; back: string }[]
}
type ModulesFile = { modules: ModuleEntry[] }

const CERT = {
	slug: 'ai-practitioner',
	code: 'AIF-C01',
	title: 'AWS Certified AI Practitioner',
	provider: 'AWS',
	level: 'Foundational',
	description:
		'Fundacao em IA/ML, GenAI, Foundation Models, IA responsavel e seguranca aplicada a workloads de IA na AWS.',
	active: true,
}

function readJSON<T>(name: string, fallback: T): T {
	try {
		return JSON.parse(readFileSync(resolve(dataDir, name), 'utf-8')) as T
	} catch {
		return fallback
	}
}

async function main() {
	console.log('Iniciando seed...')

	// ----------------- Certification -----------------
	const [existingCert] = await db.select().from(certifications).where(eq(certifications.slug, CERT.slug)).limit(1)
	let certId: string
	if (existingCert) {
		certId = existingCert.id
		console.log(`> Cert ${CERT.code} ja existia (${certId}).`)
	} else {
		const [inserted] = await db.insert(certifications).values(CERT).returning({ id: certifications.id })
		certId = inserted.id
		console.log(`+ Cert ${CERT.code} criada (${certId}).`)
	}

	// ----------------- Modules + per-module flashcards + quick questions -----------------
	const modulesFile = readJSON<ModulesFile>('aif-c01-modules.json', { modules: [] })
	if (!modulesFile.modules.length) {
		console.warn('! Arquivo aif-c01-modules.json vazio. Rode `python3 build_modules.py` antes (ou veja GUIA-CONTEUDO.md).')
	}

	const moduleIdBySlug = new Map<string, string>()
	for (const m of modulesFile.modules) {
		// Upsert por (certId, slug). Drizzle não tem upsert composto direto sem unique-index; vamos checar manual.
		const [existing] = await db
			.select()
			.from(modules)
			.where(eq(modules.slug, m.slug))
			.limit(1)
		if (existing && existing.certificationId === certId) {
			await db.update(modules).set({
				title: m.title,
				domain: m.domain,
				order: m.order,
				estimatedMinutes: m.estimatedMinutes,
				mdxPath: m.mdxPath,
				summary: m.summary,
			}).where(eq(modules.id, existing.id))
			moduleIdBySlug.set(m.slug, existing.id)
		} else {
			const [row] = await db.insert(modules).values({
				certificationId: certId,
				slug: m.slug,
				title: m.title,
				domain: m.domain,
				order: m.order,
				estimatedMinutes: m.estimatedMinutes,
				mdxPath: m.mdxPath,
				summary: m.summary,
			}).returning({ id: modules.id })
			moduleIdBySlug.set(m.slug, row.id)
		}
	}
	console.log(`+ ${modulesFile.modules.length} modulos (criados ou atualizados).`)

	// Remove módulos antigos da v3 que sumiram nesse seed novo
	const keepSlugs = new Set(modulesFile.modules.map((m) => m.slug))
	const oldSlugs = ['fundamentos-ia-ml', 'generative-ai', 'foundation-models-aplicacoes', 'ia-responsavel', 'seguranca-compliance-governanca']
	for (const s of oldSlugs) {
		if (keepSlugs.has(s)) continue
		await db.delete(modules).where(eq(modules.slug, s))
	}

	// Recursos (videos/docs) por módulo — idempotente: limpa e reinsere
	for (const m of modulesFile.modules) {
		const modId = moduleIdBySlug.get(m.slug)!
		await db.delete(resources).where(eq(resources.moduleId, modId))
		let i = 0
		for (const r of m.resources ?? []) {
			await db.insert(resources).values({
				moduleId: modId,
				type: r.type === 'video' ? 'video' : 'doc',
				title: r.title,
				url: r.url,
				order: i++,
			})
		}
	}
	console.log('+ Recursos por módulo populados.')

	// ----------------- Flashcards do certificado (gerais) -----------------
	const parsed = readJSON<QuestionsFile>('aif-c01-questions.json', { questions: [], flashcards: [] })
	const extraFlash = readJSON<ExtraFlashcards>('aif-c01-extra-flashcards.json', { flashcards: [] })

	// Limpa e reinsere flashcards gerais (sem moduleId)
	// (não toca nos flashcards de módulo — esses têm moduleId != null)
	const { isNull } = await import('drizzle-orm')
	await db.delete(flashcards).where(isNull(flashcards.moduleId))
	let orderCert = 0
	for (const f of parsed.flashcards) {
		await db.insert(flashcards).values({
			certificationId: certId,
			moduleId: null,
			domain: 'estrategia-de-prova',
			front: f.front,
			back: f.back,
			order: orderCert++,
		})
	}
	for (const f of extraFlash.flashcards ?? []) {
		await db.insert(flashcards).values({
			certificationId: certId,
			moduleId: null,
			domain: f.domain,
			front: f.front,
			back: f.back,
			order: orderCert++,
		})
	}
	console.log(`+ ${orderCert} flashcards gerais (certificação).`)

	// ----------------- Flashcards e Quick Questions por módulo -----------------
	let totalModFlash = 0
	let totalQuick = 0
	for (const m of modulesFile.modules) {
		const modId = moduleIdBySlug.get(m.slug)!
		// limpa flashcards do módulo e reinsere
		await db.delete(flashcards).where(eq(flashcards.moduleId, modId))
		let i = 0
		for (const f of m.flashcards ?? []) {
			await db.insert(flashcards).values({
				certificationId: certId,
				moduleId: modId,
				domain: m.domainSlug,
				front: f.front,
				back: f.back,
				order: i++,
			})
			totalModFlash++
		}
		// limpa quick-questions e reinsere
		await db.delete(moduleQuickQuestions).where(eq(moduleQuickQuestions.moduleId, modId))
		let j = 0
		for (const q of m.quickQuestions ?? []) {
			await db.insert(moduleQuickQuestions).values({
				moduleId: modId,
				front: q.front,
				back: q.back,
				order: j++,
			})
			totalQuick++
		}
	}
	console.log(`+ ${totalModFlash} flashcards de módulos.`)
	console.log(`+ ${totalQuick} perguntas rápidas de módulos.`)

	// ----------------- Exam Questions (simulado) -----------------
	const extraQuestions = readJSON<ExtraQuestionsFile>('aif-c01-extra-questions.json', { questions: [] })
	const allQuestions = [...parsed.questions, ...(extraQuestions.questions ?? [])]

	const existingExam = await db.select({ id: examQuestions.id }).from(examQuestions).where(eq(examQuestions.certificationId, certId))
	if (existingExam.length === 0) {
		for (const q of allQuestions) {
			const diff = q.difficulty ?? (q.source === 'simulado-2' ? 'hard' : q.source === 'mini-dominio' ? 'medium' : 'easy')
			const [row] = await db
				.insert(examQuestions)
				.values({
					certificationId: certId,
					domain: q.domain,
					question: q.question,
					explanation: q.explanation,
					multipleAnswers: q.multipleAnswers ?? q.correctLetters.length > 1,
					source: q.source ?? 'extra',
					difficulty: diff,
				})
				.returning({ id: examQuestions.id })
			for (const opt of q.options) {
				await db.insert(examOptions).values({
					questionId: row.id,
					letter: opt.letter,
					text: opt.text,
					correct: q.correctLetters.includes(opt.letter),
				})
			}
		}
		console.log(`+ ${allQuestions.length} questões do simulado.`)
	} else {
		console.log(`> Questões do simulado já existem (${existingExam.length}). Pulando.`)
	}

	console.log('Seed concluído.')
}

main().catch((err) => {
	console.error(err)
	process.exit(1)
})
