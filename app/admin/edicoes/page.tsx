'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { collection, getDocs, doc, updateDoc, getDoc, query, where, orderBy, deleteDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'
import { ArrowLeft, Check, X, Eye, FileText } from 'lucide-react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'

interface Edicao {
  id: string
  problemaId: string
  dadosPropostos: {
    nome: string
    solucao: string
    fotos: string[]
  }
  dadosOriginais: {
    nome: string
    solucao: string
    fotos: string[]
  }
  solicitadoPor: string
  solicitadoPorNome: string
  solicitadoPorEmail: string
  status: 'pendente' | 'aprovado' | 'rejeitado'
  createdAt: any
  updatedAt: any
  aprovadoPor?: string
  aprovadoPorNome?: string
}

interface Problema {
  nome: string
  area: string
  subcategoria: string
}

function EdicoesPageContent() {
  const router = useRouter()
  const { user, userData } = useAuth()
  const [edicoes, setEdicoes] = useState<Edicao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<'todos' | 'pendente' | 'aprovado' | 'rejeitado'>('todos')
  const [edicaoSelecionada, setEdicaoSelecionada] = useState<Edicao | null>(null)
  const [problemaInfo, setProblemaInfo] = useState<{ [key: string]: Problema }>({})
  const [mostrarComparacao, setMostrarComparacao] = useState(false)

  useEffect(() => {
    carregarEdicoes()
  }, [])

  useEffect(() => {
    // Carregar informações dos problemas para todas as edições
    const carregarTodosProblemas = async () => {
      const problemasMap: { [key: string]: Problema } = {}
      for (const edicao of edicoes) {
        if (!problemaInfo[edicao.problemaId]) {
          try {
            const docRef = doc(db, 'problemas', edicao.problemaId)
            const docSnap = await getDoc(docRef)
            if (docSnap.exists()) {
              const data = docSnap.data()
              problemasMap[edicao.problemaId] = {
                nome: data.nome,
                area: data.area,
                subcategoria: data.subcategoria,
              }
            }
          } catch (err) {
            console.error('Erro ao carregar informações do problema:', err)
          }
        }
      }
      if (Object.keys(problemasMap).length > 0) {
        setProblemaInfo(prev => ({ ...prev, ...problemasMap }))
      }
    }
    
    if (edicoes.length > 0) {
      carregarTodosProblemas()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edicoes])

  const carregarEdicoes = async () => {
    try {
      setLoading(true)
      const q = query(collection(db, 'edicoes'), orderBy('createdAt', 'desc'))
      const querySnapshot = await getDocs(q)
      
      const edicoesData: Edicao[] = []
      querySnapshot.forEach((docSnap) => {
        const data = docSnap.data()
        edicoesData.push({
          id: docSnap.id,
          problemaId: data.problemaId,
          dadosPropostos: data.dadosPropostos || {},
          dadosOriginais: data.dadosOriginais || {},
          solicitadoPor: data.solicitadoPor,
          solicitadoPorNome: data.solicitadoPorNome || 'Usuário',
          solicitadoPorEmail: data.solicitadoPorEmail || '',
          status: data.status || 'pendente',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          aprovadoPor: data.aprovadoPor,
          aprovadoPorNome: data.aprovadoPorNome,
        })
      })
      
      setEdicoes(edicoesData)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar solicitações de edição')
    } finally {
      setLoading(false)
    }
  }


  const handleAprovar = async (edicao: Edicao) => {
    if (!confirm('Tem certeza que deseja aprovar esta edição?')) {
      return
    }

    try {
      // Atualizar o problema com os dados propostos
      const problemaRef = doc(db, 'problemas', edicao.problemaId)
      await updateDoc(problemaRef, {
        nome: edicao.dadosPropostos.nome,
        solucao: edicao.dadosPropostos.solucao,
        fotos: edicao.dadosPropostos.fotos,
        updatedAt: serverTimestamp(),
      })

      // Atualizar a solicitação de edição
      const edicaoRef = doc(db, 'edicoes', edicao.id)
      await updateDoc(edicaoRef, {
        status: 'aprovado',
        aprovadoPor: user?.uid,
        aprovadoPorNome: userData?.nome || user?.displayName || 'Admin',
        updatedAt: serverTimestamp(),
      })

      setMessage('Edição aprovada com sucesso!')
      carregarEdicoes()
      setEdicaoSelecionada(null)
      setMostrarComparacao(false)
      setTimeout(() => setMessage(''), 3000)
    } catch (err: any) {
      setError(err.message || 'Erro ao aprovar edição')
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleRejeitar = async (edicao: Edicao) => {
    if (!confirm('Tem certeza que deseja rejeitar esta edição?')) {
      return
    }

    try {
      const edicaoRef = doc(db, 'edicoes', edicao.id)
      await updateDoc(edicaoRef, {
        status: 'rejeitado',
        aprovadoPor: user?.uid,
        aprovadoPorNome: userData?.nome || user?.displayName || 'Admin',
        updatedAt: serverTimestamp(),
      })

      setMessage('Edição rejeitada.')
      carregarEdicoes()
      setEdicaoSelecionada(null)
      setMostrarComparacao(false)
      setTimeout(() => setMessage(''), 3000)
    } catch (err: any) {
      setError(err.message || 'Erro ao rejeitar edição')
      setTimeout(() => setError(''), 3000)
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

  const edicoesFiltradas = filtroStatus === 'todos' 
    ? edicoes 
    : edicoes.filter(e => e.status === filtroStatus)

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
            <h1 className="text-2xl font-bold text-gray-900">Solicitações de Edição</h1>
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

        {/* Filtro */}
        <div className="mb-6 bg-white rounded-lg shadow-md p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filtrar por Status
          </label>
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as any)}
            className="w-full md:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            <option value="todos">Todas</option>
            <option value="pendente">Pendentes</option>
            <option value="aprovado">Aprovadas</option>
            <option value="rejeitado">Rejeitadas</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Carregando solicitações...</p>
          </div>
        ) : edicoesFiltradas.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Nenhuma solicitação encontrada</p>
          </div>
        ) : (
          <div className="space-y-4">
            {edicoesFiltradas.map((edicao) => (
              <div key={edicao.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {edicao.dadosPropostos.nome}
                      </h3>
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          edicao.status === 'pendente'
                            ? 'bg-yellow-100 text-yellow-800'
                            : edicao.status === 'aprovado'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {edicao.status === 'pendente'
                          ? 'Pendente'
                          : edicao.status === 'aprovado'
                          ? 'Aprovado'
                          : 'Rejeitado'}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>
                        <strong>Solicitado por:</strong> {edicao.solicitadoPorNome} ({edicao.solicitadoPorEmail})
                      </p>
                      <p>
                        <strong>Data:</strong> {formatarData(edicao.createdAt)}
                      </p>
                      {problemaInfo[edicao.problemaId] && (
                        <p>
                          <strong>Problema:</strong>{' '}
                          <Link
                            href={`/${problemaInfo[edicao.problemaId].area}/${problemaInfo[edicao.problemaId].subcategoria}/${edicao.problemaId}`}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            {problemaInfo[edicao.problemaId].nome}
                          </Link>
                        </p>
                      )}
                      {edicao.status !== 'pendente' && edicao.aprovadoPorNome && (
                        <p>
                          <strong>
                            {edicao.status === 'aprovado' ? 'Aprovado' : 'Rejeitado'} por:
                          </strong>{' '}
                          {edicao.aprovadoPorNome}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    {edicao.status === 'pendente' && (
                      <>
                        <button
                          onClick={() => {
                            setEdicaoSelecionada(edicao)
                            setMostrarComparacao(true)
                          }}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                        >
                          <Eye className="w-4 h-4" />
                          Ver Detalhes
                        </button>
                        <button
                          onClick={() => handleAprovar(edicao)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          Aprovar
                        </button>
                        <button
                          onClick={() => handleRejeitar(edicao)}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
                        >
                          <X className="w-4 h-4" />
                          Rejeitar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal de Comparação */}
        {mostrarComparacao && edicaoSelecionada && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-gray-900">Comparação de Edição</h2>
                  <button
                    onClick={() => {
                      setMostrarComparacao(false)
                      setEdicaoSelecionada(null)
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Original */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Versão Original</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                      <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">
                        {edicaoSelecionada.dadosOriginais.nome}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Solução</label>
                      <p className="text-gray-900 bg-gray-50 p-3 rounded-lg whitespace-pre-wrap">
                        {edicaoSelecionada.dadosOriginais.solucao}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Fotos ({edicaoSelecionada.dadosOriginais.fotos?.length || 0})
                      </label>
                      {edicaoSelecionada.dadosOriginais.fotos && edicaoSelecionada.dadosOriginais.fotos.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {edicaoSelecionada.dadosOriginais.fotos.map((foto, index) => (
                            <img
                              key={index}
                              src={foto}
                              alt={`Original ${index + 1}`}
                              className="w-full h-32 object-cover rounded-lg"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Proposta */}
                <div>
                  <h3 className="text-lg font-semibold text-green-600 mb-4">Versão Proposta</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                      <p className="text-gray-900 bg-green-50 p-3 rounded-lg">
                        {edicaoSelecionada.dadosPropostos.nome}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Solução</label>
                      <p className="text-gray-900 bg-green-50 p-3 rounded-lg whitespace-pre-wrap">
                        {edicaoSelecionada.dadosPropostos.solucao}
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Fotos ({edicaoSelecionada.dadosPropostos.fotos?.length || 0})
                      </label>
                      {edicaoSelecionada.dadosPropostos.fotos && edicaoSelecionada.dadosPropostos.fotos.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {edicaoSelecionada.dadosPropostos.fotos.map((foto, index) => (
                            <img
                              key={index}
                              src={foto}
                              alt={`Proposta ${index + 1}`}
                              className="w-full h-32 object-cover rounded-lg"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 border-t flex justify-end gap-4">
                <button
                  onClick={() => {
                    setMostrarComparacao(false)
                    setEdicaoSelecionada(null)
                  }}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                >
                  Fechar
                </button>
                <button
                  onClick={() => handleRejeitar(edicaoSelecionada)}
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Rejeitar
                </button>
                <button
                  onClick={() => handleAprovar(edicaoSelecionada)}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Aprovar Edição
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default function EdicoesPage() {
  return (
    <ProtectedRoute requireAdmin={true}>
      <EdicoesPageContent />
    </ProtectedRoute>
  )
}
