'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { api, type Flashcard } from '@/lib/api'
import { Card, CardTitle, Badge, ProgressBar } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

function shuffle<T>(arr: T[]): T[] {
	const a = [...arr]
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1))
		;[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}

function sampleDistractors<T>(pool: T[], correctIdx: number, count: number): number[] {
	const others = pool.map((_, i) => i).filter((i) => i !== correctIdx)
	return shuffle(others).slice(0, count)
}

export default function FlashcardsPage() {
	const params = useParams<{ slug: string }>()
	const slug = params.slug
	const [cert, setCert] = useState<{ slug: string; code: string; title: string } | null>(null)
	const [cards, setCards] = useState<Flashcard[] | null>(null)
	const [domain, setDomain] = useState<string>('all')
	const [idx, setIdx] = useState(0)
	const [picked, setPicked] = useState<number | null>(null)
	const [stats, setStats] = useState<{ shown: number; correct: number }>({ shown: 0, correct: 0 })

	useEffect(() => {
		api.flashcards(slug).then((d) => {
			setCert({ slug: d.certification.slug, code: d.certification.code, title: d.certification.title })
			setCards(d.flashcards)
		})
	}, [slug])

	const domains = useMemo(() => {
		if (!cards) return []
		return Array.from(new Set(cards.map((c) => c.domain)))
	}, [cards])

	const filtered = useMemo(() => {
		if (!cards) return []
		return domain === 'all' ? cards : cards.filter((c) => c.domain === domain)
	}, [cards, domain])

	const current = filtered[idx]

	// Generate 3 distractors from other cards' backs in the same set
	const options = useMemo(() => {
		if (!current || filtered.length < 2) return null
		const pool = filtered
		const correctIdx = pool.findIndex((c) => c.id === current.id)
		const dIdxs = sampleDistractors(pool, correctIdx, Math.min(3, pool.length - 1))
		const opts = shuffle([
			{ text: current.back, correct: true },
			...dIdxs.map((i) => ({ text: pool[i].back, correct: false })),
		])
		return opts
	}, [current, filtered])

	function pick(i: number) {
		if (picked !== null || !options) return
		setPicked(i)
		setStats((s) => ({ shown: s.shown + 1, correct: s.correct + (options[i].correct ? 1 : 0) }))
	}

	function next() {
		setPicked(null)
		setIdx((i) => (i + 1) % Math.max(filtered.length, 1))
	}

	function reset() {
		setIdx(0)
		setPicked(null)
		setStats({ shown: 0, correct: 0 })
	}

	if (!cards) {
		return <div className="mx-auto max-w-3xl px-6 py-20 text-zinc-400">Carregando flashcards...</div>
	}

	if (filtered.length === 0) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-20">
				<h1 className="text-2xl text-white">Sem flashcards para esse filtro</h1>
				<button onClick={() => setDomain('all')} className="mt-4 text-aws-orange">Ver todos</button>
			</div>
		)
	}

	return (
		<div className="mx-auto max-w-3xl px-6 py-12">
			<div className="flex items-center gap-2 text-xs text-zinc-400">
				<Link href={`/trilhas/${slug}`} className="hover:text-white">← Voltar à trilha</Link>
			</div>
			<h1 className="mt-3 text-3xl font-bold text-white">Flashcards · {cert?.code}</h1>
			<p className="mt-2 text-zinc-400">Revisão ativa em formato de múltipla escolha. Escolha a definição correta para cada gatilho.</p>

			<div className="mt-6 flex flex-wrap items-center gap-2">
				<button
					onClick={() => { setDomain('all'); reset() }}
					className={`px-3 py-1 rounded-full text-xs border ${domain === 'all' ? 'border-aws-orange/40 bg-aws-orange/10 text-aws-orange' : 'border-white/10 bg-white/5 text-white/70'}`}
				>
					Todos ({cards.length})
				</button>
				{domains.map((d) => {
					const count = cards.filter((c) => c.domain === d).length
					return (
						<button
							key={d}
							onClick={() => { setDomain(d); reset() }}
							className={`px-3 py-1 rounded-full text-xs border ${domain === d ? 'border-aws-orange/40 bg-aws-orange/10 text-aws-orange' : 'border-white/10 bg-white/5 text-white/70'}`}
						>
							{d} ({count})
						</button>
					)
				})}
			</div>

			<div className="mt-6">
				<div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
					<span>Card {idx + 1} de {filtered.length}</span>
					<span>Acertos: {stats.correct}/{stats.shown}</span>
				</div>
				<ProgressBar value={idx + 1} max={filtered.length} />
			</div>

			<Card className="mt-6">
				<div className="flex items-center gap-2 mb-3">
					<Badge variant="orange">{current?.domain}</Badge>
				</div>
				<CardTitle className="text-xl">{current?.front}</CardTitle>

				<div className="mt-5 space-y-2">
					{options?.map((opt, i) => {
						const isPicked = picked === i
						const show = picked !== null
						const isCorrect = opt.correct
						let cls = 'border-white/10 bg-white/5 hover:bg-white/10'
						if (show) {
							if (isCorrect) cls = 'border-green-500/40 bg-green-500/10'
							else if (isPicked) cls = 'border-red-500/40 bg-red-500/10'
							else cls = 'border-white/5 bg-white/5 opacity-60'
						}
						return (
							<button
								key={i}
								disabled={picked !== null}
								onClick={() => pick(i)}
								className={`w-full text-left rounded-lg border p-3 text-sm text-zinc-200 transition ${cls}`}
							>
								<span className="mr-2 text-zinc-400">{String.fromCharCode(65 + i)})</span>
								{opt.text}
								{show && isCorrect && <span className="ml-2 text-xs text-green-300">✓ correta</span>}
								{show && !isCorrect && isPicked && <span className="ml-2 text-xs text-red-300">✗</span>}
							</button>
						)
					})}
				</div>

				{picked !== null && (
					<div className="mt-5 flex items-center justify-between">
						<button onClick={reset} className="text-xs text-zinc-400 hover:text-white">Recomeçar</button>
						<Button onClick={next}>Próximo →</Button>
					</div>
				)}
			</Card>
		</div>
	)
}
