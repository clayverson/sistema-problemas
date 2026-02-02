# Regras de Segurança do Firebase

Este documento contém as regras de segurança para Firestore e Storage do Firebase, configuradas para diferenciar entre usuários administradores e usuários comuns.

## 📋 Estrutura das Regras

### Firestore Rules (`firestore.rules`)

#### Coleção `users`
- **Leitura**: Qualquer usuário autenticado pode ler perfis
- **Criação**: Usuários podem criar seu próprio perfil ao se registrar (com `isAdmin: false`)
- **Atualização**: 
  - Admins podem atualizar qualquer perfil
  - Usuários podem atualizar apenas seu próprio perfil (mas não podem mudar `isAdmin`)
- **Exclusão**: Apenas admins podem deletar usuários

#### Coleção `problemas`
- **Leitura**: Qualquer usuário autenticado pode ler problemas
- **Criação**: Qualquer usuário autenticado pode criar problemas (deve ser o autor)
- **Atualização**: Apenas o autor ou admin pode atualizar
- **Exclusão**: Apenas o autor ou admin pode deletar

#### Coleção `subcategorias`
- **Leitura**: Qualquer usuário autenticado pode ler subcategorias
- **Criação**: Qualquer usuário autenticado pode criar subcategorias
- **Atualização**: Apenas admins podem atualizar
- **Exclusão**: Apenas admins podem deletar

### Storage Rules (`storage.rules`)

#### Caminho `/problemas/{userId}/{fileName}`
- **Upload**: Usuários autenticados podem fazer upload apenas em sua própria pasta
- **Limite**: Máximo 5MB por arquivo
- **Tipo**: Apenas imagens (`image/*`)
- **Leitura**: Qualquer usuário autenticado pode ler imagens
- **Exclusão**: Apenas o dono ou admin pode deletar

## 🚀 Como Aplicar as Regras

### 1. Firestore Rules

1. Acesse o [Console do Firebase](https://console.firebase.google.com/)
2. Selecione seu projeto: `troubleshooting-bb246`
3. No menu lateral, clique em **Firestore Database**
4. Vá para a aba **Regras**
5. Copie o conteúdo do arquivo `firestore.rules`
6. Cole no editor de regras
7. Clique em **Publicar**

### 2. Storage Rules

1. No Console do Firebase, clique em **Storage**
2. Vá para a aba **Regras**
3. Copie o conteúdo do arquivo `storage.rules`
4. Cole no editor de regras
5. Clique em **Publicar**

## ⚠️ Importante

### Tornar um Usuário Admin

Para tornar um usuário administrador, você precisa:

1. Acessar o Firestore no Console do Firebase
2. Ir para a coleção `users`
3. Encontrar o documento do usuário (pelo UID)
4. Editar o campo `isAdmin` e alterar para `true`
5. Salvar

**Ou** usar o código abaixo no console do navegador (apenas para desenvolvimento):

```javascript
// No console do navegador, após fazer login
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './lib/firebase';
import { auth } from './lib/firebase';

// Tornar o usuário atual admin
const user = auth.currentUser;
if (user) {
  await updateDoc(doc(db, 'users', user.uid), {
    isAdmin: true
  });
  console.log('Usuário promovido a admin!');
}
```

### Testar as Regras

Você pode testar as regras usando o simulador no Console do Firebase:

1. **Firestore**: Firestore Database > Regras > Simulador
2. **Storage**: Storage > Regras > Simulador

## 🔒 Segurança

- Todas as operações requerem autenticação
- Usuários só podem modificar seus próprios dados (exceto admins)
- Admins têm acesso completo
- Uploads de imagens são limitados a 5MB
- Apenas imagens são permitidas no Storage

## 📝 Notas

- As regras verificam se o usuário é admin consultando o documento do usuário no Firestore
- Para melhor performance, considere usar índices compostos se necessário
- As regras são validadas no servidor, não podem ser contornadas pelo cliente
