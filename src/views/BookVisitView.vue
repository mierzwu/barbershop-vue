<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAccessToken, fetchMe } from '../api/auth.js'
import { apiUrl } from '../config/api.js'

const step = ref(1)
const loading = ref(false)
const submitted = ref(false)
const fetchError = ref('')
const router = useRouter()

const uslugi = ref([])
const barbers = ref([])

const hairServices = computed(() => uslugi.value.filter(s => s.rodzaj === 'włosy'))
const beardServices = computed(() => uslugi.value.filter(s => s.rodzaj === 'broda'))

onMounted(async () => {
  try {
    const [uslugiRes, barberzyRes] = await Promise.all([
      fetch(apiUrl('/api/uslugi')),
      fetch(apiUrl('/api/barberzy')),
    ])
    if (!uslugiRes.ok || !barberzyRes.ok) throw new Error()
    uslugi.value = await uslugiRes.json()
    barbers.value = await barberzyRes.json()
  } catch {
    fetchError.value = 'Nie udało się załadować danych. Sprawdź połączenie z serwerem.'
  }
})

const timeSlots = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
]

const form = ref({
  hairServiceId: null,
  beardServiceId: null,
  barberId: null,
  date: '',
  time: '',
  name: '',
  email: '',
  notes: '',
})

const errors = ref({})

const selectedHair = computed(() => uslugi.value.find(s => s.id === form.value.hairServiceId))
const selectedBeard = computed(() => uslugi.value.find(s => s.id === form.value.beardServiceId))
const selectedBarber = computed(() => barbers.value.find(b => b.id === form.value.barberId))

const totalPrice = computed(() => {
  const prices = [selectedHair.value, selectedBeard.value]
    .filter(Boolean)
    .map(s => s.cena)
  return prices.length ? prices.reduce((a, b) => a + b, 0) + ' zł' : '—'
})

const selectedServicesSummary = computed(() => {
  const items = [selectedHair.value?.nazwa, selectedBeard.value?.nazwa].filter(Boolean)
  return items.length ? items.join(', ') : '—'
})

const minDate = computed(() => {
  const d = new Date()
  return d.toISOString().split('T')[0]
})

function getSelectedDateTime() {
  if (!form.value.date || !form.value.time) return null
  const dt = new Date(`${form.value.date}T${form.value.time}:00`)
  if (Number.isNaN(dt.getTime())) return null
  return dt
}

// --- Availability ---

const totalDuration = computed(() => {
  return [selectedHair.value, selectedBeard.value]
    .filter(Boolean)
    .reduce((sum, s) => sum + (s.czas_trwania ?? 30), 0) || 30
})

const busyRanges = ref([])         // zajęte przedziały dla wybranego barbera+daty
const availableBarberIds = ref(null) // null = brak filtra

const availableTimeSlots = computed(() => {
  return timeSlots.filter(slot => {
    const start = new Date(`${form.value.date}T${slot}:00`)
    if (form.value.date && start <= new Date()) return false
    const end = new Date(start.getTime() + totalDuration.value * 60000)
    if (!busyRanges.value.length) return true
    return !busyRanges.value.some(r => {
      const od = new Date(r.od)
      const do_ = new Date(r.do)
      return start < do_ && end > od
    })
  })
})

const availableBarbers = computed(() =>
  availableBarberIds.value === null
    ? barbers.value
    : barbers.value.filter(b => availableBarberIds.value.includes(b.id))
)

// barber + data → zajęte godziny
watch([() => form.value.barberId, () => form.value.date], async ([barberId, date]) => {
  busyRanges.value = []
  if (!barberId || !date) return
  try {
    const res = await fetch(apiUrl(`/api/dostepnosc/sprawdz_barber?barber_id=${barberId}&data=${date}`))
    if (res.ok) busyRanges.value = (await res.json()).zajete ?? []
  } catch {}
})

// data + godzina → wolni barberzy
watch([() => form.value.date, () => form.value.time], async ([date, time]) => {
  availableBarberIds.value = null
  if (!date || !time) return
  const dataczas = encodeURIComponent(`${date}T${time}:00`)
  try {
    const res = await fetch(apiUrl(`/api/dostepnosc/sprawdz_termin?data_czas=${dataczas}&czas_trwania=${totalDuration.value}`))
    if (res.ok) availableBarberIds.value = (await res.json()).wolni_barberzy.map(b => b.id) ?? []
  } catch {}
})

