// Catálogo estático do MVP. Em fases futuras isso vem do Postgres via API.
export type CertificationCatalogItem = {
	slug: string
	code: string
	title: string
	provider: 'AWS' | 'Databricks' | 'GCP' | 'Azure'
	level: 'Foundational' | 'Associate' | 'Professional' | 'Specialty'
	description: string
	active: boolean
}

export const CERTIFICATIONS: CertificationCatalogItem[] = [
	{
		slug: 'ai-practitioner',
		code: 'AIF-C01',
		title: 'AWS Certified AI Practitioner',
		provider: 'AWS',
		level: 'Foundational',
		description:
			'Fundação em IA/ML, GenAI, Foundation Models, IA responsável e segurança aplicada a workloads de IA na AWS.',
		active: true,
	},
	{
		slug: 'solutions-architect-associate',
		code: 'SAA-C03',
		title: 'AWS Solutions Architect Associate',
		provider: 'AWS',
		level: 'Associate',
		description: 'Arquitetura de soluções resilientes, seguras e cost-efficient na AWS.',
		active: false,
	},
	{
		slug: 'databricks-data-engineer-associate',
		code: 'DEA',
		title: 'Databricks Data Engineer Associate',
		provider: 'Databricks',
		level: 'Associate',
		description: 'Lakehouse, Delta Lake, ingestão, transformação e governança em Databricks.',
		active: false,
	},
]
