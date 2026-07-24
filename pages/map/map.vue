<template>
	<view class="web-container">
		<!-- 顶部导航栏 -->
		<WebNavBar />
		
		<!-- 侧边栏 -->
		<WebSidebar />
		
	<!-- 主内容区 -->
	<view class="main-wrapper">
		<view class="map-layout">
			<!-- 地图容器 -->
			<view class="map-container">
				<!-- #ifdef MP-WEIXIN -->
				<map
					id="wx-map"
					class="map-content"
					:latitude="mpCenter.lat"
					:longitude="mpCenter.lng"
					:scale="mpScale"
					:markers="mpMarkers"
					:polyline="mpPolylines"
					:show-location="true"
					:show-compass="true"
					:show-scale="true"
					:enable-3D="false"
					:enable-overlooking="false"
					:enable-zoom="true"
					:enable-scroll="true"
					:enable-rotate="false"
					@markertap="onMPMarkerTap"
					@updated="onMapUpdated"
				/>
				<!-- #endif -->
				
				<!-- #ifdef H5 -->
				<view id="h5-map" class="map-content"></view>
				<!-- #endif -->
				
				<!-- 搜索栏 - 地图内左上角 -->
				<view class="map-search-bar">
					<view class="search-input">
						<text class="search-icon">🔍</text>
						<input 
							class="search-text" 
							placeholder="搜索地点或避险点" 
							v-model="searchText"
							@input="onSearchInput"
							@confirm="handleSearch"
							@focus="showSearchHistory = true"
						/>
						<text 
							v-if="searchText" 
							class="clear-search-icon" 
							@click="clearSearch"
						>✕</text>
					</view>
					
			<!-- 搜索历史 -->
			<view v-if="showSearchHistory && searchHistory.length > 0 && !searchText && !showSuggest" class="search-history-panel" @click.stop>
				<view class="history-header">
					<text class="history-title">最近搜索</text>
					<view class="clear-history-btn" @click.stop="clearSearchHistory">
						<text>清空</text>
					</view>
				</view>
				<view class="history-tags">
					<view 
						class="history-tag" 
						v-for="(item, index) in searchHistory" 
						:key="index"
						@click.stop="selectHistoryItem(item)"
					>
						<text>{{ item }}</text>
					</view>
				</view>
			</view>
					
					<!-- 搜索提示 -->
					<SearchSuggestList
						v-if="showSuggest && suggestList.length"
						:suggestions="suggestList"
						:loading="suggestLoading"
						@select="onSelectSuggest"
					/>

					<!-- 搜索结果列表 -->
					<SearchResultList
						v-if="searchResults.length"
						:results="searchResults"
						:loading="isSearching"
						@select="selectSearchResult"
					/>
				</view>
				
				<!-- 地图控制面板 - 地图内左侧 -->
				<view class="map-controls">
					<view class="control-item" @click="handleLocation">
						<text class="control-icon">📍</text>
						<text class="control-text">定位</text>
					</view>
					
					<view class="control-item" @click="handleRoute">
						<text class="control-icon">🛣️</text>
						<text class="control-text">路径</text>
					</view>
					
					<view class="control-item" @click="toggleShelterLayer">
						<text class="control-icon">🏠</text>
						<text class="control-text">避险点</text>
					</view>
					
					<view class="control-item" @click="handleReset">
						<text class="control-icon">↩️</text>
						<text class="control-text">返回</text>
					</view>
				</view>
				
				<!-- 统一图层切换按钮组 - 地图右下角 -->
				<view class="unified-layer-container">
					<view v-if="mapLayers.route" class="unified-layer-group">
						<view 
							class="unified-layer-btn" 
							:class="{ active: routeMode === 'driving' }"
							@click="setRouteMode('driving')"
						>
							<text class="unified-btn-text">驾车</text>
						</view>
						<view 
							class="unified-layer-btn" 
							:class="{ active: routeMode === 'walking' }"
							@click="setRouteMode('walking')"
						>
							<text class="unified-btn-text">步行</text>
						</view>
					</view>

					<view class="unified-layer-group">
						<view 
							class="unified-layer-btn" 
							:class="{ active: currentMapType === 'vector' && !mapLayers.risk }"
							@click="switchToVectorMap"
						>
							<text class="unified-btn-text">地图</text>
						</view>
						<view 
							class="unified-layer-btn risk-btn" 
							:class="{ active: mapLayers.shelter }"
							@click="toggleShelterLayer"
						>
							<text class="unified-btn-text">避险点</text>
						</view>
					</view>
				</view>

				<!-- 路线信息卡片 - 地图底部居中 -->
				<view 
					v-if="mapLayers.route && routeInfo.distance > 0" 
					class="route-info-card route-info-centered"
				>
					<view class="route-info-main">
						<text class="route-info-text">距离：{{ formatDistance(routeInfo.distance) }}</text>
					</view>
				</view>
			</view>

			<!-- 右侧边栏 - 附近避险点 -->
			<view class="map-sidebar">
				<!-- 当前位置信息 -->
				<view class="location-info">
					<view class="info-header">
						<text class="info-title">当前位置</text>
						<text class="info-status" :class="getStatusClass(locationStatus)">{{ locationStatus }}</text>
					</view>
					<view class="info-content">
						<text class="info-address">{{ currentAddress }}</text>
						<text class="info-coords" v-if="currentCoords">{{ currentCoords }}</text>
					</view>
				</view>

				<!-- 预警信息卡片 -->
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
						</view>
					</view>

					<view class="filter-tags" v-if="hasActiveFilters">
						<view class="filter-tag" v-if="currentRadius !== 50000">
							<text>{{ currentRadius / 1000 }}km</text>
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

					<view class="card-content">
						<view class="loading-state" v-if="isLoadingAlerts">
							<view class="loading-spinner"></view>
							<text class="loading-text">正在获取预警信息...</text>
						</view>

						<view class="empty-state" v-else-if="filteredAlerts.length === 0">
							<view class="empty-icon">🎉</view>
							<text class="empty-title">暂无预警信息</text>
							<text class="empty-desc">您附近{{ currentRadius / 1000 }}km范围内暂时没有预警</text>
							<view class="empty-actions">
								<view class="empty-btn" @click="expandSearchRadius">扩大搜索范围</view>
								<view class="empty-btn secondary" @click="handleRefreshAlerts">刷新重试</view>
							</view>
						</view>

						<view class="content-list" v-if="!isLoadingAlerts && filteredAlerts.length > 0">
							<view class="list-item alert-item" v-for="(alert, index) in filteredAlerts" :key="index" :class="alert.level" @click="viewAlert(alert)" v-memo="[alert.level, alert.title, alert.status]">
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

				<!-- 预警筛选弹窗 -->
				<view v-if="showFilterModal" class="modal-overlay" @click="showFilterModal = false">
					<view class="modal-content" @click.stop>
						<view class="modal-header">
							<text class="modal-title">筛选预警</text>
							<text class="modal-close" @click="showFilterModal = false">✕</text>
						</view>
						<view class="modal-body">
							<view class="filter-section">
								<text class="filter-label">距离范围</text>
								<view class="filter-options">
									<view class="filter-option" v-for="option in radiusOptions" :key="option.value" :class="{ active: currentRadius === option.value }" @click="selectRadius(option.value)">
										<text>{{ option.label }}</text>
										<text class="option-icon">{{ currentRadius === option.value ? '✓' : '' }}</text>
									</view>
								</view>
							</view>
							<view class="filter-section">
								<text class="filter-label">预警等级</text>
								<view class="filter-options">
									<view class="filter-option" v-for="option in levelOptions" :key="option.value" :class="{ active: currentLevel === option.value }" @click="selectLevel(option.value)">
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

				<!-- 附近避险点 -->
				<ShelterCard :full-height="true" @shelter-click="selectShelter" />
		</view>
	</view>
	
	<!-- 确认清空搜索历史弹窗 -->
	<view v-if="showClearConfirm" class="confirm-overlay" @click="cancelClearHistory">
		<view class="confirm-dialog" @click.stop>
			<view class="confirm-header">
				<text class="confirm-title">确认清空</text>
			</view>
			<view class="confirm-body">
				<text class="confirm-text">确定要清空所有搜索历史吗？</text>
			</view>
			<view class="confirm-footer">
				<view class="confirm-btn cancel" @click="cancelClearHistory">
					<text>取消</text>
				</view>
				<view class="confirm-btn confirm" @click="confirmClearHistory">
					<text>清空</text>
				</view>
			</view>
		</view>
	</view>
	</view>
</view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, defineAsyncComponent } from 'vue'
import { onShow } from '@dcloudio/uni-app'

// 性能优化：同步加载关键组件
import WebNavBar from '@/components/WebNavBar.vue'

// 性能优化：异步加载非关键组件，不阻塞首屏渲染
const WebSidebar = defineAsyncComponent(() => import('@/components/WebSidebar.vue'))
const SearchSuggestList = defineAsyncComponent(() => import('@/components/SearchSuggestList.vue'))
const SearchResultList = defineAsyncComponent(() => import('@/components/SearchResultList.vue'))
const ShelterCard = defineAsyncComponent(() => import('@/components/ShelterCard.vue'))

// 数据服务导入
import { searchPlaces, suggestPlaces } from '@/services/qqmap.js'
import { getRoute } from '@/services/qqmapDirections.js'
import { shelters, alerts, selectedShelter, setSelectedShelter, refreshNearbyAlertsShared, refreshNearbySheltersShared, refreshAlerts } from '@/services/sharedData.js'

// 响应式数据
const searchText = ref('')
const locationStatus = ref('定位中...')
const currentAddress = ref('正在获取位置信息...')
const currentCoords = ref('')

const locationDetails = ref({
	nearbyPOI: '',
	reference: '',
	addressComponent: null,
	pois: []
}) // 逆地址解析的详细信息

// 地图图层管理
const currentMapType = ref('vector') // 当前地图类型
const mapLayers = ref({
  shelter: null,         // 避险点图层（自定义开关）
  search: null,          // 搜索结果点图层（常规搜索）
  searchHighlight: null, // 搜索高亮单点
  route: null,           // 路线图层
  routeMarkers: null     // 起终点标记层
})

// 路线规划状态
const routeMode = ref('driving') // 'driving' | 'walking'
const routing = ref(false)
const routeInfo = ref({ distance: 0, duration: 0 })
const selectedDestination = ref(null)
// shelters 来自全局共享模块，保障与首页同步

// 预警筛选相关
const showFilterModal = ref(false)
const currentRadius = ref(50000)
const currentLevel = ref('')
const isLoadingAlerts = ref(false)

const radiusOptions = [
	{ label: '10km', value: 10000 },
	{ label: '30km', value: 30000 },
	{ label: '50km', value: 50000 },
	{ label: '100km', value: 100000 }
]

const levelOptions = [
	{ label: '全部等级', value: '' },
	{ label: '紧急', value: 'critical' },
	{ label: '高风险', value: 'high' },
	{ label: '中风险', value: 'medium' },
	{ label: '低风险', value: 'low' }
]

const filteredAlerts = computed(() => {
	let result = Array.isArray(alerts?.value) ? alerts.value : []
	if (currentLevel.value) {
		result = result.filter((alert) => alert.level === currentLevel.value)
	}
	return result
})

const hasActiveFilters = computed(() => currentRadius.value !== 50000 || currentLevel.value !== '')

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

const resetLevelFilter = async () => {
	currentLevel.value = ''
	await applyFilters()
}

const resetAllFilters = async () => {
	currentRadius.value = 50000
	currentLevel.value = ''
	showFilterModal.value = false
	await applyFilters()
}

const applyFilters = async () => {
	showFilterModal.value = false
	await refreshAlertsData({ force: true })
}

const expandSearchRadius = async () => {
	const currentIndex = radiusOptions.findIndex(opt => opt.value === currentRadius.value)
	if (currentIndex < radiusOptions.length - 1) {
		currentRadius.value = radiusOptions[currentIndex + 1].value
		await applyFilters()
	}
}

const refreshAlertsData = async (options = {}) => {
	const { force = false } = options
	try {
		isLoadingAlerts.value = true
		await refreshNearbyAlertsShared({
			radius: currentRadius.value,
			level: currentLevel.value,
			force,
			useCache: true
		})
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
			uni.showToast({ title: `已更新，共${result.total || result.list.length}条预警`, icon: 'success' })
		}
	} catch (error) {
		console.error('刷新预警失败:', error)
	} finally {
		isLoadingAlerts.value = false
		uni.hideLoading()
	}
}

const viewAlert = (alert) => {
	uni.showModal({
		title: alert.title,
		content: `${alert.description}\n\n时间: ${alert.time}\n状态: ${alert.status}`,
		confirmText: '确定',
		showCancel: false
	})
}


// 小程序地图状态
const mpCenter = ref({ lat: 39.9042, lng: 116.4074 })
const mpScale = ref(12)
const mpMarkers = ref([])
const mpPolylines = ref([])
let mpCtx = null

// H5地图状态
// #ifdef H5
let h5Map = null // 腾讯地图实例
let h5Markers = [] // H5端标记数组
let h5Polylines = [] // H5端路线数组
let h5LocationMarker = null // 用户位置标记
let h5InfoWindow = null // 信息窗口
let h5ShelterMarkers = null // H5端避险点标记图层
// #endif

