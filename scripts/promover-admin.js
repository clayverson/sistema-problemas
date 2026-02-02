/**
 * Script para promover um usuário a administrador
 * 
 * Como usar:
 * 1. Abra o console do navegador (F12)
 * 2. Faça login no sistema
 * 3. Copie e cole este código no console
 * 4. Execute: promoverParaAdmin('email@do.usuario.com')
 * 
 * OU para promover o usuário atual:
 * promoverUsuarioAtualParaAdmin()
 */

import { doc, updateDoc, getDocs, query, where, collection } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

/**
 * Promove o usuário atual para administrador
 */
export async function promoverUsuarioAtualParaAdmin() {
  const user = auth.currentUser;
  
  if (!user) {
    console.error('Nenhum usuário logado!');
    return;
  }

  try {
    await updateDoc(doc(db, 'users', user.uid), {
      isAdmin: true
    });
    console.log('✅ Usuário promovido a administrador com sucesso!');
    console.log('Recarregue a página para ver as mudanças.');
  } catch (error) {
    console.error('❌ Erro ao promover usuário:', error);
  }
}

/**
 * Promove um usuário específico para administrador pelo email
 */
export async function promoverParaAdmin(email) {
  try {
    // Buscar usuário pelo email
    const q = query(
      collection(db, 'users'),
      where('email', '==', email)
    );
    
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      console.error('❌ Usuário não encontrado!');
      return;
    }

    const userDoc = querySnapshot.docs[0];
    await updateDoc(doc(db, 'users', userDoc.id), {
      isAdmin: true
    });
    
    console.log(`✅ Usuário ${email} promovido a administrador com sucesso!`);
  } catch (error) {
    console.error('❌ Erro ao promover usuário:', error);
  }
}

// Para usar no console do navegador (versão simplificada)
if (typeof window !== 'undefined') {
  window.promoverUsuarioAtualParaAdmin = async () => {
    const { doc, updateDoc } = await import('firebase/firestore');
    const { db, auth } = await import('../lib/firebase');
    
    const user = auth.currentUser;
    if (!user) {
      alert('Nenhum usuário logado!');
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        isAdmin: true
      });
      alert('Usuário promovido a administrador! Recarregue a página.');
      window.location.reload();
    } catch (error) {
      alert('Erro: ' + error.message);
    }
  };
}
