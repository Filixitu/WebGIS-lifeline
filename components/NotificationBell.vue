<template>
  <view class="notification-wrapper">
    <!-- 铃铛按钮 -->
    <view class="bell-btn" @click="togglePanel" :class="{ 'has-unread': unreadCount > 0 }">
      <text class="bell-icon">🔔</text>
      <view v-if="unreadCount > 0" class="unread-badge">
        <text class="badge-text">{{ unreadCount > 99 ? '99+' : unreadCount }}</text>
      </view>
    </view>

    <!-- 遮罩（点击关闭面板） -->
    <view v-if="showPanel" class="panel-mask" @click="togglePanel"></view>

    <!-- 通知面板 -->
    <view v-if="showPanel" class="notification-panel" @click.stop>
      <view class="panel-header">
        <text class="panel-title">消息通知</text>
        <view class="panel-actions">
          <view class="action-link" @click="doMarkAllRead" v-if="unreadCount > 0">
            <text class="link-text">全部已读</text>
          </view>
          <view class="action-link danger" @click="confirmClear" v-if="notifList.length > 0">
            <text class="link-text">清空</text>
          </view>
          <view class="panel-close" @click="togglePanel"><text>✕</text></view>
        </view>
      </view>

      <scroll-view class="notification-list" scroll-y>
        <view v-if="notifList.length === 0" class="empty-notif">
          <text class="empty-icon">🔕</text>
          <text class="empty-text">暂无消息通知</text>
          <text class="empty-sub">您的附近目前安全</text>
        </view>
        <view
          v-for="notif in notifList"
          :key="notif.id"
          class="notif-item"
          :class="[notif.dangerLevel, { unread: !notif.read }]"
          @click="handleNotifClick(notif)"
        >
          <view class="notif-left">
            <view class="level-dot" :class="notif.dangerLevel"></view>
          </view>
          <view class="notif-body">
            <view class="notif-top">
              <text class="notif-title">{{ notif.title }}</text>
              <text class="notif-time">{{ notif.timeText }}</text>
            </view>
            <text class="notif-desc">{{ notif.desc }}</text>
            <view class="notif-tags">
              <text class="notif-tag level-tag" :class="notif.dangerLevel">{{ notif.levelText }}</text>
              <text class="notif-tag dist-tag">{{ notif.distText }}</text>
            </view>
            <view v-if="notif.nearestShelter" class="notif-nav-btn" @click.stop="navToShelter(notif)">
              <text class="nav-btn-icon">🧭</text>
              <text class="nav-btn-text">导航至最近避险点</text>
            </view>
          </view>
          <view v-if="!notif.read" class="unread-dot"></view>
        </view>
      </scroll-view>

      <view class="panel-footer">
        <text class="footer-tip">📍 仅显示10km内的灾害通知</text>
      </view>
    </view>

    <!-- 危险弹窗 -->
    <view v-if="showDangerPopup && currentDangerAlert" class="danger-popup-overlay">
      <view class="danger-popup" :class="currentDangerAlert.dangerLevel">
        <view class="popup-header" :style="{ background: levelConfig[currentDangerAlert.dangerLevel]?.headerBg }">
          <text class="popup-header-icon">{{ levelConfig[currentDangerAlert.dangerLevel]?.icon }}</text>
          <view class="popup-header-text">
            <text class="popup-title">{{ levelConfig[currentDangerAlert.dangerLevel]?.text }}预警！</text>
            <text class="popup-subtitle">{{ currentDangerAlert.distText }}范围内发现灾害点</text>
          </view>
          <view class="popup-close" @click="closeDangerPopup"><text>✕</text></view>
        </view>
        <view class="popup-body">
          <view class="popup-info-row">
            <text class="popup-label">灾害名称</text>
            <text class="popup-value">{{ currentDangerAlert.alert?.title }}</text>
          </view>
          <view class="popup-info-row">
            <text class="popup-label">灾害描述</text>
            <text class="popup-value desc">{{ currentDangerAlert.alert?.description }}</text>
          </view>
          <view class="popup-info-row">
            <text class="popup-label">距您位置</text>
            <text class="popup-value highlight" :class="currentDangerAlert.dangerLevel">{{ currentDangerAlert.distText }}</text>
          </view>
          <view class="popup-info-row" v-if="currentDangerAlert.nearestShelter">
            <text class="popup-label">最近避险点</text>
            <text class="popup-value">{{ currentDangerAlert.nearestShelter?.name }}</text>
          </view>
          <view v-if="dangerQueueList.length > 1" class="popup-pager">
            <text class="pager-text">{{ dangerQueueIndex + 1 }} / {{ dangerQueueList.length }}</text>
            <view class="pager-dots">
              <view v-for="(_, i) in dangerQueueList" :key="i" class="pager-dot" :class="{ active: i === dangerQueueIndex }"></view>
            </view>
          </view>
        </view>
        <view class="popup-footer">
          <view class="popup-btn secondary" @click="dismissAndNext">
            <text>{{ dangerQueueIndex < dangerQueueList.length - 1 ? '下一条' : '知道了' }}</text>
          </view>
          <view v-if="currentDangerAlert.nearestShelter" class="popup-btn primary" @click="navToShelterFromPopup">
            <text>🧭 导航至避险点</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  notifications,
  unreadCount,
  LEVEL_CONFIG,
  loadNotifications,
  markAsRead,
  markAllAsRead,
  clearAllNotifications
} from '@/services/notificationService.js'

