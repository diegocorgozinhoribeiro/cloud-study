import { cn } from '@/lib/cn'
import { forwardRef } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
	primary: 'bg-aws-orange text-aws-night hover:bg-aws-orange/90 shadow-sm shadow-aws-orange/20',
	secondary: 'bg-white/10 text-white hover:bg-white/15 border border-white/10',
	ghost: 'text-white/80 hover:text-white hover:bg-white/5',
	danger: 'bg-red-500/90 text-white hover:bg-red-500',
}

const sizes: Record<Size, string> = {
	sm: 'h-8 px-3 text-xs',
	md: 'h-10 px-4 text-sm',
	lg: 'h-12 px-6 text-base',
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: Variant
	size?: Size
	loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
	{ className, variant = 'primary', size = 'md', loading, disabled, children, ...rest },
	ref,
) {
	return (
		<button
			ref={ref}
			disabled={disabled || loading}
			className={cn(
				'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-aws-orange/40',
				variants[variant],
				sizes[size],
				className,
			)}
			{...rest}
		>
			{loading && (
				<span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
			)}
			{children}
		</button>
	)
})
