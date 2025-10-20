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
									<view class="action-btn upload" @click="showUploadModal">
										<text class="btn-icon">📤</text>
										<text class="btn-text">上报</text>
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

		<!-- 用户上报预警信息弹窗 -->
		<view v-if="showUpload" class="modal-overlay" @click="hideUploadModal">
			<view class="modal-content large" @click.stop>
				<view class="modal-header">
					<text class="modal-title">上报预警信息</text>
					<text class="modal-close" @click="hideUploadModal">✕</text>
				</view>
				
				<view class="modal-body">
					<view class="form-item">
						<text class="form-label">预警标题 *</text>
						<input class="form-input" v-model="uploadForm.title" placeholder="请输入预警标题" maxlength="50" />
						<text v-if="formErrors.title" class="form-error">{{ formErrors.title }}</text>
					</view>
					
					<view class="form-item">
						<text class="form-label">预警描述 *</text>
						<textarea class="form-textarea" v-model="uploadForm.description" placeholder="请详细描述预警情况" maxlength="500"></textarea>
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
				
				<view class="modal-footer">
					<view class="modal-btn cancel" @click="hideUploadModal">取消</view>
					<view class="modal-btn confirm" @click="submitUpload" :class="{ loading: uploading }">
						<text v-if="uploading">上传中...</text>
						<text v-else>提交</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import WebNavBar from '@/components/WebNavBar.vue'
