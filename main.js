import App from './App'

// #ifndef VUE3
import Vue from 'vue'
Vue.config.productionTip = false
App.mpType = 'app'
const app = new Vue({
    ...App
})
app.$mount()
// #endif

// #ifdef VUE3
import { createSSRApp } from 'vue'
export function createApp() {
  const app = createSSRApp(App)

  // 性能监测 - 记录关键指标
  // #ifdef H5
  if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
    try {
      // 监测LCP（最大内容绘制）
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        const lastEntry = entries[entries.length - 1]
        console.log('LCP:', lastEntry.renderTime || lastEntry.loadTime)
      })
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] })

      // 监测FID（首次输入延迟）
      const fidObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries()
        entries.forEach((entry) => {
          console.log('FID:', entry.processingDuration)
        })
      })
      fidObserver.observe({ entryTypes: ['first-input'] })
    } catch (e) {
      // 浏览器不支持PerformanceObserver
    }
  }
  // #endif

  // 全局错误处理 - 捕获浏览器扩展等引起的异步错误
  // #ifdef H5
  if (typeof window !== 'undefined') {
    window.addEventListener('unhandledrejection', event => {
      // 忽略浏览器扩展引起的异步监听器错误
      if (event.reason && event.reason.message &&
          event.reason.message.includes('message channel closed')) {
        event.preventDefault()
        return
      }
      // 其他错误可以在这里处理或上报
    })

    window.addEventListener('error', event => {
      // 忽略一些非关键的错误
      if (event.message && event.message.includes('message channel closed')) {
        event.preventDefault()
        return
      }
    })
  }
  // #endif

  // 全局混入：在每个页面 onShow 时广播当前路由，供自定义 TabBar 同步状态
  app.mixin({
    onShow() {
      try {
        // 获取当前路由路径
        const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
        let currentRoutePath = ''
        if (Array.isArray(pages) && pages.length > 0) {
          const currentPage = pages[pages.length - 1]
          currentRoutePath = '/' + (currentPage.route || '').replace(/^\/*/, '')
        }

        // 仅在 tabBar 页面隐藏原生 tabBar，避免 H5 的 not TabBar page 报错
        const tabBarPages = new Set([
          '/pages/index/index',
          '/pages/map/map',
          '/pages/news/news',
          '/pages/help/help',
          '/pages/profile/profile',
        ])
        const isTabBarPage = currentRoutePath && tabBarPages.has(currentRoutePath)
        if (isTabBarPage && typeof uni !== 'undefined' && uni.hideTabBar) {
          const ret = uni.hideTabBar({ animation: false, success() {}, fail() {} })
          if (ret && typeof ret.catch === 'function') {
            ret.catch(() => {})
          }
        }

        if (currentRoutePath) {
          uni.$emit('route-changed', currentRoutePath)
        }
      } catch (error) {
        // 忽略非运行时环境下的异常（如 SSR）
      }
    },
  });

  return {
    app
  }
}
// #endif