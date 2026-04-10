<script setup>
import { ref, reactive, onMounted, onBeforeUnmount, computed } from 'vue'
import {
  collection, addDoc, onSnapshot,
  query, where, deleteDoc, doc, updateDoc
} from 'firebase/firestore'
import { auth, db } from '../firebase/config'

const nome       = ref('')
const categoria  = ref('Curso')
const preco      = ref('')
const desc       = ref('')
const aviso      = ref('')
const carregando = ref(false)

const editandoId = ref(null)
const editForm   = reactive({ nome: '', categoria: '', preco: '', desc: '' })

const produtos  = ref([])
let unsubscribe = null

const categorias = ['Curso', 'Template', 'Código', 'Design', 'eBook', 'Serviço']

const totalPortfolio = computed(() =>
  produtos.value.reduce((acc, p) => acc + Number(p.preco), 0)
)

const totalPorCategoria = computed(() => {
  const mapa = {}
  produtos.value.forEach(p => { mapa[p.categoria] = (mapa[p.categoria] || 0) + 1 })
  return mapa
})

const salvarProduto = async () => {
  aviso.value = ''
  if (!nome.value || !preco.value) { aviso.value = 'Preencha o nome e o preço.'; return }
  if (Number(preco.value) <= 0)    { aviso.value = 'O preço deve ser maior que zero.'; return }

  carregando.value = true
  await addDoc(collection(db, 'produtos'), {
    nome: nome.value, categoria: categoria.value,
    preco: Number(preco.value), desc: desc.value.trim(),
    userId: auth.currentUser.uid, criadoEm: new Date().toISOString()
  })
  nome.value = ''; preco.value = ''; desc.value = ''; categoria.value = 'Curso'
  carregando.value = false
}

const abrirEdicao = (item) => {
  editandoId.value  = item.id
  editForm.nome      = item.nome
  editForm.categoria = item.categoria
  editForm.preco     = item.preco
  editForm.desc      = item.desc || ''
}

const cancelarEdicao = () => { editandoId.value = null }

const salvarEdicao = async () => {
  if (!editForm.nome || !editForm.preco || Number(editForm.preco) <= 0) return
  await updateDoc(doc(db, 'produtos', editandoId.value), {
    nome: editForm.nome, categoria: editForm.categoria,
    preco: Number(editForm.preco), desc: editForm.desc.trim()
  })
  editandoId.value = null
}

const removerProduto = async (id) => {
  if (editandoId.value === id) editandoId.value = null
  await deleteDoc(doc(db, 'produtos', id))
}

const ouvirProdutos = () => {
  const q = query(collection(db, 'produtos'), where('userId', '==', auth.currentUser.uid))
  unsubscribe = onSnapshot(q, (snapshot) => {
    produtos.value = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  })
}

onMounted(()       => { if (auth.currentUser) ouvirProdutos() })
onBeforeUnmount(() => { if (unsubscribe) unsubscribe() })

const catCores = {
  'Design': '#ec4899', 'Código': '#22d3ee', 'Curso': '#f59e0b',
  'Template': '#10b981', 'eBook': '#f97316', 'Serviço': '#a78bfa'
}
const catCor = (cat) => catCores[cat] || '#7b68ee'
</script>

