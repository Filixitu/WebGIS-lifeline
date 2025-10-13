<template>
  <view class="result-panel">
    <scroll-view scroll-y class="result-list">
      <view
        v-for="(item, idx) in results"
        :key="item.id || idx"
        class="result-item"
        @click="$emit('select', item)"
      >
        <view class="result-title">{{ item.title }}</view>
        <view class="result-address">{{ item.address }}</view>
      </view>
      <view v-if="!results.length && !loading" class="result-empty">暂无结果</view>
      <view v-if="loading" class="result-loading">加载中...</view>
    </scroll-view>
  </view>
</template>

<script setup>
defineProps({
  results: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false }
})
defineEmits(['select'])
</script>

<style scoped>
.result-panel {
  background: #fff;
  border-radius: 10px;
  margin: 8px 12px 0;
  box-shadow: 0 4px 16px rgba(0,0,0,0.08);
  max-height: 260px;
  overflow: hidden;
}
.result-list { max-height: 260px; }
.result-item {
  padding: 12px 12px;
  border-bottom: 1px solid #f2f2f2;
}
.result-item:last-child { border-bottom: none; }
.result-title { font-size: 15px; color: #222; }
.result-address { font-size: 12px; color: #888; margin-top: 4px; }
.result-empty, .result-loading { padding: 12px; text-align: center; color: #999; }
</style>
