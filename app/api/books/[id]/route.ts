import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

function isNotFoundError(e: unknown) {
  return typeof e === 'object' && e !== null && 'code' in e && (e as { code?: string }).code === 'P2025'
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { title, description, isbn, publishedYear, genre, pages, authorId } = body
    const book = await prisma.book.update({
      where: { id },
      data: { title, description, isbn, publishedYear, genre, pages, authorId },
      include: { author: { select: { id: true, name: true } } },
    })
    return NextResponse.json(book)
  } catch (e: unknown) {
    if (isNotFoundError(e)) {
      return NextResponse.json({ error: 'Este libro ya no existe (puede que haya sido eliminado)' }, { status: 404 })
    }
    console.error('PUT /api/books/[id]', e)
    const msg = e instanceof Error && e.message.includes('Unique') ? 'El ISBN ya está en uso' : 'Error al actualizar libro'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.book.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (isNotFoundError(e)) {
      return NextResponse.json({ ok: true, alreadyDeleted: true, error: 'Este libro ya había sido eliminado' }, { status: 200 })
    }
    console.error('DELETE /api/books/[id]', e)
    return NextResponse.json({ error: 'Error al eliminar libro' }, { status: 500 })
  }
}
