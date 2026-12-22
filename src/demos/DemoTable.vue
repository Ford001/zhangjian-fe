<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>公共表格 + 搜索 + 详情弹窗</h4>
        <p class="demo-desc">搜索栏、表格、分页、展开行与详情弹窗封装为可复用结构：表头与内容居中，展开行内嵌二级子表，行内操作打开公共弹窗查看详情。人员数据经 Node.js（Express）接口读取自 PostgreSQL 数据库，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">Element UI</el-tag>
        <el-tag size="small">表格封装</el-tag>
        <el-tag size="small">二级子表</el-tag>
      </div>
    </div>

    <div class="demo-toolbar">
      <el-input v-model="keyword" placeholder="按姓名搜索" clearable style="width: 180px" @change="onSearch" />
      <el-select v-model="status" placeholder="状态" clearable style="width: 140px" @change="onSearch">
        <el-option label="在职" value="在职" />
        <el-option label="试用" value="试用" />
        <el-option label="休假" value="休假" />
      </el-select>
      <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
    </div>

    <el-table :data="offline ? pagedRows : rows" v-loading="loading" border stripe align="center" header-align="center" style="width: 100%">
      <el-table-column type="expand">
        <template slot-scope="{ row }">
          <div class="sub-table-wrap">
            <p class="sub-table-title">负责模块（二级子表）</p>
            <el-table :data="row.modules" border size="small" align="center" header-align="center">
              <el-table-column prop="name" label="模块名称" />
              <el-table-column prop="progress" label="完成进度" width="180">
                <template slot-scope="{ row: sub }">
                  <el-progress :percentage="sub.progress" :stroke-width="10" />
                </template>
              </el-table-column>
            </el-table>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="id" label="编号" width="80" />
      <el-table-column prop="name" label="姓名" />
      <el-table-column prop="role" label="角色" />
      <el-table-column prop="city" label="城市" />
      <el-table-column prop="status" label="状态" width="90">
        <template slot-scope="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ row.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="updatedAt" label="更新时间" width="150" />
      <el-table-column label="操作" width="100">
        <template slot-scope="{ row }">
          <el-button type="text" @click="openDetail(row)">查看</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      style="margin-top: 12px; justify-content: flex-end"
      layout="prev, pager, next, total"
      :total="total"
      :page-size="pageSize"
      :current-page="currentPage"
      @current-change="onPageChange"
    />

    <el-dialog title="详情" :visible.sync="dialogVisible" width="520px">
      <template v-if="current">
        <el-descriptions :column="1" border align="center">
          <el-descriptions-item label="姓名">{{ current.name }}</el-descriptions-item>
          <el-descriptions-item label="角色">{{ current.role }}</el-descriptions-item>
          <el-descriptions-item label="城市">{{ current.city }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ current.status }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ current.updatedAt }}</el-descriptions-item>
        </el-descriptions>
        <p class="sub-table-title">负责模块</p>
        <el-table :data="current.modules" border size="small" align="center" header-align="center">
          <el-table-column prop="name" label="模块名称" />
          <el-table-column prop="progress" label="完成进度" width="180">
            <template slot-scope="{ row: sub }">
              <el-progress :percentage="sub.progress" :stroke-width="10" />
            </template>
          </el-table-column>
        </el-table>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { fetchEmployees } from '../api/demo'

// 后端不可用时的本地回退数据，保证静态站点仍可演示界面
const FALLBACK_BASE = [
  { id: 1, name: '张健', role: '前端开发', city: '深圳', status: '在职', updatedAt: '2026-12-01' },
  { id: 2, name: '李铭', role: '全栈开发', city: '广州', status: '试用', updatedAt: '2026-11-18' },
  { id: 3, name: '王芳', role: '前端开发', city: '长沙', status: '在职', updatedAt: '2026-11-30' },
  { id: 4, name: '赵磊', role: '后端开发', city: '深圳', status: '休假', updatedAt: '2026-10-25' },
  { id: 5, name: '陈静', role: '前端开发', city: '广州', status: '在职', updatedAt: '2026-12-10' },
  { id: 6, name: '刘伟', role: '全栈开发', city: '深圳', status: '试用', updatedAt: '2026-11-05' },
  { id: 7, name: '周敏', role: '后端开发', city: '长沙', status: '在职', updatedAt: '2026-12-08' },
  { id: 8, name: '黄强', role: '前端开发', city: '深圳', status: '休假', updatedAt: '2026-09-20' }
]

const FALLBACK_MODULES = [
  [{ name: '用户管理', progress: 92 }, { name: '权限配置', progress: 76 }, { name: '报表中心', progress: 64 }],
  [{ name: '订单流程', progress: 81 }, { name: '接口联调', progress: 70 }],
  [{ name: '表单引擎', progress: 88 }, { name: '字典维护', progress: 59 }],
  [{ name: '数据接口', progress: 73 }, { name: '任务调度', progress: 66 }],
  [{ name: '看板页面', progress: 85 }, { name: '图表组件', progress: 72 }],
  [{ name: '流程审批', progress: 79 }, { name: '消息通知', progress: 61 }],
  [{ name: '日志查询', progress: 84 }, { name: '参数配置', progress: 68 }],
  [{ name: '列表页面', progress: 77 }, { name: '上传组件', progress: 55 }]
]

export default {
  name: 'DemoTable',
  data() {
    return {
      rows: [],
      total: 0,
      offline: false,
      loading: false,
      keyword: '',
      status: '',
      currentPage: 1,
      pageSize: 5,
      dialogVisible: false,
      current: null
    }
  },
  computed: {
    filteredRows() {
      return this.rows.filter(row => {
        const matchName = !this.keyword || row.name.includes(this.keyword)
        const matchStatus = !this.status || row.status === this.status
        return matchName && matchStatus
      })
    },
    pagedRows() {
      const start = (this.currentPage - 1) * this.pageSize
      return this.filteredRows.slice(start, start + this.pageSize)
    }
  },
  mounted() {
    this.loadList()
  },
  methods: {
    async loadList() {
      this.loading = true
      try {
        const res = await fetchEmployees({
          keyword: this.keyword,
          status: this.status,
          page: this.currentPage,
          pageSize: this.pageSize
        })
        this.rows = (res.data.list || []).map(emp => ({
          id: emp.Id,
          name: emp.Name,
          role: emp.Role,
          city: emp.City,
          status: emp.Status,
          updatedAt: emp.UpdatedAt,
          modules: (emp.modules || []).map(m => ({ name: m.name, progress: m.progress }))
        }))
        this.total = res.data.total
        this.offline = false
      } catch (e) {
        this.offline = true
        this.rows = FALLBACK_BASE.map((row, i) => ({ ...row, modules: FALLBACK_MODULES[i] }))
        this.total = this.rows.length
      } finally {
        this.loading = false
      }
    },
    onSearch() {
      this.currentPage = 1
      this.loadList()
    },
    onPageChange(page) {
      this.currentPage = page
      if (!this.offline) this.loadList()
    },
    statusType(status) {
      return { 在职: 'success', 试用: 'warning', 休假: 'info' }[status] || 'info'
    },
    openDetail(row) {
      this.current = row
      this.dialogVisible = true
    }
  }
}
</script>
