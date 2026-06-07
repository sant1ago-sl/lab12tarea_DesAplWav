import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

type BookItem = {
  id: string
  title: string
  publishedYear: number | null
  pages: number | null
  genre: string | null
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const author = await prisma.author.findUnique({
    where: { id },
    include: { books: true },
  })

  if (!author) {
    return NextResponse.json({ error: 'Author not found' }, { status: 404 })
  }

  const books = author.books as BookItem[]

  if (books.length === 0) {
    return NextResponse.json({
      authorId: author.id,
      authorName: author.name,
      totalBooks: 0,
      firstBook: null,
      latestBook: null,
      averagePages: 0,
      genres: [],
      longestBook: null,
      shortestBook: null,
    })
  }

  const booksWithYear = books.filter((b) => b.publishedYear !== null)
  const booksWithPages = books.filter((b) => b.pages !== null)

  const sortedByYear = [...booksWithYear].sort(
    (a, b) => (a.publishedYear ?? 0) - (b.publishedYear ?? 0)
  )
  const sortedByPages = [...booksWithPages].sort(
    (a, b) => (a.pages ?? 0) - (b.pages ?? 0)
  )

  const firstBook = sortedByYear[0] ?? null
  const latestBook = sortedByYear[sortedByYear.length - 1] ?? null
  const shortestBook = sortedByPages[0] ?? null
  const longestBook = sortedByPages[sortedByPages.length - 1] ?? null

  const totalPages = booksWithPages.reduce((sum, b) => sum + (b.pages ?? 0), 0)
  const averagePages =
    booksWithPages.length > 0 ? Math.round(totalPages / booksWithPages.length) : 0

  const genres = [...new Set(books.map((b) => b.genre).filter(Boolean))] as string[]

  return NextResponse.json({
    authorId: author.id,
    authorName: author.name,
    totalBooks: books.length,
    firstBook: firstBook ? { title: firstBook.title, year: firstBook.publishedYear } : null,
    latestBook: latestBook ? { title: latestBook.title, year: latestBook.publishedYear } : null,
    averagePages,
    genres,
    longestBook: longestBook ? { title: longestBook.title, pages: longestBook.pages } : null,
    shortestBook: shortestBook ? { title: shortestBook.title, pages: shortestBook.pages } : null,
  })
}
