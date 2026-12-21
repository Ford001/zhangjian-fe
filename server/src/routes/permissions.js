const express = require('express')
const router = express.Router()
const { sql, poolPromise } = require('../db')

const ROLES = ['销售', '主管', '审批人']
const ACTIONS = ['查看', '编辑', '审批']

// 读取按钮级权限矩阵
async function readMatrix(pool) {
  const rows = (await pool.request().query('SELECT RoleName, ActionName, Allowed FROM dbo.PermAction')).recordset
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
async function readRoleMenus(pool) {
  const rows = (await pool.request().query('SELECT RoleName, MenuKey FROM dbo.PermMenu ORDER BY Id')).recordset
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
    const pool = await poolPromise
    const matrix = await readMatrix(pool)
    const roleMenus = await readRoleMenus(pool)
    res.json({ code: 200, message: 'ok', data: { roles: ROLES, actions: ACTIONS, matrix, roleMenus } })
  } catch (err) {
    console.error('[permissions.list]', err.message)
    res.status(500).json({ code: 500, message: '查询权限数据失败' })
  }
})

// 保存按钮级矩阵
router.put('/action', async (req, res) => {
  try {
    const pool = await poolPromise
    const matrix = (req.body || {}).matrix || {}
    await pool.request().query('DELETE FROM dbo.PermAction')
    for (const role of ROLES) {
      for (const action of ACTIONS) {
        const allowed = !!(matrix[role] && matrix[role][action])
        await pool.request()
          .input('RoleName', sql.NVarChar(20), role)
          .input('ActionName', sql.NVarChar(20), action)
          .input('Allowed', sql.Bit, allowed ? 1 : 0)
          .query('INSERT INTO dbo.PermAction (RoleName, ActionName, Allowed) VALUES (@RoleName,@ActionName,@Allowed)')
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
    const pool = await poolPromise
    const roleMenus = (req.body || {}).roleMenus || {}
    await pool.request().query('DELETE FROM dbo.PermMenu')
    for (const role of ROLES) {
      const keys = Array.isArray(roleMenus[role]) ? roleMenus[role] : []
      for (const key of keys) {
        await pool.request()
          .input('RoleName', sql.NVarChar(20), role)
          .input('MenuKey', sql.NVarChar(30), String(key))
          .query('INSERT INTO dbo.PermMenu (RoleName, MenuKey) VALUES (@RoleName,@MenuKey)')
      }
    }
    res.json({ code: 200, message: '菜单权限已保存' })
  } catch (err) {
    console.error('[permissions.menu]', err.message)
    res.status(500).json({ code: 500, message: '保存菜单权限失败' })
  }
})

module.exports = router
