import { ref, watch, reactive } from 'vue'
import { getShelters, setShelters, getAlerts, setAlerts } from './db.js'
import alertService from './alertService.js'

// 云服务引入（可选）
let newsService = null
try {
  newsService = require('./newsService.js').default
} catch (error) {
  // 忽略：未配置资讯云服务时使用本地或空数据
}

// 全局共享的响应式数据（单例模块）
const shelters = ref(getShelters())
const alerts = ref(getAlerts())
// 跨页共享：在首页点击避险点后用于地图页导航
const selectedShelter = ref(null)

// 新增：资讯和统计数据
const newsList = ref([])
const hotNews = ref([])
const alertStats = ref({
  total: 0,
  high: 0,
  medium: 0,
  low: 0,
  critical: 0
})

// 数据加载状态
const loading = reactive({
  alerts: false,
  news: false,
  shelters: false
})

// 全局状态管理
const globalState = reactive({
  currentPosition: null,
  isLocationEnabled: false,
  lastUpdateTime: null
})

// 持久化同步：任一页面修改，自动写入"备用数据库"
watch(shelters, (val) => setShelters(val), { deep: true })
watch(alerts, (val) => setAlerts(val), { deep: true })

/**
 * 刷新预警数据（云服务版本）
 */
const refreshAlerts = async (params = {}) => {
  if (!alertService || loading.alerts) return
  
  try {
    loading.alerts = true
    
    // 获取预警列表
    const alertData = await alertService.getAlerts({
      status: 'active',
      limit: 50,
      ...params
    })
    
    // 格式化预警数据
    const formattedAlerts = (alertData.list || []).map(alert => 
      alertService.formatAlertForDisplay(alert)
    )
    
    // 更新本地数据和云端数据
    alerts.value = formattedAlerts
    
    // 获取预警统计
    const stats = await alertService.getAlertStats()
    alertStats.value = stats
    
    globalState.lastUpdateTime = new Date()
    
  } catch (error) {
    console.error('刷新预警数据失败:', error)
    // 保留现有数据，避免清空
  } finally {
    loading.alerts = false
  }
}

/**
 * 刷新资讯数据（云服务版本）
 */
const refreshNews = async (params = {}) => {
  if (!newsService || loading.news) return
  
  try {
    loading.news = true
    
    // 获取资讯列表
    const newsData = await newsService.getNews({
      status: 'published',
      limit: 20,
      ...params
    })
    
    // 格式化资讯数据
    const formattedNews = (newsData.list || []).map(news => 
      newsService.formatNewsForDisplay(news)
    )
    newsList.value = formattedNews
    
    // 获取热门资讯
    const hot = await newsService.getHotNews(5)
    const formattedHotNews = (hot || []).map(news => 
      newsService.formatNewsForDisplay(news)
    )
    hotNews.value = formattedHotNews
    
    globalState.lastUpdateTime = new Date()
    
  } catch (error) {
    console.error('刷新资讯数据失败:', error)
    // 保留现有数据，避免清空
  } finally {
    loading.news = false
  }
}

/**
 * 初始化示例数据（用于开发测试）
 */
const initSampleData = async () => {
  try {
    // 调用云函数初始化示例数据
    const result = await uniCloud.callFunction({
      name: 'data-sync',
      data: {
        action: 'initSampleData'
      }
    })
    
    if (result.result.code === 0) {
      uni.showToast({
        title: '示例数据初始化成功',
        icon: 'success'
      })
      
      // 刷新页面数据
      await Promise.all([
        refreshAlerts(),
        refreshNews()
      ])
    } else {
      throw new Error(result.result.message)
    }
  } catch (error) {
    console.error('初始化示例数据失败:', error)
    uni.showToast({
      title: '初始化示例数据失败',
      icon: 'none'
    })
  }
}

// 原有的便捷操作方法（兼容性保留）
const replaceShelters = (list) => { shelters.value = Array.isArray(list) ? list : [] }
const replaceAlerts = (list) => { alerts.value = Array.isArray(list) ? list : [] }

const updateShelterAt = (index, partial) => {
  if (!shelters.value[index]) return
  shelters.value[index] = { ...shelters.value[index], ...(partial || {}) }
}

