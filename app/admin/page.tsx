'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Users, FolderPlus, FileText, BarChart, Edit } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'

function AdminPageContent() {
  const router = useRouter()

  const atalhos = [
    {
      id: 'users',
      titulo: 'Gerenciar usuários',
      descricao: 'Visualizar, remover e promover usuários',
      icon: Users,
      href: '/admin/users',
      color: 'blue',
    },
    {
      id: 'promover-admin',
      titulo: 'Promover para Admin',
      descricao: 'Promover usuários a administrador',
      icon: Users,
      href: '/admin/promover-admin',
      color: 'blue',
    },
    {
      id: 'subcategorias',
      titulo: 'Criar subcategorias',
      descricao: 'Adicionar novas subcategorias para T.I e Drones',
      icon: FolderPlus,
      href: '/admin/subcategorias',
      color: 'green',
    },
    {
      id: 'problemas',
      titulo: 'Ver todos os problemas',
      descricao: 'Visualizar todos os problemas cadastrados',
      icon: FileText,
      href: '/admin/problemas',
      color: 'purple',
    },
    {
      id: 'relatorios',
      titulo: 'Relatórios',
      descricao: 'Gerar relatórios e estatísticas',
      icon: BarChart,
      href: '/admin/relatorios',
      color: 'orange',
    },
    {
      id: 'edicoes',
      titulo: 'Solicitações de Edição',
      descricao: 'Aprovar ou rejeitar edições de problemas',
      icon: Edit,
      href: '/admin/edicoes',
      color: 'purple',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-600 hover:text-gray-900"
              >
                ← Voltar
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Painel do Administrador</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {atalhos.map((atalho) => {
            const Icon = atalho.icon
            const colorConfig = {
              blue: {
                bg: 'bg-blue-100',
                text: 'text-blue-600',
                border: 'hover:border-blue-500',
              },
              green: {
                bg: 'bg-green-100',
                text: 'text-green-600',
                border: 'hover:border-green-500',
              },
              purple: {
                bg: 'bg-purple-100',
                text: 'text-purple-600',
                border: 'hover:border-purple-500',
              },
              orange: {
                bg: 'bg-orange-100',
                text: 'text-orange-600',
                border: 'hover:border-orange-500',
              },
            }
            const colors = colorConfig[atalho.color as keyof typeof colorConfig]

            return (
              <Link
                key={atalho.id}
                href={atalho.href}
                className={`bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border-2 border-transparent ${colors.border}`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg ${colors.bg} ${colors.text}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">
                      {atalho.titulo}
                    </h2>
                    <p className="text-gray-600 text-sm">
                      {atalho.descricao}
                    </p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </main>
    </div>
  )
}

export default function AdminPage() {
  return (
    <ProtectedRoute requireAdmin={true}>
      <AdminPageContent />
    </ProtectedRoute>
  )
}
