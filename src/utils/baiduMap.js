// 百度地图 JavaScript API 按需加载。
// AK（应用密钥）优先级：构建期环境变量 VUE_APP_BAIDU_AK -> 页面本地输入保存的 localStorage。
// 注意：浏览器端 JS API 的 AK 天然会出现在前端代码/请求中，不能当作服务端密钥；
// 必须在百度地图开放平台为该 AK 配置 Referer 白名单（线上域名 + 本地 localhost）。

let loadPromise = null

export function getBaiduAk() {
  const buildAk = (process.env.VUE_APP_BAIDU_AK || '').trim()
  if (buildAk) return buildAk
  try {
    return (localStorage.getItem('baidu_ak') || '').trim()
  } catch (e) {
    return ''
  }
}

export function saveBaiduAk(ak) {
  try {
    localStorage.setItem('baidu_ak', (ak || '').trim())
  } catch (e) {
    /* 隐私模式等场景忽略 */
  }
}

export function loadBaiduMap() {
  const ak = getBaiduAk()
  if (!ak) return Promise.reject(new Error('NO_AK'))

  if (window.BMap && window.BMap.Map) return Promise.resolve(window.BMap)
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.type = 'text/javascript'
    script.async = true
    script.src = `https://api.map.baidu.com/api?v=3.0&ak=${encodeURIComponent(ak)}&callback=__baiduMapReady`

    const timer = setTimeout(() => {
      loadPromise = null
      reject(new Error('MAP_TIMEOUT'))
    }, 15000)

    window.__baiduMapReady = () => {
      clearTimeout(timer)
      if (window.BMap && window.BMap.Map) {
        resolve(window.BMap)
      } else {
        loadPromise = null
        reject(new Error('MAP_INVALID'))
      }
    }
    script.onerror = () => {
      clearTimeout(timer)
      loadPromise = null
      reject(new Error('MAP_LOAD_FAIL'))
    }
    document.head.appendChild(script)
  })

  return loadPromise
}
