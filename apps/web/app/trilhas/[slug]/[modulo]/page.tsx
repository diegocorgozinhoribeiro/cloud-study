import { notFound } from 'next/navigation'
import { CERTIFICATIONS } from '@/lib/certifications'
import { listCertificationModules, loadCertificationModule } from '@/lib/content'
import { ModuleReader, type ReaderSection, type ReaderResource, type ReaderVideo } from '@/components/ModuleReader'

/**
 * ÂNCORAS de seções expansíveis. Quando o split encontra uma dessas H2,
 * TODAS as H2 seguintes (que NAO sejam outra âncora nem um "step principal")
 * são ABSORVIDAS dentro do body dessa âncora como sub-seções H3.
 */
const ANCHORS: Array<{ match: RegExp; title: string; icon: string }> = [
	{ match: /^cheat\s?sheet$|^resumo rápido$/i, title: 'Cheatsheet', icon: '📝' },
	{ match: /^casos? de uso$/i, title: 'Casos de uso', icon: '💼' },
	{ match: /^lab\b|^laboratório|hands[- ]on/i, title: 'Lab prático', icon: '🛠️' },
	{ match: /^próximos? passos$/i, title: 'Próximos passos', icon: '🚀' },
]

/**
 * STEPS principais reconhecidos: títulos que sempre quebram o agrupamento da âncora.
 * Se aparecer uma H2 dessas DEPOIS de uma âncora, ela vira um step normal (encerra a âncora).
 * Tudo que não bater aqui nem em ANCHORS é absorvido pela âncora corrente, se houver.
 */
const MAIN_STEPS: RegExp[] = [
	/^objetivo$/i,
	/^onde este tema/i,
	/^serviços aws/i,
	/^conceitos? essenciais|conceitos? centrais/i,
	/^exemplo prático/i,
	/^raciocínio arquitetural/i,
	/^boas práticas/i,
	/^dicas? de prova/i,
	/^armadilhas comuns/i,
	/^resumo para revisão/i,
]

function findAnchor(title: string) {
	for (const a of ANCHORS) if (a.match.test(title.trim())) return a
	return null
}
function isMainStep(title: string) {
	return MAIN_STEPS.some((r) => r.test(title.trim()))
}

/**
 * Divide o markdown em sections com base em H2 (## ),
 * agrupando sob âncoras (Casos de uso, Lab prático, Cheatsheet, Próximos passos).
 */
function splitByH2(md: string): { intro: string; sections: ReaderSection[] } {
	const lines = md.split('\n')
	const introLines: string[] = []
	const raw: Array<{ title: string; body: string[] }> = []
	let current: { title: string; body: string[] } | null = null

	for (const line of lines) {
		const m = /^##\s+(.+)$/.exec(line)
		if (m) {
			if (current) raw.push(current)
			current = { title: m[1].trim(), body: [] }
		} else if (current) {
			current.body.push(line)
		} else {
			introLines.push(line)
		}
	}
	if (current) raw.push(current)

	// Agora processa: agrupa sob âncoras.
	const sections: ReaderSection[] = []
	let currentAnchor: { title: string; icon: string; bodyParts: string[] } | null = null

	const closeAnchor = () => {
		if (currentAnchor) {
			sections.push({
				title: currentAnchor.title,
				body: currentAnchor.bodyParts.join('\n\n').trim(),
				kind: 'extra',
				icon: currentAnchor.icon,
			})
			currentAnchor = null
		}
	}

	for (const sec of raw) {
		const anchorHit = findAnchor(sec.title)
		if (anchorHit) {
			closeAnchor()
			currentAnchor = {
				title: anchorHit.title,
				icon: anchorHit.icon,
				bodyParts: [],
			}
			const bodyTrim = sec.body.join('\n').trim()
			if (bodyTrim) currentAnchor.bodyParts.push(bodyTrim)
			continue
		}

		if (currentAnchor && !isMainStep(sec.title)) {
			// Absorve como subseção H3
			currentAnchor.bodyParts.push(`### ${sec.title}\n${sec.body.join('\n').trim()}`)
			continue
		}

		// Step principal (ou não-reconhecido fora de âncora): fecha âncora atual e vira step
		closeAnchor()
		sections.push({
			title: sec.title,
			body: sec.body.join('\n').trim(),
			kind: 'step',
		})
	}
	closeAnchor()

	return { intro: introLines.join('\n').trim(), sections }
}

