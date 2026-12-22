<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>标签管理演示</h4>
        <p class="demo-desc">输入回车或点击按钮添加标签，标签可单独关闭；支持快捷选择常用标签、数量上限与重复校验，常用于技能标签、兴趣标签、多选筛选场景。标签经 Node.js（Express）接口保存到 PostgreSQL 数据库，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">标签输入</el-tag>
        <el-tag size="small">多选筛选</el-tag>
        <el-tag size="small">组件封装</el-tag>
      </div>
    </div>

    <div class="demo-toolbar">
      <el-input
        v-model="draft"
        placeholder="输入标签，回车添加"
        @keyup.enter="addTag()"
        style="width: 220px"
      />
      <el-button type="primary" size="small" @click="addTag()">添加标签</el-button>
      <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
    </div>

    <div class="tag-box">
      <el-tag
        v-for="tag in tags"
        :key="tag"
        closable
        size="medium"
        type="primary"
        style="margin: 4px"
        @close="removeTag(tag)"
      >
        {{ tag }}
      </el-tag>
      <span v-if="!tags.length" class="map-info-line">暂无标签，从下方常用标签快捷选择或自行输入。</span>
    </div>

    <div class="map-info-card" style="margin-top: 16px">
      <h5>常用标签（点击快捷添加）</h5>
      <el-button
        v-for="item in suggestions"
        :key="item"
        size="small"
        :disabled="tags.includes(item)"
        style="margin: 2px"
        @click="addTag(item)"
      >
        {{ item }}
      </el-button>
      <p class="map-info-line">已选 {{ tags.length }} / {{ max }} 个；重复标签不可重复添加。</p>
    </div>
  </div>
</template>

<script>
import { fetchTags, createTag, deleteTag } from '../api/demo'

export default {
  name: 'DemoTags',
  data() {
    return {
      draft: '',
      max: 8,
      tags: [],
      tagMap: {},
      offline: false,
      suggestions: ['Vue3', 'Node.js', 'uni-app', 'TypeScript', 'CSS3 响应式', 'Axios', 'Webpack', 'Git']
    }
  },
  mounted() {
    this.loadTags()
  },
  methods: {
    async loadTags() {
      try {
        const res = await fetchTags()
        this.tags = res.data.map(t => t.Name)
        this.tagMap = res.data.reduce((map, t) => {
          map[t.Name] = t.Id
          return map
        }, {})
        this.offline = false
      } catch (e) {
        this.offline = true
        this.tags = ['Vue2', 'ECharts', 'B 端中后台']
        this.tagMap = {}
      }
    },
    async addTag(value) {
      const text = (value !== undefined ? value : this.draft).trim()
      if (!text) return
      if (this.tags.includes(text)) {
        this.$message.warning('标签已存在')
        return
      }
      if (this.tags.length >= this.max) {
        this.$message.warning(`最多添加 ${this.max} 个标签`)
        return
      }
      if (this.offline) {
        this.tags.push(text)
        this.draft = ''
        return
      }
      try {
        const res = await createTag(text)
        this.tags.push(text)
        this.tagMap[text] = res.data.id
        this.draft = ''
      } catch (e) {
        this.$message.error(e.message || '新增标签失败')
      }
    },
    async removeTag(tag) {
      if (this.offline) {
        this.tags = this.tags.filter(t => t !== tag)
        return
      }
      try {
        await deleteTag(this.tagMap[tag])
        this.tags = this.tags.filter(t => t !== tag)
        delete this.tagMap[tag]
      } catch (e) {
        this.$message.error(e.message || '删除标签失败')
      }
    }
  }
}
</script>
