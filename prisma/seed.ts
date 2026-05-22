import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const passwordHash = await bcrypt.hash('admin123', 12)

  const config = await prisma.config.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      slug: 'dinant',
      companyName: 'Dinant Bike',
      primaryColor: '#1a5c3a',
      accentColor: '#f5f0e8',
      adminEmail: '',
      senderEmail: '',
      senderPassword: '',
      warehouseAddress: 'Quai de l\'industrie 31, 5590 Ciney',
      warehouseLat: 50.2946,
      warehouseLng: 5.0920,
      deliveryPricePerKm: 0.40,
      helmetPrice: 1.00,
      adminPasswordHash: passwordHash,
    },
  })

  await prisma.bikeType.deleteMany({ where: { configId: config.id } })

  await prisma.bikeType.createMany({
    data: [
      { configId: config.id, code: 'vttae', displayName: 'VTT électrique', subtitle: 'Moteur 250W, assistance jusqu\'à 25km/h', icon: 'electric', halfDayPrice: 40, fullDayPrice: 55, sortOrder: 1 },
      { configId: config.id, code: 'vtt', displayName: 'VTT classique', subtitle: 'Tout-terrain, suspension avant', icon: 'mountain', halfDayPrice: 19, fullDayPrice: 25, sortOrder: 2 },
      { configId: config.id, code: 'city', displayName: 'Vélo de ville', subtitle: 'Confortable, idéal pour les balades', icon: 'city', halfDayPrice: 19, fullDayPrice: 25, sortOrder: 3 },
      { configId: config.id, code: 'enfant', displayName: 'Vélo enfant', subtitle: 'Adapté aux enfants 5-12 ans', icon: 'child', halfDayPrice: 10, fullDayPrice: 15, sortOrder: 4 },
    ],
  })

  await prisma.duration.deleteMany({ where: { configId: config.id } })

  await prisma.duration.createMany({
    data: [
      { configId: config.id, code: 'half', displayName: 'Demi-journée', subtitle: '~4 heures', nbDays: 1, isHalfDay: true, discountPct: 0, sortOrder: 1 },
      { configId: config.id, code: '1day', displayName: '1 jour', subtitle: 'Journée complète', nbDays: 1, isHalfDay: false, discountPct: 0, sortOrder: 2 },
      { configId: config.id, code: '2days', displayName: '2 jours', subtitle: '2 journées consécutives', nbDays: 2, isHalfDay: false, discountPct: 0, sortOrder: 3 },
      { configId: config.id, code: '3days', displayName: '3 jours', subtitle: '3 journées consécutives', nbDays: 3, isHalfDay: false, discountPct: 0, sortOrder: 4 },
      { configId: config.id, code: '7days', displayName: '7 jours', subtitle: 'Une semaine complète', nbDays: 7, isHalfDay: false, discountPct: 10, sortOrder: 5 },
      { configId: config.id, code: '7plus', displayName: '+7 jours', subtitle: 'Sur devis personnalisé', nbDays: 8, isHalfDay: false, discountPct: 0, priceOnRequest: true, sortOrder: 6 },
    ],
  })

  console.log('Seed completed successfully!')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
