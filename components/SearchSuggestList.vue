<template>
  <view class="suggest-panel">
    <scroll-view scroll-y class="suggest-list">
      <view
        v-for="(item, idx) in suggestions"
        :key="item.id || idx"
        class="suggest-item"
        @click="$emit('select', item)"
      >
        <view class="suggest-title">{{ item.title || item.name || item.address || item.keyword }}</view>
        <view v-if="item.address" class="suggest-sub">{{ item.address }}</view>
      </view>
      <view v-if="!suggestions.length && !loading" class="suggest-empty">暂无提示</view>
      <view v-if="loading" class="suggest-loading">加载中...</view>
    </scroll-view>
  </view>
</template>

<script setup>
defineProps({
  suggestions: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false }
})
defineEmits(['select'])
</script>

<style scoped>
.suggest-panel {
  background: #fff;
  border-radius: 10px;
  margin: 8px 12px 0;
  box-shadow: 0 4px 16px rgba(0,0,0,0.08);
  max-height: 220px;
  overflow: hidden;
  position: relative;
  z-index: 1100; /* 高于地图与其控件 */
  pointer-events: auto; /* 允许点击 */
}
.suggest-list {
  height: 220px;
  pointer-events: auto;
}
.suggest-item {
  padding: 10px 12px;
  border-bottom: 1px solid #f2f2f2;
}
.suggest-item:last-child { border-bottom: none; }
.suggest-title { font-size: 14px; color: #222; }
.suggest-sub { font-size: 12px; color: #888; margin-top: 2px; }
.suggest-empty, .suggest-loading { padding: 12px; text-align: center; color: #999; }
</style>
