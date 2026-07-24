import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

export default defineConfig({
  plugins: [uni()],
  build: {
    // 代码分割配置 - 优化首屏加载
    rollupOptions: {
      output: {
        manualChunks: {
          // 将OpenLayers单独打包
          'ol': ['ol'],
          // 将GeoTIFF单独打包
          'geotiff': ['geotiff'],
          // 将uni-id相关模块单独打包
          'uni-id': ['@dcloudio/uni-id-common'],
          // 将vendor库单独打包
          'vendor': [
            '@dcloudio/vite-plugin-uni',
            '@petamoriken/float32-to-bigint64'
          ]
        }
      }
    },
    // 优化chunk大小
    chunkSizeWarningLimit: 1000,
    // 启用CSS代码分割
    cssCodeSplit: true,
    // 启用压缩
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      }
    }
  },
  server: {
    proxy: {
      '/geoserver': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/geoserver/, '/geoserver')
      }
    }
  },
  // 优化依赖预构建
  optimizeDeps: {
    include: ['ol', 'geotiff'],
    exclude: ['@dcloudio/uni-id-pages']
  }
})