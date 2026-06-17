'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { api, type Flashcard } from '@/lib/api'
import { Card, CardTitle, ProgressBar } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default function ModuloFlashcardsPage() {
	const params = useParams<{ slug: string; modulo: string }>()
	const { slug, modulo } = params
	const [data, setData] = useState<{
		certification: { slug: string; code: string; title: string }
		module: { slug: string; title: string }
		flashcards: Flashcard[]
	} | null>(null)
	const [error, setError] = useState<string | null>(null)

	const [idx, setIdx] = useState(0)
	const [revealed, setRevealed] = useState(false)
	const [marked, setMarked] = useState<Record<string, 'know' | 'review'>>({})

	useEffect(() => {
		api.moduleFlashcards(slug, modulo)
			.then((d) => setData({ certification: d.certification, module: d.module, flashcards: d.flashcards }))
			.catch((e) => setError(e?.message ?? 'Falha ao carregar flashcards'))
	}, [slug, modulo])

	const card = data?.flashcards?.[idx]
	const total = data?.flashcards?.length ?? 0
	const knownCount = useMemo(() => Object.values(marked).filter((v) => v === 'know').length, [marked])
	const reviewCount = useMemo(() => Object.values(marked).filter((v) => v === 'review').length, [marked])

	if (error) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-16 text-center">
				<h1 className="text-2xl text-white">Não foi possível carregar os flashcards</h1>
				<p className="mt-2 text-zinc-400">{error}</p>
				<Link href={`/trilhas/${slug}/${modulo}`} className="mt-4 inline-block text-aws-orange">← Voltar ao módulo</Link>
			</div>
		)
	}
	if (!data) return <div className="mx-auto max-w-3xl px-6 py-16 text-zinc-400">Carregando flashcards...</div>

	if (total === 0) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-16">
				<h1 className="text-2xl text-white">{data.module.title}</h1>
				<p className="mt-2 text-zinc-400">Ainda não existem flashcards cadastrados para este módulo.</p>
				<Link href={`/trilhas/${slug}/${modulo}`} className="mt-4 inline-block text-aws-orange">← Voltar ao módulo</Link>
			</div>
		)
	}

	function mark(kind: 'know' | 'review') {
		if (!card) return
		setMarked((m) => ({ ...m, [card.id]: kind }))
		nextCard()
	}
	function nextCard() {
		setRevealed(false)
		setIdx((i) => Math.min(i + 1, total - 1))
	}
	function prevCard() {
		setRevealed(false)
		setIdx((i) => Math.max(i - 1, 0))
	}
	function restart() {
		setIdx(0)
		setRevealed(false)
		setMarked({})
	}

	const donePct = Math.round(((idx + 1) / total) * 100)
	const finished = idx === total - 1 && marked[card!.id]

	return (
		<div className="mx-auto max-w-3xl px-6 py-12">
			<div className="text-xs uppercase tracking-widest text-aws-orange/90 mb-2">
				Flashcards · {data.certification.code}
			</div>
			<h1 className="text-2xl md:text-3xl font-bold text-white">{data.module.title}</h1>
			<p className="mt-1 text-sm text-zinc-400">Revisão ativa: leia a pergunta, tente responder mentalmente, depois revele.</p>

			<div className="mt-6 flex items-center justify-between text-xs text-zinc-400">
				<span>Card {idx + 1} de {total}</span>
				<span>Sei: <strong className="text-emerald-300">{knownCount}</strong> · Revisar: <strong className="text-amber-300">{reviewCount}</strong></span>
			</div>
			<ProgressBar value={donePct} />

			<Card className="mt-6 min-h-[280px] flex flex-col justify-between">
				<div>
					<div className="text-xs uppercase tracking-widest text-zinc-500">Pergunta</div>
					<p className="mt-2 text-xl text-white leading-relaxed">{card!.front}</p>
					{revealed && (
						<div className="mt-6 border-t border-white/10 pt-4">
							<div className="text-xs uppercase tracking-widest text-aws-orange/80">Resposta</div>
							<p className="mt-2 text-zinc-200 leading-relaxed">{card!.back}</p>
						</div>
					)}
				</div>
				<div className="mt-6 flex flex-wrap items-center gap-2 justify-between">
					<div className="flex gap-2">
						<Button variant="ghost" onClick={prevCard} disabled={idx === 0}>← Anterior</Button>
						<Button variant="ghost" onClick={nextCard} disabled={idx === total - 1}>Próximo →</Button>
					</div>
					{!revealed ? (
						<Button onClick={() => setRevealed(true)}>Revelar resposta</Button>
					) : (
						<div className="flex gap-2">
							<Button variant="ghost" onClick={() => mark('review')} className="border-amber-400/40 text-amber-200">Revisar mais</Button>
							<Button onClick={() => mark('know')}>Sei essa ✓</Button>
						</div>
					)}
				</div>
			</Card>

			{finished && (
				<Card className="mt-6 border-aws-orange/40 bg-aws-orange/5">
					<CardTitle>Resumo da sessão</CardTitle>
					<p className="mt-2 text-zinc-300">Você marcou {knownCount} como dominados e {reviewCount} para revisar de novo.</p>
					<div className="mt-4 flex gap-2">
						<Button onClick={restart} variant="ghost">Refazer</Button>
						<Link href={`/trilhas/${slug}/${modulo}/perguntas`} className="inline-flex items-center rounded-md bg-aws-orange px-3 py-1.5 text-sm font-medium text-zinc-900">Ir para perguntas rápidas</Link>
					</div>
				</Card>
			)}

			<div className="mt-8">
				<Link href={`/trilhas/${slug}/${modulo}`} className="text-sm text-zinc-400 hover:text-white">← Voltar ao módulo</Link>
			</div>
		</div>
	)
}
