'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { api, type QuickQuestion } from '@/lib/api'
import { Card, CardTitle, ProgressBar } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default function ModuloPerguntasPage() {
	const params = useParams<{ slug: string; modulo: string }>()
	const { slug, modulo } = params
	const [data, setData] = useState<{
		certification: { slug: string; code: string; title: string }
		module: { slug: string; title: string }
		quickQuestions: QuickQuestion[]
	} | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [revealed, setRevealed] = useState<Record<string, boolean>>({})
	const [acertei, setAcertei] = useState<Record<string, boolean>>({})

	useEffect(() => {
		api.moduleQuickQuestions(slug, modulo)
			.then((d) => setData({ certification: d.certification, module: d.module, quickQuestions: d.quickQuestions }))
			.catch((e) => setError(e?.message ?? 'Falha ao carregar'))
	}, [slug, modulo])

	const total = data?.quickQuestions.length ?? 0
	const revealedCount = useMemo(() => Object.values(revealed).filter(Boolean).length, [revealed])
	const acerteiCount = useMemo(() => Object.values(acertei).filter(Boolean).length, [acertei])

	if (error) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-16 text-center">
				<h1 className="text-2xl text-white">Não foi possível carregar as perguntas</h1>
				<p className="mt-2 text-zinc-400">{error}</p>
				<Link href={`/trilhas/${slug}/${modulo}`} className="mt-4 inline-block text-aws-orange">← Voltar ao módulo</Link>
			</div>
		)
	}
	if (!data) return <div className="mx-auto max-w-3xl px-6 py-16 text-zinc-400">Carregando perguntas rápidas...</div>

	if (total === 0) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-16">
				<h1 className="text-2xl text-white">{data.module.title}</h1>
				<p className="mt-2 text-zinc-400">Ainda não existem perguntas rápidas cadastradas para este módulo.</p>
				<Link href={`/trilhas/${slug}/${modulo}`} className="mt-4 inline-block text-aws-orange">← Voltar ao módulo</Link>
			</div>
		)
	}

	const donePct = total ? Math.round((revealedCount / total) * 100) : 0
	const finished = revealedCount === total

	return (
		<div className="mx-auto max-w-3xl px-6 py-12">
			<div className="text-xs uppercase tracking-widest text-emerald-300 mb-2">
				Perguntas rápidas · {data.certification.code}
			</div>
			<h1 className="text-2xl md:text-3xl font-bold text-white">{data.module.title}</h1>
			<p className="mt-1 text-sm text-zinc-400">Q&A curto pra fixar o essencial. Tente responder mentalmente antes de revelar.</p>

			<div className="mt-6 flex items-center justify-between text-xs text-zinc-400">
				<span>{revealedCount} de {total} respondidas</span>
				<span>Acertos auto-declarados: <strong className="text-emerald-300">{acerteiCount}</strong></span>
			</div>
			<ProgressBar value={donePct} />

			<div className="mt-6 space-y-3">
				{data.quickQuestions.map((q, i) => {
					const open = !!revealed[q.id]
					const hit = acertei[q.id]
					return (
						<Card key={q.id} className="transition">
							<div className="flex items-start gap-3">
								<span className="text-xs text-zinc-500 mt-1 w-6 shrink-0">{(i + 1).toString().padStart(2, '0')}</span>
								<div className="flex-1">
									<p className="text-zinc-100">{q.front}</p>
									{open ? (
										<>
											<div className="mt-3 rounded-md border border-emerald-400/30 bg-emerald-400/5 px-3 py-2">
												<div className="text-xs uppercase tracking-widest text-emerald-300">Resposta</div>
												<p className="mt-1 text-zinc-200">{q.back}</p>
											</div>
											<div className="mt-2 flex gap-2 text-xs">
												<button
													onClick={() => setAcertei((m) => ({ ...m, [q.id]: true }))}
													className={`rounded-md px-2 py-1 ${hit === true ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}
												>Acertei</button>
												<button
													onClick={() => setAcertei((m) => ({ ...m, [q.id]: false }))}
													className={`rounded-md px-2 py-1 ${hit === false ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60' : 'bg-white/5 text-zinc-300 hover:bg-white/10'}`}
												>Errei / revisar</button>
											</div>
										</>
									) : (
										<button
											onClick={() => setRevealed((m) => ({ ...m, [q.id]: true }))}
											className="mt-3 text-xs rounded-md border border-white/10 bg-white/5 px-2 py-1 text-zinc-200 hover:bg-white/10"
										>Revelar resposta</button>
									)}
								</div>
							</div>
						</Card>
					)
				})}
			</div>

			{finished && (
				<Card className="mt-6 border-emerald-400/40 bg-emerald-400/5">
					<CardTitle>Tudo respondido</CardTitle>
					<p className="mt-2 text-zinc-300">
						Você acertou <strong className="text-emerald-300">{acerteiCount}</strong> de {total} ({total ? Math.round((acerteiCount / total) * 100) : 0}%).
						{acerteiCount < total && ' Vale revisar os marcados como Errei antes de seguir.'}
					</p>
					<div className="mt-4 flex gap-2">
						<Button onClick={() => { setRevealed({}); setAcertei({}) }} variant="ghost">Refazer</Button>
						<Link href={`/trilhas/${slug}/${modulo}/flashcards`} className="inline-flex items-center rounded-md bg-aws-orange px-3 py-1.5 text-sm font-medium text-zinc-900">Ir para flashcards</Link>
					</div>
				</Card>
			)}

			<div className="mt-8">
				<Link href={`/trilhas/${slug}/${modulo}`} className="text-sm text-zinc-400 hover:text-white">← Voltar ao módulo</Link>
			</div>
		</div>
	)
}
