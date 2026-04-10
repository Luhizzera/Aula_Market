// ===== 1. Store de Carrinho com Persistência Firebase =====
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { collection, doc, setDoc, onSnapshot, deleteDoc, addDoc, writeBatch } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

export const useCartStore = defineStore('cart', () => {
  const itens = ref([])
  const loadingId = ref(null) // Controla o spinner por ID de produto
  const finalizando = ref(false)
  let unsubscribe = null

  const totalItens = computed(() => itens.value.length)
  const totalValor = computed(() => itens.value.reduce((acc, item) => acc + Number(item.preco), 0))
  const jaNoCarrinho = (id) => itens.value.some(item => item.produtoId === id)

  const iniciar = (userId) => {
    if (unsubscribe) unsubscribe()
    unsubscribe = onSnapshot(collection(db, 'carrinho', userId, 'itens'), (snap) => {
      itens.value = snap.docs.map(d => ({ id: d.id, ...d.data() }))
    })
  }

  const parar = () => {
    if (unsubscribe) { unsubscribe(); unsubscribe = null }
    itens.value = []
  }

  const addToCart = async (produto) => {
    if (!auth.currentUser) return { ok: false, tipo: 'auth' }
    if (jaNoCarrinho(produto.id)) return { ok: false, tipo: 'duplicata' }

    loadingId.value = produto.id
    try {
      await setDoc(doc(db, 'carrinho', auth.currentUser.uid, 'itens', produto.id), {
        produtoId: produto.id,
        nome: produto.nome,
        preco: Number(produto.preco),
        categoria: produto.categoria,
        adicionadoEm: new Date().toISOString()
      })
      // Marca o item como "no carrinho" localmente antes do onSnapshot responder
      // Isso faz o botão mudar de estado imediatamente sem depender da latência do Firestore
      if (!itens.value.some(i => i.produtoId === produto.id)) {
        itens.value.push({
          id: produto.id,
          produtoId: produto.id,
          nome: produto.nome,
          preco: Number(produto.preco),
          categoria: produto.categoria
        })
      }
      return { ok: true }
    } catch (e) {
      return { ok: false, tipo: 'erro', mensagem: 'Não foi possível adicionar ao carrinho.' }
    } finally {
      // finally sempre executa — reseta o spinner independente do resultado
      loadingId.value = null
    }
  }

  const removerDoCart = async (itemId) => {
    if (!auth.currentUser) return
    try {
      await deleteDoc(doc(db, 'carrinho', auth.currentUser.uid, 'itens', itemId))
    } catch (e) {
      // silencioso — o onSnapshot já reflete o estado real
    }
  }

  const finalizarPedido = async () => {
    if (!auth.currentUser || itens.value.length === 0) return { ok: false }
    finalizando.value = true
    try {
      const uid = auth.currentUser.uid
      const pedidoRef = await addDoc(collection(db, 'pedidos', uid, 'historico'), {
        itens: itens.value.map(i => ({ ...i })),
        total: totalValor.value,
        criadoEm: new Date().toISOString(),
        status: 'concluido'
      })
      const batch = writeBatch(db)
      itens.value.forEach(item => batch.delete(doc(db, 'carrinho', uid, 'itens', item.id)))
      await batch.commit()
      // Limpa o array local imediatamente — não espera o onSnapshot para atualizar a UI
      itens.value = []
      return { ok: true, pedidoId: pedidoRef.id }
    } catch (e) {
      return { ok: false, mensagem: 'Erro ao finalizar pedido. Verifique sua conexão.' }
    } finally {
      // finally garante que o spinner sempre para, mesmo em erro
      finalizando.value = false
    }
  }

  return { itens, loadingId, finalizando, totalItens, totalValor, jaNoCarrinho, iniciar, parar, addToCart, removerDoCart, finalizarPedido }
})