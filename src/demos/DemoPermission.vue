<template>
  <div class="demo-block">
    <div class="demo-head">
      <div>
        <h4>角色权限演示</h4>
        <p class="demo-desc">分「操作权限（按钮级）」与「菜单权限（角色级）」两层：按钮矩阵控制可见操作，菜单树控制角色可见页面；勾选结果经 Node.js（Express）接口保存到 PostgreSQL 数据库，后端未启动时回退本地演示数据。</p>
      </div>
      <div class="demo-tags">
        <el-tag size="small">权限设计</el-tag>
        <el-tag size="small">角色矩阵</el-tag>
        <el-tag size="small">菜单鉴权</el-tag>
        <el-tag v-if="offline" type="info" size="small">本地演示数据</el-tag>
      </div>
    </div>

    <el-tabs v-model="tab">
      <!-- 操作权限（按钮级） -->
      <el-tab-pane label="操作权限（按钮级）" name="action">
        <div class="demo-toolbar">
          <el-button size="small" @click="resetMatrix">重置为默认</el-button>
        </div>

        <el-table :data="actions" border align="center" header-align="center" style="width: 100%">
          <el-table-column prop="name" label="操作 / 角色" width="140" />
          <el-table-column v-for="role in roles" :key="role" :label="role">
            <template slot-scope="{ row }">
              <el-checkbox v-model="matrix[role][row.name]" @change="persistAction" />
            </template>
          </el-table-column>
        </el-table>

        <div class="perm-summary">
          <div v-for="role in roles" :key="role" class="perm-card">
            <p class="perm-role">{{ role }}</p>
            <el-tag v-if="allowed(role).length" v-for="item in allowed(role)" :key="item" size="small" type="success" style="margin: 2px">
              {{ item }}
            </el-tag>
            <el-tag v-if="!allowed(role).length" size="small" type="info">暂无权限</el-tag>
          </div>
        </div>
      </el-tab-pane>

      <!-- 菜单权限（角色级） -->
      <el-tab-pane label="菜单权限（角色级）" name="menu">
        <div class="demo-toolbar">
          <span class="perm-role">选择角色：</span>
          <el-radio-group v-model="currentRole" @change="onRoleChange">
            <el-radio-button v-for="role in roles" :key="role" :label="role">{{ role }}</el-radio-button>
          </el-radio-group>
        </div>

        <div class="perm-menu-grid">
          <div class="map-info-card">
            <h5>菜单权限树（勾选可见菜单）</h5>
            <el-tree
              ref="menuTree"
              :data="menuTree"
              show-checkbox
              node-key="id"
              default-expand-all
              @check="onMenuCheck"
            />
          </div>
          <div class="map-info-card">
            <h5>「{{ currentRole }}」可见菜单</h5>
            <el-tag v-if="visibleMenus.length" v-for="item in visibleMenus" :key="item" size="small" type="success" style="margin: 2px">
              {{ item }}
            </el-tag>
            <el-tag v-if="!visibleMenus.length" size="small" type="info">暂无菜单权限</el-tag>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import { fetchPermissions, savePermAction, savePermMenu } from '../api/demo'

const DEFAULT_MATRIX = {
  销售: { 查看: true, 编辑: true, 审批: false },
  主管: { 查看: true, 编辑: true, 审批: true },
  审批人: { 查看: true, 编辑: false, 审批: true }
}

const MENU_TREE = [
  { id: 'dashboard', label: '工作台' },
  {
    id: 'order',
    label: '订单管理',
    children: [
      { id: 'order-list', label: '订单列表' },
      { id: 'order-detail', label: '订单详情' },
      { id: 'order-approve', label: '订单审批' }
    ]
  },
  {
    id: 'report',
    label: '报表中心',
    children: [
      { id: 'report-list', label: '报表查询' },
      { id: 'report-export', label: '导出报表' }
    ]
  },
  {
    id: 'system',
    label: '系统设置',
    children: [
      { id: 'system-user', label: '用户管理' },
      { id: 'system-role', label: '角色权限' }
    ]
  }
]

const DEFAULT_ROLE_MENUS = {
  销售: ['dashboard', 'order-list'],
  主管: ['dashboard', 'order-list', 'order-detail', 'report-list'],
  审批人: ['dashboard', 'order-list', 'order-approve', 'report-list', 'report-export']
}

export default {
  name: 'DemoPermission',
  data() {
    return {
      tab: 'action',
      roles: ['销售', '主管', '审批人'],
      actions: [{ name: '查看' }, { name: '编辑' }, { name: '审批' }],
      matrix: JSON.parse(JSON.stringify(DEFAULT_MATRIX)),
      currentRole: '销售',
      menuTree: MENU_TREE,
      roleMenus: JSON.parse(JSON.stringify(DEFAULT_ROLE_MENUS)),
      offline: false,
      loading: false
    }
  },
  computed: {
    labelMap() {
      const map = {}
      const walk = nodes => {
        nodes.forEach(n => {
          map[n.id] = n.label
          if (n.children) walk(n.children)
        })
      }
      walk(this.menuTree)
      return map
    },
    visibleMenus() {
      return (this.roleMenus[this.currentRole] || []).map(k => this.labelMap[k]).filter(Boolean)
    }
  },
  mounted() {
    this.loadPermissions()
    this.$nextTick(() => {
      this.$refs.menuTree.setCheckedKeys(this.roleMenus[this.currentRole])
    })
  },
  methods: {
    async loadPermissions() {
      this.loading = true
      try {
        const res = await fetchPermissions()
        const d = res.data
        this.roles = d.roles || this.roles
        this.actions = (d.actions || []).map(name => ({ name }))
        this.matrix = d.matrix || this.matrix
        this.roleMenus = d.roleMenus || this.roleMenus
        this.offline = false
        this.$nextTick(() => {
          this.$refs.menuTree.setCheckedKeys(this.roleMenus[this.currentRole])
        })
      } catch (e) {
        this.offline = true
        this.matrix = JSON.parse(JSON.stringify(DEFAULT_MATRIX))
        this.roleMenus = JSON.parse(JSON.stringify(DEFAULT_ROLE_MENUS))
      } finally {
        this.loading = false
      }
    },
    allowed(role) {
      return this.actions.map(a => a.name).filter(action => this.matrix[role][action])
    },
    async persistAction() {
      if (this.offline) return
      try {
        await savePermAction(this.matrix)
      } catch (e) {
        this.offline = true
      }
    },
    async persistMenu() {
      if (this.offline) return
      try {
        await savePermMenu(this.roleMenus)
      } catch (e) {
        this.offline = true
      }
    },
    resetMatrix() {
      this.matrix = JSON.parse(JSON.stringify(DEFAULT_MATRIX))
      this.persistAction()
    },
    onRoleChange() {
      this.$nextTick(() => {
        this.$refs.menuTree.setCheckedKeys(this.roleMenus[this.currentRole])
      })
    },
    onMenuCheck() {
      const tree = this.$refs.menuTree
      const keys = [...tree.getCheckedKeys(), ...tree.getHalfCheckedKeys()]
      this.$set(this.roleMenus, this.currentRole, keys)
      this.persistMenu()
    }
  }
}
</script>
