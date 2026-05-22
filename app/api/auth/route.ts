import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { password } = await req.json()

  const config = await prisma.config.findFirst()
  if (!config) return NextResponse.json({ error: 'Config not found' }, { status: 404 })

  const valid = await bcrypt.compare(password, config.adminPasswordHash)
  if (!valid) return NextResponse.json({ error: 'Invalid password' }, { status: 401 })

  const token = signToken({ configId: config.id })

  const res = NextResponse.json({ success: true })
  res.cookies.set('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })

  return res
}

export async function DELETE() {
  const res = NextResponse.json({ success: true })
  res.cookies.delete('admin_token')
  return res
}