<template>
  <div class="page-content dash-page">

    <!-- Stats -->
    <div class="dash-stats">
      <div class="stat-card">
        <span class="stat-label">Produtos publicados</span>
        <span class="stat-value">{{ produtos.length }}</span>
      </div>
      <div class="stat-card accent">
        <span class="stat-label">Valor total do portfólio</span>
        <span class="stat-value">R$ {{ totalPortfolio.toFixed(0) }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">Categorias ativas</span>
        <span class="stat-value">{{ Object.keys(totalPorCategoria).length }}</span>
      </div>
    </div>

    <!-- Formulário de publicação -->
    <div class="pub-card">
      <h2 class="pub-card-title"><i class="fa-solid fa-circle-plus" style="color:var(--accent-light)"></i> Publicar novo produto</h2>
      <p class="pub-hint">
        <i class="fa-solid fa-circle-info"></i>
        Após publicar, aparece automaticamente na vitrine da loja.
      </p>

      <div class="pub-grid">
        <div class="field">
          Nome do produto
          <input v-model="nome" type="text" placeholder="Ex: UI Kit para SaaS" />
        </div>
        <div class="field">
          Categoria
          <select v-model="categoria">
            <option v-for="cat in categorias" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>
        <div class="field">
          Preço (R$)
          <input v-model="preco" type="number" step="0.01" placeholder="0,00" />
        </div>
      </div>

      <div class="field">
        Descrição
        <textarea v-model="desc" placeholder="Descreva seu produto. Aparece na vitrine e no modal de detalhes." rows="3"></textarea>
      </div>

      <button class="btn btn-primary" @click="salvarProduto" :disabled="carregando" style="margin-top:4px">
        <i class="fa-solid" :class="carregando ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"></i>
        {{ carregando ? 'Publicando...' : 'Publicar produto' }}
      </button>

      <div v-if="aviso" class="error-msg" style="margin-top:10px">
        <i class="fa-solid fa-triangle-exclamation"></i> {{ aviso }}
      </div>
    </div>

    <!-- Portfólio -->
    <div class="portfolio-card">
      <div class="portfolio-title">
        <i class="fa-solid fa-box-open" style="color:var(--accent-light)"></i>
        Meu portfólio
        <span class="section-tag" style="margin-left:auto;font-weight:400">{{ produtos.length }} produtos</span>
      </div>

      <div v-if="produtos.length">
        <div v-for="item in produtos" :key="item.id">

          <!-- Modo visualização -->
          <div v-if="editandoId !== item.id" class="portfolio-item">
            <div class="portfolio-item-info">
              <span class="cat-badge" :style="{ background: catCor(item.categoria)+'22', color: catCor(item.categoria) }">
                {{ item.categoria }}
              </span>
              <div class="portfolio-item-text">
                <span class="portfolio-item-name">{{ item.nome }}</span>
                <span v-if="item.desc" class="portfolio-item-desc">{{ item.desc }}</span>
              </div>
            </div>
            <div class="portfolio-item-right">
              <span class="portfolio-price">R$ {{ Number(item.preco).toFixed(2) }}</span>
              <button class="btn btn-ghost btn-icon btn-sm" @click="abrirEdicao(item)" title="Editar">
                <i class="fa-solid fa-pen" style="font-size:12px"></i>
              </button>
              <button class="btn btn-danger btn-icon btn-sm" @click="removerProduto(item.id)" title="Remover">
                <i class="fa-solid fa-trash" style="font-size:12px"></i>
              </button>
            </div>
          </div>

          <!-- Modo edição inline -->
          <div v-else class="portfolio-edit-form">
            <div class="edit-form-header">
              <i class="fa-solid fa-pen-to-square"></i> Editando produto
            </div>
            <div class="pub-grid">
              <div class="field">
                Nome
                <input v-model="editForm.nome" type="text" />
              </div>
              <div class="field">
                Categoria
                <select v-model="editForm.categoria">
                  <option v-for="cat in categorias" :key="cat" :value="cat">{{ cat }}</option>
                </select>
              </div>
              <div class="field">
                Preço (R$)
                <input v-model="editForm.preco" type="number" step="0.01" />
              </div>
            </div>
            <div class="field">
              Descrição
              <textarea v-model="editForm.desc" rows="2" placeholder="Descrição..."></textarea>
            </div>
            <div style="display:flex;gap:8px;margin-top:4px">
              <button class="btn btn-primary btn-sm" @click="salvarEdicao">
                <i class="fa-solid fa-check"></i> Salvar
              </button>
              <button class="btn btn-secondary btn-sm" @click="cancelarEdicao">
                <i class="fa-solid fa-xmark"></i> Cancelar
              </button>
            </div>
          </div>

        </div>
      </div>

      <div v-else class="empty-state">
        <i class="fa-solid fa-box-open"></i>
        <p>Nenhum produto publicado ainda.<br>
          <span>Use o formulário acima para publicar o primeiro.</span>
        </p>
      </div>
    </div>

  </div>
</template>
