import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const authors = await prisma.author.findMany({
      include: { _count: { select: { books: true } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(authors)
  } catch (e) {
    console.error('GET /api/authors', e)
    return NextResponse.json({ error: 'Error al obtener autores' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, bio, nationality, birthYear } = body
    if (!name || !email) {
      return NextResponse.json({ error: 'name y email son obligatorios' }, { status: 400 })
    }
    const author = await prisma.author.create({
      data: { name, email, bio, nationality, birthYear },
    })
    return NextResponse.json(author, { status: 201 })
  } catch (e: unknown) {
    console.error('POST /api/authors', e)
    const msg = e instanceof Error && e.message.includes('Unique') ? 'El email ya está registrado' : 'Error al crear autor'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