// 获取状态样式类
const getStatusClass = (status) => {
	switch(status) {
		case '已定位': return 'status-success'
		case '定位中...': return 'status-loading'
		case '定位失败': return 'status-error'
		default: return 'status-loading'
	}
}

// 获取位置信息
const handleLocation = () => {
	uni.showLoading({
		title: '定位中...'
	})

	// #ifdef MP-WEIXIN
	// 微信小程序定位授权流程
	uni.getSetting({
		success: (res) => {
			if (res.authSetting['scope.userLocation'] !== false) {
				// 用户未拒绝授权，尝试授权
				uni.authorize({
					scope: 'scope.userLocation',
					success: () => {
						console.log('定位授权成功')
						tryDeviceLocation().then(() => {
							console.log('设备定位流程完成')
						}).catch((error) => {
							console.warn('设备定位失败，使用IP定位:', error)
							fallbackToIPLocation()
						})
					},
					fail: () => {
						console.log('用户拒绝定位授权，引导去设置')
						uni.showModal({
							title: '位置权限',
							content: '需要获取您的地理位置，请在设置中开启位置权限',
							confirmText: '去设置',
							success: (modalRes) => {
								if (modalRes.confirm) {
									uni.openSetting({
										success: () => {
											// 打开设置后，无论用户是否开启权限，都使用IP定位
											fallbackToIPLocation()
										},
										fail: () => {
											fallbackToIPLocation()
										}
									})
								} else {
									fallbackToIPLocation()
								}
							}
						})
					}
				})
			} else {
				// 用户已拒绝授权，直接使用IP定位
				console.log('用户已拒绝定位权限，使用IP定位')
				fallbackToIPLocation()
			}
		},
		fail: () => {
			// 获取设置失败，使用IP定位
			fallbackToIPLocation()
		}
	})
	// #endif
	
	// #ifdef H5
	// H5端直接尝试获取定位，失败后使用IP定位
	console.log('H5端：尝试获取浏览器定位')
	tryDeviceLocation().then(() => {
		console.log('H5设备定位成功')
	}).catch((error) => {
		console.warn('H5设备定位失败，使用IP定位:', error)
		fallbackToIPLocation()
	})
	// #endif
}

// IP定位回退函数
const fallbackToIPLocation = () => {
	getLocationByIP().then((result) => {
		uni.hideLoading()
		if (result && result.position) {
			updateMapCenter(result.position, result.geoInfo)
			try { checkNearbyDisasters() } catch (e) {}
			uni.showToast({
				title: 'IP定位成功',
				icon: 'success',
				duration: 2000
			})
		}
	}).catch((error) => {
		uni.hideLoading()
		console.error('IP定位也失败了:', error)
		locationStatus.value = '定位失败'
		currentAddress.value = '无法获取位置信息'
		currentCoords.value = ''
		uni.showToast({
			title: '定位失败',
			icon: 'error',
			duration: 3000
		})
	})
}

// 设备定位函数
const tryDeviceLocation = () => {
	return new Promise((resolve, reject) => {
		// #ifdef H5
		// H5端使用浏览器的Geolocation API
		if (navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(
				(position) => {
					uni.hideLoading()
					locationStatus.value = '已定位'
					
					const lat = position.coords.latitude
					const lng = position.coords.longitude
					currentCoords.value = `${lng.toFixed(6)}, ${lat.toFixed(6)}`
					
					const pos = { lat, lng }
					
					// 使用逆地址解析获取详细地址
					reverseGeocoding(lat, lng).then((geoResult) => {
						currentAddress.value = geoResult.address
						locationDetails.value = {
							nearbyPOI: geoResult.nearbyPOI,
							reference: geoResult.reference,
							addressComponent: geoResult.addressComponent,
							pois: geoResult.pois
						}
						
						updateMapCenter(pos, geoResult)
						try { checkNearbyDisasters() } catch (e) {}
						
						uni.showToast({
							title: '定位成功',
							icon: 'success'
						})
						
						resolve()
					}).catch((geoError) => {
						console.warn('H5逆地址解析失败:', geoError)
						currentAddress.value = `经度: ${lng.toFixed(6)}, 纬度: ${lat.toFixed(6)}`
						updateMapCenter(pos)
						
						uni.showToast({
							title: '定位成功',
							icon: 'success'
						})
						
						resolve()
					})
				},
				(error) => {
					uni.hideLoading()
					let errorMsg = '定位失败'
					switch(error.code) {
						case error.PERMISSION_DENIED:
							errorMsg = '用户拒绝定位请求'
							break
						case error.POSITION_UNAVAILABLE:
							errorMsg = '位置信息不可用'
							break
						case error.TIMEOUT:
							errorMsg = '定位请求超时'
							break
					}
					console.error('H5定位失败:', errorMsg)
					reject(new Error(errorMsg))
				},
				{
					enableHighAccuracy: true,
					timeout: 10000,
					maximumAge: 0
				}
			)
		} else {
			reject(new Error('浏览器不支持定位'))
		}
		return
		// #endif
		
		// #ifdef MP-WEIXIN
		// 尝试多种定位方式
		const tryGetLocation = (attempt = 1) => {
			const configs = [
				{ type: 'wgs84' }, // 尝试WGS84坐标系
				{ type: 'gcj02' }, // 尝试国测局坐标系
				{ type: 'wgs84', geocode: false } // 尝试不解析地址
			]
			
			if (attempt > configs.length) {
				// 所有尝试都失败了
				uni.hideLoading()
				locationStatus.value = '定位失败'
				currentAddress.value = '无法获取位置信息'
				currentCoords.value = ''
				
				reject(new Error('设备定位所有方式都失败'))
				return
			}
			
			const config = configs[attempt - 1]
			console.log(`尝试设备定位方式 ${attempt}:`, config)
			
			uni.getLocation({
			...config,
			success: (res) => {
				uni.hideLoading()
				locationStatus.value = '已定位'
				
				// 更新坐标信息
				currentCoords.value = `${res.longitude.toFixed(6)}, ${res.latitude.toFixed(6)}`
				
				// 创建坐标对象
				const position = { lat: res.latitude, lng: res.longitude }
				
				// 使用逆地址解析获取详细地址信息
				reverseGeocoding(res.latitude, res.longitude).then((geoResult) => {
					// 更新地址信息
					currentAddress.value = geoResult.address
					
					// 更新详细位置信息
					locationDetails.value = {
						nearbyPOI: geoResult.nearbyPOI,
						reference: geoResult.reference,
						addressComponent: geoResult.addressComponent,
						pois: geoResult.pois
					}
					
					console.log('设备定位逆地址解析成功:', geoResult)
					
					// 更新小程序地图中心点
					updateMapCenter(position, geoResult)
					// 自动灾害检测（避险点刷新改为手动点击卡片刷新）
					try { checkNearbyDisasters() } catch (e) {}
					
					console.log('设备定位成功，地图位置更新成功')
					
					uni.showToast({
						title: '设备定位成功',
						icon: 'success'
					})
					
					resolve() // 设备定位成功
					
				}).catch((geoError) => {
					console.warn('设备定位逆地址解析失败，使用设备返回的地址:', geoError)
					
					// 如果逆地址解析失败，使用设备定位返回的地址
					if (res.address && config.geocode !== false) {
						currentAddress.value = res.address
					} else {
                        currentAddress.value = `经度: ${res.longitude.toFixed(6)}, 纬度: ${res.latitude.toFixed(6)}`
					}
					
									// 更新小程序地图中心点
				updateMapCenter(position)

				// 避险点刷新改为手动点击卡片刷新
				
				console.log('设备定位成功，地图位置更新成功')
					
					// 显示带有逆地址解析错误信息的提示
					uni.showToast({
						title: '定位成功（地址解析部分失败）',
						icon: 'success',
						duration: 3000
					})
					
					resolve() // 设备定位成功
				})
			},
			fail: (err) => {
				console.error(`设备定位尝试 ${attempt} 失败:`, err)
				
				// 如果是坐标系统转换错误，尝试下一种方式
				if (err.errMsg && err.errMsg.includes('translate coordinate system')) {
					console.log('坐标系统转换失败，尝试下一种方式')
					setTimeout(() => {
						tryGetLocation(attempt + 1)
					}, 500)
				} else if (err.errMsg && err.errMsg.includes('requiredPrivateInfos')) {
					// 权限声明问题：提示用户并走 IP 定位兜底
					uni.hideLoading()
					console.warn('定位权限未正确声明在 requiredPrivateInfos 中，请检查 manifest.json 配置')
					console.log('解决方案：')
					console.log('1. 在 manifest.json 的 mp-weixin 配置中添加 requiredPrivateInfos: ["getLocation"]')
					console.log('2. 清理缓存并重新编译小程序')
					console.log('3. 在微信公众平台配置隐私政策')
					
					uni.showToast({
						title: '权限配置问题，使用网络定位',
						icon: 'none',
						duration: 2000
					})
					
					getLocationByIP().then((result) => {
						locationStatus.value = '已定位'
						currentAddress.value = result.address || 'IP定位成功'
						currentCoords.value = result.coords || ''
						if (result.position) {
							try { updateMapCenter(result.position, result.geoInfo) } catch (_) {}
							try { if (result.position.lat && result.position.lng) mpCenter.value = { lat: result.position.lat, lng: result.position.lng } } catch (_) {}
						}
						resolve()
					}).catch((e) => {
						reject(new Error('定位失败'))
					})
				} else {
					// 其他错误，直接失败
					uni.hideLoading()
					locationStatus.value = '定位失败'
					currentAddress.value = '无法获取位置信息'
					currentCoords.value = ''
					
					// 根据错误类型给出具体提示
					let errorMsg = '定位失败'
					if (err.errMsg) {
						if (err.errMsg.includes('permission')) {
							errorMsg = '请授权位置权限'
						} else if (err.errMsg.includes('timeout')) {
							errorMsg = '定位超时，请重试'
						} else if (err.errMsg.includes('network')) {
							errorMsg = '网络连接失败'
						}
					}
					
					reject(new Error(errorMsg))
				}
			}
		})
		}
		
		// 开始尝试设备定位
		tryGetLocation()
		// #endif
	})
}

// 路径规划
const handleRoute = () => {
  if (!selectedDestination.value) {
    if (searchResults.value.length === 1) {
      selectedDestination.value = searchResults.value[0]
    } else {
      uni.showToast({ title: '请先选择目标地点', icon: 'none' })
      return
    }
  }
  planRouteTo(selectedDestination.value)
}

