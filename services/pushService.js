/**
 * 推送服务
 * 基于uni-push实现实时消息推送
 */

/**
 * 推送类型枚举
 */
const PushTypes = {
  ALERT: 'alert',           // 预警推送
  NEWS: 'news',             // 资讯推送
  SYSTEM: 'system'          // 系统通知
}

/**
 * 推送等级枚举
 */
const PushLevels = {
  LOW: 'low',               // 低优先级
  MEDIUM: 'medium',         // 中优先级  
  HIGH: 'high',             // 高优先级
  CRITICAL: 'critical'      // 紧急
}

/**
 * 推送服务类
 */
class PushService {
  
  /**
   * 推送预警通知
   * @param {Object} alertData 预警数据
   * @param {Object} options 推送选项
   */
  static async pushAlert(alertData, options = {}) {
    try {
      // 根据预警等级确定推送策略
      const pushStrategy = PushService._getAlertPushStrategy(alertData.level)
      
      // 确定推送目标用户
      const audience = PushService._getAlertAudience(alertData, options)
      
      // 构建推送消息
      const pushMessage = {
        title: PushService._getAlertTitle(alertData),
        content: alertData.title,
        payload: {
          type: PushTypes.ALERT,
          id: alertData._id,
          level: alertData.level,
          alertType: alertData.type,
          region: alertData.region,
          action: 'view_alert'
        },
        extra: {
          sound: pushStrategy.sound,
          vibrate: pushStrategy.vibrate,
          lights: pushStrategy.lights
        }
      }
      
      // 执行推送
      const result = await PushService._sendPushMessage({
        audience: audience,
        notification: pushMessage,
        options: {
          time_to_live: pushStrategy.ttl,
          apns_production: process.env.NODE_ENV === 'production'
        }
      })
      
      // 记录推送日志
      console.log('预警推送成功:', {
        alertId: alertData._id,
        level: alertData.level,
        audience: audience,
        messageId: result.messageId,
        timestamp: new Date().toISOString()
      })
      
      return {
        success: true,
        messageId: result.messageId,
        audience: audience
      }
      
    } catch (error) {
      console.error('预警推送失败:', error)
      
      // 推送失败时的降级处理
      await PushService._handlePushFailure('alert', alertData, error)
      
      throw error
    }
  }
  
  /**
   * 推送资讯通知
   * @param {Object} newsData 资讯数据
   * @param {Object} options 推送选项
   */
  static async pushNews(newsData, options = {}) {
    try {
      // 只对高优先级资讯进行推送
      if (newsData.priority < 70) {
        console.log('资讯优先级较低，跳过推送:', newsData.title)
        return { success: true, skipped: true }
      }
      
      // 确定推送目标用户（基于分类和标签）
      const audience = PushService._getNewsAudience(newsData, options)
      
      // 构建推送消息
      const pushMessage = {
        title: '新资讯发布',
        content: newsData.title,
        payload: {
          type: PushTypes.NEWS,
          id: newsData._id,
          category: newsData.category,
          tags: newsData.tags,
          action: 'view_news'
        },
        extra: {
          sound: 'default',
          vibrate: false,
          lights: false
        }
      }
      
      // 执行推送
      const result = await PushService._sendPushMessage({
        audience: audience,
        notification: pushMessage,
        options: {
          time_to_live: 24 * 60 * 60, // 24小时
          apns_production: process.env.NODE_ENV === 'production'
        }
      })
      
      console.log('资讯推送成功:', {
        newsId: newsData._id,
        category: newsData.category,
        messageId: result.messageId
      })
      
      return {
        success: true,
        messageId: result.messageId,
        audience: audience
      }
      
    } catch (error) {
      console.error('资讯推送失败:', error)
      await PushService._handlePushFailure('news', newsData, error)
      throw error
    }
  }
  
  /**
   * 推送系统通知
   * @param {String} title 通知标题
   * @param {String} content 通知内容
   * @param {Object} options 推送选项
   */
  static async pushSystemNotification(title, content, options = {}) {
    try {
      const audience = options.audience || { tag: ['all_users'] }
      
      const pushMessage = {
        title: title,
        content: content,
        payload: {
          type: PushTypes.SYSTEM,
          action: options.action || 'view_notification'
        },
        extra: {
          sound: options.sound || 'default',
          vibrate: options.vibrate || false,
          lights: options.lights || false
        }
      }
      
      const result = await PushService._sendPushMessage({
        audience: audience,
        notification: pushMessage,
        options: {
          time_to_live: options.ttl || 7 * 24 * 60 * 60, // 7天
          apns_production: process.env.NODE_ENV === 'production'
        }
      })
      
      console.log('系统通知推送成功:', {
        title: title,
        messageId: result.messageId
      })
      
      return {
        success: true,
        messageId: result.messageId
      }
      
    } catch (error) {
      console.error('系统通知推送失败:', error)
      throw error
    }
  }
  
