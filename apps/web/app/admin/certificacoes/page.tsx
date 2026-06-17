'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api, type Certification } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Card, CardTitle, Badge } from '@/components/ui/Card'

const EMPTY = { slug: '', code: '', title: '', provider: 'AWS', level: 'Foundational', description: '', active: true }

export default function AdminCertsPage() {
	const router = useRouter()
	const { user, loading } = useAuth()
	const { push } = useToast()
	const [certs, setCerts] = useState<Certification[]>([])
	const [creating, setCreating] = useState(false)
	const [form, setForm] = useState<Partial<Certification>>(EMPTY)
	const [editing, setEditing] = useState<string | null>(null)
	const [busy, setBusy] = useState(false)

	useEffect(() => {
		if (loading) return
		if (!user) router.push('/login?next=/admin/certificacoes')
		else if (user.role !== 'admin') router.push('/perfil')
	}, [user, loading, router])

	async function load() {
		const d = await api.adminCerts()
		setCerts(d.certifications)
	}
	useEffect(() => { if (user?.role === 'admin') load() }, [user])

	async function save() {
		setBusy(true)
		try {
			if (editing) {
				await api.adminUpdateCert(editing, form)
				push({ kind: 'success', message: 'Atualizado' })
			} else {
				await api.adminCreateCert(form)
				push({ kind: 'success', message: 'Criado' })
			}
			setCreating(false)
			setEditing(null)
			setForm(EMPTY)
			await load()
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Erro' })
		} finally {
			setBusy(false)
		}
	}

	async function remove(id: string) {
		if (!confirm('Deletar certificação e todos os módulos vinculados?')) return
		await api.adminDeleteCert(id)
		push({ kind: 'info', message: 'Deletado' })
		load()
	}

	if (!user || user.role !== 'admin') return null

	return (
		<div className="mx-auto max-w-5xl px-6 py-12">
			<div className="flex items-center justify-between">
				<div>
					<Link href="/admin" className="text-xs text-zinc-400 hover:text-white">← Admin</Link>
					<h1 className="mt-2 text-3xl font-bold text-white">Certificações</h1>
				</div>
				<Button onClick={() => { setForm(EMPTY); setEditing(null); setCreating(true) }}>+ Nova</Button>
			</div>

			{(creating || editing) && (
				<Card className="mt-6">
					<CardTitle>{editing ? 'Editar' : 'Nova certificação'}</CardTitle>
					<div className="mt-3 grid md:grid-cols-2 gap-3">
						<Input label="Slug" value={form.slug ?? ''} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} hint="ex: ai-practitioner" />
						<Input label="Código" value={form.code ?? ''} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} hint="ex: AIF-C01" />
						<Input label="Título" value={form.title ?? ''} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
						<Input label="Provider" value={form.provider ?? ''} onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))} hint="AWS, GCP, Azure, Databricks" />
						<Input label="Nível" value={form.level ?? ''} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))} hint="Foundational, Associate, Professional" />
						<div className="flex items-center gap-2 mt-6">
							<input type="checkbox" checked={form.active ?? true} onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))} id="active" />
							<label htmlFor="active" className="text-sm text-zinc-300">Ativa (visível no catálogo)</label>
						</div>
					</div>
					<div className="mt-3">
						<Textarea label="Descrição" value={form.description ?? ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
					</div>
					<div className="mt-4 flex items-center gap-2">
						<Button onClick={save} loading={busy}>Salvar</Button>
						<Button variant="ghost" onClick={() => { setCreating(false); setEditing(null); setForm(EMPTY) }}>Cancelar</Button>
					</div>
				</Card>
			)}

			<div className="mt-6 space-y-3">
				{certs.map((c) => (
					<Card key={c.id}>
						<div className="flex items-start justify-between gap-3">
							<div className="flex-1">
								<div className="flex items-center gap-2 mb-1">
									<Badge variant="orange">{c.code}</Badge>
									<Badge variant="muted">{c.provider} · {c.level}</Badge>
									{c.active ? <Badge variant="success">Ativa</Badge> : <Badge variant="muted">Arquivada</Badge>}
								</div>
								<CardTitle>{c.title}</CardTitle>
								<p className="text-sm text-zinc-400 mt-1">{c.description}</p>
								<div className="text-xs text-zinc-500 mt-2">slug: {c.slug}</div>
							</div>
							<div className="flex flex-col gap-2">
								<Button size="sm" variant="secondary" onClick={() => { setForm(c); setEditing(c.id); setCreating(false) }}>Editar</Button>
								<Button size="sm" variant="danger" onClick={() => remove(c.id)}>Deletar</Button>
							</div>
						</div>
					</Card>
				))}
			</div>
		</div>
	)
}
