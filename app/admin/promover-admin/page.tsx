'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { doc, updateDoc, getDocs, query, where, collection } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import ProtectedRoute from '@/components/ProtectedRoute'
import { ArrowLeft } from 'lucide-react'

function PromoverAdminPageContent() {
  const router = useRouter()
  const { isAdmin: currentUserIsAdmin } = useAuth()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handlePromover = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    if (!email.trim()) {
      setError('Digite o email do usuário')
      setLoading(false)
      return
    }

    try {
      // Buscar usuário pelo email
      const q = query(
        collection(db, 'users'),
        where('email', '==', email.trim())
      )
      
      const querySnapshot = await getDocs(q)
      
      if (querySnapshot.empty) {
        setError('Usuário não encontrado com este email')
        setLoading(false)
        return
      }

      const userDoc = querySnapshot.docs[0]
      const userData = userDoc.data()

      if (userData.isAdmin) {
        setError('Este usuário já é administrador')
        setLoading(false)
        return
      }

      await updateDoc(doc(db, 'users', userDoc.id), {
        isAdmin: true
      })
      
      setMessage(`Usuário ${email} promovido a administrador com sucesso!`)
      setEmail('')
    } catch (err: any) {
      setError(err.message || 'Erro ao promover usuário')
    } finally {
      setLoading(false)
    }
  }

  if (!currentUserIsAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <p className="text-red-600">Acesso negado. Apenas administradores podem acessar esta página.</p>
        </div>
      </div>
    )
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
            <h1 className="text-2xl font-bold text-gray-900">Promover para Administrador</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-8">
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

          <form onSubmit={handlePromover} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email do usuário <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="usuario@exemplo.com"
              />
              <p className="mt-2 text-sm text-gray-500">
                Digite o email do usuário que deseja promover a administrador
              </p>
            </div>

            <div className="flex gap-4 justify-end">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Promovendo...' : 'Promover para Admin'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}

export default function PromoverAdminPage() {
  return (
    <ProtectedRoute requireAdmin={true}>
      <PromoverAdminPageContent />
    </ProtectedRoute>
  )
}
