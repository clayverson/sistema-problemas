'use client'

import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ArrowLeft, Calendar, User, Image as ImageIcon, Edit } from 'lucide-react'
import { doc, getDoc, deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'

interface Problema {
  id: string
  nome: string
  solucao: string
  area: string
  subcategoria: string
  autorNome: string
  autorEmail: string
  autorId: string
  createdAt: any
  fotos: string[]
}

function ProblemaDetailDronesPageContent() {
  const params = useParams()
  const router = useRouter()
  const { user, isAdmin } = useAuth()
  const subcategoria = params.subcategoria as string
  const problemaId = params.id as string
  
  const [problema, setProblema] = useState<Problema | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    carregarProblema()
  }, [problemaId])

  const carregarProblema = async () => {
    try {
      setLoading(true)
      const docRef = doc(db, 'problemas', problemaId)
      const docSnap = await getDoc(docRef)
      
      if (!docSnap.exists()) {
        setError('Problema não encontrado')
        return
      }

      const data = docSnap.data()
      setProblema({
        id: docSnap.id,
        nome: data.nome || 'Sem nome',
        solucao: data.solucao || '',
        area: data.area || '',
        subcategoria: data.subcategoria || '',
        autorNome: data.autorNome || 'Usuário',
        autorEmail: data.autorEmail || '',
        autorId: data.autorId || '',
        createdAt: data.createdAt,
        fotos: data.fotos || [],
      })
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar problema')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Tem certeza que deseja remover este problema?')) {
      return
    }

    try {
      setDeleting(true)
      await deleteDoc(doc(db, 'problemas', problemaId))
      router.push(`/drones/${subcategoria}`)
    } catch (err: any) {
      setError(err.message || 'Erro ao remover problema')
      setDeleting(false)
    }
  }

  const formatarData = (timestamp: any) => {
    if (!timestamp) return 'Data não disponível'
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const podeDeletar = isAdmin || (user && problema && user.uid === problema.autorId)

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Carregando problema...</div>
      </div>
    )
  }

  if (error && !problema) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <button
              onClick={() => router.push(`/drones/${subcategoria}`)}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-red-600">{error}</p>
          </div>
        </main>
      </div>
    )
  }

  if (!problema) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <button
              onClick={() => router.push(`/drones/${subcategoria}`)}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <div className="flex gap-2">
              {user && (
                <button
                  onClick={() => router.push(`/drones/${subcategoria}/${problemaId}/editar`)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                >
                  <Edit className="w-4 h-4" />
                  Editar
                </button>
              )}
              {podeDeletar && (
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting ? 'Removendo...' : 'Remover Problema'}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Título */}
          <h1 className="text-3xl font-bold text-gray-900 mb-6">{problema.nome}</h1>

          {/* Informações do problema */}
          <div className="mb-6 pb-6 border-b border-gray-200">
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>{problema.autorNome}</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>{formatarData(problema.createdAt)}</span>
              </div>
              <span>•</span>
              <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-semibold">
                {problema.subcategoria}
              </span>
            </div>
          </div>

          {/* Solução */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Solução Aplicada</h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                {problema.solucao}
              </p>
            </div>
          </div>

          {/* Fotos */}
          {problema.fotos && problema.fotos.length > 0 && (
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                Fotos ({problema.fotos.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {problema.fotos.map((foto, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={foto}
                      alt={`Foto ${index + 1}`}
                      className="w-full h-64 object-cover rounded-lg border border-gray-200"
                    />
                    <a
                      href={foto}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg"
                    >
                      <span className="text-white opacity-0 group-hover:opacity-100">
                        Ver em tamanho real
                      </span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Informações adicionais */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="text-sm text-gray-500">
              <p>Email do autor: {problema.autorEmail || 'Não disponível'}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function ProblemaDetailDronesPage() {
  return (
    <ProtectedRoute>
      <ProblemaDetailDronesPageContent />
    </ProtectedRoute>
  )
}