// 计算两点间距离（单位：米）- Haversine 公式
const getDistanceMeters = (lat1, lng1, lat2, lng2) => {
  const toRad = (d) => (d * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

// 紧急求助确认
function promptEmergencyHelp() {
	uni.showModal({
		title: '紧急求助',
		content: '将向紧急联系人发送求助信息（示例）。是否继续？',
		confirmText: '发送',
		cancelText: '取消',
		success: (res) => {
			if (res.confirm) {
				uni.showToast({ title: '已发出求助信号', icon: 'none' })
			}
		}
	})
}

// 导航到最近避险点
async function navigateToNearestShelter() {
	try {
		let list = Array.isArray(shelters?.value) ? shelters.value : []
		if (!list.length) {
			try { await handleShelter() } catch (e) {}
			list = Array.isArray(shelters?.value) ? shelters.value : []
		}
		if (!list.length) {
			uni.showToast({ title: '附近暂无避险点', icon: 'none' })
			return
		}

			// 计算最近一个（优先使用已计算的 distanceMeters，否则现算）
	const withLoc = list.filter(s => s && s.location && typeof s.location.lat === 'number' && typeof s.location.lng === 'number')
	if (!withLoc.length) {
		uni.showToast({ title: '避险点坐标缺失', icon: 'none' })
		return
	}

	let centerLat = null
	let centerLng = null
	if (currentPosition && typeof currentPosition.lat === 'number') {
		centerLat = currentPosition.lat
		centerLng = currentPosition.lng
	} else if (mpCenter.value) {
		// 使用小程序地图的当前中心点
		centerLat = mpCenter.value.lat
		centerLng = mpCenter.value.lng
	}

		const ranked = withLoc.map(s => {
			const d = typeof s.distanceMeters === 'number' && s.distanceMeters > 0
				? s.distanceMeters
				: (typeof centerLat === 'number' && typeof centerLng === 'number')
					? getDistanceMeters(centerLat, centerLng, s.location.lat, s.location.lng)
					: Number.POSITIVE_INFINITY
			return { s, d }
		}).sort((a, b) => a.d - b.d)

		const nearest = ranked[0]?.s
		if (!nearest) {
			uni.showToast({ title: '无法获取最近避险点', icon: 'none' })
			return
		}

		selectedDestination.value = { ...nearest, title: nearest.name }
		await planRouteTo(selectedDestination.value)
	} catch (e) {
		console.warn('导航到最近避险点失败:', e)
		uni.showToast({ title: '导航失败', icon: 'none' })
	}
}

// 检测附近灾害并提示
async function checkNearbyDisasters() {
	try {
		let centerLat = null
		let centerLng = null
		if (currentPosition && typeof currentPosition.lat === 'number') {
			centerLat = currentPosition.lat
			centerLng = currentPosition.lng
		} else if (mpCenter.value) {
			// 使用小程序地图的当前中心点
			centerLat = mpCenter.value.lat
			centerLng = mpCenter.value.lng
		}
		if (typeof centerLat !== 'number' || typeof centerLng !== 'number') return

		const list = Array.isArray(alerts?.value) ? alerts.value : []
		const candidates = list.filter(a => a && a.location && typeof a.location.lat === 'number' && typeof a.location.lng === 'number')
		if (!candidates.length) return

		const enriched = candidates.map(a => ({
			...a,
			_distance: getDistanceMeters(centerLat, centerLng, a.location.lat, a.location.lng)
		})).sort((a, b) => a._distance - b._distance)

		const within5 = enriched.filter(x => x._distance <= 5000)
		if (within5.length) {
			const nearest = within5[0]
			uni.showModal({
				title: '高风险灾害预警',
				content: `附近${(nearest._distance < 1000) ? `${Math.round(nearest._distance)}米` : `${(nearest._distance / 1000).toFixed(1)}公里`}发生：${nearest.title}\n${nearest.description || ''}\n是否需要紧急求助？`,
				confirmText: '紧急求助',
				cancelText: '稍后',
				success: (res) => {
					if (res.confirm) { promptEmergencyHelp() }
					// 求助后或取消后，继续询问是否导航到最近避险点
					uni.showModal({
						title: '前往避险点',
						content: '是否导航到最近避险点？',
						confirmText: '去导航',
						cancelText: '取消',
						success: (res2) => { if (res2.confirm) navigateToNearestShelter() }
					})
				}
			})
			return
		}

		const within10 = enriched.filter(x => x._distance <= 10000)
		if (within10.length) {
			const nearest = within10[0]
			uni.showModal({
				title: '中风险预警',
				content: `附近${(nearest._distance < 1000) ? `${Math.round(nearest._distance)}米` : `${(nearest._distance / 1000).toFixed(1)}公里`}发生：${nearest.title}\n${nearest.description || ''}`,
				showCancel: false
			})
		}
	} catch (e) {
		console.warn('灾害检测失败:', e)
	}
}

// 拉取附近"避难场所"并更新信息卡片（10KM内，按距离升序）- 共享去重版本
const handleShelter = async (options = {}) => {
  const { force = false } = options

  try {
    // 获取参考位置：优先当前定位，其次地图中心
    let centerLat = null
    let centerLng = null
    if (currentPosition && typeof currentPosition.lat === 'number') {
      centerLat = currentPosition.lat
      centerLng = currentPosition.lng
    } else if (mpCenter.value) {
      // 使用小程序地图的当前中心点
      centerLat = mpCenter.value.lat
      centerLng = mpCenter.value.lng
    }
    if (typeof centerLat !== 'number' || typeof centerLng !== 'number') {
      uni.showToast({ title: '请先定位获取当前位置', icon: 'none' })
      return
    }

    uni.showLoading({ title: force ? '正在刷新避险点' : '正在查询附近避险点' })

    const result = await refreshNearbySheltersShared({
      lat: centerLat,
      lng: centerLng,
      force
    })

    const listForCard = Array.isArray(result?.list) ? result.list : []

    // 更新避险点图层：仅当避险点图层开启时才在地图上显示
    try {
      if (mapLayers.value.shelter) {
        // 先移除旧图层再重建，确保与最新数据同步
        // #ifdef MP-WEIXIN
        // 小程序端：清除避险点标记
        const shelterIds = (shelters?.value || []).map((s, idx) => Number(s.id || idx + 1))
        mpMarkers.value = mpMarkers.value.filter(marker => !shelterIds.includes(Number(marker.id)))
        // #endif

        // #ifdef H5
        // H5端：清除避险点标记
        clearH5ShelterMarkers()
        // #endif

        mapLayers.value.shelter = null
        createShelterLayer()
      }
    } catch (e) {}

    if (!listForCard.length) {
      uni.showToast({ title: '附近暂无避险点', icon: 'none', duration: 2000 })
    } else {
      uni.showToast({ title: `发现${listForCard.length}个避险点`, icon: 'success', duration: 1500 })
    }
  } catch (e) {
    console.error('查询避险点失败:', e)

    // 优化错误提示
    const errorMsg = e.message || '查询失败'
    let userMsg = '避险点查询失败'

    if (errorMsg.includes('请求过于频繁')) {
      userMsg = errorMsg // 直接显示节流信息
    } else if (errorMsg.includes('请求量已达到上限') || errorMsg.includes('配额')) {
      userMsg = '服务繁忙，请稍后再试'
    } else if (errorMsg.includes('网络')) {
      userMsg = '网络连接失败，请检查网络'
    } else if (errorMsg.includes('超时')) {
      userMsg = '请求超时，请重试'
    }

    uni.showToast({ title: userMsg, icon: 'none', duration: 2500 })
  } finally {
    uni.hideLoading()
  }
}





// 切换到标准地图
const switchToVectorMap = () => {
	try {
        // 关闭避险点图层（切换底图时不显示避险点）
        if (mapLayers.value.shelter) {
            // #ifdef MP-WEIXIN
            // 小程序端：清除避险点标记
			const shelterIds = (shelters?.value || []).map((s, idx) => Number(s.id || idx + 1))
			mpMarkers.value = mpMarkers.value.filter(marker => !shelterIds.includes(Number(marker.id)))
            // #endif
			
			// #ifdef H5
			// H5端：清除避险点标记
			clearH5ShelterMarkers()
			// #endif
			
            mapLayers.value.shelter = null
        }
		
		currentMapType.value = 'vector'
		
		// 添加视觉标记来表示地图类型切换
		setTimeout(() => {
			if (mpCtx) {
				try {
					// 重新居中地图以刷新显示
					mpCtx.moveToLocation({
						latitude: mpCenter.value.lat,
						longitude: mpCenter.value.lng,
						success: () => {
							console.log('标准地图切换并重新定位成功')
						}
					})
				} catch (e) {
					console.warn('地图重新定位失败:', e)
				}
			}
		}, 100)
		
		uni.showToast({
			title: '已切换到标准地图',
			icon: 'success'
		})
		
		console.log('切换到标准地图成功')
	} catch (error) {
		console.error('切换到标准地图失败:', error)
		uni.showToast({
			title: '标准地图切换失败',
			icon: 'error'
		})
	}
}





// 切换避险点图层（自定义图层）
const toggleShelterLayer = () => {
	
	try {
		if (!mapLayers.value.shelter) {
			// 创建避险点图层
			createShelterLayer()
			
			uni.showToast({
				title: '已显示避险点',
				icon: 'success'
			})
			
			console.log('避险点图层已开启')
		} else {
			// 移除避险点图层
			// #ifdef MP-WEIXIN
			// 小程序端：清除避险点标记，保留其他标记（如搜索、路线标记）
			const shelterIds = (shelters?.value || []).map((s, idx) => Number(s.id || idx + 1))
			mpMarkers.value = mpMarkers.value.filter(marker => !shelterIds.includes(Number(marker.id)))
			// #endif
			
			// #ifdef H5
			// H5端：清除避险点标记图层
			clearH5ShelterMarkers()
			// #endif
			
			mapLayers.value.shelter = null
			
			uni.showToast({
				title: '已隐藏避险点',
				icon: 'success'
			})
			
			console.log('避险点图层已关闭')
		}
	} catch (error) {
		console.error('避险点图层切换失败:', error)
		uni.showToast({
			title: '避险点图层功能异常',
			icon: 'none',
			duration: 2000
		})
	}
}

// 创建避险点图层
const createShelterLayer = () => {
	try {
		const items = Array.isArray(shelters?.value) ? shelters.value : []
		
		// #ifdef MP-WEIXIN
		mpMarkers.value = items.map((s, idx) => ({
			id: Number(s.id || idx + 1),
			latitude: s.location?.lat,
			longitude: s.location?.lng,
			width: 22,
			height: 22,
			zIndex: 1, // 设置较低层级，不遮挡定位标记
			callout: { content: s.name || '', display: 'BYCLICK' }
		}))
		if (items[0]) mpCenter.value = { lat: items[0].location?.lat, lng: items[0].location?.lng }
		// #endif
		
		// #ifdef H5
		renderH5ShelterMarkers(items)
		// #endif
		
		mapLayers.value.shelter = true
		console.log('避险点图层创建成功')
	} catch (error) {
		console.error('创建避险点图层失败:', error)
		throw error
	}
}


// 搜索结果状态
const searchResults = ref([])
const isSearching = ref(false)
const searchError = ref('')
const suggestList = ref([])
const suggestLoading = ref(false)
const showSuggest = ref(false)
const searchHistory = ref([])
const showSearchHistory = ref(false)
const showClearConfirm = ref(false)

// 初始化搜索历史
const initSearchHistory = () => {
	try {
		const history = uni.getStorageSync('map_search_history')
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
		uni.setStorageSync('map_search_history', JSON.stringify(newHistory))
	} catch (e) {
		console.error('保存搜索历史失败:', e)
	}
}

// 清理搜索图层
const clearSearchLayers = () => {
  // #ifdef MP-WEIXIN
  // 清除搜索结果markers，但保留避险点
  if (!mapLayers.value.shelter) {
    mpMarkers.value = []
  }
  // #endif
  
  // #ifdef H5
  clearH5SearchMarkers()
  // #endif
  
  mapLayers.value.search = null
  mapLayers.value.searchHighlight = null
}

// 创建搜索结果点图层
const renderSearchResultsOnMap = (results) => {
  console.log('🗺️ 渲染搜索结果到地图')
  if (!results || results.length === 0) {
    console.warn('⚠️ 没有搜索结果需要渲染')
    return
  }
  
  try {
    // #ifdef MP-WEIXIN
    const markers = results.map((item, idx) => {
      if (!item.location || typeof item.location.lat !== 'number' || typeof item.location.lng !== 'number') {
        console.error('❌ 地点缺少有效坐标:', item)
        return null
      }
      
      return {
        id: Number(item.id || idx + 1000),
        latitude: item.location.lat,
        longitude: item.location.lng,
        width: 20,
        height: 20,
        zIndex: 2, // 搜索结果层级稍高于避险点，但低于定位标记
        callout: { content: item.title || '', display: 'BYCLICK' }
      }
    }).filter(marker => marker !== null)
    
    mpMarkers.value = markers
    
    if (results[0] && results[0].location) {
      const newCenter = { lat: results[0].location.lat, lng: results[0].location.lng }
      mpCenter.value = newCenter
      mpScale.value = Math.max(12, mpScale.value)
    }
    // #endif
    
    // #ifdef H5
    renderH5SearchMarkers(results)
    // #endif
    
    console.log('✅ 地图渲染完成')
  } catch (e) {
    console.error('❌ 地图渲染失败:', e)
  }
}

// 高亮单个搜索点
const highlightSearchItem = (item) => {
  console.log('⭐ 高亮搜索地点')
  
  if (!item) {
    console.warn('⚠️ 没有地点信息需要高亮')
    return
  }
  
  if (!item.location || typeof item.location.lat !== 'number' || typeof item.location.lng !== 'number') {
    console.error('❌ 地点缺少有效坐标，无法高亮')
    return
  }
  
  try {
    const centerId = 999999
    const others = (mpMarkers.value || []).filter(m => Number(m.id) !== centerId)
    const newCenter = { lat: item.location.lat, lng: item.location.lng }
    
    mpCenter.value = newCenter
    mpScale.value = Math.max(15, mpScale.value)
    
    const highlightMarker = { 
      id: centerId, 
      latitude: mpCenter.value.lat, 
      longitude: mpCenter.value.lng, 
      width: 28, 
      height: 28, 
      zIndex: 3, // 高亮标记层级较高，但仍低于定位标记
      callout: { content: item.title || '', display: 'ALWAYS' } 
    }
    
    mpMarkers.value = [...others, highlightMarker]
    console.log('✅ 地点高亮完成')
  } catch (e) {
    console.error('❌ 高亮地点失败:', e)
  }
}

// 搜索功能
const handleSearch = async () => {
	const keyword = searchText.value.trim()
	if (!keyword) return
	
	showSuggest.value = false
	showSearchHistory.value = false
	isSearching.value = true
	searchError.value = ''
	
	// 保存搜索历史
	saveSearchHistory(keyword)
	
	try {
		// 使用小程序地图的当前中心点或用户位置
		const center = mpCenter.value
		const location = center ? { lat: center.lat, lng: center.lng } : (currentPosition ? { lat: currentPosition.lat, lng: currentPosition.lng } : null)
    const { data } = await searchPlaces({ keyword, location, radius: 5000, pageSize: 20, pageIndex: 1 })
    // 如果搜索的是避险点名称（含"避难场所"），则直接以第一条结果规划路线
    const isShelterKeyword = keyword.includes('避难场所')
    if (isShelterKeyword && Array.isArray(data) && data.length) {
      const target = data[0]
      selectedDestination.value = target
      await planRouteTo(target)
      // 收敛搜索面板
      closeSearchPanels(true)
    } else {
      // 常规搜索行为：列表+地图打点
      searchResults.value = data
      renderSearchResultsOnMap(data)
      if (data.length === 0) {
        uni.showToast({ title: '无搜索结果', icon: 'none', duration: 2000 })
      } else {
        uni.showToast({ title: `找到${data.length}个结果`, icon: 'success', duration: 1500 })
      }
    }
  } catch (e) {
    searchError.value = e.message || '搜索失败'
    uni.showToast({ title: searchError.value, icon: 'none' })
  } finally {
    isSearching.value = false
  }
}

// 清空搜索
const clearSearch = () => {
	searchText.value = ''
	showSuggest.value = false
	showSearchHistory.value = false
	suggestList.value = []
	searchResults.value = []
	clearSearchLayers()
}

// 选择搜索历史项
const selectHistoryItem = (keyword) => {
	searchText.value = keyword
	showSearchHistory.value = false
	handleSearch()
}

// 清空搜索历史
const clearSearchHistory = () => {
	console.log('🗑️ 点击清空搜索历史按钮')
	showClearConfirm.value = true
}

// 确认清空搜索历史
const confirmClearHistory = () => {
	console.log('✅ 用户确认清空')
	searchHistory.value = []
	showSearchHistory.value = false
	showClearConfirm.value = false
	try {
		uni.removeStorageSync('map_search_history')
		console.log('✅ 本地存储已清除')
		uni.showToast({
			title: '已清空搜索历史',
			icon: 'success',
			duration: 1500
		})
	} catch (e) {
		console.error('❌ 清空搜索历史失败:', e)
		uni.showToast({
			title: '清空失败',
			icon: 'none'
		})
	}
}

// 取消清空搜索历史
const cancelClearHistory = () => {
	console.log('❌ 用户取消清空')
	showClearConfirm.value = false
}

// 距离与时长格式化（基于腾讯地图返回：distance 单位米，duration 单位秒）
const formatDistance = (distance) => {
  if (!distance || typeof distance !== 'number' || distance <= 0) return '—'
  if (distance < 1000) return `${Math.round(distance)}米`
  const km = distance / 1000
  const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10
  return `${value}公里`
}

// 不再需要用时展示，移除格式化时长函数

// 选择搜索结果
const selectSearchResult = (item) => {
  console.log('🎯 选择搜索结果')
  
  // 将结果层刷新为仅目标地点
  try {
    searchResults.value = [item]
    renderSearchResultsOnMap([item])
  } catch (e) {
    console.error('❌ 刷新搜索结果失败:', e)
  }
  
  // 高亮并居中
  try {
    highlightSearchItem(item)
    selectedDestination.value = item
    console.log('✅ 地点选择和高亮完成')
  } catch (e) {
    console.error('❌ 高亮地点失败:', e)
  }
}

// 关键词提示（联想）
let suggestTimer = null
const onSearchInput = (e) => {
  const val = typeof e === 'string' ? e : (e?.detail?.value ?? searchText.value)
  searchText.value = val
  if (!val.trim()) {
    suggestList.value = []
    showSuggest.value = false
    showSearchHistory.value = true
    return
  }
  showSuggest.value = true
  showSearchHistory.value = false
  if (suggestTimer) clearTimeout(suggestTimer)
  suggestTimer = setTimeout(async () => {
    try {
      suggestLoading.value = true
      // 使用关键词建议API，传入当前位置以获取更准确的建议
      const center = mpCenter.value
      const location = center ? { lat: center.lat, lng: center.lng } : null
      const data = await suggestPlaces({ keyword: val, location })
      suggestList.value = data
    } catch (e) {
      console.error('获取搜索建议失败:', e)
      suggestList.value = []
    } finally {
      suggestLoading.value = false
    }
  }, 250)
}

const onSelectSuggest = async (item) => {
  const keyword = item.title || item.name || item.address || ''
  console.log('🔍 点击搜索建议:', keyword, item)
  searchText.value = keyword
  showSuggest.value = false
  showSearchHistory.value = false
  
  // 保存搜索历史
  saveSearchHistory(keyword)
  
  // 检查建议本身是否已包含坐标信息
  let fullItem = null
  
  // 尝试从建议中提取坐标
  if (item.location && typeof item.location.lat === 'number' && typeof item.location.lng === 'number') {
    // 建议已包含完整坐标，直接使用
    fullItem = {
      id: item.id || `suggest-${Date.now()}`,
      title: item.title || keyword,
      address: item.address || '',
      category: item.category || '',
      location: { lat: item.location.lat, lng: item.location.lng }
    }
    console.log('✅ 建议已包含坐标，直接使用:', fullItem)
  }
  
  // 如果建议没有坐标，则通过搜索API获取
  if (!fullItem) {
    try {
      const center = mpCenter.value
      console.log('📍 建议无坐标，使用搜索API查询:', keyword)
      
      const { data } = await searchPlaces({ 
        keyword, 
        location: center ? { lat: center.lat, lng: center.lng } : null, 
        pageSize: 5,  // 增加结果数量，提高匹配概率
        pageIndex: 1 
      })
      
      console.log('🔍 搜索API返回数据:', data)
      
      if (data && data.length > 0) {
        // 优先匹配标题完全相同的结果
        fullItem = data.find(d => d.title === keyword) || data[0]
        console.log('📍 获取到的完整地点信息:', fullItem)
      } else {
        console.warn('⚠️ 搜索返回数据为空')
        uni.showToast({ title: '未找到该地点信息', icon: 'none', duration: 2000 })
        return
      }
    } catch (e) {
      console.error('❌ 搜索地点失败:', e)
      uni.showToast({ title: '搜索失败，请重试', icon: 'none' })
      return
    }
  }
  
  // 验证最终地点信息的坐标
  if (!fullItem || !fullItem.location || typeof fullItem.location.lat !== 'number' || typeof fullItem.location.lng !== 'number') {
    console.error('❌ 地点信息缺少有效坐标:', fullItem)
    uni.showToast({ title: '该地点无坐标信息', icon: 'none' })
    return
  }
  
  // 判断是否为避险点并执行相应操作
  const isShelter = (fullItem.title || '').includes('避难场所')
  if (isShelter) {
    console.log('🏠 检测到避险点，开始规划路线')
    selectedDestination.value = fullItem
    planRouteTo(fullItem)
    closeSearchPanels(true)
  } else {
    console.log('🗺️ 普通地点，在地图上标记')
    searchResults.value = [fullItem]
    renderSearchResultsOnMap([fullItem])
    selectSearchResult(fullItem)
    console.log('✅ 地点标记完成')
  }
}

// 设置路线模式并重绘（仅在已有路线时显示按钮并允许切换）
const setRouteMode = async (mode) => {
  if (mode !== 'driving' && mode !== 'walking') return
  if (routeMode.value === mode) return
  routeMode.value = mode
  if (selectedDestination.value && mapLayers.value.route) {
    await planRouteTo(selectedDestination.value)
  }
}

// 清空搜索与路线的通用返回
const handleReset = () => {
  // 清空搜索提示与结果
  try { closeSearchPanels(true) } catch (e) {
    // 兜底清理
    try { if (mapLayers.value.search) mapLayers.value.search.setMap(null) } catch (e2) {}
    mapLayers.value.search = null
    try { if (mapLayers.value.searchHighlight) mapLayers.value.searchHighlight.setMap(null) } catch (e3) {}
    mapLayers.value.searchHighlight = null
  }
  searchText.value = ''
  // 清理路线
  clearRouteLayers()
  selectedDestination.value = null
  routeInfo.value = { distance: 0, duration: 0 }
  uni.showToast({ title: '已清空', icon: 'none' })
}

// 清理路线图层（小程序版本）
const clearRouteLayers = () => {
  // #ifdef MP-WEIXIN
  // 清除路线polyline
  mpPolylines.value = []
  
  // 清除路线相关标记（起点、终点标记ID为10001、10002）
  if (mpMarkers.value && mpMarkers.value.length > 0) {
    mpMarkers.value = mpMarkers.value.filter(marker => 
      Number(marker.id) !== 10001 && Number(marker.id) !== 10002
    )
  }
  // #endif
  
  // #ifdef H5
  clearH5Route()
  // #endif
  
  // 重置路线图层状态
  mapLayers.value.route = null
  mapLayers.value.routeMarkers = null
}

// 绘制路线（小程序版本）
const drawRouteOnMap = (paths, from, to) => {
  // 清除之前的路线层
  clearRouteLayers()
  if (!paths || paths.length === 0) return

  try {
    // #ifdef MP-WEIXIN
    // 设置路线 polyline
    mpPolylines.value = [
      {
        points: paths.map(p => ({ latitude: p.lat, longitude: p.lng })),
        color: '#007AFF',
        width: 6,
        borderColor: '#FFFFFF',
        borderWidth: 2
      }
    ]

    // 添加起终点标记
    const routeMarkers = []
    if (from) {
      routeMarkers.push({
        id: 10001,
        latitude: from.lat,
        longitude: from.lng,
        width: 30,
        height: 30,
        zIndex: 4, // 路线起点层级较高
        callout: { content: '起点', display: 'BYCLICK' }
      })
    }
    if (to) {
      routeMarkers.push({
        id: 10002,
        latitude: to.lat,
        longitude: to.lng,
        width: 30,
        height: 30,
        zIndex: 4, // 路线终点层级较高
        callout: { content: '终点', display: 'BYCLICK' }
      })
    }

    // 合并现有的 markers 和路线标记
    const existingMarkers = mpMarkers.value || []
    mpMarkers.value = [...existingMarkers, ...routeMarkers]

    // 调整地图视野以包含整条路线
    if (paths.length > 0) {
      const latitudes = paths.map(p => p.lat)
      const longitudes = paths.map(p => p.lng)
      const minLat = Math.min(...latitudes)
      const maxLat = Math.max(...latitudes)
      const minLng = Math.min(...longitudes)
      const maxLng = Math.max(...longitudes)
      
      // 设置地图中心为路线中心点
      mpCenter.value = {
        lat: (minLat + maxLat) / 2,
        lng: (minLng + maxLng) / 2
      }

      // 根据路线范围调整缩放级别
      const latRange = maxLat - minLat
      const lngRange = maxLng - minLng
      const maxRange = Math.max(latRange, lngRange)
      
      if (maxRange > 0.1) {
        mpScale.value = 8
      } else if (maxRange > 0.05) {
        mpScale.value = 10
      } else if (maxRange > 0.01) {
        mpScale.value = 12
      } else {
        mpScale.value = 14
      }
    }
    // #endif
    
    // #ifdef H5
    drawH5Route(paths, from, to)
    // #endif
    
    // 设置路线图层标志
    mapLayers.value.route = true
  } catch (e) {
    console.error('绘制路线失败:', e)
  }
}

// 路线规划
const planRouteTo = async (item) => {
  console.log('🗺️ 开始路线规划，目标:', item)
  if (!item || !item.location) {
    console.error('❌ 目标地点无效或缺少位置信息')
    return
  }
  
  const to = { lat: item.location.lat, lng: item.location.lng }
  console.log('📍 终点坐标:', to)
  
  let from = null
  if (currentPosition) {
    from = { lat: currentPosition.lat || currentPosition.getLat?.(), lng: currentPosition.lng || currentPosition.getLng?.() }
    console.log('📍 起点坐标(当前位置):', from)
  } else if (mpCenter.value) {
    // 使用小程序地图的当前中心点
    from = { lat: mpCenter.value.lat, lng: mpCenter.value.lng }
    console.log('📍 起点坐标(地图中心):', from)
  }
  
  if (!from) {
    console.error('❌ 缺少起点位置')
    uni.showToast({ title: '缺少起点位置，请先定位', icon: 'none' })
    return
  }
  
  try {
    routing.value = true
    console.log('🚗 请求路线规划，模式:', routeMode.value)
    const { paths, distance, duration } = await getRoute({ from, to, mode: routeMode.value })
    console.log('✅ 路线规划成功:', { pathsCount: paths.length, distance, duration })
    routeInfo.value = { distance, duration }

    // 使用统一的绘制路线函数
    console.log('🎨 开始绘制路线')
    drawRouteOnMap(paths, from, to)
    
    uni.showToast({ title: '路线已规划', icon: 'success' })
    console.log('✅ 路线规划完成')
  } catch (e) {
    console.error('❌ 路线规划失败:', e)
    uni.showToast({ title: e.message || '路线规划失败', icon: 'none' })
  } finally {
    routing.value = false
  }
}

// 确保获取当前位置后再规划路线
const navigateWithLocation = async (target) => {
  console.log('🧭 开始带定位的导航，目标:', target.name)
  try {
    let hasPos = currentPosition && typeof currentPosition.lat === 'number' && typeof currentPosition.lng === 'number'
    console.log('📍 当前位置状态:', hasPos ? '已有位置' : '需要重新定位', currentPosition)
    
    if (!hasPos) {
      console.log('🔍 尝试重新定位...')
      try {
        await tryDeviceLocation()
        hasPos = currentPosition && typeof currentPosition.lat === 'number'
        console.log('✅ 设备定位结果:', hasPos ? '成功' : '失败')
      } catch (e) {
        console.log('❌ 设备定位失败，尝试IP定位:', e.message)
        try { 
          await getLocationByIP() 
          console.log('✅ IP定位完成')
        } catch (e2) {
          console.log('❌ IP定位也失败:', e2.message)
        }
      }
    }
    
    selectedDestination.value = { ...target, title: target.name }
    console.log('🎯 设置目标地点:', selectedDestination.value)
    await planRouteTo(selectedDestination.value)
  } catch (e) {
    console.error('❌ 定位或导航失败:', e)
    uni.showToast({ title: '定位或导航失败', icon: 'none' })
  }
}

// 关闭搜索面板与结果，optionally 清除图层
const closeSearchPanels = (clearLayersFlag = false) => {
  showSuggest.value = false
  searchResults.value = []
  if (clearLayersFlag) clearSearchLayers()
}

// 选择避险点：直接规划路线
const selectShelter = (shelter) => {
  if (!shelter || !shelter.location) {
    uni.showToast({ title: '目标无有效坐标', icon: 'none' })
    return
  }
  // 同步为当前目标，以便路线模式切换可重绘
  selectedDestination.value = { ...shelter, title: shelter.name }
  planRouteTo(selectedDestination.value)
}

// 当前位置坐标
let currentPosition = null

// 小程序 marker 点击
const onMPMarkerTap = (e) => {
  try {
    const markerId = e?.detail?.markerId
    if (!markerId) return
    const numId = Number(markerId)
    const item = (searchResults.value || []).find(r => Number(r.id || r._id) === numId)
    if (item) {
      selectedDestination.value = item
      planRouteTo(item)
      return
    }
    // 避险点点击
    const s = (shelters?.value || []).find(x => Number(x.id) === numId)
    if (s) selectShelter(s)
  } catch (_) {}
}

// 地图更新事件
const onMapUpdated = (e) => {
  console.log('📍 地图更新:', e)
  // 地图渲染完成后，确保定位标记可见
  if (mpCtx && e.type === 'end') {
    try {
      mpCtx.moveToLocation({
        success: () => {
          console.log('✅ 地图更新后定位成功')
        }
      })
    } catch (err) {
      console.log('移动到定位失败:', err)
    }
  }
}

// 更新地图中心点（不显示用户位置标记）
const updateMapCenter = (position, geoInfo) => {
    try {
        currentPosition = position
        mpCenter.value = { lat: position.lat, lng: position.lng }
        
        // #ifdef H5
        if (h5Map) {
            updateH5MapCenter(position.lat, position.lng, 15)
            createH5LocationMarker(position.lat, position.lng)
        }
        // #endif
        
        console.log('地图中心更新成功')
    } catch (error) {
        console.warn('地图中心更新失败:', error)
    }
}

// 小程序端无需清除标记（直接替换 mpMarkers）

// 创建HTML标记作为备用方案
const createHTMLMarker = (position, geoInfo = null) => {
	try {
		if (!map) return
		
		// 创建HTML标记元素
		const markerElement = document.createElement('div')
		markerElement.id = 'html-location-marker'
		markerElement.style.cssText = `
			position: absolute;
			width: 32px;
			height: 32px;
			background: #007AFF;
			border: 3px solid white;
			border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
			cursor: pointer;
			box-shadow: 0 2px 8px rgba(0,0,0,0.3);
			z-index: 1000;
		`
		
		// 添加内部点
		const innerDot = document.createElement('div')
		innerDot.style.cssText = `
			position: absolute;
			top: 6px;
			left: 6px;
			width: 14px;
			height: 14px;
			background: white;
			border-radius: 50%;
		`
		markerElement.appendChild(innerDot)
		
		// 获取地图容器
		const mapContainer = document.getElementById('map')
		if (mapContainer) {
			mapContainer.style.position = 'relative'
			mapContainer.appendChild(markerElement)
            
            // 设置标记位置：将经纬度转换为容器像素坐标，并绑定地图移动/缩放
            const updatePosition = () => {
                try {
                    const pixel = map.projectToContainer(position)
                    const x = pixel && (pixel.x ?? pixel.getX?.())
                    const y = pixel && (pixel.y ?? pixel.getY?.())
                    if (typeof x === 'number' && typeof y === 'number') {
                        markerElement.style.left = `${x - 16}px`
                        markerElement.style.top = `${y - 32}px`
                    }
                } catch (e) {
                    // 回退到中心
                    markerElement.style.top = '50%'
                    markerElement.style.left = '50%'
                    markerElement.style.transform = 'translate(-50%, -100%) rotate(-45deg)'
                }
            }

            updatePosition()
            const handler = () => updatePosition()
            map.on('move', handler)
            map.on('zoom', handler)
            map.on('resize', handler)
            htmlMarkerHandlers = { update: handler }

			console.log('HTML位置标记创建成功')
			
			// 添加点击事件
			markerElement.addEventListener('click', () => {
				let content = '当前位置'
				if (geoInfo && geoInfo.address) {
					content = geoInfo.address
				}
                if (position) {
                    content += `\n坐标: ${position.lat.toFixed(6)}, ${position.lng.toFixed(6)}`
				}
				
				uni.showModal({
					title: '位置信息',
					content: content,
					showCancel: false
				})
			})
		}
		
	} catch (error) {
		console.warn('创建HTML标记失败:', error)
	}
}

// 创建增强的位置信息标签（包含逆地址解析信息）
const createEnhancedLocationLabel = (position, geoInfo) => {
	try {
		if (TMap && TMap.Label) {
			// 构建增强的标签内容
			let labelContent = ''
			
			// 优先显示推荐地址或格式化地址
			if (geoInfo.formattedAddress) {
				labelContent = geoInfo.formattedAddress
			} else if (geoInfo.address) {
				// 如果地址太长，截取部分显示
				let address = geoInfo.address
				if (address.length > 30) {
					address = address.substring(0, 30) + '...'
				}
				labelContent = address
			}
			
			// 如果有附近POI信息，添加到标签中
			if (geoInfo.nearbyPOI) {
				labelContent += `\n${geoInfo.nearbyPOI}`
			}
			
			// 如果有参考位置，添加到标签中
			if (geoInfo.reference && !labelContent.includes(geoInfo.reference)) {
				labelContent += `\n参考：${geoInfo.reference}`
			}
			
			// 添加坐标信息
            const lat = position.lat.toFixed(6)
            const lng = position.lng.toFixed(6)
			labelContent += `\n坐标：${lat}, ${lng}`
			
            // 使用 MultiLabel 创建文本标签
            if (!TMap.MultiLabel || !TMap.LabelStyle) {
                console.warn('当前SDK缺少 MultiLabel/LabelStyle，跳过文字标注或请升级SDK')
                return
            }
            coordinateLabel = new TMap.MultiLabel({
                map,
                styles: {
                    info: new TMap.LabelStyle({
                        color: '#333',
                        size: 11,
                        weight: 'normal',
                        backgroundColor: 'rgba(255,255,255,0.95)',
                        borderColor: '#007AFF',
                        borderRadius: 6,
                        borderWidth: 1,
                        padding: '8px 10px',
                        maxWidth: 200,
                        lineHeight: 1.4,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    })
                },
                geometries: [
                    {
                        id: 'label-user',
                        position,
                        styleId: 'info',
                        content: labelContent,
                        offset: { x: 0, y: -60 }
                    }
                ]
            })
			
			console.log('增强的位置信息标签创建成功')
		}
	} catch (error) {
		console.warn('创建增强位置信息标签失败，使用基本标签:', error)
		createCoordinateLabel(position)
	}
}

// 创建坐标标签
const createCoordinateLabel = (position) => {
	try {
        if (TMap) {
			// 格式化坐标显示
            const lat = position.lat.toFixed(6)
            const lng = position.lng.toFixed(6)
			const coordText = `${lat}, ${lng}`
			
            // 使用 MultiLabel 创建坐标标签
            if (!TMap.MultiLabel || !TMap.LabelStyle) {
                console.warn('当前SDK缺少 MultiLabel/LabelStyle，跳过文字标注或请升级SDK')
                return
            }
            coordinateLabel = new TMap.MultiLabel({
                map,
                styles: {
                    coord: new TMap.LabelStyle({
                        color: '#333',
                        size: 12,
                        weight: 'bold',
                        backgroundColor: 'rgba(255,255,255,0.9)',
                        borderColor: '#007AFF',
                        borderRadius: 4,
                        borderWidth: 1,
                        padding: '4px 8px'
                    })
                },
                geometries: [
                    {
                        id: 'label-coord',
                        position,
                        styleId: 'coord',
                        content: coordText,
                        offset: { x: 0, y: -50 }
                    }
                ]
            })
			
			console.log('坐标标签创建成功')
		}
	} catch (error) {
		console.warn('创建坐标标签失败:', error)
	}
}

// 腾讯地图逆地址解析API
const reverseGeocoding = (lat, lng) => {
	return new Promise((resolve, reject) => {
		const key = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'
		
	// #ifdef MP-WEIXIN
	// 小程序端使用uni.request
	const apiBase = 'https://apis.map.qq.com/ws'
	const requestUrl = `${apiBase}/geocoder/v1/?location=${lat},${lng}&key=${key}&get_poi=1&poi_options=radius=1000;policy=2;orderby=_distance`
	
	uni.request({
		url: requestUrl,
		method: 'GET',
		timeout: 10000,
		success: (res) => {
			handleReverseGeocodingResponse(res.data, resolve, reject)
		},
		fail: (err) => {
			console.error('逆地址解析请求失败:', err)
			reject(new Error('网络请求失败'))
		}
	})
	// #endif
	
	// #ifndef MP-WEIXIN
	// H5端使用JSONP方式绕过CORS
	const callbackName = 'reverseGeocoding_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5)
	const jsonpUrl = `https://apis.map.qq.com/ws/geocoder/v1/?location=${lat},${lng}&key=${key}&get_poi=1&poi_options=radius=1000;policy=2;orderby=_distance&output=jsonp&callback=${callbackName}`
		
	console.log('使用JSONP逆地址解析:', jsonpUrl)
	
	// 设置全局回调函数
	window[callbackName] = (data) => {
		// 清理回调函数
		delete window[callbackName]
		// 移除script标签
		document.body.removeChild(script)
		
		handleReverseGeocodingResponse(data, resolve, reject)
	}
	
	// 创建script标签发起JSONP请求
	const script = document.createElement('script')
	script.src = jsonpUrl
		script.onerror = () => {
			delete window[callbackName]
			document.body.removeChild(script)
			reject(new Error('JSONP请求失败'))
		}
		
		// 设置超时
		setTimeout(() => {
			if (window[callbackName]) {
				delete window[callbackName]
				if (document.body.contains(script)) {
					document.body.removeChild(script)
				}
				reject(new Error('请求超时'))
			}
		}, 10000)
		
		document.body.appendChild(script)
		// #endif
	})
}

// 处理逆地址解析响应的通用函数
const handleReverseGeocodingResponse = (data, resolve, reject) => {
	
	if (!data) {
					reject(new Error('响应数据为空'))
					return
				}
				
	if (data.status === 0) {
		const result = data.result
					
					// 构建详细地址信息
					let detailedAddress = ''
					let formattedAddress = ''
					
					// 优先使用推荐地址
					if (result.formatted_addresses && result.formatted_addresses.recommend) {
						formattedAddress = result.formatted_addresses.recommend
						detailedAddress = formattedAddress
					} else if (result.address) {
						// 使用标准地址
						detailedAddress = result.address
						formattedAddress = result.address
					}
					
					// 如果有地址组件，构建更详细的地址
					if (result.address_component) {
						const addr = result.address_component
						const fullAddress = `${addr.province}${addr.city}${addr.district || ''}${addr.street || ''}${addr.street_number || ''}`
						if (!detailedAddress || detailedAddress.length < fullAddress.length) {
							detailedAddress = fullAddress
						}
					}
					
					// 获取附近POI信息
					let nearbyPOI = ''
					if (result.pois && result.pois.length > 0) {
						const closestPOI = result.pois[0]
						nearbyPOI = `附近：${closestPOI.title}(${closestPOI._distance}m)`
					}
					
					// 获取参考位置信息
					let reference = ''
					if (result.address_reference) {
						if (result.address_reference.landmark_l1) {
							reference = result.address_reference.landmark_l1.title
						} else if (result.address_reference.famous_area) {
							reference = result.address_reference.famous_area.title
						} else if (result.address_reference.business_area) {
							reference = result.address_reference.business_area.title
						}
					}
					
					resolve({
                        address: detailedAddress || `经度: ${lng.toFixed(6)}, 纬度: ${lat.toFixed(6)}`,
						formattedAddress: formattedAddress,
						nearbyPOI: nearbyPOI,
						reference: reference,
						addressComponent: result.address_component,
						pois: result.pois || []
					})
				} else {
					// 处理API返回的错误状态
		console.error('API响应错误，完整响应数据:', data)
		
		let errorMessage = '逆地址解析失败'
		
		if (data.status !== undefined) {
			errorMessage = `逆地址解析失败 (状态码: ${data.status})`
			
			if (data.message) {
				errorMessage += `: ${data.message}`
					}
					
					// 根据错误状态码提供具体信息
			switch (data.status) {
						case 121:
							errorMessage = 'API密钥无效'
							break
						case 122:
							errorMessage = 'API请求配额用尽'
							break
						case 123:
							errorMessage = 'API没有权限'
							break
						case 311:
							errorMessage = '坐标格式错误'
							break
						case 310:
							errorMessage = '请求参数错误'
							break
			}
		} else {
			// status字段不存在，可能是API响应异常
			if (data.message) {
				errorMessage = `逆地址解析失败: ${data.message}`
			} else if (typeof data === 'object') {
				errorMessage = `逆地址解析失败: API响应格式异常`
			} else {
				errorMessage = `逆地址解析失败: 未知响应格式`
					}
				}
				
				reject(new Error(errorMessage))
			}
}

// 使用腾讯地图IP定位API
const getLocationByIP = () => {
	return new Promise((resolve, reject) => {
		const key = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'
		
	// #ifdef MP-WEIXIN
	// 小程序端使用uni.request
	const apiBase = 'https://apis.map.qq.com/ws'
	const requestUrl = `${apiBase}/location/v1/ip?key=${key}`
	
	uni.request({
		url: requestUrl,
		method: 'GET',
		timeout: 8000,
		success: (res) => {
			handleIPLocationResponse(res.data, resolve, reject)
		},
		fail: (err) => {
			console.error('IP定位请求失败:', err)
			reject(new Error('网络请求失败'))
		}
	})
	// #endif
	
	// #ifndef MP-WEIXIN
	// H5端使用JSONP方式绕过CORS
	const callbackName = 'ipLocation_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5)
	const jsonpUrl = `https://apis.map.qq.com/ws/location/v1/ip?key=${key}&output=jsonp&callback=${callbackName}`
	
	console.log('使用JSONP IP定位:', jsonpUrl)
		
		// 设置全局回调函数
		window[callbackName] = (data) => {
			// 清理回调函数
			delete window[callbackName]
			// 移除script标签
			document.body.removeChild(script)
			
			handleIPLocationResponse(data, resolve, reject)
		}
		
	// 创建script标签发起JSONP请求
	const script = document.createElement('script')
	script.src = jsonpUrl
	script.onerror = () => {
		delete window[callbackName]
		document.body.removeChild(script)
		reject(new Error('JSONP请求失败'))
	}
		
		// 设置超时
		setTimeout(() => {
			if (window[callbackName]) {
				delete window[callbackName]
				if (document.body.contains(script)) {
					document.body.removeChild(script)
				}
				reject(new Error('请求超时'))
			}
		}, 8000)
		
		document.body.appendChild(script)
		// #endif
	})
}

// 处理IP定位响应的通用函数
const handleIPLocationResponse = (data, resolve, reject) => {
	
	if (!data) {
					reject(new Error('IP定位响应数据为空'))
					return
				}
				
	if (data.status === 0) {
		const result = data.result
					const location = result.location
					
					if (!location || !location.lat || !location.lng) {
						reject(new Error('IP定位返回的坐标信息无效'))
						return
					}
					
					// 创建坐标对象
					const position = { lat: location.lat, lng: location.lng }
					
					// 使用逆地址解析获取详细地址信息
					reverseGeocoding(location.lat, location.lng).then((geoResult) => {
						// 更新位置信息
						locationStatus.value = '已定位'
						currentCoords.value = `${location.lng.toFixed(6)}, ${location.lat.toFixed(6)}`
						currentAddress.value = geoResult.address
						
						// 更新详细位置信息
						locationDetails.value = {
							nearbyPOI: geoResult.nearbyPOI,
							reference: geoResult.reference,
							addressComponent: geoResult.addressComponent,
							pois: geoResult.pois
						}
						
						console.log('IP定位逆地址解析成功:', geoResult)
						
						resolve({
							position: position,
							address: geoResult.address,
							coords: currentCoords.value,
							geoInfo: geoResult
						})
					}).catch((geoError) => {
						console.warn('IP定位逆地址解析失败，使用IP定位返回的地址:', geoError)
						
						// 如果逆地址解析失败，使用IP定位返回的地址
						locationStatus.value = '已定位'
						currentCoords.value = `${location.lng.toFixed(6)}, ${location.lat.toFixed(6)}`
						
                        if (result.ad_info) {
							const adInfo = result.ad_info
							currentAddress.value = `${adInfo.nation} ${adInfo.province} ${adInfo.city} ${adInfo.district}`
						} else {
                            currentAddress.value = `经度: ${location.lng.toFixed(6)}, 纬度: ${location.lat.toFixed(6)}`
						}
						
						resolve({
							position: position,
							address: currentAddress.value,
							coords: currentCoords.value
						})
					})
				} else {
					// 处理API返回的错误状态
		let errorMessage = `IP定位失败 (${data.status})`
		if (data.message) {
			errorMessage += `: ${data.message}`
					}
					
					// 根据错误状态码提供具体信息
		switch (data.status) {
						case 121:
							errorMessage = 'API密钥无效'
							break
						case 122:
							errorMessage = 'API请求配额用尽'
							break
						case 123:
							errorMessage = 'API没有权限'
							break
						case 311:
							errorMessage = 'IP地址格式错误'
							break
						case 310:
							errorMessage = '请求参数错误'
							break
					}
					
					reject(new Error(errorMessage))
				}
}

// 初始化地图
const initMap = () => {
	// #ifdef MP-WEIXIN
	try {
		mpCtx = uni.createMapContext('wx-map')
		console.log('微信小程序地图上下文已创建')
		
		// 延迟移动到用户位置，确保定位标记显示
		setTimeout(() => {
			if (mpCtx) {
				try {
					mpCtx.moveToLocation({
						success: () => {
							console.log('✅ 已移动到用户位置（真机上会显示蓝色定位标记）')
						},
						fail: (err) => {
							console.log('⚠️ 移动到用户位置失败:', err)
							console.log('💡 提示：开发工具模拟器不支持真实定位，蓝色定位标记仅在真机上显示')
						}
					})
				} catch (e) {
					console.log('moveToLocation 调用失败:', e)
				}
			}
		}, 1000)
	} catch (e) {
		console.error('地图上下文创建失败:', e)
	}
	// #endif
	
	// #ifdef H5
	console.log('H5端：初始化腾讯地图JavaScript API')
	setTimeout(() => {
		initH5Map()
	}, 500)
	// #endif
}

// #ifdef H5
// H5地图初始化
const initH5Map = () => {
	try {
		if (typeof TMap === 'undefined') {
			console.error('腾讯地图API未加载')
			uni.showToast({ title: '地图加载失败', icon: 'none' })
			return
		}
		
		// 创建地图实例
		h5Map = new TMap.Map('h5-map', {
			center: new TMap.LatLng(mpCenter.value.lat, mpCenter.value.lng),
			zoom: mpScale.value,
			viewMode: '2D',
			showControl: true // 显示地图控件
		})
		
		console.log('✅ H5地图初始化成功')
		
		// 地图加载完成后的处理
		h5Map.on('tilesloaded', () => {
			// 地图瓦片加载完成，静默处理
		})
		
		// 地图点击事件
		h5Map.on('click', (evt) => {
			// 可以在这里添加点击事件处理逻辑
		})
		
				// 地图缩放变化事件
				h5Map.on('zoom_changed', () => {
					const zoom = h5Map.getZoom()
					mpScale.value = Math.round(zoom)
				})
				
				// 地图中心变化事件
				h5Map.on('center_changed', () => {
					// 静默处理中心变化，不输出日志
				})
		
	} catch (error) {
		console.error('H5地图初始化失败:', error)
		uni.showToast({ title: '地图初始化失败', icon: 'none' })
	}
}

// H5端更新地图中心
const updateH5MapCenter = (lat, lng, zoom) => {
	if (!h5Map) return
	try {
		h5Map.setCenter(new TMap.LatLng(lat, lng))
		if (zoom) {
			h5Map.setZoom(zoom)
		}
	} catch (error) {
		console.error('更新地图中心失败:', error)
	}
}

// H5端创建用户位置标记
const createH5LocationMarker = (lat, lng) => {
	if (!h5Map) return
	
	try {
		// 移除旧标记
		if (h5LocationMarker) {
			h5LocationMarker.setMap(null)
		}
		
		// 创建新标记
		h5LocationMarker = new TMap.MultiMarker({
			map: h5Map,
			styles: {
				location: new TMap.MarkerStyle({
					width: 25,
					height: 35,
					anchor: { x: 12, y: 35 },
					src: 'https://mapapi.qq.com/web/lbs/javascriptGL/demo/img/markerDefault.png'
				})
			},
			geometries: [{
				id: 'user-location',
				styleId: 'location',
				position: new TMap.LatLng(lat, lng)
			}]
		})
		
		console.log('✅ H5用户位置标记创建成功')
	} catch (error) {
		console.error('创建位置标记失败:', error)
	}
}

// H5端创建信息窗口
const createH5InfoWindow = (position, content) => {
	if (!h5Map) return
	
	try {
		// 关闭之前的信息窗口
		if (h5InfoWindow) {
			h5InfoWindow.close()
		}
		
		// 创建新的信息窗口
		h5InfoWindow = new TMap.InfoWindow({
			map: h5Map,
			position: position,
			content: content,
			offset: { x: 0, y: -32 }
		})
		
		h5InfoWindow.open()
		
		console.log('✅ 信息窗口创建成功')
	} catch (error) {
		console.error('创建信息窗口失败:', error)
	}
}

// H5端渲染搜索结果标记
const renderH5SearchMarkers = (results) => {
	if (!h5Map || !results || results.length === 0) return
	
	try {
		// 清除旧标记
		h5Markers.forEach(marker => {
			if (marker) marker.setMap(null)
		})
		h5Markers = []
		
		// 创建新标记
		const geometries = results.map((item, index) => ({
			id: `search-${index}`,
			styleId: 'search',
			position: new TMap.LatLng(item.location.lat, item.location.lng),
			properties: {
				title: item.title,
				address: item.address,
				item: item
			}
		}))
		
		const marker = new TMap.MultiMarker({
			map: h5Map,
			styles: {
				search: new TMap.MarkerStyle({
					width: 25,
					height: 35,
					anchor: { x: 12, y: 35 },
					src: 'https://mapapi.qq.com/web/lbs/javascriptGL/demo/img/marker_red.png'
				})
			},
			geometries: geometries
		})
		
		// 添加标记点击事件
		marker.on('click', (evt) => {
			const geometry = evt.geometry
			if (geometry && geometry.properties) {
				const props = geometry.properties
				const content = `
					<div style="padding: 10px; min-width: 200px;">
						<h4 style="margin: 0 0 8px 0; font-size: 16px; color: #333;">${props.title || '未知地点'}</h4>
						<p style="margin: 0; font-size: 14px; color: #666; line-height: 1.5;">${props.address || '暂无地址信息'}</p>
						<div style="margin-top: 10px; text-align: right;">
							<button onclick="window.selectSearchPlace('${evt.geometry.id}')" style="background: #007AFF; color: white; border: none; padding: 6px 16px; border-radius: 4px; cursor: pointer; font-size: 14px;">选择此地点</button>
						</div>
					</div>
				`
				createH5InfoWindow(geometry.position, content)
				
				// 将地点信息保存到全局，供按钮点击使用
				window.currentSearchItem = props.item
			}
		})
		
		h5Markers.push(marker)
		
		// 调整视野包含所有标记
		if (results.length > 0) {
			const bounds = new TMap.LatLngBounds()
			results.forEach(item => {
				bounds.extend(new TMap.LatLng(item.location.lat, item.location.lng))
			})
			h5Map.fitBounds(bounds, { padding: 50 })
		}
		
		// 设置全局选择函数
		window.selectSearchPlace = (markerId) => {
			if (window.currentSearchItem) {
				selectSearchResult(window.currentSearchItem)
				if (h5InfoWindow) {
					h5InfoWindow.close()
				}
			}
		}
		
		console.log('✅ H5搜索标记渲染成功')
	} catch (error) {
		console.error('渲染搜索标记失败:', error)
	}
}

// H5端渲染避险点标记
const renderH5ShelterMarkers = (shelterList) => {
	if (!h5Map || !shelterList || shelterList.length === 0) return
	
	try {
		// 先清除旧的避险点标记
		clearH5ShelterMarkers()
		
		const geometries = shelterList.map((item, index) => ({
			id: `shelter-${index}`,
			styleId: 'shelter',
			position: new TMap.LatLng(item.location.lat, item.location.lng),
			properties: {
				title: item.name,
				address: item.address,
				distance: item.distance,
				item: item
			}
		}))
		
		h5ShelterMarkers = new TMap.MultiMarker({
			map: h5Map,
			styles: {
				shelter: new TMap.MarkerStyle({
					width: 25,
					height: 35,
					anchor: { x: 12, y: 35 },
					src: 'https://mapapi.qq.com/web/lbs/javascriptGL/demo/img/marker_blue.png'
				})
			},
			geometries: geometries
		})
		
		// 添加避险点标记点击事件
		h5ShelterMarkers.on('click', (evt) => {
			const geometry = evt.geometry
			if (geometry && geometry.properties) {
				const props = geometry.properties
				const content = `
					<div style="padding: 10px; min-width: 200px;">
						<h4 style="margin: 0 0 8px 0; font-size: 16px; color: #333;">🏠 ${props.title || '避险点'}</h4>
						<p style="margin: 0 0 4px 0; font-size: 14px; color: #666;">${props.address || '暂无地址'}</p>
						<p style="margin: 0 0 8px 0; font-size: 13px; color: #007AFF;">📍 距离: ${props.distance || '未知'}</p>
						<div style="text-align: right;">
							<button onclick="window.selectShelterPlace('${evt.geometry.id}')" style="background: #007AFF; color: white; border: none; padding: 6px 16px; border-radius: 4px; cursor: pointer; font-size: 14px;">前往</button>
						</div>
					</div>
				`
				createH5InfoWindow(geometry.position, content)
				
				// 保存避险点信息到全局
				window.currentShelterItem = props.item
			}
		})
		
		// 设置全局选择函数
		window.selectShelterPlace = (markerId) => {
			if (window.currentShelterItem) {
				selectShelter(window.currentShelterItem)
				if (h5InfoWindow) {
					h5InfoWindow.close()
				}
			}
		}
		
		console.log('✅ H5避险点标记渲染成功')
	} catch (error) {
		console.error('渲染避险点标记失败:', error)
	}
}

// H5端绘制路线
const drawH5Route = (paths, from, to) => {
	if (!h5Map || !paths || paths.length === 0) return
	
	try {
		// 清除旧路线
		h5Polylines.forEach(line => {
			if (line) line.setMap(null)
		})
		h5Polylines = []
		
		// 绘制路线
		const polyline = new TMap.MultiPolyline({
			map: h5Map,
			styles: {
				route: new TMap.PolylineStyle({
					color: '#3777FF',
					width: 6,
					borderWidth: 2,
					borderColor: '#FFF',
					lineCap: 'round'
				})
			},
			geometries: [{
				id: 'route-line',
				styleId: 'route',
				paths: paths.map(p => new TMap.LatLng(p.lat, p.lng))
			}]
		})
		
		h5Polylines.push(polyline)
		
		// 添加起终点标记
		if (from && to) {
			const routeMarkers = new TMap.MultiMarker({
				map: h5Map,
				styles: {
					start: new TMap.MarkerStyle({
						width: 30,
						height: 40,
						anchor: { x: 15, y: 40 },
						src: 'https://mapapi.qq.com/web/lbs/javascriptGL/demo/img/start.png'
					}),
					end: new TMap.MarkerStyle({
						width: 30,
						height: 40,
						anchor: { x: 15, y: 40 },
						src: 'https://mapapi.qq.com/web/lbs/javascriptGL/demo/img/end.png'
					})
				},
				geometries: [
					{
						id: 'route-start',
						styleId: 'start',
						position: new TMap.LatLng(from.lat, from.lng)
					},
					{
						id: 'route-end',
						styleId: 'end',
						position: new TMap.LatLng(to.lat, to.lng)
					}
				]
			})
			
			h5Markers.push(routeMarkers)
		}
		
		// 调整视野包含整条路线
		const bounds = new TMap.LatLngBounds()
		paths.forEach(p => {
			bounds.extend(new TMap.LatLng(p.lat, p.lng))
		})
		h5Map.fitBounds(bounds, { padding: 80 })
		
		console.log('✅ H5路线绘制成功')
	} catch (error) {
		console.error('绘制路线失败:', error)
	}
}

// H5端清除搜索标记
const clearH5SearchMarkers = () => {
	h5Markers.forEach(marker => {
		if (marker) marker.setMap(null)
	})
	h5Markers = []
}

// H5端清除避险点标记
const clearH5ShelterMarkers = () => {
	if (h5ShelterMarkers) {
		h5ShelterMarkers.setMap(null)
		h5ShelterMarkers = null
		console.log('✅ H5避险点标记已清除')
	}
}

// H5端清除路线
const clearH5Route = () => {
	h5Polylines.forEach(line => {
		if (line) line.setMap(null)
	})
	h5Polylines = []
}
// #endif


// 页面加载时执行
onMounted(() => {
	// 初始化搜索历史
	initSearchHistory()
	
	// 等待DOM渲染完成后初始化地图
	setTimeout(() => {
		initMap()
		setTimeout(async () => {
			try {
				// 若首页已选择避险点，优先导航
				const preselected = selectedShelter?.value
				if (preselected && preselected.location) {
					await navigateWithLocation(preselected)
					try { setSelectedShelter(null) } catch (_) {}
				} else {
					handleLocation()
				}
			} catch (_) {
				handleLocation()
			}
		}, 500)
	}, 100)
})

// 页面显示时检查预选避险点
onShow(async () => {
	console.log('🗺️ 地图页面显示，检查预选避险点')

	try {
		await refreshAlertsData()
	} catch (_) {}
	
	// 检查是否有从首页选择的避险点
	const preselected = selectedShelter?.value
	if (preselected && preselected.location) {
		console.log('📍 发现预选避险点:', preselected.name)
		try {
			await navigateWithLocation(preselected)
			setSelectedShelter(null) // 清除预选状态
			console.log('✅ 避险点导航完成')
		} catch (e) {
			console.error('❌ 避险点导航失败:', e)
			uni.showToast({ title: '导航失败，请重试', icon: 'none' })
		}
	}
})

// 页面卸载时清理资源
onUnmounted(() => {
	// 小程序端清理：重置状态变量
	mpMarkers.value = []
	mpPolylines.value = []
	
	// #ifdef H5
	// H5端清理避险点标记
	clearH5ShelterMarkers()
	// #endif
	
	// 重置图层状态
	mapLayers.value.search = null
	mapLayers.value.searchHighlight = null
	mapLayers.value.route = null
	mapLayers.value.routeMarkers = null
	mapLayers.value.shelter = null
	
	console.log('地图页面资源清理完成')
})
</script>

<style scoped>
/* Web容器 */
.web-container {
	min-height: 100vh;
	background: #f5f7fa;
}

/* 主内容包装器 - Web端适配 */
.main-wrapper {
	margin-left: 240px; /* 侧边栏宽度 */
	margin-top: 70px; /* 顶部导航栏高度 */
	min-height: calc(100vh - 70px);
	transition: margin-left 0.3s ease;
}

/* 地图布局 */
.map-layout {
	display: flex;
	height: calc(100vh - 70px);
	gap: 0;
}

/* 地图容器 */
.map-container {
	flex: 1;
	position: relative;
	overscroll-behavior: contain;
	background: #f0f0f0;
}

/* 右侧边栏 */
.map-sidebar {
	width: 360px;
	height: 100%;
	background: white;
	box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1);
	overflow-y: auto;
	display: flex;
	flex-direction: column;
	gap: 16px;
	padding: 16px;
}

/* 位置信息卡片 */
.location-info {
	background: #f8f9fa;
	border-radius: 12px;
	padding: 16px;
	flex-shrink: 0;
}

.info-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 12px;
}

