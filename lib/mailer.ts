import nodemailer from 'nodemailer'

export function createTransporter(
  senderEmail: string,
  senderPassword: string,
  smtpHost?: string,
  smtpPort?: number,
  smtpSecure?: boolean
) {
  // If a custom SMTP host is provided, use it; otherwise fall back to Gmail
  if (smtpHost && smtpHost.trim()) {
    return nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort ?? 587,
      secure: smtpSecure ?? false,
      auth: { user: senderEmail, pass: senderPassword },
    })
  }
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user: senderEmail, pass: senderPassword },
  })
}

export function buildQuoteSummary(data: {
  bikes: { name: string; qty: number; price: number }[]
  durationLabel: string
  requestedDate: string
  arrivalTime: string
  helmetCount: number
  helmetPrice: number
  deliveryType: string
  deliveryAddress?: string
  deliveryKm?: number
  deliveryCost?: number
  estimatedTotal: number
  fullName: string
  email: string
  phone: string
  message?: string
  priceOnRequest: boolean
}) {
  const lines: string[] = []
  lines.push('--- RÉCAPITULATIF DE VOTRE DEMANDE ---\n')
  lines.push('Vélos :')
  for (const b of data.bikes) {
    lines.push(`  - ${b.name} × ${b.qty} .............. ${b.price.toFixed(2)} €`)
  }
  lines.push('')
  lines.push(`Durée : ${data.durationLabel}`)
  lines.push(`Date souhaitée : ${data.requestedDate}`)
  lines.push(`Heure d'arrivée : ${data.arrivalTime}`)
  lines.push('')

  const opts: string[] = []
  if (data.helmetCount > 0) opts.push(`  - Casques × ${data.helmetCount} ............. ${(data.helmetCount * data.helmetPrice).toFixed(2)} €`)
  if (data.deliveryType === 'delivery' && data.deliveryKm) {
    opts.push(`  - Livraison (${data.deliveryKm.toFixed(1)} km) ......... ${(data.deliveryCost || 0).toFixed(2)} €`)
  }
  if (opts.length > 0) {
    lines.push('Options :')
    lines.push(...opts)
    lines.push('')
  }

  if (data.priceOnRequest) {
    lines.push('TOTAL ESTIMÉ : Sur devis')
  } else {
    lines.push(`TOTAL ESTIMÉ : ${data.estimatedTotal.toFixed(2)} €`)
  }
  lines.push('')
  lines.push('⚠️ Le prix final sera confirmé par email sous 24h.')
  lines.push('   Aucun prépaiement requis.')
  lines.push('')
  lines.push('---')
  lines.push('Contact :')
  lines.push(`  Nom : ${data.fullName}`)
  lines.push(`  Email : ${data.email}`)
  lines.push(`  Téléphone : ${data.phone}`)
  if (data.message) lines.push(`  Message : ${data.message}`)

  return lines.join('\n')
}
