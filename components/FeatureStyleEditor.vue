<template>
    <view class="style-editor-container">
      <!-- 顶部标题栏 -->
      <view class="editor-header">
        <view class="header-left">
          <text class="editor-title">🎨 样式编辑器</text>
          <text class="feature-type-badge">{{ featureType }}</text>
        </view>
        <view class="close-btn" @click="closeEditor">✕</view>
      </view>
      
      <!-- 主体内容：左右布局 -->
      <view class="editor-body">
        <!-- 左侧：控制面板 -->
        <view class="control-panel">
          <!-- 要素名称编辑 -->
          <view class="editor-section">
            <view class="section-header">
              <text class="section-icon">📝</text>
              <text class="section-title">要素名称</text>
            </view>
            <input 
              v-model="featureNameInput" 
              class="name-input" 
              placeholder="请输入要素名称"
              @input="onNameInput"
            />
          </view>
          
          <!-- 颜色设置 -->
          <view class="editor-section">
            <view class="section-header">
              <text class="section-icon">🎨</text>
              <text class="section-title">颜色设置</text>
            </view>
            
            <!-- 填充颜色（多边形/圆形） -->
            <view v-if="showFillColor" class="control-item">
              <view class="control-label-row">
                <text class="control-label">填充颜色</text>
                <text class="control-value">{{ styleData.fillColor }}</text>
              </view>
              <view class="color-selector">
                <input 
                  type="color" 
                  v-model="styleData.fillColor" 
                  class="color-input"
                />
                <view class="preset-mini">
                  <view 
                    v-for="(color, i) in quickColors" 
                    :key="i"
                    class="mini-color"
                    :style="{ backgroundColor: color }"
                    @click="styleData.fillColor = color"
                  ></view>
                </view>
              </view>
            </view>
            
            <!-- 填充透明度 -->
            <view v-if="showFillColor" class="control-item">
              <view class="control-label-row">
                <text class="control-label">填充透明度</text>
                <text class="control-value">{{ Math.round(styleData.fillOpacity * 100) }}%</text>
              </view>
              <slider 
                :value="styleData.fillOpacity * 100" 
                @change="onFillOpacityChange"
                min="0" 
                max="100" 
                step="5"
                activeColor="#2196F3"
                backgroundColor="#e0e0e0"
                block-size="16"
                class="control-slider"
              />
            </view>
            
            <!-- 边框/线条颜色 -->
            <view class="control-item">
              <view class="control-label-row">
                <text class="control-label">{{ strokeLabel }}</text>
                <text class="control-value">{{ styleData.strokeColor }}</text>
              </view>
              <view class="color-selector">
                <input 
                  type="color" 
                  v-model="styleData.strokeColor" 
                  class="color-input"
                />
                <view class="preset-mini">
                  <view 
                    v-for="(color, i) in quickColors" 
                    :key="i"
                    class="mini-color"
                    :style="{ backgroundColor: color }"
                    @click="styleData.strokeColor = color"
                  ></view>
                </view>
              </view>
            </view>
          </view>
          
          <!-- 尺寸设置 -->
          <view class="editor-section">
            <view class="section-header">
              <text class="section-icon">📏</text>
              <text class="section-title">尺寸设置</text>
            </view>
            
            <!-- 线条粗细 -->
            <view class="control-item">
              <view class="control-label-row">
                <text class="control-label">线条粗细</text>
                <text class="control-value">{{ styleData.strokeWidth }}px</text>
              </view>
              <slider 
                :value="styleData.strokeWidth" 
                @change="onStrokeWidthChange"
                min="1" 
                max="10" 
                step="1"
                activeColor="#2196F3"
                backgroundColor="#e0e0e0"
                block-size="16"
                class="control-slider"
              />
            </view>
            
            <!-- 点的大小（仅点要素） -->
            <view v-if="geometryType === 'Point'" class="control-item">
              <view class="control-label-row">
                <text class="control-label">点大小</text>
                <text class="control-value">{{ styleData.pointRadius }}px</text>
              </view>
              <slider 
                :value="styleData.pointRadius" 
                @change="onPointRadiusChange"
                min="4" 
                max="20" 
                step="1"
                activeColor="#2196F3"
                backgroundColor="#e0e0e0"
                block-size="16"
                class="control-slider"
              />
            </view>
          </view>
          
          <!-- 快速预设 -->
          <view class="editor-section">
            <view class="section-header">
              <text class="section-icon">⚡</text>
              <text class="section-title">快速预设</text>
            </view>
            <view class="preset-grid">
              <view 
                v-for="(preset, index) in stylePresets" 
                :key="index"
                class="preset-item"
                @click="applyPreset(preset)"
              >
                <view class="preset-preview" :style="getPresetStyle(preset)"></view>
                <text class="preset-name">{{ preset.name }}</text>
              </view>
            </view>
          </view>
        </view>
        
        <!-- 右侧：预览区域 -->
        <view class="preview-panel">
          <view class="preview-header">
            <text class="preview-title">实时预览</text>
          </view>
          
          <view class="preview-content">
            <!-- SVG预览 -->
            <view class="svg-preview" id="svgPreviewContainer">
              <!-- 点预览 -->
              <view v-if="geometryType === 'Point'" class="preview-wrapper">
                <view 
                  class="point-preview"
                  :style="{
                    width: (styleData.pointRadius * 2) + 'px',
                    height: (styleData.pointRadius * 2) + 'px',
                    backgroundColor: styleData.strokeColor,
                    border: '2px solid #ffffff',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                  }"
                ></view>
              </view>
              
              <!-- 线预览 -->
              <view v-else-if="geometryType === 'LineString'" class="preview-wrapper">
                <svg width="200" height="150" viewBox="0 0 200 150">
                  <defs>
                    <filter id="shadow">
                      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <path 
                    d="M 20 130 Q 60 20 100 80 T 180 40"
                    :stroke="styleData.strokeColor"
                    :stroke-width="styleData.strokeWidth"
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    filter="url(#shadow)"
                  />
                </svg>
              </view>
              
              <!-- 多边形预览 -->
              <view v-else-if="geometryType === 'Polygon'" class="preview-wrapper">
                <svg width="200" height="150" viewBox="0 0 200 150">
                  <defs>
                    <filter id="shadow">
                      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <polygon 
                    points="100,20 180,60 160,130 40,130 20,60"
                    :fill="fillColorRgba"
                    :stroke="styleData.strokeColor"
                    :stroke-width="styleData.strokeWidth"
                    filter="url(#shadow)"
                  />
                </svg>
              </view>
              
              <!-- 圆形预览 -->
              <view v-else-if="geometryType === 'Circle'" class="preview-wrapper">
                <svg width="200" height="150" viewBox="0 0 200 150">
                  <defs>
                    <filter id="shadow">
                      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <circle 
                    cx="100" 
                    cy="75" 
                    r="60"
                    :fill="fillColorRgba"
                    :stroke="styleData.strokeColor"
                    :stroke-width="styleData.strokeWidth"
                    filter="url(#shadow)"
                  />
                </svg>
              </view>
            </view>
            
            <!-- 样式信息 -->
            <view class="style-info">
              <view class="info-row">
                <text class="info-label">要素类型</text>
                <text class="info-value">{{ featureType }}</text>
              </view>
              <view class="info-row" v-if="showFillColor">
                <text class="info-label">填充</text>
                <view class="info-color-box" :style="{ backgroundColor: fillColorRgba }"></view>
              </view>
              <view class="info-row">
                <text class="info-label">{{ strokeLabel }}</text>
                <view class="info-color-box" :style="{ backgroundColor: styleData.strokeColor }"></view>
              </view>
              <view class="info-row">
                <text class="info-label">粗细</text>
                <text class="info-value">{{ styleData.strokeWidth }}px</text>
              </view>
              <view class="info-row" v-if="geometryType === 'Point'">
                <text class="info-label">大小</text>
                <text class="info-value">{{ styleData.pointRadius }}px</text>
              </view>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 底部操作按钮 -->
      <view class="editor-footer">
        <view class="footer-btn reset-btn" @click="resetStyle">
          <text class="btn-icon">🔄</text>
          <text>重置</text>
        </view>
        <view class="footer-btn apply-btn" @click="applyStyle">
          <text class="btn-icon">✓</text>
          <text>应用</text>
        </view>
      </view>
    </view>
  </template>
  
  <script setup>
  import { ref, computed, watch, onMounted } from 'vue'
  
  const props = defineProps({
    featureName: {
      type: String,
      default: '未命名要素'
    },
    featureType: {
      type: String,
      default: 'Point'
    },
    geometryType: {
      type: String,
      default: 'Point'
    },
    currentStyle: {
      type: Object,
      default: () => ({
        fillColor: '#ff6b6b',
        fillOpacity: 0.3,
        strokeColor: '#2d9cdb',
        strokeWidth: 2,
        pointRadius: 8
      })
    }
  })
  
  const emit = defineEmits(['close', 'apply', 'rename'])
  
  // 要素名称
  const featureNameInput = ref('')
  
  // 样式数据
  const styleData = ref({
    fillColor: '#ff6b6b',
    fillOpacity: 0.3,
    strokeColor: '#2d9cdb',
    strokeWidth: 2,
    pointRadius: 8
  })
  
  // 快速颜色选择
  const quickColors = ['#ff6b6b', '#4ecdc4', '#2d9cdb', '#9b59b6', '#f1c40f', '#e74c3c']
  
  // 样式预设
  const stylePresets = [
    { name: '红色', fillColor: '#ffebee', strokeColor: '#f44336', fillOpacity: 0.3, strokeWidth: 2 },
    { name: '蓝色', fillColor: '#e3f2fd', strokeColor: '#2196F3', fillOpacity: 0.3, strokeWidth: 2 },
    { name: '绿色', fillColor: '#e8f5e9', strokeColor: '#4caf50', fillOpacity: 0.3, strokeWidth: 2 },
    { name: '橙色', fillColor: '#fff3e0', strokeColor: '#ff9800', fillOpacity: 0.3, strokeWidth: 2 },
    { name: '紫色', fillColor: '#f3e5f5', strokeColor: '#9c27b0', fillOpacity: 0.3, strokeWidth: 2 },
    { name: '深色', fillColor: '#eceff1', strokeColor: '#607d8b', fillOpacity: 0.3, strokeWidth: 3 }
  ]
  
  // 计算属性
  const showFillColor = computed(() => {
    return props.geometryType === 'Polygon' || props.geometryType === 'Circle'
  })
  
  const strokeLabel = computed(() => {
    if (props.geometryType === 'Point') return '点颜色'
    if (props.geometryType === 'LineString') return '线条颜色'
    return '边框颜色'
  })
  
  const fillColorRgba = computed(() => {
    return hexToRgba(styleData.value.fillColor, styleData.value.fillOpacity)
  })
  
  // 初始化
  onMounted(() => {
    featureNameInput.value = props.featureName
    styleData.value = { ...props.currentStyle }
  })
  
  // 名称输入处理
  const onNameInput = () => {
    // 实时更新名称
  }
  
  // 样式变化处理
  const onFillOpacityChange = (e) => {
    styleData.value.fillOpacity = e.detail.value / 100
  }
  
  const onStrokeWidthChange = (e) => {
    styleData.value.strokeWidth = e.detail.value
  }
  
  const onPointRadiusChange = (e) => {
    styleData.value.pointRadius = e.detail.value
  }
  
  // 应用预设
  const applyPreset = (preset) => {
    if (showFillColor.value) {
      styleData.value.fillColor = preset.fillColor
      styleData.value.fillOpacity = preset.fillOpacity
    }
    styleData.value.strokeColor = preset.strokeColor
    styleData.value.strokeWidth = preset.strokeWidth
  }
  
  // 获取预设样式
  const getPresetStyle = (preset) => {
    if (showFillColor.value) {
      return {
        backgroundColor: hexToRgba(preset.fillColor, preset.fillOpacity),
        border: `${preset.strokeWidth}px solid ${preset.strokeColor}`
      }
    } else {
      return {
        backgroundColor: preset.strokeColor
      }
    }
  }
  
  // 颜色转换函数
  const hexToRgba = (hex, alpha) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }
  
  // 重置样式
  const resetStyle = () => {
    featureNameInput.value = props.featureName
    styleData.value = { ...props.currentStyle }
  }
  
  // 应用样式
  const applyStyle = () => {
    // 发送重命名事件（如果名称改变）
    if (featureNameInput.value !== props.featureName) {
      emit('rename', featureNameInput.value)
    }
    // 发送样式应用事件
    emit('apply', { ...styleData.value })
  }
  
  // 关闭编辑器
  const closeEditor = () => {
    emit('close')
  }
  </script>
  
  <style scoped>
  .style-editor-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    background: #ffffff;
    border-radius: 12px;
    overflow: hidden;
  }
  
  /* 顶部标题栏 - 紧凑简洁设计 */
  .editor-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 24px;
    background: #ffffff;
    border-bottom: 1px solid #e8eaed;
    color: #202124;
  }
  
  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  .editor-title {
    font-size: 15px;
    font-weight: 500;
    color: #202124;
  }
  
  .feature-type-badge {
    padding: 3px 8px;
    background: #f1f3f4;
    border-radius: 3px;
    font-size: 10px;
    font-weight: 500;
    color: #5f6368;
  }
  
  .close-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: transparent;
    font-size: 20px;
    color: #5f6368;
    cursor: pointer;
    transition: all 0.2s;
  }
  
  .close-btn:hover {
    background: #f1f3f4;
    color: #202124;
  }
  
  /* 主体内容：左右布局 */
  .editor-body {
    display: flex;
    flex: 1;
    overflow: hidden;
  }
  
  /* 左侧控制面板 - 优化布局减少滚动 */
  .control-panel {
    flex: 1;
    padding: 20px 24px;
    overflow-y: auto;
    background: #ffffff;
  }
  
  .editor-section {
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid #f0f0f0;
  }
  
  .editor-section:last-child {
    border-bottom: none;
    margin-bottom: 0;
    padding-bottom: 0;
  }
  
  .section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }
  
  .section-icon {
    font-size: 16px;
  }
  
  .section-title {
    font-size: 13px;
    font-weight: 600;
    color: #2c3e50;
    letter-spacing: 0.3px;
  }
  
  /* 名称输入 - 规范设计 */
  .name-input {
    width: 100%;
    height: 40px;
    padding: 10px 12px;
    border: 1px solid #dadce0;
    border-radius: 4px;
    font-size: 13px;
    line-height: 1.5;
    transition: all 0.2s;
    background: #ffffff;
    color: #202124;
    box-sizing: border-box;
    display: block;
  }

  .name-input:focus {
    border-color: #1a73e8;
    outline: none;
    box-shadow: 0 0 0 3px rgba(26, 115, 232, 0.1);
  }

  .name-input::placeholder {
    color: #9aa0a6;
  }
  
  /* 控制项 - 紧凑布局 */
  .control-item {
    margin-bottom: 14px;
  }
  
  .control-item:last-child {
    margin-bottom: 0;
  }
  
  .control-label-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
  }
  
  .control-label {
    font-size: 12px;
    color: #666;
    font-weight: 500;
  }
  
  .control-value {
    font-size: 11px;
    color: #999;
    font-family: monospace;
  }
  
  /* 颜色选择器 - 优化紧凑设计 */
  .color-selector {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  
  .color-input {
    width: 44px;
    height: 32px;
    border: 1px solid #dadce0;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
  }
  
  .color-input:hover {
    border-color: #1a73e8;
    box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.1);
  }
  
  .preset-mini {
    display: flex;
    gap: 6px;
    flex: 1;
    flex-wrap: wrap;
  }
  
  .mini-color {
    width: 28px;
    height: 28px;
    border-radius: 4px;
    cursor: pointer;
    border: 2px solid #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
    transition: all 0.2s;
    flex-shrink: 0;
  }
  
  .mini-color:hover {
    transform: scale(1.1);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    border-color: #1a73e8;
  }
  
  /* 滑块 - 优化间距 */
  .control-slider {
    width: 100%;
    margin-top: 2px;
  }
  
  /* 预设网格 - 紧凑设计 */
  .preset-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  
  .preset-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px;
    background: #f8f9fa;
    border-radius: 4px;
    cursor: pointer;
    transition: all 0.2s;
    border: 1px solid #e8eaed;
  }
  
  .preset-item:hover {
    background: #ffffff;
    border-color: #1a73e8;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
    transform: translateY(-1px);
  }
  
  .preset-preview {
    width: 100%;
    height: 32px;
    border-radius: 3px;
    border: 1px solid #e8eaed;
  }
  
  .preset-name {
    font-size: 10px;
    color: #5f6368;
    font-weight: 500;
  }
  
  /* 右侧预览面板 - 优化紧凑 */
  .preview-panel {
    width: 320px;
    display: flex;
    flex-direction: column;
    background: #f8f9fa;
    border-left: 1px solid #e8eaed;
  }
  
  .preview-header {
    padding: 14px 18px;
    border-bottom: 1px solid #e8eaed;
    background: #ffffff;
  }
  
  .preview-title {
    font-size: 12px;
    font-weight: 600;
    color: #5f6368;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  
  .preview-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }
  
  /* SVG预览 - 优化空间利用 */
  .svg-preview {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px 18px;
    background: #ffffff;
    min-height: 180px;
  }
  
  .preview-wrapper {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
    background: #f8f9fa;
    border-radius: 4px;
    border: 1px solid #e8eaed;
  }
  
  .point-preview {
    border-radius: 50%;
    transition: all 0.3s;
  }
  
  /* 样式信息 - 紧凑设计 */
  .style-info {
    padding: 12px 18px;
    background: #ffffff;
    border-top: 1px solid #e8eaed;
  }
  
  .info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 0;
  }
  
  .info-row:first-child {
    padding-top: 0;
  }
  
  .info-row:last-child {
    padding-bottom: 0;
  }
  
  .info-label {
    font-size: 11px;
    color: #5f6368;
    font-weight: 500;
  }
  
  .info-value {
    font-size: 11px;
    color: #202124;
    font-weight: 500;
  }
  
  .info-color-box {
    width: 26px;
    height: 16px;
    border-radius: 3px;
    border: 1px solid #dadce0;
  }
  
  /* 底部操作按钮 - 紧凑现代 */
  .editor-footer {
    display: flex;
    gap: 10px;
    padding: 14px 24px;
    border-top: 1px solid #e8eaed;
    background: #ffffff;
  }
  
  .footer-btn {
    flex: 1;
    height: 38px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border-radius: 4px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
  }
  
  .btn-icon {
    font-size: 16px;
  }
  
  .reset-btn {
    background: #ffffff;
    color: #5f6368;
    border: 1px solid #dadce0;
  }
  
  .reset-btn:hover {
    background: #f8f9fa;
    border-color: #bdc1c6;
  }
  
  .apply-btn {
    background: #1a73e8;
    color: white;
    border: 1px solid #1a73e8;
  }
  
  .apply-btn:hover {
    background: #1557b0;
    box-shadow: 0 1px 2px 0 rgba(26, 115, 232, 0.45);
  }
  
  /* 滚动条美化 */
  .control-panel::-webkit-scrollbar {
    width: 6px;
  }
  
  .control-panel::-webkit-scrollbar-track {
    background: #f1f1f1;
  }
  
  .control-panel::-webkit-scrollbar-thumb {
    background: #ccc;
    border-radius: 3px;
  }
  
  .control-panel::-webkit-scrollbar-thumb:hover {
    background: #999;
  }
  </style>
  
  