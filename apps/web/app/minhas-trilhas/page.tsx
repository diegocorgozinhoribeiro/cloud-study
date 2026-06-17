'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api, type Enrollment } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { Card, CardTitle, Badge, ProgressBar } from '@/components/ui/Card'

export default function MinhasTrilhasPage() {
	const router = useRouter()
	const { user, loading } = useAuth()
	const [enrollments, setEnrollments] = useState<Enrollment[] | null>(null)

	useEffect(() => {
		if (loading) return
		if (!user) {
			router.push('/login?next=/minhas-trilhas')
			return
		}
		api.listEnrollments().then((d) => setEnrollments(d.enrollments)).catch(() => setEnrollments([]))
	}, [user, loading, router])

	if (!user || !enrollments) {
		return <div className="mx-auto max-w-3xl px-6 py-20 text-zinc-400">Carregando...</div>
	}

	return (
		<div className="mx-auto max-w-5xl px-6 py-12">
			<h1 className="text-3xl font-bold text-white">Minhas trilhas</h1>
			<p className="mt-2 text-zinc-400">Acompanhe o progresso das trilhas em que você está inscrito.</p>

			{enrollments.length === 0 ? (
				<Card className="mt-6">
					<p className="text-sm text-zinc-300">Você ainda não tem nenhuma trilha. <Link href="/certificacoes" className="text-aws-orange">Explorar catálogo →</Link></p>
				</Card>
			) : (
				<div className="mt-6 grid md:grid-cols-2 gap-4">
					{enrollments.map((e) => {
						const pct = e.progress.total ? Math.round((e.progress.done / e.progress.total) * 100) : 0
						return (
							<Link key={e.certId} href={`/trilhas/${e.slug}`}>
								<Card className="hover:border-aws-orange/40 transition">
									<div className="flex items-center gap-2 mb-2">
										<Badge variant="orange">{e.code}</Badge>
										<Badge variant="muted">{e.provider} · {e.level}</Badge>
									</div>
									<CardTitle>{e.title}</CardTitle>
									<div className="mt-4">
										<div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
											<span>Progresso</span>
											<span>{e.progress.done}/{e.progress.total} · {pct}%</span>
										</div>
										<ProgressBar value={e.progress.done} max={Math.max(e.progress.total, 1)} />
									</div>
									<div className="mt-3 text-xs text-zinc-500">Inscrito em {new Date(e.enrolledAt).toLocaleDateString('pt-BR')}</div>
								</Card>
							</Link>
						)
					})}
				</div>
			)}
		</div>
	)
}
