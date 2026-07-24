<template>
	<view class="web-container">
		<!-- 顶部导航栏 -->
		<WebNavBar />
		
		<!-- 侧边栏 -->
		<WebSidebar />
		
		<!-- 主内容区 -->
		<view class="main-wrapper">
			<view class="content-container">
				<!-- Hero区域：实时安全状态 -->
				<view class="hero-section">
					<view class="status-card hero-card">
						<view class="hero-content">
							<!-- 左侧：标题和刷新按钮 -->
							<view class="hero-left">
								<view class="status-header">
									<view class="header-left">
										<text class="status-main-title">实时安全状态</text>
										<text class="status-update-time">{{ status.updateTime }}</text>
									</view>
								</view>
								
								<view class="refresh-btn-wrapper">
									<view class="refresh-btn" @click="handleRefreshAlerts">
										<text class="refresh-icon">🔄</text>
										<text class="refresh-text">刷新数据</text>
									</view>
								</view>
							</view>

							<!-- 右侧：2行3列的状态和功能板块 -->
							<view class="hero-right">
								<view class="status-grid-2x3">
									<!-- 第一行：状态信息 -->
									<view class="status-item-compact">
										<text class="status-icon-compact">🛡️</text>
										<text class="status-value-compact" :class="getStatusClass(status.current)">{{ status.current }}</text>
										<text class="status-label-compact">当前状态</text>
									</view>
									<view class="status-item-compact">
										<text class="status-icon-compact">⚠️</text>
										<text class="status-value-compact" :class="getRiskClass(status.riskLevel)">{{ status.riskLevel }}</text>
										<text class="status-label-compact">风险等级</text>
									</view>
									<view class="status-item-compact">
										<text class="status-icon-compact">📍</text>
										<text class="status-value-compact">{{ nearestShelterDistance }}</text>
										<text class="status-label-compact">最近避险点</text>
									</view>
									
									<!-- 第二行：一键求助功能 -->
									<view class="help-item" @click="oneClickHelp('location')">
										<text class="help-icon">📍</text>
										<text class="help-text">发送位置</text>
									</view>
									<view class="help-item" @click="oneClickHelp('contact')">
										<text class="help-icon">📞</text>
										<text class="help-text">联系家人</text>
									</view>
									<view class="help-item" @click="oneClickHelp('emergency')">
										<text class="help-icon">🆘</text>
										<text class="help-text">紧急求助</text>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>

				<!-- 两栏布局：预警信息 + 避险点 -->
				<view class="two-column-layout">
					<!-- 左栏：预警信息 -->
					<view class="column-item">
						<view class="info-card">
							<view class="card-header">
								<view class="header-left">
									<text class="card-title">附近预警信息<text class="count-badge-inline">{{ filteredAlerts.length }}</text></text>
								</view>
								<view class="header-actions">
									<view class="action-btn filter" @click="showFilterModal = true">
										<text class="btn-icon">🔍</text>
										<text class="btn-text">筛选</text>
									</view>
									<view class="action-btn gis-report" @click="navigateToGisReport">
										<text class="btn-icon">🗺️</text>
										<text class="btn-text">地图上报</text>
									</view>
								</view>
							</view>

							<!-- 筛选标签 -->
							<view class="filter-tags" v-if="hasActiveFilters">
								<view class="filter-tag" v-if="currentRadius !== 50000">
									<text>{{ currentRadius/1000 }}km</text>
									<text class="tag-close" @click="resetRadiusFilter">✕</text>
								</view>
								<view class="filter-tag" v-if="currentLevel">
									<text>{{ getLevelText(currentLevel) }}</text>
									<text class="tag-close" @click="resetLevelFilter">✕</text>
								</view>
								<view class="filter-tag reset-all" @click="resetAllFilters">
									<text>清除筛选</text>
								</view>
							</view>

							<!-- 加载状态 -->
							<view class="loading-state" v-if="isLoadingAlerts">
								<view class="loading-spinner"></view>
								<text class="loading-text">正在获取预警信息...</text>
							</view>

							<!-- 空状态 -->
							<view class="empty-state" v-else-if="filteredAlerts.length === 0">
								<view class="empty-icon">🎉</view>
								<text class="empty-title">暂无预警信息</text>
								<text class="empty-desc">您附近{{ currentRadius/1000 }}km范围内暂时没有预警</text>
								<view class="empty-actions">
									<view class="empty-btn" @click="expandSearchRadius">扩大搜索范围</view>
									<view class="empty-btn secondary" @click="handleRefreshAlerts">刷新重试</view>
								</view>
							</view>

							<!-- 预警列表 -->
							<view class="content-list" v-if="!isLoadingAlerts && filteredAlerts.length > 0">
								<view
									class="list-item alert-item"
									v-for="(alert, index) in filteredAlerts"
									:key="index"
									:class="alert.level"
									@click="viewAlert(alert)"
									v-memo="[alert.level, alert.title, alert.status]"
								>
									<view class="item-icon">
										<text class="icon-emoji" v-if="alert.level === 'high' || alert.level === 'critical'">🚨</text>
										<text class="icon-emoji" v-else-if="alert.level === 'medium'">⚠️</text>
										<text class="icon-emoji" v-else>📢</text>
									</view>
									<view class="item-content">
										<text class="item-title">{{ alert.title }}</text>
										<text class="item-desc">{{ alert.description }}</text>
										<view class="item-meta">
											<text class="meta-distance" v-if="alert.distanceText">📍 {{ alert.distanceText }}</text>
											<text class="meta-time">{{ alert.time }}</text>
										</view>
									</view>
									<view class="item-status">
										<text>{{ alert.status }}</text>
									</view>
								</view>
							</view>
						</view>
					</view>

					<!-- 右栏：避险点 -->
					<view class="column-item">
						<view class="info-card">
							<view class="card-header">
								<view class="header-left">
									<text class="card-title">附近避险点<text class="count-badge-inline">{{ shelters.length || 0 }}</text></text>
								</view>
								<view class="header-actions">
									<text class="tip-text">点击查看路线</text>
								</view>
							</view>

							<!-- 空状态 -->
							<view class="empty-state" v-if="!shelters || shelters.length === 0">
								<view class="empty-icon">🏢</view>
								<text class="empty-title">暂无避险点信息</text>
								<text class="empty-desc">正在加载附近的避险点数据...</text>
							</view>

							<view class="content-list" v-else>
								<view
									class="list-item shelter-item"
									v-for="(shelter, index) in shelters"
									:key="index"
									@click="selectShelter(shelter)"
									v-memo="[shelter.name, shelter.distance, shelter.status]"
								>
									<view class="item-icon">
										<text class="icon-emoji">🏢</text>
									</view>
									<view class="item-content">
										<text class="item-title">{{ shelter.name }}</text>
										<text class="item-desc">{{ shelter.address }}</text>
										<view class="item-meta">
											<text class="meta-distance">📍 {{ shelter.distance }}</text>
											<text class="meta-status" :class="shelter.status">{{ shelter.statusText }}</text>
										</view>
									</view>
								</view>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 筛选弹窗 -->
		<view v-if="showFilterModal" class="modal-overlay" @click="showFilterModal = false">
			<view class="modal-content" @click.stop>
				<view class="modal-header">
					<text class="modal-title">筛选预警</text>
					<text class="modal-close" @click="showFilterModal = false">✕</text>
				</view>
				
				<view class="modal-body">
					<!-- 距离范围筛选 -->
					<view class="filter-section">
						<text class="filter-label">距离范围</text>
						<view class="filter-options">
							<view 
								class="filter-option"
								v-for="option in radiusOptions"
								:key="option.value"
								:class="{ active: currentRadius === option.value }"
								@click="selectRadius(option.value)"
							>
								<text>{{ option.label }}</text>
								<text class="option-icon">{{ currentRadius === option.value ? '✓' : '' }}</text>
							</view>
						</view>
					</view>
					
					<!-- 预警等级筛选 -->
					<view class="filter-section">
						<text class="filter-label">预警等级</text>
						<view class="filter-options">
							<view 
								class="filter-option"
								v-for="option in levelOptions"
								:key="option.value"
								:class="{ active: currentLevel === option.value }"
								@click="selectLevel(option.value)"
							>
								<text>{{ option.label }}</text>
								<text class="option-icon">{{ currentLevel === option.value ? '✓' : '' }}</text>
							</view>
						</view>
					</view>
				</view>
				
				<view class="modal-footer">
					<view class="modal-btn reset" @click="resetAllFilters">重置</view>
					<view class="modal-btn confirm" @click="applyFilters">确定</view>
				</view>
			</view>
		</view>

	</view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, defineAsyncComponent } from 'vue'
