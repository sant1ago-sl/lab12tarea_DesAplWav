'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface Author {
  id: string; name: string; email: string; bio?: string
  nationality?: string; birthYear?: number; _count?: { books: number }
}

interface FormData {
  name: string; email: string; bio: string; nationality: string; birthYear: string
}

const emptyForm: FormData = { name: '', email: '', bio: '', nationality: '', birthYear: '' }

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}

const AVATAR_COLORS = [
  'bg-violet-500', 'bg-blue-500', 'bg-emerald-500', 'bg-orange-500',
  'bg-pink-500', 'bg-cyan-500', 'bg-rose-500', 'bg-teal-500',
]
function avatarColor(id: string) {
  const n = id.charCodeAt(0) + id.charCodeAt(1)
  return AVATAR_COLORS[n % AVATAR_COLORS.length]
}

function Toast({ msg, type }: { msg: string; type: 'ok' | 'err' }) {
  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-white text-sm font-semibold transition-all ${type === 'ok' ? 'bg-emerald-600' : 'bg-red-600'}`}>
      <span>{type === 'ok' ? '✅' : '❌'}</span>
      {msg}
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

export default function Dashboard() {
  const [authors, setAuthors] = useState<Author[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormData>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ message: string; action: () => void } | null>(null)

  const showToast = (msg: string, type: 'ok' | 'err') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const fetchAuthors = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/authors')
      if (!res.ok) throw new Error('Error del servidor')
      setAuthors(await res.json())
    } catch {
      showToast('No se pudo cargar la lista de autores', 'err')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAuthors() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, birthYear: form.birthYear ? parseInt(form.birthYear) : undefined }
      const res = editingId
        ? await fetch(`/api/authors/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        : await fetch('/api/authors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })

      const data = await res.json()
      if (!res.ok) { showToast(data.error ?? 'Error al guardar', 'err'); return }

      showToast(editingId ? 'Autor actualizado ✓' : 'Autor creado ✓', 'ok')
      setShowForm(false); setEditingId(null); setForm(emptyForm)
      fetchAuthors()
    } catch {
      showToast('Error de conexión al guardar', 'err')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (author: Author) => {
    setEditingId(author.id)
    setForm({ name: author.name, email: author.email, bio: author.bio ?? '', nationality: author.nationality ?? '', birthYear: author.birthYear?.toString() ?? '' })
    setShowForm(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = (id: string, name: string) => {
    setConfirmAction({
      message: `¿Eliminar a "${name}" y todos sus libros?`,
      action: async () => {
        setConfirmAction(null)
        try {
          const res = await fetch(`/api/authors/${id}`, { method: 'DELETE' })
          const data = await res.json()
          if (!res.ok) { showToast(data.error ?? 'Error al eliminar', 'err'); return }
          showToast('Autor eliminado ✓', 'ok')
          fetchAuthors()
        } catch {
          showToast('Error de conexión al eliminar', 'err')
        }
      },
    })
  }

  const handleSeed = async () => {
    setSeeding(true)
    try {
      const res = await fetch('/api/seed', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) { showToast(data.error ?? 'Error al cargar datos', 'err'); return }
      if (data.skipped) { showToast('Ya hay datos cargados, no se sobrescribieron', 'err'); return }
      showToast(`Datos de ejemplo creados: ${data.authors?.length} autores ✓`, 'ok')
      fetchAuthors()
    } catch {
      showToast('Error de conexión al cargar datos de ejemplo', 'err')
    } finally {
      setSeeding(false)
    }
  }

  const handleClearAll = () => {
    setConfirmAction({
      message: '¿Eliminar TODOS los autores y libros? Esta acción no se puede deshacer.',
      action: async () => {
        setConfirmAction(null)
        try {
          const res = await fetch('/api/seed', { method: 'DELETE' })
          if (!res.ok) { showToast('Error al limpiar datos', 'err'); return }
          showToast('Todos los datos eliminados ✓', 'ok')
          fetchAuthors()
        } catch {
          showToast('Error de conexión', 'err')
        }
      },
    })
  }

  const totalBooks = authors.reduce((sum, a) => sum + (a._count?.books ?? 0), 0)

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
      <header className="bg-indigo-700 shadow-lg">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center text-white font-bold text-lg">📚</div>
            <span className="text-white text-xl font-bold tracking-tight">Biblioteca</span>
          </div>
          <nav className="flex gap-1">
            <Link href="/" className="bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-semibold">Dashboard</Link>
            <Link href="/books" className="text-white/80 hover:bg-white/10 px-4 py-2 rounded-lg text-sm font-medium transition-colors">Libros</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-md">
            <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wider">Autores</p>
            <p className="text-4xl font-black mt-2">{authors.length}</p>
          </div>
          <div className="bg-emerald-600 rounded-2xl p-5 text-white shadow-md">
            <p className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">Libros</p>
            <p className="text-4xl font-black mt-2">{totalBooks}</p>
          </div>
          <div className="bg-orange-500 rounded-2xl p-5 text-white shadow-md">
            <p className="text-orange-100 text-xs font-semibold uppercase tracking-wider">Promedio</p>
            <p className="text-4xl font-black mt-2">{authors.length > 0 ? (totalBooks / authors.length).toFixed(1) : 0}</p>
            <p className="text-orange-100 text-xs mt-1">libros/autor</p>
          </div>
          <div className="bg-violet-600 rounded-2xl p-5 text-white shadow-md">
            <p className="text-violet-200 text-xs font-semibold uppercase tracking-wider">Estado</p>
            <p className="text-lg font-black mt-2">Activo</p>
            <p className="text-violet-200 text-xs mt-1">BD conectada</p>
          </div>
        </div>

        {/* Section header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-2xl font-black text-slate-800">Autores</h2>
            <p className="text-slate-500 text-sm mt-0.5">{authors.length} autor(es) registrados</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {authors.length === 0 && (
              <button onClick={handleSeed} disabled={seeding}
                className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2">
                {seeding ? '⏳ Cargando…' : '🌱 Cargar datos de ejemplo'}
              </button>
            )}
            {authors.length > 0 && (
              <button onClick={handleClearAll}
                className="bg-slate-200 hover:bg-red-100 text-slate-600 hover:text-red-700 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors">
                🗑️ Limpiar todo
              </button>
            )}
            <button onClick={() => { setShowForm(!showForm); setEditingId(null); setForm(emptyForm) }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2">
              <span className="text-base">＋</span> Nuevo Autor
            </button>
          </div>
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 mb-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 text-lg">✏️</div>
              <h3 className="text-lg font-bold text-slate-800">{editingId ? 'Editar Autor' : 'Registrar Nuevo Autor'}</h3>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nombre *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ej. Gabriel García Márquez"
                  className="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Email *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="autor@ejemplo.com"
                  className="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Nacionalidad</label>
                <input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                  placeholder="Ej. Colombiana"
                  className="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Año de Nacimiento</label>
                <input type="number" value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: e.target.value })}
                  placeholder="Ej. 1927"
                  className="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Biografía</label>
                <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Breve descripción del autor…"
                  className="w-full border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 transition-colors resize-none" />
              </div>
              <div className="sm:col-span-2 flex gap-3">
                <button type="submit" disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  {saving ? 'Guardando…' : editingId ? 'Guardar Cambios' : 'Crear Autor'}
                </button>
                <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setForm(emptyForm) }}
                  className="border-2 border-slate-200 text-slate-600 hover:bg-slate-50 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Authors list */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Cargando autores…</p>
          </div>
        ) : authors.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-5xl mb-4">📖</p>
            <p className="text-slate-700 font-semibold text-lg">No hay autores registrados</p>
            <p className="text-slate-400 text-sm mt-1 mb-6">Crea tu primer autor o carga los datos de ejemplo</p>
            <button onClick={handleSeed} disabled={seeding}
              className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white px-6 py-3 rounded-xl text-sm font-bold transition-colors inline-flex items-center gap-2">
              {seeding ? '⏳ Cargando…' : '🌱 Cargar datos de ejemplo'}
            </button>
          </div>
        ) : (
          <div className="grid gap-3">
            {authors.map((author) => (
              <div key={author.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex items-center justify-between hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 ${avatarColor(author.id)} rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                    {initials(author.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">{author.name}</h3>
                    <p className="text-slate-500 text-sm">{author.email}</p>
                    <div className="flex items-center gap-3 mt-1">
                      {author.nationality && <span className="text-xs text-slate-400">🌎 {author.nationality}</span>}
                      <span className="inline-flex items-center gap-1 text-xs bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-full">
                        📚 {author._count?.books ?? 0} libro(s)
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`/authors/${author.id}`}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
                    Ver perfil
                  </Link>
                  <button onClick={() => handleEdit(author)}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-2 rounded-lg text-xs font-bold transition-colors">
                    Editar
                  </button>
                  <button onClick={() => handleDelete(author.id, author.name)}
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
