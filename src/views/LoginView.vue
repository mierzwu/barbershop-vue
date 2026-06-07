<script setup>
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { login } from '../api/auth.js'

const form = ref({ email: '', password: '' })
const loading = ref(false)
const error = ref('')
const router = useRouter()

async function handleSubmit() {
  error.value = ''
  if (!form.value.email || !form.value.password) {
    error.value = 'Wypełnij wszystkie pola.'
    return
  }
  loading.value = true
  try {
    await login(form.value.email, form.value.password)
    router.push('/')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-logo">✂ BarberShop</div>
      <h1>Zaloguj się</h1>
      <p class="auth-sub">Witaj z powrotem!</p>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <div class="form-group">
          <label for="email">Adres e-mail</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            placeholder="twoj@email.pl"
            autocomplete="email"
          />
        </div>

        <div class="form-group">
          <label for="password">Hasło</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            placeholder="••••••••"
            autocomplete="current-password"
          />
        </div>

        <p v-if="error" class="error-msg">{{ error }}</p>

        <button type="submit" class="btn-submit" :disabled="loading">
          {{ loading ? 'Logowanie...' : 'Zaloguj się' }}
        </button>
      </form>

      <p class="auth-footer">
        Nie masz konta?
        <RouterLink to="/register">Zarejestruj się</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 6rem 1.5rem 2rem;
  background: linear-gradient(135deg, #0a0a0a 60%, #1a1200 100%);
}

.auth-card {
  background: #141414;
  border: 1px solid #2a2a2a;
  border-radius: 12px;
  padding: 2.5rem 2rem;
  width: 100%;
  max-width: 400px;
}

.auth-logo {
  color: var(--gold);
  font-size: 1.2rem;
  font-weight: 700;
  letter-spacing: 1px;
  margin-bottom: 1.5rem;
  text-align: center;
}

.auth-card h1 {
  font-size: 1.8rem;
  color: #fff;
  margin-bottom: 0.3rem;
  text-align: center;
}

.auth-sub {
  color: #888;
  text-align: center;
  margin-bottom: 2rem;
  font-size: 0.95rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-group label {
  color: #ccc;
  font-size: 0.9rem;
}

.form-group input {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 6px;
  padding: 0.75rem 1rem;
  color: #fff;
  font-size: 1rem;
  transition: border-color 0.2s;
  outline: none;
}

.form-group input:focus {
  border-color: var(--gold);
}

.error-msg {
  color: #e55;
  font-size: 0.9rem;
  margin: 0;
}

.btn-submit {
  background: var(--gold);
  color: #111;
  border: none;
  border-radius: 6px;
  padding: 0.85rem;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s, transform 0.1s;
  margin-top: 0.5rem;
}

.btn-submit:hover:not(:disabled) {
  background: #e6b800;
  transform: translateY(-1px);
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.auth-footer {
  text-align: center;
  margin-top: 1.5rem;
  color: #888;
  font-size: 0.9rem;
}

.auth-footer a {
  color: var(--gold);
  text-decoration: none;
  font-weight: 600;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>
