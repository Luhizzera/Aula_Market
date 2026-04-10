// ============================================================================
// ARQUIVO: src/stores/toastStore.js
//
// Sistema de notificações (toasts) implementado com Pinia puro.
// Substitui libs externas como sonner ou react-hot-toast.
//
// Como funciona:
//  - A store mantém uma fila de toasts ativos
//  - Qualquer componente pode chamar toast.show() para exibir uma notificação
//  - O componente <ToastContainer> (no App.vue) renderiza a fila
//  - Cada toast some automaticamente após o tempo definido (padrão 3.5s)
//
// Tipos disponíveis: 'sucesso' | 'erro' | 'aviso' | 'info'
// ============================================================================

import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useToastStore = defineStore('toast', () => {

  // fila: array de objetos { id, tipo, mensagem }
  const fila = ref([])

  // Contador para gerar IDs únicos para cada toast
  let contador = 0

  // show(mensagem, tipo, duracao): adiciona um toast à fila
  // duracao em ms — padrão 3500
  const show = (mensagem, tipo = 'info', duracao = 3500) => {
    const id = ++contador

    fila.value.push({ id, tipo, mensagem })

    // Remove automaticamente após a duração
    // setTimeout retorna um ID que poderíamos usar para cancelar,
    // mas para toasts simples não é necessário
    setTimeout(() => remover(id), duracao)
  }

  // remover(id): remove um toast específico da fila (pelo X ou pelo timeout)
  const remover = (id) => {
    fila.value = fila.value.filter(t => t.id !== id)
  }

  // Atalhos semânticos para os tipos mais usados
  const sucesso = (msg) => show(msg, 'sucesso')
  const erro    = (msg) => show(msg, 'erro')
  const aviso   = (msg) => show(msg, 'aviso')
  const info    = (msg) => show(msg, 'info')

  return { fila, show, remover, sucesso, erro, aviso, info }
})