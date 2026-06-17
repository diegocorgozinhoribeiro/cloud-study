import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { db, users } from '@aws-study/db'
import { eq } from 'drizzle-orm'

export interface AuthedRequest extends Request {
	userId?: string
	userRole?: string
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
	const token = req.cookies?.session
	if (!token) return res.status(401).json({ error: 'Não autenticado' })
	try {
		const secret = process.env.JWT_SECRET ?? 'dev-secret'
		const payload = jwt.verify(token, secret) as { sub: string }
		req.userId = payload.sub
		const [u] = await db.select({ role: users.role }).from(users).where(eq(users.id, payload.sub)).limit(1)
		req.userRole = u?.role ?? 'user'
		next()
	} catch {
		return res.status(401).json({ error: 'Sessão inválida' })
	}
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
	if (req.userRole !== 'admin') return res.status(403).json({ error: 'Apenas admin' })
	next()
}
