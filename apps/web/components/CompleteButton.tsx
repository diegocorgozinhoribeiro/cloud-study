'use client'

import { useEffect, useState } from 'react'
import { getCompletedSet, setCompleted } from '@/lib/progress'

export function CompleteButton({
	certSlug,
	moduleSlug,
}: {
	certSlug: string
	moduleSlug: string
}) {
	const [done, setDone] = useState(false)

	useEffect(() => {
		setDone(getCompletedSet(certSlug).has(moduleSlug))
	}, [certSlug, moduleSlug])

	function toggle() {
		setCompleted(certSlug, moduleSlug, !done)
		setDone(!done)
	}

	return (
		<button
			onClick={toggle}
			className={`px-5 py-2.5 rounded-full font-semibold text-sm transition ${
				done
					? 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
					: 'bg-aws-orange text-aws-night hover:bg-orange-300'
			}`}
		>
			{done ? '✓ Módulo concluído' : 'Marcar como concluído'}
		</button>
	)
}
