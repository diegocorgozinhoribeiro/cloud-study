import { pgTable, text, integer, timestamp, boolean, uuid, primaryKey, jsonb } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
	id: uuid('id').defaultRandom().primaryKey(),
	email: text('email').notNull().unique(),
	passwordHash: text('password_hash').notNull(),
	name: text('name'),
	role: text('role').notNull().default('user'),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const certifications = pgTable('certifications', {
	id: uuid('id').defaultRandom().primaryKey(),
	slug: text('slug').notNull().unique(),
	code: text('code').notNull(),
	title: text('title').notNull(),
	provider: text('provider').notNull(),
	level: text('level').notNull(),
	description: text('description').notNull(),
	active: boolean('active').notNull().default(true),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const modules = pgTable('modules', {
	id: uuid('id').defaultRandom().primaryKey(),
	certificationId: uuid('certification_id').notNull().references(() => certifications.id, { onDelete: 'cascade' }),
	slug: text('slug').notNull(),
	title: text('title').notNull(),
	domain: text('domain').notNull(),
	order: integer('order').notNull(),
	estimatedMinutes: integer('estimated_minutes').notNull().default(45),
	mdxPath: text('mdx_path').notNull(),
	summary: text('summary').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const resources = pgTable('resources', {
	id: uuid('id').defaultRandom().primaryKey(),
	moduleId: uuid('module_id').notNull().references(() => modules.id, { onDelete: 'cascade' }),
	type: text('type').notNull(),
	title: text('title').notNull(),
	url: text('url').notNull(),
	order: integer('order').notNull().default(0),
})

export const enrollments = pgTable(
	'enrollments',
	{
		userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
		certificationId: uuid('certification_id').notNull().references(() => certifications.id, { onDelete: 'cascade' }),
		enrolledAt: timestamp('enrolled_at', { withTimezone: true }).defaultNow().notNull(),
		targetDate: timestamp('target_date', { withTimezone: true }),
	},
	(t) => ({ pk: primaryKey({ columns: [t.userId, t.certificationId] }) })
)

export const userProgress = pgTable(
	'user_progress',
	{
		userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
		moduleId: uuid('module_id').notNull().references(() => modules.id, { onDelete: 'cascade' }),
		completedAt: timestamp('completed_at', { withTimezone: true }).defaultNow().notNull(),
		notes: text('notes'),
	},
	(t) => ({ pk: primaryKey({ columns: [t.userId, t.moduleId] }) })
)

// ------------------ Flashcards ------------------
// moduleId é OPCIONAL: quando null, é flashcard do certificado todo (visão geral).
// Quando preenchido, é flashcard exclusivo daquele módulo (botão "Flashcards" dentro do módulo).
export const flashcards = pgTable('flashcards', {
	id: uuid('id').defaultRandom().primaryKey(),
	certificationId: uuid('certification_id').notNull().references(() => certifications.id, { onDelete: 'cascade' }),
	moduleId: uuid('module_id').references(() => modules.id, { onDelete: 'cascade' }),
	domain: text('domain').notNull(),
	front: text('front').notNull(),
	back: text('back').notNull(),
	order: integer('order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ------------------ Perguntas rápidas por módulo (Q&A curto) ------------------
export const moduleQuickQuestions = pgTable('module_quick_questions', {
	id: uuid('id').defaultRandom().primaryKey(),
	moduleId: uuid('module_id').notNull().references(() => modules.id, { onDelete: 'cascade' }),
	front: text('front').notNull(),
	back: text('back').notNull(),
	order: integer('order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ------------------ Simulado ------------------
export const examQuestions = pgTable('exam_questions', {
	id: uuid('id').defaultRandom().primaryKey(),
	certificationId: uuid('certification_id').notNull().references(() => certifications.id, { onDelete: 'cascade' }),
	domain: text('domain').notNull(),
	question: text('question').notNull(),
	explanation: text('explanation').notNull(),
	multipleAnswers: boolean('multiple_answers').notNull().default(false),
	source: text('source'),
	difficulty: text('difficulty').notNull().default('medium'),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const examOptions = pgTable('exam_options', {
	id: uuid('id').defaultRandom().primaryKey(),
	questionId: uuid('question_id').notNull().references(() => examQuestions.id, { onDelete: 'cascade' }),
	letter: text('letter').notNull(),
	text: text('text').notNull(),
	correct: boolean('correct').notNull().default(false),
})

export const examAttempts = pgTable('exam_attempts', {
	id: uuid('id').defaultRandom().primaryKey(),
	userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
	certificationId: uuid('certification_id').notNull().references(() => certifications.id, { onDelete: 'cascade' }),
	mode: text('mode').notNull().default('full'),
	questionCount: integer('question_count').notNull(),
	correctCount: integer('correct_count').notNull().default(0),
	scorePct: integer('score_pct').notNull().default(0),
	durationSec: integer('duration_sec').notNull().default(0),
	domainBreakdown: jsonb('domain_breakdown').$type<Record<string, { total: number; correct: number }>>().notNull().default({}),
	startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
	finishedAt: timestamp('finished_at', { withTimezone: true }),
})

export const examAnswers = pgTable('exam_answers', {
	id: uuid('id').defaultRandom().primaryKey(),
	attemptId: uuid('attempt_id').notNull().references(() => examAttempts.id, { onDelete: 'cascade' }),
	questionId: uuid('question_id').notNull().references(() => examQuestions.id, { onDelete: 'cascade' }),
	selectedLetters: jsonb('selected_letters').$type<string[]>().notNull().default([]),
	correct: boolean('correct').notNull(),
})