.info-title {
	font-size: 16px;
	font-weight: 600;
	color: #333;
}

.info-status {
	font-size: 12px;
	padding: 4px 10px;
	border-radius: 12px;
	font-weight: 500;
}

.info-status.success {
	background: rgba(67, 233, 123, 0.1);
	color: #43e97b;
}

.info-status.loading {
	background: rgba(102, 126, 234, 0.1);
	color: #667eea;
}

.info-status.error {
	background: rgba(255, 107, 107, 0.1);
	color: #ff6b6b;
}

.info-content {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.info-address {
	font-size: 14px;
	color: #333;
	line-height: 1.5;
}

.info-coords {
	font-size: 12px;
	color: #999;
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
	.main-wrapper {
		margin-left: 70px; /* 折叠侧边栏宽度 */
	}
}

@media screen and (max-width: 992px) {
	.map-layout {
		flex-direction: column;
	}
	
	.map-sidebar {
		width: 100%;
		height: 50vh;
		box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
	}
	
	.map-container {
		height: 50vh;
	}
}

@media screen and (max-width: 768px) {
	.main-wrapper {
		margin-left: 0;
		margin-top: 0;
	}
	
	.map-layout {
		height: 100vh;
	}
	
	.map-container {
		height: 60vh;
	}
	
	.map-sidebar {
		height: 40vh;
	}
}

.map-content {
	width: 100%;
	height: 100%;
	overscroll-behavior: contain;
}

/* 缩小地图控件 */
/* 注意：微信小程序的map组件控件大小由系统控制，CSS调整可能受限 */
:deep(.map-compass) {
	transform: scale(0.7);
	transform-origin: top right;
}

:deep(.map-scale) {
	font-size: 10px;
}

/* 点击蒙层：覆盖地图区域，用于点击空白时关闭搜索面板 */
.click-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 900; /* 低于搜索面板（1000+），高于地图 */
}

