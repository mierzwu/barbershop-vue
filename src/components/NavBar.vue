<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { getUser, logout } from '../api/auth.js'

const router = useRouter()
const menuOpen = ref(false)
const user = ref(getUser())

function syncUser() { user.value = getUser() }

onMounted(() => window.addEventListener('storage', syncUser))
onUnmounted(() => window.removeEventListener('storage', syncUser))

router.afterEach(() => { user.value = getUser() })

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function closeMenu() {
  menuOpen.value = false
}

function handleLogout() {
  logout()
  user.value = null
  closeMenu()
  router.push('/')
}
</script>

<template>
  <nav class="navbar">
    <div class="navbar-inner">
      <RouterLink to="/" class="logo" @click="closeMenu">
        BarberShop
      </RouterLink>

      <button class="burger" @click="toggleMenu" aria-label="Menu">
        <span :class="{ open: menuOpen }"></span>
        <span :class="{ open: menuOpen }"></span>
        <span :class="{ open: menuOpen }"></span>
      </button>

      <ul class="nav-links" :class="{ active: menuOpen }">
        <li><RouterLink to="/" @click="closeMenu">Home</RouterLink></li>
        <li><RouterLink to="/pricing" @click="closeMenu">Cennik</RouterLink></li>
        <li><RouterLink to="/book" @click="closeMenu">Rezerwacja</RouterLink></li>
        <template v-if="user">
          <li><RouterLink to="/my-bookings" @click="closeMenu">Moje rezerwacje</RouterLink></li>
          <li><button class="btn-outline" @click="handleLogout">Wyloguj</button></li>
        </template>
        <template v-else>
          <li><RouterLink to="/login" class="btn-outline" @click="closeMenu">Logowanie</RouterLink></li>
          <li><RouterLink to="/register" class="btn-gold" @click="closeMenu">Rejestracja</RouterLink></li>
        </template>
      </ul>
    </div>
  </nav>
</template>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: rgba(10, 10, 10, 0.95);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--gold);
}

.navbar-inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 2rem;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--gold);
  text-decoration: none;
  letter-spacing: 1px;
}

.nav-links {
  list-style: none;
  display: flex;
  align-items: center;
  gap: 2rem;
  margin: 0;
  padding: 0;
}

.nav-links a {
  color: #ccc;
  text-decoration: none;
  font-size: 0.95rem;
  transition: color 0.2s;
}

.nav-links a:hover,
.nav-links a.router-link-active {
  color: var(--gold);
}

.btn-outline {
  border: 1px solid var(--gold) !important;
  color: var(--gold) !important;
  padding: 0.4rem 1rem;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  font-size: 0.95rem;
  font-family: inherit;
}

.btn-gold {
  background: var(--gold) !important;
  color: #111 !important;
  padding: 0.4rem 1rem;
  border-radius: 4px;
  font-weight: 600;
}

.btn-gold:hover {
  background: #e6b800 !important;
}

.burger {
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px;
}

.burger span {
  display: block;
  width: 24px;
  height: 2px;
  background: var(--gold);
  transition: all 0.3s;
}

@media (max-width: 768px) {
  .burger {
    display: flex;
  }

  .nav-links {
    display: none;
    position: absolute;
    top: 64px;
    left: 0;
    right: 0;
    background: #0a0a0a;
    flex-direction: column;
    padding: 1.5rem 2rem;
    gap: 1.2rem;
    border-bottom: 1px solid var(--gold);
  }

  .nav-links.active {
    display: flex;
  }
}
</style>
