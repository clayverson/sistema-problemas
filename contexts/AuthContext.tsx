'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { 
  User, 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile
} from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '@/lib/firebase'

interface AuthContextType {
  user: User | null
  userData: UserData | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (nome: string, email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  isAdmin: boolean
}

interface UserData {
  nome: string
  email: string
  isAdmin: boolean
  createdAt: any
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userData, setUserData] = useState<UserData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser)
      
      if (currentUser) {
        // Buscar dados do usuário no Firestore
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid))
        if (userDoc.exists()) {
          setUserData(userDoc.data() as UserData)
        } else {
          // Se não existir, criar documento básico
          const defaultUserData: UserData = {
            nome: currentUser.displayName || '',
            email: currentUser.email || '',
            isAdmin: false,
            createdAt: new Date()
          }
          await setDoc(doc(db, 'users', currentUser.uid), defaultUserData)
          setUserData(defaultUserData)
        }
      } else {
        setUserData(null)
      }
      
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }

  const signUp = async (nome: string, email: string, password: string) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password)
    
    // Atualizar perfil com nome
    await updateProfile(userCredential.user, {
      displayName: nome
    })

    // Criar documento do usuário no Firestore
    const userData: UserData = {
      nome,
      email,
      isAdmin: false,
      createdAt: new Date()
    }
    
    await setDoc(doc(db, 'users', userCredential.user.uid), userData)
  }

  const signOut = async () => {
    await firebaseSignOut(auth)
  }

  const isAdmin = userData?.isAdmin || false

  return (
    <AuthContext.Provider
      value={{
        user,
        userData,
        loading,
        signIn,
        signUp,
        signOut,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
