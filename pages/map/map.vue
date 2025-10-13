<template>
	<view class="container">
			<!-- 地图容器 -->
	<view class="map-container">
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
		
		<!-- 统一图层切换按钮组 - 地图右下角 -->
		<view class="unified-layer-container">
			<!-- 路线模式切换按钮组（仅在已显示路线时出现），位于图层切换按钮左侧 -->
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

		<!-- 路线信息卡片 - 地图底部居中，仅在存在路线且已获取距离时显示 -->
		<view 
			v-if="mapLayers.route && routeInfo.distance > 0" 
			class="route-info-card route-info-centered"
		>
			<view class="route-info-main">
				<text class="route-info-text">距离：{{ formatDistance(routeInfo.distance) }}</text>
			</view>
		</view>
	</view>

		<!-- 搜索栏和控制面板区域 -->
		<view class="search-controls-area">
		<!-- 搜索栏 -->
		<view class="search-bar">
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
			<view v-if="showSearchHistory && searchHistory.length > 0 && !searchText && !showSuggest" class="search-history-panel">
				<view class="history-header">
					<text class="history-title">最近搜索</text>
					<text class="clear-history-btn" @click="clearSearchHistory">清空</text>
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
			
			<!-- 地图控制面板 -->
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
				<!-- 通用返回按钮：清除搜索与路线 -->
				<view class="control-item" @click="handleReset">
					<text class="control-icon">↩️</text>
					<text class="control-text">返回</text>
				</view>
			</view>
		</view>



		<!-- 主要内容区域 -->
		<view class="content-area">
			<!-- 当前位置信息 -->
			<view class="location-info">
				<view class="info-header">
					<text class="info-title">当前位置</text>
					<text class="info-status" :class="getStatusClass(locationStatus)">{{ locationStatus }}</text>
				</view>
				<view class="info-content">
					<text class="info-address">{{ currentAddress }}</text>
					<text class="info-coords">{{ currentCoords }}</text>
					
					<!-- 附近POI信息 -->
					<text v-if="locationDetails.nearbyPOI" class="info-poi">{{ locationDetails.nearbyPOI }}</text>
					
					<!-- 参考位置信息 -->
					<text v-if="locationDetails.reference" class="info-reference">参考：{{ locationDetails.reference }}</text>
					
					<!-- 地址组件信息 -->
					<view v-if="locationDetails.addressComponent" class="address-components">
						<text class="component-title">详细地址：</text>
						<text class="component-item" v-if="locationDetails.addressComponent.province">
							{{ locationDetails.addressComponent.province }}
						</text>
						<text class="component-item" v-if="locationDetails.addressComponent.city">
							{{ locationDetails.addressComponent.city }}
						</text>
						<text class="component-item" v-if="locationDetails.addressComponent.district">
							{{ locationDetails.addressComponent.district }}
						</text>
						<text class="component-item" v-if="locationDetails.addressComponent.street">
							{{ locationDetails.addressComponent.street }}
						</text>
						<text class="component-item" v-if="locationDetails.addressComponent.street_number">
							{{ locationDetails.addressComponent.street_number }}号
						</text>
					</view>
				</view>
			</view>

			<!-- 附近避险点：抽离为通用组件，保持点击导航行为 -->
			<ShelterCard @shelter-click="selectShelter" />
		</view>
		
		<!-- 底部导航 -->
		<TabBar />
	</view>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import TabBar from '@/components/TabBar.vue'
import { searchPlaces, suggestPlaces } from '@/services/qqmap.js'
import { getRoute } from '@/services/qqmapDirections.js'
import SearchSuggestList from '@/components/SearchSuggestList.vue'
import SearchResultList from '@/components/SearchResultList.vue'
import { shelters, replaceShelters, alerts, selectedShelter, setSelectedShelter } from '@/services/sharedData.js'
import ShelterCard from '@/components/ShelterCard.vue'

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

