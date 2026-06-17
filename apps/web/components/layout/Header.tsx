'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Card'

export function Header() {
	const { user, loading, logout } = useAuth()
	const router = useRouter()

	return (
		<header className="sticky top-0 z-30 border-b border-white/5 bg-aws-night/80 backdrop-blur">
			<div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
				<Link href="/" className="flex items-center gap-2 text-white">
					<span className="flex h-8 w-8 items-center justify-center rounded-md bg-aws-orange text-aws-night font-bold">A</span>
					<span className="font-semibold">AWS Study</span>
				</Link>

				<nav className="hidden items-center gap-6 text-sm text-white/70 md:flex">
					<Link href="/certificacoes" className="hover:text-white">Certificações</Link>
					{user && (
						<Link href="/minhas-trilhas" className="hover:text-white">Minhas trilhas</Link>
					)}
					{user?.role === 'admin' && (
						<Link href="/admin" className="hover:text-white flex items-center gap-2">
							Admin <Badge variant="orange">staff</Badge>
						</Link>
					)}
				</nav>

				<div className="flex items-center gap-2">
					{loading ? (
						<div className="h-8 w-20 animate-pulse rounded-md bg-white/5" />
					) : user ? (
						<>
							<Link href="/perfil" className="text-sm text-white/80 hover:text-white">
								{user.name || user.email}
							</Link>
							<Button
								variant="ghost"
								size="sm"
								onClick={async () => {
									await logout()
									router.push('/')
								}}
							>
								Sair
							</Button>
						</>
					) : (
						<>
							<Link href="/login"><Button variant="ghost" size="sm">Entrar</Button></Link>
							<Link href="/signup"><Button size="sm">Criar conta</Button></Link>
						</>
					)}
				</div>
			</div>
		</header>
	)
}
