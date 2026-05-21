// 预警信息服务
import { locateWithFallback } from './location.js'

class AlertService {
  constructor() {
    this.alertObj = uniCloud.importObject('alert-service')
    this.locationCache = null // 位置缓存
    this.locationCacheTime = 0 // 位置缓存时间
    this.alertsCache = null // 预警数据缓存
    this.alertsCacheTime = 0 // 预警数据缓存时间

    // 调用去重与熔断保护
    this.pendingNearbyPromise = null
    this.pendingNearbyKey = ''
    this.pendingAlertsPromise = null
    this.lastFailureTime = 0
    this.failureCount = 0
    this.failFastWindow = 60 * 1000 // 连续失败后1分钟内快速失败，避免打爆云函数
  }

  /**
   * 获取预警列表
   * @param {Object} params 查询参数
   * @returns {Object} 预警列表数据
   */
  async getAlerts(params = {}) {
    // 避免并发重复请求
    if (this.pendingAlertsPromise) {
      return this.pendingAlertsPromise
    }

    this.pendingAlertsPromise = (async () => {
      try {
        const result = await this.alertObj.getAlerts(params)
        this._recordCallSuccess()
        if (result.code === 0) {
          return result.data
        } else {
          throw new Error(result.message)
        }
      } catch (error) {
        this._recordCallFailure(error)
        console.error('获取预警信息失败:', error)
        uni.showToast({
          title: '获取预警信息失败',
          icon: 'none'
        })
        throw error
      } finally {
        this.pendingAlertsPromise = null
      }
    })()

    return this.pendingAlertsPromise
  }

  /**
   * 获取附近的预警信息（基于用户位置）
   * @param {Object} options 查询选项
   * @param {Number} options.radius 范围半径（米），默认50000（50km）
   * @param {String} options.level 预警等级过滤（可选）
   * @param {String} options.type 灾害类型过滤（可选）
   * @param {Number} options.page 页码，默认1
   * @param {Number} options.limit 每页数量，默认20
   * @param {Boolean} options.useCache 是否使用缓存，默认true
   * @returns {Object} 预警列表数据（包含距离信息）
   */
  async getNearbyAlerts(options = {}) {
    const {
      radius = 50000,
      level,
      type,
      page = 1,
      limit = 20,
      useCache = true
    } = options

    const now = Date.now()
    const requestKey = JSON.stringify({ radius, level: level || '', type: type || '', page, limit, useCache })

    // 熔断：连续失败时短时间快速失败，避免继续压垮云函数
    if (this._shouldFailFast()) {
      throw new Error('服务繁忙，请稍后再试')
    }

    // 相同参数并发去重
    if (this.pendingNearbyPromise && this.pendingNearbyKey === requestKey) {
      return this.pendingNearbyPromise
    }

    this.pendingNearbyKey = requestKey
    this.pendingNearbyPromise = (async () => {
      try {
        // 检查缓存（3分钟内有效）
        if (useCache && this.alertsCache && (now - this.alertsCacheTime < 3 * 60 * 1000)) {
          console.log('使用预警数据缓存')
          return this.alertsCache
        }

        // 1. 获取用户位置
        console.log('开始获取用户位置...')
        const userLocation = await this._getUserLocation()

        // 2. 调用云函数获取附近预警
        console.log(`查询 ${radius/1000}km 范围内的预警...`)
        const result = await this.alertObj.getNearbyAlerts({
          userLocation,
          radius,
          level,
          type,
          page,
          limit,
          useCache
        })

        if (result.code === 0) {
          // 格式化预警数据
          const formattedData = {
            ...result.data,
            list: result.data.list.map(alert => this.formatAlertForDisplay(alert))
          }

          // 缓存结果
          this.alertsCache = formattedData
          this.alertsCacheTime = now
          this._recordCallSuccess()

          console.log('成功获取附近预警')
          return formattedData
        }

        throw new Error(result.message)
      } catch (error) {
        this._recordCallFailure(error)
        console.error('获取附近预警信息失败:', error)

        // 错误分类处理
        let errorMessage = '获取附近预警失败'
        let showToast = true

        if (error.message) {
          if (error.message.includes('无法获取用户位置') || error.message.includes('定位')) {
            errorMessage = '定位失败，请检查定位权限'
          } else if (error.message.includes('网络') || error.message.includes('timeout')) {
            errorMessage = '网络连接失败'
          } else if (error.message.includes('权限')) {
            errorMessage = '权限不足，请重新登录'
          } else if (error.code && error.code !== 0) {
            errorMessage = error.message
          }
        }

        // 降级策略：如果有缓存，返回缓存数据
        if (this.alertsCache) {
          uni.showToast({
            title: '网络异常，显示缓存数据',
            icon: 'none',
            duration: 2000
          })
          return this.alertsCache
        }

        // 降级策略2：尝试获取全部预警（不带位置过滤）
        try {
          const fallbackResult = await this.getAlerts({ status: 'active', limit: 20 })
          if (fallbackResult && fallbackResult.list && fallbackResult.list.length > 0) {
            uni.showToast({
              title: '定位失败，显示全部预警',
              icon: 'none',
              duration: 2000
            })
            const formattedData = {
              list: fallbackResult.list.map(alert => this.formatAlertForDisplay(alert)),
              total: fallbackResult.total || fallbackResult.list.length,
              page: 1,
              limit: 20
            }
            // 缓存降级数据
            this.alertsCache = formattedData
            this.alertsCacheTime = Date.now()
            return formattedData
          }
        } catch (fallbackError) {
          console.error('降级方案也失败:', fallbackError)
        }

        if (showToast) {
          uni.showToast({
            title: errorMessage,
            icon: 'none',
            duration: 2500
          })
        }

        throw error
      } finally {
        this.pendingNearbyPromise = null
        this.pendingNearbyKey = ''
      }
    })()

    return this.pendingNearbyPromise
  }

