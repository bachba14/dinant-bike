import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createTransporter, buildQuoteSummary } from '@/lib/mailer'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    slug,
    bikes,
    durationCode,
    durationLabel,
    requestedDate,
    arrivalTime,
    helmetCount,
    deliveryType,
    deliveryAddress,
    deliveryKm,
    deliveryCost,
    estimatedTotal,
    fullName,
    email,
    phone,
    message,
    priceOnRequest,
  } = body

  const config = await prisma.config.findUnique({ where: { slug } })
  if (!config) return NextResponse.json({ error: 'Config not found' }, { status: 404 })

  const durations = await prisma.duration.findMany({ where: { configId: config.id } })
  const bikeTypes = await prisma.bikeType.findMany({ where: { configId: config.id } })

  const bikeLines = bikes.map((b: { code: string; qty: number; price: number }) => {
    const bt = bikeTypes.find((bt) => bt.code === b.code)
    return { name: bt?.displayName || b.code, qty: b.qty, price: b.price }
  })

  const quote = await prisma.quoteRequest.create({
    data: {
      configId: config.id,
      bikesJson: JSON.stringify(bikes),
      durationCode,
      durationLabel,
      requestedDate,
      arrivalTime,
      helmetCount: helmetCount || 0,
      deliveryType,
      deliveryAddress: deliveryAddress || null,
      deliveryKm: deliveryKm || null,
      deliveryCost: deliveryCost || null,
      estimatedTotal,
      fullName,
      email,
      phone,
      message: message || null,
    },
  })

  const summary = buildQuoteSummary({
    bikes: bikeLines,
    durationLabel,
    requestedDate,
    arrivalTime,
    helmetCount,
    helmetPrice: config.helmetPrice,
    deliveryType,
    deliveryAddress,
    deliveryKm,
    deliveryCost,
    estimatedTotal,
    fullName,
    email,
    phone,
    message,
    priceOnRequest: !!priceOnRequest,
  })

  if (config.senderEmail && config.senderPassword) {
    const transporter = createTransporter(config.senderEmail, config.senderPassword, config.smtpHost, config.smtpPort, config.smtpSecure)

    await transporter.sendMail({
      from: `"${config.companyName}" <${config.senderEmail}>`,
      to: email,
      subject: `Votre demande de devis — ${config.companyName}`,
      text: `Bonjour ${fullName},\n\nNous avons bien reçu votre demande de location de vélos.\n\n${summary}\n\nNous vous contacterons dans les 24h pour confirmer votre réservation.\n\nCordialement,\nL'équipe ${config.companyName}`,
    })

    if (config.adminEmail) {
      await transporter.sendMail({
        from: `"${config.companyName}" <${config.senderEmail}>`,
        to: config.adminEmail,
        subject: `Nouvelle demande de devis — ${fullName} — ${requestedDate}`,
        text: summary,
      })
    }
  }

  return NextResponse.json({ success: true, quoteId: quote.id })
}
