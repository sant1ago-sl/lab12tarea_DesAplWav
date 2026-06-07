import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const books = await prisma.book.findMany({
      include: { author: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(books)
  } catch (e) {
    console.error('GET /api/books', e)
    return NextResponse.json({ error: 'Error al obtener libros' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description, isbn, publishedYear, genre, pages, authorId } = body
    if (!title || !authorId) {
      return NextResponse.json({ error: 'title y authorId son obligatorios' }, { status: 400 })
    }
    const book = await prisma.book.create({
      data: { title, description, isbn, publishedYear, genre, pages, authorId },
      include: { author: { select: { id: true, name: true } } },
    })
    return NextResponse.json(book, { status: 201 })
  } catch (e: unknown) {
    console.error('POST /api/books', e)
    const msg = e instanceof Error && e.message.includes('Unique') ? 'El ISBN ya está registrado' : 'Error al crear libro'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