import { onShow } from '@dcloudio/uni-app'

// 性能优化：异步加载非关键组件，不阻塞首屏渲染
// WebNavBar保持同步加载，因为它是首屏关键内容
import WebNavBar from '@/components/WebNavBar.vue'
// WebSidebar异步加载，延迟渲染
const WebSidebar = defineAsyncComponent(() => import('@/components/WebSidebar.vue'))

// 数据服务按需导入
import { shelters, alerts, replaceShelters, refreshAlerts, refreshNearbyAlertsShared, loading, alertStats, getLastUpdateTimeText, setSelectedShelter, addAlert, formatAlertForDisplay } from '@/services/sharedData.js'

// 响应式数据
const status = ref({
    current: '安全',
    riskLevel: '低',
    updateTime: '刚刚更新'
})

// 筛选相关
const showFilterModal = ref(false)
const currentRadius = ref(50000)
const currentLevel = ref('')
const isLoadingAlerts = ref(false)
const lastRefreshAt = ref(0)
const minRefreshInterval = 30 * 1000
let statusTimer = null

// 距离范围选项
const radiusOptions = [
    { label: '10km', value: 10000 },
    { label: '30km', value: 30000 },
    { label: '50km', value: 50000 },
    { label: '100km', value: 100000 }
]

// 预警等级选项
const levelOptions = [
    { label: '全部等级', value: '' },
    { label: '紧急', value: 'critical' },
    { label: '高风险', value: 'high' },
    { label: '中风险', value: 'medium' },
    { label: '低风险', value: 'low' }
]

