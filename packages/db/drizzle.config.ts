import type { Config } from 'drizzle-kit'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

function loadEnv() {
	const envPath = resolve(process.cwd(), '.env')
	if (!existsSync(envPath)) return
	let raw = readFileSync(envPath, 'utf8')
	if (raw.charCodeAt(0) === 0xfeff) raw = raw.slice(1) // strip BOM
	for (const line of raw.split(/\r?\n/)) {
		const trimmed = line.trim()
		if (!trimmed || trimmed.startsWith('#')) continue
		const eq = trimmed.indexOf('=')
		if (eq === -1) continue
		const key = trimmed.slice(0, eq).trim()
		let value = trimmed.slice(eq + 1).trim()
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1)
		}
		if (!process.env[key]) process.env[key] = value
	}
}

loadEnv()

const url = process.env.DATABASE_URL
if (!url) {
	throw new Error(
		'DATABASE_URL não foi carregada. Verifique que packages/db/.env existe, está em UTF-8 SEM BOM e tem DATABASE_URL="..." em uma linha.',
	)
}
console.log('[drizzle.config] DATABASE_URL detectada (host):', new URL(url).host)

export default {
	schema: './schema.ts',
	out: './migrations',
	dialect: 'postgresql',
	dbCredentials: { url },
} satisfies Config
