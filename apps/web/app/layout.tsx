import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'
import { ToastProvider } from '@/lib/toast'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'

export const metadata: Metadata = {
	title: 'AWS Study Platform',
	description: 'Trilhas estruturadas para certificações AWS e Cloud.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="pt-BR">
			<body className="min-h-screen bg-aws-night text-white antialiased">
				<AuthProvider>
					<ToastProvider>
						<div className="flex min-h-screen flex-col">
							<Header />
							<main className="flex-1">{children}</main>
							<Footer />
						</div>
					</ToastProvider>
				</AuthProvider>
			</body>
		</html>
	)
}
