<template>
	<view class="container">
	<!-- 页面头部 -->
	<view class="news-header">
		<view class="news-icon">📋</view>
		<text class="news-title">安全资讯</text>
		<text class="news-subtitle">最新地质灾害信息和安全知识科普</text>
	</view>

	<!-- 搜索栏 -->
	<view class="search-bar">
		<view class="search-input">
			<text class="search-icon">🔍</text>
			<input 
				class="search-text" 
				placeholder="搜索资讯内容、标签..." 
				v-model="searchText"
				@input="onSearchInput"
				@confirm="handleSearch"
				@focus="showSearchHistory = true"
			/>
			<text 
				v-if="searchText" 
				class="clear-icon" 
				@click="clearSearch"
			>✕</text>
		</view>
		
		<!-- 搜索历史 -->
		<view v-if="showSearchHistory && searchHistory.length > 0 && !searchText" class="search-history">
			<view class="history-header">
				<text class="history-title">搜索历史</text>
				<text class="clear-history" @click="clearSearchHistory">清空</text>
			</view>
			<view class="history-tags">
				<text 
					class="history-tag" 
					v-for="(item, index) in searchHistory" 
					:key="index"
					@click="selectHistoryItem(item)"
				>{{ item }}</text>
			</view>
		</view>
		
		<!-- 搜索结果统计 -->
		<view v-if="searchText && !loading" class="search-stats">
			<text class="stats-text">找到 {{ filteredNews.length }} 条相关资讯</text>
		</view>
	</view>

		<!-- 分类标签 -->
		<view class="category-tabs">
			<scroll-view class="tabs-scroll" scroll-x>
				<view class="tabs-container">
					<text 
						class="tab-item" 
						:class="{ active: activeCategory === 'all' }"
						@click="switchCategory('all')"
					>全部</text>
					<text 
						class="tab-item" 
						:class="{ active: activeCategory === 'warning' }"
						@click="switchCategory('warning')"
					>预警信息</text>
					<text 
						class="tab-item" 
						:class="{ active: activeCategory === 'knowledge' }"
						@click="switchCategory('knowledge')"
					>安全知识</text>
					<text 
						class="tab-item" 
						:class="{ active: activeCategory === 'news' }"
						@click="switchCategory('news')"
					>新闻动态</text>
					<text 
						class="tab-item" 
						:class="{ active: activeCategory === 'guide' }"
						@click="switchCategory('guide')"
					>避险指南</text>
				</view>
			</scroll-view>
		</view>

	<!-- 资讯列表 -->
	<view class="news-list">
		<!-- 加载中提示 -->
		<view v-if="loading" class="loading-container">
			<text class="loading-text">正在加载...</text>
		</view>
		
		<!-- 空状态时显示导入按钮 -->
		<view v-if="!loading && filteredNews.length === 0" class="empty-with-import">
			<text class="empty-icon">📭</text>
			<text class="empty-text">暂无资讯内容</text>
			<button class="import-btn" @click="importTestData">📥 导入测试数据</button>
		</view>
		
		<!-- 资讯列表项 -->
		<view 
			class="news-item" 
			v-for="(item, index) in filteredNews" 
			:key="item.id || index"
			@click="viewNewsDetail(item)"
		>
			<view class="news-image">
				<text class="image-placeholder">{{ item.icon }}</text>
			</view>
			<view class="news-content">
				<view class="news-header-info">
					<text class="news-category" :class="item.category">{{ item.categoryText }}</text>
					<text class="news-time">{{ item.time }}</text>
				</view>
				<text class="news-title">{{ item.title }}</text>
				<text class="news-desc">{{ item.description }}</text>
				<view class="news-footer">
					<text class="news-source">{{ item.source }}</text>
					<text class="news-views">{{ item.views }}阅读</text>
				</view>
			</view>
		</view>
	</view>

		<!-- 热门推荐 -->
		<view class="hot-recommendations">
			<text class="section-title">热门推荐</text>
			<view class="hot-list">
				<view class="hot-item" v-for="(item, index) in hotNews" :key="index" @click="viewNewsDetail(item)">
					<view class="hot-rank">{{ index + 1 }}</view>
					<view class="hot-content">
						<text class="hot-title">{{ item.title }}</text>
						<text class="hot-desc">{{ item.description }}</text>
					</view>
					<view class="hot-views">{{ item.views }}阅读</view>
				</view>
			</view>
		</view>

		<!-- 安全知识卡片 -->
		<view class="knowledge-cards">
			<text class="section-title">安全知识</text>
			<view class="cards-grid">
				<view class="card-item" v-for="(card, index) in knowledgeCards" :key="index" @click="viewKnowledge(card)">
					<view class="card-icon">{{ card.icon }}</view>
					<text class="card-title">{{ card.title }}</text>
					<text class="card-desc">{{ card.description }}</text>
				</view>
			</view>
		</view>
		
		<!-- 底部导航 -->
		<TabBar />
	</view>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import TabBar from '@/components/TabBar.vue'
