'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

type Toast = { id: number; kind: 'success' | 'error' | 'info'; message: string }

const ToastContext = createContext<{ push: (t: Omit<Toast, 'id'>) => void } | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
	const [toasts, setToasts] = useState<Toast[]>([])

	const push = useCallback((t: Omit<Toast, 'id'>) => {
		const id = Date.now() + Math.random()
		setToasts((prev) => [...prev, { ...t, id }])
		setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3500)
	}, [])

	const value = useMemo(() => ({ push }), [push])

	return (
		<ToastContext.Provider value={value}>
			{children}
			<div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
				{toasts.map((t) => (
					<div
						key={t.id}
						className={`min-w-[240px] rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur ${
							t.kind === 'success'
								? 'border-green-500/40 bg-green-500/10 text-green-100'
								: t.kind === 'error'
									? 'border-red-500/40 bg-red-500/10 text-red-100'
									: 'border-white/20 bg-white/5 text-white'
						}`}
					>
						{t.message}
					</div>
				))}
			</div>
		</ToastContext.Provider>
	)
}

export function useToast() {
	const ctx = useContext(ToastContext)
	if (!ctx) throw new Error('useToast deve estar dentro de <ToastProvider>')
	return ctx
}
