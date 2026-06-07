'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'

interface Author { id: string; name: string }

interface Book {
  id: string
  title: string
  genre?: string
  publishedYear?: number
  pages?: number
  isbn?: string
  description?: string
  authorId: string
  author: { id: string; name: string }
}

interface Pagination {
  page: number; limit: number; total: number
  totalPages: number; hasNext: boolean; hasPrev: boolean
}

interface BookFormData {
  title: string; description: string; isbn: string
  publishedYear: string; genre: string; pages: string; authorId: string
}

const emptyBook: BookFormData = { title: '', description: '', isbn: '', publishedYear: '', genre: '', pages: '', authorId: '' }

const GENRES = ['Novela', 'Cuento', 'Poesía', 'Ensayo', 'Periodismo', 'Biografía', 'Historia', 'Ciencia ficción', 'Terror', 'Romance', 'Otro']

const GENRE_COLORS: Record<string, string> = {
  'Novela': 'bg-violet-100 text-violet-700',
  'Cuento': 'bg-blue-100 text-blue-700',
  'Poesía': 'bg-pink-100 text-pink-700',
  'Ensayo': 'bg-amber-100 text-amber-700',
  'Periodismo': 'bg-cyan-100 text-cyan-700',
  'Biografía': 'bg-green-100 text-green-700',
  'Historia': 'bg-orange-100 text-orange-700',
  'Ciencia ficción': 'bg-indigo-100 text-indigo-700',
  'Terror': 'bg-red-100 text-red-700',
  'Romance': 'bg-rose-100 text-rose-700',
  'Otro': 'bg-slate-100 text-slate-600',
}

