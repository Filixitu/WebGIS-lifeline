<template>
	<view class="container">
		<!-- 主要内容 -->
		<view class="main-content">
			<!-- 实时状态 -->
			<view class="status-section">
				<view class="status-header">
					<text class="status-title">实时安全状态</text>
					<text class="status-time">{{ status.updateTime }}</text>
				</view>
				<view class="status-grid">
					<view class="status-item">
						<text class="status-value" :class="getStatusClass(status.current)">{{ status.current }}</text>
						<text class="status-label">当前状态</text>
					</view>
					<view class="status-item">
						<text class="status-value" :class="getRiskClass(status.riskLevel)">{{ status.riskLevel }}</text>
						<text class="status-label">风险等级</text>
					</view>
                    <view class="status-item">
                        <text class="status-value">{{ nearestShelterDistance }}</text>
                        <text class="status-label">最近避险点</text>
                    </view>
				</view>

				<!-- 一键求助（内嵌简版卡片，移除标题文案） -->
				<view class="inline-help">
					<view class="inline-help-options">
						<view class="inline-help-option" @click="oneClickHelp('location')">
							<view class="inline-help-icon">📍</view>
							<text class="inline-help-text">发送位置</text>
						</view>
						<view class="inline-help-option" @click="oneClickHelp('contact')">
							<view class="inline-help-icon">📞</view>
							<text class="inline-help-text">联系家人</text>
						</view>
						<view class="inline-help-option" @click="oneClickHelp('emergency')">
							<view class="inline-help-icon">🆘</view>
							<text class="inline-help-text">紧急求助</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 附近避险点：抽离为通用组件，提示点击查看路线 -->
			<ShelterCard :showTip="true" @shelter-click="selectShelter" />

			<!-- 预警信息：与监测页一致的卡片样式 -->
			<view class="alert-section">
				<view class="alert-header">
					<text class="alert-title">附近预警</text>
					<view class="alert-right">
						<text class="alert-count">{{ filteredAlerts.length }}条</text>
						<view class="filter-btn" @click="showFilterModal = true">
							<text class="filter-icon">🔍</text>
						</view>
						<view class="refresh-btn" @click="handleRefreshAlerts">
							<text class="refresh-icon">🔄</text>
						</view>
						<view class="upload-btn" @click="showUploadModal">
							<text class="upload-icon">📤</text>
							<text class="upload-text">上报</text>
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
						<view class="empty-btn" @click="expandSearchRadius">
							<text>扩大搜索范围</text>
						</view>
						<view class="empty-btn secondary" @click="handleRefreshAlerts">
							<text>刷新重试</text>
						</view>
					</view>
				</view>
				
				<scroll-view class="alert-list" scroll-y @scrolltoupper="handlePullRefresh" v-else>
					<view
						class="alert-item"
						v-for="(alert, index) in filteredAlerts"
						:key="index"
						:class="alert.level"
						@click="viewAlert(alert)"
					>
						<view class="alert-icon">
							<text v-if="alert.level === 'high' || alert.level === 'critical'">🚨</text>
							<text v-else-if="alert.level === 'medium'">⚠️</text>
							<text v-else>📢</text>
						</view>
						<view class="alert-content">
							<text class="alert-title">{{ alert.title }}</text>
							<text class="alert-desc">{{ alert.description }}</text>
							<view class="alert-meta">
								<text class="alert-distance" v-if="alert.distanceText">📍 {{ alert.distanceText }}</text>
								<text class="alert-time">{{ alert.time }}</text>
							</view>
						</view>
						<view class="alert-status">
							<text>{{ alert.status }}</text>
						</view>
					</view>
				</scroll-view>
			</view>

			<!-- 核心功能：与实时状态一致的卡片网格样式 -->
			<view class="status-section features-section">
				<view class="status-header">
					<view class="status-header-left">
						<view class="logo small">
							<image src="../../static/生命线logo.png" mode="aspectFit" class="logo-image"></image>
						</view>
						<text class="status-title">生命线的核心功能</text>
					</view>
				</view>
				<view class="feature-grid">
					<view class="status-item feature-card" @click="navigateToMap">
						<view class="feature-icon map">🗺️</view>
						<text class="feature-title">智能地图导航</text>
						<text class="feature-desc">基于地理空间大数据的智能避险路径规划</text>
					</view>
					<view class="status-item feature-card" @click="navigateToMonitor">
						<view class="feature-icon alert">⚠️</view>
						<text class="feature-title">实时预警系统</text>
						<text class="feature-desc">多源数据融合的地质灾害实时监测预警</text>
					</view>
				<view class="status-item feature-card" @click="navigateToTab('/pages/news/news')">
					<view class="feature-icon news">📋</view>
					<text class="feature-title">安全资讯</text>
					<text class="feature-desc">最新地质灾害信息和安全知识科普</text>
				</view>
					<view class="status-item feature-card" @click="navigateToTab('/pages/help/help')">
						<view class="feature-icon help">🆘</view>
						<text class="feature-title">应急指导</text>
						<text class="feature-desc">专业的地质灾害应急避险指导服务</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 筛选弹窗 -->
		<view v-if="showFilterModal" class="filter-modal" @click="showFilterModal = false">
			<view class="filter-content" @click.stop>
				<view class="filter-header">
					<text class="filter-title">筛选预警</text>
					<text class="filter-close" @click="showFilterModal = false">✕</text>
				</view>
				
				<view class="filter-body">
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
				
				<view class="filter-footer">
					<view class="filter-action-btn reset" @click="resetAllFilters">
						<text>重置</text>
					</view>
					<view class="filter-action-btn confirm" @click="applyFilters">
						<text>确定</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 用户上报预警信息弹窗 -->
		<view v-if="showUpload" class="upload-modal" @click="hideUploadModal">
			<view class="upload-content" @click.stop>
				<view class="upload-header">
					<text class="upload-title">上报预警信息</text>
					<text class="upload-close" @click="hideUploadModal">✕</text>
				</view>
				
				<view class="upload-form">
					<view class="form-item">
						<text class="form-label">预警标题 *</text>
						<input class="form-input" v-model="uploadForm.title" placeholder="请输入预警标题" maxlength="50" />
						<text v-if="formErrors.title" class="form-error">{{ formErrors.title }}</text>
					</view>
					
					<view class="form-item">
						<text class="form-label">预警描述 *</text>
						<textarea class="form-textarea" v-model="uploadForm.description" placeholder="请详细描述预警情况，包括时间、地点、现象等" maxlength="500"></textarea>
						<text v-if="formErrors.description" class="form-error">{{ formErrors.description }}</text>
					</view>
					
					<view class="form-item">
						<text class="form-label">预警等级 *</text>
						<view class="form-radio-group">
							<view class="form-radio" 
								v-for="level in alertLevels" 
								:key="level.value"
								:class="{ active: uploadForm.level === level.value }"
								@click="uploadForm.level = level.value"
							>
								<text class="radio-text">{{ level.label }}</text>
								<text class="radio-icon">{{ uploadForm.level === level.value ? '🔘' : '⚪' }}</text>
							</view>
						</view>
						<text v-if="formErrors.level" class="form-error">{{ formErrors.level }}</text>
					</view>
					
					<view class="form-item">
						<text class="form-label">灾害类型 *</text>
						<view class="form-radio-group">
							<view class="form-radio"
								v-for="type in alertTypes"
								:key="type.value"
								:class="{ active: uploadForm.type === type.value }"
								@click="uploadForm.type = type.value"
							>
								<text class="radio-text">{{ type.label }}</text>
								<text class="radio-icon">{{ uploadForm.type === type.value ? '🔘' : '⚪' }}</text>
							</view>
						</view>
						<text v-if="formErrors.type" class="form-error">{{ formErrors.type }}</text>
					</view>
					
					<view class="form-item">
						<text class="form-label">详细位置</text>
						<view class="location-input">
							<input class="form-input location-text" v-model="uploadForm.locationText" placeholder="请输入详细位置（可选）" />
							<view class="location-btn" @click="getCurrentLocation">
								<text class="location-icon">📍</text>
								<text class="location-label">定位</text>
							</view>
						</view>
					</view>
					
					<view class="form-item">
						<text class="form-label">信息来源</text>
						<input class="form-input" v-model="uploadForm.source" placeholder="请输入信息来源（可选）" maxlength="50" />
					</view>
				</view>
				
				<view class="upload-actions">
					<view class="action-btn cancel" @click="hideUploadModal">取消</view>
					<view class="action-btn confirm" @click="submitUpload" :class="{ loading: uploading }">
						<text v-if="uploading">上传中...</text>
						<text v-else>提交</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 底部导航 -->
		<TabBar />
	</view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import TabBar from '@/components/TabBar.vue'