  _recordCallSuccess() {
    this.failureCount = 0
    this.lastFailureTime = 0
  }

  _recordCallFailure(error) {
    this.lastFailureTime = Date.now()
    this.failureCount = Math.min(this.failureCount + 1, 10)
    if (error && error.message && error.message.includes('resource exhausted')) {
      this.failureCount = Math.max(this.failureCount, 3)
    }
  }

  _shouldFailFast() {
    if (this.failureCount < 3) return false
    return (Date.now() - this.lastFailureTime) < this.failFastWindow
  }

  /**
   * 获取用户位置（带缓存）
   * @returns {Object} 用户位置 {lat, lng}
   * @private
   */
  async _getUserLocation() {
    const now = Date.now()
    
    // 检查位置缓存（5分钟内有效）
    if (this.locationCache && (now - this.locationCacheTime < 5 * 60 * 1000)) {
      // 检查位置变化是否小于500米
      const cachedLat = this.locationCache.lat
      const cachedLng = this.locationCache.lng
      
      try {
        // 尝试获取新位置
        const { locateWithFallback } = require('./location.js')
        const { position } = await locateWithFallback()
        
        if (position && position.lat && position.lng) {
          // 计算距离变化
          const distance = this._calculateDistance(
            cachedLat, cachedLng,
            position.lat, position.lng
          )
          
          if (distance < 500) {
            console.log('位置变化小于500米，使用缓存位置')
            return this.locationCache
          }
          
          // 更新缓存
          this.locationCache = { lat: position.lat, lng: position.lng }
          this.locationCacheTime = now
          return this.locationCache
        }
      } catch (error) {
        console.log('定位失败，使用缓存位置')
        return this.locationCache
      }
    }

    // 获取新位置
    const { position } = await locateWithFallback()

    if (!position || !position.lat || !position.lng) {
      throw new Error('无法获取用户位置')
    }

    // 缓存位置
    this.locationCache = { lat: position.lat, lng: position.lng }
    this.locationCacheTime = now

    return this.locationCache
  }

