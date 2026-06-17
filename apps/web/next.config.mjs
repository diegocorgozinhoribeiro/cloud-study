/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	experimental: {
		typedRoutes: false,
	},
	transpilePackages: ['@aws-study/db'],
}

export default nextConfig
