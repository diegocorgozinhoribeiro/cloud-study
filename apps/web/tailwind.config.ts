import type { Config } from 'tailwindcss'

const config: Config = {
	content: ['./app/**/*.{ts,tsx,mdx}', './components/**/*.{ts,tsx}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				aws: {
					orange: '#FF9900',
					night: '#0F1419',
					slate: '#232F3E',
				},
			},
			fontFamily: {
				sans: ['Inter', 'system-ui', 'sans-serif'],
				mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
			},
		},
	},
	plugins: [],
}

export default config
