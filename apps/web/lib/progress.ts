// Progresso local (MVP). Em fases futuras isso sincroniza com /progress da API.
export function progressKey(certSlug: string) {
	return `aws-study:progress:${certSlug}`
}

export function getCompletedSet(certSlug: string): Set<string> {
	if (typeof window === 'undefined') return new Set()
	try {
		const raw = localStorage.getItem(progressKey(certSlug))
		if (!raw) return new Set()
		const arr = JSON.parse(raw) as string[]
		return new Set(arr)
	} catch {
		return new Set()
	}
}

export function setCompleted(certSlug: string, moduleSlug: string, done: boolean) {
	if (typeof window === 'undefined') return
	const set = getCompletedSet(certSlug)
	if (done) set.add(moduleSlug)
	else set.delete(moduleSlug)
	localStorage.setItem(progressKey(certSlug), JSON.stringify([...set]))
	window.dispatchEvent(new StorageEvent('storage', { key: progressKey(certSlug) }))
}
