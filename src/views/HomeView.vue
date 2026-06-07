<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <main>
    <!-- Hero -->
    <section class="hero">
      <div class="hero-content">
        <p class="hero-sub">Profesjonalny barbershop</p>
        <h1>Wygląd, który<br /><span class="gold">robi wrażenie</span></h1>
        <p class="hero-desc">
          Klasyczne strzyżenia, stylizacja brody i nowoczesne cięcia. Nasi barberzy zadbają
          o Twój wygląd na najwyższym poziomie.
        </p>
        <div class="hero-btns">
          <RouterLink to="/book" class="btn-primary">Zarezerwuj wizytę</RouterLink>
          <RouterLink to="/pricing" class="btn-secondary">Zobacz cennik</RouterLink>
        </div>
      </div>
    </section>

  </main>
</template>

<style scoped>
/* Hero */
.hero {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0a0a0a 60%, #1a1200 100%);
  padding: 120px 2rem 4rem;
  position: relative;
  overflow: hidden;
}

.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 70% 50%, rgba(212, 175, 55, 0.07) 0%, transparent 60%);
}

.hero-content {
  max-width: 700px;
  position: relative;
}

.hero-sub {
  color: var(--gold);
  font-size: 0.9rem;
  letter-spacing: 3px;
  text-transform: uppercase;
  margin-bottom: 1rem;
}

.hero h1 {
  font-size: clamp(2.5rem, 6vw, 4.5rem);
  font-weight: 800;
  line-height: 1.1;
  color: #fff;
  margin-bottom: 1.5rem;
}

.gold {
  color: var(--gold);
}

.hero-desc {
  font-size: 1.1rem;
  color: #aaa;
  line-height: 1.7;
  margin-bottom: 2.5rem;
  max-width: 500px;
}

.hero-btns {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}



/* Buttons */
.btn-primary {
  display: inline-block;
  background: var(--gold);
  color: #111;
  padding: 0.8rem 2rem;
  border-radius: 4px;
  text-decoration: none;
  font-weight: 700;
  transition: background 0.2s, transform 0.1s;
}

.btn-primary:hover {
  background: #e6b800;
  transform: translateY(-1px);
}

.btn-secondary {
  display: inline-block;
  border: 1px solid var(--gold);
  color: var(--gold);
  padding: 0.8rem 2rem;
  border-radius: 4px;
  text-decoration: none;
  font-weight: 600;
  transition: background 0.2s;
}

.btn-secondary:hover {
  background: rgba(212, 175, 55, 0.1);
}

</style>
