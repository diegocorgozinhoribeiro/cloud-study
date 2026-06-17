'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api, type Certification, type Module } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { Card, CardTitle, Badge, ProgressBar } from '@/components/ui/Card'
import { EnrollButton } from '@/components/EnrollButton'

export default function TrilhaPage() {
	const params = useParams<{ slug: string }>()
	const slug = params.slug
	const { user } = useAuth()
	const [data, setData] = useState<{ certification: Certification; modules: Module[] } | null>(null)
	const [completed, setCompleted] = useState<Set<string>>(new Set())
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		api
			.certification(slug)
			.then((d) => setData(d))
			.catch(() => setError('Trilha não encontrada'))
	}, [slug])

	useEffect(() => {
		if (!user) return
		api.listProgress().then((d) => setCompleted(new Set(d.completedModuleIds))).catch(() => {})
	}, [user])

	if (error) {
		return (
			<div className="mx-auto max-w-3xl px-6 py-20 text-center">
				<h1 className="text-2xl text-white">Trilha não encontrada</h1>
				<Link href="/certificacoes" className="mt-4 inline-block text-aws-orange">← Voltar</Link>
			</div>
		)
	}
	if (!data) {
		return <div className="mx-auto max-w-5xl px-6 py-20 text-zinc-400">Carregando trilha...</div>
	}

	const { certification: cert, modules: mods } = data
	const totalMin = mods.reduce((acc, m) => acc + (m.estimatedMinutes ?? 0), 0)
	const doneCount = mods.filter((m) => completed.has(m.id)).length
	const progressPct = mods.length ? Math.round((doneCount / mods.length) * 100) : 0

	return (
		<div className="mx-auto max-w-5xl px-6 py-12">
			<header className="mb-10">
				<div className="flex items-center gap-2 text-xs uppercase tracking-widest text-aws-orange/90">
					<span>{cert.provider}</span>
					<span>·</span>
					<span>{cert.level}</span>
					<span>·</span>
					<span>{cert.code}</span>
				</div>
				<h1 className="mt-3 text-3xl md:text-5xl font-bold text-white">{cert.title}</h1>
				<p className="mt-4 text-zinc-300 max-w-3xl">{cert.description}</p>

				<div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
					<span className="px-3 py-1 rounded-full bg-white/5 text-zinc-300">📖 {mods.length} módulos</span>
					<span className="px-3 py-1 rounded-full bg-white/5 text-zinc-300">⏱️ ~{Math.round(totalMin / 60)}h</span>
					<EnrollButton certSlug={cert.slug} />
				</div>

				{user && (
					<div className="mt-5 max-w-md">
						<div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
							<span>Seu progresso</span>
							<span>{doneCount}/{mods.length} · {progressPct}%</span>
						</div>
						<ProgressBar value={doneCount} max={mods.length || 1} />
					</div>
				)}
			</header>

			{/* 2 boxes: Flashcards & Simulado */}
			<section className="grid md:grid-cols-2 gap-4 mb-12">
				<Link href={`/trilhas/${cert.slug}/flashcards`} className="group">
					<Card className="h-full transition border-aws-orange/0 group-hover:border-aws-orange/40">
						<div className="text-4xl">🃏</div>
						<CardTitle className="mt-3 group-hover:text-aws-orange transition">Flashcards</CardTitle>
						<p className="text-sm text-zinc-400 mt-1">Revisão ativa com múltipla escolha. Vire o card, marque se acertou e mantenha consistência.</p>
						<div className="mt-3 text-xs text-aws-orange">Treinar →</div>
					</Card>
				</Link>
				<Link href={`/trilhas/${cert.slug}/simulado`} className="group">
					<Card className="h-full transition border-aws-orange/0 group-hover:border-aws-orange/40">
						<div className="text-4xl">📝</div>
						<CardTitle className="mt-3 group-hover:text-aws-orange transition">Simulado</CardTitle>
						<p className="text-sm text-zinc-400 mt-1">Questões no formato da prova. Ao final, perfomance, domínios fracos e plano de revisão.</p>
						<div className="mt-3 text-xs text-aws-orange">Começar →</div>
					</Card>
				</Link>
			</section>

			<h2 className="text-xl font-semibold text-white mb-4">Módulos da trilha</h2>
			<div className="space-y-3">
				{mods.map((m) => {
					const isDone = completed.has(m.id)
					return (
						<Link key={m.id} href={`/trilhas/${cert.slug}/${m.slug}`} className="block">
							<Card className="hover:border-aws-orange/40 transition">
								<div className="flex items-start justify-between gap-4">
									<div className="flex-1">
										<div className="flex items-center gap-2 mb-1">
											<Badge variant="orange">Módulo {m.order}</Badge>
											<Badge variant="muted">{m.domain}</Badge>
											{isDone && <Badge variant="success">✓ Concluído</Badge>}
										</div>
										<CardTitle>{m.title}</CardTitle>
										<p className="text-sm text-zinc-400 mt-1">{m.summary}</p>
									</div>
									<div className="text-xs text-zinc-500 whitespace-nowrap">⏱️ {m.estimatedMinutes} min</div>
								</div>
							</Card>
						</Link>
					)
				})}
			</div>

			<div className="mt-12">
				<Link href="/certificacoes" className="text-sm text-zinc-400 hover:text-white">← Voltar ao catálogo</Link>
			</div>
		</div>
	)
}
