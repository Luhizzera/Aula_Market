// ============================================================================
// ARQUIVO: authStore.js
// Store global de autenticação com suporte a username (Firestore).
// ============================================================================

import { defineStore } from 'pinia'
import { signOut } from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

export const useAuthStore = defineStore('auth', {

  state: () => ({
    user: null,
    username: null,     // username exibido na UI — vem do Firestore (coleção "usuarios")
    authIsReady: false  // true quando o Firebase já verificou o estado de autenticação
  }),

  actions: {

    // Chamado pelo main.js com o objeto user do Firebase (ou null)
    setUser(user) {
      this.user = user
    },

    // Chamado pelo main.js após tudo estar pronto — libera as rotas protegidas
    setAuthReady() {
      this.authIsReady = true
    },

    // ------------------------------------------------------------------
    // carregarUsername(uid)
    // Busca o username salvo no Firestore para o usuário logado.
    // Chamado no main.js dentro do onAuthStateChanged, logo após setUser.
    // ------------------------------------------------------------------
    async carregarUsername(uid) {
      try {
        const snap = await getDoc(doc(db, 'usuarios', uid))
        this.username = snap.exists() ? (snap.data().username ?? null) : null
      } catch (e) {
        this.username = null
      }
    },

    // ------------------------------------------------------------------
    // atualizarUsername(novoUsername)
    // Valida, salva no Firestore e atualiza o state local.
    // Usa setDoc + merge:true — funciona para usuários novos E antigos
    // (que não tinham documento em "usuarios" ainda).
    // Retorna { ok: true } ou { ok: false, erro: '...' }
    // ------------------------------------------------------------------
    async atualizarUsername(novoUsername) {
      const uid = auth.currentUser?.uid
      if (!uid) return { ok: false, erro: 'Usuário não autenticado.' }

      const limpo = novoUsername.trim().toLowerCase()

      if (limpo.length < 3)
        return { ok: false, erro: 'Username deve ter pelo menos 3 caracteres.' }

      if (!/^[a-z0-9_]+$/.test(limpo))
        return { ok: false, erro: 'Use apenas letras minúsculas, números e _' }

      try {
        // merge:true → cria o doc se não existir, atualiza se já existir
        await setDoc(
          doc(db, 'usuarios', uid),
          { username: limpo },
          { merge: true }
        )
        // Atualiza o state local imediatamente — sem precisar recarregar
        this.username = limpo
        return { ok: true }
      } catch (e) {
        return { ok: false, erro: 'Erro ao salvar. Verifique sua conexão e tente novamente.' }
      }
    },

    async logout() {
      await signOut(auth)
      this.user = null
      this.username = null
    }
  }
})
