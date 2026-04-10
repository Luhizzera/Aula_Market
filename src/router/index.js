import { createRouter, createWebHashHistory } from 'vue-router'
import { auth } from '../firebase/config'

import HomeView      from '../views/HomeView.vue'
import LoginView     from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import PedidosView   from '../views/PedidosView.vue'
import ProfileView   from '../views/ProfileView.vue'

const routes = [
  {
    path: '/',
    component: HomeView
  },
  {
    path: '/login',
    component: LoginView
  },
  {
    // Criação e gestão de produtos — acesso intencional via "Começar agora"
    path: '/dashboard',
    component: DashboardView,
    meta: { requiresAuth: true }
  },
  {
    // Carrinho e histórico de pedidos
    path: '/pedidos',
    component: PedidosView,
    meta: { requiresAuth: true }
  },
  {
    // Perfil do usuário — edição de username
    path: '/perfil',
    component: ProfileView,
    meta: { requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router

// Navigation Guard — controle de acesso
router.beforeEach((to, from, next) => {
  const requiresAuth   = to.matched.some(record => record.meta.requiresAuth)
  const isAuthenticated = auth.currentUser

  if (requiresAuth && !isAuthenticated) {
    next('/login')
  } else {
    next()
  }
})
