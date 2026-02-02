'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Navigation, Cpu, Battery, Plane, Plus, Folder } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { useEffect, useState } from 'react'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { db } from '@/lib/firebase'

interface Subcategoria {
  id: string
  nome: string
  icon?: any
}

function DronesPageContent() {
  const router = useRouter()
  const { user } = useAuth()
  const [subcategorias, setSubcategorias] = useState<Subcategoria[]>([])
  const [loading, setLoading] = useState(true)

  // Ícones padrão para subcategorias conhecidas
  const iconMap: { [key: string]: any } = {
    gps: Navigation,
    firmware: Cpu,
    bateria: Battery,
  }

  useEffect(() => {
    const carregarSubcategorias = async () => {
      try {
        // Subcategorias padrão
        const subcategoriasPadrao = [
          { id: 'gps', nome: 'GPS', icon: Navigation },
          { id: 'firmware', nome: 'Firmware', icon: Cpu },
          { id: 'bateria', nome: 'Bateria', icon: Battery },
        ]

        // Buscar subcategorias do Firebase
        const q = query(
          collection(db, 'subcategorias'),
          where('area', '==', 'drones')
        )
        const querySnapshot = await getDocs(q)
        
        const subcategoriasFirebase: Subcategoria[] = []
        querySnapshot.forEach((docSnap) => {
          const data = docSnap.data()
          const subId = data.id || docSnap.id
          subcategoriasFirebase.push({
            id: subId,
            nome: data.nome,
            icon: iconMap[subId] || Folder,
          })
        })

        // Combinar subcategorias padrão com as do Firebase
        const todasSubcategorias = [...subcategoriasPadrao]
        subcategoriasFirebase.forEach((sub) => {
          if (!todasSubcategorias.find((s) => s.id === sub.id)) {
			  todasSubcategorias.push(sub as any) 
				// Ou de forma mais precisa, garantindo o mapeamento de tipos
              
          }
        })

        setSubcategorias(todasSubcategorias)
      } catch (error) {
        console.error('Erro ao carregar subcategorias:', error)
        // Em caso de erro, usar apenas as padrão
        setSubcategorias([
          { id: 'gps', nome: 'GPS', icon: Navigation },
          { id: 'firmware', nome: 'Firmware', icon: Cpu },
          { id: 'bateria', nome: 'Bateria', icon: Battery },
        ])
      } finally {
        setLoading(false)
      }
    }

    carregarSubcategorias()
  }, [])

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
              <h1 className="text-2xl font-bold text-gray-900">Área Drones</h1>
            </div>
            {user && (
              <button
                onClick={() => router.push('/drones/nova-subcategoria')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Nova subcategoria
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-600">Carregando subcategorias...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {subcategorias.map((subcategoria) => {
            const Icon = subcategoria.icon
            return (
              <Link
                key={subcategoria.id}
                href={`/drones/${subcategoria.id}`}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border-2 border-transparent hover:border-green-500"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="bg-green-100 p-3 rounded-lg">
                    <Icon className="w-6 h-6 text-green-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {subcategoria.nome}
                  </h2>
                </div>
                <p className="text-gray-600 text-sm">
                  Ver problemas e soluções
                </p>
              </Link>
            )
          })}
          </div>
        )}
      </main>
    </div>
  )
}

export default function DronesPage() {
  return (
    <ProtectedRoute>
      <DronesPageContent />
    </ProtectedRoute>
  )
}
