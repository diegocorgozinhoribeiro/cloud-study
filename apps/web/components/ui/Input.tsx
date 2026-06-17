import { cn } from '@/lib/cn'
import { forwardRef } from 'react'

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
	label?: string
	hint?: string
	error?: string
}

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
	{ className, label, hint, error, id, ...rest },
	ref,
) {
	const inputId = id ?? rest.name
	return (
		<div className="flex flex-col gap-1.5">
			{label && (
				<label htmlFor={inputId} className="text-xs font-medium uppercase tracking-wider text-white/60">
					{label}
				</label>
			)}
			<input
				ref={ref}
				id={inputId}
				className={cn(
					'h-10 rounded-lg border border-white/10 bg-white/5 px-3 text-sm text-white placeholder:text-white/40 focus:border-aws-orange/60 focus:outline-none focus:ring-2 focus:ring-aws-orange/20',
					error && 'border-red-500/60 focus:border-red-500/60 focus:ring-red-500/20',
					className,
				)}
				{...rest}
			/>
			{(error || hint) && (
				<span className={cn('text-xs', error ? 'text-red-400' : 'text-white/40')}>{error ?? hint}</span>
			)}
		</div>
	)
})

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
	label?: string
	hint?: string
	error?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
	{ className, label, hint, error, id, ...rest },
	ref,
) {
	const inputId = id ?? rest.name
	return (
		<div className="flex flex-col gap-1.5">
			{label && (
				<label htmlFor={inputId} className="text-xs font-medium uppercase tracking-wider text-white/60">
					{label}
				</label>
			)}
			<textarea
				ref={ref}
				id={inputId}
				className={cn(
					'min-h-[100px] rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-aws-orange/60 focus:outline-none focus:ring-2 focus:ring-aws-orange/20',
					error && 'border-red-500/60',
					className,
				)}
				{...rest}
			/>
			{(error || hint) && (
				<span className={cn('text-xs', error ? 'text-red-400' : 'text-white/40')}>{error ?? hint}</span>
			)}
		</div>
	)
})
