<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { getAccessToken, fetchMe } from '../api/auth.js'
import { apiUrl } from '../config/api.js'

const router = useRouter()
const loading = ref(true)
const deletingId = ref(null)
const error = ref('')
const rezerwacje = ref([])

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function statusLabel(status) {
  const map = {
    oczekujaca: 'Oczekująca',
    potwierdzona: 'Potwierdzona',
    anulowana: 'Anulowana',
    zakonczona: 'Zakończona',
  }
  return map[status] ?? status ?? '—'
}

function barberLabel(rez) {
  if (rez.barber?.imie || rez.barber?.nazwisko) {
    return [rez.barber.imie, rez.barber.nazwisko].filter(Boolean).join(' ')
  }
  if (rez.barber_imie || rez.barber_nazwisko) {
    return [rez.barber_imie, rez.barber_nazwisko].filter(Boolean).join(' ')
  }
  return rez.barber_id ? `Barber #${rez.barber_id}` : '—'
}

function serviceLabels(rez) {
  if (Array.isArray(rez.uslugi) && rez.uslugi.length) {
    return rez.uslugi.map(u => u.nazwa ?? u.name ?? `Usługa #${u.id}`)
  }
  if (Array.isArray(rez.usluga_ids) && rez.usluga_ids.length) {
    return rez.usluga_ids.map(id => `Usługa #${id}`)
  }
  return []
}

async function loadRezerwacje() {
  loading.value = true
  error.value = ''
  try {
    const token = getAccessToken()
    if (!token) {
      router.push('/login')
      return
    }

    const me = await fetchMe()
    const klientId = me?.klient_id ?? me?.id
    if (!klientId) {
      throw new Error('Nie znaleziono konta klienta.')
    }

    const res = await fetch(apiUrl(`/api/rezerwacje?klient_id=${klientId}`), {
      headers: { Authorization: `Bearer ${token}` },
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || data.error || 'Nie udało się pobrać rezerwacji.')
    rezerwacje.value = Array.isArray(data) ? data : []
  } catch (err) {
    error.value = err.message || 'Nie udało się pobrać rezerwacji.'
  } finally {
    loading.value = false
  }
}

async function usunRezerwacje(id) {
  if (!window.confirm('Na pewno usunąć tę rezerwację?')) return
  deletingId.value = id
  error.value = ''
  try {
    const token = getAccessToken()
    const res = await fetch(apiUrl(`/api/rezerwacje/${id}`), {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.message || data.error || 'Nie udało się usunąć rezerwacji.')
    rezerwacje.value = rezerwacje.value.filter(r => r.id !== id)
  } catch (err) {
    error.value = err.message || 'Nie udało się usunąć rezerwacji.'
  } finally {
    deletingId.value = null
  }
}

onMounted(loadRezerwacje)
</script>

<template>
  <main class="my-bookings-page">
    <section class="hero">
      <div class="container">
        <p class="page-sub">Panel klienta</p>
        <h1>Moje rezerwacje</h1>
      </div>
    </section>

    <section class="content">
      <div class="container">
        <p v-if="loading" class="status">Ładowanie rezerwacji…</p>
        <p v-else-if="error" class="error-msg">{{ error }}</p>

        <div v-else-if="!rezerwacje.length" class="empty-box">
          <h2>Brak rezerwacji</h2>
          <p>Nie masz jeszcze żadnej umówionej wizyty.</p>
          <RouterLink to="/book" class="btn-primary">Umów wizytę</RouterLink>
        </div>

        <div v-else class="list">
          <article v-for="rez in rezerwacje" :key="rez.id" class="card">
            <div class="card-header">
              <h2>Rezerwacja #{{ rez.id }}</h2>
              <span class="badge">{{ statusLabel(rez.status) }}</span>
            </div>

            <div class="row">
              <span>Termin</span>
              <strong>{{ formatDateTime(rez.data_czas) }}</strong>
            </div>
            <div class="row">
              <span>Barber</span>
              <strong>{{ barberLabel(rez) }}</strong>
            </div>
            <div class="row services">
              <span>Usługi</span>
              <div class="chips">
                <span v-for="label in serviceLabels(rez)" :key="label" class="chip">{{ label }}</span>
                <span v-if="!serviceLabels(rez).length">—</span>
              </div>
            </div>

            <button
              class="btn-delete"
              :disabled="deletingId === rez.id"
              @click="usunRezerwacje(rez.id)"
            >
              {{ deletingId === rez.id ? 'Usuwanie...' : 'Usuń rezerwację' }}
            </button>
          </article>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.my-bookings-page {
  min-height: 100vh;
  background: #0a0a0a;
}

.hero {
  padding: 120px 0 3rem;
  background: linear-gradient(135deg, #0a0a0a 60%, #1a1200 100%);
  text-align: center;
}

.page-sub {
  color: var(--gold);
  font-size: 0.9rem;
  letter-spacing: 3px;
  text-transform: uppercase;
  margin-bottom: 0.8rem;
}

.hero h1 {
  font-size: clamp(2rem, 5vw, 3.2rem);
  color: #fff;
}

.content {
  padding: 2rem 0 5rem;
}

.container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 2rem;
}

.status,
.error-msg {
  text-align: center;
  padding: 1rem 0;
}

.status {
  color: #9c9c9c;
}

.error-msg {
  color: #e05d5d;
}

.empty-box {
  background: #141414;
  border: 1px solid #2a2a2a;
  border-radius: 12px;
  padding: 2rem;
  text-align: center;
}

.empty-box h2 {
  color: #fff;
  margin: 0 0 0.75rem;
}

.empty-box p {
  color: #999;
  margin: 0 0 1.2rem;
}

.btn-primary {
  display: inline-block;
  background: var(--gold);
  color: #111;
  text-decoration: none;
  padding: 0.65rem 1rem;
  border-radius: 8px;
  font-weight: 600;
}

.list {
  display: grid;
  gap: 1rem;
}

.card {
  background: #141414;
  border: 1px solid #2a2a2a;
  border-radius: 12px;
  padding: 1.2rem;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.8rem;
}

.card-header h2 {
  margin: 0;
  color: #fff;
  font-size: 1.1rem;
}

.badge {
  background: rgba(212, 175, 55, 0.16);
  color: var(--gold);
  border: 1px solid rgba(212, 175, 55, 0.4);
  border-radius: 999px;
  font-size: 0.8rem;
  padding: 0.2rem 0.7rem;
}

.row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.4rem 0;
  color: #b8b8b8;
}

.row strong {
  color: #fff;
  text-align: right;
}

.services {
  align-items: center;
}

.chips {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.chip {
  background: #1f1f1f;
  border: 1px solid #303030;
  border-radius: 999px;
  padding: 0.18rem 0.6rem;
  color: #ddd;
  font-size: 0.82rem;
}

.btn-delete {
  margin-top: 1rem;
  width: 100%;
  background: transparent;
  color: #f27d7d;
  border: 1px solid #8c3d3d;
  border-radius: 8px;
  padding: 0.65rem;
  cursor: pointer;
}

.btn-delete:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .row {
    flex-direction: column;
    gap: 0.3rem;
  }

  .row strong,
  .chips {
    text-align: left;
    justify-content: flex-start;
  }
}
</style>