// resetuj wybraną godzinę jeśli stała się niedostępna
watch(availableTimeSlots, slots => {
  if (form.value.time && !slots.includes(form.value.time)) form.value.time = ''
})

// resetuj wybranego barbera jeśli stał się niedostępny
watch(availableBarbers, list => {
  if (form.value.barberId && !list.find(b => b.id === form.value.barberId)) form.value.barberId = null
})

function formatDate(dateStr) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}/${y.slice(2)}`
}

function validateStep1() {
  errors.value = {}
  if (!form.value.hairServiceId && !form.value.beardServiceId) {
    errors.value.services = 'Wybierz co najmniej jedną usługę.'
  }
  return Object.keys(errors.value).length === 0
}

function validateStep2() {
  errors.value = {}
  if (!form.value.date) errors.value.date = 'Wybierz datę.'
  if (!form.value.time) errors.value.time = 'Wybierz godzinę.'
  if (!form.value.barberId) errors.value.barber = 'Wybierz barbera.'
  const selectedDateTime = getSelectedDateTime()
  if (selectedDateTime && selectedDateTime <= new Date()) {
    errors.value.time = 'Nie można rezerwować terminu z przeszłości.'
  }
  return Object.keys(errors.value).length === 0
}

function validateStep3() {
  errors.value = {}
  if (!form.value.name) errors.value.name = 'Podaj imię i nazwisko.'
  if (!form.value.email) errors.value.email = 'Podaj adres e-mail.'
  return Object.keys(errors.value).length === 0
}

async function nextStep() {
  if (step.value === 1 && validateStep1()) step.value = 2
  else if (step.value === 2 && validateStep2()) {
    if (!getAccessToken()) {
      router.push('/login')
      return
    }
    const me = await fetchMe()
    if (me) {
      if (me.email) form.value.email = me.email
      if (me.imie || me.nazwisko) form.value.name = [me.imie, me.nazwisko].filter(Boolean).join(' ')
    }
    step.value = 3
  }
}

function prevStep() {
  if (step.value > 1) step.value--
}

function resetForm() {
  submitted.value = false
  step.value = 1
  form.value = { hairServiceId: null, beardServiceId: null, barberId: null, date: '', time: '', name: '', email: '', notes: '' }
  errors.value = {}
}

async function submitBooking() {
  if (!validateStep3()) return
  const selectedDateTime = getSelectedDateTime()
  if (!selectedDateTime || selectedDateTime <= new Date()) {
    errors.value.submit = 'Nie można zarezerwować terminu z przeszłości.'
    return
  }
  loading.value = true
  errors.value = {}
  try {
    const token = getAccessToken()
    const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }

    const me = await fetchMe()
    const klientId = me?.klient_id ?? me?.id
    if (!klientId) throw new Error('Nie znaleziono konta klienta. Skontaktuj się z obsługą.')

    const uslugiIds = [form.value.hairServiceId, form.value.beardServiceId].filter(Boolean)
    const dataczas = `${form.value.date}T${form.value.time}:00`

    const rezRes = await fetch(apiUrl('/api/rezerwacje'), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        klient_id: klientId,
        barber_id: form.value.barberId,
        usluga_ids: uslugiIds,
        data_czas: dataczas,
        ...(form.value.notes ? { notatki: form.value.notes } : {}),
      }),
    })
    const rezData = await rezRes.json()
    if (!rezRes.ok) throw new Error(rezData.message || rezData.error || 'Błąd rezerwacji')

    submitted.value = true
  } catch (err) {
    errors.value.submit = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="book-page">
    <div class="book-hero">
      <div class="container">
        <p class="page-sub">Rezerwacja online</p>
        <h1>Zarezerwuj wizytę</h1>
      </div>
    </div>

    <div class="container book-content">
      <p v-if="fetchError" class="fetch-error">{{ fetchError }}</p>

      <!-- Success screen -->
      <div v-if="submitted" class="success-card">
        <div class="success-icon">✓</div>
        <h2>Rezerwacja przyjęta!</h2>
        <p>Potwierdzenie zostanie wysłane na adres <strong>{{ form.email }}</strong>.</p>
        <div class="booking-summary">
          <div class="sum-row"><span>Usługi:</span><span>{{ selectedServicesSummary }}</span></div>
          <div class="sum-row"><span>Barber:</span><span>{{ selectedBarber?.imie }} {{ selectedBarber?.nazwisko }}</span></div>
          <div class="sum-row"><span>Data:</span><span>{{ formatDate(form.date) }} o {{ form.time }}</span></div>
          <div class="sum-row"><span>Łącznie:</span><span class="gold">{{ totalPrice }}</span></div>
        </div>
        <button class="btn-primary" @click="resetForm">
          Zarezerwuj kolejną wizytę
        </button>
      </div>

      <div v-else class="book-card">
        <!-- Progress steps -->
        <div class="steps">
          <div
            v-for="n in 3"
            :key="n"
            class="step"
            :class="{ active: step === n, done: step > n }"
          >
            <div class="step-circle">{{ step > n ? '✓' : n }}</div>
            <span>{{ ['Usługa', 'Termin', 'Dane'][n - 1] }}</span>
          </div>
          <div class="step-line"></div>
        </div>

        <!-- Step 1: Services -->
        <div v-if="step === 1" class="step-content">
          <h2>Wybierz usługi</h2>

          <div class="form-section">
            <label class="section-label">Włosy</label>
            <div class="cards-grid">
              <div
                v-for="service in hairServices"
                :key="service.id"
                class="select-card"
                :class="{ selected: form.hairServiceId === service.id }"
                @click="form.hairServiceId = form.hairServiceId === service.id ? null : service.id"
              >
                <span class="select-name">{{ service.nazwa }}</span>
                <div class="select-meta">
                  <span>{{ service.czas_trwania }} min</span>
                  <span class="gold">{{ service.cena }} zł</span>
                </div>
              </div>
            </div>
          </div>

          <div class="form-section">
            <label class="section-label">Broda</label>
            <div class="cards-grid">
              <div
                v-for="service in beardServices"
                :key="service.id"
                class="select-card"
                :class="{ selected: form.beardServiceId === service.id }"
                @click="form.beardServiceId = form.beardServiceId === service.id ? null : service.id"
              >
                <span class="select-name">{{ service.nazwa }}</span>
                <div class="select-meta">
                  <span>{{ service.czas_trwania }} min</span>
                  <span class="gold">{{ service.cena }} zł</span>
                </div>
              </div>
            </div>
          </div>

          <p v-if="errors.services" class="error-msg">{{ errors.services }}</p>
        </div>

        <!-- Step 2: Date, Time & Barber -->
        <div v-if="step === 2" class="step-content">
          <h2>Wybierz termin i barbera</h2>

          <div class="form-section">
            <label class="section-label" for="date">Data wizyty</label>
            <input
              id="date"
              v-model="form.date"
              type="date"
              :min="minDate"
              class="date-input"
            />
            <p v-if="errors.date" class="error-msg">{{ errors.date }}</p>
          </div>

          <div class="form-section">
            <label class="section-label">Godzina</label>
            <div class="time-grid">
              <button
                v-for="slot in availableTimeSlots"
                :key="slot"
                type="button"
                class="time-slot"
                :class="{ selected: form.time === slot }"
                @click="form.time = form.time === slot ? '' : slot"
              >
                {{ slot }}
              </button>
            </div>
            <p v-if="!availableTimeSlots.length && form.barberId && form.date" class="error-msg">Brak wolnych godzin dla wybranego barbera w tym dniu.</p>
            <p v-if="errors.time" class="error-msg">{{ errors.time }}</p>
          </div>

          <div class="form-section">
            <label class="section-label">Barber</label>
            <div class="barbers-grid">
              <div
                v-for="barber in availableBarbers"
                :key="barber.id"
                class="barber-card"
                :class="{ selected: form.barberId === barber.id }"
                @click="form.barberId = barber.id"
              >
                <div class="barber-avatar">{{ barber.imie[0] }}</div>
                <div>
                  <p class="barber-name">{{ barber.imie }} {{ barber.nazwisko }}</p>
                  <p class="barber-spec">{{ barber.specjalizacja }}</p>
                </div>
              </div>
            </div>
            <p v-if="!availableBarbers.length && form.date && form.time" class="error-msg">Brak dostępnych barberów w wybranym terminie.</p>
            <p v-if="errors.barber" class="error-msg">{{ errors.barber }}</p>
          </div>
        </div>

        <!-- Step 3: Contact info -->
        <div v-if="step === 3" class="step-content">
          <h2>Twoje dane kontaktowe</h2>

          <div class="form-grid">
            <div class="form-group">
              <label for="name">Imię i nazwisko *</label>
              <input id="name" v-model="form.name" type="text" placeholder="Jan Kowalski" />
              <p v-if="errors.name" class="error-msg">{{ errors.name }}</p>
            </div>
            <div class="form-group full">
              <label for="email">E-mail *</label>
              <input id="email" v-model="form.email" type="email" placeholder="twoj@email.pl" />
              <p v-if="errors.email" class="error-msg">{{ errors.email }}</p>
            </div>
            <div class="form-group full">
              <label for="notes">Uwagi (opcjonalne)</label>
              <textarea id="notes" v-model="form.notes" placeholder="Dodatkowe informacje dla barbera..." rows="3"></textarea>
            </div>
          </div>

          <!-- Summary -->
          <div class="booking-summary">
            <h3>Podsumowanie</h3>
            <div v-if="selectedHair" class="sum-row"><span>Włosy:</span><span>{{ selectedHair.nazwa }} — {{ selectedHair.cena }} zł</span></div>
            <div v-if="selectedBeard" class="sum-row"><span>Broda:</span><span>{{ selectedBeard.nazwa }} — {{ selectedBeard.cena }} zł</span></div>
            <div class="sum-row"><span>Barber:</span><span>{{ selectedBarber?.imie }} {{ selectedBarber?.nazwisko }}</span></div>
            <div class="sum-row"><span>Data:</span><span>{{ formatDate(form.date) }} o {{ form.time }}</span></div>
            <div class="sum-row"><span>Łącznie:</span><span class="gold">{{ totalPrice }}</span></div>
          </div>
        </div>

        <!-- Navigation -->
        <div class="step-nav">
          <button v-if="step > 1" class="btn-back" @click="prevStep">← Wstecz</button>
          <div v-else></div>
          <button v-if="step < 3" class="btn-primary" @click="nextStep">Dalej →</button>
          <button v-else class="btn-primary" @click="submitBooking" :disabled="loading">
            {{ loading ? 'Rezerwowanie...' : 'Potwierdź rezerwację' }}
          </button>
        </div>
        <p v-if="errors.submit" class="error-msg" style="margin-top:1rem;text-align:center">{{ errors.submit }}</p>
      </div>
    </div>
  </main>
</template>

<style scoped>
.book-page {
  background: #0a0a0a;
  min-height: 100vh;
}

.book-hero {
  padding: 120px 0 4rem;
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

.book-hero h1 {
  font-size: clamp(2rem, 5vw, 3.5rem);
  color: #fff;
  font-weight: 800;
}

.container {
  max-width: 860px;
  margin: 0 auto;
  padding: 0 2rem;
}

.book-content {
  padding: 3rem 2rem 6rem;
}

.book-card,
.success-card {
  background: #141414;
  border: 1px solid #2a2a2a;
  border-radius: 12px;
  padding: 2.5rem;
}

/* Steps indicator */
.steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 2.5rem;
  position: relative;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  flex: 1;
  max-width: 100px;
}

.step-circle {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 2px solid #333;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: #555;
  background: #1a1a1a;
  transition: all 0.3s;
  font-size: 0.9rem;
}

.step.active .step-circle {
  border-color: var(--gold);
  color: var(--gold);
  background: rgba(212, 175, 55, 0.1);
}

.step.done .step-circle {
  border-color: var(--gold);
  background: var(--gold);
  color: #111;
}

.step span {
  font-size: 0.8rem;
  color: #666;
}

.step.active span,
.step.done span {
  color: #ccc;
}

.step-content h2 {
  font-size: 1.4rem;
  color: #fff;
  margin-bottom: 1.8rem;
}

/* Cards grid */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.select-card {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 8px;
  padding: 1rem;
  cursor: pointer;
  transition: border-color 0.2s;
}

.select-card:hover,
.select-card.selected {
  border-color: var(--gold);
}

.select-card.selected {
  background: rgba(212, 175, 55, 0.07);
}

.select-name {
  display: block;
  color: #e0e0e0;
  font-size: 0.95rem;
  margin-bottom: 0.5rem;
}

.select-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  color: #666;
}

/* Barbers */
.barbers-grid {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.barber-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 8px;
  padding: 1rem 1.2rem;
  cursor: pointer;
  transition: border-color 0.2s;
}

.barber-card:hover,
.barber-card.selected {
  border-color: var(--gold);
}

.barber-card.selected {
  background: rgba(212, 175, 55, 0.07);
}

.barber-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--gold);
  color: #111;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.barber-name {
  color: #e0e0e0;
  font-weight: 600;
  margin: 0 0 0.2rem;
}

.barber-spec {
  color: #777;
  font-size: 0.85rem;
  margin: 0;
}

/* Date & time */
.date-input {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 6px;
  padding: 0.75rem 1rem;
  color: #fff;
  font-size: 1rem;
  width: 100%;
  max-width: 280px;
  outline: none;
  transition: border-color 0.2s;
}

.date-input:focus {
  border-color: var(--gold);
}

.time-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.time-slot {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 6px;
  padding: 0.5rem;
  color: #ccc;
  cursor: pointer;
  font-size: 0.9rem;
  transition: border-color 0.2s, background 0.2s;
}

.time-slot:hover,
.time-slot.selected {
  border-color: var(--gold);
  color: var(--gold);
}

.time-slot.selected {
  background: rgba(212, 175, 55, 0.1);
}

/* Contact form */
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.2rem;
  margin-bottom: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-group.full {
  grid-column: 1 / -1;
}

.form-group label {
  color: #ccc;
  font-size: 0.9rem;
}

.form-group input,
.form-group textarea {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 6px;
  padding: 0.75rem 1rem;
  color: #fff;
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s;
  font-family: inherit;
  resize: vertical;
}

.form-group input:focus,
.form-group textarea:focus {
  border-color: var(--gold);
}

/* Summary */
.booking-summary {
  background: #1a1a1a;
  border: 1px solid #2a2a2a;
  border-radius: 8px;
  padding: 1.5rem;
  margin-top: 1.5rem;
}

.booking-summary h3 {
  color: var(--gold);
  font-size: 1rem;
  margin-bottom: 1rem;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.sum-row {
  display: flex;
  justify-content: space-between;
  padding: 0.4rem 0;
  border-bottom: 1px solid #222;
  font-size: 0.95rem;
}

.sum-row:last-child {
  border-bottom: none;
}

.sum-row span:first-child {
  color: #888;
}

.sum-row span:last-child {
  color: #e0e0e0;
}

/* Navigation buttons */
.step-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #2a2a2a;
}

.btn-primary {
  background: var(--gold);
  color: #111;
  border: none;
  border-radius: 6px;
  padding: 0.85rem 2rem;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  text-decoration: none;
  transition: background 0.2s, transform 0.1s;
}

.btn-primary:hover:not(:disabled) {
  background: #e6b800;
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-back {
  background: none;
  border: 1px solid #444;
  border-radius: 6px;
  padding: 0.85rem 1.5rem;
  color: #aaa;
  cursor: pointer;
  font-size: 1rem;
  transition: border-color 0.2s, color 0.2s;
}

.btn-back:hover {
  border-color: #888;
  color: #fff;
}

/* Section labels */
.form-section {
  margin-bottom: 1.8rem;
}

.section-label {
  display: block;
  color: #aaa;
  font-size: 0.85rem;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-bottom: 0.8rem;
}

.optional {
  font-size: 0.75rem;
  color: #555;
  text-transform: none;
  letter-spacing: 0;
}

.error-msg {
  color: #e55;
  font-size: 0.85rem;
  margin: 0.4rem 0 0;
}

.fetch-error {
  color: #e55;
  text-align: center;
  padding: 1rem 0;
  margin-bottom: 1rem;
}

.fetch-status {
  color: #888;
  padding: 1rem 0;
}

/* Success screen */
.success-card {
  text-align: center;
}

.success-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--gold);
  color: #111;
  font-size: 2rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.5rem;
}

.success-card h2 {
  font-size: 2rem;
  color: #fff;
  margin-bottom: 0.5rem;
}

.success-card > p {
  color: #888;
  margin-bottom: 1.5rem;
}

.gold {
  color: var(--gold) !important;
  font-weight: 700;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .cards-grid {
    grid-template-columns: 1fr;
  }

  .book-card,
  .success-card {
    padding: 1.5rem;
  }
}
</style>