import newsService from '@/services/newsService.js'

// 搜索文本
const searchText = ref('')
const activeCategory = ref('all')
const showSearchHistory = ref(false)
const searchHistory = ref([])
const searchDebounceTimer = ref(null)

// 数据状态
const loading = ref(false)
const loadingMore = ref(false)
const hasMore = ref(false)
const currentPage = ref(1)
const pageLimit = ref(20)

// 资讯数据
const newsList = ref([])

// 初始化搜索历史
const initSearchHistory = () => {
	try {
		const history = uni.getStorageSync('news_search_history')
		if (history) {
			searchHistory.value = JSON.parse(history)
		}
	} catch (e) {
		console.error('加载搜索历史失败:', e)
	}
}

// 保存搜索历史
const saveSearchHistory = (keyword) => {
	if (!keyword || keyword.trim() === '') return
	
	const trimmedKeyword = keyword.trim()
	
	// 移除重复项
	const newHistory = searchHistory.value.filter(item => item !== trimmedKeyword)
	
	// 添加到开头
	newHistory.unshift(trimmedKeyword)
	
	// 最多保存10条
	if (newHistory.length > 10) {
		newHistory.pop()
	}
	
	searchHistory.value = newHistory
	
	try {
		uni.setStorageSync('news_search_history', JSON.stringify(newHistory))
	} catch (e) {
		console.error('保存搜索历史失败:', e)
	}
}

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

// 获取资讯分类图标
const getCategoryIcon = (category) => {
	const iconMap = {
		'warning': '⚠️',
		'knowledge': '📖',
		'news': '📋',
		'guide': '🛡️'
	}
	return iconMap[category] || '📋'
}

// 过滤后的资讯列表
const filteredNews = computed(() => {
	return newsList.value
})

// 加载资讯数据
const loadNews = async (isRefresh = false) => {
	if (loading.value || loadingMore.value) return
	
	if (isRefresh) {
		loading.value = true
		currentPage.value = 1
	} else {
		loadingMore.value = true
	}
	
	try {
		const params = {
			page: currentPage.value,
			limit: pageLimit.value,
			status: 'published'
		}
		
		if (activeCategory.value !== 'all') {
			params.category = activeCategory.value
		}
		
		if (searchText.value.trim()) {
			params.keyword = searchText.value.trim()
		}
		
		const result = await newsService.getNews(params)
		
		if (isRefresh) {
			newsList.value = result.list.map(formatNewsItem)
		} else {
			newsList.value = [...newsList.value, ...result.list.map(formatNewsItem)]
		}
		
		hasMore.value = result.hasMore
		
	} catch (error) {
		uni.showToast({
			title: '加载资讯失败',
			icon: 'none'
		})
	} finally{
		loading.value = false
		loadingMore.value = false
	}
}

const loadHotNews = async () => {
	try {
		const result = await newsService.getHotNews(3)
		hotNews.value = result.map(item => ({
			id: item._id,
			title: item.title,
			description: item.summary,
			views: item.read_count || 0
		}))
	} catch (error) {}
}

