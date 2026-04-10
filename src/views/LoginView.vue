<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword
} from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db } from '../firebase/config'
import { useAuthStore } from '../stores/authStore'

const router    = useRouter()
const authStore = useAuthStore()

const email    = ref('')
const senha    = ref('')
const username = ref('')
const erro     = ref('')
const modo     = ref('entrar') // 'entrar' | 'registrar'

const entrar = async () => {
  erro.value = ''
  try {
    await signInWithEmailAndPassword(auth, email.value, senha.value)
    router.push('/')
  } catch (e) {
    erro.value = 'Email ou senha incorretos. Verifique e tente novamente.'
  }
}

const registrar = async () => {
  erro.value = ''

  // Validação do username antes de criar conta
  const u = username.value.trim().toLowerCase()
  if (u.length < 3) {
    erro.value = 'Username deve ter pelo menos 3 caracteres.'
    return
  }
  if (!/^[a-z0-9_]+$/.test(u)) {
    erro.value = 'Username: use apenas letras minúsculas, números e _'
    return
  }

  try {
    // 1. Cria usuário no Firebase Auth
    const { user } = await createUserWithEmailAndPassword(auth, email.value, senha.value)

    // 2. Salva username no Firestore (coleção "usuarios")
    await setDoc(doc(db, 'usuarios', user.uid), {
      username: u,
      email: email.value,
      criadoEm: new Date().toISOString()
    })

    // 3. Atualiza state da store imediatamente (sem precisar recarregar)
    authStore.username = u

    router.push('/')
  } catch (e) {
    erro.value = 'Não foi possível criar conta. Email já em uso ou senha muito curta (mín. 6 caracteres).'
  }
}

const submeter = () => modo.value === 'entrar' ? entrar() : registrar()
</script>

<template>
  <div class="login-page">

    <!-- ===== LADO ESQUERDO — Visual ===== -->
    <div class="login-visual">
      <div class="login-visual-bg"></div>
      <div class="login-visual-content">
        <div class="login-visual-icon">⬡</div>
        <h2 class="login-visual-title">DevMarket</h2>
        <p class="login-visual-sub">
          O marketplace de produtos digitais para a comunidade de desenvolvimento.
          Compre, venda e cresça.
        </p>
        <div class="login-visual-stats">
          <div class="login-stat">
            <div class="login-stat-num">100+</div>
            <div class="login-stat-label">Produtos</div>
          </div>
          <div class="login-stat">
            <div class="login-stat-num">50+</div>
            <div class="login-stat-label">Criadores</div>
          </div>
          <div class="login-stat">
            <div class="login-stat-num">∞</div>
            <div class="login-stat-label">Possibilidades</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== LADO DIREITO — Formulário ===== -->
    <div class="login-form-area">
      <div class="login-form-box">

        <div class="login-form-header">
          <div class="login-form-logo">
            <div class="nav-logo-icon">⬡</div>
            <span class="nav-logo-text">DevMarket</span>
          </div>
          <h1 class="login-form-title">
            {{ modo === 'entrar' ? 'Bem-vindo de volta' : 'Criar sua conta' }}
          </h1>
          <p class="login-form-sub">
            {{ modo === 'entrar'
              ? 'Entre com suas credenciais para acessar a plataforma.'
              : 'Preencha os dados abaixo para começar gratuitamente.' }}
          </p>
        </div>

        <!-- Botão Google (visual, sem funcionalidade por ora) -->
        <button class="btn-google" type="button">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          Continuar com Google
        </button>

        <div class="login-divider">ou continue com email</div>

        <!-- Campo username — só no cadastro -->
        <Transition name="slide-down">
          <div v-if="modo === 'registrar'" class="form-field">
            <label class="form-label">Username</label>
            <div class="input-prefix-wrap">
              <span class="input-prefix">@</span>
              <input
                class="form-input input-with-prefix"
                v-model="username"
                type="text"
                placeholder="seu_username"
                maxlength="30"
                @keyup.enter="submeter"
              />
            </div>
            <span class="form-hint">Letras minúsculas, números e _ — mín. 3 caracteres</span>
          </div>
        </Transition>

        <div class="form-field">
          <label class="form-label">Email</label>
          <input
            class="form-input"
            v-model="email"
            type="email"
            placeholder="voce@email.com"
            @keyup.enter="submeter"
          />
        </div>

        <div class="form-field">
          <label class="form-label">Senha</label>
          <input
            class="form-input"
            v-model="senha"
            type="password"
            placeholder="mínimo 6 caracteres"
            @keyup.enter="submeter"
          />
        </div>

        <div class="login-form-actions">
          <button class="btn btn-primary" @click="submeter">
            <i class="fa-solid" :class="modo === 'entrar' ? 'fa-arrow-right' : 'fa-user-plus'"></i>
            {{ modo === 'entrar' ? 'Entrar na conta' : 'Criar conta grátis' }}
          </button>
        </div>

        <div v-if="erro" class="form-error">
          <i class="fa-solid fa-triangle-exclamation"></i>
          {{ erro }}
        </div>

        <div class="login-switch">
          <template v-if="modo === 'entrar'">
            Não tem conta?
            <span @click="modo = 'registrar'; erro = ''"> Criar agora</span>
          </template>
          <template v-else>
            Já tem conta?
            <span @click="modo = 'entrar'; erro = ''"> Entrar</span>
          </template>
        </div>

      </div>
    </div>

  </div>
</template>

<style scoped>
/* Prefixo @ no campo username */
.input-prefix-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.input-prefix {
  position: absolute;
  left: 14px;
  color: var(--accent-light);
  font-family: var(--font-mono);
  font-size: 15px;
  pointer-events: none;
  z-index: 1;
}
.input-with-prefix {
  padding-left: 32px !important;
}

/* Hint abaixo do campo */
.form-hint {
  display: block;
  margin-top: 5px;
  font-size: 11.5px;
  color: var(--text-400);
}

/* Transição slide do campo username */
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
