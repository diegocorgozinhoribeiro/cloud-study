import { cn } from '@/lib/cn'

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			className={cn(
				'rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-white/20',
				className,
			)}
			{...rest}
		>
			{children}
		</div>
	)
}

export function CardHeader({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div className={cn('mb-4 flex items-start justify-between gap-4', className)} {...rest}>
			{children}
		</div>
	)
}

export function CardTitle({ className, children, ...rest }: React.HTMLAttributes<HTMLHeadingElement>) {
	return (
		<h3 className={cn('text-lg font-semibold text-white', className)} {...rest}>
			{children}
		</h3>
	)
}

export function Badge({
	className,
	children,
	variant = 'default',
	...rest
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'orange' | 'success' | 'muted' }) {
	const styles = {
		default: 'border-white/10 bg-white/5 text-white/80',
		orange: 'border-aws-orange/30 bg-aws-orange/10 text-aws-orange',
		success: 'border-green-500/30 bg-green-500/10 text-green-300',
		muted: 'border-white/5 bg-white/5 text-white/50',
	}[variant]
	return (
		<span
			className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', styles, className)}
			{...rest}
		>
			{children}
		</span>
	)
}

export function ProgressBar({ value, max = 100 }: { value: number; max?: number }) {
	const pct = max === 0 ? 0 : Math.min(100, Math.round((value / max) * 100))
	return (
		<div className="w-full">
			<div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
				<div className="h-full rounded-full bg-aws-orange transition-all" style={{ width: `${pct}%` }} />
			</div>
			<div className="mt-1 text-xs text-white/50">
				{value} / {max} ({pct}%)
			</div>
		</div>
	)
}
