'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { YouTubeEmbed } from '@/components/YouTubeEmbed'
import { CompleteButton } from '@/components/CompleteButton'

export type ReaderSection = {
	title: string
	body: string // markdown sem o cabeçalho ##
	kind: 'step' | 'extra'
	icon?: string
}

export type ReaderVideo = { title: string; url: string }
export type ReaderResource = { title: string; url: string; type?: string }

export type ModuleReaderProps = {
	certSlug: string
	moduleSlug: string
	moduleTitle: string
	domain: string
	currentIndex: number // ordem do módulo (1-based)
	total: number // total de módulos da trilha
	estimatedMinutes: number
	introMarkdown: string // texto antes do primeiro ##
	sections: ReaderSection[]
	videos: ReaderVideo[]
	resources: ReaderResource[]
	prev?: { slug: string; title: string } | null
	next?: { slug: string; title: string } | null
}

const markdownComponents = {
	table: (props: any) => (
		<div className="table-wrap">
			<table {...props} />
		</div>
	),
}

function MD({ children }: { children: string }) {
	return (
		<div className="prose-aws">
			<ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
				{children}
			</ReactMarkdown>
		</div>
	)
}

export function ModuleReader(props: ModuleReaderProps) {
	const {
		certSlug,
		moduleSlug,
		moduleTitle,
		domain,
		currentIndex,
		total,
		estimatedMinutes,
		introMarkdown,
		sections,
		videos,
		resources,
		prev,
		next,
	} = props

	const steps = useMemo(() => sections.filter((s) => s.kind === 'step'), [sections])
	const extras = useMemo(() => sections.filter((s) => s.kind === 'extra'), [sections])

	// step 0 = intro; steps 1..N = sections.step
	const totalSteps = 1 + steps.length
	const [stepIdx, setStepIdx] = useState(0)
	const [openExtra, setOpenExtra] = useState<Record<string, boolean>>({})

	const pct = Math.round(((stepIdx + 1) / totalSteps) * 100)
	const onLastStep = stepIdx === totalSteps - 1

	function goPrev() {
		if (stepIdx > 0) {
			setStepIdx((i) => i - 1)
			scrollTopSoft()
		}
	}
	function goNext() {
		if (stepIdx < totalSteps - 1) {
			setStepIdx((i) => i + 1)
			scrollTopSoft()
		}
	}
	function scrollTopSoft() {
		if (typeof window !== 'undefined') window.scrollTo({ top: 200, behavior: 'smooth' })
	}

	useEffect(() => {
		function onKey(ev: KeyboardEvent) {
			const el = document.activeElement as HTMLElement | null
			if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
			if (ev.key === 'ArrowRight') { ev.preventDefault(); goNext() }
			else if (ev.key === 'ArrowLeft') { ev.preventDefault(); goPrev() }
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [stepIdx, totalSteps])

	const currentTitle = stepIdx === 0 ? 'Introdução' : steps[stepIdx - 1].title
	const currentBody = stepIdx === 0 ? introMarkdown : steps[stepIdx - 1].body

	return (
		<article className="mx-auto max-w-3xl px-6 py-12">
			{/* HEADER */}
			<div className="text-xs uppercase tracking-widest text-aws-orange/90 mb-2">
				{domain} · Módulo {currentIndex}/{total}
			</div>
			<h1 className="text-3xl md:text-4xl font-bold text-white">{moduleTitle}</h1>
			<div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-400">
				<span className="px-2 py-1 rounded-full bg-white/5">⏱️ {estimatedMinutes} min</span>
				<span className="px-2 py-1 rounded-full bg-white/5">📖 {totalSteps} etapas</span>
				{extras.length > 0 && (
					<span className="px-2 py-1 rounded-full bg-white/5">🧪 {extras.length} práticas</span>
				)}
			</div>

			{/* CARDS DE PRÁTICA */}
			<section className="mt-6 grid gap-4 sm:grid-cols-2">
				<Link
					href={`/trilhas/${certSlug}/${moduleSlug}/flashcards`}
					className="group rounded-2xl border border-aws-orange/30 bg-gradient-to-br from-aws-orange/15 to-transparent p-4 hover:border-aws-orange/60 transition"
				>
					<div className="flex items-center gap-3">
						<span className="text-2xl">🃏</span>
						<div>
							<div className="text-white font-semibold">Flashcards do módulo</div>
							<div className="text-xs text-zinc-300">Revisão ativa dos conceitos</div>
						</div>
					</div>
				</Link>
				<Link
					href={`/trilhas/${certSlug}/${moduleSlug}/perguntas`}
					className="group rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/10 to-transparent p-4 hover:border-emerald-400/60 transition"
				>
					<div className="flex items-center gap-3">
						<span className="text-2xl">⚡</span>
						<div>
							<div className="text-white font-semibold">Perguntas rápidas</div>
							<div className="text-xs text-zinc-300">Q&A curto pra fixar</div>
						</div>
					</div>
				</Link>
			</section>

			{/* PROGRESS */}
			<div className="mt-8 sticky top-2 z-10 rounded-xl border border-white/10 bg-zinc-950/70 backdrop-blur px-4 py-3">
				<div className="flex items-center justify-between text-xs text-zinc-300">
					<span>
						Etapa <strong className="text-white">{stepIdx + 1}</strong> de {totalSteps} ·
						<span className="ml-1 text-aws-orange">{currentTitle}</span>
					</span>
					<span className="text-zinc-400">{pct}%</span>
				</div>
				<div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
					<div
						className="h-full rounded-full bg-aws-orange transition-all"
						style={{ width: `${pct}%` }}
					/>
				</div>
				<div className="mt-3 flex flex-wrap gap-1">
					{Array.from({ length: totalSteps }).map((_, i) => {
						const label = i === 0 ? 'Intro' : steps[i - 1]?.title
						return (
							<button
								key={i}
								onClick={() => { setStepIdx(i); scrollTopSoft() }}
								title={label}
								className={`text-[10px] px-2 py-0.5 rounded-full border transition ${
									i === stepIdx
										? 'bg-aws-orange text-aws-night border-aws-orange'
										: i < stepIdx
											? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
											: 'bg-white/5 text-zinc-400 border-white/10 hover:bg-white/10'
								}`}
							>
								{i + 1}
							</button>
						)
					})}
				</div>
			</div>

			{/* STEP CONTENT */}
			<section className="mt-6 rounded-2xl border border-white/5 bg-white/[0.02] p-6">
				<div className="text-xs uppercase tracking-widest text-aws-orange/80 mb-2">{currentTitle}</div>
				<MD>{currentBody}</MD>
				<div className="mt-6 flex items-center justify-between gap-2 border-t border-white/5 pt-4">
					<button
						onClick={goPrev}
						disabled={stepIdx === 0}
						className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-200 hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed"
					>
						← Anterior
					</button>
					<span className="text-xs text-zinc-500 hidden sm:block">
						dica: use as teclas ← / →
					</span>
					{onLastStep ? (
						<button
							onClick={() => {
								document.getElementById('extras-anchor')?.scrollIntoView({ behavior: 'smooth' })
							}}
							className="rounded-full bg-aws-orange px-4 py-2 text-sm font-semibold text-aws-night hover:bg-orange-300"
						>
							Ir para práticas ↓
						</button>
					) : (
						<button
							onClick={goNext}
							className="rounded-full bg-aws-orange px-4 py-2 text-sm font-semibold text-aws-night hover:bg-orange-300"
						>
							Próxima etapa →
						</button>
					)}
				</div>
			</section>

			{/* EXTRAS - accordion */}
			<div id="extras-anchor" className="scroll-mt-24" />
			{extras.length > 0 && (
				<section className="mt-10">
					<h2 className="text-xl font-semibold text-white mb-3">🧪 Práticas e aprofundamento</h2>
					<p className="text-sm text-zinc-400 mb-4">Clique para expandir. Ótimo pra revisitar depois.</p>
					<div className="space-y-3">
						{extras.map((s, i) => {
							const key = `${i}-${s.title}`
							const open = !!openExtra[key]
							return (
								<div key={key} className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
									<button
										onClick={() => setOpenExtra((m) => ({ ...m, [key]: !open }))}
										className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition"
									>
										<div className="flex items-center gap-3">
											<span className="text-xl">{s.icon ?? '🔍'}</span>
											<span className="font-semibold text-white">{s.title}</span>
										</div>
										<span className={`text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
									</button>
									{open && (
										<div className="border-t border-white/5 px-5 py-4">
											<MD>{s.body}</MD>
										</div>
									)}
								</div>
							)
						})}
					</div>
				</section>
			)}

			{/* VÍDEOS */}
			{videos.length > 0 && (
				<section className="mt-12">
					<h2 className="text-xl font-semibold text-white mb-4">🎥 Vídeos recomendados</h2>
					<div className="space-y-4">
						{videos.map((v, i) => (
							<YouTubeEmbed key={`${v.url}-${i}`} title={v.title} url={v.url} />
						))}
					</div>
				</section>
			)}

			{/* REFERÊNCIAS */}
			{resources.length > 0 && (
				<section className="mt-12">
					<h2 className="text-xl font-semibold text-white mb-4">🔗 Referências</h2>
					<ul className="space-y-2">
						{resources.map((r, i) => (
							<li key={`${r.url}-${i}`}>
								<a
									href={r.url}
									target="_blank"
									rel="noopener noreferrer"
									className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 hover:bg-white/[0.05] transition"
								>
									<span className="text-aws-orange">→</span>
									<span className="text-zinc-200 flex-1">{r.title}</span>
									{r.type && <span className="text-[10px] uppercase tracking-wider text-zinc-500">{r.type}</span>}
								</a>
							</li>
						))}
					</ul>
				</section>
			)}

			{/* CONCLUSÃO */}
			<div className="mt-12 flex items-center justify-between gap-3">
				<CompleteButton certSlug={certSlug} moduleSlug={moduleSlug} />
			</div>

			<nav className="mt-12 grid grid-cols-2 gap-3 border-t border-white/5 pt-6">
				<div>
					{prev && (
						<Link
							href={`/trilhas/${certSlug}/${prev.slug}`}
							className="block rounded-xl border border-white/5 bg-white/[0.02] p-3 hover:bg-white/[0.05]"
						>
							<div className="text-xs text-zinc-500">← Anterior</div>
							<div className="text-zinc-200">{prev.title}</div>
						</Link>
					)}
				</div>
				<div>
					{next && (
						<Link
							href={`/trilhas/${certSlug}/${next.slug}`}
							className="block rounded-xl border border-white/5 bg-white/[0.02] p-3 hover:bg-white/[0.05] text-right"
						>
							<div className="text-xs text-zinc-500">Próximo →</div>
							<div className="text-zinc-200">{next.title}</div>
						</Link>
					)}
				</div>
			</nav>

			<div className="mt-10">
				<Link href={`/trilhas/${certSlug}`} className="text-sm text-zinc-400 hover:text-white">
					← Voltar para a trilha
				</Link>
			</div>
		</article>
	)
}
