// 资讯信息服务
class NewsService {
  constructor() {
    this.newsObj = uniCloud.importObject('news-service')
  }

  /**
   * 获取资讯列表
   * @param {Object} params 查询参数
   * @returns {Object} 资讯列表数据
   */
  async getNews(params = {}) {
    try {
      console.log('==================== 资讯服务调用开始 ====================')
      console.log('1. 调用参数:', JSON.stringify(params, null, 2))
      console.log('2. 云对象状态:', this.newsObj ? '已初始化' : '未初始化')
      
      // 检查云对象是否已初始化
      if (!this.newsObj) {
        console.error('❌ 云对象未初始化！')
        throw new Error('云对象未初始化，请检查 uniCloud 配置')
      }
      
      console.log('3. 开始调用云对象 news-service.getNews()...')
      const result = await this.newsObj.getNews(params)
      
      console.log('4. 云对象返回完整结果:', JSON.stringify(result, null, 2))
      console.log('5. 返回码 (code):', result.code)
      console.log('6. 返回消息 (message):', result.message)
      console.log('7. 返回数据 (data):', result.data)
      
      if (result.code === 0) {
        console.log('✅ 获取资讯成功！数据条数:', result.data?.list?.length || 0)
        console.log('==================== 资讯服务调用成功 ====================')
        return result.data
      } else {
        console.error('❌ 云对象返回错误码:', result.code)
        console.error('❌ 错误信息:', result.message)
        console.error('❌ 错误详情:', result.error)
        throw new Error(result.message || result.error || '云服务返回错误')
      }
    } catch (error) {
      console.error('==================== 资讯服务调用失败 ====================')
      console.error('❌ 错误类型:', error.constructor.name)
      console.error('❌ 错误消息:', error.message)
      console.error('❌ 完整错误对象:', error)
      
      // 分析错误类型并给出具体建议
      let errorMessage = '获取资讯失败'
      let suggestion = ''
      
      if (error.message) {
        if (error.message.includes('cloud object') || error.message.includes('云对象')) {
          errorMessage = '云对象调用失败'
          suggestion = '请检查: 1.云对象是否已上传 2.服务空间是否正确关联'
        } else if (error.message.includes('网络') || error.message.includes('network')) {
          errorMessage = '网络连接失败'
          suggestion = '请检查网络连接'
        } else if (error.message.includes('权限') || error.message.includes('permission')) {
          errorMessage = '权限不足'
          suggestion = '请检查数据库权限配置'
        } else if (error.message.includes('参数') || error.message.includes('param')) {
          errorMessage = '参数错误'
          suggestion = '请检查传入的参数格式'
        } else {
          errorMessage = error.message
        }
      }
      
      console.error('💡 错误提示:', errorMessage)
      if (suggestion) {
        console.error('💡 解决建议:', suggestion)
      }
      console.error('==================== 错误详情结束 ====================')
      
      uni.showToast({
        title: errorMessage.substring(0, 20),
        icon: 'none',
        duration: 3000
      })
      
      throw error
    }
  }

