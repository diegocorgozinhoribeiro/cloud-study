'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardTitle } from '@/components/ui/Card'

export default function SignupPage() {
	const router = useRouter()
	const { setUser } = useAuth()
	const { push } = useToast()
	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [busy, setBusy] = useState(false)
	const [errorMsg, setErrorMsg] = useState<string | null>(null)

	async function submit(e: React.FormEvent) {
		e.preventDefault()
		setBusy(true)
		setErrorMsg(null)
		try {
			const d = await api.register(email, password, name || undefined)
			setUser(d.user)
			push({ kind: 'success', message: 'Conta criada! Bons estudos.' })
			router.push('/certificacoes')
		} catch (e: any) {
			const raw = String(e?.message ?? 'Erro ao criar conta')
			const friendly = /já cadastrado|exists|409/i.test(raw)
				? 'Este e-mail já está cadastrado. Use a tela de login.'
				: raw
			setErrorMsg(friendly)
			push({ kind: 'error', message: friendly })
		} finally {
			setBusy(false)
		}
	}

	return (
		<div className="mx-auto max-w-md px-6 py-16">
			<Card>
				<CardTitle>Criar conta</CardTitle>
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
					<Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
					<Input label="E-mail" type="email" required value={email} onChange={(e) => { setEmail(e.target.value); if (errorMsg) setErrorMsg(null) }} autoComplete="email" />
					<Input label="Senha" type="password" required minLength={8} value={password} onChange={(e) => { setPassword(e.target.value); if (errorMsg) setErrorMsg(null) }} autoComplete="new-password" hint="Mínimo 8 caracteres" />
					<Button type="submit" loading={busy} className="mt-2">Criar conta</Button>
				</form>
				<p className="mt-4 text-xs text-zinc-400">Já tem conta? <Link href="/login" className="text-aws-orange">Entrar</Link></p>
			</Card>
		</div>
	)
}
