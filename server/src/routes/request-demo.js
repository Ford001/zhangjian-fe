const express = require('express')
const router = express.Router()

// 请求封装演示：由后端按场景返回成功 / 服务异常 / 登录失效，
// 前端经统一 Axios 实例与拦截器处理，用于演示真实的拦截与错误兜底流程
router.get('/', (req, res) => {
  const type = req.query.case || 'success'
  if (type === 'fail') {
    return res.status(500).json({ code: 500, message: '服务异常（演示场景）', traceId: 'demo-trace-5001' })
  }
  if (type === 'unauthorized') {
    return res.status(401).json({ code: 401, message: '登录态失效，请重新登录（演示场景）' })
  }
  res.json({
    code: 200,
    message: 'ok',
    data: { list: [{ id: 1, name: '示例数据 A' }, { id: 2, name: '示例数据 B' }], total: 2 }
  })
})

module.exports = router
