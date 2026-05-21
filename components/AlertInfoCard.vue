<template>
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
        <view v-if="showReportButton" class="action-btn report" @click="$emit('report')">
          <text class="btn-icon">{{ reportIcon }}</text>
          <text class="btn-text">{{ reportText }}</text>
        </view>
      </view>
    </view>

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

    <view class="card-content">
      <view class="loading-state" v-if="isLoadingAlerts">
        <view class="loading-spinner"></view>
        <text class="loading-text">正在获取预警信息...</text>
      </view>

      <view class="empty-state" v-else-if="filteredAlerts.length === 0">
        <view class="empty-icon">🎉</view>
        <text class="empty-title">暂无预警信息</text>
        <text class="empty-desc">您附近{{ currentRadius/1000 }}km范围内暂时没有预警</text>
        <view class="empty-actions">
          <view class="empty-btn" @click="expandSearchRadius">扩大搜索范围</view>
          <view class="empty-btn secondary" @click="handleRefreshAlerts">刷新重试</view>
        </view>
      </view>

      <view class="content-list" v-if="!isLoadingAlerts && filteredAlerts.length > 0">
        <view class="list-item alert-item" v-for="(alert, index) in filteredAlerts" :key="index" :class="alert.level" @click="handleAlertClick(alert)">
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
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { alerts, replaceAlerts } from '@/services/sharedData.js'
import alertService from '@/services/alertService.js'

defineProps({
  showReportButton: { type: Boolean, default: true },
  reportText: { type: String, default: '上报' },
  reportIcon: { type: String, default: '📤' }
})

const emit = defineEmits(['report', 'alert-click'])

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
  let result = alerts.value || []
  if (currentLevel.value) {
    result = result.filter(alert => alert.level === currentLevel.value)
  }
  return result
})

const hasActiveFilters = computed(() => currentRadius.value !== 50000 || currentLevel.value !== '')

const getLevelText = (level) => {
  const option = levelOptions.find(opt => opt.value === level)
  return option ? option.label : level
}

const selectRadius = (value) => { currentRadius.value = value }
const selectLevel = (value) => { currentLevel.value = value }

const applyFilters = async () => {
  showFilterModal.value = false
  await handleRefreshAlerts()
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
  await handleRefreshAlerts()
}

const expandSearchRadius = async () => {
  const currentIndex = radiusOptions.findIndex(opt => opt.value === currentRadius.value)
  if (currentIndex < radiusOptions.length - 1) {
    currentRadius.value = radiusOptions[currentIndex + 1].value
    await applyFilters()
  }
}

const handleRefreshAlerts = async () => {
  try {
    isLoadingAlerts.value = true
    const result = await alertService.getNearbyAlerts({
      radius: currentRadius.value,
      level: currentLevel.value,
      useCache: false,
      limit: 50
    })
    const formatted = (result?.list || []).map(item => alertService.formatAlertForDisplay(item))
    replaceAlerts(formatted)
  } catch (e) {
    console.error('刷新预警失败:', e)
  } finally {
    isLoadingAlerts.value = false
  }
}

const handleAlertClick = (alert) => emit('alert-click', alert)

onMounted(async () => {
  if (!Array.isArray(alerts.value) || alerts.value.length === 0) {
    await handleRefreshAlerts()
  }
})
</script>

<style scoped>
.card-content { max-height: 420px; overflow-y: auto; }
</style>