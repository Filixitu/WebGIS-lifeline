// 资讯信息服务云对象
const db = uniCloud.database()
const collection = db.collection('news_info')

// 缓存配置
const CACHE_PREFIX = 'news_cache_'
const CACHE_EXPIRE = 5 * 60 * 1000 // 5分钟缓存

module.exports = {
	_before: function () {
		console.log('News service called:', this.getMethodName())
		
		// 统一权限检查（某些操作需要登录）
		const protectedMethods = ['createNews', 'updateNews', 'deleteNews']
		if (protectedMethods.includes(this.getMethodName())) {
			const { uid } = this.getUniIdToken()
			if (!uid) {
				throw new Error('需要登录才能执行此操作')
			}
		}
	},

	/**
	 * 获取资讯列表
	 * @param {Object} params 查询参数
	 * @param {String} params.category 分类过滤
	 * @param {String} params.status 状态过滤
	 * @param {Number} params.page 页码
	 * @param {Number} params.limit 每页数量
	 * @param {String} params.keyword 关键词搜索
	 * @param {String} params.sortBy 排序字段 (publish_time|read_count|like_count|priority)
	 * @param {String} params.sortOrder 排序方向 (asc|desc)
	 * @param {Array} params.tags 标签过滤
	 * @param {String} params.author 作者过滤
	 * @returns {object} 返回资讯列表数据
	 */
	async getNews(params = {}) {
		try {
			const {
				category,
				status = 'published',
				page = 1,
				limit = 20,
				keyword,
				sortBy = 'publish_time',
				sortOrder = 'desc',
				tags,
				author
			} = params

			// 参数验证
			if (page < 1 || limit < 1 || limit > 100) {
				return {
					code: -1,
					message: '分页参数无效'
				}
			}

			// 缓存键（暂时禁用缓存）
			// const cacheKey = `${CACHE_PREFIX}list_${JSON.stringify(params)}`
			// const cached = await this._getCache(cacheKey)
			// if (cached) {
			// 	return {
			// 		code: 0,
			// 		message: '获取成功（缓存）',
			// 		data: cached
			// 	}
			// }

			let query = collection.where({
				status: status
			})

			// 分类过滤
			if (category && category !== 'all') {
				query = query.where({
					category: category
				})
			}

			// 作者过滤
			if (author) {
				query = query.where({
					author: author
				})
			}

			// 标签过滤
			if (tags && Array.isArray(tags) && tags.length > 0) {
				query = query.where({
					tags: db.command.in(tags)
				})
			}

		// 关键词搜索 - 支持全文搜索
		if (keyword) {
			const searchRegex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
			query = query.where(db.command.or([
				{ title: searchRegex },
				{ summary: searchRegex },
				{ tags: searchRegex }
			]))
		}

			// 排序
			const sortDirection = sortOrder === 'asc' ? 'asc' : 'desc'
			if (sortBy === 'read_count' || sortBy === 'like_count') {
				query = query.orderBy(sortBy, sortDirection)
			} else if (sortBy === 'priority') {
				query = query.orderBy('priority', sortDirection).orderBy('publish_time', 'desc')
			} else {
				query = query.orderBy('publish_time', sortDirection)
			}

			const result = await query
				.skip((page - 1) * limit)
				.limit(limit)
				.field({
					content: false, // 列表不返回详细内容
					password: false // 确保不返回敏感字段
				})
				.get()

			const countResult = await query.count()

			const responseData = {
				list: result.data,
				total: countResult.total,
				page: page,
				limit: limit,
				hasMore: page * limit < countResult.total
			}

			// 缓存结果（暂时禁用）
			// await this._setCache(cacheKey, responseData, CACHE_EXPIRE)

			return {
				code: 0,
				message: '获取成功',
				data: responseData
			}
		} catch (error) {
			console.error('获取资讯失败:', error)
			return {
				code: -1,
				message: '获取资讯失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取资讯详情
	 * @param {String} id 资讯ID
	 * @returns {object} 返回资讯详情
	 */
	async getNewsDetail(id) {
		try {
			const result = await collection.doc(id).get()

			if (result.data.length === 0) {
				return {
					code: -1,
					message: '资讯不存在'
				}
			}

			// 增加阅读数
			await collection.doc(id).update({
				read_count: db.command.inc(1)
			})

			return {
				code: 0,
				message: '获取成功',
				data: result.data[0]
			}
		} catch (error) {
			console.error('获取资讯详情失败:', error)
			return {
				code: -1,
				message: '获取资讯详情失败',
				error: error.message
			}
		}
	},

	/**
	 * 创建资讯
	 * @param {Object} newsData 资讯数据
	 * @returns {object} 返回创建结果
	 */
	async createNews(newsData) {
		try {
			// 数据验证
			const validation = this._validateNewsData(newsData)
			if (!validation.isValid) {
				return {
					code: -1,
					message: validation.errors.join(', ')
				}
			}

			// 检查标题重复
			const existingNews = await collection.where({
				title: newsData.title
			}).count()

			if (existingNews.total > 0) {
				return {
					code: -1,
					message: '资讯标题已存在'
				}
			}

			const now = new Date()
			const { uid } = this.getUniIdToken()
			
			const newNews = {
				...newsData,
				status: newsData.status || 'draft',
				read_count: 0,
				like_count: 0,
				priority: newsData.priority || this._calculatePriority(newsData.category),
				create_time: now,
				update_time: now,
				publish_time: newsData.status === 'published' ? now : null,
				creator_uid: uid, // 记录创建者
				// 数据清理
				tags: Array.isArray(newsData.tags) ? [...new Set(newsData.tags)] : [], // 去重
				images: Array.isArray(newsData.images) ? newsData.images.filter(Boolean) : [] // 过滤空值
			}

			const result = await collection.add(newNews)

			// 清除相关缓存（暂时禁用）
			// await this._clearNewsCache()

			// 如果是发布状态，触发推送通知
			if (newNews.status === 'published') {
				await this._sendPushNotification(newNews)
			}

			return {
				code: 0,
				message: '创建成功',
				data: {
					id: result.id,
					...newNews
				}
			}
		} catch (error) {
			console.error('创建资讯失败:', error)
			return {
				code: -1,
				message: '创建资讯失败',
				error: error.message
			}
		}
	},

	/**
	 * 更新资讯
	 * @param {String} id 资讯ID
	 * @param {Object} updateData 更新数据
	 * @returns {object} 返回更新结果
	 */
	async updateNews(id, updateData) {
		try {
			const now = new Date()
			const result = await collection.doc(id).update({
				...updateData,
				update_time: now,
				publish_time: updateData.status === 'published' ? now : undefined
			})

			if (result.updated === 0) {
				return {
					code: -1,
					message: '资讯不存在'
				}
			}

			return {
				code: 0,
				message: '更新成功',
				data: result
			}
		} catch (error) {
			console.error('更新资讯失败:', error)
			return {
				code: -1,
				message: '更新资讯失败',
				error: error.message
			}
		}
	},

	/**
	 * 删除资讯
	 * @param {String} id 资讯ID
	 * @returns {object} 返回删除结果
	 */
	async deleteNews(id) {
		try {
			const result = await collection.doc(id).remove()

			if (result.deleted === 0) {
				return {
					code: -1,
					message: '资讯不存在'
				}
			}

			return {
				code: 0,
				message: '删除成功',
				data: result
			}
		} catch (error) {
			console.error('删除资讯失败:', error)
			return {
				code: -1,
				message: '删除资讯失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取热门资讯
	 * @param {Number} limit 数量限制
	 * @returns {object} 返回热门资讯列表
	 */
	async getHotNews(limit = 10) {
		try {
			const result = await collection
				.where({
					status: 'published'
				})
				.orderBy('read_count', 'desc')
				.orderBy('like_count', 'desc')
				.limit(limit)
				.field({
					content: false
				})
				.get()

			return {
				code: 0,
				message: '获取成功',
				data: result.data
			}
		} catch (error) {
			console.error('获取热门资讯失败:', error)
			return {
				code: -1,
				message: '获取热门资讯失败',
				error: error.message
			}
		}
	},

	/**
	 * 资讯点赞
	 * @param {String} id 资讯ID
	 * @returns {object} 返回点赞结果
	 */
	async likeNews(id) {
		try {
			const result = await collection.doc(id).update({
				like_count: db.command.inc(1)
			})

			if (result.updated === 0) {
				return {
					code: -1,
					message: '资讯不存在'
				}
			}

			return {
				code: 0,
				message: '点赞成功',
				data: result
			}
		} catch (error) {
			console.error('点赞失败:', error)
			return {
				code: -1,
				message: '点赞失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取资讯统计
	 * @returns {object} 返回资讯统计数据
	 */
	async getNewsStats() {
		try {
			// 缓存键（暂时禁用缓存）
			// const cacheKey = `${CACHE_PREFIX}stats`
			// const cached = await this._getCache(cacheKey)
			// if (cached) {
			// 	return {
			// 		code: 0,
			// 		message: '获取成功（缓存）',
			// 		data: cached
			// 	}
			// }

			const stats = await db.collection('news_info')
				.aggregate()
				.match({
					status: 'published'
				})
				.group({
					_id: '$category',
					count: {
						$sum: 1
					},
					totalReads: {
						$sum: '$read_count'
					},
					totalLikes: {
						$sum: '$like_count'
					}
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

			// 缓存统计结果（暂时禁用）
			// await this._setCache(cacheKey, result, CACHE_EXPIRE)

			return {
				code: 0,
				message: '获取成功',
				data: result
			}
		} catch (error) {
			console.error('获取资讯统计失败:', error)
			return {
				code: -1,
				message: '获取资讯统计失败',
				error: error.message
			}
		}
	},

	/**
	 * 批量操作资讯
	 * @param {Array} ids 资讯ID数组
	 * @param {String} action 操作类型 (publish|hide|delete)
	 * @returns {object} 返回批量操作结果
	 */
	async batchNewsOperation(ids, action) {
		try {
			if (!Array.isArray(ids) || ids.length === 0) {
				return {
					code: -1,
					message: 'ID数组不能为空'
				}
			}

			if (!['publish', 'hide', 'delete'].includes(action)) {
				return {
					code: -1,
					message: '不支持的操作类型'
				}
			}

			const results = []
			const now = new Date()

			for (const id of ids) {
				try {
					let result
					if (action === 'delete') {
						result = await collection.doc(id).remove()
						results.push({ id, success: result.deleted > 0, action: 'deleted' })
					} else {
						const updateData = {
							update_time: now
						}
						
						if (action === 'publish') {
							updateData.status = 'published'
							updateData.publish_time = now
						} else if (action === 'hide') {
							updateData.status = 'hidden'
						}

						result = await collection.doc(id).update(updateData)
						results.push({ id, success: result.updated > 0, action: action })
					}
				} catch (error) {
					results.push({ id, success: false, error: error.message })
				}
			}

			// 清除缓存（暂时禁用）
			// await this._clearNewsCache()

			return {
				code: 0,
				message: '批量操作完成',
				data: results
			}
		} catch (error) {
			console.error('批量操作失败:', error)
			return {
				code: -1,
				message: '批量操作失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取相关资讯推荐
	 * @param {String} id 当前资讯ID
	 * @param {Number} limit 推荐数量
	 * @returns {object} 返回相关资讯列表
	 */
	async getRelatedNews(id, limit = 5) {
		try {
			// 获取当前资讯信息
			const currentNews = await collection.doc(id).field({
				category: true,
				tags: true
			}).get()

			if (currentNews.data.length === 0) {
				return {
					code: -1,
					message: '资讯不存在'
				}
			}

			const { category, tags } = currentNews.data[0]

			// 构建相关性查询
			let query = collection.where({
				status: 'published',
				_id: db.command.neq(id) // 排除当前资讯
			})

			// 优先同分类，其次同标签
			if (tags && tags.length > 0) {
				query = query.where(db.command.or([
					{ category: category },
					{ tags: db.command.in(tags) }
				]))
			} else {
				query = query.where({ category: category })
			}

			const result = await query
				.orderBy('read_count', 'desc')
				.limit(limit)
				.field({
					content: false
				})
				.get()

			return {
				code: 0,
				message: '获取成功',
				data: result.data
			}
		} catch (error) {
			console.error('获取相关资讯失败:', error)
			return {
				code: -1,
				message: '获取相关资讯失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取标签云
	 * @param {Number} limit 标签数量
	 * @returns {object} 返回标签统计
	 */
	async getTagCloud(limit = 20) {
		try {
			// 缓存键（暂时禁用缓存）
			// const cacheKey = `${CACHE_PREFIX}tags_${limit}`
			// const cached = await this._getCache(cacheKey)
			// if (cached) {
			// 	return {
			// 		code: 0,
			// 		message: '获取成功（缓存）',
			// 		data: cached
			// 	}
			// }

			const result = await collection
				.aggregate()
				.match({
					status: 'published'
				})
				.unwind('$tags')
				.group({
					_id: '$tags',
					count: { $sum: 1 }
				})
				.sort({
					count: -1
				})
				.limit(limit)
				.end()

			const tags = result.data.map(item => ({
				tag: item._id,
				count: item.count
			}))

			// 标签缓存（暂时禁用）
			// await this._setCache(cacheKey, tags, CACHE_EXPIRE * 2)

			return {
				code: 0,
				message: '获取成功',
				data: tags
			}
		} catch (error) {
			console.error('获取标签云失败:', error)
			return {
				code: -1,
				message: '获取标签云失败',
				error: error.message
			}
		}
	},

	/**
	 * 数据验证
	 * @param {Object} newsData 资讯数据
	 * @returns {Object} 验证结果
	 * @private
	 */
	_validateNewsData(newsData) {
		const errors = []

		if (!newsData.title || newsData.title.trim() === '') {
			errors.push('标题不能为空')
		} else if (newsData.title.length > 100) {
			errors.push('标题长度不能超过100个字符')
		}

		if (!newsData.category) {
			errors.push('分类不能为空')
		} else if (!['warning', 'knowledge', 'news', 'guide'].includes(newsData.category)) {
			errors.push('分类值无效')
		}

		if (!newsData.summary || newsData.summary.trim() === '') {
			errors.push('摘要不能为空')
		} else if (newsData.summary.length > 200) {
			errors.push('摘要长度不能超过200个字符')
		}

		if (!newsData.content || newsData.content.trim() === '') {
			errors.push('内容不能为空')
		}

		if (newsData.tags && Array.isArray(newsData.tags)) {
			if (newsData.tags.length > 10) {
				errors.push('标签数量不能超过10个')
			}
			for (const tag of newsData.tags) {
				if (typeof tag !== 'string' || tag.length > 20) {
					errors.push('标签必须是字符串且长度不超过20个字符')
					break
				}
			}
		}

		return {
			isValid: errors.length === 0,
			errors
		}
	},

	/**
	 * 计算优先级
	 * @param {String} category 分类
	 * @returns {Number} 优先级数值
	 * @private
	 */
	_calculatePriority(category) {
		const priorityMap = {
			'warning': 90,
			'guide': 80,
			'knowledge': 70,
			'news': 60
		}
		return priorityMap[category] || 50
	},

	/**
	 * 发送推送通知
	 * @param {Object} newsData 资讯数据
	 * @private
	 */
	async _sendPushNotification(newsData) {
		try {
			// TODO: 集成uni-push推送服务
			console.log('发送资讯推送通知:', newsData.title)
			
			// 示例推送逻辑
			/*
			const pushData = {
				title: '新资讯发布',
				content: newsData.title,
				payload: {
					type: 'news',
					id: newsData._id,
					category: newsData.category
				}
			}
			
			await uniCloud.importObject('uni-push').sendMessage({
				audience: { tag: [`category_${newsData.category}`] },
				notification: pushData
			})
			*/
		} catch (error) {
			console.error('推送通知失败:', error)
		}
	},

	/**
	 * 获取缓存
	 * @param {String} key 缓存键
	 * @returns {*} 缓存值
	 * @private
	 */
	async _getCache(key) {
		try {
			// TODO: 实现Redis缓存或使用uniCloud内存缓存
			// 这里用简单的内存缓存示例
			return null // 暂时返回null，表示缓存未命中
		} catch (error) {
			console.error('获取缓存失败:', error)
			return null
		}
	},

	/**
	 * 设置缓存
	 * @param {String} key 缓存键
	 * @param {*} value 缓存值
	 * @param {Number} expire 过期时间(毫秒)
	 * @private
	 */
	async _setCache(key, value, expire) {
		try {
			// TODO: 实现Redis缓存或使用uniCloud内存缓存
			console.log('设置缓存:', key, expire)
		} catch (error) {
			console.error('设置缓存失败:', error)
		}
	},

	/**
	 * 清除资讯相关缓存
	 * @private
	 */
	async _clearNewsCache() {
		try {
			// TODO: 清除相关缓存
			console.log('清除资讯缓存')
		} catch (error) {
			console.error('清除缓存失败:', error)
		}
	}
}