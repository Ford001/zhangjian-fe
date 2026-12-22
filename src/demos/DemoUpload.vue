<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>文件夹选择与分片上传模拟</h4>
        <p class="demo-desc">支持选择整个文件夹或多个文件；按分片大小拆分、并发上传，暂停后可从当前进度续传（断点续传）。分片流程由前端模拟，上传完成后的文件元数据通过 Node.js（Express）接口写入 PostgreSQL 数据库并回查历史，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">分片上传</el-tag>
        <el-tag size="small">并发控制</el-tag>
        <el-tag size="small">断点续传</el-tag>
        <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
      </div>
    </div>

    <div class="demo-toolbar">
      <el-button type="primary" icon="el-icon-folder-add" @click="folderInput.click()">选择文件夹</el-button>
      <el-button icon="el-icon-upload2" @click="fileInput.click()">选择文件</el-button>
      <el-select v-model="chunkSizeMb" style="width: 130px" :disabled="files.length > 0">
        <el-option label="分片 1MB" :value="1" />
        <el-option label="分片 2MB" :value="2" />
        <el-option label="分片 5MB" :value="5" />
      </el-select>
      <el-select v-model="concurrency" style="width: 130px" :disabled="files.length > 0">
        <el-option label="并发 1" :value="1" />
        <el-option label="并发 3" :value="3" />
        <el-option label="并发 5" :value="5" />
      </el-select>
      <el-button @click="startAll" :disabled="!canStart">开始上传</el-button>
      <el-button @click="pauseAll">暂停</el-button>
      <el-button @click="resumeAll">继续</el-button>
      <el-button @click="clearAll">清空</el-button>
    </div>

    <input ref="folderInput" type="file" webkitdirectory directory multiple style="display: none" @change="onFolder" />
    <input ref="fileInput" type="file" multiple style="display: none" @change="onFiles" />

    <el-empty v-if="!files.length" description="请选择文件夹或文件，查看分片上传流程" :image-size="60" />

    <div v-for="file in files" :key="file.id" class="upload-item">
      <div class="upload-item-main">
        <div class="upload-name" :title="file.name">{{ file.name }}</div>
        <div class="upload-meta">{{ file.sizeText }} · {{ file.chunks }} 片 · {{ statusText(file.status) }}</div>
      </div>
      <el-progress
        class="upload-progress"
        :percentage="Math.round(file.progress * 100)"
        :status="file.status === 'done' ? 'success' : file.status === 'pause' ? 'exception' : undefined"
      />
    </div>

    <div class="demo-recent" style="margin-top: 18px">
      <div class="demo-toolbar">
        <h5 style="margin: 0">历史上传记录（数据库回查）</h5>
      </div>
      <el-table :data="history" border stripe size="small" align="center" header-align="center" empty-text="暂无上传记录">
        <el-table-column prop="name" label="文件名" min-width="180" show-overflow-tooltip />
        <el-table-column prop="sizeText" label="大小" width="110" />
        <el-table-column prop="chunks" label="分片数" width="90" />
        <el-table-column prop="statusText" label="状态" width="90" />
        <el-table-column prop="createdAt" label="上传时间" width="160" />
      </el-table>
    </div>
  </div>
</template>

<script>
import { fetchUploads, createUpload } from '../api/demo'

export default {
  name: 'DemoUpload',
  data() {
    return {
      files: [],
      history: [],
      chunkSizeMb: 2,
      concurrency: 3,
      timers: {},
      offline: false,
      loading: false
    }
  },
  computed: {
    canStart() {
      return this.files.some(f => f.status === 'wait' || f.status === 'pause')
    }
  },
  mounted() {
    this.loadHistory()
  },
  beforeDestroy() {
    Object.values(this.timers).forEach(t => clearInterval(t))
    this.timers = {}
  },
  methods: {
    async loadHistory() {
      this.loading = true
      try {
        const res = await fetchUploads()
        this.history = (res.data || []).map(item => ({
          id: item.Id,
          name: item.FileName,
          size: item.SizeBytes,
          sizeText: this.formatSize(item.SizeBytes),
          chunks: item.Chunks,
          status: item.Status,
          statusText: this.statusText(item.Status),
          createdAt: item.CreatedAt
        }))
        this.offline = false
      } catch (e) {
        this.offline = true
        this.history = []
      } finally {
        this.loading = false
      }
    },
    onFolder(e) {
      this.addFiles(e.target.files)
      e.target.value = ''
    },
    onFiles(e) {
      this.addFiles(e.target.files)
      e.target.value = ''
    },
    addFiles(fileList) {
      const list = Array.from(fileList || [])
      const chunkBytes = this.chunkSizeMb * 1024 * 1024
      list.forEach((f, i) => {
        const chunks = Math.max(4, Math.ceil(f.size / chunkBytes))
        this.files.push({
          id: `${Date.now()}-${i}`,
          name: f.webkitRelativePath || f.name,
          size: f.size,
          sizeText: this.formatSize(f.size),
          chunks,
          finished: 0,
          progress: 0,
          status: 'wait',
          saved: false
        })
      })
    },
    formatSize(bytes) {
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    },
    statusText(status) {
      return { wait: '待上传', uploading: '上传中', pause: '已暂停', done: '已完成' }[status] || status
    },
    startAll() {
      this.files.forEach(f => {
        if (f.status === 'wait' || f.status === 'pause') this.beginFile(f)
      })
    },
    pauseAll() {
      this.files.forEach(f => {
        if (f.status === 'uploading') this.pauseFile(f)
      })
    },
    resumeAll() {
      this.files.forEach(f => {
        if (f.status === 'pause') this.beginFile(f)
      })
    },
    beginFile(file) {
      if (file.status === 'uploading' || file.status === 'done') return
      file.status = 'uploading'
      this.timers[file.id] = setInterval(() => {
        const step = 1
        file.finished = Math.min(file.chunks, file.finished + step)
        file.progress = file.finished / file.chunks
        if (file.finished >= file.chunks) {
          file.status = 'done'
          clearInterval(this.timers[file.id])
          delete this.timers[file.id]
          this.persistUpload(file)
        }
      }, 350)
    },
    pauseFile(file) {
      file.status = 'pause'
      clearInterval(this.timers[file.id])
      delete this.timers[file.id]
    },
    async persistUpload(file) {
      if (file.saved || this.offline) return
      try {
        await createUpload({ name: file.name, size: file.size, chunks: file.chunks, status: 'done' })
        file.saved = true
        this.loadHistory()
      } catch (e) {
        this.offline = true
      }
    },
    clearAll() {
      Object.values(this.timers).forEach(t => clearInterval(t))
      this.timers = {}
      this.files = []
    }
  }
}
</script>
