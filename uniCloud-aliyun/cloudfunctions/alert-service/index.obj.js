// 预警信息服务云对象
const db = uniCloud.database()
const collection = db.collection('alert_info')

// 云端缓存管理
const cache = {
	data: new Map(), // 使用Map存储缓存数据
	// 生成缓存键
	generateKey: function(userLat, userLng, radius, level, type, status) {
		// 将经纬度四舍五入到3位小数（约100米精度）
		const lat = Math.round(userLat * 1000) / 1000
		const lng = Math.round(userLng * 1000) / 1000
		return `${lat}_${lng}_${radius}_${level || ''}_${type || ''}_${status}`
	},
	// 获取缓存
	get: function(key) {
		const cached = this.data.get(key)
		if (!cached) return null
		
		// 检查是否过期（5分钟）
		const now = Date.now()
		if (now - cached.timestamp > 5 * 60 * 1000) {
			this.data.delete(key)
			return null
		}
		
		console.log('使用云端缓存数据')
		return cached.data
	},
	// 设置缓存
	set: function(key, data) {
		this.data.set(key, {
			data: data,
			timestamp: Date.now()
		})
		
		// 限制缓存数量，最多保存100个
		if (this.data.size > 100) {
			const firstKey = this.data.keys().next().value
			this.data.delete(firstKey)
		}
	},
	// 清除过期缓存
	cleanup: function() {
		const now = Date.now()
		const expireTime = 5 * 60 * 1000
		
		for (const [key, value] of this.data.entries()) {
			if (now - value.timestamp > expireTime) {
				this.data.delete(key)
			}
		}
	}
}

// 获取北京时间的辅助函数
function getBeijingTime() {
	const now = new Date()
	// 获取UTC时间戳，然后加上8小时（北京时间是UTC+8）
	const beijingTime = new Date(now.getTime() + (8 * 60 * 60 * 1000))
	return beijingTime
}

// 计算两个经纬度之间的距离（米） - Haversine公式
function calculateDistance(lat1, lng1, lat2, lng2) {
	const R = 6371000; // 地球半径（米）
	const toRad = (deg) => (deg * Math.PI) / 180;
	
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	
	const a = Math.sin(dLat / 2) ** 2 +
	          Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
	          Math.sin(dLng / 2) ** 2;
	
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	return Math.round(R * c);
}

// 格式化距离显示
function formatDistance(distanceMeters) {
	if (!distanceMeters || typeof distanceMeters !== 'number' || distanceMeters <= 0) {
		return '—'
	}
	if (distanceMeters < 1000) {
		return `${Math.round(distanceMeters)}m`
	}
	const km = distanceMeters / 1000
	if (km < 1) {
		return `${(Math.round(km * 10) / 10).toFixed(1)}km`
	} else if (km < 10) {
		return `${(Math.round(km * 10) / 10).toFixed(1)}km`
	} else {
		return `${Math.round(km)}km`
	}
}

