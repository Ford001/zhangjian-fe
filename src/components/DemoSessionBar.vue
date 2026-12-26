<template>
  <div class="session-bar">
    <!-- 访客：独立副本说明 + 一键清空自己 -->
    <el-alert
      v-if="!isAdmin"
      type="info"
      :closable="false"
      show-icon
      class="session-alert"
    >
      <template slot="title">
        <div class="sb-row">
          <span class="sb-text">
            你当前的增删改只保存在本次访问的独立副本中，不会影响其他人或初始基础数据；
            闲置 {{ idleMinutes }} 分钟或最长 {{ maxHours }} 小时后将自动清空，也可随时手动恢复。
          </span>
          <span class="sb-actions">
            <el-button size="mini" plain @click="clearMy" :loading="clearing">清空我的数据</el-button>
            <el-button size="mini" type="text" @click="login">管理员登录</el-button>
          </span>
        </div>
      </template>
    </el-alert>

    <!-- 管理员：会话总览 + 清空全部访客 -->
    <el-card v-else shadow="never" class="admin-card">
      <div class="admin-head">
        <el-tag type="danger" size="small">管理员模式</el-tag>
        <span class="admin-desc">可查看所有访客的私有数据，并一键清空全部访客改动（管理员维护的基础数据保留）。</span>
        <span class="sb-actions">
          <el-button size="mini" @click="loadSessions" :loading="loadingSessions">刷新会话</el-button>
          <el-button size="mini" type="danger" plain @click="clearAll" :loading="clearing">清空全部访客数据</el-button>
          <el-button size="mini" type="text" @click="logout">退出管理员</el-button>
        </span>
      </div>

      <div v-if="sessionsData" class="admin-meta">
        当前会话 {{ sessionsData.sessions.length }} 个 · 访客数据行合计
        <b>{{ sessionsData.totalVisitorRows }}</b> 条
      </div>

      <el-table
        v-if="sessionsData && sessionsData.sessions.length"
        :data="sessionsData.sessions"
        size="mini"
        class="admin-table"
        max-height="220"
      >
        <el-table-column label="会话" width="120">
          <template slot-scope="scope">
            <span class="sid-text">{{ String(scope.row.Sid).slice(0, 8) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="CreatedAt" label="创建时间" width="170" />
        <el-table-column prop="LastActive" label="最近活跃" width="170" />
        <el-table-column label="已生成私有副本" width="120">
          <template slot-scope="scope">
            <el-tag size="mini" :type="scope.row.Initialized ? 'success' : 'info'">
              {{ scope.row.Initialized ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script>
import request from '../utils/request'

export default {
  name: 'DemoSessionBar',
  data() {
    return {
      info: null,
      isAdmin: false,
      token: '',
      clearing: false,
      loadingSessions: false,
      sessionsData: null
    }
  },
  computed: {
    idleMinutes() {
      return (this.info && this.info.idleMinutes) || 30
    },
    maxHours() {
      return (this.info && this.info.maxHours) || 24
    }
  },
  created() {
    this.token = localStorage.getItem('demo_token') || ''
    this.loadInfo()
    if (this.token) this.verifyAdmin()
  },
  methods: {
    async loadInfo() {
      try {
        const res = await request.get('/session/info')
        this.info = res.data
      } catch (e) {
        /* 未登录或后端不可用时静默，不阻塞演示页 */
      }
    },
    async verifyAdmin() {
      try {
        const res = await request.get('/admin/ping')
        if (res.data && res.data.admin) {
          this.isAdmin = true
          this.loadSessions()
        } else {
          this.dropToken()
        }
      } catch (e) {
        this.dropToken()
      }
    },
    dropToken() {
      localStorage.removeItem('demo_token')
      this.token = ''
      this.isAdmin = false
    },
    login() {
      this.$prompt('请输入管理员 Token（需与后端环境变量 ADMIN_TOKEN 一致）', '管理员登录', {
        confirmButtonText: '登录',
        cancelButtonText: '取消',
        inputType: 'password',
        inputPlaceholder: 'ADMIN_TOKEN'
      }).then(async ({ value }) => {
        const t = (value || '').trim()
        if (!t) return
        localStorage.setItem('demo_token', t)
        this.token = t
        await this.verifyAdmin()
        if (this.isAdmin) {
          this.$message.success('已进入管理员模式')
        } else {
          this.$message.error('Token 无效或无管理员权限')
        }
      }).catch(() => {})
    },
    logout() {
      this.dropToken()
      this.sessionsData = null
      this.loadInfo()
      this.$message.success('已退出管理员模式')
    },
    async loadSessions() {
      this.loadingSessions = true
      try {
        const res = await request.get('/admin/sessions')
        this.sessionsData = res.data
      } catch (e) {
        this.$message.error(e.message || '加载会话总览失败')
      } finally {
        this.loadingSessions = false
      }
    },
    clearMy() {
      this.$confirm('将清空你本次访问产生的全部新增、修改、删除，恢复为初始基础数据，确定吗？', '清空我的数据', {
        type: 'warning',
        confirmButtonText: '清空',
        cancelButtonText: '取消'
      }).then(async () => {
        this.clearing = true
        try {
          await request.post('/session/reset')
          this.$message.success('已恢复为基础数据')
          setTimeout(() => window.location.reload(), 600)
        } catch (e) {
          this.$message.error(e.message || '清空失败')
        } finally {
          this.clearing = false
        }
      }).catch(() => {})
    },
    clearAll() {
      this.$confirm(
        '将清空所有访客（含其他访问者）的私有数据，仅保留管理员维护的基础数据。此操作不可恢复，确定继续？',
        '清空全部访客数据',
        { type: 'error', confirmButtonText: '全部清空', cancelButtonText: '取消' }
      ).then(async () => {
        this.clearing = true
        try {
          await request.post('/admin/clear-visitors')
          this.$message.success('已清空全部访客数据')
          setTimeout(() => window.location.reload(), 700)
        } catch (e) {
          this.$message.error(e.message || '清空失败')
        } finally {
          this.clearing = false
        }
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.session-bar {
  margin: 14px 0 18px;
}
.session-alert {
  border-radius: 8px;
}
.sb-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.sb-text {
  flex: 1 1 320px;
  line-height: 1.6;
  font-size: 13px;
}
.sb-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.admin-card {
  border-color: #f56c6c;
  background: #fff8f7;
  border-radius: 8px;
}
.admin-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.admin-desc {
  flex: 1 1 280px;
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
}
.admin-meta {
  margin: 10px 0 4px;
  color: #909399;
  font-size: 12px;
}
.admin-meta b {
  color: #c0392b;
}
.admin-table {
  margin-top: 8px;
  border-radius: 6px;
}
.sid-text {
  font-family: Consolas, Monaco, monospace;
  color: #606266;
  font-size: 12px;
}
</style>
