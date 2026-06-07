import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import PricingView from '../views/PricingView.vue'
import BookVisitView from '../views/BookVisitView.vue'
import MyBookingsView from '../views/MyBookingsView.vue'

const routes = [
  { path: '/', name: 'Home', component: HomeView },
  { path: '/login', name: 'Login', component: LoginView },
  { path: '/register', name: 'Register', component: RegisterView },
  { path: '/pricing', name: 'Pricing', component: PricingView },
  { path: '/book', name: 'BookVisit', component: BookVisitView },
  { path: '/my-bookings', name: 'MyBookings', component: MyBookingsView },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
