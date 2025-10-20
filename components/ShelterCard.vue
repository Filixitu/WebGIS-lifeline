<template>
    <view class="nearby-shelters" :class="{ 'full-height': fullHeight }">
        <view class="shelter-header">
            <text class="shelter-title">附近避险点</text>
            <view class="shelter-right">
                <text v-if="showTip" class="shelter-tip">点击避险点查看路线</text>
                <text v-if="showCacheTip" class="cache-tip">📦 缓存</text>
                <text class="shelter-count">{{ shelters.length }}个</text>
                <!-- 刷新按钮 -->
                <view class="refresh-btn" @click="handleRefresh" :class="{ loading: refreshing }">
                    <text class="refresh-icon">{{ refreshing ? '⟳' : '🔄' }}</text>
                    <text class="refresh-text">{{ refreshing ? '刷新中' : '刷新' }}</text>
                </view>
            </view>
        </view>
        <scroll-view class="shelter-list" :class="{ 'full-height-list': fullHeight }" scroll-y>
            <view
                class="shelter-item"
                v-for="(shelter, index) in shelters"
                :key="index"
                @click="handleShelterClick(shelter)"
            >
                <view class="shelter-icon">🏠</view>
                <view class="shelter-content">
                    <text class="shelter-name">{{ shelter.name }}</text>
                    <text class="shelter-distance">{{ shelter.distance }}</text>
                    <text class="shelter-address">{{ shelter.address }}</text>
                </view>
                <view class="shelter-status" :class="shelter.status">
                    <text>{{ shelter.statusText }}</text>
                </view>
            </view>
            <!-- 空状态 -->
            <view v-if="!shelters.length" class="empty-state">
                <text class="empty-icon">🏠</text>
                <text class="empty-text">暂无避险点信息</text>
                <text class="empty-hint">点击刷新获取附近避险点</text>
            </view>
        </scroll-view>
    </view>
</template>

<script setup>
import { ref } from 'vue'
import { shelters, replaceShelters } from '@/services/sharedData.js'
import { locateWithFallback, queryNearbyShelters } from '@/services/location.js'

// Props
const props = defineProps({
    showTip: {
        type: Boolean,
        default: false
    },
    fullHeight: {
        type: Boolean,
        default: false
    }
})

// Emits
const emit = defineEmits(['shelter-click'])

// 响应式数据
const refreshing = ref(false)
const showCacheTip = ref(false) // 是否显示缓存提示

// 距离格式化（与页面保持一致）
const formatDistance = (distance) => {
    if (!distance || typeof distance !== 'number' || distance <= 0) return '—'
    if (distance < 1000) return `${Math.round(distance)}米`
    const km = distance / 1000
    const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10
    return `${value}公里`
}

// 处理避险点点击
const handleShelterClick = (shelter) => {
    emit('shelter-click', shelter)
}

// 手动刷新避险点信息（优化版本）
const handleRefresh = async () => {
    if (refreshing.value) return
    
    try {
        refreshing.value = true
        uni.showLoading({ title: '正在查询避险点...' })
        
        // 获取当前位置
        const { position } = await locateWithFallback()
        
        if (position && typeof position.lat === 'number' && typeof position.lng === 'number') {
            try {
                // 查询附近避险点（支持缓存）
                const startTime = Date.now()
                const nearby = await queryNearbyShelters({ 
                    lat: position.lat, 
                    lng: position.lng,
                    forceRefresh: false // 允许使用缓存
                })
                const queryTime = Date.now() - startTime
                
                // 如果查询时间很短（<100ms），很可能使用了缓存
                showCacheTip.value = queryTime < 100
                
                // 转换为卡片需要的格式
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
                
                // 更友好的提示信息
                if (listForCard.length > 0) {
                    uni.showToast({
                        title: `发现${listForCard.length}个避险点`,
                        icon: 'success',
                        duration: 1500
                    })
                } else {
                    uni.showToast({
                        title: '附近暂无避险点',
                        icon: 'none',
                        duration: 2000
                    })
                }
            } catch (e) {
                const errorMsg = e.message || '查询失败'
                let userMsg = '查询避险点失败'
                
                if (errorMsg.includes('请求过于频繁')) {
                    userMsg = errorMsg // 直接显示节流信息
                } else if (errorMsg.includes('请求量已达到上限') || errorMsg.includes('配额')) {
                    userMsg = '服务繁忙，请稍后再试'
                } else if (errorMsg.includes('网络')) {
                    userMsg = '网络连接失败，请检查网络'
                } else if (errorMsg.includes('超时')) {
                    userMsg = '请求超时，请重试'
                }
                
                uni.showToast({
                    title: userMsg,
                    icon: 'none',
                    duration: 2500
                })
            }
        } else {
            uni.showToast({
                title: '定位失败，请检查位置权限',
                icon: 'none',
                duration: 2000
            })
        }
    } catch (e) {
        const errorMsg = e.message || '定位失败'
        let userMsg = '定位失败'
        
        if (errorMsg.includes('权限')) {
            userMsg = '请授予位置权限'
        } else if (errorMsg.includes('超时')) {
            userMsg = '定位超时，请重试'
        } else if (errorMsg.includes('网络')) {
            userMsg = '网络连接失败'
        }
        
        uni.showToast({
            title: userMsg,
            icon: 'none',
            duration: 2000
        })
    } finally {
        uni.hideLoading()
        refreshing.value = false
    }
}

