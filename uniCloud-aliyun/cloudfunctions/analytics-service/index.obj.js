// 数据分析服务云对象
const db = uniCloud.database()

module.exports = {
  _before: function () {
    console.log('Analytics service called:', this.getMethodName())
  },

  /**
   * 获取综合数据统计
   * @returns {object} 返回综合统计数据
   */
  async getDashboardStats() {
    try {
      // 并行获取各种统计数据
      const [alertStats, newsStats, userActivityStats] = await Promise.all([
        this._getAlertStats(),
        this._getNewsStats(),
        this._getUserActivityStats()
      ])

      const dashboardData = {
        alerts: alertStats,
        news: newsStats,
        userActivity: userActivityStats,
        overview: {
          totalAlerts: alertStats.total,
          totalNews: newsStats.total,
          totalReads: newsStats.totalReads,
          totalLikes: newsStats.totalLikes,
          activeUsers: userActivityStats.activeUsers
        },
        lastUpdated: new Date()
      }

      return {
        code: 0,
        message: '获取成功',
        data: dashboardData
      }
    } catch (error) {
      console.error('获取仪表盘统计失败:', error)
      return {
        code: -1,
        message: '获取仪表盘统计失败',
        error: error.message
      }
    }
  },

  /**
   * 获取趋势分析数据
   * @param {String} type 数据类型 (alerts|news|users)
   * @param {Number} days 天数范围
   * @returns {object} 返回趋势数据
   */
  async getTrendAnalysis(type, days = 7) {
    try {
      const endDate = new Date()
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000)

      let trendData = []

      switch (type) {
        case 'alerts':
          trendData = await this._getAlertsTrend(startDate, endDate)
          break
        case 'news':
          trendData = await this._getNewsTrend(startDate, endDate)
          break
        case 'users':
          trendData = await this._getUsersTrend(startDate, endDate)
          break
        default:
          return {
            code: -1,
            message: '不支持的数据类型'
          }
      }

      return {
        code: 0,
        message: '获取成功',
        data: {
          type: type,
          period: `${days}天`,
          startDate: startDate,
          endDate: endDate,
          trend: trendData
        }
      }
    } catch (error) {
      console.error('获取趋势分析失败:', error)
      return {
        code: -1,
        message: '获取趋势分析失败',
        error: error.message
      }
    }
  },

  /**
   * 获取热门内容排行
   * @param {String} type 内容类型 (news|tags)
   * @param {Number} limit 排行数量
   * @returns {object} 返回排行数据
   */
  async getPopularContent(type, limit = 10) {
    try {
      let popularData = []

      switch (type) {
        case 'news':
          popularData = await this._getPopularNews(limit)
          break
        case 'tags':
          popularData = await this._getPopularTags(limit)
          break
        default:
          return {
            code: -1,
            message: '不支持的内容类型'
          }
      }

      return {
        code: 0,
        message: '获取成功',
        data: {
          type: type,
          list: popularData
        }
      }
    } catch (error) {
      console.error('获取热门内容失败:', error)
      return {
        code: -1,
        message: '获取热门内容失败',
        error: error.message
      }
    }
  },

  /**
   * 获取地区分布统计
   * @returns {object} 返回地区分布数据
   */
  async getRegionDistribution() {
    try {
      // 预警地区分布
      const alertRegions = await db.collection('alert_info')
        .aggregate()
        .match({
          status: 'active'
        })
        .group({
          _id: {
            province: '$region.province',
            city: '$region.city'
          },
          count: { $sum: 1 },
          levels: { $push: '$level' }
        })
        .sort({
          count: -1
        })
        .end()

      // 处理地区数据
      const regionData = alertRegions.data.map(item => ({
        province: item._id.province,
        city: item._id.city,
        alertCount: item.count,
        levelDistribution: this._countLevels(item.levels)
      }))

      return {
        code: 0,
        message: '获取成功',
        data: regionData
      }
    } catch (error) {
      console.error('获取地区分布失败:', error)
      return {
        code: -1,
        message: '获取地区分布失败',
        error: error.message
      }
    }
  },

  /**
   * 生成数据报告
   * @param {String} reportType 报告类型 (daily|weekly|monthly)
   * @returns {object} 返回报告数据
   */
  async generateDataReport(reportType) {
    try {
      const now = new Date()
      let startDate, endDate

      switch (reportType) {
        case 'daily':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000)
          break
        case 'weekly':
          const weekStart = now.getDate() - now.getDay()
          startDate = new Date(now.getFullYear(), now.getMonth(), weekStart)
          endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000)
          break
        case 'monthly':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
          break
        default:
          return {
            code: -1,
            message: '不支持的报告类型'
          }
      }

      // 并行获取报告数据
      const [alertReport, newsReport, activityReport] = await Promise.all([
        this._generateAlertReport(startDate, endDate),
        this._generateNewsReport(startDate, endDate),
        this._generateActivityReport(startDate, endDate)
      ])

      const report = {
        reportType: reportType,
        period: {
          start: startDate,
          end: endDate
        },
        summary: {
          totalAlerts: alertReport.total,
          newAlerts: alertReport.new,
          totalNews: newsReport.total,
          newNews: newsReport.new,
          totalReads: newsReport.reads,
          totalLikes: newsReport.likes
        },
        details: {
          alerts: alertReport,
          news: newsReport,
          activity: activityReport
        },
        generatedAt: now
      }

      return {
        code: 0,
        message: '报告生成成功',
        data: report
      }
    } catch (error) {
      console.error('生成数据报告失败:', error)
      return {
        code: -1,
        message: '生成数据报告失败',
        error: error.message
      }
    }
  },

  // 私有方法

  /**
   * 获取预警统计
   * @private
   */
  async _getAlertStats() {
    const stats = await db.collection('alert_info')
      .aggregate()
      .match({
        status: 'active'
      })
      .group({
        _id: '$level',
        count: { $sum: 1 }
      })
      .end()

    const result = { total: 0, critical: 0, high: 0, medium: 0, low: 0 }
    stats.data.forEach(item => {
      result[item._id] = item.count
      result.total += item.count
    })

    return result
  },

  /**
   * 获取资讯统计
   * @private
   */
  async _getNewsStats() {
    const stats = await db.collection('news_info')
      .aggregate()
      .match({
        status: 'published'
      })
      .group({
        _id: '$category',
        count: { $sum: 1 },
        totalReads: { $sum: '$read_count' },
        totalLikes: { $sum: '$like_count' }
      })
      .end()

    const result = {
      total: 0,
      warning: 0,
      knowledge: 0,
      news: 0,
      guide: 0,
      totalReads: 0,
      totalLikes: 0
    }

    stats.data.forEach(item => {
      result[item._id] = item.count
      result.total += item.count
      result.totalReads += item.totalReads
      result.totalLikes += item.totalLikes
    })

    return result
  },

  /**
   * 获取用户活动统计
   * @private
   */
  async _getUserActivityStats() {
    // TODO: 实现用户活动统计
    // 这里返回模拟数据
    return {
      activeUsers: 125,
      newUsers: 15,
      pageViews: 1250,
      avgSessionTime: '5:30'
    }
  },

  /**
   * 获取预警趋势
   * @private
   */
  async _getAlertsTrend(startDate, endDate) {
    const trend = await db.collection('alert_info')
      .aggregate()
      .match({
        create_time: {
          $gte: startDate,
          $lt: endDate
        }
      })
      .group({
        _id: {
          year: { $year: '$create_time' },
          month: { $month: '$create_time' },
          day: { $dayOfMonth: '$create_time' }
        },
        count: { $sum: 1 }
      })
      .sort({
        '_id.year': 1,
        '_id.month': 1,
        '_id.day': 1
      })
      .end()

    return trend.data.map(item => ({
      date: new Date(item._id.year, item._id.month - 1, item._id.day),
      count: item.count
    }))
  },

  /**
   * 获取资讯趋势
   * @private
   */
  async _getNewsTrend(startDate, endDate) {
    const trend = await db.collection('news_info')
      .aggregate()
      .match({
        publish_time: {
          $gte: startDate,
          $lt: endDate
        },
        status: 'published'
      })
      .group({
        _id: {
          year: { $year: '$publish_time' },
          month: { $month: '$publish_time' },
          day: { $dayOfMonth: '$publish_time' }
        },
        count: { $sum: 1 },
        reads: { $sum: '$read_count' },
        likes: { $sum: '$like_count' }
      })
      .sort({
        '_id.year': 1,
        '_id.month': 1,
        '_id.day': 1
      })
      .end()

    return trend.data.map(item => ({
      date: new Date(item._id.year, item._id.month - 1, item._id.day),
      count: item.count,
      reads: item.reads,
      likes: item.likes
    }))
  },

  /**
   * 获取用户趋势
   * @private
   */
  async _getUsersTrend(startDate, endDate) {
    // TODO: 实现用户趋势统计
    // 这里返回模拟数据
    const days = Math.ceil((endDate - startDate) / (24 * 60 * 60 * 1000))
    const trend = []
    
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000)
      trend.push({
        date: date,
        newUsers: Math.floor(Math.random() * 20) + 5,
        activeUsers: Math.floor(Math.random() * 100) + 50,
        pageViews: Math.floor(Math.random() * 500) + 200
      })
    }

    return trend
  },

  /**
   * 获取热门资讯
   * @private
   */
  async _getPopularNews(limit) {
    const popular = await db.collection('news_info')
      .where({
        status: 'published'
      })
      .orderBy('read_count', 'desc')
      .limit(limit)
      .field({
        title: true,
        read_count: true,
        like_count: true,
        category: true,
        publish_time: true
      })
      .get()

    return popular.data
  },

  /**
   * 获取热门标签
   * @private
   */
  async _getPopularTags(limit) {
    const tags = await db.collection('news_info')
      .aggregate()
      .match({
        status: 'published'
      })
      .unwind('$tags')
      .group({
        _id: '$tags',
        count: { $sum: 1 },
        totalReads: { $sum: '$read_count' }
      })
      .sort({
        count: -1
      })
      .limit(limit)
      .end()

    return tags.data.map(item => ({
      tag: item._id,
      count: item.count,
      totalReads: item.totalReads
    }))
  },

  /**
   * 统计预警等级分布
   * @private
   */
  _countLevels(levels) {
    const distribution = { critical: 0, high: 0, medium: 0, low: 0 }
    levels.forEach(level => {
      if (distribution.hasOwnProperty(level)) {
        distribution[level]++
      }
    })
    return distribution
  },

  /**
   * 生成预警报告
   * @private
   */
  async _generateAlertReport(startDate, endDate) {
    const alerts = await db.collection('alert_info')
      .where({
        create_time: db.command.gte(startDate).and(db.command.lt(endDate))
      })
      .get()

    const activeAlerts = await db.collection('alert_info')
      .where({
        status: 'active'
      })
      .count()

    return {
      total: activeAlerts.total,
      new: alerts.data.length,
      levelDistribution: this._countLevels(alerts.data.map(a => a.level)),
      typeDistribution: this._countTypes(alerts.data.map(a => a.type))
    }
  },

  /**
   * 生成资讯报告
   * @private
   */
  async _generateNewsReport(startDate, endDate) {
    const news = await db.collection('news_info')
      .where({
        publish_time: db.command.gte(startDate).and(db.command.lt(endDate)),
        status: 'published'
      })
      .get()

    const totalNews = await db.collection('news_info')
      .where({
        status: 'published'
      })
      .count()

    const totalReads = news.data.reduce((sum, item) => sum + (item.read_count || 0), 0)
    const totalLikes = news.data.reduce((sum, item) => sum + (item.like_count || 0), 0)

    return {
      total: totalNews.total,
      new: news.data.length,
      reads: totalReads,
      likes: totalLikes,
      categoryDistribution: this._countCategories(news.data.map(n => n.category))
    }
  },

  /**
   * 生成活动报告
   * @private
   */
  async _generateActivityReport(startDate, endDate) {
    // TODO: 实现活动报告
    return {
      pageViews: Math.floor(Math.random() * 5000) + 1000,
      uniqueVisitors: Math.floor(Math.random() * 1000) + 200,
      avgSessionTime: '6:45',
      bounceRate: '35%'
    }
  },

  /**
   * 统计类型分布
   * @private
   */
  _countTypes(types) {
    const distribution = {}
    types.forEach(type => {
      distribution[type] = (distribution[type] || 0) + 1
    })
    return distribution
  },

  /**
   * 统计分类分布
   * @private
   */
  _countCategories(categories) {
    const distribution = {}
    categories.forEach(category => {
      distribution[category] = (distribution[category] || 0) + 1
    })
    return distribution
  }
}