<template>
	<view class="web-navbar">
		<view class="navbar-container">
			<!-- Logo和品牌 -->
			<view class="navbar-brand" @click="navigateToHome">
				<image src="../static/生命线logo.png" class="brand-logo" mode="aspectFit"></image>
				<view class="brand-text">
					<text class="brand-title">生命线</text>
					<text class="brand-subtitle">应急避险服务平台</text>
				</view>
			</view>

			<!-- 主导航菜单 -->
			<view class="navbar-menu">
				<view 
					class="menu-item" 
					v-for="(item, index) in menuList" 
					:key="index"
					:class="{ active: currentPath === item.path }"
					@click="navigateTo(item.path, item.type)"
				>
					<text class="menu-icon">{{ item.icon }}</text>
					<text class="menu-text">{{ item.text }}</text>
				</view>
			</view>

			<!-- 右侧操作区 -->
			<view class="navbar-actions">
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
import { ref, onMounted, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'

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

const navigateTo = (path, type) => {
	if (currentPath.value === path) return
	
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
}

const navigateToHome = () => {
	navigateTo('/pages/index/index', 'switchTab')
}

const navigateToProfile = () => {
	navigateTo('/pages/profile/profile', 'switchTab')
}

const getCurrentPage = () => {
	const pages = getCurrentPages()
	if (pages.length > 0) {
		const currentPage = pages[pages.length - 1]
		return '/' + currentPage.route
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
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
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
	background: rgba(255, 255, 255, 0.2);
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
	color: white;
	line-height: 1.2;
}

.brand-subtitle {
	font-size: 12px;
	color: rgba(255, 255, 255, 0.9);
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
	color: white;
	cursor: pointer;
	transition: all 0.3s ease;
	background: rgba(255, 255, 255, 0);
}

.menu-item:hover {
	background: rgba(255, 255, 255, 0.2);
	transform: translateY(-2px);
}

.menu-item.active {
	background: rgba(255, 255, 255, 0.25);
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
	background: rgba(255, 255, 255, 0.2);
	border-radius: 25px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.user-info:hover {
	background: rgba(255, 255, 255, 0.3);
	transform: translateY(-2px);
}

.user-icon {
	font-size: 20px;
	color: white;
}

.user-name {
	font-size: 14px;
	color: white;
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

