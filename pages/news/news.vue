<template>
	<view class="web-container">
		<!-- 顶部导航栏 -->
		<WebNavBar />
		
		<!-- 侧边栏 -->
		<WebSidebar />
		
		<!-- 主内容区 -->
		<view class="main-wrapper">
			<view class="content-container">
				<!-- 页面标题区域 -->
				<view class="page-header">
					<view class="header-content">
						<view class="header-icon">📋</view>
						<view class="header-text">
							<text class="header-title">安全资讯</text>
							<text class="header-subtitle">最新地质灾害信息和安全知识科普</text>
						</view>
					</view>
					
					<!-- 搜索栏 -->
					<view class="header-search">
						<view class="search-input-wrapper">
							<text class="search-icon">🔍</text>
							<input 
								class="search-input" 
								placeholder="搜索资讯内容、标签..." 
								v-model="searchText"
								@input="onSearchInput"
								@confirm="handleSearch"
							/>
							<text 
								v-if="searchText" 
								class="clear-icon" 
								@click="clearSearch"
							>✕</text>
						</view>
						
						<!-- 搜索结果统计 -->
						<view v-if="searchText && !loading" class="search-stats">
							<text>找到 <text class="stats-number">{{ filteredNews.length }}</text> 条相关资讯</text>
						</view>
					</view>
				</view>

				<!-- 分类标签栏 -->
				<view class="category-bar">
					<view 
						class="category-item" 
						:class="{ active: activeCategory === 'all' }"
						@click="switchCategory('all')"
					>
						<text class="category-text">全部</text>
					</view>
					<view 
						class="category-item" 
						:class="{ active: activeCategory === 'warning' }"
						@click="switchCategory('warning')"
					>
						<text class="category-icon">⚠️</text>
						<text class="category-text">预警信息</text>
					</view>
					<view 
						class="category-item" 
						:class="{ active: activeCategory === 'knowledge' }"
						@click="switchCategory('knowledge')"
					>
						<text class="category-icon">📖</text>
						<text class="category-text">安全知识</text>
					</view>
					<view 
						class="category-item" 
						:class="{ active: activeCategory === 'news' }"
						@click="switchCategory('news')"
					>
						<text class="category-icon">📰</text>
						<text class="category-text">新闻动态</text>
					</view>
					<view 
						class="category-item" 
						:class="{ active: activeCategory === 'guide' }"
						@click="switchCategory('guide')"
					>
						<text class="category-icon">🛡️</text>
						<text class="category-text">避险指南</text>
					</view>
				</view>

				<!-- 主内容区域：三栏布局 -->
				<view class="content-layout">
					<!-- 左栏：资讯列表 -->
					<view class="news-column">
						<!-- 加载中 -->
						<view v-if="loading" class="loading-state">
							<view class="loading-spinner"></view>
							<text class="loading-text">正在加载资讯...</text>
						</view>
						
						<!-- 空状态 -->
						<view v-else-if="filteredNews.length === 0" class="empty-state">
							<view class="empty-icon">📭</view>
							<text class="empty-title">暂无资讯内容</text>
							<text class="empty-desc">当前分类下暂无相关资讯</text>
							<view class="empty-btn" @click="importTestData">
								<text class="btn-icon">📥</text>
								<text>导入测试数据</text>
							</view>
						</view>
						
						<!-- 资讯卡片列表 -->
						<view v-else class="news-grid">
							<view 
								class="news-card" 
								v-for="(item, index) in filteredNews" 
								:key="item.id || index"
								@click="viewNewsDetail(item)"
							>
								<view class="card-image">
									<text class="image-icon">{{ item.icon }}</text>
									<view class="card-category" :class="item.category">
										{{ item.categoryText }}
									</view>
								</view>
								<view class="card-content">
									<text class="card-title">{{ item.title }}</text>
									<text class="card-desc">{{ item.description }}</text>
									<view class="card-footer">
										<view class="card-meta">
											<text class="meta-source">{{ item.source }}</text>
											<text class="meta-time">{{ item.time }}</text>
										</view>
										<text class="meta-views">👁 {{ item.views }}</text>
									</view>
								</view>
							</view>
						</view>
					</view>

					<!-- 右栏：热门推荐和知识卡片 -->
					<view class="side-column">
						<!-- 热门推荐 -->
						<view class="side-card hot-card">
							<view class="side-card-header">
								<text class="side-card-icon">🔥</text>
								<text class="side-card-title">热门推荐</text>
							</view>
							<view class="hot-list">
								<view 
									class="hot-item" 
									v-for="(item, index) in hotNews" 
									:key="index" 
									@click="viewNewsDetail(item)"
								>
									<view class="hot-rank" :class="{ top: index < 3 }">{{ index + 1 }}</view>
									<view class="hot-content">
										<text class="hot-title">{{ item.title }}</text>
										<view class="hot-meta">
											<text class="hot-views">👁 {{ item.views }}</text>
										</view>
									</view>
								</view>
							</view>
						</view>

						<!-- 安全知识 -->
						<view class="side-card knowledge-card">
							<view class="side-card-header">
								<text class="side-card-icon">💡</text>
								<text class="side-card-title">安全知识</text>
							</view>
							<view class="knowledge-list">
								<view 
									class="knowledge-item" 
									v-for="(card, index) in knowledgeCards" 
									:key="index" 
									@click="viewKnowledge(card)"
								>
									<view class="knowledge-icon">{{ card.icon }}</view>
									<view class="knowledge-content">
										<text class="knowledge-title">{{ card.title }}</text>
										<text class="knowledge-desc">{{ card.description }}</text>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 资讯详情弹窗 -->
		<view v-if="showDetail" class="modal-overlay" @click="closeDetail">
			<view class="modal-content detail-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">{{ selectedNews?.title }}</text>
					<text class="modal-close" @click="closeDetail">✕</text>
				</view>
				<view class="modal-body">
					<view class="detail-meta">
						<text class="detail-category" :class="selectedNews?.category">{{ selectedNews?.categoryText }}</text>
						<text class="detail-time">{{ selectedNews?.time }}</text>
					</view>
					<view class="detail-content">
						<text class="detail-text">{{ selectedNews?.content || selectedNews?.description }}</text>
					</view>
					<view class="detail-footer">
						<text class="detail-source">来源：{{ selectedNews?.source }}</text>
						<text class="detail-views">阅读：{{ selectedNews?.views }}</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import WebNavBar from '@/components/WebNavBar.vue'
