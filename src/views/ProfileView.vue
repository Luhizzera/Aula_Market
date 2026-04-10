<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/authStore'
import { useToastStore } from '../stores/toastStore'

const authStore = useAuthStore()
const toast     = useToastStore()

const novoUsername = ref(authStore.username || '')
const salvando     = ref(false)

const userInitial = computed(() => {
  if (authStore.username) return authStore.username[0].toUpperCase()
  return authStore.user?.email?.[0]?.toUpperCase() || '?'
})

const semAlteracao = computed(() =>
  novoUsername.value.trim().toLowerCase() === (authStore.username || '')
)

const salvar = async () => {
  salvando.value = true
  try {
    const { ok, erro } = await authStore.atualizarUsername(novoUsername.value)
    if (ok) {
      novoUsername.value = authStore.username  // sincroniza com valor normalizado
      toast.sucesso('Username atualizado com sucesso!')
    } else {
      toast.erro(erro)
    }
  } catch (e) {
    toast.erro('Erro inesperado. Tente novamente.')
  } finally {
    salvando.value = false
  }
}
</script>

<template>
  <main class="profile-page">
    <div class="profile-container">

      <!-- ===== HEADER ===== -->
      <div class="profile-header">
        <div class="profile-avatar-big">{{ userInitial }}</div>
        <div class="profile-header-info">
          <h1 class="profile-title">
            <span v-if="authStore.username">@{{ authStore.username }}</span>
            <span v-else class="profile-title-muted">Sem username</span>
          </h1>
          <p class="profile-email">
            <i class="fa-solid fa-envelope"></i>
            {{ authStore.user?.email }}
          </p>
        </div>
      </div>

      <!-- ===== CARDS ===== -->
      <div class="profile-grid">

        <!-- Card: Username -->
        <div class="profile-card">
          <div class="profile-card-header">
            <i class="fa-solid fa-at profile-card-icon"></i>
            <div>
              <h2 class="profile-card-title">Username</h2>
              <p class="profile-card-sub">Como você aparece para outros usuários</p>
            </div>
          </div>

          <div class="form-field" style="margin-top: 24px;">
            <label class="form-label">Novo username</label>
            <div class="input-prefix-wrap">
              <span class="input-prefix">@</span>
              <input
                class="form-input input-with-prefix"
                v-model="novoUsername"
                type="text"
                placeholder="seu_username"
                maxlength="30"
                @keyup.enter="salvar"
              />
            </div>
            <span class="form-hint">Letras minúsculas, números e _ — mínimo 3 caracteres</span>
          </div>

          <div class="profile-card-actions">
            <button
              class="btn btn-primary"
              :disabled="semAlteracao || salvando"
              @click="salvar"
            >
              <i class="fa-solid" :class="salvando ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"></i>
              {{ salvando ? 'Salvando…' : 'Salvar alterações' }}
            </button>
          </div>
        </div>

        <!-- Card: Informações da conta (somente leitura) -->
        <div class="profile-card">
          <div class="profile-card-header">
            <i class="fa-solid fa-shield-halved profile-card-icon"></i>
            <div>
              <h2 class="profile-card-title">Informações da conta</h2>
              <p class="profile-card-sub">Dados de autenticação (somente leitura)</p>
            </div>
          </div>

          <div class="profile-info-list">
            <div class="profile-info-row">
              <span class="profile-info-label">Email</span>
              <span class="profile-info-value">{{ authStore.user?.email }}</span>
            </div>
            <div class="profile-info-row">
              <span class="profile-info-label">UID</span>
              <span class="profile-info-value profile-mono">{{ authStore.user?.uid }}</span>
            </div>
            <div class="profile-info-row">
              <span class="profile-info-label">Provedor</span>
              <span class="profile-info-value">
                {{ authStore.user?.providerData?.[0]?.providerId === 'password' ? 'Email & Senha' : 'Google' }}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  </main>
</template>

<style scoped>
/* ===== Layout ===== */
.profile-page {
  min-height: calc(100vh - 64px);
  padding: 48px 24px 80px;
  background: var(--bg-base);
}

.profile-container {
  max-width: 860px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 32px;
}

/* ===== Header do perfil ===== */
.profile-header {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 32px;
  background: var(--bg-layer2);
  border: 1px solid var(--border-soft);
  border-radius: var(--r-xl);
}

.profile-avatar-big {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--accent-grad);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
  box-shadow: 0 0 0 4px var(--accent-dim);
}

.profile-title {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 700;
  color: var(--text-100);
  margin-bottom: 4px;
}
.profile-title-muted {
  color: var(--text-400);
  font-style: italic;
}

.profile-email {
  font-size: 13px;
  color: var(--text-300);
  display: flex;
  align-items: center;
  gap: 6px;
}
.profile-email i {
  color: var(--accent);
  font-size: 11px;
}

/* ===== Grid de cards ===== */
.profile-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}
@media (max-width: 680px) {
  .profile-grid { grid-template-columns: 1fr; }
  .profile-header { flex-direction: column; text-align: center; }
}

/* ===== Card ===== */
.profile-card {
  background: var(--bg-layer2);
  border: 1px solid var(--border-soft);
  border-radius: var(--r-xl);
  padding: 28px;
  display: flex;
  flex-direction: column;
}

.profile-card-header {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.profile-card-icon {
  font-size: 18px;
  color: var(--accent);
  margin-top: 2px;
}

.profile-card-title {
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: 600;
  color: var(--text-100);
  margin-bottom: 2px;
}

.profile-card-sub {
  font-size: 12px;
  color: var(--text-400);
}

.profile-card-actions {
  margin-top: 20px;
}

.profile-card-actions .btn {
  width: 100%;
  justify-content: center;
}

.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* ===== Info list (somente leitura) ===== */
.profile-info-list {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.profile-info-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-dim);
}
.profile-info-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.profile-info-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text-400);
}

.profile-info-value {
  font-size: 13.5px;
  color: var(--text-200);
}

.profile-mono {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--text-300);
  word-break: break-all;
}

/* ===== Campo input com @ ===== */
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

.form-hint {
  display: block;
  margin-top: 5px;
  font-size: 11.5px;
  color: var(--text-400);
}
</style>
