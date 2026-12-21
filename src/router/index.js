import Vue from 'vue'
import VueRouter from 'vue-router'
import Home from '../views/Home.vue'
import Summary from '../views/Summary.vue'
import Habits from '../views/Habits.vue'
import Experience from '../views/Experience.vue'
import Contact from '../views/Contact.vue'

const Demos = () => import('../views/Demos.vue')

Vue.use(VueRouter)

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/summary', name: 'summary', component: Summary },
  { path: '/demos', name: 'demos', component: Demos },
  { path: '/habits', name: 'habits', component: Habits },
  { path: '/experience', name: 'experience', component: Experience },
  { path: '/contact', name: 'contact', component: Contact },
  { path: '*', redirect: '/' }
]

const router = new VueRouter({
  mode: 'history',
  routes,
  scrollBehavior() {
    return { x: 0, y: 0 }
  }
})

export default router