import WebSidebar from '@/components/WebSidebar.vue'
import newsService from '@/services/newsService.js'

// 搜索和分类
const searchText = ref('')
const activeCategory = ref('all')
const loading = ref(false)

// 资讯数据
const newsList = ref([])
const selectedNews = ref(null)
const showDetail = ref(false)

// 热门推荐
const hotNews = ref([])

// 安全知识卡片
const knowledgeCards = ref([
	{
		title: '山体滑坡避险',
		description: '了解山体滑坡的征兆和避险方法',
		icon: '🏔️'
	},
	{
		title: '泥石流防范',
		description: '泥石流灾害的预防和应对措施',
		icon: '🌊'
	},
	{
		title: '地面沉降监测',
		description: '地面沉降的监测方法和预警机制',
		icon: '📊'
	},
	{
		title: '应急物资准备',
		description: '地质灾害应急物资清单和准备方法',
		icon: '🛡️'
	}
])

// 过滤后的资讯
const filteredNews = computed(() => {
	console.log('🔍 开始过滤资讯...')
	console.log('📋 原始资讯列表长度:', newsList.value?.length || 0)
	console.log('🏷️ 当前分类:', activeCategory.value)
	console.log('🔎 搜索关键词:', searchText.value)
	
	let result = newsList.value || []
	
	// 按分类筛选
	if (activeCategory.value !== 'all') {
		const beforeFilter = result.length
		result = result.filter(item => item.category === activeCategory.value)
		console.log(`🏷️ 分类筛选: ${beforeFilter} -> ${result.length}`)
	}
	
	// 按搜索关键词筛选
	if (searchText.value) {
		const keyword = searchText.value.toLowerCase()
		const beforeFilter = result.length
		result = result.filter(item => 
			item.title?.toLowerCase().includes(keyword) ||
			item.description?.toLowerCase().includes(keyword) ||
			item.content?.toLowerCase().includes(keyword)
		)
		console.log(`🔎 关键词筛选: ${beforeFilter} -> ${result.length}`)
	}
	
	console.log('✅ 最终过滤结果数量:', result.length)
	return result
})

