<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { useCartStore }  from '../stores/cartStore'
import { useToastStore } from '../stores/toastStore'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase/config'

const authStore = useAuthStore()
const cartStore = useCartStore()
const toast     = useToastStore()
const router    = useRouter()

// ---------------------------------------------------------------------------
// CATEGORIAS
// ---------------------------------------------------------------------------

const categorias = [
  { id: 'todos',    nome: 'Todos',     icone: 'fa-border-all',        cor: '#7b68ee', bg: 'rgba(123,104,238,0.15)' },
  { id: 'Design',   nome: 'Design',    icone: 'fa-palette',           cor: '#ec4899', bg: 'rgba(236,72,153,0.12)' },
  { id: 'Código',   nome: 'Código',    icone: 'fa-code',              cor: '#22d3ee', bg: 'rgba(34,211,238,0.12)' },
  { id: 'Curso',    nome: 'Cursos',    icone: 'fa-graduation-cap',    cor: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  { id: 'Template', nome: 'Templates', icone: 'fa-wand-magic-sparkles', cor: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  { id: 'eBook',    nome: 'eBooks',    icone: 'fa-book-open',         cor: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  { id: 'Serviço',  nome: 'Serviços',  icone: 'fa-briefcase',         cor: '#a78bfa', bg: 'rgba(167,139,250,0.12)' },
]

const catAtiva = ref('todos')

// ---------------------------------------------------------------------------
// PRODUTOS FIXOS
// ---------------------------------------------------------------------------

const fixos = [
  { id: 'f1', nome: 'UI Kit — SaaS Dashboard', categoria: 'Design',    preco: 97,  desc: 'Mais de 200 componentes prontos para Figma e código.' },
  { id: 'f2', nome: 'API Boilerplate Node.js',  categoria: 'Código',    preco: 49,  desc: 'Estrutura pronta com Auth, Prisma e testes.' },
  { id: 'f3', nome: 'Curso Vue 3 + Firebase',   categoria: 'Curso',     preco: 197, desc: 'Do zero ao deploy com projeto real.' },
  { id: 'f4', nome: 'Template Landing Page',    categoria: 'Design',    preco: 29,  desc: 'HTML/CSS otimizado para conversão.' }
]

// ---------------------------------------------------------------------------
// FIRESTORE
// ---------------------------------------------------------------------------

const produtosBanco = ref([])
let unsubscribe = null

onMounted(() => {
  unsubscribe = onSnapshot(collection(db, 'produtos'), (snapshot) => {
    produtosBanco.value = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  })
})
onBeforeUnmount(() => { if (unsubscribe) unsubscribe() })

const todosOsProdutos = computed(() => [...fixos, ...produtosBanco.value])

const produtosFiltrados = computed(() => {
  if (catAtiva.value === 'todos') return todosOsProdutos.value
  return todosOsProdutos.value.filter(p => p.categoria === catAtiva.value)
})

// ---------------------------------------------------------------------------
// MODAL
// ---------------------------------------------------------------------------

const produtoSelecionado = ref(null)
const modalConfirmacao   = ref(false)
const ultimoAdicionado   = ref(null)

const verProduto  = (p) => { produtoSelecionado.value = p }
const fecharModal = ()  => { produtoSelecionado.value = null }

const isOwner = computed(() => {
  if (!produtoSelecionado.value?.userId || !authStore.user) return false
  return produtoSelecionado.value.userId === authStore.user.uid
})

const irParaEditar      = () => { fecharModal(); router.push('/dashboard') }
const continuarComprando = () => { modalConfirmacao.value = false; fecharModal() }
const irParaPedidos      = () => { modalConfirmacao.value = false; fecharModal(); router.push('/pedidos') }

// ---------------------------------------------------------------------------
// ADQUIRIR
// ---------------------------------------------------------------------------

const adquirir = async (produto) => {
  if (!authStore.user) {
    toast.info('Faça login para adquirir produtos.')
    fecharModal()
    router.push('/login')
    return
  }

  // Bloqueia tentativa de comprar produto próprio
  if (isOwner.value) return

  const resultado = await cartStore.addToCart(produto)

  if (resultado.ok) {
    // Fecha o modal do produto e abre o de confirmação
    fecharModal()
    ultimoAdicionado.value = produto
    modalConfirmacao.value = true
  } else if (resultado.tipo === 'duplicata') {
    fecharModal()
    ultimoAdicionado.value = produto
    modalConfirmacao.value = true  // já está no carrinho — mostra modal de "ir para pedidos"
  } else if (resultado.tipo === 'auth') {
    fecharModal()
    router.push('/login')
  } else {
    toast.erro(resultado.mensagem || 'Não foi possível adicionar ao carrinho.')
  }
}

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

const catInfo = (catId) => categorias.find(c => c.id === catId) || categorias[0]

const iconesProduto = {
  'Curso': 'fa-graduation-cap', 'Template': 'fa-wand-magic-sparkles',
  'Código': 'fa-code', 'Design': 'fa-palette',
  'eBook': 'fa-book-open', 'Serviço': 'fa-briefcase'
}

const icone = (p) => iconesProduto[p.categoria] || 'fa-box'

// Thumb: cores de fundo por categoria
const thumbCores = {
  'Design':   { bg: 'linear-gradient(135deg,#2d1b4e,#1a0f38)', cor: '#ec4899' },
  'Código':   { bg: 'linear-gradient(135deg,#0f2a38,#071c28)', cor: '#22d3ee' },
  'Curso':    { bg: 'linear-gradient(135deg,#2d220b,#1a1206)', cor: '#f59e0b' },
  'Template': { bg: 'linear-gradient(135deg,#0a2018,#051510)', cor: '#10b981' },
  'eBook':    { bg: 'linear-gradient(135deg,#2d1506,#1a0d05)', cor: '#f97316' },
  'Serviço':  { bg: 'linear-gradient(135deg,#1e1438,#110c28)', cor: '#a78bfa' },
}

const thumb = (p) => thumbCores[p.categoria] || { bg: 'linear-gradient(135deg,#1a1d2e,#0f1119)', cor: '#7b68ee' }

// Badge de categoria no card
const badgeCores = {
  'Design':   { bg: 'rgba(236,72,153,0.15)',  color: '#ec4899' },
  'Código':   { bg: 'rgba(34,211,238,0.15)',  color: '#22d3ee' },
  'Curso':    { bg: 'rgba(245,158,11,0.15)',  color: '#f59e0b' },
  'Template': { bg: 'rgba(16,185,129,0.15)',  color: '#10b981' },
  'eBook':    { bg: 'rgba(249,115,22,0.15)',  color: '#f97316' },
  'Serviço':  { bg: 'rgba(167,139,250,0.15)', color: '#a78bfa' },
}

const badgeCor = (cat) => badgeCores[cat] || { bg: 'rgba(123,104,238,0.15)', color: '#7b68ee' }
</script>

<template>
  <div>
    <div class="page-content">

      <!-- ===== HERO ===== -->
      <div class="hero">
        <div class="hero-text">
          <div class="hero-eyebrow">
            <span class="hero-eyebrow-dot"></span>
            Marketplace de produtos digitais
          </div>
          <h1 class="hero-title">
            O melhor lugar para<br>
            <span class="accent-word">produtos digitais</span><br>
            de desenvolvedores
          </h1>
          <p class="hero-sub">
            Cursos, templates, boilerplates e APIs criados por devs, para devs.
            Encontre o que precisa ou publique o seu.
          </p>
          <div class="hero-cta-row">
            <button class="btn btn-primary btn-lg" @click="router.push(authStore.user ? '/dashboard' : '/login')">
              <i class="fa-solid fa-rocket"></i>
              {{ authStore.user ? 'Publicar produto' : 'Começar agora' }}
            </button>
            <button class="btn btn-secondary" @click="router.push('/login')" v-if="!authStore.user">
              <i class="fa-solid fa-right-to-bracket"></i> Entrar
            </button>
            <span class="hero-stat" v-if="authStore.user">
              <span class="hero-stat-dot"><i class="fa-solid fa-circle-check"></i></span>
              {{ authStore.username ? '@' + authStore.username : authStore.user.email }}
            </span>
          </div>
        </div>

        <!-- Visual com cards flutuantes -->
        <div class="hero-visual">
          <div class="hero-visual-bg">
            <div class="hero-floatcard">
              <div class="hero-floatcard-icon" style="background:rgba(34,211,238,0.15);color:#22d3ee">
                <i class="fa-solid fa-code"></i>
              </div>
              <div>
                <div style="font-size:12px;color:#8b89a0">Mais vendido</div>
                <div>API Boilerplate</div>
              </div>
            </div>
            <div
              class="hero-floatcard hero-floatcard-link"
              :class="{ 'hero-floatcard-disabled': !authStore.user }"
              @click="authStore.user ? router.push('/pedidos') : null"
              :title="authStore.user ? 'Ver meus pedidos' : ''"
            >
              <div class="hero-floatcard-icon" style="background:rgba(16,185,129,0.15);color:#10b981">
                <i class="fa-solid fa-circle-check"></i>
              </div>
              <div>
                <div style="font-size:12px;color:#8b89a0">Pedido realizado</div>
                <div style="display:flex;align-items:center;gap:6px">
                  Últimos pedidos
                  <i v-if="authStore.user" class="fa-solid fa-arrow-right" style="font-size:10px;color:#10b981;opacity:0.7"></i>
                </div>
              </div>
            </div>
            <div class="hero-floatcard" style="font-size:12px">
              <div class="hero-floatcard-icon" style="background:rgba(123,104,238,0.15);color:#7b68ee">
                <i class="fa-solid fa-store"></i>
              </div>
              <div>
                <div style="color:#8b89a0">Produtos</div>
                <div>{{ todosOsProdutos.length }} disponíveis</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== CATEGORIAS ===== -->
      <div class="section">
        <div class="section-head">
          <h2 class="section-title">Explorar por categoria</h2>
        </div>
        <div class="categories-grid">
          <div
            v-for="cat in categorias"
            :key="cat.id"
            class="cat-card"
            :class="{ active: catAtiva === cat.id }"
            @click="catAtiva = cat.id"
          >
            <div class="cat-icon" :style="{ background: cat.bg, color: cat.cor }">
              <i :class="`fa-solid ${cat.icone}`"></i>
            </div>
            <span class="cat-name">{{ cat.nome }}</span>
            <span class="cat-count">
              {{ cat.id === 'todos' ? todosOsProdutos.length : todosOsProdutos.filter(p => p.categoria === cat.id).length }}
            </span>
          </div>
        </div>
      </div>

      <!-- ===== PRODUTOS ===== -->
      <div class="section">
        <div class="section-head">
          <h2 class="section-title">
            {{ catAtiva === 'todos' ? 'Em destaque' : categorias.find(c => c.id === catAtiva)?.nome }}
          </h2>
          <span class="section-tag">{{ produtosFiltrados.length }} produtos</span>
        </div>

        <div class="products-grid" v-if="produtosFiltrados.length">
          <article
            v-for="p in produtosFiltrados"
            :key="p.id"
            class="product-card"
            @click="verProduto(p)"
          >
            <!-- Thumb -->
            <div class="product-thumb">
              <div class="product-thumb-bg" :style="{ background: thumb(p).bg }"></div>
              <i class="product-thumb-icon fa-solid" :class="icone(p)" :style="{ color: thumb(p).cor }"></i>
              <span
                class="product-badge"
                :style="{ background: badgeCor(p.categoria).bg, color: badgeCor(p.categoria).color }"
              >
                {{ p.categoria }}
              </span>
            </div>

            <!-- Body -->
            <div class="product-body">
              <p class="product-name">{{ p.nome }}</p>
              <p class="product-desc">{{ p.desc || 'Produto digital publicado na plataforma.' }}</p>
            </div>

            <!-- Footer -->
            <div class="product-footer">
              <div class="product-price">
                <span class="product-price-prefix">R$</span>
                {{ Number(p.preco).toFixed(2) }}
              </div>
              <div class="product-action">
                <button
                  class="btn btn-sm"
                  :class="authStore.user && cartStore.jaNoCarrinho(p.id) ? 'btn-in-cart' : 'btn-primary'"
                  :disabled="cartStore.loadingId === p.id || (authStore.user && cartStore.jaNoCarrinho(p.id))"
                  @click.stop="adquirir(p)"
                >
                  <template v-if="cartStore.loadingId === p.id">
                    <i class="fa-solid fa-spinner fa-spin"></i>
                  </template>
                  <template v-else-if="authStore.user && cartStore.jaNoCarrinho(p.id)">
                    <i class="fa-solid fa-check"></i>
                  </template>
                  <template v-else>
                    <i class="fa-solid fa-cart-plus"></i>
                  </template>
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          <i class="fa-solid fa-box-open"></i>
          <p>Nenhum produto nesta categoria ainda.</p>
        </div>
      </div>

    </div><!-- /page-content -->

    <!-- ===== MODAL PRODUTO ===== -->
    <Transition name="modal">
      <div v-if="produtoSelecionado" class="modal-backdrop" @click.self="fecharModal">
        <div class="modal-box">

          <div class="modal-head">
            <div class="modal-product-icon" :style="{ background: thumb(produtoSelecionado).bg }">
              <i class="fa-solid" :class="icone(produtoSelecionado)" :style="{ color: thumb(produtoSelecionado).cor, fontSize: '22px' }"></i>
            </div>
            <button class="modal-close" @click="fecharModal">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <p class="modal-cat">{{ produtoSelecionado.categoria }}</p>
          <h2 class="modal-title">{{ produtoSelecionado.nome }}</h2>
          <p class="modal-desc">{{ produtoSelecionado.desc || 'Produto digital publicado na plataforma.' }}</p>

          <div class="modal-price-row">
            <span class="modal-price">R$ {{ Number(produtoSelecionado.preco).toFixed(2) }}</span>
            <span class="modal-source-badge" :class="produtoSelecionado.userId ? 'pub' : 'fixo'">
              <i :class="`fa-solid ${produtoSelecionado.userId ? 'fa-user-shield' : 'fa-star'}`"></i>
              {{ produtoSelecionado.userId ? 'Na plataforma' : 'Destaque' }}
            </span>
          </div>

          <div v-if="isOwner" class="modal-owner-banner">
            <i class="fa-solid fa-shield-halved"></i>
            Você publicou este produto. Apenas você pode editá-lo.
          </div>
          <div v-else-if="authStore.user && cartStore.jaNoCarrinho(produtoSelecionado.id)" class="modal-cart-banner">
            <i class="fa-solid fa-cart-shopping"></i>
            Este produto já está no seu carrinho.
          </div>

          <div class="modal-actions">
            <button
              class="btn btn-primary"
              :class="{ 'btn-in-cart': authStore.user && cartStore.jaNoCarrinho(produtoSelecionado.id) }"
              :disabled="cartStore.loadingId === produtoSelecionado.id || (authStore.user && cartStore.jaNoCarrinho(produtoSelecionado.id))"
              @click="adquirir(produtoSelecionado)"
            >
              <template v-if="cartStore.loadingId === produtoSelecionado.id">
                <i class="fa-solid fa-spinner fa-spin"></i> Adicionando...
              </template>
              <template v-else-if="authStore.user && cartStore.jaNoCarrinho(produtoSelecionado.id)">
                <i class="fa-solid fa-check"></i> No carrinho
              </template>
              <template v-else>
                <i class="fa-solid fa-cart-plus"></i>
                {{ authStore.user ? 'Adicionar ao carrinho' : 'Entrar para comprar' }}
              </template>
            </button>
            <button v-if="isOwner" class="btn btn-secondary" @click="irParaEditar">
              <i class="fa-solid fa-pen-to-square"></i> Editar
            </button>
          </div>

        </div>
      </div>
    </Transition>

    <!-- ===== MODAL CONFIRMAÇÃO ===== -->
    <Transition name="modal">
      <div v-if="modalConfirmacao" class="modal-backdrop" @click.self="continuarComprando">
        <div class="modal-box modal-confirm">

          <div class="confirm-icon"><i class="fa-solid fa-circle-check"></i></div>
          <h2 class="confirm-title">Adicionado ao carrinho!</h2>
          <p class="confirm-product">{{ ultimoAdicionado?.nome }}</p>

          <div class="confirm-summary">
            <span><i class="fa-solid fa-cart-shopping" style="margin-right:6px"></i>{{ cartStore.totalItens }} {{ cartStore.totalItens === 1 ? 'item' : 'itens' }}</span>
            <strong>R$ {{ cartStore.totalValor.toFixed(2) }}</strong>
          </div>

          <div class="confirm-actions">
            <button class="btn btn-secondary" @click="continuarComprando">
              <i class="fa-solid fa-store"></i> Continuar comprando
            </button>
            <button class="btn btn-primary" @click="irParaPedidos">
              <i class="fa-solid fa-bag-shopping"></i> Ver carrinho e finalizar
            </button>
          </div>

        </div>
      </div>
    </Transition>

  </div>
</template>

<style scoped>
.hero-floatcard-link {
  cursor: pointer;
  transition: transform 0.18s, box-shadow 0.18s, border-color 0.18s;
}
.hero-floatcard-link:hover {
  transform: translateY(-2px) scale(1.02);
  border-color: rgba(16, 185, 129, 0.35);
  box-shadow: 0 0 16px rgba(16, 185, 129, 0.12);
}
.hero-floatcard-disabled {
  cursor: default;
  pointer-events: none;
}
</style>
