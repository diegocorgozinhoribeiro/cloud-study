'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardTitle } from '@/components/ui/Card'

// Evita pre-render estático (Next 14 exige Suspense em volta de useSearchParams).
export const dynamic = 'force-dynamic'

function LoginForm() {
	const router = useRouter()
	const sp = useSearchParams()
	const next = sp.get('next') ?? '/perfil'
	const { setUser } = useAuth()
	const { push } = useToast()
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [busy, setBusy] = useState(false)
	const [errorMsg, setErrorMsg] = useState<string | null>(null)

	async function submit(e: React.FormEvent) {
		e.preventDefault()
		setBusy(true)
		setErrorMsg(null)
		try {
			const d = await api.login(email, password)
			setUser(d.user)
			push({ kind: 'success', message: 'Bem-vindo de volta!' })
			router.push(next)
		} catch (e: any) {
			const raw = String(e?.message ?? 'Erro ao entrar')
			const friendly =
				/credenciais|invalid/i.test(raw)
					? 'E-mail ou senha incorretos. Confira os dados ou crie uma conta.'
					: raw
			setErrorMsg(friendly)
			push({ kind: 'error', message: friendly })
		} finally {
			setBusy(false)
		}
	}

	return (
		<Card>
			<CardTitle>Entrar</CardTitle>
			<form onSubmit={submit} className="mt-4 flex flex-col gap-3" noValidate>
				{errorMsg && (
					<div
						role="alert"
						aria-live="polite"
						className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200"
					>
						{errorMsg}
					</div>
				)}
				<Input
					label="E-mail"
					type="email"
					required
					value={email}
					onChange={(e) => { setEmail(e.target.value); if (errorMsg) setErrorMsg(null) }}
					autoComplete="email"
				/>
				<Input
					label="Senha"
					type="password"
					required
					value={password}
					onChange={(e) => { setPassword(e.target.value); if (errorMsg) setErrorMsg(null) }}
					autoComplete="current-password"
				/>
				<Button type="submit" loading={busy} className="mt-2">Entrar</Button>
			</form>
			<p className="mt-4 text-xs text-zinc-400">Não tem conta? <Link href="/signup" className="text-aws-orange">Criar conta</Link></p>
		</Card>
	)
}

export default function LoginPage() {
	return (
		<div className="mx-auto max-w-md px-6 py-16">
			<Suspense fallback={<Card><CardTitle>Entrar</CardTitle><p className="mt-2 text-sm text-zinc-400">Carregando…</p></Card>}>
				<LoginForm />
			</Suspense>
		</div>
	)
}