// 获取资讯数据
const fetchNews = async () => {
	try {
		loading.value = true
		// 使用正确的方法名 getNews
		const data = await newsService.getNews({
			category: activeCategory.value === 'all' ? undefined : activeCategory.value,
			limit: 50
		})
		
		console.log('📦 获取到的资讯数据:', data)
		console.log('📦 数据类型:', typeof data)
		console.log('📦 是否为数组:', Array.isArray(data))
		
		// 处理不同的数据结构
		let newsList_raw = []
		if (Array.isArray(data)) {
			newsList_raw = data
		} else if (data && typeof data === 'object') {
			// 可能是 {list: [], total: 0} 或 {data: []} 这样的结构
			if (Array.isArray(data.list)) {
				newsList_raw = data.list
			} else if (Array.isArray(data.data)) {
				newsList_raw = data.data
			} else if (Array.isArray(data.items)) {
				newsList_raw = data.items
			} else {
				console.warn('⚠️ 未知的数据结构:', data)
				newsList_raw = []
			}
		}
		
		console.log('📦 处理后的原始列表:', newsList_raw)
		console.log('📦 原始列表长度:', newsList_raw.length)
		
		if (newsList_raw.length > 0) {
			// 格式化资讯数据用于显示
			newsList.value = newsList_raw.map(item => formatNewsItem(item))
			console.log('✅ 格式化后的资讯列表:', newsList.value)
		} else {
			console.warn('⚠️ 没有资讯数据')
			newsList.value = []
		}
		
		// 获取热门资讯
		try {
			const hotData = await newsService.getHotNews(5)
			console.log('🔥 热门资讯数据:', hotData)
			
			let hotList_raw = []
			if (Array.isArray(hotData)) {
				hotList_raw = hotData
			} else if (hotData && typeof hotData === 'object') {
				if (Array.isArray(hotData.list)) {
					hotList_raw = hotData.list
				} else if (Array.isArray(hotData.data)) {
					hotList_raw = hotData.data
				}
			}
			
			if (hotList_raw.length > 0) {
				hotNews.value = hotList_raw.map(item => formatNewsItem(item))
			} else {
				// 使用本地数据排序
				hotNews.value = [...newsList.value]
					.sort((a, b) => (b.views || b.read_count || 0) - (a.views || a.read_count || 0))
					.slice(0, 5)
			}
		} catch (hotError) {
			console.log('获取热门资讯失败，使用本地排序:', hotError.message)
			// 如果获取热门资讯失败，使用本地数据排序
			hotNews.value = [...newsList.value]
				.sort((a, b) => (b.views || b.read_count || 0) - (a.views || a.read_count || 0))
				.slice(0, 5)
		}
		
		console.log('✅ 最终资讯列表数量:', newsList.value.length)
		console.log('✅ 最终热门列表数量:', hotNews.value.length)
		
	} catch (error) {
		console.error('❌ 获取资讯失败:', error)
		// 如果云端获取失败，显示友好提示
		uni.showToast({
			title: '暂无资讯数据',
			icon: 'none'
		})
		newsList.value = []
		hotNews.value = []
	} finally {
		loading.value = false
	}
}

