import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type SortOrder = 'asc' | 'desc'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl

  const search = searchParams.get('search') ?? ''
  const genre = searchParams.get('genre') ?? ''
  const authorName = searchParams.get('authorName') ?? ''
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '10', 10)))
  const sortBy = searchParams.get('sortBy') ?? 'createdAt'
  const order = searchParams.get('order') ?? 'desc'

  const allowedSortFields = ['title', 'publishedYear', 'createdAt']
  const resolvedSort = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt'
  const resolvedOrder: SortOrder = order === 'asc' ? 'asc' : 'desc'

  const where = {
    ...(search ? { title: { contains: search, mode: 'insensitive' as const } } : {}),
    ...(genre ? { genre: { equals: genre } } : {}),
    ...(authorName
      ? { author: { name: { contains: authorName, mode: 'insensitive' as const } } }
      : {}),
  }

  const [total, books] = await Promise.all([
    prisma.book.count({ where }),
    prisma.book.findMany({
      where,
      include: { author: { select: { id: true, name: true } } },
      orderBy: { [resolvedSort]: resolvedOrder },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])

  const totalPages = Math.ceil(total / limit)

  return NextResponse.json({
    data: books,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  })
}