defineExpose({ handleRefresh })
</script>

<style scoped>
/* 附近避险点 */
.nearby-shelters {
    background: white;
    border-radius: 20rpx;
    box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
    overflow: hidden;
    margin-bottom: 24rpx;
}

.nearby-shelters.full-height {
    flex: 1;
    display: flex;
    flex-direction: column;
    margin-bottom: 0;
    border-radius: 12px;
    min-height: 0;
}

.shelter-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16rpx 20rpx;
    border-bottom: 2rpx solid #f0f0f0;
    flex-shrink: 0;
}

.shelter-right { 
    display: flex; 
    gap: 12rpx; 
    align-items: center;
    flex-wrap: wrap;
}

.shelter-title { 
    font-size: 28rpx; 
    font-weight: 600; 
    color: #333; 
}

.shelter-count { 
    font-size: 20rpx; 
    color: #999;
    background: #f5f5f5;
    padding: 4rpx 10rpx;
    border-radius: 10rpx;
}

.shelter-tip { 
    font-size: 20rpx; 
    color: #667eea; 
    background: rgba(102,126,234,0.1); 
    padding: 4rpx 10rpx; 
    border-radius: 12rpx; 
}

.cache-tip {
    font-size: 20rpx;
    color: #52c41a;
    background: rgba(82,196,26,0.1);
    padding: 4rpx 10rpx;
    border-radius: 12rpx;
    animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
    from { opacity: 0; transform: scale(0.9); }
    to { opacity: 1; transform: scale(1); }
}

/* 刷新按钮 */
.refresh-btn {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 8rpx 12rpx;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    gap: 6rpx;
    transition: transform 0.2s ease;
    box-shadow: 0 2rpx 8rpx rgba(102, 126, 234, 0.3);
    cursor: pointer;
}

.refresh-btn:active {
    transform: scale(0.95);
}

.refresh-btn.loading {
    opacity: 0.7;
    pointer-events: none;
}

.refresh-btn.loading .refresh-icon {
    animation: spin 1s linear infinite;
}

@keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

.refresh-icon {
    font-size: 20rpx;
}

.refresh-text {
    font-size: 20rpx;
    font-weight: 500;
}

.shelter-list { 
    max-height: 450rpx; 
}

.shelter-list.full-height-list {
    flex: 1;
    max-height: none;
    min-height: 0;
    height: 100%;
}

.shelter-item { 
    display: flex; 
    align-items: center; 
    padding: 16rpx 20rpx; 
    border-bottom: 1rpx solid #f5f5f5; 
    gap: 12rpx; 
    transition: background-color 0.2s ease, transform 0.2s ease;
    cursor: pointer;
}

.shelter-item:hover { 
    background-color: rgba(102, 126, 234, 0.05);
    transform: translateX(4rpx);
}

.shelter-item:active { 
    background-color: #f8f9fa; 
}

.shelter-item:last-child { 
    border-bottom: none; 
}

.shelter-icon { 
    font-size: 32rpx; 
    width: 56rpx; 
    height: 56rpx; 
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border-radius: 12rpx; 
    display: flex; 
    align-items: center; 
    justify-content: center; 
    flex-shrink: 0; 
}

.shelter-content { 
    flex: 1; 
    display: flex; 
    flex-direction: column; 
    gap: 4rpx;
    min-width: 0;
}

.shelter-name { 
    font-size: 24rpx; 
    font-weight: 600; 
    color: #333;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.shelter-distance { 
    font-size: 20rpx; 
    color: #667eea;
    font-weight: 500;
}

.shelter-address { 
    font-size: 18rpx; 
    color: #666; 
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.shelter-status { 
    padding: 4rpx 10rpx; 
    border-radius: 12rpx; 
    font-size: 18rpx;
    flex-shrink: 0;
}

.shelter-status.available,
.shelter-status.open { 
    background: rgba(76,175,80,0.1); 
    color: #4caf50; 
}

.shelter-status.full { 
    background: rgba(244,67,54,0.1); 
    color: #f44336; 
}

/* 空状态 */
.empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60rpx 20rpx;
    text-align: center;
}

.empty-icon {
    font-size: 80rpx;
    opacity: 0.3;
    margin-bottom: 16rpx;
}

.empty-text {
    font-size: 26rpx;
    color: #666;
    margin-bottom: 8rpx;
}

.empty-hint {
    font-size: 22rpx;
    color: #999;
}
</style>