// 格式化资讯项
const formatNewsItem = (item) => {
	console.log('🔄 格式化资讯项:', item)
	
	// 获取资讯分类图标和文本
	const categoryMap = {
		'warning': { text: '预警信息', icon: '⚠️' },
		'knowledge': { text: '安全知识', icon: '📖' },
		'news': { text: '新闻动态', icon: '📰' },
		'guide': { text: '避险指南', icon: '🛡️' }
	}
	
	const categoryInfo = categoryMap[item.category] || { text: '其他', icon: '📋' }
	
	const formatted = {
		id: item._id || item.id,
		title: item.title || '未命名资讯',
		description: item.summary || item.content?.substring(0, 100) || '暂无描述',
		content: item.content || item.summary,
		category: item.category || 'news',
		categoryText: categoryInfo.text,
		icon: categoryInfo.icon,
		source: item.source || '生命线',
		time: formatTime(item.publish_time || item.create_time),
		views: item.read_count || item.views || 0,
		read_count: item.read_count || 0
	}
	
	console.log('✅ 格式化后的资讯项:', formatted)
	return formatted
}

// 格式化时间
const formatTime = (timestamp) => {
	if (!timestamp) return '刚刚'
	
	const date = new Date(timestamp)
	const now = new Date()
	const diff = now - date
	
	if (diff < 60000) return '刚刚'
	if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
	if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
	if (diff < 2592000000) return `${Math.floor(diff / 86400000)}天前`
	
	return date.toLocaleDateString('zh-CN')
}

// 切换分类
const switchCategory = (category) => {
	activeCategory.value = category
	fetchNews()
}

// 搜索相关
const onSearchInput = () => {
	// 搜索防抖可以在这里实现
}

const handleSearch = () => {
	// 处理搜索
}

const clearSearch = () => {
	searchText.value = ''
}

// 查看资讯详情
const viewNewsDetail = (item) => {
	selectedNews.value = item
	showDetail.value = true
}

const closeDetail = () => {
	showDetail.value = false
}

// 查看知识详情
const viewKnowledge = (card) => {
	uni.showModal({
		title: card.title,
		content: card.description,
		showCancel: false
	})
}

// 导入测试数据
const importTestData = async () => {
	uni.showModal({
		title: '导入测试数据',
		content: '此功能需要配置云函数。当前可以手动在uniCloud控制台中导入测试数据。',
		confirmText: '我知道了',
		showCancel: false
	})
}

onMounted(() => {
	fetchNews()
})

onShow(() => {
	// 页面显示时刷新
})
</script>

<style scoped>
.web-container {
	min-height: 100vh;
	background: #f5f7fa;
}

.main-wrapper {
	margin-left: 240px;
	margin-top: 70px;
	min-height: calc(100vh - 70px);
	transition: margin-left 0.3s ease;
}

.content-container {
	max-width: 1400px;
	margin: 0 auto;
	padding: 30px;
}

/* 页面头部 */
.page-header {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 16px;
	padding: 24px;
	margin-bottom: 24px;
	color: white;
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 30px;
}

.header-content {
	display: flex;
	align-items: center;
	gap: 16px;
}

.header-icon {
	width: 60px;
	height: 60px;
	background: rgba(255, 255, 255, 0.2);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 32px;
}

