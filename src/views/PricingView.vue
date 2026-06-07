<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useUslugi } from '../composables/useUslugi.js'

const { uslugi, loading, error: fetchError, fetchUslugi } = useUslugi()

const ICONS = { 'włosy': '✂', broda: '🪒' }
const LABELS = { 'włosy': 'Strzyżenie', broda: 'Broda' }

function normalizeRodzaj(value) {
  return (value ?? '').toString().trim().toLowerCase()
}

const categories = computed(() => {
  const map = {}
  for (const u of uslugi.value) {
    const key = normalizeRodzaj(u.rodzaj)
    if (!map[key]) map[key] = { name: LABELS[key] ?? key, icon: ICONS[key] ?? '💈', services: [] }
    map[key].services.push(u)
  }
  return Object.values(map)
})

onMounted(fetchUslugi)
</script>

<template>
  <main class="pricing-page">
    <section class="pricing-hero">
      <div class="container">
        <p class="page-sub">Nasze ceny</p>
        <h1>Cennik usług</h1>
        <p class="page-desc">Transparentne ceny bez ukrytych kosztów. Każda wizyta to inwestycja w Twój wygląd.</p>
      </div>
    </section>

    <section class="pricing-content">
      <div class="container">
        <p v-if="loading" class="fetch-status">Ładowanie cennika…</p>
        <p v-else-if="fetchError" class="fetch-error">{{ fetchError }}</p>

        <div
          v-for="category in categories"
          :key="category.name"
          class="category-block"
        >
          <h2 class="category-title">
            <span class="cat-icon">{{ category.icon }}</span>
            {{ category.name }}
          </h2>
          <div class="services-table">
            <div
              v-for="service in category.services"
              :key="service.id"
              class="service-row"
            >
              <div class="service-info">
                <span class="service-name">{{ service.nazwa }}</span>
                <span class="service-time">⏱ {{ service.czas_trwania }} min</span>
              </div>
              <span class="service-price">{{ service.cena }} zł</span>
            </div>
          </div>
        </div>

        <div class="cta-box">
          <h3>Gotowy na wizytę?</h3>
          <p>Zarezerwuj termin online — szybko i wygodnie.</p>
          <RouterLink to="/book" class="btn-primary">Zarezerwuj wizytę</RouterLink>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.pricing-page {
  background: #0a0a0a;
  min-height: 100vh;
}

.pricing-hero {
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

.pricing-hero h1 {
  font-size: clamp(2rem, 5vw, 3.5rem);
  color: #fff;
  font-weight: 800;
  margin-bottom: 1rem;
}

.page-desc {
  color: #888;
  font-size: 1.05rem;
  max-width: 500px;
  margin: 0 auto;
}

.pricing-content {
  padding: 4rem 0 6rem;
}

.container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 2rem;
}

.category-block {
  margin-bottom: 3rem;
}

.category-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1.4rem;
  color: #fff;
  margin-bottom: 1.2rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #2a2a2a;
}

.cat-icon {
  font-size: 1.5rem;
}

.services-table {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.service-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #141414;
  border: 1px solid #222;
  border-radius: 8px;
  padding: 1rem 1.5rem;
  transition: border-color 0.2s;
}

.service-row:hover {
  border-color: var(--gold);
}

.service-info {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.service-name {
  color: #e0e0e0;
  font-size: 1rem;
}

.service-time {
  color: #666;
  font-size: 0.82rem;
}

.service-price {
  color: var(--gold);
  font-weight: 700;
  font-size: 1.1rem;
  white-space: nowrap;
  margin-left: 1rem;
}

.fetch-status {
  color: #888;
  text-align: center;
  padding: 2rem 0;
}

.fetch-error {
  color: #e05555;
  text-align: center;
  padding: 2rem 0;
}

.pricing-note {
  background: #141414;
  border-left: 3px solid var(--gold);
  border-radius: 4px;
  padding: 1.2rem 1.5rem;
  margin: 2rem 0;
}

.pricing-note p {
  color: #888;
  font-size: 0.9rem;
  margin: 0.2rem 0;
}

.cta-box {
  text-align: center;
  background: linear-gradient(135deg, #1a1200, #141414);
  border: 1px solid #2a2a2a;
  border-radius: 12px;
  padding: 3rem 2rem;
  margin-top: 3rem;
}

.cta-box h3 {
  font-size: 1.8rem;
  color: #fff;
  margin-bottom: 0.5rem;
}

.cta-box p {
  color: #888;
  margin-bottom: 1.5rem;
}

.btn-primary {
  display: inline-block;
  background: var(--gold);
  color: #111;
  padding: 0.85rem 2.2rem;
  border-radius: 4px;
  text-decoration: none;
  font-weight: 700;
  transition: background 0.2s, transform 0.1s;
}

.btn-primary:hover {
  background: #e6b800;
  transform: translateY(-1px);
}

@media (max-width: 600px) {
  .service-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
  .service-price {
    margin-left: 0;
  }
}
</style>