  /**
   * 简单距离计算（用于缓存判断）
   * @private
   */
  _calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000
    const toRad = (deg) => (deg * Math.PI) / 180
    const dLat = toRad(lat2 - lat1)
    const dLng = toRad(lng2 - lng1)
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLng / 2) ** 2
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return Math.round(R * c)
  }

  /**
   * 清除缓存
   */
  clearCache() {
    this.locationCache = null
    this.locationCacheTime = 0
    this.alertsCache = null
    this.alertsCacheTime = 0
    console.log('预警服务缓存已清除')
  }

  /**
   * 强制刷新附近预警（不使用缓存）
   * @param {Object} options 查询选项
   * @returns {Object} 预警列表数据
   */
  async forceRefreshNearbyAlerts(options = {}) {
    // 清除缓存
    this.clearCache()
    
    // 重新获取
    return await this.getNearbyAlerts({
      ...options,
      useCache: false
    })
  }

  /**
   * 获取缓存状态信息
   * @returns {Object} 缓存状态
   */
  getCacheStatus() {
    const now = Date.now()
    return {
      hasLocationCache: !!this.locationCache,
      locationCacheAge: this.locationCache ? Math.round((now - this.locationCacheTime) / 1000) : null,
      hasAlertsCache: !!this.alertsCache,
      alertsCacheAge: this.alertsCache ? Math.round((now - this.alertsCacheTime) / 1000) : null,
      alertsCacheCount: this.alertsCache ? this.alertsCache.list?.length : 0
    }
  }

  /**
   * 获取预警统计
   * @returns {Object} 预警统计数据
   */
  async getAlertStats() {
    try {
      const result = await this.alertObj.getAlertStats()
      if (result.code === 0) {
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('获取预警统计失败:', error)
      return {
        total: 0,
        high: 0,
        medium: 0,
        low: 0,
        critical: 0
      }
    }
  }

  /**
   * 获取预警详情
   * @param {String} id 预警ID
   * @returns {Object} 预警详情数据
   */
  async getAlertDetail(id) {
    try {
      const result = await this.alertObj.getAlertDetail(id)
      if (result.code === 0) {
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('获取预警详情失败:', error)
      uni.showToast({
        title: '获取预警详情失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 创建预警信息
   * @param {Object} alertData 预警数据
   * @returns {Object} 创建结果
   */
  async createAlert(alertData) {
    try {
      console.log('发送预警数据到云端')
      
      // 数据验证
      const validation = this.validateAlertData(alertData)
      if (!validation.isValid) {
        console.error('数据验证失败:', validation.errors)
        uni.showToast({
          title: `数据验证失败: ${validation.errors[0]}`,
          icon: 'none'
        })
        throw new Error(`数据验证失败: ${validation.errors.join(', ')}`)
      }
      
      const result = await this.alertObj.createAlert(alertData)
      
      if (result.code === 0) {
        uni.showToast({
          title: '创建成功',
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message || '创建失败')
      }
    } catch (error) {
      console.error('创建预警失败:', error)
      
      // 提供更详细的错误信息
      let errorMessage = '创建预警失败'
      if (error.message) {
        if (error.message.includes('网络')) {
          errorMessage = '网络连接失败，请检查网络'
        } else if (error.message.includes('权限')) {
          errorMessage = '权限不足，请重新登录'
        } else if (error.message.includes('参数')) {
          errorMessage = '参数错误，请检查输入信息'
        } else {
          errorMessage = error.message
        }
      }
      
      uni.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 3000
      })
      throw error
    }
  }

  /**
   * 更新预警信息
   * @param {String} id 预警ID
   * @param {Object} updateData 更新数据
   * @returns {Object} 更新结果
   */
  async updateAlert(id, updateData) {
    try {
      const result = await this.alertObj.updateAlert(id, updateData)
      if (result.code === 0) {
        uni.showToast({
          title: '更新成功',
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('更新预警失败:', error)
      uni.showToast({
        title: '更新预警失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 删除预警信息
   * @param {String} id 预警ID
   * @returns {Object} 删除结果
   */
  async deleteAlert(id) {
    try {
      const result = await this.alertObj.deleteAlert(id)
      if (result.code === 0) {
        uni.showToast({
          title: '删除成功',
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('删除预警失败:', error)
      uni.showToast({
        title: '删除预警失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 批量更新预警状态
   * @param {Array} ids 预警ID数组
   * @param {String} status 新状态
   * @returns {Object} 批量更新结果
   */
  async batchUpdateStatus(ids, status) {
    try {
      const result = await this.alertObj.batchUpdateStatus(ids, status)
      if (result.code === 0) {
        uni.showToast({
          title: '批量更新成功',
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('批量更新失败:', error)
      uni.showToast({
        title: '批量更新失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 格式化预警数据用于显示
   * @param {Object} alert 原始预警数据
   * @returns {Object} 格式化后的预警数据
   */
  formatAlertForDisplay(alert) {
    const levelMap = {
      'critical': { text: '紧急', class: 'critical', color: '#ff4757' },
      'high': { text: '高风险', class: 'high', color: '#ff6b6b' },
      'medium': { text: '中风险', class: 'medium', color: '#fa709a' },
      'low': { text: '低风险', class: 'low', color: '#43e97b' }
    }
    
    const typeMap = {
      'earthquake': '地震',
      'landslide': '滑坡',
      'flood': '洪水',
      'typhoon': '台风',
      'fire': '火灾',
      'other': '其他'
    }

    const statusMap = {
      'active': '有效',
      'updated': '已更新',
      'cancelled': '已取消',
      'expired': '已过期'
    }
    
    return {
      ...alert,
      levelText: levelMap[alert.level]?.text || alert.level,
      levelClass: levelMap[alert.level]?.class || 'low',
      levelColor: levelMap[alert.level]?.color || '#43e97b',
      typeText: typeMap[alert.type] || alert.type,
      statusText: statusMap[alert.status] || alert.status,
      time: this.formatTime(alert.create_time),
      effectiveTime: this.formatDateTime(alert.effective_time),
      expireTime: this.formatDateTime(alert.expire_time)
    }
  }

  /**
   * 格式化时间为相对时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 格式化后的时间
   */
  formatTime(timestamp) {
    if (!timestamp) return '未知时间'
    
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date
    
    if (diff < 60000) { // 1分钟内
      return '刚刚'
    } else if (diff < 3600000) { // 1小时内
      return `${Math.floor(diff / 60000)}分钟前`
    } else if (diff < 86400000) { // 1天内
      return `${Math.floor(diff / 3600000)}小时前`
    } else if (diff < 2592000000) { // 30天内
      return `${Math.floor(diff / 86400000)}天前`
    } else {
      return date.toLocaleDateString('zh-CN')
    }
  }

  /**
   * 格式化完整日期时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 格式化后的日期时间
   */
  formatDateTime(timestamp) {
    if (!timestamp) return '未设定'
    
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  /**
   * 验证预警数据
   * @param {Object} alertData 预警数据
   * @returns {Object} 验证结果
   */
  validateAlertData(alertData) {
    const errors = []
    
    if (!alertData.title || alertData.title.trim() === '') {
      errors.push('预警标题不能为空')
    }
    
    if (!alertData.level) {
      errors.push('预警等级不能为空')
    }
    
    if (!alertData.type) {
      errors.push('灾害类型不能为空')
    }
    
    if (!alertData.description || alertData.description.trim() === '') {
      errors.push('预警描述不能为空')
    }
    
    if (alertData.region && alertData.region.coordinates) {
      const { lat, lng } = alertData.region.coordinates
      if (!lat || !lng || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        errors.push('经纬度坐标无效')
      }
    }
    
    if (alertData.effective_time && alertData.expire_time) {
      const effectiveDate = new Date(alertData.effective_time)
      const expireDate = new Date(alertData.expire_time)
      if (expireDate <= effectiveDate) {
        errors.push('过期时间必须晚于生效时间')
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    }
  }
}

export default new AlertService()