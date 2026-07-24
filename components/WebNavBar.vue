<template>
	<view class="web-navbar">
		<view class="navbar-container">
			<!-- Logo和品牌 -->
			<view class="navbar-brand" @click="navigateToHome">
				<image
					src="../static/生命线logo.png"
					class="brand-logo"
					mode="aspectFit"
					lazy-load="true"
					@load="onLogoLoad"
				></image>
				<view class="brand-text">
					<text class="brand-title">生命线</text>
					<text class="brand-subtitle">应急避险服务平台</text>
				</view>
			</view>

			<!-- 主导航菜单 -->
			<view class="navbar-menu">
				<view
					class="menu-item"
					v-for="item in menuList"
					:key="item.path"
					:class="{ active: currentPath === item.path }"
					@click="navigateTo(item.path, item.type)"
					v-memo="[currentPath, item.path]"
				>
					<text class="menu-icon">{{ item.icon }}</text>
					<text class="menu-text">{{ item.text }}</text>
				</view>
			</view>

			<!-- 右侧操作区 -->
			<view class="navbar-actions">
				<!-- 消息通知铃铛 -->
				<NotificationBell
					ref="notificationBellRef"
					@navigate-to-shelter="handleNavToShelter"
				/>
				<!-- 用户信息 -->
				<view class="user-info" @click="navigateToProfile">
					<text class="user-icon">👤</text>
					<text class="user-name">{{ userName || '未登录' }}</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, defineAsyncComponent } from 'vue'
import { onShow } from '@dcloudio/uni-app'

// 异步加载NotificationBell，不阻塞首屏渲染
const NotificationBell = defineAsyncComponent(() =>
	import('./NotificationBell.vue')
)

const notificationBellRef = ref(null)

// 暴露给外部（gis.vue 等页面）触发通知弹窗
const showDangerAlerts = (alertList) => {
	if (notificationBellRef.value) {
		notificationBellRef.value.showDangerAlerts(alertList)
	}
}

// 处理导航至避险点（通知组件发出的事件）
const handleNavToShelter = (shelter) => {
	if (!shelter) return
	// 存储选中避险点，智能地图页面会读取
	try {
		uni.setStorageSync('nav_target_shelter', shelter)
	} catch (e) {}
	// 跳转到智能地图页面（该页面已有路线规划功能）
	uni.switchTab({
		url: '/pages/map/map',
		fail: () => {
			uni.navigateTo({ url: '/pages/map/map' })
		}
	})
}

defineExpose({ showDangerAlerts, notificationBellRef })

const menuList = ref([
	{
		path: '/pages/index/index',
		text: '首页',
		icon: '🏠',
		type: 'switchTab'
	},
	{
		path: '/pages/map/map',
		text: '智能地图',
		icon: '🗺️',
		type: 'switchTab'
	},
	{
		path: '/pages/gis/gis',
		text: '数据管理',
		icon: '📊',
		type: 'navigate'
	},
	{
		path: '/pages/news/news',
		text: '安全资讯',
		icon: '📋',
		type: 'switchTab'
	},
	{
		path: '/pages/help/help',
		text: '应急指导',
		icon: '🆘',
		type: 'switchTab'
	}
])

const currentPath = ref('/pages/index/index')
const userName = ref('')

// 防抖处理，避免频繁导航
let navigateTimer = null
const navigateTo = (path, type) => {
	if (currentPath.value === path) return

	// 清除之前的定时器
	if (navigateTimer) clearTimeout(navigateTimer)

	// 防抖延迟300ms
	navigateTimer = setTimeout(() => {
		if (type === 'switchTab') {
			uni.switchTab({
				url: path,
				success: () => {
					currentPath.value = path
				},
				fail: () => {
					uni.showToast({ title: '页面切换失败', icon: 'none' })
				}
			})
		} else {
			uni.navigateTo({
				url: path,
				fail: () => {
					uni.showToast({ title: '页面跳转失败', icon: 'none' })
				}
			})
		}
	}, 300)
}

