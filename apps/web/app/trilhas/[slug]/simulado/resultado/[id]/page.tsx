'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { api, type AttemptDetail } from '@/lib/api'
import { Card, CardTitle, Badge, ProgressBar } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

const DOMAIN_LABELS: Record<string, string> = {
	'fundamentos-ia-ml': 'Fundamentos de IA e ML',
	'generative-ai': 'Fundamentos de IA Generativa',
	'foundation-models-aplicacoes': 'Aplicações de Foundation Models',
	'ia-responsavel': 'IA Responsável',
	'seguranca-compliance-governanca': 'Segurança, Compliance e Governança',
	'estrategia-de-prova': 'Estratégia de prova',
}

function prettyDomain(d: string) {
	return DOMAIN_LABELS[d] ?? d
}

function scoreColor(pct: number) {
	if (pct >= 85) return 'text-green-400'
	if (pct >= 70) return 'text-aws-orange'
	if (pct >= 50) return 'text-yellow-400'
	return 'text-red-400'
}

function readiness(pct: number) {
	if (pct >= 85) return { label: 'Pronto para a prova', tone: 'success' as const, text: 'Foque em consistência e revisão fina.' }
	if (pct >= 75) return { label: 'Boa base', tone: 'orange' as const, text: 'Revisar serviço certo para caso certo e armadilhas de governança.' }
	if (pct >= 65) return { label: 'Zona de risco', tone: 'muted' as const, text: 'Volte aos módulos críticos antes de tentar de novo.' }
	return { label: 'Reforce a teoria', tone: 'muted' as const, text: 'Não ainda a hora de confiar só em simulados. Estude antes.' }
}