/* 搜索栏和控制面板区域 */
.search-controls-area {
    position: absolute;
    top: 24rpx;
    left: 16rpx;
    right: 140rpx; /* 为右上角指南针预留空间，避免覆盖 */
    z-index: 1000;
    display: flex;
    flex-direction: column;
    gap: 24rpx;
    pointer-events: none; /* 避免与地图内置控件（如指南针）冲突 */
}

/* 搜索栏 */
/* 地图内搜索栏 - 左上角 */
.map-search-bar {
	position: absolute;
	top: 20px;
	left: 20px;
	width: 400px;
	max-width: calc(100% - 100px);
	z-index: 1000;
	pointer-events: auto;
}

.map-search-bar .search-input {
	display: flex;
	align-items: center;
	gap: 10px;
	background: white;
	padding: 12px 16px;
	border-radius: 25px;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	transition: all 0.3s ease;
}

.map-search-bar .search-input:hover {
	box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
}

.map-search-bar .search-icon {
	font-size: 18px;
	color: #666;
}

.map-search-bar .search-text {
	flex: 1;
	border: none;
	outline: none;
	font-size: 14px;
	background: transparent;
}

.map-search-bar .clear-search-icon {
	font-size: 18px;
	color: #999;
	cursor: pointer;
	padding: 4px;
	transition: color 0.3s ease;
}

