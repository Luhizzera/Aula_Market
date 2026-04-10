// Ponto de entrada do app
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { onAuthStateChanged } from 'firebase/auth'
import App from './App.vue'
import router from './router'
import { auth } from './firebase/config'
import { useAuthStore } from './stores/authStore'
import './style.css'

const pinia = createPinia()
let app

onAuthStateChanged(auth, (user) => {
  const authStore = useAuthStore(pinia)

  authStore.setUser(user)

  // Carrega o username em segundo plano — NÃO bloqueia o mount do app.
  // O try/catch interno do carregarUsername garante que erros de rede
  // (ex: ad blocker bloqueando Firestore) não travam a aplicação.
  if (user) {
    authStore.carregarUsername(user.uid) // sem await — não bloqueia
  } else {
    authStore.username = null
  }

  authStore.setAuthReady()

  // Monta o app uma única vez
  if (!app) {
    app = createApp(App)
    app.use(pinia)
    app.use(router)
    app.mount('#app')
  }
})
