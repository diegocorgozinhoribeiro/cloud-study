'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api, type Enrollment } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Button } from '@/components/ui/Button'
import { Card, CardTitle, Badge, ProgressBar } from '@/components/ui/Card'

export default function PerfilPage() {
	const router = useRouter()
	const { user, loading, setUser } = useAuth()
	const { push } = useToast()
	const [enrollments, setEnrollments] = useState<Enrollment[]>([])

	useEffect(() => {
		if (loading) return
		if (!user) {
			router.push('/login?next=/perfil')
			return
		}
		api.listEnrollments().then((d) => setEnrollments(d.enrollments)).catch(() => {})
	}, [user, loading, router])

	async function logout() {
		await api.logout()
		setUser(null)
		push({ kind: 'info', message: 'Até logo!' })
		router.push('/')
	}

	if (!user) return null

	return (
		<div className="mx-auto max-w-4xl px-6 py-12">
			<h1 className="text-3xl font-bold text-white">Meu perfil</h1>

			<Card className="mt-6">
				<div className="flex items-center justify-between gap-4">
					<div>
						<div className="text-xs text-zinc-400 uppercase tracking-wider">Conta</div>
						<div className="text-lg font-semibold text-white mt-1">{user.name ?? user.email}</div>
						<div className="text-sm text-zinc-400">{user.email}</div>
						{user.role === 'admin' && <Badge variant="orange" className="mt-2">Admin</Badge>}
					</div>
					<Button variant="secondary" onClick={logout}>Sair</Button>
				</div>
			</Card>

			<div className="mt-8">
				<div className="flex items-center justify-between mb-3">
					<h2 className="text-xl font-semibold text-white">Minhas trilhas</h2>
					<Link href="/certificacoes" className="text-xs text-aws-orange">Catálogo →</Link>
				</div>
				{enrollments.length === 0 ? (
					<Card><p className="text-sm text-zinc-300">Você ainda não está inscrito em nenhuma trilha. <Link href="/certificacoes" className="text-aws-orange">Ver catálogo</Link></p></Card>
				) : (
					<div className="grid md:grid-cols-2 gap-3">
						{enrollments.map((e) => (
							<Link key={e.certId} href={`/trilhas/${e.slug}`}>
								<Card className="hover:border-aws-orange/40 transition">
									<div className="flex items-center gap-2 mb-1">
										<Badge variant="orange">{e.code}</Badge>
										<Badge variant="muted">{e.level}</Badge>
									</div>
									<CardTitle>{e.title}</CardTitle>
									<div className="mt-3">
										<ProgressBar value={e.progress.done} max={Math.max(e.progress.total, 1)} />
									</div>
								</Card>
							</Link>
						))}
					</div>
				)}
			</div>
		</div>
	)
}
