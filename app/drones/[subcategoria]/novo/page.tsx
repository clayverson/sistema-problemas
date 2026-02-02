'use client'

import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, Upload, X } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db, storage } from '@/lib/firebase'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import ProtectedRoute from '@/components/ProtectedRoute'

function NovoProblemaDronesPageContent() {
  const params = useParams()
  const router = useRouter()
  const { user, userData } = useAuth()
  const subcategoria = params.subcategoria as string
  
  const [nome, setNome] = useState('')
  const [solucao, setSolucao] = useState('')
  const [fotos, setFotos] = useState<File[]>([])
  const [previewFotos, setPreviewFotos] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files)
      setFotos([...fotos, ...files])
      
      // Criar previews
      const previewPromises = files.map((file) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.readAsDataURL(file)
        })
      })
      
      const newPreviews = await Promise.all(previewPromises)
      setPreviewFotos([...previewFotos, ...newPreviews])
    }
  }

  const removeFoto = (index: number) => {
    const newFotos = fotos.filter((_, i) => i !== index)
    const newPreviews = previewFotos.filter((_, i) => i !== index)
    setFotos(newFotos)
    setPreviewFotos(newPreviews)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (!nome.trim() || !solucao.trim()) {
      setError('Preencha todos os campos obrigatórios')
      setLoading(false)
      return
    }

    try {
      // Upload de fotos
      const fotosUrls: string[] = []
      for (const foto of fotos) {
        const fotoRef = ref(storage, `problemas/${user?.uid}/${Date.now()}_${foto.name}`)
        await uploadBytes(fotoRef, foto)
        const url = await getDownloadURL(fotoRef)
        fotosUrls.push(url)
      }

      // Criar documento do problema
      const problemaData = {
        nome,
        solucao,
        fotos: fotosUrls,
        subcategoria,
        area: 'drones',
        autorId: user?.uid,
        autorNome: userData?.nome || user?.displayName || 'Usuário',
        autorEmail: user?.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }

      await addDoc(collection(db, 'problemas'), problemaData)
      
      router.push(`/drones/${subcategoria}`)
    } catch (err: any) {
      setError(err.message || 'Erro ao criar problema. Tente novamente.')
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
              onClick={() => router.push(`/drones/${subcategoria}`)}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <h1 className="text-2xl font-bold text-gray-900">
              Novo Problema - {subcategoria}
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          <div className="space-y-6">
            {/* Nome do erro */}
            <div>
              <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-2">
                Nome do erro <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Ex: Drone não conecta ao GPS"
              />
            </div>

            {/* Solução aplicada */}
            <div>
              <label htmlFor="solucao" className="block text-sm font-medium text-gray-700 mb-2">
                Solução aplicada <span className="text-red-500">*</span>
              </label>
              <textarea
                id="solucao"
                value={solucao}
                onChange={(e) => setSolucao(e.target.value)}
                required
                rows={8}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Descreva a solução aplicada para resolver o problema..."
              />
            </div>

            {/* Upload de fotos */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fotos (opcional)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <label htmlFor="fotos" className="cursor-pointer">
                  <span className="text-green-600 hover:text-green-700 font-medium">
                    Clique para fazer upload
                  </span>
                  <span className="text-gray-600"> ou arraste arquivos aqui</span>
                </label>
                <input
                  type="file"
                  id="fotos"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* Preview das fotos */}
              {previewFotos.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-4">
                  {previewFotos.map((preview, index) => (
                    <div key={index} className="relative">
                      <img
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeFoto(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Botões */}
            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={() => router.push(`/drones/${subcategoria}`)}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Salvando...' : 'Salvar Problema'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}

export default function NovoProblemaDronesPage() {
  return (
    <ProtectedRoute>
      <NovoProblemaDronesPageContent />
    </ProtectedRoute>
  )
}