type ApiResource = { id: string; type: string; title: string; url: string; order: number }

async function fetchModuleResources(certSlug: string, moduleSlug: string): Promise<ApiResource[]> {
	const base =
		process.env.INTERNAL_API_URL ??
		process.env.API_URL ??
		process.env.NEXT_PUBLIC_API_URL ??
		'http://localhost:4000'
	const endpoint = `${base}/modules/${certSlug}/${moduleSlug}/resources`
	try {
		const res = await fetch(endpoint, { cache: 'no-store' })
		if (!res.ok) {
			console.warn(`[modulo] fetch resources ${res.status} ${endpoint}`)
			return []
		}
		const data = await res.json()
		const arr: ApiResource[] = Array.isArray(data.resources) ? data.resources : []
		console.log(`[modulo] ${certSlug}/${moduleSlug} resources do banco: ${arr.length}`)
		return arr
	} catch (e: any) {
		console.error(`[modulo] erro ao buscar resources ${endpoint}:`, e?.message ?? e)
		return []
	}
}

function isVideoUrl(url: string): boolean {
	return /youtu\.?be|youtube\.com|vimeo|loom\.com|wistia|\.mp4(\?|$)|\.webm(\?|$)|video/i.test(url)
}
function isVideoResource(r: ApiResource): boolean {
	return (r.type ?? '').toLowerCase() === 'video' || isVideoUrl(r.url)
}

export default async function ModuloPage({
	params,
}: {
	params: { slug: string; modulo: string }
}) {
	const cert = CERTIFICATIONS.find((c) => c.slug === params.slug)
	if (!cert || !cert.active) notFound()

	const all = await listCertificationModules(cert.slug)
	const loaded = await loadCertificationModule(cert.slug, params.modulo)
	if (!loaded) notFound()

	const idx = all.findIndex((m) => m.slug === params.modulo)
	const prev = idx > 0 ? all[idx - 1] : null
	const nextMod = idx < all.length - 1 ? all[idx + 1] : null

	const { frontmatter, content } = loaded
	const { intro, sections } = splitByH2(content)

	const dbResources = await fetchModuleResources(cert.slug, params.modulo)

	const videosFromFm: ReaderVideo[] = (frontmatter.videos ?? []).map((v) => ({ title: v.title, url: v.url }))
	const videosFromDb: ReaderVideo[] = dbResources.filter(isVideoResource).map((r) => ({ title: r.title, url: r.url }))
	const videos = dedupeByUrl([...videosFromDb, ...videosFromFm])

	const refsFromFm: ReaderResource[] = (frontmatter.resources ?? []).map((r) => ({ title: r.title, url: r.url }))
	const refsFromDb: ReaderResource[] = dbResources
		.filter((r) => !isVideoResource(r))
		.map((r) => ({ title: r.title, url: r.url, type: r.type }))
	const resources = dedupeByUrl([...refsFromDb, ...refsFromFm])

	return (
		<ModuleReader
			certSlug={cert.slug}
			moduleSlug={frontmatter.slug}
			moduleTitle={frontmatter.title}
			domain={frontmatter.domain}
			currentIndex={frontmatter.order}
			total={all.length}
			estimatedMinutes={frontmatter.estimatedMinutes}
			introMarkdown={intro || frontmatter.summary}
			sections={sections}
			videos={videos}
			resources={resources}
			prev={prev ? { slug: prev.slug, title: prev.title } : null}
			next={nextMod ? { slug: nextMod.slug, title: nextMod.title } : null}
		/>
	)
}

function dedupeByUrl<T extends { url: string }>(arr: T[]): T[] {
	const seen = new Set<string>()
	const out: T[] = []
	for (const it of arr) {
		if (seen.has(it.url)) continue
		seen.add(it.url)
		out.push(it)
	}
	return out
}
