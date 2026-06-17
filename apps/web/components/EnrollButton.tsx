'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { useToast } from '@/lib/toast'
import { Button } from '@/components/ui/Button'

export function EnrollButton({ certSlug }: { certSlug: string }) {
	const { user } = useAuth()
	const { push } = useToast()
	const [enrolled, setEnrolled] = useState(false)
	const [busy, setBusy] = useState(false)
	const [loaded, setLoaded] = useState(false)

	useEffect(() => {
		if (!user) {
			setLoaded(true)
			return
		}
		api.listEnrollments()
			.then((d) => {
				setEnrolled(d.enrollments.some((e) => e.slug === certSlug))
				setLoaded(true)
			})
			.catch(() => setLoaded(true))
	}, [user, certSlug])

	if (!user) {
		return (
			<Link href={`/login?next=/trilhas/${certSlug}`}>
				<Button size="sm" variant="secondary">Entrar para inscrever</Button>
			</Link>
		)
	}
	if (!loaded) return null

	async function toggle() {
		setBusy(true)
		try {
			if (enrolled) {
				await api.unenroll(certSlug)
				setEnrolled(false)
				push({ kind: 'info', message: 'Inscrição removida' })
			} else {
				await api.enroll(certSlug)
				setEnrolled(true)
				push({ kind: 'success', message: 'Inscrito na trilha!' })
			}
		} catch (e: any) {
			push({ kind: 'error', message: e?.message ?? 'Erro' })
		} finally {
			setBusy(false)
		}
	}

	return (
		<Button onClick={toggle} loading={busy} size="sm" variant={enrolled ? 'secondary' : 'primary'}>
			{enrolled ? 'Inscrito ✓' : 'Inscrever-se'}
		</Button>
	)
}