const formatNewsItem = (item) => {
	return {
		id: item._id,
		title: item.title,
		description: item.summary,
		category: item.category,
		categoryText: newsService.formatNewsForDisplay(item).categoryText,
		time: newsService.formatNewsForDisplay(item).timeAgo,
		source: item.source || '官方',
		views: item.read_count || 0,
		icon: getCategoryIcon(item.category)
	}
}

const switchCategory = async (category) => {
	if (activeCategory.value === category) return
	activeCategory.value = category
	currentPage.value = 1
	showSearchHistory.value = false
	await loadNews(true)
}

// 实时搜索输入
const onSearchInput = () => {
	// 清除之前的定时器
	if (searchDebounceTimer.value) {
		clearTimeout(searchDebounceTimer.value)
	}
	
	// 如果搜索框为空，隐藏搜索历史
	if (!searchText.value.trim()) {
		showSearchHistory.value = true
		return
	}
	
	// 设置防抖，500ms后执行搜索
	searchDebounceTimer.value = setTimeout(() => {
		handleSearch()
	}, 500)
}

// 执行搜索
const handleSearch = async () => {
	showSearchHistory.value = false
	
	if (searchText.value.trim()) {
		// 保存搜索历史
		saveSearchHistory(searchText.value)
		currentPage.value = 1
		await loadNews(true)
	} else {
		// 如果搜索框为空，重新加载全部数据
		currentPage.value = 1
		await loadNews(true)
	}
}

// 清空搜索
const clearSearch = async () => {
	searchText.value = ''
	showSearchHistory.value = false
	currentPage.value = 1
	await loadNews(true)
}

// 选择搜索历史项
const selectHistoryItem = (keyword) => {
	searchText.value = keyword
	handleSearch()
}

// 清空搜索历史
const clearSearchHistory = () => {
	uni.showModal({
		title: '确认清空',
		content: '确定要清空所有搜索历史吗？',
		success: (res) => {
			if (res.confirm) {
				searchHistory.value = []
				try {
					uni.removeStorageSync('news_search_history')
					uni.showToast({
						title: '已清空',
						icon: 'success'
					})
				} catch (e) {
					console.error('清空搜索历史失败:', e)
				}
			}
		}
	})
}

const viewNewsDetail = async (item) => {
	try {
		const detail = await newsService.getNewsDetail(item.id)
		uni.showModal({
			title: detail.title,
			content: `${detail.content || detail.summary}\n\n来源: ${detail.source || '官方'}\n时间: ${newsService.formatNewsForDisplay(detail).publishTime}\n阅读量: ${detail.read_count || 0}`,
			confirmText: '确定',
			showCancel: false
		})
	} catch (error) {}
}

const viewKnowledge = (card) => {
	uni.showModal({
		title: card.title,
		content: card.description,
		confirmText: '了解更多',
		cancelText: '关闭',
		success: (res) => {
			if (res.confirm) {
				uni.showToast({
					title: '功能开发中',
					icon: 'none'
				})
			}
		}
	})
}

const importTestData = async () => {
	uni.showModal({
		title: '确认导入',
		content: '将导入6条测试资讯数据到数据库，确定继续吗？',
		success: async (res) => {
			if (res.confirm) {
				uni.showLoading({ title: '导入中...' })
				
				try {
					const dataImport = uniCloud.importObject('data-import')
					const result = await dataImport.importNewsData()
					uni.hideLoading()
					
					if (result.code === 0) {
						uni.showToast({
							title: `成功导入${result.data.inserted}条数据！`,
							icon: 'success',
							duration: 2000
						})
						
						setTimeout(() => {
							loadNews(true)
							loadHotNews()
						}, 500)
					} else {
						uni.showModal({
							title: '导入失败',
							content: result.message || '未知错误',
							showCancel: false
						})
					}
				} catch (error) {
					uni.hideLoading()
					uni.showModal({
						title: '导入失败',
						content: error.message || '网络错误，请检查云服务配置',
						showCancel: false
					})
				}
			}
		}
	})
}

