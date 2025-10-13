<template>
	<view class="tab-bar">
		<view 
			class="tab-item" 
			v-for="(item, index) in tabList" 
			:key="index"
			:class="{ active: currentTab === item.path }"
			@click="switchTab(item.path)"
		>
			<text class="tab-icon">{{ item.icon }}</text>
			<text class="tab-text">{{ item.text }}</text>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const tabList = ref([
	{
		path: '/pages/index/index',
		text: '首页',
		icon: '🏠'
	},
	{
		path: '/pages/map/map',
		text: '地图',
		icon: '🗺️'
	},
	{
		path: '/pages/news/news',
		text: '资讯',
		icon: '📋'
	},
	{
		path: '/pages/help/help',
		text: '指导',
		icon: '🆘'
	},
	{
		path: '/pages/profile/profile',
		text: '我的',
		icon: '👤'
	}
])

const currentTab = ref('/pages/index/index')

const switchTab = (path) => {
    if (currentTab.value === path) {
        return
    }
    uni.switchTab({
        url: path,
        fail: () => {
            uni.showToast({ title: '页面切换失败', icon: 'error' })
        }
    })
}

const getCurrentPage = () => {
	const pages = getCurrentPages()
	if (pages.length > 0) {
		const currentPage = pages[pages.length - 1]
		return '/' + currentPage.route
	}
	return '/pages/index/index'
}

const handleRouteChanged = (routePath) => {
    if (typeof routePath === 'string' && routePath) {
        currentTab.value = routePath
    } else {
        currentTab.value = getCurrentPage()
    }
}

onMounted(() => {
    currentTab.value = getCurrentPage()
    try {
        uni.$on('route-changed', handleRouteChanged)
    } catch (error) {}
})

onUnmounted(() => {
    try {
        uni.$off('route-changed', handleRouteChanged)
    } catch (error) {}
})
</script>

<style scoped>
.tab-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	height: 120rpx;
	background: #ffffff;
	border-top: 1rpx solid #e5e5e5;
	display: flex;
	align-items: center;
	justify-content: space-around;
	padding-bottom: env(safe-area-inset-bottom);
	z-index: 999;
}

.tab-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	flex: 1;
	height: 100%;
	transition: all 0.3s ease;
}

.tab-item:active {
	transform: scale(0.95);
}

.tab-item.active {
	color: #667eea;
}

.tab-item.active .tab-icon {
	transform: scale(1.1);
}

.tab-icon {
	font-size: 48rpx;
	margin-bottom: 8rpx;
	transition: transform 0.3s ease;
}

.tab-text {
	font-size: 24rpx;
	font-weight: 500;
	color: #666;
	transition: color 0.3s ease;
}

.tab-item.active .tab-text {
	color: #667eea;
	font-weight: 600;
}
</style>