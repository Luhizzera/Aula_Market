<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore }  from '../stores/cartStore'
import { useToastStore } from '../stores/toastStore'
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore'
import { auth, db } from '../firebase/config'

const cartStore = useCartStore()
const toast     = useToastStore()
const router    = useRouter()

const pedidos      = ref([])
const pedidoAberto = ref(null)
let unsubPedidos   = null

const ouvirPedidos = () => {
  const uid = auth.currentUser?.uid
  if (!uid) return
  const q = query(collection(db, 'pedidos', uid, 'historico'), orderBy('criadoEm', 'desc'))
  unsubPedidos = onSnapshot(q, (snapshot) => {
    pedidos.value = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  })
}

onMounted(()       => ouvirPedidos())
onBeforeUnmount(() => { if (unsubPedidos) unsubPedidos() })

const finalizar = async () => {
  const resultado = await cartStore.finalizarPedido()
  if (resultado.ok) {
    toast.sucesso('Pedido finalizado com sucesso!')
    pedidoAberto.value = resultado.pedidoId
  } else {
    toast.erro(resultado.mensagem || 'Erro ao finalizar.')
  }
}

const formatarData = (iso) => {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

const togglePedido = (id) => {
  pedidoAberto.value = pedidoAberto.value === id ? null : id
}

const icones = {
  'Curso': 'fa-graduation-cap', 'Template': 'fa-wand-magic-sparkles',
  'Código': 'fa-code', 'Design': 'fa-palette',
  'eBook': 'fa-book-open', 'Serviço': 'fa-briefcase'
}
const icone = (cat) => icones[cat] || 'fa-box'

const catCores = {
  'Design': { bg: 'rgba(236,72,153,0.15)',  cor: '#ec4899' },
  'Código': { bg: 'rgba(34,211,238,0.15)',  cor: '#22d3ee' },
  'Curso':  { bg: 'rgba(245,158,11,0.15)',  cor: '#f59e0b' },
  'Template':{ bg: 'rgba(16,185,129,0.15)', cor: '#10b981' },
  'eBook':  { bg: 'rgba(249,115,22,0.15)',  cor: '#f97316' },
  'Serviço':{ bg: 'rgba(167,139,250,0.15)', cor: '#a78bfa' },
}
const catCor = (cat) => catCores[cat] || { bg: 'rgba(123,104,238,0.15)', cor: '#7b68ee' }
</script>

<template>
  <div class="page-content pedidos-page">

    <!-- Carrinho pendente -->
    <div class="pedidos-card">
      <div class="pedidos-card-title">
        <span><i class="fa-solid fa-cart-shopping" style="color:var(--accent-light)"></i> Meu carrinho</span>
        <span class="section-tag">{{ cartStore.totalItens }} {{ cartStore.totalItens === 1 ? 'item' : 'itens' }}</span>
      </div>

      <div v-if="cartStore.itens.length">
        <div v-for="item in cartStore.itens" :key="item.id" class="cart-item">
          <div class="cart-item-info">
            <div class="cart-item-icon" :style="{ background: catCor(item.categoria).bg, color: catCor(item.categoria).cor }">
              <i class="fa-solid" :class="icone(item.categoria)"></i>
            </div>
            <div>
              <div class="cart-item-name">{{ item.nome }}</div>
              <span class="cat-badge" :style="{ background: catCor(item.categoria).bg, color: catCor(item.categoria).cor, fontSize:'10px', padding:'1px 7px' }">
                {{ item.categoria }}
              </span>
            </div>
          </div>
          <div class="cart-item-right">
            <span class="cart-price">R$ {{ Number(item.preco).toFixed(2) }}</span>
            <button class="btn btn-danger btn-icon btn-sm" @click="cartStore.removerDoCart(item.id)" title="Remover">
              <i class="fa-solid fa-trash" style="font-size:12px"></i>
            </button>
          </div>
        </div>

        <div class="cart-footer">
          <div>
            <div class="cart-total-label">Total do carrinho</div>
            <div class="cart-total-value">R$ {{ cartStore.totalValor.toFixed(2) }}</div>
          </div>
          <div class="cart-actions">
            <button class="btn btn-secondary" @click="router.push('/')">
              <i class="fa-solid fa-store"></i> Continuar comprando
            </button>
            <button class="btn btn-primary" :disabled="cartStore.finalizando" @click="finalizar">
              <i class="fa-solid" :class="cartStore.finalizando ? 'fa-spinner fa-spin' : 'fa-bag-shopping'"></i>
              {{ cartStore.finalizando ? 'Finalizando...' : 'Finalizar pedido' }}
            </button>
          </div>
        </div>
      </div>

      <div v-else class="empty-state">
        <i class="fa-solid fa-cart-shopping"></i>
        <p>Seu carrinho está vazio.<br><span>Explore a loja e adicione produtos.</span></p>
        <button class="btn btn-primary btn-sm" @click="router.push('/')">
          <i class="fa-solid fa-store"></i> Ir para a loja
        </button>
      </div>
    </div>

    <!-- Histórico -->
    <div class="pedidos-card">
      <div class="pedidos-card-title">
        <span><i class="fa-solid fa-clock-rotate-left" style="color:var(--accent-light)"></i> Histórico de pedidos</span>
        <span class="section-tag">{{ pedidos.length }} pedidos</span>
      </div>

      <div v-if="pedidos.length">
        <div v-for="pedido in pedidos" :key="pedido.id" class="historico-item">
          <div class="historico-head" @click="togglePedido(pedido.id)">
            <div>
              <div class="historico-status">
                <i class="fa-solid fa-circle-check"></i> Concluído
              </div>
              <div class="historico-date">{{ formatarData(pedido.criadoEm) }}</div>
            </div>
            <div class="historico-right">
              <span class="historico-total">R$ {{ Number(pedido.total).toFixed(2) }}</span>
              <span class="historico-qtd">{{ pedido.itens?.length }} {{ pedido.itens?.length === 1 ? 'item' : 'itens' }}</span>
              <i class="fa-solid historico-chevron" :class="pedidoAberto === pedido.id ? 'fa-chevron-up' : 'fa-chevron-down'"></i>
            </div>
          </div>

          <div v-if="pedidoAberto === pedido.id" class="historico-itens">
            <div v-for="(item, idx) in pedido.itens" :key="idx" class="historico-item-row">
              <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
                <div class="cart-item-icon" style="width:28px;height:28px;font-size:12px;flex-shrink:0"
                  :style="{ background: catCor(item.categoria).bg, color: catCor(item.categoria).cor }">
                  <i class="fa-solid" :class="icone(item.categoria)"></i>
                </div>
                <span style="color:var(--text-200);font-size:13px">{{ item.nome }}</span>
              </div>
              <span style="font-family:var(--font-mono);font-size:13px;color:var(--text-300);white-space:nowrap">
                R$ {{ Number(item.preco).toFixed(2) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="empty-state">
        <i class="fa-solid fa-clock-rotate-left"></i>
        <p>Nenhum pedido finalizado ainda.<br><span>Seus pedidos aparecerão aqui após a finalização.</span></p>
      </div>
    </div>

  </div>
</template>
