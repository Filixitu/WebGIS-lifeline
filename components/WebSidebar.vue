<template>
	<view class="web-sidebar" :class="{ collapsed: isCollapsed }">
		<!-- 折叠按钮 -->
		<view class="collapse-btn" @click="toggleCollapse">
			<text class="collapse-icon">{{ isCollapsed ? '▶' : '◀' }}</text>
		</view>

		<!-- 侧边栏内容 -->
		<view class="sidebar-content">
			<!-- 快速功能区 -->
			<view class="sidebar-section">
				<view class="section-title" v-if="!isCollapsed">
					<text class="title-icon">⚡</text>
					<text class="title-text">快速功能</text>
				</view>
				
				<view class="quick-actions">
					<view 
						class="quick-action-item" 
						v-for="(action, index) in quickActions" 
						:key="index"
						@click="handleQuickAction(action.type)"
						:title="action.text"
					>
						<text class="action-icon">{{ action.icon }}</text>
						<text class="action-text" v-if="!isCollapsed">{{ action.text }}</text>
					</view>
				</view>
			</view>

			<!-- 预警提醒 -->
			<view class="sidebar-section alert-section">
				<view class="section-title" v-if="!isCollapsed">
					<text class="title-icon">⚠️</text>
					<text class="title-text">预警提醒</text>
					<view class="alert-badge" v-if="alertCount > 0">{{ alertCount }}</view>
				</view>
				
				<view class="alert-summary" @click="viewAlerts" :title="isCollapsed ? `${alertCount}条预警` : ''">
					<text class="alert-count-icon">🚨</text>
					<view class="alert-info" v-if="!isCollapsed">
						<text class="alert-count-text">{{ alertCount }}条预警</text>
						<text class="alert-desc">点击查看详情</text>
					</view>
				</view>
			</view>

			<!-- 底部信息 -->
			<view class="sidebar-footer" v-if="!isCollapsed">
				<view class="footer-item">
					<text class="footer-icon">📍</text>
					<text class="footer-text">{{ locationText }}</text>
				</view>
				<view class="footer-item">
					<text class="footer-icon">🕐</text>
					<text class="footer-text">{{ currentTime }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { alerts } from '@/services/sharedData.js'

const isCollapsed = ref(false)
const currentTime = ref('')
const locationText = ref('定位中...')
let timeInterval = null

const quickActions = ref([
	{ icon: '🗺️', text: '查看地图', type: 'map' },
	{ icon: '📍', text: '附近避险点', type: 'shelter' },
	{ icon: '📢', text: '查看预警', type: 'alerts' },
	{ icon: '📋', text: '安全资讯', type: 'news' }
])

const alertCount = computed(() => {
	return Array.isArray(alerts?.value) ? alerts.value.length : 0
})

const toggleCollapse = () => {
	isCollapsed.value = !isCollapsed.value
}

const handleQuickAction = (type) => {
	switch (type) {
		case 'map':
			uni.switchTab({ url: '/pages/map/map' })
			break
		case 'shelter':
			uni.switchTab({ url: '/pages/map/map' })
			uni.showToast({ title: '正在查看附近避险点', icon: 'none' })
			break
		case 'alerts':
			uni.switchTab({ url: '/pages/index/index' })
			break
		case 'news':
			uni.switchTab({ url: '/pages/news/news' })
			break
	}
}

const viewAlerts = () => {
	uni.switchTab({ url: '/pages/index/index' })
}

const updateTime = () => {
	const now = new Date()
	currentTime.value = now.toLocaleTimeString('zh-CN', {
		hour: '2-digit',
		minute: '2-digit'
	})
}

const getLocation = async () => {
	try {
		const location = uni.getStorageSync('userLocation')
		if (location && location.address) {
			locationText.value = location.address.substring(0, 10) + '...'
		}
	} catch (e) {
		locationText.value = '位置未知'
	}
}

onMounted(() => {
	updateTime()
	getLocation()
	timeInterval = setInterval(updateTime, 60000) // 每分钟更新一次时间
})

onUnmounted(() => {
	if (timeInterval) {
		clearInterval(timeInterval)
	}
})
</script>

<style scoped>
.web-sidebar {
	position: fixed;
	left: 0;
	top: 70px; /* 顶部导航栏高度 */
	bottom: 0;
	width: 240px;
	background: white;
	box-shadow: 2px 0 8px rgba(0, 0, 0, 0.05);
	transition: width 0.3s ease;
	z-index: 900;
	overflow: hidden;
}

.web-sidebar.collapsed {
	width: 70px;
}

/* 折叠按钮 */
.collapse-btn {
	position: absolute;
	top: 15px;
	right: 10px;
	width: 30px;
	height: 30px;
	background: #f5f5f5;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	transition: all 0.3s ease;
	z-index: 10;
}

.collapse-btn:hover {
	background: #e0e0e0;
	transform: scale(1.1);
}

.collapse-icon {
	font-size: 12px;
	color: #666;
}

/* 侧边栏内容 */
.sidebar-content {
	height: 100%;
	overflow-y: auto;
	padding: 60px 15px 20px;
}

.collapsed .sidebar-content {
	padding: 60px 10px 20px;
}

/* 区块 */
.sidebar-section {
	margin-bottom: 30px;
}

.section-title {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 15px;
	padding: 0 5px;
	position: relative;
}

.title-icon {
	font-size: 18px;
}

.title-text {
	font-size: 14px;
	font-weight: 600;
	color: #333;
	white-space: nowrap;
}

.alert-badge {
	position: absolute;
	right: 0;
	background: #ff4444;
	color: white;
	font-size: 11px;
	padding: 2px 6px;
	border-radius: 10px;
	font-weight: bold;
}

/* 快速功能 */
.quick-actions {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.quick-action-item {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 12px 10px;
	background: #f8f9fa;
	border-radius: 10px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.quick-action-item:hover {
	background: #e9ecef;
	transform: translateX(5px);
}

.collapsed .quick-action-item {
	justify-content: center;
	padding: 12px 5px;
}

.action-icon {
	font-size: 20px;
	flex-shrink: 0;
}

.action-text {
	font-size: 13px;
	color: #555;
	white-space: nowrap;
}

/* 预警提醒 */
.alert-section {
	border-top: 1px solid #f0f0f0;
	padding-top: 20px;
}

.alert-summary {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 15px 10px;
	background: linear-gradient(135deg, rgba(255, 152, 0, 0.1) 0%, rgba(255, 193, 7, 0.1) 100%);
	border-left: 4px solid #ff9800;
	border-radius: 10px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.alert-summary:hover {
	background: linear-gradient(135deg, rgba(255, 152, 0, 0.15) 0%, rgba(255, 193, 7, 0.15) 100%);
	transform: translateX(5px);
}

.collapsed .alert-summary {
	justify-content: center;
	padding: 15px 5px;
}

.alert-count-icon {
	font-size: 24px;
	flex-shrink: 0;
}

.alert-info {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.alert-count-text {
	font-size: 14px;
	font-weight: 600;
	color: #ff9800;
}

.alert-desc {
	font-size: 11px;
	color: #999;
}

/* 底部信息 */
.sidebar-footer {
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	padding: 15px;
	background: #f8f9fa;
	border-top: 1px solid #e9ecef;
}

.footer-item {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 8px;
}

.footer-item:last-child {
	margin-bottom: 0;
}

.footer-icon {
	font-size: 14px;
	color: #999;
}

.footer-text {
	font-size: 12px;
	color: #666;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

/* 滚动条样式 */
.sidebar-content::-webkit-scrollbar {
	width: 6px;
}

.sidebar-content::-webkit-scrollbar-thumb {
	background: #ddd;
	border-radius: 3px;
}

.sidebar-content::-webkit-scrollbar-thumb:hover {
	background: #ccc;
}
</style>