// 页面点击事件，隐藏搜索历史
const hideSearchHistory = () => {
	showSearchHistory.value = false
}

onMounted(() => {
	initSearchHistory()
	loadNews(true)
	loadHotNews()
})
</script>

<style scoped>
.container {
	min-height: 100vh;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	padding: 30rpx;
	padding-bottom: 170rpx;
}

/* 页面头部 */
.news-header {
    text-align: center;
    color: white;
    padding: 32rpx 0;
}

.news-icon {
	font-size: 100rpx;
	margin-bottom: 16rpx;
}

.news-title {
	font-size: 44rpx;
	font-weight: bold;
	display: block;
	margin-bottom: 8rpx;
}

.news-subtitle {
	font-size: 26rpx;
	opacity: 0.9;
}

/* 搜索栏 */
.search-bar {
	margin-bottom: 24rpx;
	position: relative;
}

.search-input {
    background: rgba(255,255,255,0.95);
    border-radius: 40rpx;
    padding: 16rpx 24rpx;
    display: flex;
    align-items: center;
    gap: 16rpx;
    box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.08);
}

.search-icon {
	font-size: 28rpx;
	color: #666;
}

.search-text {
	flex: 1;
	font-size: 26rpx;
	color: #333;
}

.clear-icon {
	font-size: 28rpx;
	color: #999;
	padding: 8rpx;
	cursor: pointer;
	transition: color 0.2s ease;
}

.clear-icon:active {
	color: #333;
}

/* 搜索历史 */
.search-history {
	background: rgba(255,255,255,0.95);
	border-radius: 24rpx;
	padding: 24rpx;
	margin-top: 16rpx;
	box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
	animation: slideDown 0.3s ease;
}

@keyframes slideDown {
	from {
		opacity: 0;
		transform: translateY(-10rpx);
	}
	to {
		opacity: 1;
		transform: translateY(0);
	}
}

.history-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 16rpx;
}

.history-title {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
}

.clear-history {
	font-size: 24rpx;
	color: #667eea;
	cursor: pointer;
}

.clear-history:active {
	opacity: 0.7;
}

.history-tags {
	display: flex;
	flex-wrap: wrap;
	gap: 12rpx;
}

.history-tag {
	font-size: 24rpx;
	color: #666;
	background: #f5f5f5;
	padding: 8rpx 16rpx;
	border-radius: 16rpx;
	transition: all 0.2s ease;
}

.history-tag:active {
	background: #667eea;
	color: white;
}

/* 搜索结果统计 */
.search-stats {
	margin-top: 16rpx;
	text-align: center;
}

.stats-text {
	font-size: 24rpx;
	color: rgba(255, 255, 255, 0.9);
	background: rgba(255, 255, 255, 0.2);
	padding: 8rpx 16rpx;
	border-radius: 16rpx;
	display: inline-block;
}

/* 分类标签 */
.category-tabs {
	margin-bottom: 24rpx;
}

.tabs-scroll {
	white-space: nowrap;
}

.tabs-container {
	display: flex;
	gap: 16rpx;
	padding: 0 16rpx;
}

.tab-item {
	font-size: 26rpx;
	color: rgba(255,255,255,0.8);
	padding: 12rpx 24rpx;
	border-radius: 20rpx;
	background: rgba(255,255,255,0.2);
	white-space: nowrap;
	transition: all 0.2s ease;
}

.tab-item.active {
	background: white;
	color: #667eea;
	font-weight: 600;
}

/* 资讯列表 */
.news-list {
	margin-bottom: 24rpx;
}

.news-item {
    background: white;
    border-radius: 24rpx;
    padding: 24rpx;
    margin-bottom: 16rpx;
    box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.08);
    display: flex;
    gap: 16rpx;
    transition: transform 0.2s ease;
}

.news-item:active {
	transform: scale(0.98);
}

.news-image {
	width: 100rpx;
	height: 100rpx;
	background: #f8f9fa;
	border-radius: 16rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
}

.image-placeholder {
	font-size: 48rpx;
}

.news-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.news-header-info {
	display: flex;
	justify-content: space-between;
	align-items: center;
}

