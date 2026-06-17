import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'
import * as schema from './schema.js'

function loadEnv() {
	for (const dir of [process.cwd(), resolve(process.cwd(), '..', '..'), resolve(process.cwd(), '..')]) {
		const p = resolve(dir, '.env')
		if (!existsSync(p)) continue
		let raw = readFileSync(p, 'utf8')
		if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1)
		for (const line of raw.split(/\r?\n/)) {
			const t = line.trim()
			if (!t || t.startsWith('#')) continue
			const eq = t.indexOf('=')
			if (eq === -1) continue
			const k = t.slice(0, eq).trim()
			let v = t.slice(eq + 1).trim()
			if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
				v = v.slice(1, -1)
			}
			if (!process.env[k]) process.env[k] = v
		}
		break
	}
}

loadEnv()

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
	throw new Error('DATABASE_URL não definida. Configure packages/db/.env (UTF-8 sem BOM).')
}

const sql = neon(connectionString)
export const db = drizzle(sql, { schema })
