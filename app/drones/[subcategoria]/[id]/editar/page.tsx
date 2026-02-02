'use client'

import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { ArrowLeft, Upload, X, AlertCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { doc, getDoc, collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db, storage } from '@/lib/firebase'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import ProtectedRoute from '@/components/ProtectedRoute'

interface Problema {
  id: string
  nome: string
  solucao: string
  area: string
  subcategoria: string
  fotos: string[]
}

function EditarProblemaDronesPageContent() {
  const params = useParams()
  const router = useRouter()
  const { user, userData } = useAuth()
  const subcategoria = params.subcategoria as string
  const problemaId = params.id as string
  
  const [problemaOriginal, setProblemaOriginal] = useState<Problema | null>(null)
  const [nome, setNome] = useState('')
  const [solucao, setSolucao] = useState('')
  const [fotosExistentes, setFotosExistentes] = useState<string[]>([])
  const [fotosNovas, setFotosNovas] = useState<File[]>([])
  const [previewFotosNovas, setPreviewFotosNovas] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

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
      const problema: Problema = {
        id: docSnap.id,
        nome: data.nome || '',
        solucao: data.solucao || '',
        area: data.area || '',
        subcategoria: data.subcategoria || '',
        fotos: data.fotos || [],
      }
      
      setProblemaOriginal(problema)
      setNome(problema.nome)
      setSolucao(problema.solucao)
      setFotosExistentes(problema.fotos)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar problema')
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files)
      setFotosNovas([...fotosNovas, ...files])
      
      const previewPromises = files.map((file) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader()
          reader.onloadend = () => resolve(reader.result as string)
          reader.readAsDataURL(file)
        })
      })
      
      const newPreviews = await Promise.all(previewPromises)
      setPreviewFotosNovas([...previewFotosNovas, ...newPreviews])
    }
  }

  const removeFotoExistente = (index: number) => {
    setFotosExistentes(fotosExistentes.filter((_, i) => i !== index))
  }

  const removeFotoNova = (index: number) => {
    const newFotos = fotosNovas.filter((_, i) => i !== index)
    const newPreviews = previewFotosNovas.filter((_, i) => i !== index)
    setFotosNovas(newFotos)
    setPreviewFotosNovas(newPreviews)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)

    if (!nome.trim() || !solucao.trim()) {
      setError('Preencha todos os campos obrigatórios')
      setSaving(false)
      return
    }

    try {
      // Upload de novas fotos
      const novasFotosUrls: string[] = []
      for (const foto of fotosNovas) {
        const fotoRef = ref(storage, `problemas/${user?.uid}/${Date.now()}_${foto.name}`)
        await uploadBytes(fotoRef, foto)
        const url = await getDownloadURL(fotoRef)
        novasFotosUrls.push(url)
      }

      // Combinar fotos existentes (que não foram removidas) com novas
      const todasFotos = [...fotosExistentes, ...novasFotosUrls]

      // Criar solicitação de edição
      const edicaoData = {
        problemaId,
        dadosPropostos: {
          nome: nome.trim(),
          solucao: solucao.trim(),
          fotos: todasFotos,
        },
        dadosOriginais: {
          nome: problemaOriginal?.nome,
          solucao: problemaOriginal?.solucao,
          fotos: problemaOriginal?.fotos || [],
        },
        solicitadoPor: user?.uid,
        solicitadoPorNome: userData?.nome || user?.displayName || 'Usuário',
        solicitadoPorEmail: user?.email,
        status: 'pendente',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }

      await addDoc(collection(db, 'edicoes'), edicaoData)
      
      setMessage('Solicitação de edição enviada! Aguarde a aprovação do administrador.')
      setTimeout(() => {
        router.push(`/drones/${subcategoria}/${problemaId}`)
      }, 2000)
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar solicitação de edição. Tente novamente.')
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Carregando problema...</div>
      </div>
    )
  }

  if (error && !problemaOriginal) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <button
              onClick={() => router.push(`/drones/${subcategoria}/${problemaId}`)}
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push(`/drones/${subcategoria}/${problemaId}`)}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <h1 className="text-2xl font-bold text-gray-900">
              Editar Problema - {subcategoria}
            </h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Aviso sobre aprovação */}
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-yellow-900 mb-1">Atenção</h3>
            <p className="text-sm text-yellow-800">
              Suas alterações serão enviadas como uma solicitação de edição. Um administrador precisará aprovar antes que as mudanças sejam aplicadas ao problema.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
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

            {/* Fotos existentes */}
            {fotosExistentes.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fotos Existentes
                </label>
                <div className="grid grid-cols-3 gap-4">
                  {fotosExistentes.map((foto, index) => (
                    <div key={index} className="relative">
                      <img
                        src={foto}
                        alt={`Foto ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeFotoExistente(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload de novas fotos */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Adicionar Novas Fotos (opcional)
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

              {/* Preview das novas fotos */}
              {previewFotosNovas.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-4">
                  {previewFotosNovas.map((preview, index) => (
                    <div key={index} className="relative">
                      <img
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeFotoNova(index)}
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
                onClick={() => router.push(`/drones/${subcategoria}/${problemaId}`)}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Enviando...' : 'Enviar para Aprovação'}
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}

export default function EditarProblemaDronesPage() {
  return (
    <ProtectedRoute>
      <EditarProblemaDronesPageContent />
    </ProtectedRoute>
  )
}
