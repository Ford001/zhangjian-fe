module.exports = {
  publicPath: '/',
  outputDir: 'dist',
  assetsDir: 'assets',
  productionSourceMap: false,
  devServer: {
    port: 8080,
    open: false,
    historyApiFallback: true,
    proxy: {
      // 本地开发：前端 /api 转发到 Node 后端 3000 端口
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
}
