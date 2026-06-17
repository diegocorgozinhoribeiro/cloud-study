'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { ModuleFrontmatter } from '@/lib/content'
import { progressKey, getCompletedSet } from '@/lib/progress'

export function ModuleList({
	certSlug,
	modules,
}: {
	certSlug: string
	modules: ModuleFrontmatter[]
}) {
	const [completed, setCompleted] = useState<Set<string>>(new Set())

	useEffect(() => {
		setCompleted(getCompletedSet(certSlug))
		const onStorage = () => setCompleted(getCompletedSet(certSlug))
		window.addEventListener('storage', onStorage)
		return () => window.removeEventListener('storage', onStorage)
	}, [certSlug])

	const total = modules.length
	const done = modules.filter((m) => completed.has(m.slug)).length
	const pct = total === 0 ? 0 : Math.round((done / total) * 100)

	return (
		<div>
			<div className="mb-6">
				<div className="flex items-center justify-between text-sm text-zinc-400 mb-2">
					<span>Progresso</span>
					<span>
						{done}/{total} módulos · {pct}%
					</span>
				</div>
				<div className="h-2 rounded-full bg-white/5 overflow-hidden">
					<div
						className="h-full bg-aws-orange transition-all"
						style={{ width: `${pct}%` }}
					/>
				</div>
			</div>

			<ol className="space-y-3">
				{modules.map((m) => {
					const isDone = completed.has(m.slug)
					return (
						<li key={m.slug}>
							<Link
								href={`/trilhas/${certSlug}/${m.slug}`}
								className="flex items-center gap-4 rounded-2xl border border-white/5 bg-white/[0.02] p-4 hover:bg-white/[0.05] transition group"
							>
								<div
									className={`w-10 h-10 shrink-0 rounded-full grid place-items-center text-sm font-semibold ${
										isDone
											? 'bg-green-500/20 text-green-300'
											: 'bg-aws-orange/10 text-aws-orange'
									}`}
								>
									{isDone ? '✓' : m.order}
								</div>
								<div className="flex-1 min-w-0">
									<div className="text-white font-medium group-hover:text-aws-orange transition-colors">
										{m.title}
									</div>
									<div className="text-xs text-zinc-500 mt-0.5">
										{m.domain} · {m.estimatedMinutes} min
									</div>
								</div>
								<span className="text-zinc-500 group-hover:text-white transition">→</span>
							</Link>
						</li>
					)
				})}
			</ol>
		</div>
	)
}
