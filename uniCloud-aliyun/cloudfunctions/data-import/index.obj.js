// 资讯数据导入云对象
const db = uniCloud.database()

module.exports = {
	_before: function () {
		console.log('数据导入服务调用:', this.getMethodName())
	},

	/**
	 * 导入6条测试资讯数据
	 * @returns {Object} 导入结果
	 */
	async importNewsData() {
		try {
			const collection = db.collection('news_info')
			
			console.log('开始导入测试数据...')
			
			// 检查是否已有数据
			const existingCount = await collection.count()
			console.log('当前数据库记录数:', existingCount.total)
			
			if (existingCount.total > 0) {
				return {
					code: -1,
					message: `数据库中已存在 ${existingCount.total} 条资讯数据，请先清空后再导入`,
					data: {
						existingCount: existingCount.total
					}
				}
			}

			// 6条精选测试数据
			const testData = [
				{
					title: "山体滑坡预警：重点地区发布橙色预警",
					summary: "根据气象部门监测，多个山区可能出现强降雨，存在山体滑坡风险，请居民注意防范，做好转移准备。",
					content: "据气象台最新监测数据显示，受冷暖空气交汇影响，未来24小时内，西南山区将迎来持续性强降雨天气。本次降雨过程具有持续时间长、累计雨量大的特点，部分地区可能出现暴雨到大暴雨。\n\n地质灾害监测中心提醒：山区居民要密切关注天气预报和地质灾害预警信息，提前做好防范准备。如发现山体出现裂缝、滑坡前兆等异常情况，应立即撤离到安全地带。\n\n防范措施：\n1. 及时关注预警信息\n2. 准备好应急物资\n3. 熟悉撤离路线\n4. 保持通讯畅通",
					category: "warning",
					tags: ["山体滑坡", "橙色预警", "强降雨", "地质灾害"],
					author: "地质灾害监测中心",
					source: "地质灾害监测中心",
					status: "published",
					priority: 90,
					read_count: 1250,
					like_count: 85,
					publish_time: new Date('2025-01-15 14:30:00'),
					create_time: new Date('2025-01-15 14:00:00'),
					update_time: new Date('2025-01-15 14:00:00')
				},
				{
					title: "地质灾害避险知识科普",
					summary: "了解地质灾害的类型、成因和避险方法，提高自我保护意识，关键时刻能救命。",
					content: "地质灾害是指由于自然或人为因素引发的危害人民生命和财产安全的地质事件。常见的地质灾害包括滑坡、泥石流、地面沉降、地震等。\n\n一、滑坡避险要点：\n1. 识别滑坡前兆：山体裂缝、泉水异常、动物异常\n2. 避险方向：向两侧逃生，不要顺坡跑\n3. 保护头部，避开危险建筑\n\n二、泥石流避险要点：\n1. 向垂直于泥石流方向的两侧高地撤离\n2. 不要在沟谷内停留\n3. 雨季注意天气变化\n\n三、地震避险要点：\n1. 室内：蹲下、掩护、抓牢\n2. 室外：远离建筑物\n3. 地震后迅速撤离到空旷地带",
					category: "knowledge",
					tags: ["避险知识", "地质灾害", "安全科普", "防灾减灾"],
					author: "安全科普专家",
					source: "安全科普中心",
					status: "published",
					priority: 70,
					read_count: 890,
					like_count: 120,
					publish_time: new Date('2025-01-15 12:00:00'),
					create_time: new Date('2025-01-15 11:30:00'),
					update_time: new Date('2025-01-15 11:30:00')
				},
				{
					title: "最新地质灾害监测技术应用",
					summary: "介绍最新的地质灾害监测技术和设备，利用现代科技提高预警能力和准确率。",
					content: "随着科技的不断进步，地质灾害监测技术也在不断发展。目前，我国已建立起较为完善的地质灾害监测预警体系。\n\n一、监测技术：\n1. 北斗高精度定位监测系统\n2. InSAR雷达干涉测量技术\n3. 无人机巡查技术\n4. 物联网传感器网络\n\n二、预警系统：\n1. 实时数据采集与传输\n2. 智能分析与预警\n3. 多渠道预警信息发布\n4. 应急响应联动机制\n\n三、应用成果：\n通过技术升级，预警准确率已提升至95%以上，预警时间提前2-4小时，为群众撤离争取了宝贵时间。",
					category: "news",
					tags: ["监测技术", "科技创新", "预警系统", "北斗定位"],
					author: "科技日报记者",
					source: "科技日报",
					status: "published",
					priority: 60,
					read_count: 756,
					like_count: 65,
					publish_time: new Date('2025-01-15 10:30:00'),
					create_time: new Date('2025-01-15 10:00:00'),
					update_time: new Date('2025-01-15 10:00:00')
				},
				{
					title: "暴雨天气避险指南",
					summary: "暴雨天气下的避险措施和注意事项，确保人身安全，减少财产损失。",
					content: "暴雨天气容易引发城市内涝、山洪、泥石流等灾害，掌握正确的避险方法至关重要。\n\n一、暴雨期间注意事项：\n1. 尽量减少外出\n2. 远离低洼地带\n3. 避开地下通道、涵洞\n4. 不要在大树下避雨\n5. 远离高压线和电气设备\n\n二、城市内涝避险：\n1. 不要在积水中行走\n2. 远离窨井、雨水篦子\n3. 低层住户做好防水措施\n4. 地下车库车辆及时转移\n\n三、山区暴雨避险：\n1. 警惕山洪、泥石流\n2. 不要在山谷、河道停留\n3. 及时向高处转移\n4. 保持通讯畅通\n\n四、应急物资准备：\n手电筒、收音机、应急食品、饮用水、急救药品、重要证件等。",
					category: "guide",
					tags: ["暴雨", "避险指南", "城市内涝", "应急准备"],
					author: "应急管理专家",
					source: "应急管理部",
					status: "published",
					priority: 80,
					read_count: 1120,
					like_count: 98,
					publish_time: new Date('2025-01-15 09:15:00'),
					create_time: new Date('2025-01-15 09:00:00'),
					update_time: new Date('2025-01-15 09:00:00')
				},
				{
					title: "地震避险要点总结",
					summary: "地震发生时的正确避险方法和注意事项，掌握自救互救技能。",
					content: "地震是破坏性极强的自然灾害，掌握正确的避险方法可以最大限度减少伤亡。\n\n一、地震时的避险原则：\n1. 保持镇定，不要慌乱\n2. 就近躲避，震后迅速撤离\n3. 蹲下、掩护、抓牢\n\n二、室内避险：\n1. 躲在坚固的桌子下、墙角\n2. 保护头颈部\n3. 远离窗户、吊灯、书架\n4. 不要使用电梯\n\n三、室外避险：\n1. 远离建筑物、树木、电线杆\n2. 在空旷地蹲下或趴下\n3. 保护头部\n\n四、震后自救：\n1. 检查是否受伤\n2. 关闭燃气、电源\n3. 撤离到安全地带\n4. 不要返回危险建筑\n5. 等待救援时保存体力",
					category: "knowledge",
					tags: ["地震", "避险要点", "自救互救", "应急避险"],
					author: "地震局专家",
					source: "地震局",
					status: "published",
					priority: 75,
					read_count: 1340,
					like_count: 156,
					publish_time: new Date('2025-01-14 16:45:00'),
					create_time: new Date('2025-01-14 16:30:00'),
					update_time: new Date('2025-01-14 16:30:00')
				},
				{
					title: "地质灾害预警系统升级完成",
					summary: "新一代地质灾害预警系统正式投入使用，预警准确率提升至95%以上，响应速度更快。",
					content: "经过一年多的技术攻关和系统开发，新一代地质灾害预警系统已于近日正式投入使用。该系统集成了多种先进技术，实现了对地质灾害的全天候、全方位监测。\n\n一、系统特点：\n1. 预警准确率达95%以上\n2. 预警时间提前2-4小时\n3. 覆盖范围扩大30%\n4. 多渠道信息发布\n\n二、技术创新：\n1. 北斗+5G融合监测\n2. 人工智能预警算法\n3. 大数据分析平台\n4. 边缘计算技术\n\n三、实际应用：\n系统投入使用以来，已成功预警地质灾害50余起，转移群众2000余人，避免了重大人员伤亡。",
					category: "news",
					tags: ["预警系统", "技术升级", "智能监测", "防灾减灾"],
					author: "新闻中心",
					source: "官方新闻",
					status: "published",
					priority: 65,
					read_count: 2340,
					like_count: 210,
					publish_time: new Date('2025-01-14 08:05:00'),
					create_time: new Date('2025-01-14 08:00:00'),
					update_time: new Date('2025-01-14 08:00:00')
				}
			]

			console.log('准备插入数据，共', testData.length, '条')

			// 批量插入数据
			const result = await collection.add(testData)
			
			console.log('数据插入成功:', result)

			return {
				code: 0,
				message: '测试数据导入成功',
				data: {
					inserted: testData.length,
					ids: result.ids || []
				}
			}
		} catch (error) {
			console.error('导入数据失败:', error)
			return {
				code: -1,
				message: '导入数据失败',
				error: error.message,
				stack: error.stack
			}
		}
	},

	/**
	 * 清空资讯数据
	 * @returns {Object} 清空结果
	 */
	async clearNewsData() {
		try {
			const collection = db.collection('news_info')
			
			console.log('开始清空数据...')
			
			// 获取所有数据
			const allData = await collection.get()
			
			if (allData.data.length === 0) {
				return {
					code: 0,
					message: '数据库已经是空的',
					data: { deleted: 0 }
				}
			}

			console.log('找到', allData.data.length, '条数据，准备删除...')

			// 删除所有数据
			const deletePromises = allData.data.map(item => 
				collection.doc(item._id).remove()
			)
			
			await Promise.all(deletePromises)
			
			console.log('数据清空完成')
			
			return {
				code: 0,
				message: '数据清空成功',
				data: {
					deleted: allData.data.length
				}
			}
		} catch (error) {
			console.error('清空数据失败:', error)
			return {
				code: -1,
				message: '清空数据失败',
				error: error.message
			}
		}
	},

	/**
	 * 重置数据（清空后重新导入）
	 * @returns {Object} 重置结果
	 */
	async resetNewsData() {
		try {
			console.log('开始重置数据...')
			
			// 先清空
			const clearResult = await this.clearNewsData()
			if (clearResult.code !== 0) {
				return clearResult
			}

			console.log('清空完成，开始导入新数据...')

			// 再导入
			const importResult = await this.importNewsData()
			
			if (importResult.code !== 0) {
				return importResult
			}
			
			return {
				code: 0,
				message: '数据重置成功',
				data: {
					deleted: clearResult.data.deleted,
					inserted: importResult.data.inserted
				}
			}
		} catch (error) {
			console.error('重置数据失败:', error)
			return {
				code: -1,
				message: '重置数据失败',
				error: error.message
			}
		}
	}
}