module.exports = {
	_before: function () {
		// 统一预处理
		console.log('Alert service called:', this.getMethodName())
		
		// 定时清理过期缓存（每10次调用清理一次）
		if (Math.random() < 0.1) {
			cache.cleanup()
		}
	},


	/**
	 * 获取预警信息列表
	 * @param {Object} params 查询参数
	 * @param {String} params.level 预警等级过滤
	 * @param {String} params.type 灾害类型过滤
	 * @param {String} params.status 状态过滤
	 * @param {Number} params.page 页码
	 * @param {Number} params.limit 每页数量
	 * @param {Object} params.region 地区过滤
	 * @returns {object} 返回预警列表数据
	 */
	async getAlerts(params = {}) {
		try {
			const {
				level,
				type,
				status = 'active',
				page = 1,
				limit = 20,
				region
			} = params

			let query = collection.where({
				status: status
			})

			// 条件过滤
			if (level) {
				query = query.where({
					level: level
				})
			}

			if (type) {
				query = query.where({
					type: type
				})
			}

			// 地区过滤
			if (region && region.city) {
				query = query.where({
					'region.city': region.city
				})
			}

			// 分页查询
			const result = await query
				.orderBy('priority', 'desc')
				.orderBy('create_time', 'desc')
				.skip((page - 1) * limit)
				.limit(limit)
				.get()

			// 获取总数
			const countResult = await query.count()

			return {
				code: 0,
				message: '获取成功',
				data: {
					list: result.data,
					total: countResult.total,
					page: page,
					limit: limit
				}
			}
		} catch (error) {
			console.error('获取预警信息失败:', error)
			return {
				code: -1,
				message: '获取预警信息失败',
				error: error.message
			}
		}
	},

	/**
	 * 创建预警信息
	 * @param {Object} alertData 预警数据
	 * @returns {object} 返回创建结果
	 */
	async createAlert(alertData) {
		try {
			console.log('云对象接收到的数据:', alertData)
			
			// 数据验证
			if (!alertData.title || !alertData.level || !alertData.type) {
				console.error('数据验证失败: 缺少必要参数', {
					title: !!alertData.title,
					level: !!alertData.level, 
					type: !!alertData.type
				})
				return {
					code: -1,
					message: '缺少必要参数：标题、等级、类型为必填项'
				}
			}

			// 验证预警等级
			const validLevels = ['low', 'medium', 'high', 'critical']
			if (!validLevels.includes(alertData.level)) {
				return {
					code: -1,
					message: `预警等级无效，必须是以下之一: ${validLevels.join(', ')}`
				}
			}

			// 验证灾害类型
			const validTypes = ['earthquake', 'landslide', 'flood', 'typhoon', 'fire', 'other']
			if (!validTypes.includes(alertData.type)) {
				return {
					code: -1,
					message: `灾害类型无效，必须是以下之一: ${validTypes.join(', ')}`
				}
			}

			// 使用北京时间
			const now = getBeijingTime()
			
			// 处理时间字段 - 使用北京时间
			let effectiveTime = now
			let expireTime = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 默认24小时后过期
			
			if (alertData.effective_time) {
				// 如果是Date对象，直接使用；如果是字符串，需要解析
				if (alertData.effective_time instanceof Date) {
					effectiveTime = alertData.effective_time
				} else {
					effectiveTime = new Date(alertData.effective_time)
					if (isNaN(effectiveTime.getTime())) {
						console.error('生效时间格式无效:', alertData.effective_time)
						effectiveTime = now
					}
				}
			}
			
			if (alertData.expire_time) {
				// 如果是Date对象，直接使用；如果是字符串，需要解析
				if (alertData.expire_time instanceof Date) {
					expireTime = alertData.expire_time
				} else {
					expireTime = new Date(alertData.expire_time)
					if (isNaN(expireTime.getTime())) {
						console.error('过期时间格式无效:', alertData.expire_time)
						expireTime = new Date(now.getTime() + 24 * 60 * 60 * 1000)
					}
				}
			}

			// 构建要保存的数据
			const newAlert = {
				title: alertData.title.trim(),
				description: alertData.description ? alertData.description.trim() : '',
				level: alertData.level,
				type: alertData.type,
				region: alertData.region || {},
				status: alertData.status || 'active',
				effective_time: effectiveTime,
				expire_time: expireTime,
				source: alertData.source || '用户上报',
				priority: alertData.priority || this._calculatePriority(alertData.level),
				create_time: now,
				update_time: now
			}

			console.log('准备保存到数据库的数据:', newAlert)

			const result = await collection.add(newAlert)
			console.log('数据库添加结果:', result)

			// 推送通知给相关用户
			try {
				await this._pushNotification(newAlert)
			} catch (pushError) {
				console.error('推送通知失败，但继续执行:', pushError)
			}

			return {
				code: 0,
				message: '创建成功',
				data: {
					id: result.id,
					...newAlert
				}
			}
		} catch (error) {
			console.error('创建预警信息失败:', error)
			console.error('错误堆栈:', error.stack)
			console.error('错误详情:', {
				name: error.name,
				message: error.message,
				code: error.code
			})
			
			// 提供更具体的错误信息
			let errorMessage = '创建预警信息失败'
			if (error.message) {
				if (error.message.includes('permission') || error.message.includes('Permission')) {
					errorMessage = '没有权限创建预警信息，请检查数据库权限配置'
				} else if (error.message.includes('network') || error.message.includes('Network')) {
					errorMessage = '网络连接失败，请检查网络状态'
				} else if (error.message.includes('database') || error.message.includes('Database')) {
					errorMessage = '数据库操作失败：' + error.message
				} else if (error.message.includes('required') || error.message.includes('Required')) {
					errorMessage = '缺少必要字段：' + error.message
				} else {
					errorMessage = '操作失败：' + error.message
				}
			}
			
			return {
				code: -1,
				message: errorMessage,
				error: error.message,
				errorType: error.name || 'UnknownError',
				debugInfo: {
					timestamp: new Date().toISOString(),
					errorCode: error.code
				}
			}
		}
	},

	/**
	 * 更新预警信息
	 * @param {String} id 预警ID
	 * @param {Object} updateData 更新数据
	 * @returns {object} 返回更新结果
	 */
	async updateAlert(id, updateData) {
		try {
			const now = getBeijingTime()
			const result = await collection.doc(id).update({
				...updateData,
				update_time: now
			})

			if (result.updated === 0) {
				return {
					code: -1,
					message: '预警信息不存在'
				}
			}

			return {
				code: 0,
				message: '更新成功',
				data: result
			}
		} catch (error) {
			console.error('更新预警信息失败:', error)
			return {
				code: -1,
				message: '更新预警信息失败',
				error: error.message
			}
		}
	},

	/**
	 * 删除预警信息
	 * @param {String} id 预警ID
	 * @returns {object} 返回删除结果
	 */
	async deleteAlert(id) {
		try {
			const result = await collection.doc(id).remove()

			if (result.deleted === 0) {
				return {
					code: -1,
					message: '预警信息不存在'
				}
			}

			return {
				code: 0,
				message: '删除成功',
				data: result
			}
		} catch (error) {
			console.error('删除预警信息失败:', error)
			return {
				code: -1,
				message: '删除预警信息失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取活跃预警统计
	 * @returns {object} 返回预警统计数据
	 */
	async getAlertStats() {
		try {
			const stats = await db.collection('alert_info')
				.aggregate()
				.match({
					status: 'active'
				})
				.group({
					_id: '$level',
					count: {
						$sum: 1
					}
				})
				.end()

			const result = {
				total: 0,
				high: 0,
				medium: 0,
				low: 0,
				critical: 0
			}

			stats.data.forEach(item => {
				result[item._id] = item.count
				result.total += item.count
			})

			return {
				code: 0,
				message: '获取成功',
				data: result
			}
		} catch (error) {
			console.error('获取预警统计失败:', error)
			return {
				code: -1,
				message: '获取预警统计失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取预警详情
	 * @param {String} id 预警ID
	 * @returns {object} 返回预警详情
	 */
	async getAlertDetail(id) {
		try {
			const result = await collection.doc(id).get()

			if (result.data.length === 0) {
				return {
					code: -1,
					message: '预警信息不存在'
				}
			}

			return {
				code: 0,
				message: '获取成功',
				data: result.data[0]
			}
		} catch (error) {
			console.error('获取预警详情失败:', error)
			return {
				code: -1,
				message: '获取预警详情失败',
				error: error.message
			}
		}
	},

	/**
	 * 获取附近的预警信息（基于用户位置）
	 * @param {Object} params 查询参数
	 * @param {Object} params.userLocation 用户位置 {lat, lng}
	 * @param {Number} params.radius 范围半径（米），默认50000（50km）
	 * @param {String} params.level 预警等级过滤（可选）
	 * @param {String} params.type 灾害类型过滤（可选）
	 * @param {String} params.status 状态过滤，默认'active'
	 * @param {Number} params.page 页码，默认1
	 * @param {Number} params.limit 每页数量，默认20
	 * @returns {object} 返回附近预警列表数据
	 */
	async getNearbyAlerts(params = {}) {
		try {
			const {
				userLocation,
				radius = 50000, // 默认50km
				level,
				type,
				status = 'active',
				page = 1,
				limit = 20,
				useCache = true // 是否使用缓存
			} = params

			const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50)
			const safePage = Math.max(Number(page) || 1, 1)
			const safeRadius = Math.min(Math.max(Number(radius) || 50000, 1000), 100000)

			// 验证用户位置参数
			if (!userLocation || typeof userLocation.lat !== 'number' || typeof userLocation.lng !== 'number') {
				return {
					code: -1,
					message: '用户位置参数无效'
				}
			}

			const userLat = userLocation.lat
			const userLng = userLocation.lng

			console.log(`查询用户位置 (${userLat}, ${userLng}) 附近 ${safeRadius}米 范围内的预警`)

			// 检查缓存
			if (useCache) {
				const cacheKey = cache.generateKey(userLat, userLng, safeRadius, level, type, status)
				const cachedResult = cache.get(cacheKey)
				
				if (cachedResult) {
					// 从缓存中分页返回
					const total = cachedResult.length
					const startIndex = (safePage - 1) * safeLimit
					const endIndex = startIndex + safeLimit
					const paginatedList = cachedResult.slice(startIndex, endIndex)
					
					return {
						code: 0,
						message: '获取成功（缓存）',
						data: {
							list: paginatedList,
							total: total,
							page: safePage,
							limit: safeLimit,
							userLocation: {
								lat: userLat,
								lng: userLng
							},
							radius: safeRadius,
							fromCache: true
						}
					}
				}
			}

			// 粗筛选：计算矩形范围（优化查询性能）
			// 1度纬度约等于111km，所以radius米对应的度数
			const latRange = safeRadius / 111000
			const lngRange = safeRadius / (111000 * Math.cos(userLat * Math.PI / 180))

			console.log(`粗筛选范围 - 纬度: ±${latRange.toFixed(4)}度, 经度: ±${lngRange.toFixed(4)}度`)

			// 构建查询条件（优化：组合条件一次性查询）
			const whereConditions = {
				status: status
			}
			
			// 添加位置范围条件
			// 注意：由于数据库可能有两种结构（region.lat 或 region.coordinates.lat），
			// 我们在粗筛选时不过滤位置，而是在精筛选时处理
			// 这样可以兼容两种数据结构
			
			// 添加可选过滤条件
			if (level) {
				whereConditions.level = level
			}
			if (type) {
				whereConditions.type = type
			}

			// 构建查询
			const query = collection.where(whereConditions)

			// 查询符合粗筛选条件的数据
			// 优化：添加字段投影，只查询必要字段
			const result = await query
				.field({
					_id: true,
					title: true,
					description: true,
					level: true,
					type: true,
					status: true,
					region: true,
					priority: true,
					create_time: true,
					effective_time: true,
					expire_time: true,
					source: true,
					update_time: true
				})
				.orderBy('priority', 'desc')
				.orderBy('create_time', 'desc')
				.limit(500) // 优化：减少查询量到500条
				.get()

			console.log(`粗筛选得到 ${result.data.length} 条预警`)

			// 精筛选：计算精确距离，过滤真正在范围内的数据
			const alertsWithDistance = result.data
				.map(alert => {
					// 检查预警是否有位置信息（支持两种数据结构）
					let alertLat, alertLng
					
					if (alert.region?.coordinates?.lat && alert.region?.coordinates?.lng) {
						// 新结构：region.coordinates.lat
						alertLat = alert.region.coordinates.lat
						alertLng = alert.region.coordinates.lng
					} else if (alert.region?.lat && alert.region?.lng) {
						// 旧结构：region.lat
						alertLat = alert.region.lat
						alertLng = alert.region.lng
					} else {
						return null
					}

					// 计算距离
					const distance = calculateDistance(
						userLat,
						userLng,
						alertLat,
						alertLng
					)

					// 只保留在范围内的预警
					if (distance <= safeRadius) {
						return {
							...alert,
							distance: distance,
							distanceText: formatDistance(distance)
						}
					}

					return null
				})
				.filter(alert => alert !== null)

			console.log(`精筛选得到 ${alertsWithDistance.length} 条预警`)

			// 排序：优先级 → 距离 → 时间
			alertsWithDistance.sort((a, b) => {
				// 首先按优先级降序
				if (a.priority !== b.priority) {
					return b.priority - a.priority
				}
				// 其次按距离升序
				if (a.distance !== b.distance) {
					return a.distance - b.distance
				}
				// 最后按创建时间降序
				return new Date(b.create_time) - new Date(a.create_time)
			})

			// 缓存完整结果（用于后续分页）
			if (useCache) {
				const cacheKey = cache.generateKey(userLat, userLng, safeRadius, level, type, status)
				cache.set(cacheKey, alertsWithDistance)
			}

			// 分页
			const total = alertsWithDistance.length
			const startIndex = (safePage - 1) * safeLimit
			const endIndex = startIndex + safeLimit
			const paginatedList = alertsWithDistance.slice(startIndex, endIndex)

			console.log(`返回第 ${safePage} 页，共 ${paginatedList.length} 条预警`)

			return {
				code: 0,
				message: '获取成功',
				data: {
					list: paginatedList,
					total: total,
					page: safePage,
					limit: safeLimit,
					userLocation: {
						lat: userLat,
						lng: userLng
					},
					radius: safeRadius,
					fromCache: false
				}
			}
		} catch (error) {
			console.error('获取附近预警信息失败:', error)
			
			// 详细错误分类
			let errorMessage = '获取附近预警信息失败'
			let errorCode = -1
			
			if (error.message) {
				if (error.message.includes('timeout') || error.message.includes('超时')) {
					errorMessage = '查询超时，请稍后重试'
					errorCode = -2
				} else if (error.message.includes('network') || error.message.includes('网络')) {
					errorMessage = '网络连接失败，请检查网络'
					errorCode = -3
				} else if (error.message.includes('permission') || error.message.includes('权限')) {
					errorMessage = '数据库权限不足'
					errorCode = -4
				} else if (error.message.includes('index') || error.message.includes('索引')) {
					errorMessage = '数据库索引错误，请联系管理员'
					errorCode = -5
				}
			}
			
			return {
				code: errorCode,
				message: errorMessage,
				error: error.message,
				timestamp: Date.now()
			}
		}
	},

	/**
	 * 批量更新预警状态
	 * @param {Array} ids 预警ID数组
	 * @param {String} status 新状态
	 * @returns {object} 返回批量更新结果
	 */
	async batchUpdateStatus(ids, status) {
		try {
			const now = getBeijingTime()
			const results = []

			for (const id of ids) {
				try {
					const result = await collection.doc(id).update({
						status: status,
						update_time: now
					})
					results.push({ id, success: true, updated: result.updated })
				} catch (error) {
					results.push({ id, success: false, error: error.message })
				}
			}

			return {
				code: 0,
				message: '批量更新完成',
				data: results
			}
		} catch (error) {
			console.error('批量更新失败:', error)
			return {
				code: -1,
				message: '批量更新失败',
				error: error.message
			}
		}
	},

	/**
	 * 计算预警优先级
	 * @param {String} level 预警等级
	 * @returns {Number} 优先级数值
	 * @private
	 */
	_calculatePriority(level) {
		const priorityMap = {
			'critical': 100,
			'high': 80,
			'medium': 60,
			'low': 40
		}
		return priorityMap[level] || 40
	},

	/**
	 * 推送通知
	 * @param {Object} alertData 预警数据
	 * @private
	 */
	async _pushNotification(alertData) {
		// TODO: 实现推送通知逻辑
		// 可以集成uni-push或其他推送服务
		console.log('推送预警通知:', alertData.title)
		
		try {
			// 这里可以添加具体的推送逻辑
			// 例如：根据预警等级和地区推送给相关用户
			const pushData = {
				title: `${this._getLevelText(alertData.level)}预警`,
				content: alertData.title,
				payload: {
					type: 'alert',
					id: alertData._id,
					level: alertData.level
				}
			}
			
			// 示例推送逻辑（需要配置uni-push）
			// await uniCloud.importObject('uni-push').sendMessage(pushData)
			
		} catch (error) {
			console.error('推送通知失败:', error)
		}
	},

	/**
	 * 获取等级文本
	 * @param {String} level 等级
	 * @returns {String} 等级文本
	 * @private
	 */
	_getLevelText(level) {
		const levelMap = {
			'critical': '紧急',
			'high': '高级',
			'medium': '中级',
			'low': '低级'
		}
		return levelMap[level] || level
	}
}
