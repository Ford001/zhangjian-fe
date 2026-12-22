const express = require('express')
const router = express.Router()
const { query } = require('../db')

const ROLES = ['销售', '主管', '审批人']
const ACTIONS = ['查看', '编辑', '审批']

// 读取按钮级权限矩阵
async function readMatrix() {
  const rows = await query('SELECT role_name AS "RoleName", action_name AS "ActionName", allowed AS "Allowed" FROM perm_action')
  const matrix = {}
  ROLES.forEach(role => {
    matrix[role] = {}
    ACTIONS.forEach(action => { matrix[role][action] = false })
  })
  rows.forEach(r => {
    if (matrix[r.RoleName] && r.ActionName in matrix[r.RoleName]) {
      matrix[r.RoleName][r.ActionName] = !!r.Allowed
    }
  })
  return matrix
}

// 读取角色-菜单映射
async function readRoleMenus() {
  const rows = await query('SELECT role_name AS "RoleName", menu_key AS "MenuKey" FROM perm_menu ORDER BY id')
  const roleMenus = {}
  ROLES.forEach(role => { roleMenus[role] = [] })
  rows.forEach(r => {
    if (roleMenus[r.RoleName]) roleMenus[r.RoleName].push(r.MenuKey)
  })
  return roleMenus
}

// 权限聚合：按钮矩阵 + 角色菜单
router.get('/', async (req, res) => {
  try {
    const matrix = await readMatrix()
    const roleMenus = await readRoleMenus()
    res.json({ code: 200, message: 'ok', data: { roles: ROLES, actions: ACTIONS, matrix, roleMenus } })
  } catch (err) {
    console.error('[permissions.list]', err.message)
    res.status(500).json({ code: 500, message: '查询权限数据失败' })
  }
})

// 保存按钮级矩阵
router.put('/action', async (req, res) => {
  try {
    const matrix = (req.body || {}).matrix || {}
    await query('DELETE FROM perm_action')
    for (const role of ROLES) {
      for (const action of ACTIONS) {
        const allowed = !!(matrix[role] && matrix[role][action])
        await query(
          'INSERT INTO perm_action (role_name, action_name, allowed) VALUES ($1,$2,$3)',
          [role, action, allowed]
        )
      }
    }
    res.json({ code: 200, message: '权限矩阵已保存' })
  } catch (err) {
    console.error('[permissions.action]', err.message)
    res.status(500).json({ code: 500, message: '保存权限矩阵失败' })
  }
})

// 保存角色-菜单映射
router.put('/menu', async (req, res) => {
  try {
    const roleMenus = (req.body || {}).roleMenus || {}
    await query('DELETE FROM perm_menu')
    for (const role of ROLES) {
      const keys = Array.isArray(roleMenus[role]) ? roleMenus[role] : []
      for (const key of keys) {
        await query(
          'INSERT INTO perm_menu (role_name, menu_key) VALUES ($1,$2)',
          [role, String(key)]
        )
      }
    }
    res.json({ code: 200, message: '菜单权限已保存' })
  } catch (err) {
    console.error('[permissions.menu]', err.message)
    res.status(500).json({ code: 500, message: '保存菜单权限失败' })
  }
})

module.exports = router