// 页面导航相关
const navigateToGisReport = () => {
	uni.showModal({
		title: '地图上报',
		content: '即将前往GIS页面进行地图上报预警信息，您可以在地图上精确选择预警位置',
		confirmText: '前往',
		cancelText: '取消',
		success: (res) => {
			if (res.confirm) {
				uni.navigateTo({ url: '/pages/gis/gis' })
			}
		}
	})
}

// 最近避险点距离
const nearestShelterDistance = computed(() => {
    const list = Array.isArray(shelters?.value) ? shelters.value : []
    if (!list.length) return '—'
    const sorted = [...list].sort((a, b) => {
        const da = typeof a.distanceMeters === 'number' ? a.distanceMeters : Number.MAX_SAFE_INTEGER
        const db = typeof b.distanceMeters === 'number' ? b.distanceMeters : Number.MAX_SAFE_INTEGER
        return da - db
    })
    const nearest = sorted[0]
    return nearest?.distance || (typeof nearest?.distanceMeters === 'number' ? formatDistance(nearest.distanceMeters) : '—')
})

// 过滤后的预警列表
const filteredAlerts = computed(() => {
    let result = alerts.value || []
    if (currentLevel.value) {
        result = result.filter(alert => alert.level === currentLevel.value)
    }
    return result
})

// 是否有激活的筛选条件
const hasActiveFilters = computed(() => {
    return currentRadius.value !== 50000 || currentLevel.value !== ''
})

// 距离格式化
const formatDistance = (distance) => {
    if (!distance || typeof distance !== 'number' || distance <= 0) return '—'
    if (distance < 1000) return `${Math.round(distance)}米`
    const km = distance / 1000
    const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10
    return `${value}公里`
}

// 筛选相关方法
const selectRadius = (value) => {
    currentRadius.value = value
}