// 小程序地图状态
const mpCenter = ref({ lat: 39.9042, lng: 116.4074 })
const mpScale = ref(12)
const mpMarkers = ref([])
const mpPolylines = ref([])
let mpCtx = null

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

// 拉取附近"避难场所"并更新信息卡片（10KM内，按距离升序）- 优化版本
const handleShelter = async () => {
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

    uni.showLoading({ title: '正在查询附近避险点' })

    // 使用优化后的服务（自动处理缓存、节流、重试等）
    const { queryNearbyShelters } = await import('@/services/location.js')
    const enriched = await queryNearbyShelters({ 
      lat: centerLat, 
      lng: centerLng,
      forceRefresh: false // 允许使用缓存
    })

    // 更新避险点图层：仅当避险点图层开启时才在地图上显示
    try {
      if (mapLayers.value.shelter) {
        // 先移除旧图层再重建，确保与最新数据同步
        try { mapLayers.value.shelter.setMap(null) } catch (e) {}
        mapLayers.value.shelter = null
        createShelterLayer()
      }
    } catch (e) {}

    // 映射到信息卡片需要的结构，并写入全局 shelters
    const listForCard = enriched.map((item, idx) => ({
      id: item.id || `${Date.now()}-${idx}`,
      name: item.title,
      address: item.address || '',
      distance: formatDistance(item.distanceMeters),
      distanceMeters: item.distanceMeters,
      location: item.location,
      status: 'open',
      statusText: '可用',
      source: 'qqmap'
    }))

    replaceShelters(listForCard)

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
            mpMarkers.value = []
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
			mpMarkers.value = []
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
		mapLayers.value.shelter = true
		console.log('避险点图层创建成功，标记数量:', items.length)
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
  // 清除搜索结果markers，但保留避险点
  if (!mapLayers.value.shelter) {
    mpMarkers.value = []
  }
  mapLayers.value.search = null
  mapLayers.value.searchHighlight = null
}

// 创建搜索结果点图层
const renderSearchResultsOnMap = (results) => {
  console.log('🗺️ 开始在地图上渲染搜索结果:', results)
  if (!results || results.length === 0) {
    console.warn('⚠️ 没有搜索结果需要渲染')
    return
  }
  
  try {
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
    
    console.log('📍 生成的地图标记:', markers)
    mpMarkers.value = markers
    
    if (results[0] && results[0].location) {
      const newCenter = { lat: results[0].location.lat, lng: results[0].location.lng }
      console.log('🎯 地图中心更新为:', newCenter)
      mpCenter.value = newCenter
      mpScale.value = Math.max(12, mpScale.value)
      console.log('🔍 地图缩放级别:', mpScale.value)
    }
    
    console.log('✅ 地图渲染完成')
  } catch (e) {
    console.error('❌ 地图渲染失败:', e)
  }
}

