import { db, users } from './index.js'
import { eq } from 'drizzle-orm'

async function main() {
	const email = process.argv[2]
	if (!email) {
		console.error('Uso: pnpm db:make-admin <email>')
		process.exit(1)
	}

	const result = await db
		.update(users)
		.set({ role: 'admin' })
		.where(eq(users.email, email))
		.returning({ id: users.id, email: users.email, role: users.role })

	if (result.length === 0) {
		console.error(`❌ Usuário ${email} não encontrado. Cadastre-se primeiro em /signup.`)
		process.exit(1)
	}

	console.log(`✅ ${result[0].email} agora é admin.`)
}

main().catch((err) => {
	console.error(err)
	process.exit(1)
})
