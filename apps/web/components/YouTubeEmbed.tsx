function extractYouTubeId(url: string): string | null {
	try {
		const u = new URL(url)
		if (u.hostname.includes('youtu.be')) return u.pathname.replace('/', '')
		if (u.searchParams.get('v')) return u.searchParams.get('v')
		if (u.pathname.startsWith('/embed/')) return u.pathname.replace('/embed/', '')
		return null
	} catch {
		return null
	}
}

export function YouTubeEmbed({ url, title }: { url: string; title: string }) {
	const id = extractYouTubeId(url)
	if (!id) {
		return (
			<a href={url} target="_blank" rel="noopener noreferrer" className="text-aws-orange underline">
				{title}
			</a>
		)
	}
	const embedSrc = 'https://www.youtube.com/embed/' + id
	return (
		<figure className="rounded-xl overflow-hidden border border-white/5">
			<div className="aspect-video bg-black">
				<iframe
					src={embedSrc}
					title={title}
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
					allowFullScreen
					className="w-full h-full"
				/>
			</div>
			<figcaption className="text-xs text-zinc-400 px-3 py-2 bg-white/[0.02]">{title}</figcaption>
		</figure>
	)
}