.map-search-bar .clear-search-icon:hover {
	color: #666;
}

/* 搜索历史面板 */
.map-search-bar .search-history-panel {
	margin-top: 8px;
	background: white;
	border-radius: 12px;
	padding: 12px;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.map-search-bar .history-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 10px;
}

.map-search-bar .history-title {
	font-size: 13px;
	font-weight: 600;
	color: #333;
}

.map-search-bar .clear-history-btn {
	font-size: 12px;
	color: #667eea;
	cursor: pointer;
	padding: 6px 12px;
	border-radius: 12px;
	background: rgba(102, 126, 234, 0.1);
	transition: all 0.3s ease;
	font-weight: 500;
}

.map-search-bar .clear-history-btn:hover {
	background: rgba(102, 126, 234, 0.2);
	transform: scale(1.05);
}

.map-search-bar .clear-history-btn:active {
	transform: scale(0.95);
}

.map-search-bar .history-tags {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.map-search-bar .history-tag {
	padding: 8px 14px;
	background: #f5f5f5;
	border-radius: 16px;
	font-size: 12px;
	color: #666;
	cursor: pointer;
	transition: all 0.3s ease;
	user-select: none;
}

.map-search-bar .history-tag:hover {
	background: rgba(102, 126, 234, 0.1);
	color: #667eea;
	transform: translateY(-2px);
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.map-search-bar .history-tag:active {
	transform: scale(0.95);
}

.search-bar {
    width: 100%;
    max-width: 700rpx;
    pointer-events: auto;
}

/* 地图控制面板 - 左侧中部偏下 */
.map-controls {
	position: absolute;
	top: 50%;
	transform: translateY(-30%);
	left: 20px;
	display: flex;
	flex-direction: column;
	gap: 12px;
	z-index: 1000;
	pointer-events: none;
}

.control-item {
	width: 60px;
	height: 60px;
	background: rgba(255, 255, 255, 0.95);
	border-radius: 50%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
	transition: all 0.3s ease;
	pointer-events: auto;
	cursor: pointer;
}

.control-item:hover {
	transform: translateY(-2px);
	box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
	background: white;
}

.control-item:active {
	transform: scale(0.95);
}

.control-item.active {
	background: rgba(102, 126, 234, 0.2);
	border: 2px solid #667eea;
}

.control-icon {
	font-size: 22px;
	margin-bottom: 2px;
}

.control-text {
	font-size: 11px;
	color: #333;
	white-space: nowrap;
	font-weight: 500;
}

/* 统一图层切换按钮组 - 地图右下角 */
.unified-layer-container {
	position: absolute;
	bottom: 20rpx;
	right: 20rpx;
	z-index: 1000;
	pointer-events: none; /* 容器不拦截事件，避免遮挡地图拖拽 */
}

.unified-layer-group {
	display: flex;
	background: rgba(255,255,255,0.95);
	border-radius: 6rpx;
	overflow: hidden;
	box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.15);
	backdrop-filter: blur(10px);
}

.unified-layer-btn {
	padding: 10rpx 16rpx;
	background: rgba(255,255,255,0.95);
	border-right: 1rpx solid #e0e0e0;
	transition: all 0.2s ease;
	cursor: pointer;
	min-width: 50rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	pointer-events: auto; /* 仅按钮可交互 */
}

.unified-layer-btn:last-child {
	border-right: none;
}

.unified-layer-btn:hover {
	background: rgba(0,122,255,0.1);
}

/* 标准地图和卫星地图激活状态 */
.unified-layer-btn.active {
	background: #007AFF;
	color: white;
}

.unified-layer-btn.active:hover {
	background: #0056CC;
}

/* 风险图层特殊样式 */
.unified-layer-btn.risk-btn.active {
	background: #FF6B6B;
	color: white;
}

.unified-layer-btn.risk-btn:hover {
	background: rgba(255,107,107,0.1);
}

.unified-layer-btn.risk-btn.active:hover {
	background: #FF5252;
}

.unified-btn-text {
	font-size: 18rpx;
	color: #333;
	font-weight: 500;
	white-space: nowrap;
}

.unified-layer-btn.active .unified-btn-text {
	color: white;
	font-weight: 600;
}

/* 右下角容器采用纵向堆叠的两个按钮组（先路线模式，再图层切换），避免重叠 */
.unified-layer-container { display: flex; flex-direction: column; gap: 16rpx; }

/* 路线信息卡片 - 地图左下角 */
.route-info-card {
  position: absolute;
  bottom: 32rpx; /* 与底部留出更明显的安全距离 */
  z-index: 1000;
  background: rgba(255,255,255,0.95);
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.15);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  gap: 12rpx;
  white-space: nowrap; /* 横向一行显示 */
}

