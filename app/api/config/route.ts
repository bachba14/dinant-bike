import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const slug = new URL(req.url).searchParams.get('slug')

  if (slug) {
    const config = await prisma.config.findUnique({ where: { slug } })
    if (!config) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const bikes = await prisma.bikeType.findMany({ where: { configId: config.id, isActive: true }, orderBy: { sortOrder: 'asc' } })
    const durations = await prisma.duration.findMany({ where: { configId: config.id, isActive: true }, orderBy: { sortOrder: 'asc' } })
    return NextResponse.json({ config, bikes, durations })
  }

  const auth = requireAuth(req)
  if (auth instanceof NextResponse) return auth

  const config = await prisma.config.findFirst({ where: { id: auth.configId } })
  if (!config) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const bikes = await prisma.bikeType.findMany({ where: { configId: config.id }, orderBy: { sortOrder: 'asc' } })
  const durations = await prisma.duration.findMany({ where: { configId: config.id }, orderBy: { sortOrder: 'asc' } })
  return NextResponse.json({ config, bikes, durations })
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req)
  if (auth instanceof NextResponse) return auth

  const body = await req.json()
  const { type, data } = body

  if (type === 'config') {
    const updateData = { ...data }
    if (updateData.newPassword) {
      updateData.adminPasswordHash = await bcrypt.hash(updateData.newPassword, 12)
      delete updateData.newPassword
    }
    const updated = await prisma.config.update({ where: { id: auth.configId }, data: updateData })
    return NextResponse.json(updated)
  }

  if (type === 'bikes') {
    for (const bike of data) {
      if (bike.id) {
        await prisma.bikeType.update({ where: { id: bike.id }, data: { ...bike, configId: auth.configId } })
      } else {
        await prisma.bikeType.create({ data: { ...bike, configId: auth.configId } })
      }
    }
    return NextResponse.json({ success: true })
  }

  if (type === 'durations') {
    for (const dur of data) {
      if (dur.id) {
        await prisma.duration.update({ where: { id: dur.id }, data: { ...dur, configId: auth.configId } })
      } else {
        await prisma.duration.create({ data: { ...dur, configId: auth.configId } })
      }
    }
    return NextResponse.json({ success: true })
  }

  if (type === 'deleteBike') {
    await prisma.bikeType.delete({ where: { id: data.id } })
    return NextResponse.json({ success: true })
  }

  if (type === 'deleteDuration') {
    await prisma.duration.delete({ where: { id: data.id } })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Unknown type' }, { status: 400 })
}