const selectLevel = (value) => {
    currentLevel.value = value
}

const getLevelText = (level) => {
    const option = levelOptions.find(opt => opt.value === level)
    return option ? option.label : level
}

const resetRadiusFilter = async () => {
    currentRadius.value = 50000
    await applyFilters()
}

const resetLevelFilter = () => {
    currentLevel.value = ''
}

const resetAllFilters = async () => {
    currentRadius.value = 50000
    currentLevel.value = ''
    showFilterModal.value = false
    await applyFilters()
}

const applyFilters = async () => {
    showFilterModal.value = false
    await refreshAlertsData()
}

const expandSearchRadius = async () => {
    const currentIndex = radiusOptions.findIndex(opt => opt.value === currentRadius.value)
    if (currentIndex < radiusOptions.length - 1) {
        currentRadius.value = radiusOptions[currentIndex + 1].value
        await applyFilters()
    }
}

// 刷新预警信息数据
const refreshAlertsData = async (options = {}) => {
  const { force = false } = options

  if (isLoadingAlerts.value) return

  const now = Date.now()
  if (!force && now - lastRefreshAt.value < minRefreshInterval) {
    return
  }

  try {
    isLoadingAlerts.value = true
    const result = await refreshNearbyAlertsShared({
      radius: currentRadius.value,
      level: currentLevel.value,
      force,
      useCache: true
    })

    if (result && result.list) {
      if (result.total > 0) {
        const hasHigh = result.list.some(a => a.level === 'high' || a.level === 'critical')
        const hasMedium = result.list.some(a => a.level === 'medium')

        if (hasHigh) {
          status.value.riskLevel = '高'
          status.value.current = '注意'
        } else if (hasMedium) {
          status.value.riskLevel = '中'
          status.value.current = '安全'
        } else {
          status.value.riskLevel = '低'
          status.value.current = '安全'
        }
      } else {
        status.value.riskLevel = '低'
        status.value.current = '安全'
      }
    }

    status.value.updateTime = getLastUpdateTimeText()
    lastRefreshAt.value = Date.now()
  } catch (error) {
    console.error('获取附近预警信息失败:', error)
    try {
      await refreshAlerts()
    } catch (fallbackError) {
      console.error('降级方案也失败:', fallbackError)
    }
  } finally {
    isLoadingAlerts.value = false
  }
}

onMounted(async () => {
	await refreshAlertsData({ force: true })
	statusTimer = setInterval(() => {
		status.value.updateTime = new Date().toLocaleTimeString('zh-CN', {
			hour: '2-digit',
			minute: '2-digit'
		})
	}, 60000)
})

onShow(async () => {
	await refreshAlertsData()
})

onUnmounted(() => {
	if (statusTimer) {
		clearInterval(statusTimer)
		statusTimer = null
	}
})

// 页面跳转方法
const navigateToTab = (url) => {
    uni.switchTab({ url })
}

const navigateToMap = () => {
	uni.switchTab({ url: '/pages/map/map' })
}

const selectShelter = (shelter) => {
    uni.showModal({
        title: '查看路线',
        content: `${shelter.name}\n距离: ${shelter.distance}\n地址: ${shelter.address}\n\n即将前往地图页面规划路线`,
        confirmText: '去导航',
        cancelText: '取消',
        success: (res) => {
            if (res.confirm) {
                setSelectedShelter(shelter)
                uni.switchTab({ url: '/pages/map/map' })
            }
        }
    })
}

const viewAlert = (alert) => {
    uni.showModal({
        title: alert.title,
        content: `${alert.description}\n\n时间: ${alert.time}\n状态: ${alert.status}`,
        confirmText: '确定',
        showCancel: false
    })
}

const navigateToMonitor = () => {
	uni.switchTab({ url: '/pages/monitor/monitor' })
}

const getStatusClass = (currentStatus) => {
	const classMap = {
		'安全': 'status-safe',
		'注意': 'status-warning',
		'危险': 'status-danger'
	}
	return classMap[currentStatus] || 'status-safe'
}