.news-category {
	font-size: 20rpx;
	padding: 4rpx 8rpx;
	border-radius: 12rpx;
}

.news-category.warning {
	background: rgba(244,67,54,0.1);
	color: #f44336;
}

.news-category.knowledge {
	background: rgba(76,175,80,0.1);
	color: #4caf50;
}

.news-category.news {
	background: rgba(33,150,243,0.1);
	color: #2196f3;
}

.news-category.guide {
    background: rgba(102,126,234,0.12);
    color: #667eea;
}

.news-time {
	font-size: 20rpx;
	color: #999;
}

.news-title {
	font-size: 28rpx;
	font-weight: 600;
	color: #333;
	line-height: 1.4;
}

.news-desc {
	font-size: 24rpx;
	color: #666;
	line-height: 1.4;
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	overflow: hidden;
}

.news-footer {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-top: 8rpx;
}

.news-source {
	font-size: 20rpx;
	color: #999;
}

.news-views {
	font-size: 20rpx;
	color: #999;
}

/* 热门推荐 */
.hot-recommendations {
    background: white;
    border-radius: 24rpx;
    padding: 30rpx;
    margin-bottom: 24rpx;
    box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.08);
}

.section-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #333;
	margin-bottom: 24rpx;
	display: block;
}

.hot-list {
	display: flex;
	flex-direction: column;
	gap: 16rpx;
}

.hot-item {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 20rpx;
	background: #f8f9fa;
	border-radius: 16rpx;
	transition: background-color 0.2s ease;
}

.hot-item:active {
	background: #e9ecef;
}

.hot-rank {
	width: 56rpx;
	height: 56rpx;
	background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	color: white;
	font-size: 26rpx;
	font-weight: bold;
	flex-shrink: 0;
}

.hot-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 6rpx;
}

.hot-title {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
}

.hot-desc {
	font-size: 22rpx;
	color: #666;
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 1;
	overflow: hidden;
	line-height: 1.3;
}

.hot-views {
	font-size: 20rpx;
	color: #999;
	flex-shrink: 0;
}

/* 安全知识卡片 */
.knowledge-cards {
    background: white;
    border-radius: 24rpx;
    padding: 30rpx;
    box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.08);
}

.cards-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16rpx;
}

.card-item {
	background: #f8f9fa;
	border-radius: 16rpx;
	padding: 24rpx;
	text-align: center;
	transition: transform 0.2s ease;
}

.card-item:active {
	transform: scale(0.95);
}

.card-icon {
	font-size: 48rpx;
	margin-bottom: 12rpx;
	display: block;
}

.card-title {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
	display: block;
	margin-bottom: 6rpx;
}

.card-desc {
	font-size: 20rpx;
	color: #666;
	display: block;
	line-height: 1.3;
}

/* 加载状态 */
.loading-container {
	text-align: center;
	padding: 40rpx;
}

.loading-text {
	font-size: 26rpx;
	color: rgba(255, 255, 255, 0.8);
}

/* 空状态 */
.empty-container {
	text-align: center;
	padding: 80rpx 40rpx;
}

.empty-with-import {
	text-align: center;
	padding: 80rpx 40rpx;
}

.empty-icon {
	font-size: 100rpx;
	display: block;
	margin-bottom: 20rpx;
}

.empty-text {
	font-size: 28rpx;
	color: rgba(255, 255, 255, 0.7);
	display: block;
	margin-bottom: 30rpx;
}

.import-btn {
	margin: 0 auto;
	width: 300rpx;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
	border: 2rpx solid rgba(255, 255, 255, 0.5);
	border-radius: 50rpx;
	font-size: 28rpx;
	font-weight: 600;
	padding: 24rpx 40rpx;
	box-shadow: 0 8rpx 20rpx rgba(102, 126, 234, 0.4);
	transition: all 0.3s ease;
}

.import-btn:active {
	transform: scale(0.95);
	box-shadow: 0 4rpx 12rpx rgba(102, 126, 234, 0.3);
}
</style> 