import { shelters, alerts, replaceShelters, refreshAlerts, loading, alertStats, getLastUpdateTimeText, setSelectedShelter, addAlert, formatAlertForDisplay } from '@/services/sharedData.js'
import { locateWithFallback, queryNearbyShelters } from '@/services/location.js'
import alertService from '@/services/alertService.js'
import ShelterCard from '@/components/ShelterCard.vue'

// 响应式数据
const status = ref({
    current: '安全',
    riskLevel: '低',
    updateTime: '刚刚更新'
})

// 筛选相关
const showFilterModal = ref(false)
const currentRadius = ref(50000) // 当前距离范围（米）
const currentLevel = ref('') // 当前等级筛选
const isLoadingAlerts = ref(false)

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

// 用户上报预警信息相关
const showUpload = ref(false)
const uploading = ref(false)
const uploadForm = ref({
    title: '',
    description: '',
    level: '',
    type: '',
    locationText: '',
    source: '',
    region: {}
})
const formErrors = ref({})

// 预警等级选项
const alertLevels = [
    { value: 'low', label: '低风险' },
    { value: 'medium', label: '中风险' },
    { value: 'high', label: '高风险' },
    { value: 'critical', label: '紧急' }
]

// 灾害类型选项
const alertTypes = [
    { value: 'earthquake', label: '地震' },
    { value: 'landslide', label: '滑坡' },
    { value: 'flood', label: '洪水' },
    { value: 'typhoon', label: '台风' },
    { value: 'fire', label: '火灾' },
    { value: 'other', label: '其他' }
]

