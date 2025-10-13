'use strict';

const db = uniCloud.database()

/**
 * 数据同步云函数
 * 用于定时同步外部数据源的预警和资讯信息
 */
exports.main = async (event, context) => {
  console.log('数据同步开始:', new Date().toISOString())
  
  const { action, data } = event
  
  try {
    switch (action) {
      case 'syncAlerts':
        return await syncAlerts(data)
      case 'syncNews':
        return await syncNews(data)
      case 'cleanExpiredAlerts':
        return await cleanExpiredAlerts()
      case 'initSampleData':
        return await initSampleData()
      default:
        return {
          code: -1,
          message: '未知操作类型'
        }
    }
  } catch (error) {
    console.error('数据同步失败:', error)
    return {
      code: -1,
      message: '数据同步失败',
      error: error.message
    }
  }
}

/**
 * 同步预警信息
 */
async function syncAlerts(externalAlerts) {
  const alertCollection = db.collection('alert_info')
  const results = []
  
  for (const alertData of externalAlerts) {
    try {
      // 检查是否已存在
      const existing = await alertCollection
        .where({
          title: alertData.title,
          'region.city': alertData.region?.city
        })
        .get()
      
      if (existing.data.length > 0) {
        // 更新现有记录
        const updateResult = await alertCollection
          .doc(existing.data[0]._id)
          .update({
            ...alertData,
            update_time: new Date()
          })
        results.push({ action: 'updated', id: existing.data[0]._id })
      } else {
        // 创建新记录
        const addResult = await alertCollection.add({
          ...alertData,
          create_time: new Date(),
          update_time: new Date(),
          status: 'active'
        })
        results.push({ action: 'created', id: addResult.id })
      }
    } catch (error) {
      console.error('同步单条预警失败:', error)
      results.push({ action: 'failed', error: error.message })
    }
  }
  
  return {
    code: 0,
    message: '预警信息同步完成',
    data: results
  }
}

/**
 * 同步资讯信息
 */
async function syncNews(externalNews) {
  const newsCollection = db.collection('news_info')
  const results = []
  
  for (const newsData of externalNews) {
    try {
      // 检查是否已存在
      const existing = await newsCollection
        .where({
          title: newsData.title
        })
        .get()
      
      if (existing.data.length === 0) {
        // 创建新记录
        const addResult = await newsCollection.add({
          ...newsData,
          create_time: new Date(),
          update_time: new Date(),
          status: 'published',
          read_count: 0,
          like_count: 0
        })
        results.push({ action: 'created', id: addResult.id })
      } else {
        results.push({ action: 'skipped', reason: 'already exists' })
      }
    } catch (error) {
      console.error('同步单条资讯失败:', error)
      results.push({ action: 'failed', error: error.message })
    }
  }
  
  return {
    code: 0,
    message: '资讯信息同步完成',
    data: results
  }
}

/**
 * 清理过期预警
 */
async function cleanExpiredAlerts() {
  const now = new Date()
  const alertCollection = db.collection('alert_info')
  
  // 将过期的预警状态更新为expired
  const result = await alertCollection
    .where({
      expire_time: db.command.lt(now),
      status: db.command.neq('expired')
    })
    .update({
      status: 'expired',
      update_time: now
    })
  
  return {
    code: 0,
    message: '过期预警清理完成',
    data: {
      updated: result.updated
    }
  }
}

/**
 * 初始化示例数据
 */
