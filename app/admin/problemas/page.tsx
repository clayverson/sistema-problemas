'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { collection, getDocs, deleteDoc, doc, query, orderBy } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'
import { ArrowLeft, Trash2, FileText, Search } from 'lucide-react'
import Link from 'next/link'

interface Problema {
  id: string
  nome: string
  solucao: string
  area: string
  subcategoria: string
  autorNome: string
  autorEmail: string
  createdAt: any
  fotos: string[]
}

function ProblemasPageContent() {
  const router = useRouter()
  const [problemas, setProblemas] = useState<Problema[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busca, setBusca] = useState('')
  const [filtroArea, setFiltroArea] = useState<'todos' | 'ti' | 'drones'>('todos')

  useEffect(() => {
    carregarProblemas()
  }, [])

  const carregarProblemas = async () => {
    try {
      setLoading(true)
      const q = query(collection(db, 'problemas'), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      
      const problemasData: Problema[] = []
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data()
        problemasData.push({
          id: docSnap.id,
          nome: data.nome || 'Sem nome',
          solucao: data.solucao || '',
          area: data.area || '',
          subcategoria: data.subcategoria || '',
          autorNome: data.autorNome || 'Usuário',
          autorEmail: data.autorEmail || '',
          createdAt: data.createdAt,
          fotos: data.fotos || [],
        })
      })
      
      setProblemas(problemasData)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar problemas')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (problemaId: string, problemaNome: string) => {
    if (!confirm(`Tem certeza que deseja remover o problema "${problemaNome}"?`)) {
      return
    }

    try {
      await deleteDoc(doc(db, 'problemas', problemaId))
      setMessage(`Problema "${problemaNome}" removido com sucesso!`)
      carregarProblemas()
      setTimeout(() => setMessage(''), 3000)
    } catch (err: any) {
      setError(err.message || 'Erro ao remover problema')
      setTimeout(() => setError(''), 3000)
    }
  }

  const formatarData = (timestamp: any) => {
    if (!timestamp) return 'Data não disponível'
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return date.toLocaleDateString('pt-BR')
  }

  const problemasFiltrados = problemas.filter((problema) => {
    const matchBusca = problema.nome.toLowerCase().includes(busca.toLowerCase()) ||
                      problema.solucao.toLowerCase().includes(busca.toLowerCase()) ||
                      problema.subcategoria.toLowerCase().includes(busca.toLowerCase())
    const matchArea = filtroArea === 'todos' || problema.area === filtroArea
    return matchBusca && matchArea
  })

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/admin')}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Todos os Problemas</h1>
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

        {/* Filtros */}
        <div className="mb-6 bg-white rounded-lg shadow-md p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Buscar
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por nome, solução ou subcategoria..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filtrar por Área
              </label>
              <select
                value={filtroArea}
                onChange={(e) => setFiltroArea(e.target.value as 'todos' | 'ti' | 'drones')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                <option value="todos">Todas as áreas</option>
                <option value="ti">T.I</option>
                <option value="drones">Drones</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Carregando problemas...</p>
          </div>
        ) : problemasFiltrados.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Nenhum problema encontrado</p>
          </div>
        ) : (
          <div className="space-y-4">
            {problemasFiltrados.map((problema) => (
              <div
                key={problema.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-semibold text-gray-900">{problema.nome}</h3>
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          problema.area === 'ti'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {problema.area.toUpperCase()}
                      </span>
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                        {problema.subcategoria}
                      </span>
                    </div>
                    <p className="text-gray-600 mb-3 line-clamp-2">{problema.solucao}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>Autor: {problema.autorNome}</span>
                      <span>•</span>
                      <span>Email: {problema.autorEmail}</span>
                      <span>•</span>
                      <span>Data: {formatarData(problema.createdAt)}</span>
                      {problema.fotos.length > 0 && (
                        <>
                          <span>•</span>
                          <span>{problema.fotos.length} foto(s)</span>
                        </>
                      )}
                    </div>
                    <div className="mt-3">
                      <Link
                        href={`/${problema.area}/${problema.subcategoria}/${problema.id}`}
                        className="text-purple-600 hover:text-purple-800 text-sm font-medium"
                      >
                        Ver detalhes →
                      </Link>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(problema.id, problema.nome)}
                    className="ml-4 text-red-600 hover:text-red-900 flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 text-center text-gray-600">
          <p>Total de problemas: {problemasFiltrados.length}</p>
        </div>
      </main>
    </div>
  )
}

export default function ProblemasPage() {
  return (
    <ProtectedRoute requireAdmin={true}>
      <ProblemasPageContent />
    </ProtectedRoute>
  )
}