.route-info-main {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.route-info-text {
  font-size: 22rpx;
  color: #333;
  font-weight: 600;
}

.route-info-sep {
  color: #c0c4cc;
}

/* 已删除模式标签 */

/* 居中辅助：底部居中显示 */
.route-info-centered {
  left: 50%;
  transform: translateX(-50%);
}

.search-input {
	background: rgba(255,255,255,0.95);
	border-radius: 40rpx;
	padding: 16rpx 24rpx;
	display: flex;
	align-items: center;
	gap: 16rpx;
	box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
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

.clear-search-icon {
	font-size: 28rpx;
	color: #999;
	padding: 8rpx;
	transition: color 0.2s ease;
}

.clear-search-icon:active {
	color: #333;
}

/* 搜索历史面板 */
.search-history-panel {
	background: rgba(255,255,255,0.95);
	border-radius: 16rpx;
	padding: 20rpx;
	margin-top: 12rpx;
	box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.15);
	backdrop-filter: blur(10px);
	animation: slideDown 0.3s ease;
	pointer-events: auto;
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
	font-size: 24rpx;
	font-weight: 600;
	color: #333;
}

.clear-history-btn {
	font-size: 22rpx;
	color: #007AFF;
	padding: 4rpx 8rpx;
}

.clear-history-btn:active {
	opacity: 0.7;
}

.history-tags {
	display: flex;
	flex-wrap: wrap;
	gap: 12rpx;
}

.history-tag {
	font-size: 22rpx;
	color: #666;
	background: #f5f5f5;
	padding: 8rpx 16rpx;
	border-radius: 16rpx;
	transition: all 0.2s ease;
	white-space: nowrap;
}

.history-tag:active {
	background: #007AFF;
	color: white;
	transform: scale(0.95);
}

/* 路线模式切换 */
.route-mode-switch {
  margin-top: 12rpx;
  display: inline-flex;
  background: rgba(255,255,255,0.95);
  border-radius: 999rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1);
  width: fit-content;
}
.route-mode-switch .mode-btn {
  padding: 10rpx 22rpx;
  font-size: 24rpx;
  color: #333;
}
.route-mode-switch .mode-btn.active {
  background: #007AFF;
  color: #fff;
}