const emit = defineEmits(['navigate-to-shelter'])

const showPanel = ref(false)
const showDangerPopup = ref(false)
const dangerQueueList = ref([])
const dangerQueueIndex = ref(0)
const levelConfig = LEVEL_CONFIG

const currentDangerAlert = computed(() => dangerQueueList.value[dangerQueueIndex.value] || null)

function formatNotifTime(ts) {
  if (!ts) return ''
  const date = new Date(ts)
  const now = new Date()
  const diff = now - date
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return date.toLocaleDateString('zh-CN')
}

const notifList = computed(() =>
  notifications.value.map(n => ({ ...n, timeText: formatNotifTime(n.timestamp) }))
)

function togglePanel() { showPanel.value = !showPanel.value }

function handleNotifClick(notif) {
  markAsRead(notif.id)
  if (notif.nearestShelter) {
    emit('navigate-to-shelter', notif.nearestShelter)
    showPanel.value = false
  }
}

function navToShelter(notif) {
  markAsRead(notif.id)
  emit('navigate-to-shelter', notif.nearestShelter)
  showPanel.value = false
}

function navToShelterFromPopup() {
  if (currentDangerAlert.value?.nearestShelter) {
    emit('navigate-to-shelter', currentDangerAlert.value.nearestShelter)
    closeDangerPopup()
  }
}

function doMarkAllRead() { markAllAsRead() }

function confirmClear() {
  uni.showModal({
    title: '确认清空',
    content: '是否清空所有通知历史？',
    success: (res) => { if (res.confirm) clearAllNotifications() }
  })
}

function closeDangerPopup() {
  showDangerPopup.value = false
  dangerQueueList.value = []
  dangerQueueIndex.value = 0
}

function dismissAndNext() {
  if (dangerQueueIndex.value < dangerQueueList.value.length - 1) {
    dangerQueueIndex.value++
  } else {
    closeDangerPopup()
  }
}

function showDangerAlerts(alertList) {
  if (!alertList?.length) return
  dangerQueueList.value = alertList
  dangerQueueIndex.value = 0
  showDangerPopup.value = true
}

defineExpose({ showDangerAlerts })

onMounted(() => { loadNotifications() })
</script>

