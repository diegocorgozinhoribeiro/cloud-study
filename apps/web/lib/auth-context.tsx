'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, type AppUser } from './api'

type AuthState = {
	user: AppUser | null
	loading: boolean
	login: (email: string, password: string) => Promise<AppUser>
	register: (email: string, password: string, name?: string) => Promise<AppUser>
	logout: () => Promise<void>
	refresh: () => Promise<void>
	setUser: (u: AppUser | null) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<AppUser | null>(null)
	const [loading, setLoading] = useState(true)

	const refresh = useCallback(async () => {
		try {
			const res = await api.me()
			setUser(res.user)
		} catch {
			setUser(null)
		}
	}, [])

	useEffect(() => {
		refresh().finally(() => setLoading(false))
	}, [refresh])

	const login = useCallback(async (email: string, password: string) => {
		const res = await api.login(email, password)
		setUser(res.user)
		return res.user
	}, [])

	const register = useCallback(async (email: string, password: string, name?: string) => {
		const res = await api.register(email, password, name)
		setUser(res.user)
		return res.user
	}, [])

	const logout = useCallback(async () => {
		await api.logout()
		setUser(null)
	}, [])

	const value = useMemo<AuthState>(
		() => ({ user, loading, login, register, logout, refresh, setUser }),
		[user, loading, login, register, logout, refresh],
	)

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
	const ctx = useContext(AuthContext)
	if (!ctx) throw new Error('useAuth deve estar dentro de <AuthProvider>')
	return ctx
}
