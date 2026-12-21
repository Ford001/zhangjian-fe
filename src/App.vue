<template>
  <div class="site">
    <header class="site-nav">
      <div class="site-nav-inner">
        <div class="nav-logo">张健<span> · 技术沉淀</span></div>
        <nav class="nav-links">
          <router-link class="nav-link" exact-active-class="active" to="/">首页</router-link>
          <router-link class="nav-link" active-class="active" to="/summary">技术沉淀</router-link>
          <router-link class="nav-link" active-class="active" to="/demos">功能演示</router-link>
          <router-link class="nav-link" active-class="active" to="/habits">学习总结</router-link>
          <router-link class="nav-link" active-class="active" to="/experience">职业经历</router-link>
          <router-link class="nav-link" active-class="active" to="/contact">联系我</router-link>
        </nav>
      </div>
    </header>
    <main>
      <router-view />
    </main>
    <footer class="site-footer">
      <p>张健 · 个人技术沉淀站 · 深圳</p>
    </footer>
  </div>
</template>

<script>
export default {
  name: 'App'
}
</script>
