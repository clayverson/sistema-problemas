'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { collection, getDocs, addDoc, deleteDoc, doc, query, where, orderBy, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'
import { ArrowLeft, Plus, Trash2, FolderPlus } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

interface Subcategoria {
  id: string
  nome: string
  area: string
  createdAt: any
}

function SubcategoriasPageContent() {
  const router = useRouter()
  const { user } = useAuth()
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [nome, setNome] = useState('')
  const [area, setArea] = useState<'ti' | 'drones'>('ti')
  const [formLoading, setFormLoading] = useState(false)

  useEffect(() => {
    carregarSubcategorias()
  }, [])

  const carregarSubcategorias = async () => {
    try {
      setLoading(true)
      const q = query(collection(db, 'subcategorias'), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      
      const subcategoriasData: Subcategoria[] = []
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data()
        subcategoriasData.push({
          id: docSnap.id,
          nome: data.nome,
          area: data.area,
          createdAt: data.createdAt,
        })
      })
      
      setSubcategorias(subcategoriasData)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar subcategorias')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setFormLoading(true)

    if (!nome.trim()) {
      setError('Preencha o nome da subcategoria')
      setFormLoading(false)
      return
    }

    try {
      // Criar ID baseado no nome
      const id = nome
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')

      const subcategoriaData = {
        id,
        nome: nome.trim(),
        area,
        criadoPor: user?.uid,
        criadoPorNome: user?.displayName || user?.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }

      await addDoc(collection(db, 'subcategorias'), subcategoriaData)
      
      setMessage(`Subcategoria "${nome}" criada com sucesso!`)
      setNome('')
      setShowForm(false)
      carregarSubcategorias()
      setTimeout(() => setMessage(''), 3000)
    } catch (err: any) {
      setError(err.message || 'Erro ao criar subcategoria')
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async (subcategoriaId: string, subcategoriaNome: string) => {
    if (!confirm(`Tem certeza que deseja remover a subcategoria "${subcategoriaNome}"?`)) {
      return
    }

    try {
      await deleteDoc(doc(db, 'subcategorias', subcategoriaId))
      setMessage(`Subcategoria "${subcategoriaNome}" removida com sucesso!`)
      carregarSubcategorias()
      setTimeout(() => setMessage(''), 3000)
    } catch (err: any) {
      setError(err.message || 'Erro ao remover subcategoria')
      setTimeout(() => setError(''), 3000)
    }
  }

  const formatarData = (timestamp: any) => {
    if (!timestamp) return 'Data não disponível'
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return date.toLocaleDateString('pt-BR')
  }

  const subcategoriasTI = subcategorias.filter(s => s.area === 'ti')
  const subcategoriasDrones = subcategorias.filter(s => s.area === 'drones')

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/admin')}
                className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Gerenciar Subcategorias</h1>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Nova Subcategoria
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
            {message}
          </div>
        )}

        {/* Formulário de nova subcategoria */}
        {showForm && (
          <div className="mb-6 bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Nova Subcategoria</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="area" className="block text-sm font-medium text-gray-700 mb-2">
                  Área <span className="text-red-500">*</span>
                </label>
                <select
                  id="area"
                  value={area}
                  onChange={(e) => setArea(e.target.value as 'ti' | 'drones')}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                >
                  <option value="ti">T.I</option>
                  <option value="drones">Drones</option>
                </select>
              </div>
              <div>
                <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-2">
                  Nome da Subcategoria <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  placeholder="Ex: Redes, GPS, Firmware..."
                />
              </div>
              <div className="flex gap-4 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setNome('')
                    setError('')
                  }}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {formLoading ? 'Criando...' : 'Criar Subcategoria'}
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Carregando subcategorias...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Subcategorias T.I */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="bg-blue-600 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <FolderPlus className="w-5 h-5" />
                  Subcategorias T.I
                </h2>
              </div>
              <div className="p-6">
                {subcategoriasTI.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Nenhuma subcategoria cadastrada</p>
                ) : (
                  <ul className="space-y-2">
                    {subcategoriasTI.map((sub) => (
                      <li key={sub.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <span className="font-medium text-gray-900">{sub.nome}</span>
                          <span className="text-sm text-gray-500 ml-2">
                            ({formatarData(sub.createdAt)})
                          </span>
                        </div>
                        <button
                          onClick={() => handleDelete(sub.id, sub.nome)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Subcategorias Drones */}
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="bg-green-600 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <FolderPlus className="w-5 h-5" />
                  Subcategorias Drones
                </h2>
              </div>
              <div className="p-6">
                {subcategoriasDrones.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Nenhuma subcategoria cadastrada</p>
                ) : (
                  <ul className="space-y-2">
                    {subcategoriasDrones.map((sub) => (
                      <li key={sub.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <span className="font-medium text-gray-900">{sub.nome}</span>
                          <span className="text-sm text-gray-500 ml-2">
                            ({formatarData(sub.createdAt)})
                          </span>
                        </div>
                        <button
                          onClick={() => handleDelete(sub.id, sub.nome)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default function SubcategoriasPage() {
  return (
    <ProtectedRoute requireAdmin={true}>
      <SubcategoriasPageContent />
    </ProtectedRoute>
  )
}
