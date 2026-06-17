'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { api, type Certification, type ModulePreview } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Card, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const MDX_TEMPLATE = `---
slug: meu-modulo
title: "Título do módulo"
domain: "Domain 3 - Foundation Models"
order: 16
estimatedMinutes: 45
summary: "Resumo curto que aparece na lista da trilha."
videos:
  - title: "Vídeo recomendado"
    url: "https://www.youtube.com/watch?v=XXXX"
resources:
  - title: "Doc oficial AWS"
    url: "https://docs.aws.amazon.com/..."
---

## Por que esse tema cai no exame

Explique em 1 parágrafo curto a relevância.

## Conceitos centrais

- Conceito 1
- Conceito 2

## Serviços AWS principais

| Serviço | Papel |
| --- | --- |
| Amazon S3 | Storage |
`

type FlashOrQ = { front: string; back: string }

function parseSimpleList(text: string): FlashOrQ[] {
	// Aceita formato:  "Pergunta | Resposta"  por linha
	// OU JSON:  [{"front":"..","back":".."}]
	const t = text.trim()
	if (!t) return []
	if (t.startsWith('[') || t.startsWith('{')) {
		try {
			const data = JSON.parse(t)
			if (Array.isArray(data)) {
				return data
					.filter((x) => x && typeof x.front === 'string' && typeof x.back === 'string')
					.map((x) => ({ front: x.front.trim(), back: x.back.trim() }))
			}
		} catch {}
	}
	return t
		.split('\n')
		.map((ln) => ln.trim())
		.filter((ln) => ln && !ln.startsWith('#') && ln.includes('|'))
		.map((ln) => {
			const [front, ...rest] = ln.split('|')
			return { front: front.trim(), back: rest.join('|').trim() }
		})
		.filter((x) => x.front && x.back)
}

export default function AdminUploadPage() {
	const { user } = useAuth()
	const { push } = useToast()
	const [certs, setCerts] = useState<Certification[] | null>(null)
	const [certSlug, setCertSlug] = useState<string>('ai-practitioner')
	const [mdx, setMdx] = useState<string>(MDX_TEMPLATE)
	const [flashRaw, setFlashRaw] = useState<string>('')
	const [quickRaw, setQuickRaw] = useState<string>('')
	const [preview, setPreview] = useState<ModulePreview | null>(null)
	const [busy, setBusy] = useState(false)
	const [importing, setImporting] = useState(false)

	useEffect(() => {
		if (!user || user.role !== 'admin') return
		api.adminCerts().then((d) => setCerts(d.certifications)).catch(() => {})
	}, [user])

	const flashList = useMemo(() => parseSimpleList(flashRaw), [flashRaw])
	const quickList = useMemo(() => parseSimpleList(quickRaw), [quickRaw])

	async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
		const f = e.target.files?.[0]
		if (!f) return
		const text = await f.text()
		setMdx(text)
		push({ kind: 'info', message: `${f.name} carregado.` })
	}

	async function runPreview() {
		setBusy(true)
		try {
			const p = await api.adminModulePreview(mdx)
			setPreview(p)
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Falha no preview' })
		} finally {
			setBusy(false)
		}
	}

	async function doImport() {
		if (!preview) {
			push({ kind: 'error', message: 'Gere o preview antes de importar.' })
			return
		}
		if (preview.issues.length) {
			push({ kind: 'error', message: 'Corrija os avisos do frontmatter antes de importar.' })
			return
		}
		setImporting(true)
		try {
			const r = await api.adminModuleImport({
				certificationSlug: certSlug,
				content: mdx,
				flashcards: flashList,
				quickQuestions: quickList,
				replaceContent: true,
			})
			push({ kind: 'success', message: `Módulo "${r.module.title}" importado. ${r.flashcardsInserted} flashcards · ${r.quickQuestionsInserted} perguntas.` })
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Falha ao importar' })
		} finally {
			setImporting(false)
		}
	}

	async function loadExistingModule() {
		const slug = prompt('Slug do módulo existente para carregar (ex: amazon-bedrock):')
		if (!slug) return
		try {
			const d = await api.adminModuleSource(certSlug, slug)
			setMdx(d.content)
			setFlashRaw(JSON.stringify(d.flashcards, null, 2))
			setQuickRaw(JSON.stringify(d.quickQuestions, null, 2))
			push({ kind: 'success', message: `Módulo ${slug} carregado.` })
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Módulo não encontrado' })
		}
	}

	if (!user) {
		return (
			<div className="mx-auto max-w-2xl px-6 py-16 text-center">
				<p className="text-zinc-300">Entre como administrador para usar essa página.</p>
				<Link href="/login?next=/admin/modulos/upload" className="mt-3 inline-block text-aws-orange">Ir para login →</Link>
			</div>
		)
	}
	if (user.role !== 'admin') {
		return (
			<div className="mx-auto max-w-2xl px-6 py-16 text-center">
				<p className="text-zinc-300">Acesso restrito a administradores.</p>
				<Link href="/certificacoes" className="mt-3 inline-block text-aws-orange">Voltar ←</Link>
			</div>
		)
	}

	return (
		<div className="mx-auto max-w-6xl px-6 py-12">
			<div className="flex items-center justify-between gap-4 flex-wrap">
				<div>
					<div className="text-xs uppercase tracking-widest text-aws-orange/90">Admin</div>
					<h1 className="text-2xl md:text-3xl font-bold text-white">Upload / edição de módulo</h1>
					<p className="mt-1 text-sm text-zinc-400">Suba um arquivo <code className="text-aws-orange">.mdx</code> (ou cole MDX), gere o preview e importe. Conteúdo + flashcards + perguntas rápidas, tudo em um lugar.</p>
				</div>
				<div className="flex gap-2">
					<Link href="/admin/modulos" className="text-sm text-zinc-300 hover:text-white">Lista de módulos →</Link>
				</div>
			</div>

			<div className="mt-8 grid gap-6 lg:grid-cols-2">
				<Card>
					<div className="flex items-center justify-between">
						<CardTitle>1. Conteúdo do módulo (MDX)</CardTitle>
						<Button variant="ghost" onClick={loadExistingModule}>Carregar existente</Button>
					</div>
					<div className="mt-3 flex items-center gap-3 text-sm">
						<label className="text-zinc-300">Certificação:</label>
						<select
							value={certSlug}
							onChange={(e) => setCertSlug(e.target.value)}
							className="rounded-md border border-white/10 bg-zinc-900 px-2 py-1 text-zinc-100"
						>
							{(certs ?? [{ slug: 'ai-practitioner', code: 'AIF-C01' } as Certification]).map((c) => (
								<option key={c.slug} value={c.slug}>{c.code} — {c.title ?? c.slug}</option>
							))}
						</select>
					</div>
					<div className="mt-3">
						<input
							type="file"
							accept=".mdx,.md,text/markdown,text/plain"
							onChange={handleFile}
							className="text-sm text-zinc-300 file:mr-3 file:rounded-md file:border file:border-white/10 file:bg-white/5 file:px-3 file:py-1 file:text-zinc-200 hover:file:bg-white/10"
						/>
					</div>
					<textarea
						value={mdx}
						onChange={(e) => setMdx(e.target.value)}
						rows={20}
						spellCheck={false}
						className="mt-3 w-full rounded-md border border-white/10 bg-zinc-950/70 p-3 font-mono text-xs text-zinc-100"
					/>
					<div className="mt-3 flex gap-2">
						<Button onClick={runPreview} loading={busy}>Gerar preview</Button>
						<Button variant="ghost" onClick={() => setMdx(MDX_TEMPLATE)}>Restaurar template</Button>
					</div>
				</Card>

				<Card>
					<CardTitle>2. Flashcards do módulo (opcional)</CardTitle>
					<p className="mt-1 text-xs text-zinc-400">Uma linha por flashcard, formato <code className="text-aws-orange">Pergunta | Resposta</code>. Também aceita JSON <code className="text-aws-orange">[{"{"}"front":"...","back":"..."{"}"}]</code>.</p>
					<textarea
						value={flashRaw}
						onChange={(e) => setFlashRaw(e.target.value)}
						rows={8}
						placeholder={`O que é RAG? | Recuperação de contexto antes de gerar resposta.\nQuando usar fine-tuning? | Quando precisa especializar comportamento.`}
						className="mt-2 w-full rounded-md border border-white/10 bg-zinc-950/70 p-3 font-mono text-xs text-zinc-100"
					/>
					<p className="mt-1 text-xs text-zinc-500">Detectados: {flashList.length} flashcards.</p>

					<CardTitle className="mt-6">3. Perguntas rápidas (opcional)</CardTitle>
					<p className="mt-1 text-xs text-zinc-400">Mesmo formato. Esse é o Q&A curto que aparece no card “Perguntas rápidas” dentro do módulo.</p>
					<textarea
						value={quickRaw}
						onChange={(e) => setQuickRaw(e.target.value)}
						rows={8}
						placeholder={`RAG ajuda quando? | A base muda sempre.\nTermo-chave? | Grounding.`}
						className="mt-2 w-full rounded-md border border-white/10 bg-zinc-950/70 p-3 font-mono text-xs text-zinc-100"
					/>
					<p className="mt-1 text-xs text-zinc-500">Detectadas: {quickList.length} perguntas.</p>
				</Card>
			</div>

			<Card className="mt-6">
				<div className="flex items-center justify-between flex-wrap gap-3">
					<CardTitle>4. Preview e importação</CardTitle>
					<Button onClick={doImport} loading={importing} disabled={!preview || preview.issues.length > 0}>Importar módulo</Button>
				</div>

				{!preview && (
					<p className="mt-3 text-sm text-zinc-400">Clique em “Gerar preview” para ver o frontmatter parseado e validar o conteúdo.</p>
				)}

				{preview && (
					<div className="mt-4 grid gap-4 lg:grid-cols-2">
						<div>
							<div className="text-xs uppercase tracking-widest text-zinc-500">Frontmatter</div>
							<pre className="mt-2 rounded-md border border-white/10 bg-zinc-950/70 p-3 text-xs text-zinc-100 overflow-auto max-h-72">{JSON.stringify(preview.frontmatter, null, 2)}</pre>
							<div className="mt-3 text-xs text-zinc-400">{preview.bodyChars} caracteres · {preview.bodyLines} linhas de conteúdo</div>
							{preview.issues.length > 0 ? (
								<div className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
									<div className="font-semibold">Avisos:</div>
									<ul className="list-disc pl-4">
										{preview.issues.map((i) => <li key={i}>{i}</li>)}
									</ul>
								</div>
							) : (
								<div className="mt-3 rounded-md border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200">Frontmatter válido.</div>
							)}
						</div>
						<div>
							<div className="text-xs uppercase tracking-widest text-zinc-500">Prévia do corpo (primeiros 1500 chars)</div>
							<pre className="mt-2 rounded-md border border-white/10 bg-zinc-950/70 p-3 text-xs text-zinc-100 overflow-auto max-h-72 whitespace-pre-wrap">{preview.body.slice(0, 1500)}{preview.body.length > 1500 ? '\n…' : ''}</pre>
						</div>
					</div>
				)}
			</Card>

			<div className="mt-6 text-xs text-zinc-500">
				Dica: para popular os 15 módulos iniciais (do repositório do Thiago) tudo de uma vez, use o script <code className="text-aws-orange">pnpm db:seed</code>. Esta tela serve pra <em>criar/atualizar um módulo por vez</em>, com preview.
			</div>
		</div>
	)
}