<style scoped>
.notification-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.bell-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #dcecff;
  cursor: pointer;
  transition: all 0.3s ease;
  user-select: none;
  flex-shrink: 0;
}
.bell-btn:hover { background: #cfe4ff; transform: translateY(-2px); }
.bell-btn.has-unread { background: #ffeaea; animation: bell-ring 2.5s ease infinite; }
@keyframes bell-ring {
  0%, 100% { transform: rotate(0deg); }
  5%, 15% { transform: rotate(-10deg); }
  10%, 20% { transform: rotate(10deg); }
  25% { transform: rotate(0deg); }
}
.bell-icon { font-size: 20px; line-height: 1; }
.unread-badge {
  position: absolute; top: -4px; right: -4px;
  min-width: 18px; height: 18px;
  background: #d32f2f; border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  padding: 0 4px; border: 2px solid #eaf3ff;
}
.badge-text { font-size: 10px; font-weight: 700; color: #fff; line-height: 1; }

.panel-mask {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  z-index: 1100; background: transparent;
}

.notification-panel {
  position: absolute; top: calc(100% + 10px); right: 0;
  width: 360px; max-height: 520px;
  background: #fff; border-radius: 14px;
  box-shadow: 0 8px 32px rgba(74,144,226,0.22);
  border: 1px solid #dbe9fb; z-index: 1200;
  display: flex; flex-direction: column; overflow: hidden;
}

.panel-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; background: #eaf3ff;
  border-bottom: 1px solid #dbe9fb; flex-shrink: 0;
}
.panel-title { font-size: 15px; font-weight: 700; color: #1f2d3d; }
.panel-actions { display: flex; align-items: center; gap: 10px; }
.action-link .link-text { font-size: 12px; color: #4a90e2; cursor: pointer; }
.action-link.danger .link-text { color: #d32f2f; }
.panel-close { font-size: 14px; color: #5b6b7d; cursor: pointer; padding: 2px 6px; border-radius: 4px; }
.panel-close:hover { background: #dcecff; }

.notification-list { flex: 1; max-height: 400px; overflow-y: auto; }

.empty-notif { display: flex; flex-direction: column; align-items: center; padding: 40px 20px; gap: 8px; }
.empty-icon { font-size: 36px; }
.empty-text { font-size: 15px; color: #1f2d3d; font-weight: 600; }
.empty-sub { font-size: 12px; color: #5b6b7d; }

.notif-item {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 12px 16px; border-bottom: 1px solid #f0f4fa;
  cursor: pointer; transition: background 0.2s; position: relative;
}
.notif-item:hover { background: #f7faff; }
.notif-item.unread { background: #f0f7ff; }

.notif-left { display: flex; align-items: stretch; width: 4px; flex-shrink: 0; }
.level-dot { width: 4px; min-height: 40px; border-radius: 2px; flex-shrink: 0; }
.level-dot.critical { background: #d32f2f; }
.level-dot.high { background: #e64a19; }
.level-dot.medium { background: #f57c00; }
.level-dot.low { background: #388e3c; }

.notif-body { flex: 1; min-width: 0; }
.notif-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.notif-title { font-size: 13px; font-weight: 600; color: #1f2d3d; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.notif-time { font-size: 11px; color: #8fa3b1; flex-shrink: 0; white-space: nowrap; }
.notif-desc { font-size: 12px; color: #5b6b7d; line-height: 1.5; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; margin-bottom: 6px; }
.notif-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 6px; }
.notif-tag { font-size: 11px; padding: 2px 7px; border-radius: 10px; font-weight: 500; }
.level-tag.critical { background: #ffeaea; color: #d32f2f; }
.level-tag.high { background: #fff3e0; color: #e64a19; }
.level-tag.medium { background: #fffde7; color: #f57c00; }
.level-tag.low { background: #f1f8e9; color: #388e3c; }
.dist-tag { background: #eaf3ff; color: #4a90e2; }

.notif-nav-btn {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 4px 10px; background: #4a90e2; color: #fff;
  border-radius: 12px; cursor: pointer; transition: background 0.2s;
}
.notif-nav-btn:hover { background: #2d7dd2; }
.nav-btn-icon { font-size: 12px; }
.nav-btn-text { font-size: 11px; font-weight: 500; }

.unread-dot { position: absolute; top: 14px; right: 12px; width: 8px; height: 8px; background: #d32f2f; border-radius: 50%; }

.panel-footer { padding: 8px 16px; background: #f7faff; border-top: 1px solid #dbe9fb; flex-shrink: 0; }
.footer-tip { font-size: 11px; color: #8fa3b1; }

/* 危险弹窗 */
.danger-popup-overlay {
  position: fixed; top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.45); z-index: 9999;
  display: flex; align-items: center; justify-content: center;
  animation: fadeIn 0.25s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.danger-popup {
  width: 420px; max-width: calc(100vw - 40px);
  background: #fff; border-radius: 16px; overflow: hidden;
  box-shadow: 0 20px 60px rgba(0,0,0,0.25);
  animation: slideUp 0.3s ease;
}
@keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

.popup-header { display: flex; align-items: center; gap: 12px; padding: 16px 18px; }
.popup-header-icon { font-size: 28px; animation: pulse 1.5s ease infinite; }
@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); } }
.popup-header-text { flex: 1; }
.popup-title { display: block; font-size: 17px; font-weight: 700; color: #fff; }
.popup-subtitle { display: block; font-size: 12px; color: rgba(255,255,255,0.85); margin-top: 2px; }
.popup-close { font-size: 16px; color: rgba(255,255,255,0.85); cursor: pointer; padding: 4px; border-radius: 50%; transition: background 0.2s; }
.popup-close:hover { background: rgba(255,255,255,0.2); }

.popup-body { padding: 16px 18px; }
.popup-info-row { display: flex; gap: 10px; margin-bottom: 10px; align-items: flex-start; }
.popup-label { font-size: 12px; color: #8fa3b1; white-space: nowrap; min-width: 60px; padding-top: 1px; }
.popup-value { font-size: 13px; color: #1f2d3d; font-weight: 500; line-height: 1.5; }
.popup-value.desc { font-weight: 400; color: #5b6b7d; }
.popup-value.highlight.critical { color: #d32f2f; font-weight: 700; font-size: 15px; }
.popup-value.highlight.high { color: #e64a19; font-weight: 700; font-size: 15px; }
.popup-value.highlight.medium { color: #f57c00; font-weight: 700; font-size: 14px; }
.popup-value.highlight.low { color: #388e3c; font-weight: 600; }

.popup-pager { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 12px; padding-top: 10px; border-top: 1px solid #f0f4fa; }
.pager-text { font-size: 12px; color: #8fa3b1; }
.pager-dots { display: flex; gap: 5px; }
.pager-dot { width: 6px; height: 6px; border-radius: 50%; background: #dbe9fb; }
.pager-dot.active { background: #4a90e2; }

.popup-footer { display: flex; gap: 10px; padding: 12px 18px 16px; justify-content: flex-end; }
.popup-btn { padding: 9px 20px; border-radius: 20px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.popup-btn.secondary { background: #eaf3ff; color: #4a90e2; border: 1px solid #dbe9fb; }
.popup-btn.secondary:hover { background: #dcecff; }
.popup-btn.primary { background: #4a90e2; color: #fff; border: none; }
.popup-btn.primary:hover { background: #2d7dd2; }
</style>