const getRiskClass = (riskLevel) => {
	const classMap = {
		'低': 'risk-low',
		'中': 'risk-medium',
		'高': 'risk-high'
	}
	return classMap[riskLevel] || 'risk-low'
}

// 一键求助
const oneClickHelp = (type) => {
	let title = ''
	let content = ''

	switch (type) {
		case 'location':
			title = '发送位置'
			content = '将发送当前位置信息给救援人员，是否继续？'
			break
		case 'contact':
			title = '联系家人'
			content = '将通知家人当前位置，是否继续？'
			break
		case 'emergency':
			title = '紧急求助'
			content = '将向所有紧急联系人发送求助信息，是否继续？'
			break
	}

	uni.showModal({
		title,
		content,
		confirmText: '发送',
		cancelText: '取消',
		success: (res) => {
			if (res.confirm) {
				uni.showLoading({ title: '发送中...' })
				setTimeout(() => {
					uni.hideLoading()
					uni.showToast({ title: '信息已发送', icon: 'success' })
				}, 1500)
			}
		}
	})
}


const handleRefreshAlerts = async () => {
	if (isLoadingAlerts.value) return

	try {
		isLoadingAlerts.value = true
		uni.showLoading({ title: '刷新中...' })
		
		const result = await refreshNearbyAlertsShared({
			radius: currentRadius.value,
			level: currentLevel.value,
			force: true,
			useCache: false
		})
		
		if (result && result.list) {
			
			if (result.total > 0) {
				const hasHigh = result.list.some(a => a.level === 'high' || a.level === 'critical')
				const hasMedium = result.list.some(a => a.level === 'medium')
				
				if (hasHigh) {
					status.value.riskLevel = '高'
					status.value.current = '注意'
				} else if (hasMedium) {
					status.value.riskLevel = '中'
					status.value.current = '安全'
				} else {
					status.value.riskLevel = '低'
					status.value.current = '安全'
				}
			}
			
			uni.showToast({ title: `已更新，共${result.total}条预警`, icon: 'success' })
		}
		
		status.value.updateTime = getLastUpdateTimeText()
		lastRefreshAt.value = Date.now()
	} catch (error) {
		console.error('刷新预警失败:', error)
	} finally {
		isLoadingAlerts.value = false
		uni.hideLoading()
	}
}
</script>

<style scoped>
.web-container {
	min-height: 100vh;
	background: #f2f6fb;
}

/* 主内容包装器 */
.main-wrapper {
	margin-left: 240px; /* 侧边栏宽度 */
	margin-top: 70px; /* 顶部导航栏高度 */
	min-height: calc(100vh - 70px);
	transition: margin-left 0.3s ease;
}

.content-container {
	max-width: 1400px;
	margin: 0 auto;
	padding: 30px;
}

/* Hero区域 */
.hero-section {
	margin-bottom: 24px;
}

.hero-card {
	background: #4a90e2;
	color: white;
	border-radius: 16px;
	padding: 20px;
	box-shadow: 0 10px 30px rgba(74, 144, 226, 0.3);
}

.hero-content {
	display: flex;
	align-items: stretch;
	gap: 20px;
}

/* 左侧区域 */
.hero-left {
	flex-shrink: 0;
	display: flex;
	flex-direction: column;
	justify-content: space-between;
	min-width: 200px;
}

