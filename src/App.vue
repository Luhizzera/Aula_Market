<script setup>
import { computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from './stores/authStore'
import { useCartStore }  from './stores/cartStore'
import { useToastStore } from './stores/toastStore'

const authStore = useAuthStore()
const cartStore = useCartStore()
const toast     = useToastStore()
const router    = useRouter()
const route     = useRoute()

// Exibe username se disponível, senão cai para a parte antes do @ do email
const userDisplay = computed(() => {
  if (authStore.username) return '@' + authStore.username
  return authStore.user?.email?.split('@')[0] || ''
})

const userInitial = computed(() => {
  if (authStore.username) return authStore.username[0].toUpperCase()
  return authStore.user?.email?.[0]?.toUpperCase() || '?'
})

// Sincroniza carrinho com autenticação
watch(
  () => authStore.user,
  (user) => { user ? cartStore.iniciar(user.uid) : cartStore.parar() },
  { immediate: true }
)

const isActive = (path) => route.path === path

const toastIcones = {
  sucesso: 'fa-circle-check',
  erro:    'fa-circle-xmark',
  aviso:   'fa-triangle-exclamation',
  info:    'fa-circle-info'
}
</script>

<template>
  <div class="app-layout">

    <!-- ===== NAVBAR ===== -->
    <nav class="navbar">
      <div class="navbar-inner">

        <!-- Logo -->
        <a class="nav-logo" @click="router.push('/')">
          <div class="nav-logo-icon">⬡</div>
          <span class="nav-logo-text">DevMarket</span>
        </a>

        <!-- Links centrais -->
        <div class="nav-links">
          <a class="nav-link" :class="{ active: isActive('/') }" @click="router.push('/')">
            <i class="fa-solid fa-store"></i> Loja
          </a>
          <a v-if="authStore.user" class="nav-link" :class="{ active: isActive('/dashboard') }" @click="router.push('/dashboard')">
            <i class="fa-solid fa-grid-2"></i> Meus Produtos
          </a>
          <a v-if="authStore.user" class="nav-link nav-cart" :class="{ active: isActive('/pedidos') }" @click="router.push('/pedidos')">
            <i class="fa-solid fa-bag-shopping"></i> Pedidos
            <span v-if="cartStore.totalItens > 0" class="nav-cart-badge">
              {{ cartStore.totalItens }}
            </span>
          </a>
        </div>

        <!-- Direita -->
        <div class="nav-right">
          <template v-if="authStore.user">
            <!-- Clicável — abre perfil -->
            <div class="nav-user nav-user-clickable" @click="router.push('/perfil')" :class="{ active: isActive('/perfil') }" title="Meu Perfil">
              <span class="nav-online"></span>
              <div class="nav-avatar">{{ userInitial }}</div>
              <span class="nav-email">{{ userDisplay }}</span>
              <i class="fa-solid fa-pen-to-square nav-edit-icon"></i>
            </div>
            <button class="btn-nav-logout" @click="authStore.logout()">
              <i class="fa-solid fa-right-from-bracket"></i>
            </button>
          </template>
          <template v-else>
            <button class="btn-nav-login" @click="router.push('/login')">
              <i class="fa-solid fa-right-to-bracket"></i> Entrar
            </button>
          </template>
        </div>

      </div>
    </nav>

    <!-- ===== CONTEÚDO ===== -->
    <router-view></router-view>

    <!-- ===== FOOTER ===== -->
    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-grid">

          <div>
            <a class="nav-logo" style="margin-bottom:0" @click="router.push('/')">
              <div class="nav-logo-icon" style="width:28px;height:28px;font-size:13px">⬡</div>
              <span class="nav-logo-text" style="font-size:16px">DevMarket</span>
            </a>
            <p class="footer-brand-desc">
              Marketplace de produtos digitais para desenvolvedores. Cursos, templates, APIs e muito mais.
            </p>
          </div>

          <div>
            <p class="footer-col-title">Plataforma</p>
            <a class="footer-link" @click="router.push('/')">Loja</a>
            <a class="footer-link" @click="router.push(authStore.user ? '/dashboard' : '/login')">Publicar produto</a>
            <a class="footer-link" @click="router.push(authStore.user ? '/pedidos' : '/login')">Meus pedidos</a>
          </div>

          <div>
            <p class="footer-col-title">Suporte</p>
            <a class="footer-link">Central de ajuda</a>
            <a class="footer-link">Contato</a>
            <a class="footer-link">Status</a>
          </div>

          <div>
            <p class="footer-col-title">Conta</p>
            <a class="footer-link" v-if="!authStore.user" @click="router.push('/login')">Entrar</a>
            <a class="footer-link" v-if="!authStore.user" @click="router.push('/login')">Criar conta</a>
            <a class="footer-link" v-if="authStore.user" @click="router.push('/perfil')">Meu Perfil</a>
            <a class="footer-link" v-if="authStore.user" @click="authStore.logout()">Sair</a>
            <a class="footer-link">Privacidade</a>
            <a class="footer-link">Termos de uso</a>
          </div>

        </div>

        <div class="footer-bottom">
          <span>© {{ new Date().getFullYear() }} DevMarket. Todos os direitos reservados.</span>
          <div class="footer-socials">
            <div class="footer-social"><i class="fa-brands fa-github"></i></div>
            <div class="footer-social"><i class="fa-brands fa-linkedin"></i></div>
            <div class="footer-social"><i class="fa-brands fa-instagram"></i></div>
            <div class="footer-social"><i class="fa-brands fa-x-twitter"></i></div>
          </div>
        </div>
      </div>
    </footer>

    <!-- ===== TOASTS ===== -->
    <div class="toast-container">
      <TransitionGroup name="toast" tag="div">
        <div
          v-for="t in toast.fila"
          :key="t.id"
          class="toast-item"
          :class="`toast-${t.tipo}`"
        >
          <i :class="`fa-solid ${toastIcones[t.tipo]}`"></i>
          <span>{{ t.mensagem }}</span>
          <button class="toast-close" @click="toast.remover(t.id)">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </TransitionGroup>
    </div>

  </div>
</template>

<style scoped>
.nav-user-clickable {
  cursor: pointer;
  border-radius: var(--r-md);
  padding: 4px 8px;
  transition: background 0.18s;
}
.nav-user-clickable:hover,
.nav-user-clickable.active {
  background: var(--accent-dim);
}
.nav-edit-icon {
  font-size: 11px;
  color: var(--text-400);
  margin-left: 2px;
  transition: color 0.18s;
}
.nav-user-clickable:hover .nav-edit-icon {
  color: var(--accent-light);
}
</style>
