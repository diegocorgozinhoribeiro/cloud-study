'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { api, type Certification, type Module, type Resource } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Card, CardTitle, Badge } from '@/components/ui/Card'

const EMPTY_MOD: Partial<Module> = { slug: '', title: '', domain: '', order: 1, estimatedMinutes: 30, mdxPath: '', summary: '' }
const EMPTY_RES: Partial<Resource> = { type: 'video', title: '', url: '', order: 1 }

export default function AdminModulesPage() {
	const router = useRouter()
	const { user, loading } = useAuth()
	const { push } = useToast()
	const [certs, setCerts] = useState<Certification[]>([])
	const [certId, setCertId] = useState<string>('')
	const [modules, setModules] = useState<Module[]>([])
	const [resourcesByMod, setResourcesByMod] = useState<Record<string, Resource[]>>({})
	const [modForm, setModForm] = useState<Partial<Module>>(EMPTY_MOD)
	const [editingMod, setEditingMod] = useState<string | null>(null)
	const [creating, setCreating] = useState(false)
	const [resForm, setResForm] = useState<Record<string, Partial<Resource>>>({})
	const [busy, setBusy] = useState(false)

	useEffect(() => {
		if (loading) return
		if (!user) router.push('/login?next=/admin/modulos')
		else if (user.role !== 'admin') router.push('/perfil')
	}, [user, loading, router])

	useEffect(() => {
		if (user?.role === 'admin') {
			api.adminCerts().then((d) => {
				setCerts(d.certifications)
				if (!certId && d.certifications.length) setCertId(d.certifications[0].id)
			})
		}
	}, [user])

	async function loadMods() {
		if (!certId) return
		const d = await api.adminModules(certId)
		setModules(d.modules)
		const r = await api.adminResources()
		const byMod: Record<string, Resource[]> = {}
		r.resources.forEach((res) => { (byMod[res.moduleId] ??= []).push(res) })
		setResourcesByMod(byMod)
	}
	useEffect(() => { loadMods() }, [certId])

	async function saveMod() {
		setBusy(true)
		try {
			const payload = { ...modForm, certificationId: certId }
			if (editingMod) {
				await api.adminUpdateModule(editingMod, payload)
				push({ kind: 'success', message: 'Atualizado' })
			} else {
				await api.adminCreateModule(payload)
				push({ kind: 'success', message: 'Criado' })
			}
			setEditingMod(null); setCreating(false); setModForm(EMPTY_MOD)
			loadMods()
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Erro' })
		} finally {
			setBusy(false)
		}
	}

	async function removeMod(id: string) {
		if (!confirm('Deletar módulo?')) return
		await api.adminDeleteModule(id)
		push({ kind: 'info', message: 'Deletado' })
		loadMods()
	}

	async function addResource(modId: string) {
		const data = resForm[modId]
		if (!data?.title || !data?.url) {
			push({ kind: 'error', message: 'Título e URL obrigatórios' })
			return
		}
		await api.adminCreateResource({ ...data, moduleId: modId })
		setResForm((f) => ({ ...f, [modId]: EMPTY_RES }))
		loadMods()
	}

	async function removeResource(id: string) {
		await api.adminDeleteResource(id)
		loadMods()
	}

	if (!user || user.role !== 'admin') return null

	return (
		<div className="mx-auto max-w-5xl px-6 py-12">
			<Link href="/admin" className="text-xs text-zinc-400 hover:text-white">← Admin</Link>
			<h1 className="mt-2 text-3xl font-bold text-white">Módulos e recursos</h1>
			<div className="mt-3 rounded-xl border border-aws-orange/30 bg-aws-orange/10 px-4 py-3 text-sm text-zinc-100">
				<span className="font-semibold text-white">Novo:</span> upload de módulo via MDX com preview e flashcards/perguntas rápidas. <Link href="/admin/modulos/upload" className="ml-1 text-aws-orange underline">Abrir tela de upload →</Link>
			</div>

			<div className="mt-6 flex items-center gap-3">
				<label className="text-sm text-zinc-300">Trilha:</label>
				<select value={certId} onChange={(e) => setCertId(e.target.value)} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
					{certs.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
				</select>
				<Button onClick={() => { setModForm({ ...EMPTY_MOD, order: modules.length + 1 }); setEditingMod(null); setCreating(true) }}>+ Novo módulo</Button>
			</div>

			{(creating || editingMod) && (
				<Card className="mt-4">
					<CardTitle>{editingMod ? 'Editar módulo' : 'Novo módulo'}</CardTitle>
					<div className="mt-3 grid md:grid-cols-2 gap-3">
						<Input label="Slug" value={modForm.slug ?? ''} onChange={(e) => setModForm((f) => ({ ...f, slug: e.target.value }))} />
						<Input label="Ordem" type="number" value={modForm.order ?? 1} onChange={(e) => setModForm((f) => ({ ...f, order: Number(e.target.value) }))} />
						<Input label="Título" value={modForm.title ?? ''} onChange={(e) => setModForm((f) => ({ ...f, title: e.target.value }))} />
						<Input label="Domínio" value={modForm.domain ?? ''} onChange={(e) => setModForm((f) => ({ ...f, domain: e.target.value }))} hint="slug ou label" />
						<Input label="Tempo estimado (min)" type="number" value={modForm.estimatedMinutes ?? 30} onChange={(e) => setModForm((f) => ({ ...f, estimatedMinutes: Number(e.target.value) }))} />
						<Input label="mdxPath" value={modForm.mdxPath ?? ''} onChange={(e) => setModForm((f) => ({ ...f, mdxPath: e.target.value }))} hint="ex: ai-practitioner/01-fundamentos.mdx" />
					</div>
					<div className="mt-3"><Textarea label="Resumo" value={modForm.summary ?? ''} onChange={(e) => setModForm((f) => ({ ...f, summary: e.target.value }))} /></div>
					<div className="mt-4 flex items-center gap-2">
						<Button onClick={saveMod} loading={busy}>Salvar</Button>
						<Button variant="ghost" onClick={() => { setCreating(false); setEditingMod(null); setModForm(EMPTY_MOD) }}>Cancelar</Button>
					</div>
				</Card>
			)}

			<div className="mt-6 space-y-4">
				{modules.map((m) => (
					<Card key={m.id}>
						<div className="flex items-start justify-between gap-3">
							<div className="flex-1">
								<div className="flex items-center gap-2 mb-1">
									<Badge variant="muted">#{m.order}</Badge>
									<Badge variant="orange">{m.domain}</Badge>
									<Badge variant="muted">{m.estimatedMinutes} min</Badge>
								</div>
								<CardTitle>{m.title}</CardTitle>
								<p className="text-sm text-zinc-400 mt-1">{m.summary}</p>
								<div className="text-xs text-zinc-500 mt-2">slug: {m.slug} · mdx: {m.mdxPath}</div>
							</div>
							<div className="flex flex-col gap-2">
								<Button size="sm" variant="secondary" onClick={() => { setModForm(m); setEditingMod(m.id); setCreating(false) }}>Editar</Button>
								<Button size="sm" variant="danger" onClick={() => removeMod(m.id)}>Deletar</Button>
							</div>
						</div>

						<div className="mt-4 border-t border-white/5 pt-3">
							<div className="text-xs text-zinc-400 mb-2">Recursos vinculados</div>
							<ul className="space-y-1">
								{(resourcesByMod[m.id] ?? []).map((r) => (
									<li key={r.id} className="flex items-center justify-between text-sm">
										<span><Badge variant="muted">{r.type}</Badge> <a href={r.url} target="_blank" rel="noreferrer" className="ml-2 text-zinc-200 hover:text-aws-orange">{r.title}</a></span>
										<button onClick={() => removeResource(r.id)} className="text-xs text-red-400 hover:text-red-300">remover</button>
									</li>
								))}
							</ul>
							<div className="mt-3 grid md:grid-cols-4 gap-2">
								<select
									value={resForm[m.id]?.type ?? 'video'}
									onChange={(e) => setResForm((f) => ({ ...f, [m.id]: { ...(f[m.id] ?? EMPTY_RES), type: e.target.value as Resource['type'] } }))}
									className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-sm text-white"
								>
									<option value="video">video</option>
									<option value="doc">doc</option>
									<option value="article">article</option>
									<option value="github">github</option>
								</select>
								<input
									placeholder="Título"
									value={resForm[m.id]?.title ?? ''}
									onChange={(e) => setResForm((f) => ({ ...f, [m.id]: { ...(f[m.id] ?? EMPTY_RES), title: e.target.value } }))}
									className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-sm text-white"
								/>
								<input
									placeholder="URL"
									value={resForm[m.id]?.url ?? ''}
									onChange={(e) => setResForm((f) => ({ ...f, [m.id]: { ...(f[m.id] ?? EMPTY_RES), url: e.target.value } }))}
									className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-sm text-white"
								/>
								<Button size="sm" onClick={() => addResource(m.id)}>+ Adicionar</Button>
							</div>
						</div>
					</Card>
				))}
				{modules.length === 0 && <Card><p className="text-sm text-zinc-400">Sem módulos nessa trilha ainda.</p></Card>}
			</div>
		</div>
	)
}
