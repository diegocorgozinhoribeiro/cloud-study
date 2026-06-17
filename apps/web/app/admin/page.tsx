'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAuth } from '@/lib/auth-context'
import { Card, CardTitle } from '@/components/ui/Card'

export default function AdminHomePage() {
	const router = useRouter()
	const { user, loading } = useAuth()

	useEffect(() => {
		if (loading) return
		if (!user) router.push('/login?next=/admin')
		else if (user.role !== 'admin') router.push('/perfil')
	}, [user, loading, router])

	if (!user || user.role !== 'admin') return null

	return (
		<div className="mx-auto max-w-5xl px-6 py-12">
			<h1 className="text-3xl font-bold text-white">Admin</h1>
			<p className="mt-2 text-zinc-400">Gerenciar certificações, módulos e recursos.</p>

			<div className="mt-8 grid md:grid-cols-2 gap-4">
				<Link href="/admin/certificacoes">
					<Card className="hover:border-aws-orange/40 transition">
						<div className="text-3xl">🎯</div>
						<CardTitle className="mt-3">Certificações</CardTitle>
						<p className="text-sm text-zinc-400 mt-1">Criar, editar e arquivar trilhas.</p>
					</Card>
				</Link>
				<Link href="/admin/modulos">
					<Card className="hover:border-aws-orange/40 transition">
						<div className="text-3xl">📖</div>
						<CardTitle className="mt-3">Módulos e recursos</CardTitle>
						<p className="text-sm text-zinc-400 mt-1">Criar módulos, vincular MDX e adicionar vídeos/docs.</p>
					</Card>
				</Link>
			</div>

			<Card className="mt-8">
				<CardTitle>Como adicionar uma nova trilha</CardTitle>
				<ol className="mt-3 text-sm text-zinc-300 space-y-2 list-decimal list-inside">
					<li>Criar a certificação em <Link href="/admin/certificacoes" className="text-aws-orange">Certificações</Link>.</li>
					<li>Criar arquivos MDX em <code className="text-aws-orange">packages/content/&lt;slug&gt;/01-xxx.mdx</code>...</li>
					<li>Em <Link href="/admin/modulos" className="text-aws-orange">Módulos</Link>, selecionar a cert e cadastrar cada módulo (apontando o <code>mdxPath</code>).</li>
					<li>Adicionar recursos (vídeos, docs) em cada módulo via formulário inline.</li>
					<li>Para popular flashcards/simulado: editar <code>packages/db/data/*.json</code> e rodar <code>pnpm db:seed</code>.</li>
				</ol>
			</Card>
		</div>
	)
}
