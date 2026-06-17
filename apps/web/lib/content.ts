import { promises as fs } from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

const CONTENT_ROOT = path.join(process.cwd(), '..', '..', 'packages', 'content')

export type VideoRef = { title: string; url: string }
export type ResourceRef = { title: string; url: string }

export type ModuleFrontmatter = {
	slug: string
	title: string
	domain: string
	order: number
	estimatedMinutes: number
	summary: string
	videos?: VideoRef[]
	resources?: ResourceRef[]
}

export type LoadedModule = {
	frontmatter: ModuleFrontmatter
	content: string
}

export async function listCertificationModules(certSlug: string): Promise<ModuleFrontmatter[]> {
	const dir = path.join(CONTENT_ROOT, certSlug)
	const files = await fs.readdir(dir)
	const items = await Promise.all(
		files
			.filter((f) => f.endsWith('.mdx'))
			.map(async (f) => {
				const raw = await fs.readFile(path.join(dir, f), 'utf8')
				const { data } = matter(raw)
				return data as ModuleFrontmatter
			}),
	)
	return items.sort((a, b) => a.order - b.order)
}

export async function loadCertificationModule(
	certSlug: string,
	moduleSlug: string,
): Promise<LoadedModule | null> {
	const all = await listCertificationModules(certSlug)
	const target = all.find((m) => m.slug === moduleSlug)
	if (!target) return null
	const dir = path.join(CONTENT_ROOT, certSlug)
	const files = await fs.readdir(dir)
	for (const f of files) {
		if (!f.endsWith('.mdx')) continue
		const raw = await fs.readFile(path.join(dir, f), 'utf8')
		const parsed = matter(raw)
		if ((parsed.data as ModuleFrontmatter).slug === moduleSlug) {
			return { frontmatter: parsed.data as ModuleFrontmatter, content: parsed.content }
		}
	}
	return null
}