  /**
   * 获取资讯详情
   * @param {String} id 资讯ID
   * @returns {Object} 资讯详情数据
   */
  async getNewsDetail(id) {
    try {
      const result = await this.newsObj.getNewsDetail(id)
      if (result.code === 0) {
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('获取资讯详情失败:', error)
      uni.showToast({
        title: '获取资讯详情失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 获取热门资讯
   * @param {Number} limit 数量限制
   * @returns {Array} 热门资讯列表
   */
  async getHotNews(limit = 10) {
    try {
      console.log('==================== 获取热门资讯 ====================')
      console.log('请求数量:', limit)
      
      const result = await this.newsObj.getHotNews(limit)
      console.log('热门资讯返回结果:', JSON.stringify(result, null, 2))
      
      if (result.code === 0) {
        console.log('✅ 获取热门资讯成功，数量:', result.data?.length || 0)
        return result.data
      } else {
        console.error('❌ 获取热门资讯失败:', result.message)
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('❌ 获取热门资讯异常:', error.message)
      return []
    }
  }

  /**
   * 创建资讯
   * @param {Object} newsData 资讯数据
   * @returns {Object} 创建结果
   */
  async createNews(newsData) {
    try {
      const result = await this.newsObj.createNews(newsData)
      if (result.code === 0) {
        uni.showToast({
          title: '创建成功',
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('创建资讯失败:', error)
      uni.showToast({
        title: '创建资讯失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 更新资讯
   * @param {String} id 资讯ID
   * @param {Object} updateData 更新数据
   * @returns {Object} 更新结果
   */
  async updateNews(id, updateData) {
    try {
      const result = await this.newsObj.updateNews(id, updateData)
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
      console.error('更新资讯失败:', error)
      uni.showToast({
        title: '更新资讯失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 资讯点赞
   * @param {String} id 资讯ID
   * @returns {Object} 点赞结果
   */
  async likeNews(id) {
    try {
      const result = await this.newsObj.likeNews(id)
      if (result.code === 0) {
        uni.showToast({
          title: '点赞成功',
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('点赞失败:', error)
      uni.showToast({
        title: '点赞失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 获取资讯统计
   * @returns {Object} 资讯统计数据
   */
  async getNewsStats() {
    try {
      const result = await this.newsObj.getNewsStats()
      if (result.code === 0) {
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('获取资讯统计失败:', error)
      return {
        total: 0,
        warning: 0,
        knowledge: 0,
        news: 0,
        guide: 0,
        totalReads: 0,
        totalLikes: 0
      }
    }
  }

  /**
   * 批量操作资讯
   * @param {Array} ids 资讯ID数组
   * @param {String} action 操作类型
   * @returns {Object} 批量操作结果
   */
  async batchNewsOperation(ids, action) {
    try {
      const result = await this.newsObj.batchNewsOperation(ids, action)
      if (result.code === 0) {
        const successCount = result.data.filter(item => item.success).length
        uni.showToast({
          title: `批量${action}成功: ${successCount}/${ids.length}`,
          icon: 'success'
        })
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('批量操作失败:', error)
      uni.showToast({
        title: '批量操作失败',
        icon: 'none'
      })
      throw error
    }
  }

  /**
   * 获取相关资讯推荐
   * @param {String} id 资讯ID
   * @param {Number} limit 推荐数量
   * @returns {Array} 相关资讯列表
   */
  async getRelatedNews(id, limit = 5) {
    try {
      const result = await this.newsObj.getRelatedNews(id, limit)
      if (result.code === 0) {
        return result.data.map(news => this.formatNewsForDisplay(news))
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('获取相关资讯失败:', error)
      return []
    }
  }

  /**
   * 获取标签云
   * @param {Number} limit 标签数量
   * @returns {Array} 标签统计列表
   */
  async getTagCloud(limit = 20) {
    try {
      const result = await this.newsObj.getTagCloud(limit)
      if (result.code === 0) {
        return result.data
      } else {
        throw new Error(result.message)
      }
    } catch (error) {
      console.error('获取标签云失败:', error)
      return []
    }
  }

  /**
   * 格式化资讯数据用于显示
   * @param {Object} news 原始资讯数据
   * @returns {Object} 格式化后的资讯数据
   */
  formatNewsForDisplay(news) {
    const categoryMap = {
      'warning': { text: '预警信息', class: 'warning', color: '#ff6b6b' },
      'knowledge': { text: '安全知识', class: 'knowledge', color: '#4facfe' },
      'news': { text: '新闻动态', class: 'news', color: '#43e97b' },
      'guide': { text: '应急指导', class: 'guide', color: '#fa709a' }
    }

    const statusMap = {
      'draft': '草稿',
      'published': '已发布',
      'hidden': '已隐藏'
    }
    
    return {
      ...news,
      categoryText: categoryMap[news.category]?.text || news.category,
      categoryClass: categoryMap[news.category]?.class || 'news',
      categoryColor: categoryMap[news.category]?.color || '#43e97b',
      statusText: statusMap[news.status] || news.status,
      publishTime: this.formatDateTime(news.publish_time),
      createTime: this.formatDateTime(news.create_time),
      timeAgo: this.formatTimeAgo(news.publish_time || news.create_time),
      readCountText: this.formatCount(news.read_count),
      likeCountText: this.formatCount(news.like_count)
    }
  }

  /**
   * 格式化日期时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 格式化后的日期时间
   */
  formatDateTime(timestamp) {
    if (!timestamp) return '未知时间'
    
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
   * 格式化相对时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 相对时间
   */
  formatTimeAgo(timestamp) {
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
   * 格式化数量显示
   * @param {Number} count 数量
   * @returns {String} 格式化后的数量
   */
  formatCount(count) {
    if (!count || count === 0) return '0'
    
    if (count < 1000) {
      return count.toString()
    } else if (count < 10000) {
      return `${(count / 1000).toFixed(1)}k`
    } else if (count < 100000) {
      return `${Math.floor(count / 1000)}k`
    } else {
      return `${(count / 10000).toFixed(1)}w`
    }
  }

  /**
   * 验证资讯数据
   * @param {Object} newsData 资讯数据
   * @returns {Object} 验证结果
   */
  validateNewsData(newsData) {
    const errors = []
    
    if (!newsData.title || newsData.title.trim() === '') {
      errors.push('资讯标题不能为空')
    }
    
    if (!newsData.category) {
      errors.push('资讯分类不能为空')
    }
    
    if (!newsData.summary || newsData.summary.trim() === '') {
      errors.push('资讯摘要不能为空')
    }
    
    if (!newsData.content || newsData.content.trim() === '') {
      errors.push('资讯内容不能为空')
    }
    
    if (newsData.title && newsData.title.length > 100) {
      errors.push('标题长度不能超过100个字符')
    }
    
    if (newsData.summary && newsData.summary.length > 200) {
      errors.push('摘要长度不能超过200个字符')
    }
    
    return {
      isValid: errors.length === 0,
      errors: errors
    }
  }
}

export default new NewsService()