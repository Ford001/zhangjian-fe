<template>
  <div class="container page">
    <h2 class="page-title">学习与总结习惯</h2>
    <p class="page-subtitle">工作之外，保持对技术的归纳与整理，把经验沉淀成可复用的方法。</p>

    <div class="habit-list">
      <div class="card habit-card" v-for="(habit, index) in learnHabits" :key="habit.title">
        <div class="habit-index">{{ index + 1 }}</div>
        <div>
          <div class="habit-title">{{ habit.title }}</div>
          <div class="habit-desc">{{ habit.desc }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { learnHabits } from '../data/profile'

export default {
  name: 'Habits',
  data() {
    return { learnHabits }
  }
}
</script>
