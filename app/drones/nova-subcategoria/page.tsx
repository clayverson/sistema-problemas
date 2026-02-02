'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'

function NovaSubcategoriaDronesPageContent() {
  const router = useRouter()
  const { user } = useAuth()
  const [nome, setNome] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!nome.trim()) {
      setError('Preencha o nome da subcategoria')
      setLoading(false)
      return
    }

    try {
      // Criar ID baseado no nome (lowercase, sem espaços, com hífens)
      const id = nome
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')

      // Verificar se já existe uma subcategoria com esse ID
      const subcategoriaData = {
        id,
        nome: nome.trim(),
        area: 'drones',
        criadoPor: user?.uid,
        criadoPorNome: user?.displayName || user?.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }

      await addDoc(collection(db, 'subcategorias'), subcategoriaData)
      
      router.push('/drones')
    } catch (err: any) {
      setError(err.message || 'Erro ao criar subcategoria. Tente novamente.')
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!user) {
      router.push('/drones')
    }
  }, [user, router])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/drones')}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <h1 className="text-2xl font-bold text-gray-900">
              Nova Subcategoria - Drones
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Nome da subcategoria */}
            <div>
              <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-2">
                Nome da subcategoria <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Ex: Câmera, Motor, Controle remoto..."
              />
              <p className="mt-2 text-sm text-gray-500">
                O nome será usado para criar um ID único para a subcategoria
              </p>
            </div>

            {/* Botões */}
            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={() => router.push('/drones')}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Criando...' : 'Criar Subcategoria'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}

export default function NovaSubcategoriaDronesPage() {
  return (
    <ProtectedRoute>
      <NovaSubcategoriaDronesPageContent />
    </ProtectedRoute>
  )
}