const addAlertLocal = (item) => { 
  alerts.value = [item, ...alerts.value]
  
  // 如果有云服务，同时更新统计
  if (alertService && item.level) {
    alertStats.value.total++
    alertStats.value[item.level] = (alertStats.value[item.level] || 0) + 1
  }
}

const removeAlertAt = (index) => {
  if (index < 0 || index >= alerts.value.length) return
  
  const removedAlert = alerts.value[index]
  alerts.value = alerts.value.filter((_, i) => i !== index)
  
  // 如果有云服务，同时更新统计
  if (alertService && removedAlert.level) {
    alertStats.value.total = Math.max(0, alertStats.value.total - 1)
    alertStats.value[removedAlert.level] = Math.max(0, (alertStats.value[removedAlert.level] || 0) - 1)
  }
}

// 选中避险点设置/清空
const setSelectedShelter = (item) => {
  selectedShelter.value = item || null
}

/**
 * 添加新预警（云服务版本）
 */
const addAlert = (alertData) => {
  alerts.value.unshift(alertData)
  alertStats.value.total++
  alertStats.value[alertData.level]++
}

/**
 * 格式化预警数据用于显示（兼容指南要求）
 */
const formatAlertForDisplay = (alert) => {
  const levelMap = {
    'critical': { text: '紧急', class: 'critical' },
    'high': { text: '高风险', class: 'high' },
    'medium': { text: '中风险', class: 'medium' },
    'low': { text: '低风险', class: 'low' }
  }
  
  const typeMap = {
    'earthquake': '地震',
    'landslide': '滑坡',
    'flood': '洪水',
    'typhoon': '台风',
    'fire': '火灾',
    'other': '其他'
  }
  
  return {
    ...alert,
    levelText: levelMap[alert.level]?.text || alert.level,
    levelClass: levelMap[alert.level]?.class || 'low',
    typeText: typeMap[alert.type] || alert.type,
    time: formatTime(alert.create_time),
    status: getStatusText(alert.status)
  }
}

/**
 * 格式化时间
 */
const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) { // 1分钟内
    return '刚刚'
  } else if (diff < 3600000) { // 1小时内
    return `${Math.floor(diff / 60000)}分钟前`
  } else if (diff < 86400000) { // 1天内
    return `${Math.floor(diff / 3600000)}小时前`
  } else {
    return date.toLocaleDateString('zh-CN')
  }
}

/**
 * 获取状态文本
 */
const getStatusText = (status) => {
  const statusMap = {
    'active': '有效',
    'updated': '已更新',
    'cancelled': '已取消',
    'expired': '已过期'
  }
  return statusMap[status] || status
}

/**
 * 获取格式化的最后更新时间
 */
const getLastUpdateTimeText = () => {
  if (!globalState.lastUpdateTime) return '未更新'
  
  const now = new Date()
  const diff = now - globalState.lastUpdateTime
  
  if (diff < 60000) { // 1分钟内
    return '刚刚更新'
  } else if (diff < 3600000) { // 1小时内
    return `${Math.floor(diff / 60000)}分钟前更新`
  } else {
    return globalState.lastUpdateTime.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    }) + '更新'
  }
}

/**
 * 自动刷新数据（定时任务）
 */
let autoRefreshTimer = null

const startAutoRefresh = (interval = 5 * 60 * 1000) => { // 默认5分钟
  stopAutoRefresh() // 清除之前的定时器
  
  if (!alertService) return // 没有云服务时不启动自动刷新
  
  autoRefreshTimer = setInterval(async () => {
    try {
      await Promise.all([
        refreshAlerts(),
        refreshNews()
      ])
    } catch (error) {
      console.error('自动刷新失败:', error)
    }
  }, interval)
}

const stopAutoRefresh = () => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer)
    autoRefreshTimer = null
  }
}

export {
  // 原有接口（兼容性）
  shelters,
  alerts,
  replaceShelters,
  replaceAlerts,
  updateShelterAt,
  addAlertLocal as addAlert, // 重命名以避免冲突
  removeAlertAt,
  selectedShelter,
  setSelectedShelter,
  
  // 新增云服务接口
  newsList,
  hotNews,
  alertStats,
  loading,
  globalState,
  refreshAlerts,
  refreshNews,
  initSampleData,
  getLastUpdateTimeText,
  startAutoRefresh,
  stopAutoRefresh,
  
  // 格式化工具函数（按指南要求）
  formatAlertForDisplay,
  formatTime,
  getStatusText
}