const navigateToHome = () => {
	navigateTo('/pages/index/index', 'switchTab')
}

const navigateToProfile = () => {
	navigateTo('/pages/profile/profile', 'switchTab')
}

const getCurrentPage = () => {
	// getCurrentPages 是 uni-app 全局函数
	try {
		const pages = globalThis.getCurrentPages?.() || []
		if (pages.length > 0) {
			const currentPage = pages[pages.length - 1]
			return '/' + currentPage.route
		}
	} catch (e) {
		console.log('获取当前页面失败', e)
	}
	return '/pages/index/index'
}

// 获取用户信息
const getUserInfo = () => {
	try {
		const userInfo = uni.getStorageSync('uni-id-pages-userInfo')
		if (userInfo) {
			userName.value = userInfo.nickname || userInfo.username || '用户'
		}
	} catch (e) {
		console.log('获取用户信息失败', e)
	}
}

onMounted(() => {
	currentPath.value = getCurrentPage()
	getUserInfo()
})

onShow(() => {
	currentPath.value = getCurrentPage()
	getUserInfo()
})
</script>

<style scoped>
.web-navbar {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	height: 70px;
	background: #eaf3ff;
	border-bottom: 1px solid #dbe9fb;
	box-shadow: 0 2px 10px rgba(74, 144, 226, 0.08);
	z-index: 1000;
}

.navbar-container {
	max-width: 1400px;
	margin: 0 auto;
	height: 100%;
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0 30px;
}

/* Logo和品牌 */
.navbar-brand {
	display: flex;
	align-items: center;
	gap: 15px;
	cursor: pointer;
	transition: opacity 0.3s ease;
}

.navbar-brand:hover {
	opacity: 0.9;
}

.brand-logo {
	width: 50px;
	height: 50px;
	border-radius: 10px;
	background: #d9eafe;
	padding: 5px;
}

.brand-text {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.brand-title {
	font-size: 24px;
	font-weight: 700;
	color: #1f2d3d;
	line-height: 1.2;
	font-display: swap;
	-webkit-font-smoothing: antialiased;
	-moz-osx-font-smoothing: grayscale;
	font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	will-change: transform;
}

.brand-subtitle {
	font-size: 12px;
	color: #5b6b7d;
	line-height: 1.2;
}

/* 主导航菜单 */
.navbar-menu {
	display: flex;
	align-items: center;
	gap: 10px;
	flex: 1;
	justify-content: center;
	max-width: 600px;
}

.menu-item {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 10px 20px;
	border-radius: 25px;
	color: #1f2d3d;
	cursor: pointer;
	transition: all 0.3s ease;
	background: transparent;
	will-change: transform, background-color;
}

.menu-item:hover {
	background: #dcecff;
	transform: translateY(-2px);
}

.menu-item.active {
	background: #cfe4ff;
}

.menu-icon {
	font-size: 20px;
}

.menu-text {
	font-size: 15px;
	font-weight: 500;
	white-space: nowrap;
}

/* 右侧操作区 */
.navbar-actions {
	display: flex;
	align-items: center;
	gap: 20px;
}

/* 用户信息 */
.user-info {
	display: flex;
	align-items: center;
	gap: 8px;
	padding: 8px 15px;
	background: #dcecff;
	border-radius: 25px;
	cursor: pointer;
	transition: all 0.3s ease;
	will-change: transform, background-color;
}

.user-info:hover {
	background: #cfe4ff;
	transform: translateY(-2px);
}

.user-icon {
	font-size: 20px;
	color: #1f2d3d;
}

.user-name {
	font-size: 14px;
	color: #1f2d3d;
	font-weight: 500;
	white-space: nowrap;
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
	.navbar-container {
		padding: 0 20px;
	}
	
	.menu-text {
		font-size: 14px;
	}
}

@media screen and (max-width: 768px) {
	.brand-subtitle {
		display: none;
	}
	
	.menu-text {
		display: none;
	}
	
	.menu-item {
		padding: 10px;
	}
	
	.user-name {
		display: none;
	}
}
</style>