/* 主要内容区域 */
.content-area {
	padding: 30rpx;
}

/* 当前位置信息 */
.location-info {
	background: white;
	padding: 24rpx;
	border-radius: 20rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
	margin-bottom: 24rpx;
}

.info-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	margin-bottom: 16rpx;
}

.info-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #333;
}

.info-status {
	font-size: 22rpx;
	padding: 6rpx 12rpx;
	border-radius: 16rpx;
}

.info-status.status-success {
	color: #4caf50;
	background: rgba(76,175,80,0.1);
}

.info-status.status-loading {
	color: #ff9800;
	background: rgba(255,152,0,0.1);
}

.info-status.status-error {
	color: #f44336;
	background: rgba(244,67,54,0.1);
}

.info-content {
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.info-address {
	font-size: 26rpx;
	color: #333;
	line-height: 1.4;
}

.info-coords {
	font-size: 22rpx;
	color: #666;
}

.info-poi {
	font-size: 24rpx;
	color: #007AFF;
	margin-top: 8rpx;
	display: block;
}

.info-reference {
	font-size: 22rpx;
	color: #667eea;
	margin-top: 6rpx;
	display: block;
}

.address-components {
	margin-top: 12rpx;
	padding: 12rpx;
	background: #f8f9fa;
	border-radius: 8rpx;
}

.component-title {
	font-size: 22rpx;
	color: #333;
	font-weight: 600;
	display: block;
	margin-bottom: 8rpx;
}

.component-item {
	font-size: 20rpx;
	color: #666;
	margin-right: 8rpx;
	display: inline;
}

/* 附近避险点 */
.nearby-shelters {
	background: white;
	border-radius: 20rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
	overflow: hidden;
}

.shelter-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 24rpx;
	border-bottom: 1rpx solid #f0f0f0;
}

.shelter-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #333;
}

.shelter-count {
	font-size: 22rpx;
	color: #666;
}

.shelter-list {
	max-height: 350rpx;
}

.shelter-item {
	display: flex;
	align-items: center;
	padding: 24rpx;
	border-bottom: 1rpx solid #f5f5f5;
	gap: 16rpx;
	transition: background-color 0.2s ease;
}

.shelter-item:active {
	background-color: #f8f9fa;
}

.shelter-item:last-child {
	border-bottom: none;
}

.shelter-icon {
	font-size: 40rpx;
	width: 70rpx;
	height: 70rpx;
	background: #f8f9fa;
	border-radius: 16rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
}

.shelter-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 6rpx;
}

.shelter-name {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
}

.shelter-distance {
	font-size: 22rpx;
	color: #667eea;
}

.shelter-address {
	font-size: 20rpx;
	color: #666;
	line-height: 1.3;
}

.shelter-status {
	padding: 6rpx 12rpx;
	border-radius: 16rpx;
	font-size: 20rpx;
}

.shelter-status.available {
	background: rgba(76,175,80,0.1);
	color: #4caf50;
}

.shelter-status.full {
	background: rgba(244,67,54,0.1);
	color: #f44336;
}

/* ===== 右侧边栏预警系统样式（与 GIS 页面统一，map页仅接收不含上报） ===== */
.map-sidebar {
  width: 360px;
  height: 100%;
  background: white;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}

.location-info {
  background: white;
  border-radius: 10px;
  padding: 12px 14px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
}

.info-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.info-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.info-status {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 12px;
  font-weight: 500;
}

.info-status.status-success {
  color: #4caf50;
  background: rgba(76, 175, 80, 0.1);
}

.info-status.status-loading {
  color: #ff9800;
  background: rgba(255, 152, 0, 0.1);
}

.info-status.status-error {
  color: #f44336;
  background: rgba(244, 67, 54, 0.1);
}

.info-address {
  font-size: 13px;
  color: #333;
  line-height: 1.4;
}

.info-coords {
  font-size: 12px;
  color: #666;
}

.info-card {
  background: white;
  border-radius: 10px;
  padding: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid #f0f0f0;
}

.card-content {
  padding: 12px 14px;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.header-left {
  display: flex;
  align-items: center;
}

.count-badge-inline {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 8px;
  font-weight: 600;
  min-width: 20px;
  text-align: center;
  display: inline-block;
  margin-left: 6px;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: 16px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 12px;
}

.action-btn.filter {
  background: #f5f5f5;
  color: #666;
}

.action-btn.filter:hover {
  background: #e8e8e8;
  transform: translateY(-2px);
}

.btn-icon {
  font-size: 14px;
}

.btn-text {
  font-weight: 500;
  font-size: 12px;
}

.filter-tags {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.filter-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #f3f4f6;
  color: #555;
  font-size: 12px;
}

.filter-tag .tag-close {
  font-size: 12px;
  color: #999;
  cursor: pointer;
}

.filter-tag.reset-all {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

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
  border: 4px solid rgba(102, 126, 234, 0.2);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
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
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 10px 24px;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.empty-btn.secondary {
  background: #eef1f6;
  color: #5f6b7a;
}

.empty-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.content-list {
  max-height: 300px;
  overflow-y: auto;
  overflow-x: hidden;
  flex: 1;
}

.list-item {
  display: flex;
  align-items: flex-start;
  padding: 10px;
  border-radius: 6px;
  margin-bottom: 6px;
  gap: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: #f8f9fa;
  width: 100%;
  box-sizing: border-box;
}

.list-item:hover {
  background: #e9ecef;
  transform: translateX(3px);
}

.list-item:last-child {
  margin-bottom: 0;
}

.alert-item.critical {
  background: rgba(211, 47, 47, 0.08);
  border-left: 4px solid #d32f2f;
}

.alert-item.high {
  background: rgba(244, 67, 54, 0.08);
  border-left: 4px solid #f44336;
}

.alert-item.medium {
  background: rgba(255, 152, 0, 0.08);
  border-left: 4px solid #ff9800;
}

.alert-item.low {
  background: rgba(76, 175, 80, 0.08);
  border-left: 4px solid #4caf50;
}

.alert-item:hover {
  background: rgba(102, 126, 234, 0.1);
}

.shelter-item {
  border-left: 4px solid #667eea;
}

.shelter-item:hover {
  background: rgba(102, 126, 234, 0.1);
}

.item-icon {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  background: white;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-emoji {
  font-size: 16px;
}

.item-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
}

.item-title {
  font-size: 13px;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}

.item-desc {
  font-size: 11px;
  color: #666;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  line-clamp: 1;
  -webkit-box-orient: vertical;
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
}

.meta-distance {
  font-size: 10px;
  color: #667eea;
  background: rgba(102, 126, 234, 0.1);
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 500;
  white-space: nowrap;
}

.meta-time {
  font-size: 10px;
  color: #999;
  white-space: nowrap;
}

.item-status {
  font-size: 12px;
  color: #667eea;
  background: rgba(102, 126, 234, 0.1);
  padding: 6px 12px;
  border-radius: 12px;
  flex-shrink: 0;
  align-self: flex-start;
}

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
}

.modal-content {
  width: 420px;
  max-width: 90vw;
  background: white;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.2);
}

.modal-header {
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #f0f0f0;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.modal-close {
  font-size: 18px;
  color: #999;
  cursor: pointer;
}

.modal-body {
  padding: 14px 16px;
}

.filter-section {
  margin-bottom: 14px;
}

.filter-label {
  display: block;
  margin-bottom: 10px;
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

.filter-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f7f8fa;
  color: #556;
  font-size: 13px;
  cursor: pointer;
}

.filter-option.active {
  background: rgba(102, 126, 234, 0.12);
  color: #667eea;
  font-weight: 600;
}

.modal-footer {
  display: flex;
  border-top: 1px solid #f0f0f0;
}

.modal-btn {
  flex: 1;
  text-align: center;
  padding: 12px;
  font-size: 14px;
  cursor: pointer;
}

.modal-btn.reset {
  color: #666;
  background: #f8f9fb;
}

.modal-btn.confirm {
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* 确认弹窗 */
.confirm-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 10000;
	animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
	from { opacity: 0; }
	to { opacity: 1; }
}

.confirm-dialog {
	background: white;
	border-radius: 16px;
	width: 90%;
	max-width: 400px;
	overflow: hidden;
	box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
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

.confirm-header {
	padding: 20px 24px;
	border-bottom: 1px solid #f0f0f0;
}

.confirm-title {
	font-size: 18px;
	font-weight: 600;
	color: #333;
}

.confirm-body {
	padding: 24px;
}

.confirm-text {
	font-size: 15px;
	color: #666;
	line-height: 1.6;
}

.confirm-footer {
	display: flex;
	border-top: 1px solid #f0f0f0;
}

.confirm-btn {
	flex: 1;
	text-align: center;
	padding: 16px;
	font-size: 16px;
	font-weight: 500;
	cursor: pointer;
	transition: all 0.3s ease;
	user-select: none;
}

.confirm-btn.cancel {
	color: #666;
	background: #f8f9fa;
	border-right: 1px solid #f0f0f0;
}

.confirm-btn.cancel:hover {
	background: #e9ecef;
}

.confirm-btn.cancel:active {
	background: #dee2e6;
}

.confirm-btn.confirm {
	color: white;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.confirm-btn.confirm:hover {
	opacity: 0.9;
}

.confirm-btn.confirm:active {
	opacity: 0.8;
}
</style> 