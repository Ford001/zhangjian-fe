import request from '../utils/request'

// 人员列表（搜索 + 分页）
export function fetchEmployees(params) {
  return request.get('/employees', { params })
}

// 人员详情
export function fetchEmployee(id) {
  return request.get(`/employees/${id}`)
}

// 姓名联想列表（去重）
export function fetchEmployeeNames() {
  return request.get('/employees/names')
}

// 新增人员
export function createEmployee(data) {
  return request.post('/employees', data)
}

// 修改人员
export function updateEmployee(id, data) {
  return request.put(`/employees/${id}`, data)
}

// 删除人员
export function deleteEmployee(id) {
  return request.delete(`/employees/${id}`)
}

// 表单记录：回查最近提交
export function fetchSubmissions() {
  return request.get('/submissions')
}

// 表单提交入库
export function createSubmission(data) {
  return request.post('/submissions', data)
}

// 标签列表
export function fetchTags() {
  return request.get('/tags')
}

// 新增标签
export function createTag(name) {
  return request.post('/tags', { name })
}

// 删除标签
export function deleteTag(id) {
  return request.delete(`/tags/${id}`)
}

// 图表聚合统计
export function fetchStats(dimension) {
  return request.get('/stats', { params: { dimension } })
}

// 权限：按钮矩阵 + 角色菜单
export function fetchPermissions() {
  return request.get('/permissions')
}
export function savePermAction(matrix) {
  return request.put('/permissions/action', { matrix })
}
export function savePermMenu(roleMenus) {
  return request.put('/permissions/menu', { roleMenus })
}

// 上传记录
export function fetchUploads() {
  return request.get('/uploads')
}
export function createUpload(data) {
  return request.post('/uploads', data)
}

// 地图区域
export function fetchMapRegions() {
  return request.get('/map-regions')
}
export function createMapRegion(data) {
  return request.post('/map-regions', data)
}
export function deleteMapRegion(id) {
  return request.delete(`/map-regions/${id}`)
}

// 全局状态：计数器 + 待办
export function fetchState() {
  return request.get('/state')
}
export function createTodo(data) {
  return request.post('/state/todos', data)
}
export function updateTodo(id, data) {
  return request.put(`/state/todos/${id}`, data)
}
export function deleteTodo(id) {
  return request.delete(`/state/todos/${id}`)
}
export function saveCounter(count) {
  return request.put('/state/counter', { count })
}

// 请求封装演示（success / fail / unauthorized）
export function requestDemo(caseType) {
  return request.get('/request-demo', { params: { case: caseType } })
}
