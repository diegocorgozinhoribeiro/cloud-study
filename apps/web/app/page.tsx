import Link from 'next/link'
import { CERTIFICATIONS } from '@/lib/certifications'

export default function HomePage() {
	const featured = CERTIFICATIONS.find((c) => c.slug === 'ai-practitioner')!

	return (
		<div className="mx-auto max-w-6xl px-6">
			{/* Hero */}
			<section className="py-20 md:py-28">
				<div className="max-w-3xl">
					<span className="inline-block text-xs uppercase tracking-widest text-aws-orange/90 mb-4">
						Certificações AWS · Trilhas guiadas
					</span>
					<h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight text-white">
						Sua trilha para certificações AWS{' '}
						<span className="text-aws-orange">começa aqui</span>.
					</h1>
					<p className="mt-6 text-lg text-zinc-300 max-w-2xl">
						Escolha uma certificação e siga uma trilha estruturada com módulos curtos, vídeos e
						docs oficiais. Marque seu progresso e foque no que importa para passar na prova.
					</p>
					<div className="mt-8 flex flex-wrap gap-3">
						<Link
							href={`/trilhas/${featured.slug}`}
							className="px-6 py-3 rounded-full bg-aws-orange text-aws-night font-semibold hover:bg-orange-300 transition"
						>
							Comece pela {featured.code} →
						</Link>
						<Link
							href="/certificacoes"
							className="px-6 py-3 rounded-full border border-white/10 text-zinc-200 hover:bg-white/5 transition"
						>
							Ver catálogo
						</Link>
					</div>
				</div>
			</section>

			{/* Features */}
			<section className="grid md:grid-cols-3 gap-6 pb-12">
				{[
					{
						title: 'Trilhas orientadas ao exame',
						desc: 'Módulos mapeados aos domínios oficiais do exam guide, com pesos e ênfase no que cai.',
					},
					{
						title: 'Conteúdo curado',
						desc: 'Resumos em Markdown, vídeos do YouTube e links direto pra documentação AWS oficial.',
					},
					{
						title: 'Progresso visível',
						desc: 'Marque módulos como concluídos e veja sua evolução (no MVP: salvo no navegador).',
					},
				].map((f) => (
					<div
						key={f.title}
						className="rounded-2xl border border-white/5 bg-white/[0.02] p-6"
					>
						<h3 className="text-lg font-semibold text-white">{f.title}</h3>
						<p className="mt-2 text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
					</div>
				))}
			</section>

			{/* Certificações preview */}
			<section className="py-12">
				<h2 className="text-2xl font-semibold text-white mb-6">Certificações</h2>
				<div className="grid md:grid-cols-3 gap-4">
					{CERTIFICATIONS.map((c) => (
						<Link
							key={c.slug}
							href={c.active ? `/trilhas/${c.slug}` : '/certificacoes'}
							className={`block rounded-2xl border p-5 transition ${
								c.active
									? 'border-aws-orange/30 bg-aws-orange/[0.04] hover:bg-aws-orange/[0.08]'
									: 'border-white/5 bg-white/[0.02] opacity-70'
							}`}
						>
							<div className="flex items-center justify-between">
								<span className="text-xs uppercase tracking-widest text-zinc-500">
									{c.provider} · {c.level}
								</span>
								{c.active ? (
									<span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/15 text-green-300">
										Disponível
									</span>
								) : (
									<span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-400">
										Em breve
									</span>
								)}
							</div>
							<h3 className="mt-3 text-lg font-semibold text-white">{c.title}</h3>
							<p className="text-sm text-zinc-400 mt-1">{c.code}</p>
						</Link>
					))}
				</div>
			</section>
		</div>
	)
}