export default function ResultadoPage() {
	const params = useParams<{ slug: string; id: string }>()
	const [data, setData] = useState<AttemptDetail | null>(null)
	const [showAll, setShowAll] = useState(false)

	useEffect(() => {
		api.getAttempt(params.id).then((d) => setData(d)).catch(() => {})
	}, [params.id])

	const breakdown = useMemo(() => {
		if (!data) return [] as Array<{ domain: string; total: number; correct: number; pct: number }>
		return Object.entries(data.attempt.domainBreakdown ?? {})
			.map(([domain, v]) => ({ domain, total: v.total, correct: v.correct, pct: v.total ? Math.round((v.correct / v.total) * 100) : 0 }))
			.sort((a, b) => a.pct - b.pct)
	}, [data])

	const weakDomains = useMemo(() => breakdown.filter((b) => b.pct < 70).map((b) => b.domain), [breakdown])
	const modulesToReview = useMemo(() => {
		if (!data) return []
		return data.modules.filter((m) => weakDomains.includes(m.slug))
	}, [data, weakDomains])

	if (!data) {
		return <div className="mx-auto max-w-3xl px-6 py-20 text-zinc-400">Carregando resultado...</div>
	}

	const { attempt } = data
	const incorrect = data.items.filter((i) => !i.correct)
	const items = showAll ? data.items : incorrect
	const minutes = Math.floor(attempt.durationSec / 60)
	const seconds = attempt.durationSec % 60
	const ready = readiness(attempt.scorePct)

	return (
		<div className="mx-auto max-w-4xl px-6 py-12">
			<Link href={`/trilhas/${params.slug}`} className="text-xs text-zinc-400 hover:text-white">← Voltar à trilha</Link>
			<h1 className="mt-3 text-3xl font-bold text-white">Resultado do simulado</h1>
			<p className="mt-1 text-sm text-zinc-400">{data.certification?.code} · {attempt.mode === 'quick' ? 'Rápido' : attempt.mode === 'domain' ? 'Por domínio' : 'Completo'} · {minutes}m {seconds}s</p>

			{/* Score hero */}
			<Card className="mt-6">
				<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
					<div>
						<div className="text-xs text-zinc-400 uppercase tracking-wider">Sua pontuação</div>
						<div className={`mt-1 text-6xl font-bold ${scoreColor(attempt.scorePct)}`}>{attempt.scorePct}%</div>
						<div className="mt-1 text-sm text-zinc-300">{attempt.correctCount} / {attempt.questionCount} corretas</div>
					</div>
					<div className="md:max-w-sm">
						<Badge variant={ready.tone}>{ready.label}</Badge>
						<p className="mt-2 text-sm text-zinc-300">{ready.text}</p>
						<p className="mt-2 text-xs text-zinc-500">Heurística de estudo, não equivale ao score escalado oficial da AWS (700/1000 é a aprovação real).</p>
					</div>
				</div>
			</Card>

			{/* Domain breakdown */}
			<Card className="mt-6">
				<CardTitle>Performance por domínio</CardTitle>
				<p className="text-sm text-zinc-400 mt-1">Acertos por área da prova. Mire ≥ 75% em cada domínio para a prova oficial.</p>
				<div className="mt-4 space-y-4">
					{breakdown.map((b) => (
						<div key={b.domain}>
							<div className="flex items-center justify-between text-sm">
								<span className="text-zinc-200">{prettyDomain(b.domain)}</span>
								<span className={`font-semibold ${scoreColor(b.pct)}`}>{b.correct}/{b.total} · {b.pct}%</span>
							</div>
							<div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/5">
								<div
									className={`h-full rounded-full ${b.pct >= 75 ? 'bg-green-500' : b.pct >= 50 ? 'bg-aws-orange' : 'bg-red-500'}`}
									style={{ width: `${b.pct}%` }}
								/>
							</div>
						</div>
					))}
				</div>
			</Card>

			{/* Plan / modules to review */}
			<Card className="mt-6">
				<CardTitle>Plano de revisão sugerido</CardTitle>
				{modulesToReview.length > 0 ? (
					<>
						<p className="text-sm text-zinc-400 mt-1">Domínios abaixo de 70%. Revise estes módulos antes de tentar de novo:</p>
						<div className="mt-4 grid md:grid-cols-2 gap-3">
							{modulesToReview.map((m) => (
								<Link key={m.id} href={`/trilhas/${params.slug}/${m.slug}`} className="block">
									<div className="rounded-lg border border-white/10 bg-white/5 p-3 hover:border-aws-orange/40 transition">
										<div className="text-xs text-aws-orange">{m.domain}</div>
										<div className="text-sm font-semibold text-white">{m.title}</div>
										<div className="text-xs text-zinc-400 mt-1">{m.summary}</div>
									</div>
								</Link>
							))}
						</div>
					</>
				) : (
					<p className="text-sm text-green-300 mt-2">✨ Você passou de 70% em todos os domínios. Continue revisando flashcards e refaça o simulado para consistência.</p>
				)}
			</Card>

			{/* Question review */}
			<div className="mt-8 flex items-center justify-between">
				<h2 className="text-xl font-semibold text-white">Gabarito comentado</h2>
				<div className="flex items-center gap-2 text-xs">
					<button onClick={() => setShowAll(false)} className={`px-2 py-1 rounded ${!showAll ? 'bg-aws-orange/20 text-aws-orange' : 'text-zinc-400'}`}>Só erros ({incorrect.length})</button>
					<button onClick={() => setShowAll(true)} className={`px-2 py-1 rounded ${showAll ? 'bg-aws-orange/20 text-aws-orange' : 'text-zinc-400'}`}>Todas ({data.items.length})</button>
				</div>
			</div>

			<div className="mt-4 space-y-4">
				{items.length === 0 ? (
					<Card><p className="text-sm text-green-300">🎉 Zero erros nesse simulado!</p></Card>
				) : items.map((it, idx) => {
					const correctLetters = it.options.filter((o) => o.correct).map((o) => o.letter)
					return (
						<Card key={it.questionId}>
							<div className="flex items-center gap-2 mb-2">
								<Badge variant={it.correct ? 'success' : 'muted'}>{it.correct ? '✓ Correta' : '✗ Errou'}</Badge>
								<Badge variant="orange">{prettyDomain(it.domain)}</Badge>
								{it.multipleAnswers && <Badge variant="muted">Múltiplas respostas</Badge>}
							</div>
							<div className="text-sm text-zinc-200">{it.question}</div>
							<div className="mt-3 space-y-1.5">
								{it.options.map((o) => {
									const picked = it.selectedLetters.includes(o.letter)
									let cls = 'border-white/5 bg-white/[0.02] text-zinc-300'
									if (o.correct) cls = 'border-green-500/30 bg-green-500/10 text-green-200'
									else if (picked) cls = 'border-red-500/30 bg-red-500/10 text-red-200'
									return (
										<div key={o.letter} className={`rounded-md border p-2 text-xs ${cls}`}>
											<span className="font-semibold mr-2">{o.letter})</span>
											{o.text}
											{o.correct && <span className="ml-2 text-green-300">← correta</span>}
											{picked && !o.correct && <span className="ml-2 text-red-300">← sua resposta</span>}
										</div>
									)
								})}
							</div>
							{it.explanation && (
								<div className="mt-3 rounded-md border border-aws-orange/20 bg-aws-orange/5 p-3 text-xs text-zinc-200">
									<div className="text-aws-orange font-semibold mb-1">Explicação</div>
									{it.explanation}
								</div>
							)}
						</Card>
					)
				})}
			</div>

			<div className="mt-10 flex flex-wrap items-center gap-3">
				<Link href={`/trilhas/${params.slug}/simulado`}><Button>Fazer outro simulado</Button></Link>
				<Link href={`/trilhas/${params.slug}/flashcards`}><Button variant="secondary">Revisar com flashcards</Button></Link>
				<Link href={`/trilhas/${params.slug}`}><Button variant="ghost">Voltar à trilha</Button></Link>
			</div>
		</div>
	)
}