import WebSidebar from '@/components/WebSidebar.vue'
import { shelters, alerts, replaceShelters, refreshAlerts, loading, alertStats, getLastUpdateTimeText, setSelectedShelter, addAlert, formatAlertForDisplay } from '@/services/sharedData.js'
import { locateWithFallback, queryNearbyShelters } from '@/services/location.js'
import alertService from '@/services/alertService.js'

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
const refreshAlertsData = async () => {
  try {
    isLoadingAlerts.value = true
    const result = await alertService.getNearbyAlerts({
      radius: currentRadius.value,
      level: currentLevel.value,
      useCache: true
    })
    
    if (result && result.list) {
      alerts.value = result.list
      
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
	await refreshAlertsData()
	setInterval(() => {
		status.value.updateTime = new Date().toLocaleTimeString('zh-CN', {
			hour: '2-digit',
			minute: '2-digit'
		})
	}, 60000)
})

onShow(async () => {
	await refreshAlertsData()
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

const showUploadModal = () => {
    showUpload.value = true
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
            uni.hideLoading()
            uni.showToast({ title: '位置获取成功', icon: 'success' })
        }
    } catch (error) {
        uni.hideLoading()
        uni.showToast({ title: '位置获取失败', icon: 'none' })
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
        uni.showToast({ title: '请完善必填信息', icon: 'none' })
        return
    }
    
    try {
        uploading.value = true
        const now = new Date()
        const expireTime = new Date(Date.now() + 24 * 60 * 60 * 1000)
        
        const alertData = {
            title: uploadForm.value.title.trim(),
            description: uploadForm.value.description.trim(),
            level: uploadForm.value.level,
            type: uploadForm.value.type,
            source: uploadForm.value.source.trim() || '用户上报',
            status: 'active',
            effective_time: now,
            expire_time: expireTime,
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
                uni.showToast({ title: '上报成功，感谢您的贡献！', icon: 'success', duration: 3000 })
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

const handleRefreshAlerts = async () => {
	try {
		isLoadingAlerts.value = true
		uni.showLoading({ title: '刷新中...' })
		
		const result = await alertService.forceRefreshNearbyAlerts({
			radius: currentRadius.value,
			level: currentLevel.value
		})
		
		if (result && result.list) {
			alerts.value = result.list
			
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
	background: #f5f7fa;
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
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
	border-radius: 16px;
	padding: 20px;
	box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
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
	background: rgba(255, 255, 255, 0.15);
	border-radius: 12px;
	backdrop-filter: blur(10px);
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

.status-value-compact.status-safe { color: #43e97b; }
.status-value-compact.status-warning { color: #fa709a; }
.status-value-compact.status-danger { color: #ff6b6b; }
.status-value-compact.risk-low { color: #43e97b; }
.status-value-compact.risk-medium { color: #fa709a; }
.status-value-compact.risk-high { color: #ff6b6b; }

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
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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

.action-btn.upload {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
}

.action-btn.upload:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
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
	background: rgba(102, 126, 234, 0.1);
	color: #667eea;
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
	background: rgba(102, 126, 234, 0.15);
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
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
	padding: 10px 24px;
	border-radius: 20px;
	font-size: 14px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.empty-btn:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.empty-btn.secondary {
	background: rgba(102, 126, 234, 0.1);
	color: #667eea;
}

.empty-btn.secondary:hover {
	background: rgba(102, 126, 234, 0.15);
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

/* 避险点项特定样式 */
.shelter-item {
	border-left: 4px solid #667eea;
}

.shelter-item:hover {
	background: rgba(102, 126, 234, 0.1);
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
	color: #667eea;
	background: rgba(102, 126, 234, 0.1);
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
	color: #4caf50;
	background: rgba(76, 175, 80, 0.1);
}

.meta-status.full {
	color: #f44336;
	background: rgba(244, 67, 54, 0.1);
}

/* 列表项状态 */
.item-status {
	font-size: 12px;
	color: #667eea;
	background: rgba(102, 126, 234, 0.1);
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
	background: rgba(102, 126, 234, 0.1);
	border-color: #667eea;
}

.option-icon {
	font-size: 16px;
	color: #667eea;
	font-weight: bold;
}

/* 表单 */
.form-item {
	margin-bottom: 20px;
}

.form-label {
	display: block;
	font-size: 14px;
	color: #333;
	margin-bottom: 10px;
	font-weight: 500;
}

.form-input {
	width: 100%;
	padding: 12px 16px;
	border: 1px solid #e0e0e0;
	border-radius: 10px;
	font-size: 14px;
	background: #f8f9fa;
	transition: all 0.3s ease;
}

.form-input:focus {
	border-color: #667eea;
	background: white;
	outline: none;
}

.form-textarea {
	width: 100%;
	padding: 12px 16px;
	border: 1px solid #e0e0e0;
	border-radius: 10px;
	font-size: 14px;
	background: #f8f9fa;
	min-height: 100px;
	resize: vertical;
	transition: all 0.3s ease;
}

.form-textarea:focus {
	border-color: #667eea;
	background: white;
	outline: none;
}

.form-radio-group {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 10px;
}

.form-radio {
	padding: 12px 16px;
	border: 1px solid #e0e0e0;
	border-radius: 10px;
	display: flex;
	justify-content: space-between;
	align-items: center;
	background: #f8f9fa;
	cursor: pointer;
	transition: all 0.3s ease;
}

.form-radio:hover {
	background: #e9ecef;
}

.form-radio.active {
	border-color: #667eea;
	background: rgba(102, 126, 234, 0.1);
}

.radio-text {
	font-size: 14px;
	color: #333;
}

.radio-icon {
	font-size: 16px;
}

.location-input {
	display: flex;
	gap: 10px;
	align-items: center;
}

.location-text {
	flex: 1;
}

.location-btn {
	background: #667eea;
	color: white;
	padding: 12px 16px;
	border-radius: 10px;
	display: flex;
	align-items: center;
	gap: 6px;
	flex-shrink: 0;
	cursor: pointer;
	transition: all 0.3s ease;
}

.location-btn:hover {
	background: #5568d3;
}

.location-icon {
	font-size: 16px;
}

.location-label {
	font-size: 14px;
	font-weight: 500;
}

.form-error {
	display: block;
	color: #ff6b6b;
	font-size: 12px;
	margin-top: 6px;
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
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
}

.modal-btn.confirm:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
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

