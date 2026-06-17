'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { api, type StartExamResult } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Card, CardTitle, Badge, ProgressBar } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

type Mode = 'quick' | 'full'

export default function SimuladoPage() {
	const params = useParams<{ slug: string }>()
	const slug = params.slug
	const { user, loading: authLoading } = useAuth()
	const { push } = useToast()
	const router = useRouter()

	const [exam, setExam] = useState<StartExamResult | null>(null)
	const [answers, setAnswers] = useState<Record<string, string[]>>({})
	const [current, setCurrent] = useState(0)
	const [startedAt, setStartedAt] = useState<number | null>(null)
	const [elapsed, setElapsed] = useState(0)
	const [busy, setBusy] = useState(false)

	useEffect(() => {
		if (!startedAt) return
		const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000)
		return () => clearInterval(t)
	}, [startedAt])

	async function start(mode: Mode) {
		if (!user) {
			router.push(`/login?next=/trilhas/${slug}/simulado`)
			return
		}
		setBusy(true)
		try {
			const result = await api.startExam(slug, { mode, count: mode === 'quick' ? 10 : undefined })
			setExam(result)
			setAnswers({})
			setCurrent(0)
			setStartedAt(Date.now())
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Erro ao iniciar simulado' })
		} finally {
			setBusy(false)
		}
	}

	async function submit() {
		if (!exam || !startedAt) return
		setBusy(true)
		try {
			const payload = exam.questions.map((q) => ({
				questionId: q.id,
				selectedLetters: answers[q.id] ?? [],
			}))
			const duration = Math.floor((Date.now() - startedAt) / 1000)
			const result = await api.submitExam(exam.attemptId, payload, duration)
			router.push(`/trilhas/${slug}/simulado/resultado/${result.attemptId}`)
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Erro ao enviar simulado' })
		} finally {
			setBusy(false)
		}
	}

	function toggle(qId: string, letter: string, multi: boolean) {
		setAnswers((prev) => {
			const cur = prev[qId] ?? []
			if (multi) {
				return cur.includes(letter) ? { ...prev, [qId]: cur.filter((x) => x !== letter) } : { ...prev, [qId]: [...cur, letter] }
			}
			return { ...prev, [qId]: cur.includes(letter) ? [] : [letter] }
		})
	}

	const answeredCount = useMemo(() => exam ? exam.questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length : 0, [exam, answers])

	// ---- Start screen ----
	if (!exam) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-12">
				<Link href={`/trilhas/${slug}`} className="text-xs text-zinc-400 hover:text-white">← Voltar à trilha</Link>
				<h1 className="mt-3 text-3xl font-bold text-white">Simulado</h1>
				<p className="mt-2 text-zinc-400 max-w-xl">Escolha o formato. Ao final você recebe pontuação, gabarito comentado, breakdown por domínio e plano de revisão.</p>

				{!user && !authLoading && (
					<Card className="mt-6 border-aws-orange/30 bg-aws-orange/5">
						<p className="text-sm text-zinc-200">Você precisa estar logado para fazer simulados (a gente salva seu histórico e analisa seus pontos fracos).</p>
						<Link href={`/login?next=/trilhas/${slug}/simulado`} className="mt-3 inline-block"><Button>Entrar</Button></Link>
					</Card>
				)}

				<div className="mt-8 grid md:grid-cols-2 gap-4">
					<button disabled={busy} onClick={() => start('quick')} className="text-left">
						<Card className="h-full hover:border-aws-orange/40 transition">
							<div className="text-3xl">⚡</div>
							<CardTitle className="mt-3">Simulado rápido</CardTitle>
							<p className="text-sm text-zinc-400 mt-1">10 questões aleatórias. ~15 minutos.</p>
							<Badge variant="muted" className="mt-3">10 questões</Badge>
						</Card>
					</button>
					<button disabled={busy} onClick={() => start('full')} className="text-left">
						<Card className="h-full hover:border-aws-orange/40 transition">
							<div className="text-3xl">🎯</div>
							<CardTitle className="mt-3">Simulado completo</CardTitle>
							<p className="text-sm text-zinc-400 mt-1">Banco inteiro embaralhado. Aproximação do volume da prova.</p>
							<Badge variant="orange" className="mt-3">Banco completo</Badge>
						</Card>
					</button>
				</div>

				<Card className="mt-8">
					<CardTitle>Como funciona</CardTitle>
					<ul className="mt-3 text-sm text-zinc-300 space-y-1.5 list-disc list-inside">
						<li>Questões de múltipla escolha (algumas com múltiplas respostas).</li>
						<li>Sem penalidade por chute (igual à prova oficial AWS).</li>
						<li>Você pode pular e voltar quantas vezes quiser antes de finalizar.</li>
						<li>No final: pontuação, domínios fracos, gabarito comentado e módulos pra revisar.</li>
					</ul>
				</Card>
			</div>
		)
	}

	// ---- Take screen ----
	const q = exam.questions[current]
	const sel = answers[q.id] ?? []

	return (
		<div className="mx-auto max-w-3xl px-6 py-12">
			<div className="flex items-center justify-between text-xs text-zinc-400">
				<span>{exam.certification.code} · Simulado</span>
				<span>⏱️ {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
			</div>
			<div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
				<span>Questão {current + 1} de {exam.questions.length}</span>
				<span>Respondidas: {answeredCount}/{exam.questions.length}</span>
			</div>
			<div className="mt-2"><ProgressBar value={current + 1} max={exam.questions.length} /></div>

			<Card className="mt-6">
				<div className="flex items-center gap-2 mb-3">
					<Badge variant="orange">{q.domain}</Badge>
					{q.multipleAnswers && <Badge variant="muted">Múltiplas respostas</Badge>}
				</div>
				<CardTitle className="text-lg leading-relaxed">{q.question}</CardTitle>

				<div className="mt-5 space-y-2">
					{q.options.map((opt) => {
						const on = sel.includes(opt.letter)
						return (
							<button
								key={opt.id}
								onClick={() => toggle(q.id, opt.letter, q.multipleAnswers)}
								className={`w-full text-left rounded-lg border p-3 text-sm transition ${on ? 'border-aws-orange/40 bg-aws-orange/10 text-white' : 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'}`}
							>
								<span className="mr-2 font-semibold text-aws-orange">{opt.letter})</span>
								{opt.text}
							</button>
						)
					})}
				</div>
			</Card>

			<div className="mt-6 flex items-center justify-between gap-3">
				<Button variant="secondary" disabled={current === 0} onClick={() => setCurrent((c) => Math.max(0, c - 1))}>← Anterior</Button>
				{current < exam.questions.length - 1 ? (
					<Button onClick={() => setCurrent((c) => Math.min(exam.questions.length - 1, c + 1))}>Próxima →</Button>
				) : (
					<Button onClick={submit} loading={busy}>Finalizar simulado</Button>
				)}
			</div>

			{/* Question nav grid */}
			<div className="mt-8">
				<div className="text-xs text-zinc-400 mb-2">Navegar:</div>
				<div className="flex flex-wrap gap-1.5">
					{exam.questions.map((qq, i) => {
						const done = (answers[qq.id]?.length ?? 0) > 0
						const isCur = i === current
						return (
							<button
								key={qq.id}
								onClick={() => setCurrent(i)}
								className={`h-8 w-8 rounded text-xs font-medium transition ${isCur ? 'bg-aws-orange text-aws-night' : done ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-white/5 text-white/60 border border-white/10 hover:bg-white/10'}`}
							>
								{i + 1}
							</button>
						)
					})}
				</div>
			</div>
		</div>
	)
}
