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