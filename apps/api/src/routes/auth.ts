import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { db, users } from '@aws-study/db'
import { eq } from 'drizzle-orm'
import { requireAuth, type AuthedRequest } from '../middlewares/auth.js'

export const authRouter = Router()

const credentialsSchema = z.object({
	email: z.string().email(),
	password: z.string().min(8),
	name: z.string().min(1).optional(),
})

const COOKIE_NAME = 'session'
const COOKIE_MAX_AGE = 1000 * 60 * 60 * 24 * 7

function setSessionCookie(res: import('express').Response, userId: string) {
	const secret = process.env.JWT_SECRET ?? 'dev-secret'
	const token = jwt.sign({ sub: userId }, secret, { expiresIn: '7d' })
	// Em prod (NODE_ENV=production) usamos sameSite=none + secure pra permitir
	// que o cookie sirva entre o domínio do web e o da api (cross-site no Render).
	const isProd = process.env.NODE_ENV === 'production'
	res.cookie(COOKIE_NAME, token, {
		httpOnly: true,
		secure: isProd || process.env.COOKIE_SECURE === 'true',
		sameSite: isProd ? 'none' : 'lax',
		maxAge: COOKIE_MAX_AGE,
		path: '/',
	})
}

function publicUser(u: { id: string; email: string; name: string | null; role: string }) {
	return { id: u.id, email: u.email, name: u.name, role: u.role }
}

authRouter.post('/register', async (req, res, next) => {
	try {
		const { email, password, name } = credentialsSchema.parse(req.body)
		const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)
		if (existing) return res.status(409).json({ error: 'E-mail já cadastrado' })
		const passwordHash = await bcrypt.hash(password, 10)
		const [user] = await db
			.insert(users)
			.values({ email, passwordHash, name })
			.returning({ id: users.id, email: users.email, name: users.name, role: users.role })
		setSessionCookie(res, user.id)
		res.status(201).json({ user: publicUser(user) })
	} catch (err) {
		next(err)
	}
})

authRouter.post('/login', async (req, res, next) => {
	try {
		const { email, password } = credentialsSchema.parse(req.body)
		const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
		if (!user) return res.status(401).json({ error: 'Credenciais inválidas' })
		const ok = await bcrypt.compare(password, user.passwordHash)
		if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' })
		setSessionCookie(res, user.id)
		res.json({ user: publicUser(user) })
	} catch (err) {
		next(err)
	}
})

authRouter.post('/logout', (_req, res) => {
	res.clearCookie(COOKIE_NAME, { path: '/' })
	res.json({ ok: true })
})

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res, next) => {
	try {
		const [user] = await db
			.select({ id: users.id, email: users.email, name: users.name, role: users.role })
			.from(users)
			.where(eq(users.id, req.userId!))
			.limit(1)
		if (!user) return res.status(401).json({ error: 'Sessão inválida' })
		res.json({ user })
	} catch (err) {
		next(err)
	}
})
