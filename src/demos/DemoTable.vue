<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>公共表格 + 搜索 + 增删改 + 详情弹窗</h4>
        <p class="demo-desc">搜索栏、表格、分页、展开行与详情弹窗封装为可复用结构：表头与内容居中，展开行内嵌二级子表；姓名支持输入联想或下拉选择，行内可新增、编辑、删除，人员数据经 Node.js（Express）接口读写 PostgreSQL，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">Element UI</el-tag>
        <el-tag size="small">表格封装</el-tag>
        <el-tag size="small">增删改查</el-tag>
        <el-tag size="small">二级子表</el-tag>
      </div>
    </div>

    <div class="demo-toolbar">
      <el-autocomplete
        v-model="keyword"
        :fetch-suggestions="querySearch"
        placeholder="输入或选择姓名"
        clearable
        style="width: 200px"
        @select="onSearch"
        @clear="onSearch"
        @keyup.enter.native="onSearch"
      />
      <el-select v-model="status" placeholder="状态" clearable style="width: 140px" @change="onSearch">
        <el-option label="在职" value="在职" />
        <el-option label="试用" value="试用" />
        <el-option label="休假" value="休假" />
      </el-select>
      <el-button type="primary" size="small" @click="onSearch">查询</el-button>
      <el-button size="small" @click="onResetSearch">重置</el-button>
      <el-button type="success" size="small" icon="el-icon-plus" @click="openCreate">新增人员</el-button>
      <el-tag v-if="offline" type="info" size="small">本地演示数据（改动未入库）</el-tag>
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
      <el-table-column label="操作" width="200">
        <template slot-scope="{ row }">
          <el-button type="text" @click="openDetail(row)">查看</el-button>
          <el-button type="text" @click="openEdit(row)">编辑</el-button>
          <el-button type="text" class="danger-text" @click="handleDelete(row)">删除</el-button>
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

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog :title="formTitle" :visible.sync="formDialogVisible" width="480px" :close-on-click-modal="false">
      <el-form ref="personForm" :model="form" :rules="formRules" label-width="80px">
        <el-form-item label="姓名" prop="name">
          <el-autocomplete
            v-model="form.name"
            :fetch-suggestions="querySearch"
            placeholder="可输入或选择已有姓名"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="前端开发" value="前端开发" />
            <el-option label="后端开发" value="后端开发" />
            <el-option label="全栈开发" value="全栈开发" />
          </el-select>
        </el-form-item>
        <el-form-item label="城市" prop="city">
          <el-select v-model="form.city" placeholder="请选择城市" style="width: 100%" allow-create filterable>
            <el-option label="深圳" value="深圳" />
            <el-option label="广州" value="广州" />
            <el-option label="长沙" value="长沙" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="在职" value="在职" />
            <el-option label="试用" value="试用" />
            <el-option label="休假" value="休假" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="formDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">确定</el-button>
      </div>
    </el-dialog>

    <!-- 详情弹窗 -->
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
import {
  fetchEmployees,
  fetchEmployeeNames,
  createEmployee,
  updateEmployee,
  deleteEmployee
} from '../api/demo'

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

function today() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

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
      nameOptions: [],
      dialogVisible: false,
      current: null,
      formDialogVisible: false,
      formTitle: '新增人员',
      saving: false,
      form: this.emptyForm(),
      formRules: {
        name: [{ required: true, message: '请输入姓名', trigger: ['blur', 'change'] }],
        role: [{ required: true, message: '请选择角色', trigger: 'change' }],
        city: [{ required: true, message: '请选择城市', trigger: 'change' }],
        status: [{ required: true, message: '请选择状态', trigger: 'change' }]
      }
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
    this.loadNames()
    this.loadList()
  },
  methods: {
    emptyForm() {
      return { id: null, name: '', role: '', city: '', status: '在职' }
    },
    async loadNames() {
      try {
        const res = await fetchEmployeeNames()
        this.nameOptions = (res.data || []).filter(Boolean)
      } catch (e) {
        this.nameOptions = FALLBACK_BASE.map(r => r.name)
      }
    },
    // el-autocomplete 联想：无输入时给全部，输入时做包含匹配
    querySearch(queryString, cb) {
      const q = (queryString || '').trim()
      const list = q ? this.nameOptions.filter(n => n.includes(q)) : this.nameOptions.slice()
      cb(list.map(name => ({ value: name })))
    },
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
    onResetSearch() {
      this.keyword = ''
      this.status = ''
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
    },
    openCreate() {
      this.formTitle = '新增人员'
      this.form = this.emptyForm()
      this.formDialogVisible = true
      this.$nextTick(() => this.$refs.personForm && this.$refs.personForm.clearValidate())
    },
    openEdit(row) {
      this.formTitle = '编辑人员'
      this.form = {
        id: row.id,
        name: row.name,
        role: row.role,
        city: row.city,
        status: row.status
      }
      this.formDialogVisible = true
      this.$nextTick(() => this.$refs.personForm && this.$refs.personForm.clearValidate())
    },
    async handleSave() {
      this.$refs.personForm.validate(async valid => {
        if (!valid) return
        this.saving = true
        const payload = {
          name: this.form.name.trim(),
          role: this.form.role,
          city: this.form.city,
          status: this.form.status
        }
        try {
          if (this.form.id) {
            await updateEmployee(this.form.id, payload)
            this.$message.success('修改成功')
          } else {
            await createEmployee(payload)
            this.$message.success('新增成功')
          }
          this.formDialogVisible = false
          await this.loadNames()
          await this.loadList()
        } catch (e) {
          // 后端不可用的本地演示兜底：仅更新内存，不入库
          if (this.offline) {
            if (this.form.id) {
              const idx = this.rows.findIndex(r => r.id === this.form.id)
              if (idx > -1) this.$set(this.rows, idx, { ...this.rows[idx], ...payload, updatedAt: today() })
            } else {
              const nextId = Math.max(0, ...this.rows.map(r => r.id)) + 1
              this.rows.push({ id: nextId, ...payload, updatedAt: today(), modules: [] })
              this.total = this.rows.length
            }
            this.formDialogVisible = false
            this.$message.warning('后端未连接，已在本地演示数据中更新（未入库）')
          } else {
            this.$message.error(e.message || '保存失败')
          }
        } finally {
          this.saving = false
        }
      })
    },
    handleDelete(row) {
      this.$confirm(`确定删除人员「${row.name}」吗？其负责模块将一并删除。`, '删除确认', {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      }).then(async () => {
        try {
          await deleteEmployee(row.id)
          this.$message.success('删除成功')
          // 若当前页删空且不是第一页，回退一页
          const maxPage = Math.max(1, Math.ceil((this.total - 1) / this.pageSize))
          if (this.currentPage > maxPage) this.currentPage = maxPage
          await this.loadNames()
          await this.loadList()
        } catch (e) {
          if (this.offline) {
            this.rows = this.rows.filter(r => r.id !== row.id)
            this.total = this.rows.length
            this.$message.warning('后端未连接，已在本地演示数据中删除（未入库）')
          } else {
            this.$message.error(e.message || '删除失败')
          }
        }
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.danger-text {
  color: #f56c6c;
}
</style>