// 最近避险点距离：与地图页避险点信息卡片同步
const nearestShelterDistance = computed(() => {
    const list = Array.isArray(shelters?.value) ? shelters.value : []
    if (!list.length) return '—'
    // 优先用 distanceMeters 排序；退化使用已有排序或文本
    const sorted = [...list].sort((a, b) => {
        const da = typeof a.distanceMeters === 'number' ? a.distanceMeters : Number.MAX_SAFE_INTEGER
        const db = typeof b.distanceMeters === 'number' ? b.distanceMeters : Number.MAX_SAFE_INTEGER
        return da - db
    })
    const nearest = sorted[0]
    // 若有格式化字符串则复用，保持与卡片一致显示
    return nearest?.distance || (typeof nearest?.distanceMeters === 'number' ? formatDistance(nearest.distanceMeters) : '—')
})

// 过滤后的预警列表
const filteredAlerts = computed(() => {
    let result = alerts.value || []
    
    // 按等级筛选
    if (currentLevel.value) {
        result = result.filter(alert => alert.level === currentLevel.value)
    }
    
    return result
})

// 是否有激活的筛选条件
const hasActiveFilters = computed(() => {
    return currentRadius.value !== 50000 || currentLevel.value !== ''
})

// 距离格式化（与地图页一致的显示逻辑）
const formatDistance = (distance) => {
    if (!distance || typeof distance !== 'number' || distance <= 0) return '—'
    if (distance < 1000) return `${Math.round(distance)}米`
    const km = distance / 1000
    const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10
    return `${value}公里`
}