function Toast({ msg, type }: { msg: string; type: 'ok' | 'err' }) {
  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-white text-sm font-semibold ${type === 'ok' ? 'bg-emerald-600' : 'bg-red-600'}`}>
      <span>{type === 'ok' ? '✅' : '❌'}</span>{msg}
    </div>
  )
}

function ConfirmDialog({ message, onConfirm, onCancel }: { message: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <p className="text-slate-800 font-semibold mb-5">{message}</p>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition-colors">Cancelar</button>
          <button onClick={onConfirm} className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-red-600 hover:bg-red-700 transition-colors">Eliminar</button>
        </div>
      </div>
    </div>
  )
}

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [authors, setAuthors] = useState<Author[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ message: string; action: () => void } | null>(null)

  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('')
  const [authorFilter, setAuthorFilter] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<BookFormData>(emptyBook)
  const [saving, setSaving] = useState(false)

  const showToast = (msg: string, type: 'ok' | 'err') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const fetchBooks = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10', sortBy, order })
      if (search) params.set('search', search)
      if (genre) params.set('genre', genre)
      if (authorFilter) {
        const found = authors.find((a) => a.id === authorFilter)
        if (found) params.set('authorName', found.name)
      }
      const res = await fetch(`/api/books/search?${params}`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      setBooks(data.data ?? [])
      setPagination(data.pagination ?? null)
    } catch {
      showToast('No se pudo cargar la lista de libros', 'err')
    } finally {
      setLoading(false)
    }
  }, [page, sortBy, order, search, genre, authorFilter, authors])

  useEffect(() => { fetch('/api/authors').then((r) => r.json()).then(setAuthors).catch(() => {}) }, [])
  useEffect(() => { if (authors.length >= 0) fetchBooks() }, [fetchBooks, authors])
  useEffect(() => { setPage(1) }, [search, genre, authorFilter, sortBy, order])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, publishedYear: form.publishedYear ? parseInt(form.publishedYear) : undefined, pages: form.pages ? parseInt(form.pages) : undefined, isbn: form.isbn || undefined }
      const res = editingId
        ? await fetch(`/api/books/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        : await fetch('/api/books', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) { showToast(data.error ?? 'Error al guardar libro', 'err'); return }
      showToast(editingId ? 'Libro actualizado ✓' : 'Libro creado ✓', 'ok')
      setShowForm(false); setEditingId(null); setForm(emptyBook); fetchBooks()
    } catch {
      showToast('Error de conexión al guardar', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (book: Book) => {
    setEditingId(book.id)
    setForm({ title: book.title, description: book.description ?? '', isbn: book.isbn ?? '', publishedYear: book.publishedYear?.toString() ?? '', genre: book.genre ?? '', pages: book.pages?.toString() ?? '', authorId: book.authorId })
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = (id: string, title: string) => {
    setConfirmAction({
      message: `¿Eliminar "${title}"?`,
      action: async () => {
        setConfirmAction(null)
        try {
          const res = await fetch(`/api/books/${id}`, { method: 'DELETE' })
          const data = await res.json()
          if (!res.ok) { showToast(data.error ?? 'Error al eliminar', 'err'); return }
          showToast('Libro eliminado ✓', 'ok')
          fetchBooks()
        } catch {
          showToast('Error de conexión al eliminar', 'err')
        }
      },
    })
  }

  const inputCls = "w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors bg-white"

  return (
    <div className="min-h-screen bg-slate-100">
      {toast && <Toast msg={toast.msg} type={toast.type} />}
      {confirmAction && (
        <ConfirmDialog
          message={confirmAction.message}
          onConfirm={confirmAction.action}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-700 to-violet-700 shadow-lg">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center text-white font-bold text-lg">📚</div>
            <span className="text-white text-xl font-bold tracking-tight">Biblioteca</span>
          </div>
          <nav className="flex gap-1">
            <Link href="/" className="text-white/80 hover:bg-white/10 px-4 py-2 rounded-lg text-sm font-medium transition-colors">Dashboard</Link>
            <Link href="/books" className="bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-semibold">Libros</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Title + button */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-black text-slate-800">Catálogo de Libros</h2>
            {pagination && <p className="text-slate-500 text-sm mt-0.5">{pagination.total} libro(s) encontrado(s)</p>}
          </div>
          <button onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(emptyBook) }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2">
            <span className="text-base">＋</span> Nuevo Libro
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">📖</div>
              <h3 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Libro' : 'Registrar Nuevo Libro'}</h3>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Título *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Título del libro" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Autor *</label>
                <select required value={form.authorId} onChange={(e) => setForm({ ...form, authorId: e.target.value })} className={inputCls}>
                  <option value="">Seleccionar autor…</option>
                  {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Género</label>
                <select value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} className={inputCls}>
                  <option value="">Sin género</option>
                  {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">ISBN</label>
                <input value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} placeholder="978-0-000-00000-0" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Año de Publicación</label>
                <input type="number" value={form.publishedYear} onChange={(e) => setForm({ ...form, publishedYear: e.target.value })} placeholder="Ej. 1967" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Páginas</label>
                <input type="number" value={form.pages} onChange={(e) => setForm({ ...form, pages: e.target.value })} placeholder="Ej. 320" className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Descripción</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Sinopsis o descripción breve…" className={`${inputCls} resize-none`} />
              </div>
              <div className="sm:col-span-2 flex gap-3">
                <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  {saving ? 'Guardando…' : editingId ? 'Guardar Cambios' : 'Crear Libro'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setForm(emptyBook) }}
                  className="border-2 border-slate-200 text-slate-600 hover:bg-slate-50 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-5">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">🔍 Filtros de búsqueda</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input type="search" placeholder="Buscar por título…" value={search} onChange={(e) => setSearch(e.target.value)}
              className="border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors" />
            <select value={genre} onChange={(e) => setGenre(e.target.value)}
              className="border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors">
              <option value="">Todos los géneros</option>
              {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <select value={authorFilter} onChange={(e) => setAuthorFilter(e.target.value)}
              className="border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors">
              <option value="">Todos los autores</option>
              {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
              className="border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors">
              <option value="createdAt">Ordenar: Fecha de creación</option>
              <option value="title">Ordenar: Título A-Z</option>
              <option value="publishedYear">Ordenar: Año de publicación</option>
            </select>
            <select value={order} onChange={(e) => setOrder(e.target.value)}
              className="border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-700 focus:outline-none focus:border-indigo-500 transition-colors">
              <option value="desc">↓ Descendente</option>
              <option value="asc">↑ Ascendente</option>
            </select>
          </div>
        </div>

        {/* Books list */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Buscando libros…</p>
          </div>
        ) : books.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-5xl mb-4">📭</p>
            <p className="text-slate-700 font-semibold text-lg">No se encontraron libros</p>
            <p className="text-slate-400 text-sm mt-1">Prueba con otros filtros o crea un nuevo libro</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {books.map((book) => (
              <div key={book.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-start justify-between hover:shadow-md transition-shadow">
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-14 bg-gradient-to-b from-indigo-400 to-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xs shrink-0 shadow-sm">
                    {book.publishedYear ? String(book.publishedYear).slice(2) : '??'}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">{book.title}</h3>
                    <Link href={`/authors/${book.author.id}`} className="text-indigo-600 text-sm hover:underline font-medium">
                      {book.author.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {book.genre && (
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${GENRE_COLORS[book.genre] ?? 'bg-slate-100 text-slate-600'}`}>
                          {book.genre}
                        </span>
                      )}
                      {book.publishedYear && (
                        <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">📅 {book.publishedYear}</span>
                      )}
                      {book.pages && (
                        <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">📄 {book.pages} págs.</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0 ml-4">
                  <button onClick={() => handleEdit(book)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
                    Editar
                  </button>
                  <button onClick={() => handleDelete(book.id, book.title)}
                    className="bg-red-50 hover:bg-red-100 text-red-700 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <button onClick={() => setPage((p) => p - 1)} disabled={!pagination.hasPrev}
              className="bg-white border-2 border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 rounded-xl text-sm font-bold transition-colors">
              ← Anterior
            </button>
            <div className="bg-white border-2 border-slate-200 px-5 py-2.5 rounded-xl">
              <span className="text-sm font-bold text-slate-700">Página {pagination.page}</span>
              <span className="text-sm text-slate-400"> de {pagination.totalPages}</span>
            </div>
            <button onClick={() => setPage((p) => p + 1)} disabled={!pagination.hasNext}
              className="bg-white border-2 border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-2.5 rounded-xl text-sm font-bold transition-colors">
              Siguiente →
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
