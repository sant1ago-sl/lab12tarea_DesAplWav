'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

interface Book { id: string; title: string; genre?: string; publishedYear?: number; pages?: number; isbn?: string }
interface Author { id: string; name: string; email: string; bio?: string; nationality?: string; birthYear?: number; books: Book[] }
interface Stats {
  authorId: string; authorName: string; totalBooks: number
  firstBook: { title: string; year: number } | null
  latestBook: { title: string; year: number } | null
  averagePages: number; genres: string[]
  longestBook: { title: string; pages: number } | null
  shortestBook: { title: string; pages: number } | null
}
interface AuthorFormData { name: string; email: string; bio: string; nationality: string; birthYear: string }
interface BookFormData { title: string; description: string; isbn: string; publishedYear: string; genre: string; pages: string }

const GENRES = ['Novela', 'Cuento', 'Poesía', 'Ensayo', 'Periodismo', 'Biografía', 'Historia', 'Ciencia ficción', 'Terror', 'Romance', 'Otro']

const GENRE_COLORS: Record<string, string> = {
  'Novela': 'bg-violet-100 text-violet-700', 'Cuento': 'bg-blue-100 text-blue-700',
  'Poesía': 'bg-pink-100 text-pink-700', 'Ensayo': 'bg-amber-100 text-amber-700',
  'Periodismo': 'bg-cyan-100 text-cyan-700', 'Biografía': 'bg-green-100 text-green-700',
  'Historia': 'bg-orange-100 text-orange-700', 'Ciencia ficción': 'bg-indigo-100 text-indigo-700',
  'Terror': 'bg-red-100 text-red-700', 'Romance': 'bg-rose-100 text-rose-700',
  'Otro': 'bg-slate-100 text-slate-600',
}

const inputCls = "w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors bg-white"

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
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