// shelters、alerts 来自全局共享模块，保障与其他页面同步
const refreshLocationAndShelters = async () => {
  try {
    uni.showLoading({ title: '定位中...' })
    const { position } = await locateWithFallback()
    if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
      try {
        const nearby = await queryNearbyShelters({ lat: position.lat, lng: position.lng })
        const listForCard = (nearby || []).map((item, idx) => ({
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
      } catch (e) {}
    }
  } catch (e) {} finally {
    uni.hideLoading()
  }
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
    // 扩大搜索范围
    const currentIndex = radiusOptions.findIndex(opt => opt.value === currentRadius.value)
    if (currentIndex < radiusOptions.length - 1) {
        currentRadius.value = radiusOptions[currentIndex + 1].value
        await applyFilters()
    }
}

// 刷新预警信息数据（使用基于位置的查询）
const refreshAlertsData = async () => {
  try {
    isLoadingAlerts.value = true
    console.log('开始获取附近预警信息...')
    
    // 使用新的getNearbyAlerts方法
    const result = await alertService.getNearbyAlerts({
      radius: currentRadius.value, // 使用当前筛选的范围
      level: currentLevel.value, // 使用当前等级筛选
      useCache: true
    })
    
    if (result && result.list) {
      // 更新预警列表
      alerts.value = result.list
      console.log(`成功获取 ${result.list.length} 条附近预警（总计${result.total}条）`)
      
      // 更新状态显示
      if (result.total > 0) {
        // 根据最高等级预警更新风险等级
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
    
    // 更新状态显示的时间
    status.value.updateTime = getLastUpdateTimeText()
  } catch (error) {
    console.error('获取附近预警信息失败:', error)
    
    // 降级方案：尝试使用原来的方法
    try {
      console.log('尝试使用原方法获取预警...')
      await refreshAlerts()
      console.log('预警信息获取成功:', alerts.value.length, '条')
    } catch (fallbackError) {
      console.error('降级方案也失败，使用本地模拟数据:', fallbackError)
    }
  } finally {
    isLoadingAlerts.value = false
  }
}

onMounted(async () => {
	await refreshAlertsData()
})

onShow(async () => {
	await refreshAlertsData()
})

// 页面跳转方法
const navigateTo = (url) => {
	uni.showLoading({ title: '加载中...' })
	setTimeout(() => {
		uni.hideLoading()
		uni.navigateTo({
			url: url,
			fail: () => {
				uni.showToast({ title: '页面跳转失败', icon: 'error' })
			}
		})
	}, 300)
}

const navigateToTab = (url) => {
    uni.showLoading({ title: '加载中...' })
    setTimeout(() => {
        uni.hideLoading()
        uni.switchTab({
            url,
            fail: () => {
                uni.showToast({ title: '页面跳转失败', icon: 'error' })
            }
        })
    }, 300)
}

const navigateToMap = () => {
	uni.showLoading({ title: '加载中...' })
	setTimeout(() => {
		uni.hideLoading()
		uni.switchTab({
			url: '/pages/map/map',
			fail: () => {
				uni.showToast({ title: '页面跳转失败', icon: 'error' })
			}
		})
	}, 300)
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
	uni.showLoading({ title: '加载中...' })
	setTimeout(() => {
		uni.hideLoading()
		uni.switchTab({
			url: '/pages/monitor/monitor',
			fail: () => {
				uni.showToast({ title: '页面跳转失败', icon: 'error' })
			}
		})
	}, 300)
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

const showUploadModal = () => {
    showUpload.value = true
    // 重置表单
    uploadForm.value = {
        title: '',
        description: '',
        level: '',
        type: '',
        locationText: '',
        source: '',
        region: {}
    }
    formErrors.value = {}
}

const hideUploadModal = () => {
    showUpload.value = false
    uploading.value = false
}

const getCurrentLocation = async () => {
    try {
        uni.showLoading({ title: '获取位置中...' })
        
        const { position } = await locateWithFallback()
        if (position && position.lat && position.lng) {
            uploadForm.value.region = {
                coordinates: {
                    lat: position.lat,
                    lng: position.lng
                }
            }
            
            // 尝试获取地址信息
            uni.hideLoading()
            uni.showToast({
                title: '位置获取成功',
                icon: 'success'
            })
        }
    } catch (error) {
        uni.hideLoading()
        uni.showToast({
            title: '位置获取失败',
            icon: 'none'
        })
    }
}

const validateForm = () => {
    const errors = {}
    
    if (!uploadForm.value.title || uploadForm.value.title.trim() === '') {
        errors.title = '请输入预警标题'
    } else if (uploadForm.value.title.length < 2) {
        errors.title = '标题至少需要2个字符'
    }
    
    if (!uploadForm.value.description || uploadForm.value.description.trim() === '') {
        errors.description = '请输入预警描述'
    } else if (uploadForm.value.description.length < 10) {
        errors.description = '描述至少需要10个字符'
    }
    
    if (!uploadForm.value.level) {
        errors.level = '请选择预警等级'
    }
    
    if (!uploadForm.value.type) {
        errors.type = '请选择灾害类型'
    }
    
    formErrors.value = errors
    return Object.keys(errors).length === 0
}

const submitUpload = async () => {
    if (!validateForm()) {
        uni.showToast({
            title: '请完善必填信息',
            icon: 'none'
        })
        return
    }
    
    try {
        uploading.value = true
        
        // 构建提交数据
        const now = new Date()
        const expireTime = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24小时后过期
        
        const alertData = {
            title: uploadForm.value.title.trim(),
            description: uploadForm.value.description.trim(),
            level: uploadForm.value.level,
            type: uploadForm.value.type,
            source: uploadForm.value.source.trim() || '用户上报',
            status: 'active',
            effective_time: now, // 直接传递Date对象
            expire_time: expireTime, // 直接传递Date对象
            priority: calculatePriority(uploadForm.value.level),
            region: uploadForm.value.region.coordinates ? {
                ...uploadForm.value.region,
                description: uploadForm.value.locationText.trim()
            } : {
                description: uploadForm.value.locationText.trim()
            }
        }
        
        try {
            const alertObj = uniCloud.importObject('alert-service')
            const result = await alertObj.createAlert(alertData)
            
            if (result && result.code === 0) {
                uni.showToast({
                    title: '上报成功，感谢您的贡献！',
                    icon: 'success',
                    duration: 3000
                })
                
                hideUploadModal()
                
                const inserted = result.data || alertData
                const formatted = formatAlertForDisplay({
                    ...inserted,
                    create_time: inserted.create_time || Date.now()
                })
                addAlert(formatted)
                refreshAlerts().catch(() => {})
            } else {
                throw new Error(result?.message || '云对象调用失败')
            }
        } catch (cloudError) {
            throw cloudError
        }
        
    } catch (error) {
        let errorMessage = '上报失败，请稍后重试'
        if (error.message) {
            if (error.message.includes('云对象')) {
                errorMessage = '云服务连接失败，请检查网络或稍后重试'
            } else if (error.message.includes('权限')) {
                errorMessage = '权限不足，请重新登录'
            } else if (error.message.includes('参数')) {
                errorMessage = '参数错误：' + error.message
            } else {
                errorMessage = error.message
            }
        }
        
        uni.showModal({
            title: '上报失败',
            content: `错误详情：${errorMessage}\n\n请确保：\n1. 网络连接正常\n2. 云服务已部署\n3. 输入信息完整`,
            confirmText: '重试',
            cancelText: '取消',
            success: (res) => {
                if (res.confirm) {
                    setTimeout(() => submitUpload(), 1000)
                }
            }
        })
    } finally {
        uploading.value = false
    }
}

const calculatePriority = (level) => {
    const priorityMap = {
        'critical': 100,
        'high': 80,
        'medium': 60,
        'low': 40
    }
    return priorityMap[level] || 40
}

// 手动刷新预警
const handleRefreshAlerts = async () => {
	try {
		isLoadingAlerts.value = true
		uni.showLoading({ title: '刷新中...' })
		
		// 强制刷新（不使用缓存）
		const result = await alertService.forceRefreshNearbyAlerts({
			radius: currentRadius.value,
			level: currentLevel.value
		})
		
		if (result && result.list) {
			alerts.value = result.list
			
			// 更新状态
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
			
			uni.showToast({
				title: `已更新，共${result.total}条预警`,
				icon: 'success'
			})
		}
		
		status.value.updateTime = getLastUpdateTimeText()
	} catch (error) {
		console.error('刷新预警失败:', error)
	} finally {
		isLoadingAlerts.value = false
		uni.hideLoading()
	}
}

// 下拉刷新
const handlePullRefresh = () => {
	handleRefreshAlerts()
}

onMounted(() => {
	setInterval(() => {
		status.value.updateTime = new Date().toLocaleTimeString('zh-CN', {
			hour: '2-digit',
			minute: '2-digit'
		})
	}, 60000)
})
</script>

<style scoped>
.container {
	min-height: 100vh;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* 头部区域 */
.header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 24rpx 24rpx;
    color: white;
    display: flex;
    align-items: center;
    gap: 20rpx;
    justify-content: center;
}

.logo {
    width: 72rpx;
    height: 72rpx;
    background: rgba(255,255,255,0.2);
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
}

.logo.small { width: 56rpx; height: 56rpx; background: transparent; }
.logo.large { width: 88rpx; height: 88rpx; background: transparent; }

.logo-image {
	width: 100%;
	height: 100%;
	object-fit: cover;
}

.header-text { display: flex; align-items: baseline; gap: 12rpx; }
.app-title { font-size: 36rpx; font-weight: 700; }
.app-subtitle-inline { font-size: 24rpx; opacity: 0.9; }

.app-subtitle {
	font-size: 26rpx;
	opacity: 0.9;
	display: block;
}

/* 主要内容区域 */
.main-content {
    padding: 30rpx 24rpx 160rpx;
    background: #fff;
    border-radius: 28rpx 28rpx 0 0;
    margin-top: 0;
    position: relative;
    z-index: 1;
    min-height: calc(100vh - 160rpx);
}

/* 实时状态区域 */
.status-section {
    background: #f8f9fa;
    border-radius: 24rpx;
    padding: 18rpx 20rpx; /* 缩小上下内边距 */
    margin: 12rpx 0 24rpx; /* 缩小与相邻模块的间距 */
}

.status-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
    margin-bottom: 16rpx;
}

/* 仅在核心功能区使用居中头部布局 */
.features-section .status-header {
	justify-content: center;
}

.status-header-left { display: flex; align-items: center; gap: 16rpx; }

.status-title {
	font-size: 40rpx;
	font-weight: 700;
	color: #333;
}

/* 核心功能区块额外样式 */
.features-section .logo.small { width: 72rpx; height: 72rpx; }
.features-section .status-title { font-size: 44rpx; }

.status-time {
	font-size: 24rpx;
	color: #999;
}

.status-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14rpx;
}

.status-item {
	background: white;
    padding: 18rpx 14rpx;
	border-radius: 16rpx;
	text-align: center;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.status-value {
	font-size: 36rpx;
	font-weight: bold;
	margin-bottom: 8rpx;
	display: block;
}

.status-value.status-safe {
	color: #43e97b;
}

.status-value.status-warning {
	color: #fa709a;
}

.status-value.status-danger {
	color: #ff6b6b;
}

.status-value.risk-low {
	color: #43e97b;
}

.status-value.risk-medium {
	color: #fa709a;
}

.status-value.risk-high {
	color: #ff6b6b;
}

.status-label {
	font-size: 22rpx;
	color: #666;
	display: block;
}

/* 功能模块 */
.features {
    margin-bottom: 40rpx;
}
.feature-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 20rpx;
}

/* 一键求助（内嵌简版卡片） */
.inline-help { margin-top: 16rpx; background: #ffffff; border-radius: 16rpx; padding: 16rpx; box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05); }
.inline-help-options { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12rpx; }
.inline-help-option { background: #f8f9fa; border-radius: 12rpx; padding: 16rpx 12rpx; display: flex; flex-direction: column; align-items: center; gap: 8rpx; transition: transform 0.2s ease; }
.inline-help-option:active { transform: scale(0.97); }
.inline-help-icon { font-size: 36rpx; }
.inline-help-text { font-size: 22rpx; color: #555; }

.feature-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 12rpx;
}

.section-title {
	font-size: 32rpx;
	font-weight: 600;
	color: #333;
	margin-bottom: 24rpx;
	display: block;
}

.feature-item {
	background: white;
	border-radius: 20rpx;
	padding: 30rpx 24rpx;
	margin-bottom: 20rpx;
	box-shadow: 0 2rpx 16rpx rgba(0,0,0,0.05);
	display: flex;
	align-items: center;
	gap: 24rpx;
	transition: transform 0.2s ease;
}

.feature-item:active {
	transform: translateX(8rpx);
}

.feature-icon {
	width: 80rpx;
	height: 80rpx;
	border-radius: 20rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 36rpx;
	color: white;
	flex-shrink: 0;
}

.feature-icon.map {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.feature-icon.alert {
	background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
}

.feature-icon.news {
	background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.feature-icon.help {
	background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
}

.feature-content {
	flex: 1;
}

.feature-title {
	font-size: 30rpx;
	font-weight: 600;
	margin-bottom: 8rpx;
	color: #333;
	display: block;
}

.feature-desc {
	font-size: 24rpx;
	color: #666;
	display: block;
	line-height: 1.4;
}

/* 附近避险点（复用地图页样式） */
.nearby-shelters {
    background: white;
    border-radius: 20rpx;
    box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
    overflow: hidden;
    margin-bottom: 24rpx;
}
.shelter-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 24rpx;
    border-bottom: 1rpx solid #f0f0f0;
}
.shelter-right { display: flex; gap: 16rpx; align-items: center; }
.shelter-title { font-size: 30rpx; font-weight: 600; color: #333; }
.shelter-count { font-size: 22rpx; color: #666; }
.shelter-tip { font-size: 22rpx; color: #667eea; background: rgba(102,126,234,0.1); padding: 6rpx 12rpx; border-radius: 16rpx; }
.shelter-list { max-height: 350rpx; }
.shelter-item { display: flex; align-items: center; padding: 24rpx; border-bottom: 1rpx solid #f5f5f5; gap: 16rpx; transition: background-color 0.2s ease; }
.shelter-item:active { background-color: #f8f9fa; }
.shelter-item:last-child { border-bottom: none; }
.shelter-icon { font-size: 40rpx; width: 70rpx; height: 70rpx; background: #f8f9fa; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.shelter-content { flex: 1; display: flex; flex-direction: column; gap: 6rpx; }
.shelter-name { font-size: 26rpx; font-weight: 600; color: #333; }
.shelter-distance { font-size: 22rpx; color: #667eea; }
.shelter-address { font-size: 20rpx; color: #666; line-height: 1.3; }
.shelter-status { padding: 6rpx 12rpx; border-radius: 16rpx; font-size: 20rpx; }
.shelter-status.available { background: rgba(76,175,80,0.1); color: #4caf50; }
.shelter-status.full { background: rgba(244,67,54,0.1); color: #f44336; }

/* 预警信息（复用监测页样式） */
.alert-section { background: white; border-radius: 24rpx; padding: 30rpx; margin-bottom: 24rpx; box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05); }
.alert-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24rpx; }
.alert-title { font-size: 30rpx; font-weight: 600; color: #333; }
.alert-right { display: flex; align-items: center; gap: 16rpx; }
.alert-count { font-size: 22rpx; color: #666; }

/* 筛选按钮 */
.filter-btn {
    background: rgba(102, 126, 234, 0.1);
    color: #667eea;
    padding: 12rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    width: 56rpx;
    height: 56rpx;
}

.filter-btn:active {
    transform: scale(0.9);
    background: rgba(102, 126, 234, 0.2);
}

.filter-icon {
    font-size: 28rpx;
}

/* 刷新按钮 */
.refresh-btn {
    background: rgba(102, 126, 234, 0.1);
    color: #667eea;
    padding: 12rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s ease;
    width: 56rpx;
    height: 56rpx;
}

.refresh-btn:active {
    transform: rotate(180deg);
    background: rgba(102, 126, 234, 0.2);
}

.refresh-icon {
    font-size: 28rpx;
}

/* 筛选标签 */
.filter-tags {
    display: flex;
    gap: 12rpx;
    margin-bottom: 16rpx;
    flex-wrap: wrap;
}

.filter-tag {
    background: rgba(102, 126, 234, 0.1);
    color: #667eea;
    padding: 8rpx 16rpx;
    border-radius: 20rpx;
    font-size: 22rpx;
    display: flex;
    align-items: center;
    gap: 8rpx;
}

.filter-tag.reset-all {
    background: rgba(255, 107, 107, 0.1);
    color: #ff6b6b;
}

.tag-close {
    font-size: 20rpx;
    font-weight: bold;
    cursor: pointer;
}

/* 加载状态 */
.loading-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80rpx 0;
    gap: 20rpx;
}

.loading-spinner {
    width: 60rpx;
    height: 60rpx;
    border: 4rpx solid rgba(102, 126, 234, 0.2);
    border-top-color: #667eea;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

.loading-text {
    font-size: 24rpx;
    color: #999;
}

/* 空状态 */
.empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80rpx 40rpx;
    text-align: center;
}

.empty-icon {
    font-size: 80rpx;
    margin-bottom: 20rpx;
}

.empty-title {
    font-size: 28rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 12rpx;
}

.empty-desc {
    font-size: 24rpx;
    color: #999;
    margin-bottom: 30rpx;
    line-height: 1.5;
}

.empty-actions {
    display: flex;
    gap: 16rpx;
}

.empty-btn {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 16rpx 32rpx;
    border-radius: 24rpx;
    font-size: 24rpx;
    transition: transform 0.2s ease;
}

.empty-btn.secondary {
    background: rgba(102, 126, 234, 0.1);
    color: #667eea;
}

.empty-btn:active {
    transform: scale(0.95);
}

/* 上报按钮 */
.upload-btn {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 12rpx 16rpx;
    border-radius: 20rpx;
    display: flex;
    align-items: center;
    gap: 8rpx;
    transition: transform 0.2s ease;
    box-shadow: 0 2rpx 8rpx rgba(102, 126, 234, 0.3);
}

.upload-btn:active {
    transform: scale(0.95);
}

.upload-icon {
    font-size: 24rpx;
}

.upload-text {
    font-size: 22rpx;
    font-weight: 600;
}
.alert-list { max-height: 500rpx; }
.alert-item { display: flex; align-items: center; padding: 20rpx; border-radius: 16rpx; margin-bottom: 16rpx; gap: 16rpx; transition: transform 0.2s ease; }
.alert-item:active { transform: scale(0.98); }
.alert-item.critical { background: rgba(211,47,47,0.15); border-left: 4rpx solid #d32f2f; }
.alert-item.high { background: rgba(244,67,54,0.1); border-left: 4rpx solid #f44336; }
.alert-item.medium { background: rgba(255,152,0,0.1); border-left: 4rpx solid #ff9800; }
.alert-item.low { background: rgba(76,175,80,0.1); border-left: 4rpx solid #4caf50; }
.alert-icon { font-size: 36rpx; width: 56rpx; height: 56rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.alert-content { flex: 1; display: flex; flex-direction: column; gap: 6rpx; }
.alert-desc { font-size: 22rpx; color: #666; line-height: 1.3; }
.alert-meta { display: flex; align-items: center; gap: 12rpx; flex-wrap: wrap; }
.alert-distance { font-size: 20rpx; color: #667eea; background: rgba(102,126,234,0.1); padding: 4rpx 10rpx; border-radius: 10rpx; font-weight: 500; }
.alert-time { font-size: 20rpx; color: #999; }
.alert-status { font-size: 20rpx; color: #667eea; background: rgba(102,126,234,0.1); padding: 6rpx 12rpx; border-radius: 16rpx; }

.feature-arrow {
	font-size: 32rpx;
	color: #ccc;
	font-weight: bold;
}

/* 用户上报预警信息弹窗 */
.upload-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    padding: 40rpx;
}

.upload-content {
    background: white;
    border-radius: 24rpx;
    width: 100%;
    max-width: 600rpx;
    max-height: 80vh;
    overflow-y: auto;
    animation: slideUp 0.3s ease;
}

@keyframes slideUp {
    from {
        transform: translateY(100rpx);
        opacity: 0;
    }
    to {
        transform: translateY(0);
        opacity: 1;
    }
}

.upload-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx 30rpx 20rpx;
    border-bottom: 1rpx solid #f0f0f0;
}

.upload-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
}

.upload-close {
    font-size: 32rpx;
    color: #999;
    padding: 10rpx;
    line-height: 1;
}

.upload-form {
    padding: 30rpx;
}

.form-item {
    margin-bottom: 32rpx;
}

.form-label {
    display: block;
    font-size: 26rpx;
    color: #333;
    margin-bottom: 12rpx;
    font-weight: 500;
}

.form-input {
    width: 100%;
    padding: 16rpx 20rpx;
    border: 1rpx solid #e0e0e0;
    border-radius: 12rpx;
    font-size: 26rpx;
    background: #f8f9fa;
}

.form-input:focus {
    border-color: #667eea;
    background: white;
}

.form-textarea {
    width: 100%;
    padding: 16rpx 20rpx;
    border: 1rpx solid #e0e0e0;
    border-radius: 12rpx;
    font-size: 26rpx;
    background: #f8f9fa;
    min-height: 120rpx;
    resize: none;
}

.form-textarea:focus {
    border-color: #667eea;
    background: white;
}

.form-radio-group {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16rpx;
}

.form-radio {
    padding: 16rpx 20rpx;
    border: 1rpx solid #e0e0e0;
    border-radius: 12rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f8f9fa;
    transition: all 0.2s ease;
}

.form-radio.active {
    border-color: #667eea;
    background: rgba(102, 126, 234, 0.1);
}

.radio-text {
    font-size: 24rpx;
    color: #333;
}

.radio-icon {
    font-size: 24rpx;
}

.location-input {
    display: flex;
    gap: 16rpx;
    align-items: center;
}

.location-text {
    flex: 1;
}

.location-btn {
    background: #667eea;
    color: white;
    padding: 16rpx 20rpx;
    border-radius: 12rpx;
    display: flex;
    align-items: center;
    gap: 8rpx;
    flex-shrink: 0;
}

.location-icon {
    font-size: 24rpx;
}

.location-label {
    font-size: 22rpx;
}

.form-error {
    display: block;
    color: #ff6b6b;
    font-size: 22rpx;
    margin-top: 8rpx;
}

.upload-actions {
    display: flex;
    gap: 20rpx;
    padding: 20rpx 30rpx 30rpx;
    border-top: 1rpx solid #f0f0f0;
}

.action-btn {
    flex: 1;
    text-align: center;
    padding: 20rpx;
    border-radius: 16rpx;
    font-size: 28rpx;
    font-weight: 600;
    transition: all 0.2s ease;
}

.action-btn.cancel {
    background: #f8f9fa;
    color: #666;
    border: 1rpx solid #e0e0e0;
}

.action-btn.cancel:active {
    background: #f0f0f0;
}

.action-btn.confirm {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
}

.action-btn.confirm:active {
    transform: scale(0.98);
}

.action-btn.loading {
    opacity: 0.7;
    pointer-events: none;
}

/* 筛选弹窗 */
.filter-modal {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: flex-end;
    z-index: 9998;
}

.filter-content {
    background: white;
    border-radius: 24rpx 24rpx 0 0;
    width: 100%;
    animation: slideUpModal 0.3s ease;
}

@keyframes slideUpModal {
    from {
        transform: translateY(100%);
    }
    to {
        transform: translateY(0);
    }
}

.filter-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx;
    border-bottom: 1rpx solid #f0f0f0;
}

.filter-title {
    font-size: 32rpx;
    font-weight: 600;
    color: #333;
}

.filter-close {
    font-size: 32rpx;
    color: #999;
    padding: 10rpx;
    line-height: 1;
}

.filter-body {
    padding: 30rpx;
    max-height: 60vh;
    overflow-y: auto;
}

.filter-section {
    margin-bottom: 40rpx;
}

.filter-section:last-child {
    margin-bottom: 0;
}

.filter-label {
    display: block;
    font-size: 26rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 20rpx;
}

.filter-options {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16rpx;
}

.filter-option {
    background: #f8f9fa;
    border: 2rpx solid transparent;
    border-radius: 12rpx;
    padding: 20rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;
    transition: all 0.2s ease;
}

.filter-option.active {
    background: rgba(102, 126, 234, 0.1);
    border-color: #667eea;
}

.filter-option text {
    font-size: 26rpx;
    color: #333;
}

.option-icon {
    font-size: 24rpx;
    color: #667eea;
    font-weight: bold;
}

.filter-footer {
    display: flex;
    gap: 20rpx;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    border-top: 1rpx solid #f0f0f0;
}

.filter-action-btn {
    flex: 1;
    text-align: center;
    padding: 24rpx;
    border-radius: 16rpx;
    font-size: 28rpx;
    font-weight: 600;
    transition: all 0.2s ease;
}

.filter-action-btn.reset {
    background: #f8f9fa;
    color: #666;
}

.filter-action-btn.reset:active {
    background: #f0f0f0;
}

.filter-action-btn.confirm {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
}

.filter-action-btn.confirm:active {
    transform: scale(0.98);
}
</style>
