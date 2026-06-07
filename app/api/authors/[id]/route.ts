import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

function isNotFoundError(e: unknown) {
  return typeof e === 'object' && e !== null && 'code' in e && (e as { code?: string }).code === 'P2025'
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const author = await prisma.author.findUnique({
      where: { id },
      include: { books: { orderBy: { publishedYear: 'desc' } } },
    })
    if (!author) return NextResponse.json({ error: 'Autor no encontrado' }, { status: 404 })
    return NextResponse.json(author)
  } catch (e) {
    console.error('GET /api/authors/[id]', e)
    return NextResponse.json({ error: 'Error al obtener autor' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, email, bio, nationality, birthYear } = body
    const author = await prisma.author.update({
      where: { id },
      data: { name, email, bio, nationality, birthYear },
    })
    return NextResponse.json(author)
  } catch (e: unknown) {
    if (isNotFoundError(e)) {
      return NextResponse.json({ error: 'Este autor ya no existe (puede que haya sido eliminado)' }, { status: 404 })
    }
    console.error('PUT /api/authors/[id]', e)
    const msg = e instanceof Error && e.message.includes('Unique') ? 'El email ya está en uso' : 'Error al actualizar autor'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.author.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (isNotFoundError(e)) {
      return NextResponse.json({ ok: true, alreadyDeleted: true, error: 'Este autor ya había sido eliminado' }, { status: 200 })
    }
    console.error('DELETE /api/authors/[id]', e)
    return NextResponse.json({ error: 'Error al eliminar autor' }, { status: 500 })
  }
}
