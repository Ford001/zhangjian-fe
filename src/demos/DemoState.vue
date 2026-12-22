<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>全局状态管理演示（Vuex / Pinia 思路）</h4>
        <p class="demo-desc">用集中式状态模拟全局 Store：计数器与待办列表由同一状态驱动，组件触发变更后视图统一更新；状态数据通过 Node.js（Express）接口写入 PostgreSQL 数据库，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">Vuex</el-tag>
        <el-tag size="small">Pinia</el-tag>
        <el-tag size="small">单向数据流</el-tag>
        <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
      </div>
    </div>

    <div class="perm-menu-grid">
      <div class="map-info-card">
        <h5>计数器（共享状态 · 已入库）</h5>
        <p class="state-count">{{ count }}</p>
        <el-button size="small" @click="decrease">-1</el-button>
        <el-button size="small" type="primary" @click="increase">+1</el-button>
        <el-button size="small" @click="resetCount">清零</el-button>
      </div>

      <div class="map-info-card">
        <h5>待办列表（状态驱动 · 已入库）</h5>
        <div class="state-add">
          <el-input v-model="draft" placeholder="输入待办，回车添加" @keyup.enter="addTodo" style="width: 100%" />
          <el-button type="primary" size="small" @click="addTodo">添加</el-button>
        </div>
        <ul class="state-list">
          <li v-for="todo in todos" :key="todo.id">
            <el-checkbox :value="todo.done" @change="toggle(todo)" />
            <span :class="{ done: todo.done }">{{ todo.text }}</span>
            <i class="el-icon-close state-remove" @click="remove(todo.id)"></i>
          </li>
          <li v-if="!todos.length" class="map-info-line">暂无待办，添加一条试试。</li>
        </ul>
      </div>
    </div>

    <div class="map-info-card" style="margin-top: 16px">
      <h5>当前状态快照</h5>
      <pre class="demo-result">{{ stateText }}</pre>
    </div>
  </div>
</template>

<script>
import { fetchState, createTodo, updateTodo, deleteTodo, saveCounter } from '../api/demo'

const FALLBACK_TODOS = [
  { id: 1, text: '梳理公共组件清单', done: true },
  { id: 2, text: '整理图表封装思路', done: false }
]

export default {
  name: 'DemoState',
  data() {
    return {
      count: 0,
      draft: '',
      todos: [],
      offline: false,
      loading: false
    }
  },
  computed: {
    stateText() {
      return JSON.stringify({ count: this.count, todos: this.todos }, null, 2)
    }
  },
  mounted() {
    this.loadState()
  },
  methods: {
    async loadState() {
      this.loading = true
      try {
        const res = await fetchState()
        this.count = res.data.count || 0
        this.todos = (res.data.todos || []).map(t => ({ id: t.id, text: t.text, done: !!t.done }))
        this.offline = false
      } catch (e) {
        this.offline = true
        this.count = 0
        this.todos = FALLBACK_TODOS.map(t => ({ ...t }))
      } finally {
        this.loading = false
      }
    },
    async persistCounter() {
      if (this.offline) return
      try {
        await saveCounter(this.count)
      } catch (e) {
        this.offline = true
      }
    },
    increase() {
      this.count += 1
      this.persistCounter()
    },
    decrease() {
      this.count -= 1
      this.persistCounter()
    },
    resetCount() {
      this.count = 0
      this.persistCounter()
    },
    async addTodo() {
      const text = this.draft.trim()
      if (!text) return
      if (this.offline) {
        this.todos.push({ id: Date.now(), text, done: false })
        this.draft = ''
        return
      }
      try {
        const res = await createTodo({ text, done: false })
        this.todos.push({ id: res.data.id, text, done: false })
        this.draft = ''
      } catch (e) {
        this.offline = true
        this.todos.push({ id: Date.now(), text, done: false })
        this.draft = ''
      }
    },
    async toggle(todo) {
      todo.done = !todo.done
      if (this.offline) return
      try {
        await updateTodo(todo.id, { text: todo.text, done: todo.done })
      } catch (e) {
        this.offline = true
      }
    },
    async remove(id) {
      this.todos = this.todos.filter(t => t.id !== id)
      if (this.offline) return
      try {
        await deleteTodo(id)
      } catch (e) {
        this.offline = true
      }
    }
  }
}
</script>