async function initSampleData() {
  const alertCollection = db.collection('alert_info')
  const newsCollection = db.collection('news_info')
  const now = new Date()
  
  try {
    // 初始化预警示例数据
    const sampleAlerts = [
      {
        title: '地震预警',
        description: '预计在未来2小时内可能发生4.0级地震，请注意安全',
        level: 'medium',
        type: 'earthquake',
        region: {
          province: '广东省',
          city: '深圳市',
          district: '南山区',
          coordinates: { lat: 22.543, lng: 114.057 }
        },
        status: 'active',
        effective_time: now,
        expire_time: new Date(now.getTime() + 2 * 60 * 60 * 1000),
        source: '中国地震台网',
        priority: 60,
        create_time: now,
        update_time: now
      },
      {
        title: '暴雨黄色预警',
        description: '预计未来6小时内将有强降雨，请注意防范',
        level: 'medium',
        type: 'flood',
        region: {
          province: '广东省',
          city: '深圳市',
          coordinates: { lat: 22.543, lng: 114.057 }
        },
        status: 'active',
        effective_time: now,
        expire_time: new Date(now.getTime() + 6 * 60 * 60 * 1000),
        source: '深圳市气象局',
        priority: 60,
        create_time: now,
        update_time: now
      },
      {
        title: '高温红色预警',
        description: '未来24小时最高气温将达到40℃以上',
        level: 'high',
        type: 'other',
        region: {
          province: '广东省',
          city: '深圳市',
          coordinates: { lat: 22.543, lng: 114.057 }
        },
        status: 'active',
        effective_time: now,
        expire_time: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        source: '深圳市气象局',
        priority: 80,
        create_time: now,
        update_time: now
      }
    ]

    // 初始化资讯示例数据
    const sampleNews = [
      {
        title: '地质灾害防护知识科普',
        summary: '了解基本的地质灾害防护知识，提高安全意识',
        content: '地质灾害防护知识详细内容...\n\n1. 滑坡的识别与防护\n2. 泥石流的预警信号\n3. 地震时的应急措施\n4. 日常防护准备工作',
        category: 'knowledge',
        tags: ['安全知识', '防灾减灾', '地质灾害'],
        author: '应急管理部',
        source: '官方发布',
        status: 'published',
        priority: 70,
        publish_time: now,
        create_time: now,
        update_time: now,
        read_count: 156,
        like_count: 23
      },
      {
        title: '台风"海葵"最新路径发布',
        summary: '台风"海葵"正向华南沿海靠近，预计将带来强风暴雨',
        content: '台风路径详细信息...\n\n最新气象数据显示，台风"海葵"中心位于...',
        category: 'warning',
        tags: ['台风', '预警', '天气'],
        author: '气象局',
        source: '中央气象台',
        status: 'published',
        priority: 90,
        publish_time: now,
        create_time: now,
        update_time: now,
        read_count: 523,
        like_count: 67
      },
      {
        title: '地震应急包准备清单',
        summary: '详细介绍地震应急包应该准备哪些物品',
        content: '地震应急包准备清单：\n\n1. 食物和水\n2. 急救用品\n3. 照明工具\n4. 通讯设备\n5. 重要文件复印件',
        category: 'guide',
        tags: ['地震', '应急', '准备'],
        author: '减灾中心',
        source: '国家减灾委',
        status: 'published',
        priority: 70,
        publish_time: now,
        create_time: now,
        update_time: now,
        read_count: 289,
        like_count: 45
      },
      {
        title: '智能预警系统使用指南',
        summary: '详细介绍智能预警系统的使用方法和注意事项',
        content: '智能预警系统使用指南：\n\n1. 系统登录与设置\n2. 预警信息查看\n3. 个人偏好配置\n4. 紧急联系人设置\n5. 位置权限管理',
        category: 'guide',
        tags: ['系统使用', '预警', '设置'],
        author: '技术团队',
        source: '用户手册',
        status: 'published',
        priority: 80,
        publish_time: now,
        create_time: now,
        update_time: now,
        read_count: 412,
        like_count: 58
      },
      {
        title: '最新气象预报信息',
        summary: '本周气象变化趋势及注意事项',
        content: '本周气象预报：\n\n周一至周三：多云转阴，局部有小雨\n周四至周六：晴转多云，气温回升\n周日：多云，微风',
        category: 'news',
        tags: ['天气', '预报', '气象'],
        author: '气象台',
        source: '中央气象台',
        status: 'published',
        priority: 60,
        publish_time: now,
        create_time: now,
        update_time: now,
        read_count: 234,
        like_count: 31
      }
    ]

    // 插入预警数据
    const alertResults = []
    for (const alert of sampleAlerts) {
      try {
        const result = await alertCollection.add(alert)
        alertResults.push({ id: result.id, title: alert.title })
      } catch (error) {
        console.error('插入预警数据失败:', error)
      }
    }

    // 插入资讯数据
    const newsResults = []
    for (const news of sampleNews) {
      try {
        const result = await newsCollection.add(news)
        newsResults.push({ id: result.id, title: news.title })
      } catch (error) {
        console.error('插入资讯数据失败:', error)
      }
    }

    return {
      code: 0,
      message: '示例数据初始化完成',
      data: {
        alerts: alertResults,
        news: newsResults
      }
    }
  } catch (error) {
    console.error('初始化示例数据失败:', error)
    return {
      code: -1,
      message: '初始化示例数据失败',
      error: error.message
    }
  }
}