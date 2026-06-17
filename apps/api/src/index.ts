import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import { authRouter } from './routes/auth.js'
import { certsRouter } from './routes/certs.js'
import { progressRouter } from './routes/progress.js'
import { enrollmentsRouter } from './routes/enrollments.js'
import { adminRouter } from './routes/admin.js'
import { adminModulesRouter } from './routes/admin-modules.js'
import { flashcardsRouter } from './routes/flashcards.js'
import { examsRouter } from './routes/exams.js'
import { moduleContentRouter } from './routes/module-content.js'
import { errorHandler } from './middlewares/error.js'
import '@aws-study/db'

const app = express()

// Limite maior pra suportar upload de MDX grande no admin
app.use(express.json({ limit: '4mb' }))
app.use(cookieParser())
app.use(
	cors({
		origin: process.env.WEB_URL ?? 'http://localhost:3000',
		credentials: true,
	}),
)

app.get('/health', (_req, res) => {
	res.json({ ok: true, service: 'aws-study-api', ts: new Date().toISOString() })
})

app.use('/auth', authRouter)
app.use('/certifications', certsRouter)
app.use('/progress', progressRouter)
app.use('/enrollments', enrollmentsRouter)
app.use('/admin', adminRouter)
app.use('/admin/modules', adminModulesRouter) // import / preview / source
app.use('/flashcards', flashcardsRouter)
app.use('/exams', examsRouter)
app.use('/modules', moduleContentRouter)

app.use(errorHandler)

const port = Number(process.env.PORT ?? 4000)
app.listen(port, () => {
	console.log(`API rodando em http://localhost:${port}`)
})
