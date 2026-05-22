import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createTransporter } from '@/lib/mailer'

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth instanceof NextResponse) return auth

  const config = await prisma.config.findUnique({ where: { id: auth.configId } })
  if (!config) return NextResponse.json({ error: 'Config not found' }, { status: 404 })

  if (!config.senderEmail || !config.senderPassword) {
    return NextResponse.json({ error: 'Email not configured' }, { status: 400 })
  }

  const transporter = createTransporter(config.senderEmail, config.senderPassword, config.smtpHost, config.smtpPort, config.smtpSecure)

  await transporter.sendMail({
    from: `"${config.companyName}" <${config.senderEmail}>`,
    to: config.adminEmail || config.senderEmail,
    subject: `Test email — ${config.companyName}`,
    text: `Ceci est un email de test envoyé depuis l'interface admin de ${config.companyName}.`,
  })

  return NextResponse.json({ success: true })
}