  /**
   * 批量推送
   * @param {Array} pushList 推送列表
   */
  static async batchPush(pushList) {
    const results = []
    
    for (const pushItem of pushList) {
      try {
        let result
        
        switch (pushItem.type) {
          case PushTypes.ALERT:
            result = await PushService.pushAlert(pushItem.data, pushItem.options)
            break
          case PushTypes.NEWS:
            result = await PushService.pushNews(pushItem.data, pushItem.options)
            break
          case PushTypes.SYSTEM:
            result = await PushService.pushSystemNotification(
              pushItem.title,
              pushItem.content,
              pushItem.options
            )
            break
          default:
            throw new Error(`不支持的推送类型: ${pushItem.type}`)
        }
        
        results.push({
          ...pushItem,
          success: true,
          result: result
        })
        
      } catch (error) {
        results.push({
          ...pushItem,
          success: false,
          error: error.message
        })
      }
    }
    
    return results
  }
  
  // 私有方法
  
  /**
   * 获取预警推送策略
   * @private
   */
  static _getAlertPushStrategy(level) {
    const strategies = {
      [PushLevels.CRITICAL]: {
        sound: 'emergency',
        vibrate: true,
        lights: true,
        ttl: 60 * 60 // 1小时
      },
      [PushLevels.HIGH]: {
        sound: 'alert',
        vibrate: true,
        lights: true,
        ttl: 6 * 60 * 60 // 6小时
      },
      [PushLevels.MEDIUM]: {
        sound: 'default',
        vibrate: false,
        lights: false,
        ttl: 12 * 60 * 60 // 12小时
      },
      [PushLevels.LOW]: {
        sound: 'silent',
        vibrate: false,
        lights: false,
        ttl: 24 * 60 * 60 // 24小时
      }
    }
    
    return strategies[level] || strategies[PushLevels.LOW]
  }
  
  /**
   * 获取预警推送目标用户
   * @private
   */
  static _getAlertAudience(alertData, options) {
    // 基于地区和预警等级确定推送范围
    const tags = []
    
    // 地区标签
    if (alertData.region) {
      if (alertData.region.province) {
        tags.push(`province_${alertData.region.province}`)
      }
      if (alertData.region.city) {
        tags.push(`city_${alertData.region.city}`)
      }
      if (alertData.region.district) {
        tags.push(`district_${alertData.region.district}`)
      }
    }
    
    // 预警类型标签
    tags.push(`alert_type_${alertData.type}`)
    
    // 预警等级标签（高等级预警推送给更多用户）
    if (alertData.level === PushLevels.CRITICAL || alertData.level === PushLevels.HIGH) {
      tags.push('all_users')
    }
    
    // 自定义受众
    if (options.customAudience) {
      return options.customAudience
    }
    
    return {
      tag: tags,
      tag_op: 'OR'
    }
  }
  
  /**
   * 获取资讯推送目标用户
   * @private
   */
  static _getNewsAudience(newsData, options) {
    const tags = []
    
    // 分类标签
    tags.push(`news_category_${newsData.category}`)
    
    // 标签
    if (newsData.tags && newsData.tags.length > 0) {
      newsData.tags.forEach(tag => {
        tags.push(`news_tag_${tag}`)
      })
    }
    
    return {
      tag: tags,
      tag_op: 'OR'
    }
  }
  
  /**
   * 生成预警标题
   * @private
   */
  static _getAlertTitle(alertData) {
    const levelMap = {
      [PushLevels.CRITICAL]: '紧急预警',
      [PushLevels.HIGH]: '重要预警',
      [PushLevels.MEDIUM]: '预警通知',
      [PushLevels.LOW]: '预警信息'
    }
    
    const typeMap = {
      earthquake: '地震',
      landslide: '滑坡', 
      flood: '洪水',
      typhoon: '台风',
      fire: '火灾',
      other: '灾害'
    }
    
    const levelText = levelMap[alertData.level] || '预警通知'
    const typeText = typeMap[alertData.type] || '灾害'
    
    return `${typeText}${levelText}`
  }
  
  /**
   * 发送推送消息
   * @private
   */
  static async _sendPushMessage(pushData) {
    try {
      // TODO: 集成真实的uni-push服务
      // 这里是模拟实现，实际使用时需要替换为真实的uni-push调用
      
      console.log('发送推送消息:', {
        audience: pushData.audience,
        title: pushData.notification.title,
        content: pushData.notification.content,
        options: pushData.options
      })
      
      /*
      // 真实的uni-push调用示例:
      const uniPush = uniCloud.importObject('uni-push')
      const result = await uniPush.sendMessage({
        audience: pushData.audience,
        notification: {
          title: pushData.notification.title,
          body: pushData.notification.content,
          payload: JSON.stringify(pushData.notification.payload)
        },
        options: pushData.options
      })
      
      return result
      */
      
      // 模拟返回结果
      return {
        messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        success: true,
        timestamp: new Date().toISOString()
      }
      
    } catch (error) {
      console.error('uni-push调用失败:', error)
      throw new Error(`推送服务异常: ${error.message}`)
    }
  }
  
  /**
   * 处理推送失败
   * @private
   */
  static async _handlePushFailure(type, data, error) {
    try {
      // 记录推送失败日志
      console.error('推送失败处理:', {
        type: type,
        dataId: data._id,
        error: error.message,
        timestamp: new Date().toISOString()
      })
      
      // TODO: 实现推送失败的补偿机制
      // 1. 记录到失败队列，等待重试
      // 2. 发送邮件/短信等替代通知方式
      // 3. 更新推送统计数据
      
    } catch (retryError) {
      console.error('推送失败处理异常:', retryError)
    }
  }
}

// 导出
export default PushService
export { PushTypes, PushLevels }