import Link from 'next/link'
import { CERTIFICATIONS } from '@/lib/certifications'

export default function CertificacoesPage() {
	return (
		<div className="mx-auto max-w-6xl px-6 py-12">
			<header className="mb-10">
				<h1 className="text-3xl md:text-4xl font-bold text-white">Catálogo de certificações</h1>
				<p className="mt-2 text-zinc-400 max-w-2xl">
					No MVP, a trilha ativa é a <strong className="text-aws-orange">AWS AI Practitioner</strong>.
					Novas trilhas (SAA, Databricks DEA) serão adicionadas nas próximas fases.
				</p>
			</header>

			<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
				{CERTIFICATIONS.map((c) => (
					<div
						key={c.slug}
						className={`rounded-2xl border p-6 flex flex-col ${
							c.active
								? 'border-aws-orange/30 bg-aws-orange/[0.04]'
								: 'border-white/5 bg-white/[0.02] opacity-80'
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
						<h2 className="mt-3 text-xl font-semibold text-white">{c.title}</h2>
						<p className="text-sm text-zinc-400 mt-1">{c.code}</p>
						<p className="text-sm text-zinc-300 mt-4 flex-1">{c.description}</p>
						<div className="mt-5">
							{c.active ? (
								<Link
									href={`/trilhas/${c.slug}`}
									className="inline-block px-4 py-2 rounded-full bg-aws-orange text-aws-night text-sm font-semibold hover:bg-orange-300 transition"
								>
									Entrar na trilha →
								</Link>
							) : (
								<span className="text-xs text-zinc-500">Em desenvolvimento</span>
							)}
						</div>
					</div>
				))}
			</div>
		</div>
	)
}
