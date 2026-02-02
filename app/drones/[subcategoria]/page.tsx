'use client'

import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, ArrowLeft } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore'
import { db } from '@/lib/firebase'

interface Problema {
  id: string
  nome: string
  autorNome: string
  createdAt: any
}

function SubcategoriaDronesPageContent() {
  const params = useParams()
  const router = useRouter()
  const subcategoria = params.subcategoria as string
  const [busca, setBusca] = useState('')
  const [problemas, setProblemas] = useState<Problema[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const carregarProblemas = async () => {
      try {
        setLoading(true)
        let querySnapshot
        
        // Tentar com orderBy primeiro
        try {
          const q = query(
            collection(db, 'problemas'),
            where('area', '==', 'drones'),
            where('subcategoria', '==', subcategoria),
            orderBy('createdAt', 'desc')
          )
          querySnapshot = await getDocs(q)
        } catch (indexError: any) {
          // Se falhar por falta de índice, buscar sem orderBy e ordenar no cliente
          console.warn('Índice composto não encontrado, ordenando no cliente:', indexError)
          const q = query(
            collection(db, 'problemas'),
            where('area', '==', 'drones'),
            where('subcategoria', '==', subcategoria)
          )
          querySnapshot = await getDocs(q)
        }
        
        const problemasData: Problema[] = []
        querySnapshot.forEach((doc) => {
          const data = doc.data()
          problemasData.push({
            id: doc.id,
            nome: data.nome,
            autorNome: data.autorNome || 'Usuário',
            createdAt: data.createdAt,
          })
        })
        
        // Se não usou orderBy, ordenar no cliente
        if (problemasData.length > 0 && problemasData[0].createdAt) {
          problemasData.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0)
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0)
            return dateB.getTime() - dateA.getTime()
          })
        }
        
        setProblemas(problemasData)
      } catch (error) {
        console.error('Erro ao carregar problemas:', error)
      } finally {
        setLoading(false)
      }
    }

    carregarProblemas()
  }, [subcategoria])

  const problemasFiltrados = problemas.filter((problema) =>
    problema.nome.toLowerCase().includes(busca.toLowerCase())
  )

  const formatarData = (timestamp: any) => {
    if (!timestamp) return 'Data não disponível'
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    return date.toLocaleDateString('pt-BR')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/drones')}
                className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
              <h1 className="text-2xl font-bold text-gray-900 capitalize">
                {subcategoria}
              </h1>
            </div>
            <button
              onClick={() => router.push(`/drones/${subcategoria}/novo`)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Novo problema
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Campo de busca */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Digite o erro..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Lista de problemas */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-600">Carregando problemas...</p>
            </div>
          ) : problemasFiltrados.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <p className="text-gray-600">
                {busca ? 'Nenhum problema encontrado' : 'Nenhum problema cadastrado'}
              </p>
            </div>
          ) : (
            problemasFiltrados.map((problema) => (
              <Link
                key={problema.id}
                href={`/drones/${subcategoria}/${problema.id}`}
                className="block bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border-2 border-transparent hover:border-green-500"
              >
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {problema.nome}
                </h3>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>Autor: {problema.autorNome}</span>
                  <span>•</span>
                  <span>Data: {formatarData(problema.createdAt)}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </main>
    </div>
  )
}

export default function SubcategoriaDronesPage() {
  return (
    <ProtectedRoute>
      <SubcategoriaDronesPageContent />
    </ProtectedRoute>
  )
}