export default function AuthorDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const [author, setAuthor] = useState<Author | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [loadingAuthor, setLoadingAuthor] = useState(true)
  const [loadingStats, setLoadingStats] = useState(true)

  const [showEditForm, setShowEditForm] = useState(false)
  const [authorForm, setAuthorForm] = useState<AuthorFormData>({ name: '', email: '', bio: '', nationality: '', birthYear: '' })
  const [savingAuthor, setSavingAuthor] = useState(false)

  const [showBookForm, setShowBookForm] = useState(false)
  const [editingBookId, setEditingBookId] = useState<string | null>(null)
  const [bookForm, setBookForm] = useState<BookFormData>({ title: '', description: '', isbn: '', publishedYear: '', genre: '', pages: '' })
  const [savingBook, setSavingBook] = useState(false)

  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ message: string; action: () => void } | null>(null)

  const showToast = (msg: string, type: 'ok' | 'err') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const fetchAuthor = useCallback(async () => {
    setLoadingAuthor(true)
    const res = await fetch(`/api/authors/${id}`)
    if (!res.ok) { router.push('/'); return }
    const data = await res.json()
    setAuthor(data)
    setAuthorForm({ name: data.name, email: data.email, bio: data.bio ?? '', nationality: data.nationality ?? '', birthYear: data.birthYear?.toString() ?? '' })
    setLoadingAuthor(false)
  }, [id, router])

  const fetchStats = useCallback(async () => {
    setLoadingStats(true)
    const res = await fetch(`/api/authors/${id}/stats`)
    if (res.ok) setStats(await res.json())
    setLoadingStats(false)
  }, [id])

  useEffect(() => { fetchAuthor(); fetchStats() }, [fetchAuthor, fetchStats])

  const handleAuthorSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingAuthor(true)
    try {
      const res = await fetch(`/api/authors/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...authorForm, birthYear: authorForm.birthYear ? parseInt(authorForm.birthYear) : undefined }) })
      const data = await res.json()
      if (!res.ok) { showToast(data.error ?? 'Error al actualizar autor', 'err'); return }
      showToast('Perfil actualizado ✓', 'ok')
      setShowEditForm(false)
      fetchAuthor(); fetchStats()
    } catch {
      showToast('Error de conexión al guardar', 'err')
    } finally {
      setSavingAuthor(false)
    }
  }

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingBook(true)
    const payload = { ...bookForm, authorId: id, publishedYear: bookForm.publishedYear ? parseInt(bookForm.publishedYear) : undefined, pages: bookForm.pages ? parseInt(bookForm.pages) : undefined, isbn: bookForm.isbn || undefined }
    try {
      const res = editingBookId
        ? await fetch(`/api/books/${editingBookId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        : await fetch('/api/books', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) { showToast(data.error ?? 'Error al guardar libro', 'err'); return }
      showToast(editingBookId ? 'Libro actualizado ✓' : 'Libro creado ✓', 'ok')
      setShowBookForm(false); setEditingBookId(null)
      setBookForm({ title: '', description: '', isbn: '', publishedYear: '', genre: '', pages: '' })
      fetchAuthor(); fetchStats()
    } catch {
      showToast('Error de conexión al guardar', 'err')
    } finally {
      setSavingBook(false)
    }
  }

  const handleEditBook = (book: Book) => {
    setEditingBookId(book.id)
    setBookForm({ title: book.title, description: '', isbn: book.isbn ?? '', publishedYear: book.publishedYear?.toString() ?? '', genre: book.genre ?? '', pages: book.pages?.toString() ?? '' })
    setShowBookForm(true)
  }

  const handleDeleteBook = (bookId: string, title: string) => {
    setConfirmAction({
      message: `¿Eliminar "${title}"?`,
      action: async () => {
        setConfirmAction(null)
        try {
          const res = await fetch(`/api/books/${bookId}`, { method: 'DELETE' })
          const data = await res.json()
          if (!res.ok) { showToast(data.error ?? 'Error al eliminar libro', 'err'); return }
          showToast('Libro eliminado ✓', 'ok')
          fetchAuthor(); fetchStats()
        } catch {
          showToast('Error de conexión al eliminar', 'err')
        }
      },
    })
  }

  if (loadingAuthor) return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 text-sm font-medium">Cargando perfil…</p>
      </div>
    </div>
  )

  if (!author) return null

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
            <Link href="/books" className="text-white/80 hover:bg-white/10 px-4 py-2 rounded-lg text-sm font-medium transition-colors">Libros</Link>
          </nav>
        </div>
      </header>

      {/* Author hero banner */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white">
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center gap-6">
          <div className="w-20 h-20 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg shrink-0">
            {initials(author.name)}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-black">{author.name}</h1>
            <p className="text-slate-300 mt-1">{author.email}</p>
            <div className="flex flex-wrap gap-3 mt-2">
              {author.nationality && (
                <span className="text-sm text-slate-300">🌎 {author.nationality}</span>
              )}
              {author.birthYear && (
                <span className="text-sm text-slate-300">🎂 Nacido en {author.birthYear}</span>
              )}
              <span className="text-sm text-indigo-300 font-semibold">📚 {author.books.length} libro(s)</span>
            </div>
          </div>
          <button onClick={() => setShowEditForm(!showEditForm)}
            className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-colors shrink-0">
            ✏️ Editar perfil
          </button>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Bio */}
        {author.bio && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 mb-6">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Biografía</p>
            <p className="text-slate-700 leading-relaxed">{author.bio}</p>
          </div>
        )}

        {/* Edit form */}
        {showEditForm && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-6">
            <h3 className="text-lg font-bold text-slate-800 mb-5">✏️ Editar información del autor</h3>
            <form onSubmit={handleAuthorSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nombre *</label>
                <input required value={authorForm.name} onChange={(e) => setAuthorForm({ ...authorForm, name: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Email *</label>
                <input required type="email" value={authorForm.email} onChange={(e) => setAuthorForm({ ...authorForm, email: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nacionalidad</label>
                <input value={authorForm.nationality} onChange={(e) => setAuthorForm({ ...authorForm, nationality: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Año de Nacimiento</label>
                <input type="number" value={authorForm.birthYear} onChange={(e) => setAuthorForm({ ...authorForm, birthYear: e.target.value })} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Biografía</label>
                <textarea rows={3} value={authorForm.bio} onChange={(e) => setAuthorForm({ ...authorForm, bio: e.target.value })} className={`${inputCls} resize-none`} />
              </div>
              <div className="sm:col-span-2 flex gap-3">
                <button type="submit" disabled={savingAuthor} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  {savingAuthor ? 'Guardando…' : 'Guardar Cambios'}
                </button>
                <button type="button" onClick={() => setShowEditForm(false)} className="border-2 border-slate-200 text-slate-600 hover:bg-slate-50 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Stats */}
        {!loadingStats && stats && stats.totalBooks > 0 && (
          <div className="mb-6">
            <h3 className="text-lg font-black text-slate-800 mb-3">📊 Estadísticas</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl p-4 text-white text-center shadow-md">
                <p className="text-3xl font-black">{stats.totalBooks}</p>
                <p className="text-indigo-200 text-xs font-semibold mt-1">Total libros</p>
              </div>
              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white text-center shadow-md">
                <p className="text-3xl font-black">{stats.averagePages}</p>
                <p className="text-emerald-200 text-xs font-semibold mt-1">Págs. promedio</p>
              </div>
              <div className="bg-gradient-to-br from-violet-500 to-purple-700 rounded-2xl p-4 text-white text-center shadow-md">
                <p className="text-3xl font-black">{stats.firstBook?.year ?? '—'}</p>
                <p className="text-violet-200 text-xs font-semibold mt-1">Primer libro</p>
              </div>
              <div className="bg-gradient-to-br from-orange-400 to-rose-500 rounded-2xl p-4 text-white text-center shadow-md">
                <p className="text-3xl font-black">{stats.latestBook?.year ?? '—'}</p>
                <p className="text-orange-100 text-xs font-semibold mt-1">Último libro</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stats.firstBook && (
                <div className="flex gap-3 items-start">
                  <span className="text-xl">🌱</span>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Primer libro</p>
                    <p className="text-slate-800 font-semibold text-sm mt-0.5">{stats.firstBook.title}</p>
                    <p className="text-slate-500 text-xs">{stats.firstBook.year}</p>
                  </div>
                </div>
              )}
              {stats.latestBook && (
                <div className="flex gap-3 items-start">
                  <span className="text-xl">🏆</span>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Último libro</p>
                    <p className="text-slate-800 font-semibold text-sm mt-0.5">{stats.latestBook.title}</p>
                    <p className="text-slate-500 text-xs">{stats.latestBook.year}</p>
                  </div>
                </div>
              )}
              {stats.longestBook && (
                <div className="flex gap-3 items-start">
                  <span className="text-xl">📖</span>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Libro más largo</p>
                    <p className="text-slate-800 font-semibold text-sm mt-0.5">{stats.longestBook.title}</p>
                    <p className="text-slate-500 text-xs">{stats.longestBook.pages} páginas</p>
                  </div>
                </div>
              )}
              {stats.shortestBook && (
                <div className="flex gap-3 items-start">
                  <span className="text-xl">📄</span>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Libro más corto</p>
                    <p className="text-slate-800 font-semibold text-sm mt-0.5">{stats.shortestBook.title}</p>
                    <p className="text-slate-500 text-xs">{stats.shortestBook.pages} páginas</p>
                  </div>
                </div>
              )}
              {stats.genres.length > 0 && (
                <div className="sm:col-span-2 flex gap-3 items-start">
                  <span className="text-xl">🏷️</span>
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Géneros</p>
                    <div className="flex flex-wrap gap-2">
                      {stats.genres.map((g) => (
                        <span key={g} className={`text-xs font-semibold px-3 py-1 rounded-full ${GENRE_COLORS[g] ?? 'bg-slate-100 text-slate-600'}`}>{g}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Books section */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-slate-800">
            📚 Libros <span className="text-slate-400 font-normal text-base">({author.books.length})</span>
          </h3>
          <button onClick={() => { setShowBookForm(!showBookForm); setEditingBookId(null); setBookForm({ title: '', description: '', isbn: '', publishedYear: '', genre: '', pages: '' }) }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2">
            <span>＋</span> Agregar libro
          </button>
        </div>

        {/* Book form */}
        {showBookForm && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-4">
            <h4 className="font-bold text-slate-800 mb-4">📖 {editingBookId ? 'Editar libro' : 'Nuevo libro'}</h4>
            <form onSubmit={handleBookSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Título *</label>
                <input required value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} placeholder="Título del libro" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Género</label>
                <select value={bookForm.genre} onChange={(e) => setBookForm({ ...bookForm, genre: e.target.value })} className={inputCls}>
                  <option value="">Sin género</option>
                  {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Año de Publicación</label>
                <input type="number" value={bookForm.publishedYear} onChange={(e) => setBookForm({ ...bookForm, publishedYear: e.target.value })} placeholder="Ej. 1967" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Páginas</label>
                <input type="number" value={bookForm.pages} onChange={(e) => setBookForm({ ...bookForm, pages: e.target.value })} placeholder="Ej. 320" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">ISBN</label>
                <input value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} placeholder="978-0-000-00000-0" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Descripción</label>
                <input value={bookForm.description} onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })} placeholder="Breve sinopsis" className={inputCls} />
              </div>
              <div className="sm:col-span-2 flex gap-3">
                <button type="submit" disabled={savingBook} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  {savingBook ? 'Guardando…' : editingBookId ? 'Guardar Cambios' : 'Crear Libro'}
                </button>
                <button type="button" onClick={() => { setShowBookForm(false); setEditingBookId(null) }}
                  className="border-2 border-slate-200 text-slate-600 hover:bg-slate-50 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Books list */}
        {author.books.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-slate-700 font-semibold">Este autor no tiene libros aún</p>
            <p className="text-slate-400 text-sm mt-1">Haz clic en "Agregar libro" para comenzar</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {author.books.map((book) => (
              <div key={book.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 flex items-center justify-between hover:shadow-md transition-shadow">
                <div className="flex gap-4 items-center">
                  <div className="w-9 h-12 bg-gradient-to-b from-indigo-400 to-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-xs shrink-0 shadow-sm">
                    {book.publishedYear ? String(book.publishedYear).slice(2) : '??'}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">{book.title}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {book.genre && (
                        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${GENRE_COLORS[book.genre] ?? 'bg-slate-100 text-slate-600'}`}>
                          {book.genre}
                        </span>
                      )}
                      {book.publishedYear && <span className="text-xs text-slate-500">📅 {book.publishedYear}</span>}
                      {book.pages && <span className="text-xs text-slate-500">📄 {book.pages} págs.</span>}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={() => handleEditBook(book)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
                    Editar
                  </button>
                  <button onClick={() => handleDeleteBook(book.id, book.title)}
                    className="bg-red-50 hover:bg-red-100 text-red-700 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
