'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'
import { ArrowLeft, BarChart, Users, FileText, TrendingUp } from 'lucide-react'

interface Estatisticas {
  totalUsuarios: number
  totalAdmins: number
  totalProblemas: number
  problemasTI: number
  problemasDrones: number
  problemasPorMes: { mes: string; quantidade: number }[]
  subcategoriasMaisUsadas: { nome: string; quantidade: number }[]
}

function RelatoriosPageContent() {
  const router = useRouter()
  const [estatisticas, setEstatisticas] = useState<Estatisticas>({
    totalUsuarios: 0,
    totalAdmins: 0,
    totalProblemas: 0,
    problemasTI: 0,
    problemasDrones: 0,
    problemasPorMes: [],
    subcategoriasMaisUsadas: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    carregarEstatisticas()
  }, [])

  const carregarEstatisticas = async () => {
    try {
      setLoading(true)

      // Carregar usuários
      const usersSnapshot = await getDocs(collection(db, 'users'))
      const totalUsuarios = usersSnapshot.size
      let totalAdmins = 0
      usersSnapshot.forEach((doc) => {
        if (doc.data().isAdmin) totalAdmins++
      })

      // Carregar problemas
      const problemasSnapshot = await getDocs(
        query(collection(db, 'problemas'), orderBy('createdAt', 'desc'))
      )
      const problemas: any[] = []
      problemasSnapshot.forEach((doc) => {
        problemas.push({
          ...doc.data(),
          id: doc.id,
        })
      })

      const totalProblemas = problemas.length
      const problemasTI = problemas.filter((p) => p.area === 'ti').length
      const problemasDrones = problemas.filter((p) => p.area === 'drones').length

      // Problemas por mês
      const problemasPorMesMap: { [key: string]: number } = {}
      problemas.forEach((problema) => {
        if (problema.createdAt) {
          const date = problema.createdAt.toDate
            ? problema.createdAt.toDate()
            : new Date(problema.createdAt)
          const mesAno = `${date.getMonth() + 1}/${date.getFullYear()}`
          problemasPorMesMap[mesAno] = (problemasPorMesMap[mesAno] || 0) + 1
        }
      })
      const problemasPorMes = Object.entries(problemasPorMesMap)
        .map(([mes, quantidade]) => ({ mes, quantidade }))
        .sort((a, b) => {
          const [mesA, anoA] = a.mes.split('/').map(Number)
          const [mesB, anoB] = b.mes.split('/').map(Number)
          if (anoA !== anoB) return anoB - anoA
          return mesB - mesA
        })
        .slice(0, 6)

      // Subcategorias mais usadas
      const subcategoriasMap: { [key: string]: number } = {}
      problemas.forEach((problema) => {
        const subcat = problema.subcategoria || 'Sem subcategoria'
        subcategoriasMap[subcat] = (subcategoriasMap[subcat] || 0) + 1
      })
      const subcategoriasMaisUsadas = Object.entries(subcategoriasMap)
        .map(([nome, quantidade]) => ({ nome, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade)
        .slice(0, 5)

      setEstatisticas({
        totalUsuarios,
        totalAdmins,
        totalProblemas,
        problemasTI,
        problemasDrones,
        problemasPorMes,
        subcategoriasMaisUsadas,
      })
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar estatísticas')
    } finally {
      setLoading(false)
    }
  }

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
            <h1 className="text-2xl font-bold text-gray-900">Relatórios e Estatísticas</h1>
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

        {loading ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Carregando estatísticas...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Cards de resumo */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total de Usuários</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {estatisticas.totalUsuarios}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Administradores</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {estatisticas.totalAdmins}
                    </p>
                  </div>
                  <div className="p-3 bg-purple-100 rounded-lg">
                    <Users className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total de Problemas</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {estatisticas.totalProblemas}
                    </p>
                  </div>
                  <div className="p-3 bg-green-100 rounded-lg">
                    <FileText className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Problemas T.I</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">
                      {estatisticas.problemasTI}
                    </p>
                  </div>
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Gráficos e tabelas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Problemas por mês */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Problemas por Mês
                </h2>
                {estatisticas.problemasPorMes.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Nenhum dado disponível</p>
                ) : (
                  <div className="space-y-3">
                    {estatisticas.problemasPorMes.map((item, index) => (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-gray-700">{item.mes}</span>
                          <span className="text-sm text-gray-600">{item.quantidade}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${
                                (item.quantidade /
                                  Math.max(...estatisticas.problemasPorMes.map((i) => i.quantidade))) *
                                100
                              }%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Subcategorias mais usadas */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <BarChart className="w-5 h-5" />
                  Subcategorias Mais Usadas
                </h2>
                {estatisticas.subcategoriasMaisUsadas.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Nenhum dado disponível</p>
                ) : (
                  <div className="space-y-3">
                    {estatisticas.subcategoriasMaisUsadas.map((item, index) => (
                      <div key={index}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-gray-700">{item.nome}</span>
                          <span className="text-sm text-gray-600">{item.quantidade}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-600 h-2 rounded-full"
                            style={{
                              width: `${
                                (item.quantidade /
                                  Math.max(
                                    ...estatisticas.subcategoriasMaisUsadas.map((i) => i.quantidade)
                                  )) *
                                100
                              }%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Distribuição por área */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Distribuição por Área</h2>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">T.I</span>
                    <span className="text-lg font-bold text-blue-600">
                      {estatisticas.problemasTI}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-blue-600 h-4 rounded-full"
                      style={{
                        width: `${
                          estatisticas.totalProblemas > 0
                            ? (estatisticas.problemasTI / estatisticas.totalProblemas) * 100
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Drones</span>
                    <span className="text-lg font-bold text-green-600">
                      {estatisticas.problemasDrones}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-green-600 h-4 rounded-full"
                      style={{
                        width: `${
                          estatisticas.totalProblemas > 0
                            ? (estatisticas.problemasDrones / estatisticas.totalProblemas) * 100
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default function RelatoriosPage() {
  return (
    <ProtectedRoute requireAdmin={true}>
      <RelatoriosPageContent />
    </ProtectedRoute>
  )
}
