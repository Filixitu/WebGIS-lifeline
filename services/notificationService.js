/**
 * 消息通知服务 - 避险通知功能
 * 负责：安全状态监测、距离判定、通知生成与存储
 */
import { ref, reactive } from 'vue'

// ========== 通知状态（全局单例）==========
export const notifications = ref([])    // 所有通知列表
export const unreadCount = ref(0)       // 未读消息数量
export const dangerAlerts = ref([])     // 当前危险预警列表（用于弹窗）

// 本地存储键名
const STORAGE_KEY = 'lifeline_notifications'
const MAX_NOTIFICATIONS = 50 // 最多保存50条历史

// ========== 灾害等级配置 ==========
export const LEVEL_CONFIG = {
  critical: {
    text: '紧急',
    color: '#d32f2f',
    bgColor: '#ffeaea',
    borderColor: '#f44336',
    headerBg: '#d32f2f',
    headerText: '#ffffff',
    icon: '🚨',
    priority: 4
  },
  high: {
    text: '高风险',
    color: '#e64a19',
    bgColor: '#fff3e0',
    borderColor: '#ff5722',
    headerBg: '#e64a19',
    headerText: '#ffffff',
    icon: '⚠️',
    priority: 3
  },
  medium: {
    text: '中风险',
    color: '#f57c00',
    bgColor: '#fffde7',
    borderColor: '#ffc107',
    headerBg: '#f57c00',
    headerText: '#ffffff',
    icon: '⚠️',
    priority: 2
  },
  low: {
    text: '低风险',
    color: '#388e3c',
    bgColor: '#f1f8e9',
    borderColor: '#8bc34a',
    headerBg: '#388e3c',
    headerText: '#ffffff',
    icon: '📢',
    priority: 1
  }
}

// ========== 距离范围配置 ==========
export const DISTANCE_CONFIG = {
  critical_range: 1000,   // 1km - 极危险
  high_range: 5000,        // 5km - 高危
  normal_range: 10000      // 10km - 警示
}

/**
 * 计算两点间距离（米）
 * @param {Number} lat1 
 * @param {Number} lng1 
 * @param {Number} lat2 
 * @param {Number} lng2 
 */
export function calcDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return Math.round(6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

/**
 * 根据灾害等级+距离，判定通知危险级别
 */
export function determineDangerLevel(alertLevel, distanceM) {
  const priority = LEVEL_CONFIG[alertLevel]?.priority || 1
  // critical/high + 1km 内 => critical通知
  if (distanceM <= DISTANCE_CONFIG.critical_range && priority >= 3) return 'critical'
  if (distanceM <= DISTANCE_CONFIG.critical_range) return 'high'
  if (distanceM <= DISTANCE_CONFIG.high_range && priority >= 3) return 'high'
  if (distanceM <= DISTANCE_CONFIG.high_range) return 'medium'
  return 'low'
}

/**
 * 从本地存储加载通知历史
 */
export function loadNotifications() {
  try {
    const saved = uni.getStorageSync(STORAGE_KEY)
    if (saved && Array.isArray(saved)) {
      notifications.value = saved
      unreadCount.value = saved.filter(n => !n.read).length
    }
  } catch (e) {
    console.warn('加载通知历史失败:', e)
  }
}

/**
 * 保存通知到本地存储
 */
function saveNotifications() {
  try {
    const toSave = notifications.value.slice(0, MAX_NOTIFICATIONS)
    uni.setStorageSync(STORAGE_KEY, toSave)
  } catch (e) {
    console.warn('保存通知失败:', e)
  }
}

/**
 * 添加通知
 */
export function addNotification(notif) {
  const newNotif = {
    id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    read: false,
    timestamp: new Date().toISOString(),
    ...notif
  }
  notifications.value.unshift(newNotif)
  // 超过最大数量，截断
  if (notifications.value.length > MAX_NOTIFICATIONS) {
    notifications.value = notifications.value.slice(0, MAX_NOTIFICATIONS)
  }
  unreadCount.value++
  saveNotifications()
  return newNotif
}

/**
 * 标记通知为已读
 */
export function markAsRead(id) {
  const notif = notifications.value.find(n => n.id === id)
  if (notif && !notif.read) {
    notif.read = true
    unreadCount.value = Math.max(0, unreadCount.value - 1)
    saveNotifications()
  }
}

/**
 * 全部标记已读
 */
export function markAllAsRead() {
  notifications.value.forEach(n => { n.read = true })
  unreadCount.value = 0
  saveNotifications()
}

/**
 * 清空所有通知
 */
export function clearAllNotifications() {
  notifications.value = []
  unreadCount.value = 0
  try { uni.removeStorageSync(STORAGE_KEY) } catch (e) {}
}

/**
 * 检查用户安全状态
 * @param {Object} userLoc { lat, lng }
 * @param {Array} alertList 预警列表（已格式化）
 * @param {Array} shelterList 避险点列表
 * @returns {Array} 需要弹出通知的危险预警列表
 */
export function checkSafetyStatus(userLoc, alertList, shelterList) {
  if (!userLoc || !alertList?.length) return []

  const triggeredAlerts = []

  alertList.forEach(alert => {
    let alertLat = null, alertLng = null

    // 解析坐标
    if (alert.region?.coordinates?.lat && alert.region?.coordinates?.lng) {
      alertLat = alert.region.coordinates.lat
      alertLng = alert.region.coordinates.lng
    } else if (alert.coordinates?.lat && alert.coordinates?.lng) {
      alertLat = alert.coordinates.lat
      alertLng = alert.coordinates.lng
    }

    if (!alertLat || !alertLng) return

    const dist = calcDistance(userLoc.lat, userLoc.lng, alertLat, alertLng)

    // 仅处理10km以内的有效灾害点
    if (dist > DISTANCE_CONFIG.normal_range) return

    const dangerLevel = determineDangerLevel(alert.level, dist)
    const distText = dist < 1000 ? `${dist}米` : `${(dist / 1000).toFixed(1)}公里`

    // 找最近避险点
    let nearestShelter = null
    let nearestDist = Infinity
    if (shelterList?.length) {
      shelterList.forEach(s => {
        const sLat = s.location?.lat || s.coordinates?.lat
        const sLng = s.location?.lng || s.coordinates?.lng
        if (!sLat || !sLng) return
        const sd = calcDistance(userLoc.lat, userLoc.lng, sLat, sLng)
        if (sd < nearestDist) { nearestDist = sd; nearestShelter = s }
      })
    }

    triggeredAlerts.push({
      alert,
      distance: dist,
      distText,
      dangerLevel,
      nearestShelter,
      nearestShelterDist: nearestDist < Infinity ? nearestDist : null
    })
  })

  // 按危险程度+距离排序
  triggeredAlerts.sort((a, b) => {
    const pa = LEVEL_CONFIG[a.dangerLevel]?.priority || 0
    const pb = LEVEL_CONFIG[b.dangerLevel]?.priority || 0
    if (pa !== pb) return pb - pa
    return a.distance - b.distance
  })

  return triggeredAlerts
}

export default {
  notifications,
  unreadCount,
  dangerAlerts,
  LEVEL_CONFIG,
  DISTANCE_CONFIG,
  calcDistance,
  determineDangerLevel,
  loadNotifications,
  addNotification,
  markAsRead,
  markAllAsRead,
  clearAllNotifications,
  checkSafetyStatus
}
