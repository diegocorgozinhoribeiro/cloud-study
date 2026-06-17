#!/usr/bin/env node
/**
 * Helper para adicionar questões ao banco AIF-C01 sem editar o JSON principal.
 *
 * Uso:
 *   node scripts/add-questions.mjs <arquivo.json>     # mescla um JSON externo
 *   node scripts/add-questions.mjs --validate         # só valida os arquivos atuais
 *
 * O JSON deve seguir o formato de packages/db/data/aif-c01-extra-questions.json.
 * Depois de mesclar, rode 'pnpm db:seed' (ou 'pnpm db:push' antes, se mexeu no schema).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const MAIN = resolve(ROOT, 'packages/db/data/aif-c01-questions.json')
const EXTRA = resolve(ROOT, 'packages/db/data/aif-c01-extra-questions.json')

const VALID_DOMAINS = new Set([
	'fundamentos-ia-ml',
	'generative-ai',
	'foundation-models-aplicacoes',
	'ia-responsavel',
	'seguranca-compliance-governanca',
])
const VALID_DIFFICULTY = new Set(['easy', 'medium', 'hard'])

function validate(questions, label) {
	const errors = []
	questions.forEach((q, i) => {
		const loc = `${label}#${i + 1}`
		if (!q.question) errors.push(`${loc}: faltando 'question'`)
		if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`${loc}: pelo menos 2 opções`)
		if (!Array.isArray(q.correctLetters) || q.correctLetters.length === 0) errors.push(`${loc}: 'correctLetters' vazio`)
		if (!q.explanation) errors.push(`${loc}: faltando 'explanation'`)
		if (!q.domain || !VALID_DOMAINS.has(q.domain)) errors.push(`${loc}: 'domain' inválido (${q.domain})`)
		if (q.difficulty && !VALID_DIFFICULTY.has(q.difficulty)) errors.push(`${loc}: 'difficulty' inválido (${q.difficulty})`)
		if (Array.isArray(q.options)) {
			const letters = q.options.map((o) => o.letter)
			const miss = q.correctLetters.filter((l) => !letters.includes(l))
			if (miss.length) errors.push(`${loc}: correctLetters [${miss}] não existem nas options`)
		}
	})
	return errors
}

function load(path) {
	if (!existsSync(path)) return null
	return JSON.parse(readFileSync(path, 'utf-8'))
}

const arg = process.argv[2]

if (arg === '--validate' || !arg) {
	const main = load(MAIN)
	const extra = load(EXTRA)
	const errs = [
		...(main?.questions ? validate(main.questions, 'main') : []),
		...(extra?.questions ? validate(extra.questions, 'extra') : []),
	]
	if (errs.length) {
		console.error('❌ Erros encontrados:')
		errs.forEach((e) => console.error('  -', e))
		process.exit(1)
	}
	const total = (main?.questions?.length ?? 0) + (extra?.questions?.length ?? 0)
	console.log(`✅ ${total} questões válidas (${main?.questions?.length ?? 0} main + ${extra?.questions?.length ?? 0} extra)`)
	process.exit(0)
}

const src = resolve(process.cwd(), arg)
if (!existsSync(src)) {
	console.error(`❌ Arquivo não encontrado: ${src}`)
	process.exit(1)
}
const incoming = JSON.parse(readFileSync(src, 'utf-8'))
if (!Array.isArray(incoming.questions)) {
	console.error("❌ Arquivo deve ter um array 'questions' na raiz.")
	process.exit(1)
}
const errs = validate(incoming.questions, 'incoming')
if (errs.length) {
	console.error('❌ Questões inválidas:')
	errs.forEach((e) => console.error('  -', e))
	process.exit(1)
}

const extra = load(EXTRA) ?? { _meta: {}, questions: [] }
const before = extra.questions.length
extra.questions.push(...incoming.questions)
writeFileSync(EXTRA, JSON.stringify(extra, null, 2), 'utf-8')
console.log(`✅ Adicionadas ${incoming.questions.length} questões (${before} → ${extra.questions.length}).`)
console.log(`Próximo passo: cd packages/db && pnpm db:seed`)