.header-text {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.header-title {
	font-size: 28px;
	font-weight: 700;
}

.header-subtitle {
	font-size: 14px;
	opacity: 0.9;
}

.header-search {
	flex: 1;
	max-width: 500px;
}

.search-input-wrapper {
	display: flex;
	align-items: center;
	gap: 12px;
	background: rgba(255, 255, 255, 0.2);
	padding: 12px 20px;
	border-radius: 25px;
	transition: all 0.3s ease;
}

.search-input-wrapper:hover {
	background: rgba(255, 255, 255, 0.3);
}

.search-icon {
	font-size: 18px;
}

.search-input {
	flex: 1;
	background: transparent;
	border: none;
	outline: none;
	color: white;
	font-size: 15px;
}

.search-input::placeholder {
	color: rgba(255, 255, 255, 0.7);
}

.clear-icon {
	font-size: 18px;
	cursor: pointer;
	padding: 4px;
}

.search-stats {
	margin-top: 8px;
	font-size: 13px;
	opacity: 0.9;
}

.stats-number {
	font-weight: 700;
	font-size: 14px;
}

/* 分类栏 */
.category-bar {
	display: flex;
	gap: 12px;
	margin-bottom: 24px;
	background: white;
	padding: 16px 20px;
	border-radius: 16px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.category-item {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 10px 20px;
	border-radius: 20px;
	background: #f5f5f5;
	cursor: pointer;
	transition: all 0.3s ease;
}

.category-item:hover {
	background: #e8e8e8;
	transform: translateY(-2px);
}

.category-item.active {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
}

.category-icon {
	font-size: 16px;
}

.category-text {
	font-size: 14px;
	font-weight: 500;
}

/* 内容布局 */
.content-layout {
	display: grid;
	grid-template-columns: 1fr 360px;
	gap: 24px;
}

/* 资讯列表 */
.news-column {
	min-height: 400px;
}

.news-grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 16px;
}

.news-card {
	background: white;
	border-radius: 12px;
	overflow: hidden;
	cursor: pointer;
	transition: all 0.3s ease;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.news-card:hover {
	transform: translateY(-4px);
	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.card-image {
	position: relative;
	height: 100px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	display: flex;
	align-items: center;
	justify-content: center;
}

.image-icon {
	font-size: 36px;
}

.card-category {
	position: absolute;
	top: 8px;
	right: 8px;
	padding: 3px 10px;
	border-radius: 10px;
	font-size: 11px;
	font-weight: 600;
	background: rgba(255, 255, 255, 0.9);
}

.card-category.warning { color: #ff6b6b; }
.card-category.knowledge { color: #4facfe; }
.card-category.news { color: #43e97b; }
.card-category.guide { color: #fa709a; }

.card-content {
	padding: 12px;
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.card-title {
	font-size: 14px;
	font-weight: 600;
	color: #333;
	line-height: 1.4;
	overflow: hidden;
	text-overflow: ellipsis;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	line-clamp: 2;
	-webkit-box-orient: vertical;
}

.card-desc {
	font-size: 12px;
	color: #666;
	line-height: 1.4;
	overflow: hidden;
	text-overflow: ellipsis;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	line-clamp: 2;
	-webkit-box-orient: vertical;
}

.card-footer {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-top: 6px;
	padding-top: 8px;
	border-top: 1px solid #f0f0f0;
}

.card-meta {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.meta-source {
	font-size: 11px;
	color: #999;
}

.meta-time {
	font-size: 10px;
	color: #bbb;
}

.meta-views {
	font-size: 11px;
	color: #999;
}

/* 侧边栏 */
.side-column {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.side-card {
	background: white;
	border-radius: 12px;
	padding: 20px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.side-card-header {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 16px;
	padding-bottom: 12px;
	border-bottom: 2px solid #f0f0f0;
}

.side-card-icon {
	font-size: 20px;
}

.side-card-title {
	font-size: 16px;
	font-weight: 600;
	color: #333;
}

/* 热门推荐 */
.hot-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.hot-item {
	display: flex;
	gap: 12px;
	padding: 12px;
	border-radius: 8px;
	background: #f8f9fa;
	cursor: pointer;
	transition: all 0.3s ease;
}

.hot-item:hover {
	background: #e9ecef;
	transform: translateX(4px);
}

.hot-rank {
	width: 24px;
	height: 24px;
	border-radius: 50%;
	background: #e0e0e0;
	color: #666;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 12px;
	font-weight: 700;
	flex-shrink: 0;
}

.hot-rank.top {
	background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
	color: white;
}

.hot-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.hot-title {
	font-size: 13px;
	font-weight: 600;
	color: #333;
	line-height: 1.4;
	overflow: hidden;
	text-overflow: ellipsis;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	line-clamp: 2;
	-webkit-box-orient: vertical;
}

.hot-meta {
	display: flex;
	gap: 12px;
}

.hot-views {
	font-size: 11px;
	color: #999;
}

/* 安全知识 */
.knowledge-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.knowledge-item {
	display: flex;
	gap: 12px;
	padding: 12px;
	border-radius: 8px;
	background: #f8f9fa;
	cursor: pointer;
	transition: all 0.3s ease;
}

.knowledge-item:hover {
	background: rgba(102, 126, 234, 0.1);
	transform: translateX(4px);
}

.knowledge-icon {
	width: 40px;
	height: 40px;
	border-radius: 10px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 20px;
	flex-shrink: 0;
}

.knowledge-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.knowledge-title {
	font-size: 13px;
	font-weight: 600;
	color: #333;
}

.knowledge-desc {
	font-size: 11px;
	color: #666;
	line-height: 1.4;
}

/* 加载和空状态 */
.loading-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 80px 0;
	gap: 16px;
}

.loading-spinner {
	width: 50px;
	height: 50px;
	border: 4px solid rgba(102, 126, 234, 0.2);
	border-top-color: #667eea;
	border-radius: 50%;
	animation: spin 1s linear infinite;
}

@keyframes spin {
	to { transform: rotate(360deg); }
}

.loading-text {
	font-size: 14px;
	color: #999;
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 80px 40px;
	text-align: center;
}

.empty-icon {
	font-size: 64px;
	margin-bottom: 16px;
}

.empty-title {
	font-size: 18px;
	font-weight: 600;
	color: #333;
	margin-bottom: 8px;
}

.empty-desc {
	font-size: 14px;
	color: #999;
	margin-bottom: 24px;
}

.empty-btn {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 12px 24px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
	border-radius: 20px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.empty-btn:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn-icon {
	font-size: 16px;
}

/* 详情弹窗 */
.modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 9999;
	padding: 20px;
}

.modal-content {
	background: white;
	border-radius: 20px;
	width: 100%;
	max-width: 700px;
	max-height: 80vh;
	overflow-y: auto;
	animation: slideUp 0.3s ease;
}

@keyframes slideUp {
	from {
		transform: translateY(50px);
		opacity: 0;
	}
	to {
		transform: translateY(0);
		opacity: 1;
	}
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 24px 28px;
	border-bottom: 1px solid #f0f0f0;
}

.modal-title {
	font-size: 20px;
	font-weight: 600;
	color: #333;
	flex: 1;
}

.modal-close {
	font-size: 24px;
	color: #999;
	cursor: pointer;
	padding: 4px;
	transition: color 0.3s ease;
}

.modal-close:hover {
	color: #666;
}

.modal-body {
	padding: 24px 28px;
}

.detail-meta {
	display: flex;
	gap: 12px;
	margin-bottom: 16px;
}

.detail-category {
	padding: 4px 12px;
	border-radius: 12px;
	font-size: 12px;
	font-weight: 600;
}

.detail-category.warning { background: rgba(255, 107, 107, 0.1); color: #ff6b6b; }
.detail-category.knowledge { background: rgba(79, 172, 254, 0.1); color: #4facfe; }
.detail-category.news { background: rgba(67, 233, 123, 0.1); color: #43e97b; }
.detail-category.guide { background: rgba(250, 112, 154, 0.1); color: #fa709a; }

.detail-time {
	font-size: 13px;
	color: #999;
}

.detail-content {
	margin: 20px 0;
}

.detail-text {
	font-size: 15px;
	line-height: 1.8;
	color: #444;
}

.detail-footer {
	display: flex;
	justify-content: space-between;
	padding-top: 16px;
	border-top: 1px solid #f0f0f0;
	font-size: 13px;
	color: #999;
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
	.main-wrapper {
		margin-left: 70px;
	}
	
	.content-layout {
		grid-template-columns: 1fr;
	}
	
	.side-column {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 20px;
	}
}

@media screen and (max-width: 1400px) {
	.news-grid {
		grid-template-columns: repeat(2, 1fr);
	}
}

@media screen and (max-width: 992px) {
	.page-header {
		flex-direction: column;
		align-items: stretch;
	}
	
	.header-search {
		max-width: none;
	}
	
	.news-grid {
		grid-template-columns: repeat(2, 1fr);
	}
}

@media screen and (max-width: 768px) {
	.main-wrapper {
		margin-left: 0;
	}
	
	.content-container {
		padding: 20px;
	}
	
	.category-bar {
		overflow-x: auto;
		flex-wrap: nowrap;
	}
	
	.news-grid {
		grid-template-columns: 1fr;
	}
	
	.side-column {
		grid-template-columns: 1fr;
	}
}
</style>