.status-header {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.header-left {
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.status-main-title {
	font-size: 24px;
	font-weight: 700;
	will-change: transform;
}

.status-update-time {
	font-size: 13px;
	opacity: 0.9;
}

.refresh-btn-wrapper {
	margin-top: auto;
}

.refresh-btn {
	display: inline-flex;
	align-items: center;
	gap: 8px;
	padding: 10px 18px;
	background: rgba(255, 255, 255, 0.2);
	border-radius: 20px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.refresh-btn:hover {
	background: rgba(255, 255, 255, 0.3);
	transform: translateY(-2px);
}

.refresh-icon {
	font-size: 16px;
}

.refresh-text {
	font-size: 14px;
	font-weight: 500;
}

/* 右侧区域：2行3列网格 */
.hero-right {
	flex: 1;
	display: flex;
	align-items: center;
}

.status-grid-2x3 {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	grid-template-rows: repeat(2, 1fr);
	gap: 10px;
	width: 100%;
}

/* 状态项（紧凑版） */
.status-item-compact {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4px;
	padding: 12px 10px;
	background: #6ea9ea;
	border-radius: 12px;
	border: 1px solid rgba(255, 255, 255, 0.35);
	transition: all 0.3s ease;
}

.status-item-compact:hover {
	background: rgba(255, 255, 255, 0.25);
	transform: translateY(-2px);
}

.status-icon-compact {
	font-size: 28px;
}

.status-value-compact {
	font-size: 20px;
	font-weight: 700;
}

.status-value-compact.status-safe { color: #ffffff; }
.status-value-compact.status-warning { color: #b45309; }
.status-value-compact.status-danger { color: #b91c1c; }
.status-value-compact.risk-low { color: #1e3a8a; }
.status-value-compact.risk-medium { color: #b45309; }
.status-value-compact.risk-high { color: #b91c1c; }

.status-label-compact {
	font-size: 12px;
	opacity: 0.9;
	text-align: center;
}

/* 一键求助项 */
.help-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 4px;
	padding: 12px 10px;
	background: rgba(255, 255, 255, 0.2);
	border-radius: 12px;
	backdrop-filter: blur(10px);
	cursor: pointer;
	transition: all 0.3s ease;
}

.help-item:hover {
	background: rgba(255, 255, 255, 0.35);
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.help-item:active {
	transform: translateY(0);
}

.help-icon {
	font-size: 28px;
}

.help-text {
	font-size: 13px;
	font-weight: 500;
	text-align: center;
}

/* 两栏布局 */
.two-column-layout {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 24px;
}

.column-item {
	display: flex;
	flex-direction: column;
}

/* 统一卡片样式 */
.info-card {
	background: white;
	border-radius: 16px;
	padding: 20px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
	transition: all 0.3s ease;
	height: 100%;
	display: flex;
	flex-direction: column;
}

.info-card:hover {
	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

/* 卡片头部 */
.card-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 16px;
	padding-bottom: 12px;
	border-bottom: 2px solid #f0f0f0;
}

.header-left {
	display: flex;
	align-items: center;
}

.card-title {
	font-size: 18px;
	font-weight: 600;
	color: #333;
	display: flex;
	align-items: center;
	gap: 8px;
}

.count-badge-inline {
	background: #4a90e2;
	color: white;
	font-size: 12px;
	padding: 2px 10px;
	border-radius: 10px;
	font-weight: 600;
	min-width: 24px;
	text-align: center;
	display: inline-block;
	margin-left: 8px;
}

.header-actions {
	display: flex;
	gap: 10px;
	align-items: center;
}

.tip-text {
	font-size: 13px;
	color: #999;
}

.action-btn {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 8px 16px;
	border-radius: 20px;
	cursor: pointer;
	transition: all 0.3s ease;
	font-size: 14px;
}

.action-btn.filter {
	background: #f5f5f5;
	color: #666;
}

.action-btn.filter:hover {
	background: #e8e8e8;
	transform: translateY(-2px);
}

.action-btn.gis-report {
	background: #2f80ed;
	color: #ffffff;
}

.action-btn.gis-report:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(40, 167, 69, 0.3);
}

.btn-icon {
	font-size: 16px;
}

.btn-text {
	font-weight: 500;
}

/* 筛选标签 */
.filter-tags {
	display: flex;
	gap: 10px;
	margin-bottom: 15px;
	flex-wrap: wrap;
}

.filter-tag {
	background: rgba(74, 144, 226, 0.1);
	color: #4a90e2;
	padding: 6px 14px;
	border-radius: 20px;
	font-size: 13px;
	display: flex;
	align-items: center;
	gap: 8px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.filter-tag:hover {
	background: rgba(74, 144, 226, 0.15);
}

.filter-tag.reset-all {
	background: rgba(255, 107, 107, 0.1);
	color: #ff6b6b;
}

.filter-tag.reset-all:hover {
	background: rgba(255, 107, 107, 0.15);
}

.tag-close {
	font-size: 12px;
	font-weight: bold;
}

/* 加载状态 */
.loading-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 60px 0;
	gap: 15px;
}

.loading-spinner {
	width: 50px;
	height: 50px;
	border: 4px solid rgba(74, 144, 226, 0.2);
	border-top-color: #4a90e2;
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

/* 空状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	padding: 60px 40px;
	text-align: center;
}

.empty-icon {
	font-size: 60px;
	margin-bottom: 15px;
}

.empty-title {
	font-size: 18px;
	font-weight: 600;
	color: #333;
	margin-bottom: 10px;
}

.empty-desc {
	font-size: 14px;
	color: #999;
	margin-bottom: 25px;
	line-height: 1.5;
}

.empty-actions {
	display: flex;
	gap: 12px;
}

.empty-btn {
	background: #4a90e2;
	color: white;
	padding: 10px 24px;
	border-radius: 20px;
	font-size: 14px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.empty-btn:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);
}

.empty-btn.secondary {
	background: rgba(74, 144, 226, 0.1);
	color: #4a90e2;
}

.empty-btn.secondary:hover {
	background: rgba(74, 144, 226, 0.15);
}

/* 内容列表 */
.content-list {
	max-height: 520px;
	overflow-y: auto;
	flex: 1;
}

.list-item {
	display: flex;
	align-items: flex-start;
	padding: 14px;
	border-radius: 12px;
	margin-bottom: 10px;
	gap: 12px;
	cursor: pointer;
	transition: all 0.3s ease;
	background: #f8f9fa;
}

.list-item:hover {
	background: #e9ecef;
	transform: translateX(3px);
}

.list-item:last-child {
	margin-bottom: 0;
}

/* 预警项特定样式 */
.alert-item.critical {
	background: #ffe8e8;
	border-left: 4px solid #b91c1c;
}

.alert-item.high {
	background: #ffe8e8;
	border-left: 4px solid #b91c1c;
}

.alert-item.medium {
	background: #fff4df;
	border-left: 4px solid #b45309;
}

.alert-item.low {
	background: #eaf3ff;
	border-left: 4px solid #1e3a8a;
}

.alert-item:hover {
	background: rgba(74, 144, 226, 0.1);
}

/* 避险点项特定样式 */
.shelter-item {
	border-left: 4px solid #4a90e2;
}

.shelter-item:hover {
	background: rgba(74, 144, 226, 0.1);
}

/* 列表项图标 */
.item-icon {
	flex-shrink: 0;
	width: 44px;
	height: 44px;
	background: white;
	border-radius: 10px;
	display: flex;
	align-items: center;
	justify-content: center;
}

.icon-emoji {
	font-size: 22px;
}

/* 列表项内容 */
.item-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 6px;
	min-width: 0;
}

.item-title {
	font-size: 15px;
	font-weight: 600;
	color: #333;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.item-desc {
	font-size: 13px;
	color: #666;
	line-height: 1.4;
	overflow: hidden;
	text-overflow: ellipsis;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	line-clamp: 2;
	-webkit-box-orient: vertical;
}

.item-meta {
	display: flex;
	align-items: center;
	gap: 10px;
	flex-wrap: wrap;
}

.meta-distance {
	font-size: 12px;
	color: #4a90e2;
	background: rgba(74, 144, 226, 0.1);
	padding: 3px 8px;
	border-radius: 10px;
	font-weight: 500;
}

.meta-time {
	font-size: 12px;
	color: #999;
}

.meta-status {
	font-size: 12px;
	padding: 3px 8px;
	border-radius: 10px;
	font-weight: 500;
}

.meta-status.open {
	color: #1e3a8a;
	background: #eaf3ff;
}

.meta-status.full {
	color: #b91c1c;
	background: #ffe8e8;
}

/* 列表项状态 */
.item-status {
	font-size: 12px;
	color: #4a90e2;
	background: rgba(74, 144, 226, 0.1);
	padding: 6px 12px;
	border-radius: 12px;
	flex-shrink: 0;
	align-self: flex-start;
}


/* 弹窗 */
.modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(15, 23, 42, 0.28);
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
	max-width: 500px;
	max-height: 85vh;
	overflow-y: auto;
	animation: slideUp 0.3s ease;
}

.modal-content.large {
	max-width: 650px;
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
	padding: 25px 30px;
	border-bottom: 1px solid #f0f0f0;
}

.modal-title {
	font-size: 20px;
	font-weight: 600;
	color: #333;
}

.modal-close {
	font-size: 24px;
	color: #999;
	cursor: pointer;
	padding: 5px;
	transition: color 0.3s ease;
}

.modal-close:hover {
	color: #666;
}

.modal-body {
	padding: 25px 30px;
	max-height: 60vh;
	overflow-y: auto;
}

/* 筛选选项 */
.filter-section {
	margin-bottom: 25px;
}

.filter-label {
	display: block;
	font-size: 15px;
	font-weight: 600;
	color: #333;
	margin-bottom: 12px;
}

.filter-options {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 10px;
}

.filter-option {
	background: #f8f9fa;
	border: 2px solid transparent;
	border-radius: 10px;
	padding: 14px;
	display: flex;
	justify-content: space-between;
	align-items: center;
	cursor: pointer;
	transition: all 0.3s ease;
}

.filter-option:hover {
	background: #e9ecef;
}

.filter-option.active {
	background: rgba(74, 144, 226, 0.1);
	border-color: #4a90e2;
}

.option-icon {
	font-size: 16px;
	color: #4a90e2;
	font-weight: bold;
}


/* 弹窗底部 */
.modal-footer {
	display: flex;
	gap: 15px;
	padding: 20px 30px;
	border-top: 1px solid #f0f0f0;
}

.modal-btn {
	flex: 1;
	text-align: center;
	padding: 12px;
	border-radius: 10px;
	font-size: 15px;
	font-weight: 600;
	cursor: pointer;
	transition: all 0.3s ease;
}

.modal-btn.reset, .modal-btn.cancel {
	background: #f8f9fa;
	color: #666;
}

.modal-btn.reset:hover, .modal-btn.cancel:hover {
	background: #e9ecef;
}

.modal-btn.confirm {
	background: #4a90e2;
	color: white;
}

.modal-btn.confirm:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);
}

.modal-btn.loading {
	opacity: 0.7;
	pointer-events: none;
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
	.main-wrapper {
		margin-left: 70px; /* 折叠侧边栏宽度 */
	}
	
	.hero-content {
		flex-direction: column;
		gap: 20px;
	}
	
	.hero-left {
		min-width: auto;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
	}
	
	.refresh-btn-wrapper {
		margin-top: 0;
	}
}

@media screen and (max-width: 992px) {
	.two-column-layout {
		grid-template-columns: 1fr;
	}
	
	.content-container {
		padding: 20px;
	}
	
	.status-grid-2x3 {
		grid-template-columns: repeat(2, 1fr);
		grid-template-rows: repeat(3, 1fr);
	}
}

@media screen and (max-width: 768px) {
	.main-wrapper {
		margin-left: 0;
	}
	
	.hero-card {
		padding: 20px;
	}
	
	.hero-left {
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}
	
	.status-grid-2x3 {
		grid-template-columns: 1fr;
		grid-template-rows: auto;
	}
	
	.refresh-btn-wrapper {
		width: 100%;
	}
	
	.refresh-btn {
		width: 100%;
		justify-content: center;
	}
}

/* 滚动条样式 */
.content-list::-webkit-scrollbar,
.modal-body::-webkit-scrollbar {
	width: 6px;
}

.content-list::-webkit-scrollbar-thumb,
.modal-body::-webkit-scrollbar-thumb {
	background: #ddd;
	border-radius: 3px;
}

.content-list::-webkit-scrollbar-thumb:hover,
.modal-body::-webkit-scrollbar-thumb:hover {
	background: #bbb;
}
</style>