// 高亮单个搜索点
const highlightSearchItem = (item) => {
  console.log('⭐ 开始高亮搜索地点:', item)
  
  if (!item) {
    console.warn('⚠️ 没有地点信息需要高亮')
    return
  }
  
  if (!item.location || typeof item.location.lat !== 'number' || typeof item.location.lng !== 'number') {
    console.error('❌ 地点缺少有效坐标，无法高亮:', item.location)
    return
  }
  
  try {
    const centerId = 999999
    const others = (mpMarkers.value || []).filter(m => Number(m.id) !== centerId)
    const newCenter = { lat: item.location.lat, lng: item.location.lng }
    
    console.log('🎯 高亮地点中心:', newCenter)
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
    console.log('✅ 地点高亮完成，标记数量:', mpMarkers.value.length)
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
	uni.showModal({
		title: '确认清空',
		content: '确定要清空所有搜索历史吗？',
		success: (res) => {
			if (res.confirm) {
				searchHistory.value = []
				try {
					uni.removeStorageSync('map_search_history')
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
  console.log('🎯 选择搜索结果:', item)
  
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
  // 清除路线polyline
  mpPolylines.value = []
  
  // 清除路线相关标记（起点、终点标记ID为10001、10002）
  if (mpMarkers.value && mpMarkers.value.length > 0) {
    mpMarkers.value = mpMarkers.value.filter(marker => 
      Number(marker.id) !== 10001 && Number(marker.id) !== 10002
    )
  }
  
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

    // 设置路线图层标志
    mapLayers.value.route = true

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
  } catch (e) {
    console.error('绘制路线失败:', e)
  }
}

// 路线规划
const planRouteTo = async (item) => {
  if (!item || !item.location) return
  const to = { lat: item.location.lat, lng: item.location.lng }
  let from = null
  if (currentPosition) {
    from = { lat: currentPosition.lat || currentPosition.getLat?.(), lng: currentPosition.lng || currentPosition.getLng?.() }
  } else if (mpCenter.value) {
    // 使用小程序地图的当前中心点
    from = { lat: mpCenter.value.lat, lng: mpCenter.value.lng }
  }
  if (!from) {
    uni.showToast({ title: '缺少起点位置，请先定位', icon: 'none' })
    return
  }
  try {
    routing.value = true
    const { paths, distance, duration } = await getRoute({ from, to, mode: routeMode.value })
    routeInfo.value = { distance, duration }

    // 使用统一的绘制路线函数
    drawRouteOnMap(paths, from, to)
    
    uni.showToast({ title: '路线已规划', icon: 'success' })
  } catch (e) {
    uni.showToast({ title: e.message || '路线规划失败', icon: 'none' })
  } finally {
    routing.value = false
  }
}

// 确保获取当前位置后再规划路线
const navigateWithLocation = async (target) => {
  try {
    let hasPos = currentPosition && typeof currentPosition.lat === 'number' && typeof currentPosition.lng === 'number'
    if (!hasPos) {
      try {
        await tryDeviceLocation()
        hasPos = currentPosition && typeof currentPosition.lat === 'number'
      } catch (_) {
        try { await getLocationByIP() } catch (_) {}
      }
    }
    selectedDestination.value = { ...target, title: target.name }
    await planRouteTo(selectedDestination.value)
  } catch (e) {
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
		// 小程序端直连腾讯地图
		const apiBase = 'https://apis.map.qq.com/ws'
		const key = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'
		
		// 构建请求URL，添加POI信息获取
		const url = `${apiBase}/geocoder/v1/?location=${lat},${lng}&key=${key}&get_poi=1&poi_options=radius=1000;policy=2;orderby=_distance`
		
		uni.request({
			url: url,
			method: 'GET',
			timeout: 10000, // 10秒超时
			success: (res) => {
				console.log('逆地址解析API响应:', res.data)
				
				if (res.statusCode !== 200) {
					reject(new Error(`HTTP错误: ${res.statusCode}`))
					return
				}
				
				if (!res.data) {
					reject(new Error('响应数据为空'))
					return
				}
				
				if (res.data.status === 0) {
					const result = res.data.result
					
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
					let errorMessage = `逆地址解析失败 (${res.data.status})`
					if (res.data.message) {
						errorMessage += `: ${res.data.message}`
					}
					
					// 根据错误状态码提供具体信息
					switch (res.data.status) {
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
						default:
							break
					}
					
					reject(new Error(errorMessage))
				}
			},
			fail: (err) => {
				console.error('逆地址解析请求失败:', err)
				
				// 提供更具体的错误信息
				let errorMessage = '网络请求失败'
				if (err.errMsg) {
					if (err.errMsg.includes('timeout')) {
						errorMessage = '请求超时，请检查网络连接'
					} else if (err.errMsg.includes('network')) {
						errorMessage = '网络连接失败'
					} else if (err.errMsg.includes('abort')) {
						errorMessage = '请求被取消'
					}
				}
				
				reject(new Error(errorMessage))
			}
		})
	})
}

// 使用腾讯地图IP定位API
const getLocationByIP = () => {
	return new Promise((resolve, reject) => {
		// 小程序端直连腾讯地图
		const apiBase = 'https://apis.map.qq.com/ws'
		const key = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'
		
		// 构建请求URL
		const url = `${apiBase}/location/v1/ip?key=${key}`
		
		uni.request({
			url: url,
			method: 'GET',
			timeout: 8000, // 8秒超时
			success: (res) => {
				console.log('IP定位API响应:', res.data)
				
				if (res.statusCode !== 200) {
					reject(new Error(`HTTP错误: ${res.statusCode}`))
					return
				}
				
				if (!res.data) {
					reject(new Error('IP定位响应数据为空'))
					return
				}
				
				if (res.data.status === 0) {
					const result = res.data.result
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
					let errorMessage = `IP定位失败 (${res.data.status})`
					if (res.data.message) {
						errorMessage += `: ${res.data.message}`
					}
					
					// 根据错误状态码提供具体信息
					switch (res.data.status) {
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
						default:
							break
					}
					
					reject(new Error(errorMessage))
				}
			},
			fail: (err) => {
				console.error('IP定位请求失败:', err)
				
				// 提供更具体的错误信息
				let errorMessage = 'IP定位网络请求失败'
				if (err.errMsg) {
					if (err.errMsg.includes('timeout')) {
						errorMessage = 'IP定位请求超时，请检查网络连接'
					} else if (err.errMsg.includes('network')) {
						errorMessage = 'IP定位网络连接失败'
					} else if (err.errMsg.includes('abort')) {
						errorMessage = 'IP定位请求被取消'
					}
				}
				
				reject(new Error(errorMessage))
			}
		})
	})
}

// 初始化地图
const initMap = () => {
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
}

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

// 页面卸载时清理资源
onUnmounted(() => {
	// 小程序端清理：重置状态变量
	mpMarkers.value = []
	mpPolylines.value = []
	
	// 重置图层状态
	mapLayers.value.search = null
	mapLayers.value.searchHighlight = null
	mapLayers.value.route = null
	mapLayers.value.routeMarkers = null
	mapLayers.value.shelter = null
	
	console.log('小程序地图页面资源清理完成')
})
</script>

<style scoped>
.container {
	min-height: 100vh;
	background: #f8f9fa;
	position: relative;
	padding-bottom: 140rpx;
}

/* 地图容器 */
.map-container {
	height: 50vh;
	position: relative;
	overscroll-behavior: contain;
}

.map-content {
	width: 100%;
	height: 100%;
	overscroll-behavior: contain;
}

/* 缩小地图控件 */
/* 注意：微信小程序的map组件控件大小由系统控制，CSS调整可能受限 */
/deep/ .map-compass {
	transform: scale(0.7);
	transform-origin: top right;
}

/deep/ .map-scale {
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
.search-bar {
    width: 100%;
    max-width: 700rpx; /* 缩短搜索框长度，防止覆盖指南针 */
    pointer-events: auto; /* 允许点击输入 */
}

/* 地图控制面板 */
.map-controls {
	display: flex;
	flex-direction: column;
	gap: 16rpx;
	    pointer-events: none; /* 容器不拦截事件，允许旁边区域拖动地图 */
}

.control-item {
	width: 70rpx;
	height: 70rpx;
	background: rgba(255,255,255,0.95);
	border-radius: 50%;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.15);
	transition: transform 0.2s ease;
	pointer-events: auto; /* 仅按钮可交互 */
}

.control-item:active {
	transform: scale(0.9);
}

.control-item.active {
	background: rgba(0,122,255,0.2);
	border: 2rpx solid #007AFF;
}

.control-icon {
	font-size: 28rpx;
	margin-bottom: 2rpx;
}

.control-text {
	font-size: 18rpx;
	color: #333;
	white-space: nowrap;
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
</style> 