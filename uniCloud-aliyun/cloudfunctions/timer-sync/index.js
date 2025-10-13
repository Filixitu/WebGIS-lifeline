'use strict';

/**
 * 定时同步云函数
 * 用于定时执行数据同步任务
 */
exports.main = async (event, context) => {
  console.log('定时同步任务开始:', new Date().toISOString())
  
  const results = {
    success: true,
    timestamp: new Date().toISOString(),
    tasks: []
  }
  
  try {
    // 导入数据同步云函数
    const dataSyncObj = uniCloud.importObject('data-sync')
    
    // 任务1: 同步外部预警数据
    try {
      const externalAlerts = await fetchExternalAlerts()
      if (externalAlerts.length > 0) {
        const alertResult = await dataSyncObj.syncAlerts(externalAlerts)
        results.tasks.push({
          name: 'syncAlerts',
          success: true,
          message: `同步了${externalAlerts.length}条预警信息`,
          data: alertResult.data
        })
      } else {
        results.tasks.push({
          name: 'syncAlerts',
          success: true,
          message: '没有新的预警数据需要同步'
        })
      }
    } catch (error) {
      console.error('同步预警数据失败:', error)
      results.tasks.push({
        name: 'syncAlerts',
        success: false,
        error: error.message
      })
    }
    
    // 任务2: 清理过期预警
    try {
      const cleanResult = await dataSyncObj.cleanExpiredAlerts()
      results.tasks.push({
        name: 'cleanExpiredAlerts',
        success: true,
        message: `清理了${cleanResult.data.updated}条过期预警`,
        data: cleanResult.data
      })
    } catch (error) {
      console.error('清理过期预警失败:', error)
      results.tasks.push({
        name: 'cleanExpiredAlerts',
        success: false,
        error: error.message
      })
    }
    
    // 任务3: 同步外部资讯数据
    try {
      const externalNews = await fetchExternalNews()
      if (externalNews.length > 0) {
        const newsResult = await dataSyncObj.syncNews(externalNews)
        results.tasks.push({
          name: 'syncNews',
          success: true,
          message: `同步了${externalNews.length}条资讯信息`,
          data: newsResult.data
        })
      } else {
        results.tasks.push({
          name: 'syncNews',
          success: true,
          message: '没有新的资讯数据需要同步'
        })
      }
    } catch (error) {
      console.error('同步资讯数据失败:', error)
      results.tasks.push({
        name: 'syncNews',
        success: false,
        error: error.message
      })
    }
    
    // 任务4: 系统健康检查
    try {
      const healthCheck = await performHealthCheck()
      results.tasks.push({
        name: 'healthCheck',
        success: true,
        message: '系统健康检查完成',
        data: healthCheck
      })
    } catch (error) {
      console.error('系统健康检查失败:', error)
      results.tasks.push({
        name: 'healthCheck',
        success: false,
        error: error.message
      })
    }
    
    // 检查是否有任务失败
    const failedTasks = results.tasks.filter(task => !task.success)
    if (failedTasks.length > 0) {
      results.success = false
      results.message = `${failedTasks.length}个任务执行失败`
    } else {
      results.message = '所有定时任务执行成功'
    }
    
    console.log('定时同步任务完成:', results)
    return results
    
  } catch (error) {
    console.error('定时同步任务失败:', error)
    return {
      success: false,
      message: '定时同步任务执行失败',
      error: error.message,
      timestamp: new Date().toISOString()
    }
  }
}

/**
 * 获取外部预警数据
 * TODO: 根据实际情况接入真实的API
 */
async function fetchExternalAlerts() {
  try {
    // 模拟从气象局、地震局等官方API获取数据
    // 实际部署时需要替换为真实的API调用
    
    const mockAlerts = [
      {
        title: '暴雨黄色预警',
        description: '预计未来6小时内将有强降雨，请注意防范',
        level: 'medium',
        type: 'flood',
        region: {
          province: '广东省',
          city: '深圳市',
          district: '南山区',
          coordinates: { lat: 22.543, lng: 114.057 }
        },
        effective_time: new Date(),
        expire_time: new Date(Date.now() + 6 * 60 * 60 * 1000),
        source: '深圳市气象局'
      },
      {
        title: '大风蓝色预警',
        description: '预计未来24小时内将出现6级以上大风',
        level: 'low',
        type: 'typhoon',
        region: {
          province: '广东省',
          city: '深圳市',
          coordinates: { lat: 22.543, lng: 114.057 }
        },
        effective_time: new Date(),
        expire_time: new Date(Date.now() + 24 * 60 * 60 * 1000),
        source: '深圳市气象局'
      }
    ]
    
    // 随机决定是否返回新数据（模拟真实情况）
    return Math.random() > 0.7 ? mockAlerts : []
    
  } catch (error) {
    console.error('获取外部预警数据失败:', error)
    return []
  }
}

/**
 * 获取外部资讯数据
 * TODO: 根据实际情况接入真实的API
 */
async function fetchExternalNews() {
  try {
    // 模拟从新闻API获取数据
    // 实际部署时需要替换为真实的API调用
    
    const mockNews = [
      {
        title: '防灾减灾知识宣传周活动启动',
        summary: '本周将在全市范围内开展防灾减灾知识宣传活动',
        content: '为提高市民防灾减灾意识，增强应急避险能力，本周将在全市范围内开展防灾减灾知识宣传活动...',
        category: 'news',
        tags: ['防灾减灾', '宣传活动', '安全教育'],
        author: '应急管理部门',
        source: '市政府新闻办',
        priority: 60
      }
    ]
    
    // 随机决定是否返回新数据
    return Math.random() > 0.8 ? mockNews : []
    
  } catch (error) {
    console.error('获取外部资讯数据失败:', error)
    return []
  }
}

/**
 * 系统健康检查
 */
async function performHealthCheck() {
  const db = uniCloud.database()
  const healthStatus = {
    database: 'unknown',
    collections: {},
    timestamp: new Date().toISOString()
  }
  
  try {
    // 检查数据库连接
    const collections = ['alert_info', 'news_info']
    
    for (const collectionName of collections) {
      try {
        const count = await db.collection(collectionName).count()
        healthStatus.collections[collectionName] = {
          status: 'healthy',
          count: count.total
        }
      } catch (error) {
        healthStatus.collections[collectionName] = {
          status: 'error',
          error: error.message
        }
      }
    }
    
    // 检查整体数据库状态
    const allHealthy = Object.values(healthStatus.collections)
      .every(col => col.status === 'healthy')
    
    healthStatus.database = allHealthy ? 'healthy' : 'degraded'
    
    return healthStatus
    
  } catch (error) {
    healthStatus.database = 'error'
    healthStatus.error = error.message
    return healthStatus
  }
}