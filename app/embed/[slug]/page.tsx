import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import EmbedForm from './EmbedForm'

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const config = await prisma.config.findUnique({ where: { slug: params.slug } })
  if (!config) return {}

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  const iconUrl = config.logoUrl
    ? `${baseUrl}${config.logoUrl}`
    : undefined

  return {
    title: `${config.companyName} — Location de vélos`,
    icons: iconUrl ? { icon: iconUrl, apple: iconUrl } : undefined,
  }
}

export default async function EmbedPage({ params }: { params: { slug: string } }) {
  const config = await prisma.config.findUnique({ where: { slug: params.slug } })
  if (!config || !config.isActive) notFound()

  const bikes = await prisma.bikeType.findMany({
    where: { configId: config.id, isActive: true },
    orderBy: { sortOrder: 'asc' },
  })
  const durations = await prisma.duration.findMany({
    where: { configId: config.id, isActive: true },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <main
      style={{
        '--color-primary': config.primaryColor,
        '--color-accent': config.accentColor,
      } as React.CSSProperties}
    >
      <EmbedForm
        config={{
          slug: config.slug,
          companyName: config.companyName,
          logoUrl: config.logoUrl,
          primaryColor: config.primaryColor,
          accentColor: config.accentColor,
          deliveryPricePerKm: config.deliveryPricePerKm,
          helmetPrice: config.helmetPrice,
          warehouseAddress: config.warehouseAddress,
        }}
        bikes={bikes}
        durations={durations}
      />
    </main>
  )
}
