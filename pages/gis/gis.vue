<template>
  <view class="web-container">
    <!-- 顶部导航栏 -->
    <WebNavBar ref="webNavBarRef" />

    <!-- 主内容区 -->
    <view class="main-wrapper">
      <view class="gis-layout">
          <!-- 左侧边栏 - 项目文件管理 -->
          <view class="left-sidebar">
            <!-- 项目管理板块 -->
            <view class="info-card compact">
              <view class="card-header" @click="sidebarCollapsed.project = !sidebarCollapsed.project">
                <view class="header-left">
                  <text class="card-title">项目管理</text>
                  <view class="project-status">
                    <text class="status-dot" :class="{ saved: allFilesSaved }"></text>
                    <text class="status-text">{{ allFilesSaved ? '已保存' : '未保存' }}</text>
                  </view>
                </view>
                <text class="collapse-icon">{{ sidebarCollapsed.project ? '▼' : '▲' }}</text>
              </view>

              <view class="card-content" v-show="!sidebarCollapsed.project">
                <!-- 项目信息 -->
                <view class="project-info compact">
                  <input
                    v-model="currentProjectName"
                    class="project-name-input"
                    @blur="updateProjectName"
                    placeholder="项目名称"
                  />
                  <text class="project-time">{{ formatProjectTime() }}</text>
                </view>

                <!-- 项目操作按钮 -->
                <view class="project-toolbar compact">
                  <view class="toolbar-btn" @click="newProject" :title="'新建项目'">
                    <text class="btn-icon">📝</text>
                  </view>
                  <view class="toolbar-btn" @click="openProject" :title="'打开项目'">
                    <text class="btn-icon">📂</text>
                  </view>
                  <view class="toolbar-btn" @click="exportAllFeatures" :title="'保存项目'">
                    <text class="btn-icon">💾</text>
                  </view>
                  <view class="toolbar-btn" @click="saveAsProject" :title="'下载项目'">
                    <text class="btn-icon">📥</text>
                  </view>
                  <view class="toolbar-btn" @click="clearAllFeatures" :title="'清空要素'">
                    <text class="btn-icon">🗑️</text>
                  </view>
                </view>

                <!-- GeoServer 同步模式 -->
                <view class="sync-mode-indicator compact">
                  <view class="sync-mode-item" @click="toggleSyncMode" :title="syncModeTitle">
                    <text class="sync-icon">{{ syncMode === 'server' ? '☁️' : '💾' }}</text>
                    <text class="sync-text">{{ syncMode === 'server' ? '服务器' : '本地' }}</text>
                    <view class="status-indicator" :class="{ online: geoServerAvailable, offline: !geoServerAvailable }"></view>
                  </view>
                  <text class="collapse-icon small" @click.stop="sidebarCollapsed.geoserver = !sidebarCollapsed.geoserver" v-if="geoServerAvailable && syncMode === 'server'">
                    {{ sidebarCollapsed.geoserver ? '▼' : '▲' }}
                  </text>
                </view>

                <!-- GeoServer 图层控制 -->
                <view v-if="geoServerAvailable && syncMode === 'server'" v-show="!sidebarCollapsed.geoserver" class="geoserver-controls compact">
                  <view class="layer-item compact">
                    <text class="layer-name">lifeline:user_drawings</text>
                    <view class="layer-buttons">
                      <view class="layer-btn" :class="{ active: wmsLayerVisible }" @click="toggleWMSLayerVisibility" :title="wmsLayerVisible ? '隐藏图层' : '显示图层'">
                        <text class="btn-icon">{{ wmsLayerVisible ? '👁️' : '👁️‍🗨️' }}</text>
                      </view>
                      <view class="layer-btn" @click="refreshWMSLayer" title="刷新图层">
                        <text class="btn-icon">🔄</text>
                      </view>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <!-- 绘制工具板块 -->
            <view class="info-card compact">
              <view class="card-header" @click="sidebarCollapsed.draw = !sidebarCollapsed.draw">
                <view class="header-left">
                  <text class="card-title">绘制工具</text>
                  <text class="card-count">{{ getCurrentToolName() }}</text>
                </view>
                <text class="collapse-icon">{{ sidebarCollapsed.draw ? '▼' : '▲' }}</text>
              </view>

              <view class="card-content" v-show="!sidebarCollapsed.draw">
                <view class="draw-tools-toolbar compact">
                  <view
                    v-for="tool in drawTools"
                    :key="tool.type"
                    :class="['draw-tool-btn', { active: currentTool === tool.type }]"
                    @click="setDrawTool(tool.type)"
                    :title="tool.tooltip"
                  >
                    <text class="tool-icon">{{ tool.icon }}</text>
                  </view>
                </view>

                <!-- 绘制选项 -->
                <view class="draw-options compact" v-if="currentTool !== 'select'">
                  <view class="draw-option">
                    <text class="option-label">完成</text>
                    <view class="option-btn" @click="finishDrawing">
                      <text class="option-icon">✓</text>
                    </view>
                  </view>
                  <view class="draw-option">
                    <text class="option-label">取消</text>
                    <view class="option-btn" @click="cancelDrawing">
                      <text class="option-icon">✕</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <!-- 文件管理板块 -->
            <view class="info-card compact" v-if="loadedFiles.length > 0">
              <view class="card-header" @click="sidebarCollapsed.files = !sidebarCollapsed.files">
                <view class="header-left">
                  <text class="card-title">文件管理</text>
                  <text class="card-count">{{ loadedFiles.length }}</text>
                </view>
                <view class="header-right">
                  <view class="file-actions">
                    <view class="file-action-btn" @click.stop="exportAllFiles" title="批量导出">
                      <text class="action-icon">📤</text>
                    </view>
                    <view class="file-action-btn" @click.stop="clearAllFiles" title="清空全部">
                      <text class="action-icon">🗑️</text>
                    </view>
                  </view>
                  <text class="collapse-icon">{{ sidebarCollapsed.files ? '▼' : '▲' }}</text>
                </view>
              </view>

              <view class="card-content" v-show="!sidebarCollapsed.files">
                <view class="loaded-files-list compact">
                  <view class="loaded-file-item compact" v-for="file in loadedFiles" :key="file.id">
                    <view class="file-info">
                      <text class="file-icon">{{ getFileIcon(file.type) }}</text>
                      <view class="file-details">
                        <text class="file-name">{{ file.name }}</text>
                        <text class="file-meta">{{ file.size }} | {{ file.type }}</text>
                      </view>
                    </view>
                    <view class="file-controls">
                      <view class="file-control" @click="toggleFileVisibility(file.id)" :title="file.visible ? '隐藏' : '显示'">
                        <text class="control-icon">{{ file.visible ? '👁️' : '🙈' }}</text>
                      </view>
                      <view class="file-control" @click="zoomToFile(file.id)" title="缩放至文件">
                        <text class="control-icon">🎯</text>
                      </view>
                      <view class="file-control" @click="removeFile(file.id)" title="移除文件">
                        <text class="control-icon">❌</text>
                      </view>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <!-- 要素文件管理 -->
            <view class="info-card compact">
              <view class="card-header" @click="sidebarCollapsed.features = !sidebarCollapsed.features">
                <view class="header-left">
                  <text class="card-title">要素管理</text>
                  <text class="card-count">{{ featureFiles.length }}</text>
                </view>
                <text class="collapse-icon">{{ sidebarCollapsed.features ? '▼' : '▲' }}</text>
              </view>

              <view class="card-content" v-show="!sidebarCollapsed.features">
                <!-- 批量操作 -->
                <view class="batch-actions compact" v-if="featureFiles.length > 0">
                  <view class="action-btn batch-export-btn compact" @click="exportAllFeatures">
                    <text class="btn-icon">{{ syncMode === 'server' ? '☁️' : '📤' }}</text>
                    <text class="btn-text">
                      {{ syncMode === 'server' ? '同步' : '导出' }}
                      <text v-if="syncMode === 'server' && unsyncedCount > 0" class="sync-badge">{{ unsyncedCount }}</text>
                    </text>
                  </view>
                  <view class="action-btn clear-all-btn compact" @click="clearAllFeatureFiles">
                    <text class="btn-icon">🗑️</text>
                    <text class="btn-text">清空</text>
                  </view>
                </view>

                <!-- 同步状态提示 -->
                <view v-if="syncMode === 'server' && syncStatusText" class="sync-status-tip compact">
                  <text class="status-icon">ℹ️</text>
                  <text class="status-text">{{ syncStatusText }}</text>
                </view>

                <!-- 要素文件列表 -->
                <view class="feature-file-list compact" v-if="featureFiles.length > 0">
                  <view class="file-item compact" v-for="file in featureFiles" :key="file.id">
                    <text class="file-icon">{{ getFeatureTypeIcon(file.type) }}</text>
                    <view class="file-details">
                      <text class="file-name">{{ file.name }}</text>
                      <view class="file-meta">
                        <text class="file-type">{{ getFeatureTypeName(file.type) }}</text>
                        <text class="file-coords">{{ file.coordinates }}点</text>
                      </view>
                    </view>
                    <text class="file-status" :class="{ saved: file.saved }">{{ file.saved ? '✓' : '' }}</text>
                    <view class="file-actions">
                      <view class="file-control" :class="{ active: file.visible }" @click="toggleFeatureFileVisibility(file.id)" title="显示/隐藏">
                        <text class="control-icon">{{ file.visible ? '👁️' : '🙈' }}</text>
                      </view>
                      <view class="file-control" @click="zoomToFeatureFile(file.id)" title="缩放到要素">
                        <text class="control-icon">🎯</text>
                      </view>
                      <view class="file-control" @click="openStyleEditor(file.id)" title="样式编辑">
                        <text class="control-icon">🎨</text>
                      </view>
                      <view class="file-control delete-control" @click="deleteFeatureFile(file.id)" title="删除文件">
                        <text class="control-icon">❌</text>
                      </view>
                    </view>
                  </view>
                </view>

                <!-- 空状态 -->
                <view class="empty-state compact" v-if="featureFiles.length === 0">
                  <text class="empty-icon">📝</text>
                  <text class="empty-desc">使用绘制工具创建要素</text>
                </view>
              </view>
            </view>

            <!-- 数据导入 -->
            <view class="info-card compact">
              <view class="card-header" @click="sidebarCollapsed.import = !sidebarCollapsed.import">
                <view class="header-left">
                  <text class="card-title">数据导入</text>
                </view>
                <text class="collapse-icon">{{ sidebarCollapsed.import ? '▼' : '▲' }}</text>
              </view>

              <view class="card-content" v-show="!sidebarCollapsed.import">
                <view class="import-btn compact" @click="handleLoadClick">
                  <text class="import-icon">📁</text>
                  <text class="import-text">本地文件</text>
                  <text class="import-desc">GeoJSON, KML, GPX, TIFF</text>
                </view>
              </view>
            </view>
          </view>

        <!-- 地图容器 -->
        <view class="map-container">
          <!-- OpenLayers地图 -->
          <view id="openlayers-gis-map" class="map-content"></view>
          
          <!-- 缩放控件 - 右上角 -->
          <view class="zoom-controls">
            <view class="zoom-btn" @click="zoomIn" title="放大">
              <text class="zoom-icon">+</text>
            </view>
            <view class="zoom-separator"></view>
            <view class="zoom-btn" @click="zoomOut" title="缩小">
              <text class="zoom-icon">−</text>
            </view>
          </view>
          
          <!-- 统一图层切换按钮组 - 地图右下角 -->
          <view class="unified-layer-container">
            <!-- 路线模式切换按钮组（仅在有路线时显示） -->
            <view v-if="routeInfo.distance > 0" class="unified-layer-group">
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
            
            <!-- 底图切换按钮组 -->
            <view class="unified-layer-group">
              <view 
                class="unified-layer-btn" 
                :class="{ active: currentBaseLayer === 'osm' }"
                @click="switchToLayer('osm')"
              >
                <text class="unified-btn-text">腾讯</text>
              </view>
              <view 
                class="unified-layer-btn" 
                :class="{ active: currentBaseLayer === 'amap' }"
                @click="switchToLayer('amap')"
              >
                <text class="unified-btn-text">高德</text>
              </view>
              <view 
                class="unified-layer-btn" 
                :class="{ active: currentBaseLayer === 'satellite' }"
                @click="switchToLayer('satellite')"
              >
                <text class="unified-btn-text">卫星</text>
              </view>
            </view>
            
            <!-- 数据图层切换按钮组 -->
            <view class="unified-layer-group">
              <view 
                class="unified-layer-btn" 
                :class="{ active: showAlertLayer }"
                @click="toggleAlertLayer"
              >
                <text class="unified-btn-text">预警</text>
              </view>
              <view 
                class="unified-layer-btn" 
                :class="{ active: showShelterLayer }"
                @click="toggleShelterLayer"
              >
                <text class="unified-btn-text">避险点</text>
              </view>
            </view>
          </view>
          
          <!-- 路线信息卡片 - 地图底部居中（仅在有路线时显示） -->
          <view 
            v-if="routeInfo.distance > 0" 
            class="route-info-card route-info-centered"
          >
            <view class="route-info-main">
              <text class="route-info-text">距离：{{ formatDistance(routeInfo.distance) }}</text>
            </view>
            <view class="route-clear-btn" @click="handleResetRoute">
              <text class="clear-btn-text">✕</text>
            </view>
          </view>
        </view>
        
        <!-- 右侧边栏 - 预警信息系统 -->
        <view class="right-sidebar">
          <!-- GPS定位卡片 -->
          <view class="info-card">
            <view class="card-header">
              <view class="header-left">
                <text class="card-title">GPS定位</text>
              </view>
              <view class="header-actions">
                <view class="auto-location-toggle" @click="toggleAutoLocation">
                  <text class="toggle-label">自动定位</text>
                  <view class="toggle-switch" :class="{ active: autoLocationEnabled }">
                    <view class="toggle-handle"></view>
                  </view>
                </view>
                <view class="action-btn location" @click="handleLocationClick" :class="{ loading: isLocating }">
                  <text class="btn-icon">📍</text>
                  <text class="btn-text">{{ isLocating ? '定位中...' : '重新定位' }}</text>
                </view>
              </view>
            </view>

            <view class="card-content">
              <!-- 初始自动定位状态 -->
              <view class="location-status auto-locating" v-if="isInitialLocationLoading && !currentLocation">
                <view class="loading-spinner-small"></view>
                <text class="status-title">正在自动定位...</text>
                <text class="status-desc">系统正在获取您的当前位置</text>
              </view>

              <!-- 定位状态显示 -->
              <view class="location-status" v-if="!currentLocation && !isLocating && !locationError && !isInitialLocationLoading">
                <view class="status-icon">🌍</view>
                <text class="status-title">点击获取当前位置</text>
                <text class="status-desc">将在地图上显示您的位置</text>
              </view>

              <!-- 定位中状态 -->
              <view class="location-status" v-if="isLocating">
                <view class="loading-spinner-small"></view>
                <text class="status-title">正在获取位置...</text>
                <text class="status-desc">请确保已开启GPS并允许位置权限</text>
              </view>

              <!-- 定位错误状态 -->
              <view class="location-status error" v-if="locationError && !isLocating">
                <view class="status-icon">❌</view>
                <text class="status-title">定位失败</text>
                <text class="status-desc">{{ locationError }}</text>
                <view class="status-actions">
                  <view class="status-btn" @click="handleLocationClick">重试</view>
                </view>
              </view>

              <!-- 定位成功显示 -->
              <view class="location-info" v-if="currentLocation && !isLocating">
                <view class="location-item">
                  <text class="location-label">经度</text>
                  <text class="location-value">{{ formatCoordinate(currentLocation.lng) }}°</text>
                </view>
                <view class="location-item">
                  <text class="location-label">纬度</text>
                  <text class="location-value">{{ formatCoordinate(currentLocation.lat) }}°</text>
                </view>
                <view class="location-item" v-if="currentLocation.accuracy">
                  <text class="location-label">精度</text>
                  <text class="location-value">{{ Math.round(currentLocation.accuracy) }}米</text>
                </view>
                <view class="location-item" v-if="locationUpdateTime">
                  <text class="location-label">更新时间</text>
                  <text class="location-value">{{ locationUpdateTime }}</text>
                </view>
                <view class="location-actions">
                  <view class="location-btn" @click="showLocationOnMap">
                    <text class="btn-icon">🎯</text>
                    <text class="btn-text">显示在地图</text>
                  </view>
                  <view class="location-btn secondary" @click="copyLocationToClipboard">
                    <text class="btn-icon">📋</text>
                    <text class="btn-text">复制坐标</text>
                  </view>
                </view>
              </view>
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

            <!-- 预警列表内容 -->
            <view class="card-content">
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
                  v-memo="[alert.level, alert.title, alert.status]"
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

          <!-- 避险点卡片 -->
          <view class="info-card">
            <view class="card-header">
              <view class="header-left">
                <text class="card-title">附近避险点<text class="count-badge-inline">{{ shelters.length || 0 }}</text></text>
              </view>
              <view class="header-actions">
                <text class="tip-text">点击查看路线</text>
              </view>
            </view>

            <view class="card-content">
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
                  v-memo="[shelter.name, shelter.distance, shelter.status]"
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

          <!-- 要素属性编辑器 -->
          <view class="info-card" v-if="selectedFeature">
            <view class="card-header">
              <text class="card-title">要素属性</text>
              <view class="close-btn" @click="clearSelection">
                <text>✕</text>
              </view>
            </view>
            
            <view class="card-content">
              <!-- 基本信息 -->
              <view class="property-section">
                <text class="section-title">基本信息</text>
                <view class="property-item">
                  <text class="property-label">类型</text>
                  <text class="property-value">{{ getFeatureType(selectedFeature) }}</text>
                </view>
                <view class="property-item">
                  <text class="property-label">ID</text>
                  <text class="property-value">{{ selectedFeature.getId() || '未设置' }}</text>
                </view>
              </view>

              <!-- 坐标信息 -->
              <view class="property-section">
                <text class="section-title">坐标信息</text>
                <textarea 
                  :value="formatCoordinates(selectedFeature)" 
                  readonly 
                  class="coordinates-textarea"
                  placeholder="坐标信息"
                ></textarea>
              </view>

              <!-- 自定义属性 -->
              <view class="property-section">
                <text class="section-title">自定义属性</text>
                <view class="property-list">
                  <view class="property-item-editable" v-for="(value, key) in getFeatureProperties(selectedFeature)" :key="key">
                    <text class="property-label">{{ key }}</text>
                    <input 
                      type="text" 
                      :value="formatPropertyValue(value)" 
                      @input="updateFeatureProperty(key, $event.detail.value)"
                      class="property-input"
                      :placeholder="`输入${key}值`"
                    />
                  </view>
                </view>
                
                <!-- 操作按钮 -->
                <view class="property-actions">
                  <view class="action-btn add-btn" @click="addProperty">
                    <text class="btn-icon">➕</text>
                    <text class="btn-text">添加属性</text>
                  </view>
                  <view class="action-btn delete-btn" @click="deleteFeature">
                    <text class="btn-icon">🗑️</text>
                    <text class="btn-text">删除要素</text>
                  </view>
                </view>
              </view>
                  </view>
                </view>
              </view>
            </view>
          </view>

    <!-- 左下角加载提示 -->
    <view v-if="loading" class="toast-loading">
      <view class="toast-loading-content">
        <view class="toast-loading-spinner"></view>
        <text class="toast-loading-text">{{ loadingText }}</text>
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
    <view v-if="showUpload" :class="['modal-overlay', { 'map-select-mode': isMapSelectMode }]" @click="handleModalOverlayClick">
      <view :class="['modal-content', 'large', { 'sidebar-mode': isMapSelectMode }]" @click.stop>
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
            <text class="form-label">预警位置</text>
            <!-- 位置选择方式 -->
            <view class="location-methods">
              <view class="location-btn" @click="getCurrentLocation" :class="{ loading: isLocating }">
                <text class="location-icon">📍</text>
                <text class="location-label">{{ isLocating ? '定位中...' : '自动定位' }}</text>
              </view>
              <view class="location-btn map-select-btn" @click="startMapSelectMode" :disabled="isMapSelectMode">
                <text class="location-icon">🗺️</text>
                <text class="location-label">{{ isMapSelectMode ? '选点中...' : '地图选点' }}</text>
              </view>
            </view>
            
            <!-- 当前选中位置显示 -->
            <view class="selected-location" v-if="uploadForm.region.coordinates">
              <view class="location-status">
                <text class="status-icon">✅</text>
                <text class="status-text">位置已选择</text>
                <view class="clear-location-btn" @click="clearLocationSelection">
                  <text>清除</text>
                </view>
              </view>
              <view class="coordinate-display">
                <text class="coordinate-item">经度: {{ formatCoordinate(uploadForm.region.coordinates.lng) }}°</text>
                <text class="coordinate-item">纬度: {{ formatCoordinate(uploadForm.region.coordinates.lat) }}°</text>
              </view>
            </view>
            
            <!-- 地图选点模式提示 -->
            <view class="map-select-tip" v-if="isMapSelectMode">
              <view class="tip-header">
                <text class="tip-icon">👆</text>
                <view class="tip-content">
                  <text class="tip-text" v-if="!selectedReportLocation">请在地图上点击选择预警位置</text>
                  <text class="tip-text" v-else>位置已选择！您可以继续选择其他位置或确认使用</text>
                </view>
              </view>
              <view class="tip-actions">
                <view class="confirm-select-btn" v-if="selectedReportLocation" @click="confirmMapSelection">
                  <text>✓ 确认使用</text>
                </view>
                <view class="cancel-select-btn" @click="exitMapSelectMode">
                  <text>取消选点</text>
                </view>
              </view>
            </view>
            
            <!-- 侧边栏模式专用的地图选点状态 -->
            <view class="sidebar-select-status" v-if="isMapSelectMode">
              <view class="status-header">
                <text class="status-icon">🎯</text>
                <text class="status-title">地图选点模式</text>
              </view>
              <text class="status-desc" v-if="!selectedReportLocation">请在左侧地图上点击选择预警位置</text>
              <text class="status-desc" v-else-if="selectedReportLocation">位置已选择！您可以继续选择其他位置或完成选点</text>
              <view class="status-actions">
                <view class="action-btn-small confirm" v-if="selectedReportLocation" @click="confirmMapSelection">
                  <text>✓ 确认此位置</text>
                </view>
                <view class="action-btn-small" @click="exitMapSelectMode">
                  <text>退出选点</text>
                </view>
              </view>
            </view>
            
            <!-- 详细位置描述 -->
            <view class="location-detail">
              <text class="detail-label">位置描述（可选）</text>
              <input class="form-input location-text" v-model="uploadForm.locationText" placeholder="请输入详细位置描述，如：XX小区3号楼" />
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
    
    <!-- 要素样式编辑器 -->
    <view v-if="showStyleEditor" class="modal-overlay" @click="closeStyleEditor">
      <view class="modal-content style-editor-modal" @click.stop>
        <FeatureStyleEditor
          v-if="currentEditingFeature"
          :featureName="currentEditingFeature.name"
          :featureType="currentEditingFeature.typeName"
          :geometryType="currentEditingFeature.type"
          :currentStyle="currentEditingFeature.customStyle || getDefaultStyleConfig(currentEditingFeature.type)"
          @close="closeStyleEditor"
          @apply="applyCustomStyle"
          @rename="handleFeatureRename"
        />
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch, defineAsyncComponent } from 'vue'

// 性能优化：延迟导入OpenLayers模块，不阻塞首屏渲染
// 这些模块会在地图初始化时动态加载
let Map, View, TileLayer, VectorLayer, VectorSource, OSM, XYZ, TileWMS, Cluster
let fromLonLat, toLonLat, Draw, Modify, Snap, Select
let Style, Fill, Stroke, Circle, Text, Icon, GeoJSON, KML, GPX
let defaultControls, ImageLayer, Static, getCenter
let GeometryCollection, Point, GeomCircle, Feature, Overlay, fromArrayBuffer

// 性能优化：同步加载关键组件
import WebNavBar from '../../components/WebNavBar.vue'
// 异步加载非关键组件
const FeatureStyleEditor = defineAsyncComponent(() => import('../../components/FeatureStyleEditor.vue'))

// 引入首页的数据和服务
import { shelters, alerts, refreshAlerts, refreshNearbyAlertsShared, refreshNearbySheltersShared, loading as sharedLoading, alertStats, getLastUpdateTimeText, setSelectedShelter, addAlert, formatAlertForDisplay } from '@/services/sharedData.js'
import { locateWithFallback } from '@/services/location.js'
import alertService from '@/services/alertService.js'
// 引入 GeoServer 服务
import geoServerService from '@/services/geoServerService.js'
// 引入路线规划服务
import { getRoute } from '@/services/qqmapDirections.js'
import LineString from 'ol/geom/LineString'
import { fromCircle } from 'ol/geom/Polygon'
// 引入通知服务
import notificationService from '@/services/notificationService.js'

// 开发模式开关（生产环境可设为false以禁用console.log）
const DEV_MODE = true

// 开发日志函数（优化生产环境性能）
const devLog = (...args) => {
  if (DEV_MODE) console.log(...args)
}
const devWarn = (...args) => {
  if (DEV_MODE) console.warn(...args)
}
const devError = (...args) => {
  console.error(...args) // 错误始终输出
}

// UI反馈工具函数（简化重复代码）
const showSuccess = (title, duration = 2000) => {
  uni.showToast({ title, icon: 'success', duration })
}
const showError = (title, duration = 2000) => {
  uni.showToast({ title, icon: 'none', duration })
}
const showConfirm = (title, content, onConfirm, onCancel = null) => {
  uni.showModal({
    title,
    content,
    success: (res) => {
      if (res.confirm && onConfirm) onConfirm()
      else if (res.cancel && onCancel) onCancel()
    }
  })
}

// 响应式数据
const loading = ref(false)
const loadingText = ref('初始化中...')
const currentBaseLayer = ref('osm')
const currentTool = ref('select')
const selectedFeature = ref(null)
const mouseCoordinates = ref('0.000000, 0.000000')
const mapZoom = ref(12)

// 项目管理数据
const currentProjectName = ref('我的GIS项目')
const projectCreateTime = ref(new Date())
const allFilesSaved = ref(true)
const systemOnline = ref(true)
const isLoadingAlerts = ref(false)

// GeoServer 相关数据
const geoServerAvailable = ref(false)
const syncMode = ref('local') // 'local' 或 'server'

// GeoServer 图层管理
const userDrawingsWMSLayer = ref(null)
const wmsLayerVisible = ref(true)

// 文件管理数据
const loadedFiles = ref([])

// GPS定位相关数据
const isLocating = ref(false)
const currentLocation = ref(null)
const locationError = ref('')
const locationUpdateTime = ref('')
let locationMarker = null

// 通知相关数据
const webNavBarRef = ref(null)
const lastSafetyNotifyMap = reactive({}) // 通知冷却记录 { alertId_level_distRange: timestamp }
const SAFETY_NOTIFY_COOLDOWN = 5 * 60 * 1000 // 5分钟冷却时间

// 首页筛选相关数据
const showFilterModal = ref(false)
const showUpload = ref(false)
const currentRadius = ref(50000)
const currentLevel = ref('')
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

// 地图选点上报相关数据
const isMapSelectMode = ref(false) // 是否处于地图选点模式
const selectedReportLocation = ref(null) // 选中的上报位置
const mapSelectMarker = ref(null) // 地图选点标记

// 自动定位相关数据
const autoLocationEnabled = ref(true) // 是否启用自动定位
const isInitialLocationLoading = ref(false) // 是否正在进行初始定位

// 左侧边栏折叠状态
const sidebarCollapsed = reactive({
  project: false,      // 项目管理
  geoserver: true,     // GeoServer控制（默认折叠）
  draw: false,         // 绘制工具
  files: true,         // 文件管理（默认折叠）
  features: false,     // 要素管理
  import: true         // 数据导入（默认折叠）
})

// 路线规划相关数据
const routeMode = ref('driving') // 'driving' | 'walking'
const routing = ref(false)
const routeInfo = ref({ distance: 0, duration: 0 })
const selectedDestination = ref(null)
let routeLayer = null // 路线图层
let routeMarkersLayer = null // 起终点标记图层

// 要素样式编辑器相关数据
const showStyleEditor = ref(false)
const currentEditingFeature = ref(null)

// 从本地存储恢复自动定位设置
const loadAutoLocationSetting = () => {
  try {
    const saved = uni.getStorageSync('autoLocationEnabled')
    if (saved !== '') {
      autoLocationEnabled.value = Boolean(saved)
      console.log('📱 已恢复自动定位设置:', autoLocationEnabled.value)
    }
  } catch (error) {
    console.warn('恢复自动定位设置失败:', error)
  }
}

// 保存自动定位设置到本地存储
const saveAutoLocationSetting = () => {
  try {
    uni.setStorageSync('autoLocationEnabled', autoLocationEnabled.value)
    console.log('💾 自动定位设置已保存:', autoLocationEnabled.value)
  } catch (error) {
    console.warn('保存自动定位设置失败:', error)
  }
}

// 筛选选项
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

// 计算属性
const filteredAlerts = computed(() => {
  let result = alerts.value || []
  if (currentLevel.value) {
    result = result.filter(alert => alert.level === currentLevel.value)
  }
  return result
})

const hasActiveFilters = computed(() => {
  return currentRadius.value !== 50000 || currentLevel.value !== ''
})


// 地图实例和交互
let map = null
let vectorSource = null
let vectorLayer = null
let drawInteraction = null
let modifyInteraction = null
let snapInteraction = null
let selectInteraction = null

// 预警和避险点图层
let alertLayer = null
let alertSource = null
let alertClusterSource = null // 预警点聚合源
let shelterLayer = null
let shelterSource = null
let shelterClusterSource = null // 避险点聚合源

// 图层显示控制
const showAlertLayer = ref(true)
const showShelterLayer = ref(true)

// 加载的图层列表
const loadedLayers = reactive([])
let loadedLayerCounter = 0

// 要素管理系统
const featureFiles = reactive([])
let featureFileCounter = 0

// 已删除要素跟踪（用于服务器同步）
const deletedFeatures = reactive([])

// 绘制工具配置
const drawTools = [
  { type: 'select', name: '选择', icon: '👆', tooltip: '选择和编辑要素' },
  { type: 'Point', name: '点', icon: '📍', tooltip: '绘制点' },
  { type: 'LineString', name: '线', icon: '📏', tooltip: '绘制线条' },
  { type: 'Polygon', name: '面', icon: '⬛', tooltip: '绘制多边形' },
  { type: 'Circle', name: '圆', icon: '⭕', tooltip: '绘制圆形' }
]


// 初始化地图
const initMap = async () => {
  // 初始化时不显示加载提示，避免阻塞界面
  // loading.value = true
  // loadingText.value = '加载地图库...'

  try {
    // 性能优化：动态导入OpenLayers模块，避免阻塞首屏
    if (!Map) {
      const [
        olModule,
        olLayerModule,
        olSourceModule,
        olProjModule,
        olInteractionModule,
        olStyleModule,
        olFormatModule,
        olControlModule,
        olGeomModule,
        olFeatureModule,
        olOverlayModule,
        geotiffModule
      ] = await Promise.all([
        import('ol'),
        import('ol/layer'),
        import('ol/source'),
        import('ol/proj'),
        import('ol/interaction'),
        import('ol/style'),
        import('ol/format'),
        import('ol/control'),
        import('ol/geom'),
        import('ol/Feature'),
        import('ol/Overlay'),
        import('geotiff')
      ])

      // 赋值导入的模块
      Map = olModule.Map
      View = olModule.View
      TileLayer = olLayerModule.Tile
      VectorLayer = olLayerModule.Vector
      VectorSource = olSourceModule.Vector
      OSM = olSourceModule.OSM
      XYZ = olSourceModule.XYZ
      TileWMS = olSourceModule.TileWMS
      Cluster = olSourceModule.Cluster
      fromLonLat = olProjModule.fromLonLat
      toLonLat = olProjModule.toLonLat
      Draw = olInteractionModule.Draw
      Modify = olInteractionModule.Modify
      Snap = olInteractionModule.Snap
      Select = olInteractionModule.Select
      Style = olStyleModule.Style
      Fill = olStyleModule.Fill
      Stroke = olStyleModule.Stroke
      Circle = olStyleModule.Circle
      Text = olStyleModule.Text
      Icon = olStyleModule.Icon
      GeoJSON = olFormatModule.GeoJSON
      KML = olFormatModule.KML
      GPX = olFormatModule.GPX
      defaultControls = olControlModule.defaults
      ImageLayer = olLayerModule.Image
      Static = olSourceModule.ImageStatic
      getCenter = olModule.getCenter
      GeometryCollection = olGeomModule.GeometryCollection
      Point = olGeomModule.Point
      GeomCircle = olGeomModule.Circle
      Feature = olFeatureModule.default
      Overlay = olOverlayModule.default
      fromArrayBuffer = geotiffModule.fromArrayBuffer

      console.log('✅ OpenLayers模块加载完成')
    }

    // loadingText.value = '初始化地图...'  // 注释掉，避免显示加载提示

    // 创建矢量数据源
    vectorSource = new VectorSource()

    // 创建矢量图层
    vectorLayer = new VectorLayer({
      source: vectorSource,
      style: createDefaultStyle,
      zIndex: 999 // 确保矢量图层在最上层
    })

    // 检查 GeoServer 连接
    try {
      console.log('🔍 正在检查 GeoServer 连接...')
      geoServerAvailable.value = await geoServerService.healthCheck()
      
      if (geoServerAvailable.value) {
        console.log('✅ GeoServer 连接成功 - 端口8081')
        
        // 验证 lifeline:user_drawings 图层是否存在
        const layerExists = await geoServerService.checkLayer('lifeline', 'user_drawings')
        
        if (layerExists) {
          syncMode.value = 'server'
          console.log('✅ lifeline:user_drawings 图层验证成功')
          // WMS图层将在地图创建后添加
        } else {
          console.warn('⚠️ lifeline:user_drawings 图层不存在，使用本地模式')
          geoServerAvailable.value = false
          syncMode.value = 'local'
        }
      } else {
        console.warn('⚠️ GeoServer 不可用，使用本地模式')
        syncMode.value = 'local'
      }
    } catch (error) {
      console.warn('⚠️ GeoServer 连接检查失败:', error.message)
      geoServerAvailable.value = false
      syncMode.value = 'local'
    }

    // 创建预警点图层（带聚合功能）
    alertSource = new VectorSource()
    alertClusterSource = new Cluster({
      distance: 40, // 聚合距离（像素）
      minDistance: 20, // 最小聚合距离
      source: alertSource
    })
    alertLayer = new VectorLayer({
      source: alertClusterSource,
      style: createClusteredAlertStyle,
      zIndex: 1010 // 确保预警图层在最上层
    })

    // 创建避险点图层（带聚合功能）
    shelterSource = new VectorSource()
    shelterClusterSource = new Cluster({
      distance: 40, // 聚合距离（像素）
      minDistance: 20, // 最小聚合距离
      source: shelterSource
    })
    shelterLayer = new VectorLayer({
      source: shelterClusterSource,
      style: createClusteredShelterStyle,
      zIndex: 1005 // 避险点图层
    })

    // 创建地图（性能优化版）
    map = new Map({
      target: 'openlayers-gis-map',
      layers: [
        // 腾讯地图图层 (默认) - 添加性能优化
        new TileLayer({
          name: 'osm',
          source: new XYZ({
            url: 'https://rt{0-3}.map.gtimg.com/tile?z={z}&x={x}&y={-y}&styleid=1',
            attributions: '© 腾讯地图',
            maxZoom: 18,
            crossOrigin: 'anonymous',
            transition: 0, // 禁用瓦片过渡动画
            cacheSize: 512 // 增加缓存大小
          }),
          visible: true,
          preload: 0, // 不预加载
          useInterimTilesOnError: false // 出错时不使用临时瓦片
        }),
        // 高德地图图层 - 添加性能优化
        new TileLayer({
          name: 'amap',
          source: new XYZ({
            url: 'https://webrd0{1-4}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
            attributions: '© 高德地图',
            maxZoom: 18,
            crossOrigin: 'anonymous',
            transition: 0,
            cacheSize: 512
          }),
          visible: false,
          preload: 0,
          useInterimTilesOnError: false
        }),
        // 高德卫星图层 - 添加性能优化
        new TileLayer({
          name: 'satellite',
          source: new XYZ({
            url: 'https://webst0{1-4}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
            attributions: '© 高德地图',
            maxZoom: 18,
            crossOrigin: 'anonymous',
            transition: 0,
            cacheSize: 512
          }),
          visible: false,
          preload: 0,
          useInterimTilesOnError: false
        }),
        // 矢量图层
        vectorLayer,
        // 预警点图层
        alertLayer,
        // 避险点图层
        shelterLayer
      ],
      view: new View({
        center: fromLonLat([116.4074, 39.9042]),
        zoom: 12,
        minZoom: 3,
        maxZoom: 18,
        constrainResolution: true, // 限制分辨率，优化渲染
        smoothResolutionConstraint: false, // 禁用平滑分辨率，提升性能
        smoothExtentConstraint: false // 禁用平滑范围，提升性能
      }),
      // 禁用默认控件，只保留归属信息
      controls: defaultControls({
        zoom: false, // 禁用默认缩放按钮
        rotate: false, // 禁用旋转按钮
        attribution: true // 保留版权信息
      }),
      // 性能优化配置
      pixelRatio: 1, // 固定像素比率，避免高DPI屏幕性能问题
      moveTolerance: 1, // 鼠标移动容差，减少不必要的事件触发
      maxTilesLoading: 16 // 限制并发加载的瓦片数量，默认16
    })
    
    // 添加瓦片加载错误处理
    map.getLayers().forEach((layer) => {
      if (layer instanceof TileLayer) {
        const source = layer.getSource()
        source.on('tileloaderror', (event) => {
          console.warn('瓦片加载失败:', event)
        })
      }
    })

    // 初始化交互
    initInteractions()
    
    // 绑定事件
    bindEvents()
    
    // 如果GeoServer可用且图层存在，添加WMS图层
    if (geoServerAvailable.value && syncMode.value === 'server') {
      try {
        addUserDrawingsWMSLayer()
      } catch (error) {
        console.error('❌ 添加WMS图层失败:', error)
      }
    }
    
    // 强制刷新地图视图
    setTimeout(() => {
      map.updateSize()
      console.log('✅ GIS地图初始化完成，当前图层:', currentBaseLayer.value)

      // 地图初始化完成，关闭加载提示
      loading.value = false

      // 加载预警和避险点数据
      loadAlertMarkers()

      // 尝试获取真实避险点数据，如果失败则使用现有数据
      setTimeout(async () => {
        try {
          console.log('🗺️ 地图初始化完成，尝试获取避险点数据...')
          await loadShelterMarkers()
        } catch (error) {
          console.warn('初始化时获取避险点数据失败:', error)
        }
      }, 500)

      // 从GeoServer加载数据（如果可用）
      if (geoServerAvailable.value && syncMode.value === 'server') {
        setTimeout(() => {
          loadDataFromGeoServer()
        }, 1000)
      }
    }, 100)

    loading.value = false

  } catch (error) {
    console.error('❌ 地图初始化失败:', error)
    loading.value = false
    uni.showToast({
      title: '地图初始化失败',
      icon: 'none'
    })
  }
}

// 初始化交互
const initInteractions = () => {
  // 选择交互
  selectInteraction = new Select({
    style: createSelectedStyle
  })
  map.addInteraction(selectInteraction)

  // 修改交互
  modifyInteraction = new Modify({
    features: selectInteraction.getFeatures()
  })
  map.addInteraction(modifyInteraction)

  // 捕获交互
  snapInteraction = new Snap({
    source: vectorSource
  })
  map.addInteraction(snapInteraction)

  // 选择事件
  selectInteraction.on('select', (event) => {
    if (event.selected.length > 0) {
      selectedFeature.value = event.selected[0]
      // 高亮对应的文件项
      const featureId = event.selected[0].getId()
      console.log('选中要素:', featureId)
    } else {
      selectedFeature.value = null
    }
  })

  // 修改事件
  modifyInteraction.on('modifyend', (event) => {
    // 更新修改后的要素坐标数量
    const modifiedFeatures = event.features.getArray()
    modifiedFeatures.forEach(feature => {
      const fileId = feature.getId()
      const file = featureFiles.find(f => f.id === fileId)
      if (file) {
        file.coordinates = getFeatureCoordinateCount(feature)
        file.saved = false // 标记为未保存
      }
    })
  })
}

// 节流函数 - 优化高频事件性能
const throttle = (func, limit) => {
  let inThrottle
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// 防抖函数 - 优化高频事件性能
const debounce = (func, wait) => {
  let timeout
  return function(...args) {
    clearTimeout(timeout)
    timeout = setTimeout(() => func.apply(this, args), wait)
  }
}

// 绑定地图事件（性能优化版）
const bindEvents = () => {
  // 鼠标移动事件 - 使用节流优化（50ms更新一次坐标）
  const updateCoordinates = throttle((event) => {
    const coordinate = toLonLat(event.coordinate)
    mouseCoordinates.value = `${coordinate[0].toFixed(6)}, ${coordinate[1].toFixed(6)}`
  }, 50)

  // 鼠标悬停效果 - 使用节流优化（100ms检查一次）
  const updateCursor = throttle((event) => {
    try {
      const pixel = event.pixel
      const hit = map.hasFeatureAtPixel(pixel, {
        layerFilter: (layer) => layer === alertLayer || layer === shelterLayer,
        // 添加命中容差，减少精确检测的性能消耗
        hitTolerance: 5
      })
      
      const target = map.getTarget()
      if (target && target.style) {
        target.style.cursor = hit ? 'pointer' : ''
      }
    } catch (error) {
      // 静默处理鼠标移动事件错误，避免控制台污染
    }
  }, 100)

  // 合并鼠标移动事件处理（减少事件监听器数量）
  map.on('pointermove', (event) => {
    updateCoordinates(event)
    updateCursor(event)
  })

  // 缩放变化事件 - 使用防抖优化
  if (map && map.getView()) {
    const updateZoom = debounce(() => {
      if (map && map.getView()) {
        mapZoom.value = map.getView().getZoom()
      }
    }, 100)
    
    map.getView().on('change:resolution', updateZoom)
  }

  // 要素添加事件
  vectorSource.on('addfeature', () => {
    // 要素计数已移除，可以在这里添加其他逻辑
  })

  // 要素移除事件
  vectorSource.on('removefeature', () => {
    // 要素计数已移除，可以在这里添加其他逻辑
  })

  // 地图点击事件 - 处理预警和避险点点击、地图选点上报
  map.on('click', (event) => {
    const coordinate = event.coordinate
    const pixel = event.pixel
    
    // 如果处于地图选点模式，处理选点上报
    if (isMapSelectMode.value) {
      handleMapSelect(coordinate)
      return
    }
    
    // 检查点击的要素（添加命中容差优化性能，处理聚合）
    map.forEachFeatureAtPixel(pixel, (feature, layer) => {
      if (layer === alertLayer) {
        handleAlertClusterClick(feature, coordinate)
        return true
      } else if (layer === shelterLayer) {
        handleShelterClusterClick(feature, coordinate)
        return true
      }
    }, {
      hitTolerance: 5 // 添加5像素容差
    })
  })
  
  // 添加地图移动结束事件 - 优化渲染
  map.on('moveend', debounce(() => {
    // 移动结束后可以触发一些更新操作
    // 例如更新可见区域内的数据
  }, 200))
}

// 创建默认样式
const createDefaultStyle = (feature) => {
  const geometry = feature.getGeometry()
  const geometryType = geometry.getType()

  const styles = {
    'Point': new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: '#ff6b6b' }),
        stroke: new Stroke({ color: '#ffffff', width: 2 })
      })
    }),
    'LineString': new Style({
      stroke: new Stroke({ 
        color: '#4ecdc4', 
        width: 3,
        lineCap: 'round',
        lineJoin: 'round'
      })
    }),
    'Polygon': new Style({
      fill: new Fill({ color: 'rgba(45, 156, 219, 0.3)' }),
      stroke: new Stroke({ color: '#2d9cdb', width: 2 })
    }),
    'Circle': new Style({
      fill: new Fill({ color: 'rgba(155, 89, 182, 0.3)' }),
      stroke: new Stroke({ color: '#9b59b6', width: 2 })
    })
  }

  return styles[geometryType] || styles['Point']
}

// 创建隐藏样式（返回空样式数组以完全隐藏要素）
const createHiddenStyle = () => {
  return [] // 返回空数组会让要素完全不显示
}

// 创建选中样式
const createSelectedStyle = (feature) => {
  const geometry = feature.getGeometry()
  const geometryType = geometry.getType()

  const styles = {
    'Point': new Style({
      image: new Circle({
        radius: 10,
        fill: new Fill({ color: '#007AFF' }),
        stroke: new Stroke({ color: '#ffffff', width: 3 })
      })
    }),
    'LineString': new Style({
      stroke: new Stroke({ 
        color: '#007AFF', 
        width: 4,
        lineCap: 'round',
        lineJoin: 'round'
      })
    }),
    'Polygon': new Style({
      fill: new Fill({ color: 'rgba(0, 122, 255, 0.4)' }),
      stroke: new Stroke({ color: '#007AFF', width: 3 })
    }),
    'Circle': new Style({
      fill: new Fill({ color: 'rgba(0, 122, 255, 0.4)' }),
      stroke: new Stroke({ color: '#007AFF', width: 3 })
    })
  }

  return styles[geometryType] || styles['Point']
}

// 创建预警点样式
const createAlertStyle = (feature) => {
  return new Style({
    image: new Icon({
      src: '/static/灾害点.png',
      scale: 0.12,
      anchor: [0.5, 0.5],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction'
    }),
    zIndex: 1000
  })
}

// 创建避险点样式
const createShelterStyle = (feature) => {
  return new Style({
    image: new Icon({
      src: '/static/避险点.png',
      scale: 0.12,
      anchor: [0.5, 0.5],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction'
    }),
    zIndex: 900
  })
}

// 聚合预警点样式（根据聚合数量动态调整）
const createClusteredAlertStyle = (feature) => {
  const features = feature.get('features')
  const size = features.length

  // 如果只有一个点，使用原始样式
  if (size === 1) {
    return createAlertStyle(features[0])
  }

  // 聚合样式 - 使用图标加数字
  let scale = 0.15
  let fontSize = '12px'

  if (size >= 10) {
    scale = 0.20
    fontSize = '14px'
  } else if (size >= 5) {
    scale = 0.18
    fontSize = '13px'
  }

  return new Style({
    image: new Icon({
      src: '/static/灾害点.png',
      scale: scale,
      anchor: [0.5, 0.5],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction'
    }),
    text: new Text({
      text: size.toString(),
      font: `bold ${fontSize} sans-serif`,
      fill: new Fill({ color: '#ffffff' }),
      stroke: new Stroke({
        color: '#d32f2f',
        width: 3
      }),
      offsetY: -25,
      backgroundFill: new Fill({ color: '#d32f2f' }),
      padding: [2, 4, 2, 4]
    }),
    zIndex: 1000
  })
}

// 聚合避险点样式（根据聚合数量动态调整）
const createClusteredShelterStyle = (feature) => {
  const features = feature.get('features')
  const size = features.length

  // 如果只有一个点，使用原始样式
  if (size === 1) {
    return createShelterStyle(features[0])
  }

  // 聚合样式 - 使用图标加数字
  let scale = 0.15
  let fontSize = '12px'

  if (size >= 10) {
    scale = 0.20
    fontSize = '14px'
  } else if (size >= 5) {
    scale = 0.18
    fontSize = '13px'
  }

  return new Style({
    image: new Icon({
      src: '/static/避险点.png',
      scale: scale,
      anchor: [0.5, 0.5],
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction'
    }),
    text: new Text({
      text: size.toString(),
      font: `bold ${fontSize} sans-serif`,
      fill: new Fill({ color: '#ffffff' }),
      stroke: new Stroke({
        color: '#2196F3',
        width: 3
      }),
      offsetY: -25,
      backgroundFill: new Fill({ color: '#2196F3' }),
      padding: [2, 4, 2, 4]
    }),
    zIndex: 900
  })
}

// 加载预警标记
const loadAlertMarkers = () => {
  if (!alertSource || !alerts.value) return
  
  // 清空现有标记
  alertSource.clear()
  
  alerts.value.forEach((alert, index) => {
    let coordinates = null
    
    // 尝试解析坐标信息
    if (alert.region && alert.region.coordinates) {
      if (alert.region.coordinates.lat && alert.region.coordinates.lng) {
        coordinates = [alert.region.coordinates.lng, alert.region.coordinates.lat]
      }
    } else if (alert.coordinates) {
      // 直接从coordinates字段获取
      coordinates = Array.isArray(alert.coordinates) ? alert.coordinates : 
                   [alert.coordinates.lng || alert.coordinates.longitude, 
                    alert.coordinates.lat || alert.coordinates.latitude]
    }
    
    // 如果没有坐标，使用默认位置（地图中心附近的随机位置）
    if (!coordinates || coordinates.length !== 2) {
      const center = toLonLat(map.getView().getCenter())
      const offsetLng = (Math.random() - 0.5) * 0.01 // ±0.005度范围内
      const offsetLat = (Math.random() - 0.5) * 0.01
      coordinates = [center[0] + offsetLng, center[1] + offsetLat]
      console.warn(`预警 "${alert.title}" 缺少位置信息，使用随机位置:`, coordinates)
    }
    
    // 创建预警点要素
    const alertFeature = new Feature({
      geometry: new Point(fromLonLat(coordinates)),
      id: `alert_${index}`,
      type: 'alert',
      title: alert.title,
      description: alert.description,
      level: alert.level,
      time: alert.time,
      status: alert.status,
      alertData: alert
    })
    
    alertFeature.setId(`alert_${index}`)
    alertSource.addFeature(alertFeature)
  })
  
  console.log(`✅ 已加载 ${alerts.value.length} 个预警标记`)
}

// 获取真实的避险点数据
const fetchRealShelterData = async () => {
  try {
    // 检查地图实例是否存在
    if (!map || !map.getView()) {
      console.warn('⚠️ 地图未初始化，无法获取避险点数据')
      return
    }

    // 获取当前地图中心位置
    const center = map.getView().getCenter()
    const lonlat = toLonLat(center)

    console.log('🔍 正在获取真实避险点数据，中心位置:', lonlat)

    const result = await refreshNearbySheltersShared({
      lat: lonlat[1],
      lng: lonlat[0],
      force: false
    })

    const realShelters = Array.isArray(result?.list) ? result.list : []

    console.log(`✅ 获取到 ${realShelters.length} 个真实避险点数据`)
    return realShelters

  } catch (error) {
    console.warn('⚠️ 获取真实避险点数据失败:', error)

    // 如果获取失败，返回现有数据
    return shelters.value || []
  }
}

// 距离格式化函数（从map.vue借用）
const formatDistance = (distance) => {
  if (!distance || typeof distance !== 'number' || distance <= 0) return '—'
  if (distance < 1000) return `${Math.round(distance)}米`
  const km = distance / 1000
  const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10
  return `${value}公里`
}

// 加载避险点标记（使用真实坐标）
const loadShelterMarkers = async () => {
  if (!shelterSource) return
  
  // 清空现有标记
  shelterSource.clear()
  
  // 获取或使用现有的避险点数据
  let shelterData = shelters.value || []
  
  // 如果没有避险点数据或数据缺少坐标，尝试获取真实数据
  const needsFetch = !shelterData.length || 
    shelterData.some(s => !s.location || typeof s.location.lat !== 'number')
  
  if (needsFetch) {
    console.log('🔄 避险点数据缺失或坐标不完整，获取真实数据...')
    shelterData = await fetchRealShelterData()
  }
  
  if (!shelterData.length) {
    console.log('⚠️ 没有避险点数据可显示')
    return
  }
  
  shelterData.forEach((shelter, index) => {
    let coordinates = null
    
    // 优先使用location字段的坐标
    if (shelter.location && 
        typeof shelter.location.lat === 'number' && 
        typeof shelter.location.lng === 'number') {
      coordinates = [shelter.location.lng, shelter.location.lat]
    } 
    // 次选coordinates字段
    else if (shelter.coordinates && Array.isArray(shelter.coordinates)) {
      coordinates = shelter.coordinates
    }
    // 再次选其他可能的坐标字段
    else if (shelter.coordinates && 
             typeof shelter.coordinates.lng === 'number' && 
             typeof shelter.coordinates.lat === 'number') {
      coordinates = [shelter.coordinates.lng, shelter.coordinates.lat]
    }
    
    // 如果仍然没有有效坐标，跳过此避险点
    if (!coordinates || coordinates.length !== 2 || 
        typeof coordinates[0] !== 'number' || typeof coordinates[1] !== 'number') {
      console.warn(`⚠️ 避险点 "${shelter.name}" 缺少有效坐标信息，跳过显示`)
      return
    }
    
    // 创建避险点要素
    const shelterFeature = new Feature({
      geometry: new Point(fromLonLat(coordinates)),
      id: `shelter_${index}`,
      type: 'shelter',
      name: shelter.name,
      address: shelter.address,
      distance: shelter.distance,
      status: shelter.status || 'available',
      statusText: shelter.statusText || '可用',
      shelterData: shelter
    })
    
    shelterFeature.setId(`shelter_${index}`)
    shelterSource.addFeature(shelterFeature)
  })
  
  const loadedCount = shelterSource.getFeatures().length
  console.log(`✅ 已加载 ${loadedCount} 个避险点标记（使用真实坐标）`)
  
  if (loadedCount === 0) {
    uni.showToast({
      title: '附近暂无避险点数据',
      icon: 'none',
      duration: 2000
    })
  }
}

// 处理预警点聚合点击
const handleAlertClusterClick = (clusterFeature, coordinate) => {
  const features = clusterFeature.get('features')
  
  if (!features || features.length === 0) return
  
  // 如果只有一个要素，直接显示详情
  if (features.length === 1) {
    showAlertDetails(features[0])
    return
  }
  
  // 如果聚合数量较少（<=5），显示列表让用户选择
  if (features.length <= 5) {
    const items = features.map((f, index) => {
      const title = f.get('title') || '未命名预警'
      const level = f.get('level') || 'low'
      const levelText = getLevelText(level)
      return `${index + 1}. [${levelText}] ${title}`
    })
    
    uni.showActionSheet({
      itemList: items,
      success: (res) => {
        if (res.tapIndex >= 0 && res.tapIndex < features.length) {
          showAlertDetails(features[res.tapIndex])
        }
      }
    })
  } else {
    // 如果聚合数量较多，放大地图以分散聚合
    const view = map.getView()
    const currentZoom = view.getZoom()
    
    view.animate({
      center: coordinate,
      zoom: Math.min(currentZoom + 2, 18),
      duration: 500
    })
    
    showSuccess(`该区域有 ${features.length} 个预警，已放大地图`)
  }
}

// 处理避险点聚合点击
const handleShelterClusterClick = (clusterFeature, coordinate) => {
  const features = clusterFeature.get('features')
  
  if (!features || features.length === 0) return
  
  // 如果只有一个要素，直接显示详情
  if (features.length === 1) {
    showShelterDetails(features[0])
    return
  }
  
  // 如果聚合数量较少（<=5），显示列表让用户选择
  if (features.length <= 5) {
    const items = features.map((f, index) => {
      const name = f.get('name') || '未命名避险点'
      const status = f.get('status') || 'available'
      const statusText = status === 'available' ? '可用' : '不可用'
      return `${index + 1}. ${name} [${statusText}]`
    })
    
    uni.showActionSheet({
      itemList: items,
      success: (res) => {
        if (res.tapIndex >= 0 && res.tapIndex < features.length) {
          showShelterDetails(features[res.tapIndex])
        }
      }
    })
  } else {
    // 如果聚合数量较多，放大地图以分散聚合
    const view = map.getView()
    const currentZoom = view.getZoom()
    
    view.animate({
      center: coordinate,
      zoom: Math.min(currentZoom + 2, 18),
      duration: 500
    })
    
    showSuccess(`该区域有 ${features.length} 个避险点，已放大地图`)
  }
}

// 显示预警详情
const showAlertDetails = (feature) => {
  const alertData = feature.get('alertData')
  const title = feature.get('title')
  const description = feature.get('description')
  const level = feature.get('level')
  const time = feature.get('time')
  const status = feature.get('status')
  
  const levelText = {
    'critical': '紧急',
    'high': '高风险',
    'medium': '中风险',
    'low': '低风险'
  }[level] || level
  
  uni.showModal({
    title: `预警详情 - ${levelText}`,
    content: `标题：${title}\n\n详情：${description}\n\n时间：${time}\n状态：${status}`,
    confirmText: '查看路线',
    cancelText: '关闭',
    success: (res) => {
      if (res.confirm) {
        // 缩放到预警位置
        const coords = feature.getGeometry().getCoordinates()
        map.getView().animate({
          center: coords,
          zoom: Math.max(map.getView().getZoom(), 15),
          duration: 1000
        })
      }
    }
  })
}

// 显示避险点详情
const showShelterDetails = (feature) => {
  const shelterData = feature.get('shelterData')
  const name = feature.get('name')
  const address = feature.get('address')
  const distance = feature.get('distance')
  const status = feature.get('status')
  const statusText = feature.get('statusText')
  
  uni.showModal({
    title: '避险点信息',
    content: `名称：${name}\n\n地址：${address}\n\n距离：${distance}\n\n状态：${statusText}`,
    confirmText: '导航前往',
    cancelText: '关闭',
    success: (res) => {
      if (res.confirm) {
        // 设置选中的避险点并缩放到位置
        setSelectedShelter(shelterData)
        const coords = feature.getGeometry().getCoordinates()
        map.getView().animate({
          center: coords,
          zoom: Math.max(map.getView().getZoom(), 16),
          duration: 1000
        })
        
        uni.showToast({
          title: '已选择避险点',
          icon: 'success'
        })
      }
    }
  })
}

// 切换预警图层显示
const toggleAlertLayer = () => {
  showAlertLayer.value = !showAlertLayer.value
  if (alertLayer) {
    alertLayer.setVisible(showAlertLayer.value)
  }
  
  uni.showToast({
    title: `预警图层已${showAlertLayer.value ? '显示' : '隐藏'}`,
    icon: 'success',
    duration: 1500
  })
}

// 切换避险点图层显示
const toggleShelterLayer = () => {
  showShelterLayer.value = !showShelterLayer.value
  if (shelterLayer) {
    shelterLayer.setVisible(showShelterLayer.value)
  }
  
  uni.showToast({
    title: `避险点图层已${showShelterLayer.value ? '显示' : '隐藏'}`,
    icon: 'success',
    duration: 1500
  })
}

// 缩放到所有预警点
const zoomToAllAlerts = () => {
  if (!alertSource || alerts.value.length === 0) return
  
  const extent = alertSource.getExtent()
  if (extent && extent.every(coord => isFinite(coord))) {
    map.getView().fit(extent, {
      padding: [50, 50, 50, 50],
      duration: 1000,
      maxZoom: 15
    })
    
    uni.showToast({
      title: `已显示全部 ${alerts.value.length} 个预警点`,
      icon: 'success'
    })
  } else {
    uni.showToast({
      title: '暂无预警点位置信息',
      icon: 'none'
    })
  }
}

// 手动刷新避险点数据
const refreshShelterData = async () => {
  try {
    uni.showLoading({ title: '获取最新避险点数据...' })

    // 强制获取最新数据
    const center = map.getView().getCenter()
    const lonlat = toLonLat(center)

    const result = await refreshNearbySheltersShared({
      lat: lonlat[1],
      lng: lonlat[0],
      force: true
    })

    const realShelters = Array.isArray(result?.list) ? result.list : []

    // 重新加载地图标记
    await loadShelterMarkers()

    uni.hideLoading()

    if (realShelters.length > 0) {
      uni.showToast({
        title: `已更新 ${realShelters.length} 个避险点`,
        icon: 'success',
        duration: 2000
      })
    } else {
      uni.showToast({
        title: '附近暂无避险点',
        icon: 'none',
        duration: 2000
      })
    }
    
  } catch (error) {
    uni.hideLoading()
    console.error('刷新避险点数据失败:', error)
    
    let errorMsg = '获取避险点数据失败'
    if (error.message) {
      if (error.message.includes('请求过于频繁')) {
        errorMsg = error.message
      } else if (error.message.includes('网络')) {
        errorMsg = '网络连接失败，请检查网络'
      } else if (error.message.includes('超时')) {
        errorMsg = '请求超时，请重试'
      }
    }
    
    uni.showToast({
      title: errorMsg,
      icon: 'none',
      duration: 2500
    })
  }
}

// 缩放到所有避险点
const zoomToAllShelters = () => {
  if (!shelterSource || shelters.value.length === 0) return
  
  const extent = shelterSource.getExtent()
  if (extent && extent.every(coord => isFinite(coord))) {
    map.getView().fit(extent, {
      padding: [50, 50, 50, 50],
      duration: 1000,
      maxZoom: 15
    })
    
    uni.showToast({
      title: `已显示全部 ${shelters.value.length} 个避险点`,
      icon: 'success'
    })
  } else {
    uni.showToast({
      title: '暂无避险点位置信息',
      icon: 'none'
    })
  }
}

// 切换基础图层
const switchBaseLayer = () => {
  console.log('切换图层到:', currentBaseLayer.value)
  map.getLayers().getArray().forEach(layer => {
    const name = layer.get('name')
    if (name) {
      const isVisible = name === currentBaseLayer.value
      layer.setVisible(isVisible)
      if (isVisible) {
        console.log('✅ 激活图层:', name)
      }
    }
  })
  // 刷新地图
  map.updateSize()
}

// 切换到指定图层
const switchToLayer = (layerKey) => {
  currentBaseLayer.value = layerKey
  switchBaseLayer()
  uni.showToast({
    title: `已切换到${layerKey === 'osm' ? '腾讯地图' : layerKey === 'amap' ? '高德地图' : '卫星图'}`,
    icon: 'success',
    duration: 1500
  })
}

// 切换绘制工具面板
const toggleDrawTools = () => {
  showDrawTools.value = !showDrawTools.value
}

// 地图缩放工具函数（合并优化）
const adjustZoom = (delta) => {
  if (!map || !map.getView()) {
    console.warn('⚠️ 地图未初始化')
    return
  }
  
  const view = map.getView()
  const currentZoom = view.getZoom()
  const newZoom = delta > 0 
    ? Math.min(currentZoom + delta, 18) 
    : Math.max(currentZoom + delta, 3)
  
  view.animate({ zoom: newZoom, duration: 250 })
}

// 放大地图
const zoomIn = () => adjustZoom(1)

// 缩小地图
const zoomOut = () => adjustZoom(-1)

// 设置绘制工具
const setDrawTool = (toolType) => {
  // 移除当前绘制交互
  if (drawInteraction) {
    map.removeInteraction(drawInteraction)
    drawInteraction = null
  }

  currentTool.value = toolType

  if (toolType === 'select') {
    return
  }

  // 创建新的绘制交互
  drawInteraction = new Draw({
    source: vectorSource,
    type: toolType === 'Circle' ? 'Circle' : toolType
  })

  // 绘制完成事件
  drawInteraction.on('drawend', (event) => {
    const feature = event.feature
    const featureId = `${toolType}_${Date.now()}`
    
    feature.setId(featureId)
    feature.setProperties({
      name: `${toolType}_${Date.now()}`,
      type: toolType,
      createTime: new Date().toISOString(),
      description: '',
      fileId: featureId // 关联文件ID
    })

    // 自动创建要素文件项
    createFeatureFile(feature, toolType)

    console.log('✅ 绘制完成:', toolType)
  })

  map.addInteraction(drawInteraction)
}

// 处理加载按钮点击
const handleLoadClick = () => {
  console.log('📁 点击加载按钮')
  
  // #ifdef H5
  createFileInput()
  // #endif
  
  // #ifdef MP-WEIXIN
  uni.showToast({
    title: '小程序暂不支持此功能',
    icon: 'none'
  })
  // #endif
}

// 清理临时input元素（提取公共函数）
const cleanupInputElement = (input) => {
  setTimeout(() => {
    try {
      if (document.body.contains(input)) {
        document.body.removeChild(input)
      }
    } catch (err) {
      console.warn('清理input元素失败:', err)
    }
  }, 100)
}

// 创建文件输入并触发（优化版）
const createFileInput = () => {
  console.log('🔧 创建文件输入元素')
  
  try {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.geojson,.json,.kml,.gpx,.tiff,.tif,.png,.jpg,.jpeg'
    input.style.cssText = 'position: absolute; top: -9999px; left: -9999px; opacity: 0;'
    
    input.onchange = (e) => {
      console.log('📄 文件已选择:', e.target.files)
      if (e.target.files && e.target.files.length > 0) {
        handleFileUpload(e)
      }
      cleanupInputElement(input)
    }
    
    input.oncancel = () => {
      console.log('❌ 用户取消选择文件')
      cleanupInputElement(input)
    }
    
    document.body.appendChild(input)
    console.log('✅ 文件输入元素已添加到DOM')
    
    // 立即触发点击
    requestAnimationFrame(() => {
      try {
        input.click()
        console.log('✅ 已触发文件选择对话框')
      } catch (clickError) {
        console.error('❌ 触发点击失败:', clickError)
        uni.showToast({
          title: '打开文件选择失败',
          icon: 'none'
        })
      }
    })
  } catch (error) {
    console.error('❌ 创建文件输入失败:', error)
    uni.showToast({
      title: '功能初始化失败',
      icon: 'none'
    })
  }
}

// 处理文件上传
const handleFileUpload = (event) => {
  // #ifdef H5
  console.log('📂 处理文件上传事件', event)
  
  const files = event.target.files
  
  if (!files || files.length === 0) {
    console.log('❌ 没有选择文件')
    return
  }

  const file = files[0]
  const fileName = file.name
  const fileSize = (file.size / 1024).toFixed(2) + ' KB'
  const fileExt = fileName.substring(fileName.lastIndexOf('.')).toLowerCase()

  console.log(`📄 文件信息: 名称=${fileName}, 大小=${fileSize}, 类型=${fileExt}`)

  loading.value = true
  loadingText.value = `正在加载 ${fileName}...`

  const reader = new FileReader()

  // 根据文件类型选择读取方式
  if (['.tiff', '.tif'].includes(fileExt)) {
    console.log('🖼️ 识别为GeoTIFF文件，使用ArrayBuffer读取')
    reader.onload = (e) => {
      console.log('✅ GeoTIFF文件读取完成，数据大小:', e.target.result.byteLength)
      loadGeoTIFFFile(e.target.result, fileName)
    }
    reader.readAsArrayBuffer(file)
  } else if (['.png', '.jpg', '.jpeg'].includes(fileExt)) {
    console.log('🖼️ 识别为普通影像文件，读取为DataURL')
    reader.onload = (e) => {
      console.log('✅ 影像文件读取完成，数据大小:', e.target.result.length)
      loadImageFile(e.target.result, fileName)
    }
    reader.readAsDataURL(file)
  } else if (['.geojson', '.json', '.kml', '.gpx'].includes(fileExt)) {
    console.log('📊 识别为矢量数据文件，读取为文本')
    reader.onload = (e) => {
      const content = e.target.result
      console.log('✅ 矢量文件读取完成，内容长度:', content.length)
      console.log('内容预览:', content.substring(0, 200))
      loadVectorFile(content, fileName, fileExt)
    }
    reader.readAsText(file, 'UTF-8')
  } else {
    loading.value = false
    console.error(`❌ 不支持的文件格式: ${fileExt}`)
    uni.showToast({
      title: `不支持的格式: ${fileExt}`,
      icon: 'none',
      duration: 2000
    })
    return
  }

  reader.onerror = (error) => {
    loading.value = false
    console.error('❌ 文件读取失败:', error)
    uni.showToast({
      title: '文件读取失败',
      icon: 'none'
    })
  }

  // 清空input，允许重复上传同一文件
  try {
    event.target.value = ''
  } catch (e) {
    console.warn('清空input值失败:', e)
  }
  // #endif
}

// 加载矢量数据文件
const loadVectorFile = (content, fileName, fileExt) => {
  // #ifdef H5
  console.log(`📊 开始加载矢量文件: ${fileName}`)
  
  try {
    // 检查地图是否已初始化
    if (!map) {
      console.error('❌ 地图对象为空')
      throw new Error('地图未初始化，请稍后再试')
    }
    
    console.log('✅ 地图对象存在，准备解析数据')
    
    let features = []
    let format = null

    if (fileExt === '.geojson' || fileExt === '.json') {
      console.log('📝 解析GeoJSON格式')
      format = new GeoJSON()
      const jsonData = JSON.parse(content)
      console.log('✅ JSON解析成功，开始读取要素')
      
      // 智能检测坐标系统
      const isWebMercator = detectWebMercatorCoordinates(jsonData)
      console.log(`🔍 检测到坐标系: ${isWebMercator ? 'EPSG:3857 (Web墨卡托)' : 'EPSG:4326 (经纬度)'}`)
      
      features = format.readFeatures(jsonData, {
        dataProjection: isWebMercator ? 'EPSG:3857' : 'EPSG:4326',
        featureProjection: 'EPSG:3857'
      })
      console.log(`✅ 读取到 ${features.length} 个要素`)
    } else if (fileExt === '.kml') {
      console.log('📝 解析KML格式')
      format = new KML({
        extractStyles: true
      })
      features = format.readFeatures(content, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857'
      })
      console.log(`✅ 读取到 ${features.length} 个要素`)
    } else if (fileExt === '.gpx') {
      console.log('📝 解析GPX格式')
      format = new GPX()
      features = format.readFeatures(content, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857'
      })
      console.log(`✅ 读取到 ${features.length} 个要素`)
    } else {
      throw new Error(`不支持的文件格式: ${fileExt}`)
    }

    if (features.length === 0) {
      throw new Error('文件中没有找到地理要素')
    }

    // 为每个要素添加默认属性
    features.forEach((feature, index) => {
      if (!feature.getId()) {
        feature.setId(`loaded_${Date.now()}_${index}`)
      }
      feature.set('source', fileName)
      feature.set('loadTime', new Date().toISOString())
    })

    console.log('🗺️ 创建新的矢量图层')
    // 创建新的矢量图层
    const newSource = new VectorSource({
      features: features
    })

    const newLayer = new VectorLayer({
      source: newSource,
      style: createDefaultStyle,
      zIndex: 1000 + loadedLayerCounter
    })

    console.log('➕ 添加图层到地图')
    map.addLayer(newLayer)
    loadedLayerCounter++

    // 记录加载的图层
    const layerId = `layer_${Date.now()}`
    loadedLayers.push({
      id: layerId,
      name: fileName,
      type: 'vector',
      layer: newLayer,
      visible: true,
      featureCount: features.length
    })

    // 添加到文件管理列表
    newLayer.set('fileId', layerId)
    newLayer.set('isDataLayer', true)
    
    const extent = newSource.getExtent()
    loadedFiles.value.push({
      id: layerId,
      name: fileName,
      type: fileExt.replace('.', ''),
      size: `${features.length} 个要素`,
      visible: true,
      extent: extent
    })

    console.log('📏 缩放到数据范围')
    // 缩放到数据范围
    try {
      const extent = newSource.getExtent()
      console.log('数据范围:', extent)
      map.getView().fit(extent, { 
        padding: [50, 50, 50, 50], 
        duration: 500,
        maxZoom: 16
      })
    } catch (extentError) {
      console.warn('⚠️ 缩放到数据范围失败:', extentError)
    }

    loading.value = false
    uni.showToast({
      title: `成功加载 ${features.length} 个要素`,
      icon: 'success',
      duration: 2000
    })

    console.log(`✅ 矢量文件加载完成: ${fileName}, 要素数: ${features.length}`)
  } catch (error) {
    loading.value = false
    console.error('❌ 加载矢量文件失败:', error)
    console.error('错误详情:', error.stack)
    uni.showToast({
      title: `加载失败: ${error.message}`,
      icon: 'none',
      duration: 3000
    })
  }
  // #endif
}

// 加载GeoTIFF文件
const loadGeoTIFFFile = async (arrayBuffer, fileName) => {
  // #ifdef H5
  console.log(`🗺️ 开始解析GeoTIFF文件: ${fileName}`)
  
  try {
    if (!map) {
      throw new Error('地图未初始化，请稍后再试')
    }

    // 解析GeoTIFF
    console.log('📊 解析GeoTIFF数据...')
    let tiff, image, width, height, bbox
    
    try {
      tiff = await fromArrayBuffer(arrayBuffer)
      image = await tiff.getImage()
      
      // 获取影像信息
      width = image.getWidth()
      height = image.getHeight()
      bbox = image.getBoundingBox()
      
      console.log(`✅ GeoTIFF解析成功: ${width}x${height}, 边界:`, bbox)
    } catch (parseError) {
      console.error('❌ GeoTIFF解析失败:', parseError.message)
      
      // 如果是字节序问题，提供转换建议
      if (parseError.message.includes('byte order')) {
        throw new Error('文件字节序不兼容。\n\n建议使用GDAL转换:\ngdal_translate -co COMPRESS=LZW input.tif output.tif')
      }
      
      throw new Error(`GeoTIFF解析失败: ${parseError.message}`)
    }
    
    // 读取栅格数据
    const rasters = await image.readRasters()
    console.log('✅ 栅格数据读取成功')
    
    // 创建Canvas来渲染影像
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    // 设置willReadFrequently优化多次读取性能
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    
    // 将栅格数据绘制到Canvas
    const imageData = ctx.createImageData(width, height)
    const data = imageData.data
    
    console.log(`🎨 渲染影像: ${rasters.length} 个波段`)
    
    // 单波段影像
    if (rasters.length === 1) {
      const raster = rasters[0]
      
      // 找出数据范围用于归一化
      let min = Infinity
      let max = -Infinity
      for (let i = 0; i < raster.length; i++) {
        const value = raster[i]
        if (value < min) min = value
        if (value > max) max = value
      }
      
      console.log(`数据范围: ${min} - ${max}`)
      
      // 归一化并渲染
      const range = max - min
      for (let i = 0; i < raster.length; i++) {
        const value = raster[i]
        // 归一化到0-255
        const normalized = range > 0 ? Math.round(((value - min) / range) * 255) : value
        const pixelIndex = i * 4
        
        // 对于分类结果，使用色彩映射
        if (fileName.includes('分类') || fileName.includes('class')) {
          const color = getClassColor(value)
          data[pixelIndex] = color[0]     // R
          data[pixelIndex + 1] = color[1] // G
          data[pixelIndex + 2] = color[2] // B
          data[pixelIndex + 3] = 255      // A
        } else {
          // 灰度影像
          data[pixelIndex] = normalized     // R
          data[pixelIndex + 1] = normalized // G
          data[pixelIndex + 2] = normalized // B
          data[pixelIndex + 3] = 255        // A
        }
      }
    }
    // RGB影像
    else if (rasters.length >= 3) {
      const r = rasters[0]
      const g = rasters[1]
      const b = rasters[2]
      
      // 归一化RGB值
      let maxVal = 0
      for (let i = 0; i < r.length; i++) {
        maxVal = Math.max(maxVal, r[i], g[i], b[i])
      }
      
      const scale = maxVal > 255 ? 255 / maxVal : 1
      console.log(`RGB缩放比例: ${scale}`)
      
      for (let i = 0; i < r.length; i++) {
        const pixelIndex = i * 4
        data[pixelIndex] = Math.round(r[i] * scale)
        data[pixelIndex + 1] = Math.round(g[i] * scale)
        data[pixelIndex + 2] = Math.round(b[i] * scale)
        data[pixelIndex + 3] = 255
      }
    }
    
    console.log('✅ 影像数据渲染到Canvas完成')
    
    ctx.putImageData(imageData, 0, 0)
    const dataUrl = canvas.toDataURL('image/png')
    
    console.log('✅ Canvas渲染完成，转换为DataURL')
    
    // 计算地理范围（GeoTIFF的bbox格式: [minX, minY, maxX, maxY]）
    console.log('原始GeoTIFF边界框 (WGS84):', bbox)

    // WGS84 转 GCJ-02 (火星坐标系) - 腾讯地图使用的坐标系
    const wgs84ToGcj02 = (lng, lat) => {
      const a = 6378245.0 // 长半轴
      const ee = 0.00669342162296594323 // 偏心率平方

      // 判断是否在中国境外
      if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) {
        return [lng, lat]
      }

      let dLat = transformLat(lng - 105.0, lat - 35.0)
      let dLng = transformLng(lng - 105.0, lat - 35.0)
      const radLat = lat / 180.0 * Math.PI
      let magic = Math.sin(radLat)
      magic = 1 - ee * magic * magic
      const sqrtMagic = Math.sqrt(magic)
      dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI)
      dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI)
      const mgLat = lat + dLat
      const mgLng = lng + dLng
      return [mgLng, mgLat]
    }

    const transformLat = (lng, lat) => {
      let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng))
      ret += (20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0 / 3.0
      ret += (20.0 * Math.sin(lat * Math.PI) + 40.0 * Math.sin(lat / 3.0 * Math.PI)) * 2.0 / 3.0
      ret += (160.0 * Math.sin(lat / 12.0 * Math.PI) + 320 * Math.sin(lat * Math.PI / 30.0)) * 2.0 / 3.0
      return ret
    }

    const transformLng = (lng, lat) => {
      let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng))
      ret += (20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0 / 3.0
      ret += (20.0 * Math.sin(lng * Math.PI) + 40.0 * Math.sin(lng / 3.0 * Math.PI)) * 2.0 / 3.0
      ret += (150.0 * Math.sin(lng / 12.0 * Math.PI) + 300.0 * Math.sin(lng / 30.0 * Math.PI)) * 2.0 / 3.0
      return ret
    }

    // 转换四个角点的坐标：WGS84 -> GCJ-02 -> Web Mercator
    const [gcjMinLng, gcjMinLat] = wgs84ToGcj02(bbox[0], bbox[1])
    const [gcjMaxLng, gcjMaxLat] = wgs84ToGcj02(bbox[2], bbox[3])

    console.log('转换后的GCJ-02坐标:')
    console.log('  左下角 (WGS84):', [bbox[0], bbox[1]], '-> (GCJ-02):', [gcjMinLng, gcjMinLat])
    console.log('  右上角 (WGS84):', [bbox[2], bbox[3]], '-> (GCJ-02):', [gcjMaxLng, gcjMaxLat])

    // 转换到Web Mercator投影 (EPSG:3857)
    const bottomLeft = fromLonLat([gcjMinLng, gcjMinLat])
    const topRight = fromLonLat([gcjMaxLng, gcjMaxLat])

    const projectedExtent = [
      bottomLeft[0],  // minX
      bottomLeft[1],  // minY
      topRight[0],    // maxX
      topRight[1]     // maxY
    ]

    console.log('最终Web Mercator范围:', projectedExtent)
    
    // 创建静态影像图层
    const imageLayer = new ImageLayer({
      source: new Static({
        url: dataUrl,
        imageExtent: projectedExtent,
        projection: 'EPSG:3857'
      }),
      opacity: 0.8,
      zIndex: 500 + loadedLayerCounter
    })

    map.addLayer(imageLayer)
    loadedLayerCounter++

    // 记录加载的图层
    const layerId = `layer_${Date.now()}`
    loadedLayers.push({
      id: layerId,
      name: fileName,
      type: 'geotiff',
      layer: imageLayer,
      visible: true,
      extent: projectedExtent,
      info: {
        width,
        height,
        bands: rasters.length
      }
    })

    // 添加到文件管理列表
    imageLayer.set('fileId', layerId)
    imageLayer.set('isDataLayer', true)
    
    loadedFiles.value.push({
      id: layerId,
      name: fileName,
      type: 'geotiff',
      size: `${width}×${height}`,
      visible: true,
      extent: projectedExtent
    })

    // 缩放到影像范围
    map.getView().fit(projectedExtent, { 
      padding: [50, 50, 50, 50], 
      duration: 500,
      maxZoom: 16
    })

    loading.value = false
    uni.showToast({
      title: `GeoTIFF加载成功 (${width}x${height})`,
      icon: 'success',
      duration: 2000
    })

    console.log(`✅ GeoTIFF文件加载完成: ${fileName}`)
  } catch (error) {
    loading.value = false
    console.error('❌ 加载GeoTIFF失败:', error)
    console.error('错误详情:', error.stack)
    
    // 显示友好的错误提示
    uni.showModal({
      title: 'GeoTIFF加载失败',
      content: `错误: ${error.message}\n\n解决方案：\n1. 使用GDAL转换文件格式\n2. 使用QGIS导出为PNG/JPG\n3. 或加载GeoJSON等矢量格式\n\n转换命令:\ngdal_translate -of GTiff -co TILED=YES 输入.tif 输出.tif`,
      showCancel: true,
      confirmText: '了解',
      cancelText: '查看教程',
      success: (res) => {
        if (!res.confirm) {
          // 显示详细教程
          showGeoTIFFHelp()
        }
      }
    })
  }
  // #endif
}

// 显示GeoTIFF帮助信息
const showGeoTIFFHelp = () => {
  uni.showModal({
    title: 'GeoTIFF文件转换教程',
    content: '方法1 - 使用QGIS:\n1. 打开QGIS\n2. 加载TIFF文件\n3. 右键图层→导出→另存为\n4. 选择PNG格式\n\n方法2 - 使用在线工具:\n访问 geotiff.io 在线转换\n\n方法3 - 降低影像尺寸:\n如果文件太大，尝试缩小分辨率',
    showCancel: false
  })
}

// 加载普通影像文件
const loadImageFile = (dataUrl, fileName) => {
  // #ifdef H5
  console.log(`🖼️ 开始加载影像文件: ${fileName}`)
  
  try {
    // 检查地图是否已初始化
    if (!map) {
      console.error('❌ 地图对象为空')
      throw new Error('地图未初始化，请稍后再试')
    }
    
    console.log('✅ 地图对象存在，准备加载影像')
    
    // 创建图像元素以获取尺寸
    const img = new Image()
    
    img.onload = () => {
      console.log(`✅ 影像加载成功，尺寸: ${img.width}x${img.height}`)
      
      try {
        // 获取当前地图视图的中心和范围
        const view = map.getView()
        const center = view.getCenter()
        const resolution = view.getResolution()
        
        console.log('地图中心:', center, '分辨率:', resolution)
        
        // 根据图像尺寸计算影像范围（缩小一些以适应屏幕）
        const scale = 0.5 // 缩放比例，避免影像太大
        const width = img.width * resolution * scale
        const height = img.height * resolution * scale
        
        const extent = [
          center[0] - width / 2,
          center[1] - height / 2,
          center[0] + width / 2,
          center[1] + height / 2
        ]
        
        console.log('影像范围:', extent)

        // 创建静态影像图层
        const imageLayer = new ImageLayer({
          source: new Static({
            url: dataUrl,
            imageExtent: extent,
            projection: 'EPSG:3857'
          }),
          opacity: 0.8,
          zIndex: 500 + loadedLayerCounter
        })

        console.log('➕ 添加影像图层到地图')
        map.addLayer(imageLayer)
        loadedLayerCounter++

        // 记录加载的图层
        const layerId = `layer_${Date.now()}`
        loadedLayers.push({
          id: layerId,
          name: fileName,
          type: 'image',
          layer: imageLayer,
          visible: true,
          extent: extent
        })

        // 添加到文件管理列表
        imageLayer.set('fileId', layerId)
        imageLayer.set('isDataLayer', true)
        
        loadedFiles.value.push({
          id: layerId,
          name: fileName,
          type: 'image',
          size: `${img.width}×${img.height}`,
          visible: true,
          extent: extent
        })

        // 缩放到影像范围
        console.log('📏 缩放到影像范围')
        map.getView().fit(extent, { 
          padding: [50, 50, 50, 50], 
          duration: 500,
          maxZoom: 16
        })

        loading.value = false
        uni.showToast({
          title: `成功加载影像: ${fileName}`,
          icon: 'success',
          duration: 2000
        })

        console.log(`✅ 影像文件加载完成: ${fileName}`)
      } catch (layerError) {
        loading.value = false
        console.error('❌ 创建影像图层失败:', layerError)
        uni.showToast({
          title: '影像图层创建失败',
          icon: 'none'
        })
      }
    }

    img.onerror = (error) => {
      loading.value = false
      console.error('❌ 影像文件加载失败:', error)
      uni.showToast({
        title: '影像文件加载失败',
        icon: 'none'
      })
    }

    console.log('📥 开始加载影像数据')
    img.src = dataUrl
  } catch (error) {
    loading.value = false
    console.error('❌ 加载影像失败:', error)
    console.error('错误详情:', error.stack)
    uni.showToast({
      title: `加载失败: ${error.message}`,
      icon: 'none',
      duration: 3000
    })
  }
  // #endif
}



// 清除选择
const clearSelection = () => {
  selectInteraction.getFeatures().clear()
  selectedFeature.value = null
}

// 获取要素类型
const getFeatureType = (feature) => {
  const type = feature.get('type') || feature.getGeometry().getType()
  const typeMap = {
    'Point': '点',
    'LineString': '线',
    'Polygon': '多边形',
    'Circle': '圆形'
  }
  return typeMap[type] || type
}

// 格式化坐标
const formatCoordinates = (feature) => {
  const geometry = feature.getGeometry()
  const type = geometry.getType()
  let coordinates = geometry.getCoordinates()
  
  if (type === 'Point') {
    const lonlat = toLonLat(coordinates)
    return `${lonlat[0].toFixed(6)}, ${lonlat[1].toFixed(6)}`
  } else if (type === 'LineString') {
    return coordinates.map(coord => {
      const lonlat = toLonLat(coord)
      return `${lonlat[0].toFixed(6)}, ${lonlat[1].toFixed(6)}`
    }).join('\n')
  } else if (type === 'Polygon') {
    return coordinates[0].map(coord => {
      const lonlat = toLonLat(coord)
      return `${lonlat[0].toFixed(6)}, ${lonlat[1].toFixed(6)}`
    }).join('\n')
  }
  
  return '复杂几何'
}

// 获取要素属性
const getFeatureProperties = (feature) => {
  const properties = feature.getProperties()
  const filtered = {}
  
  Object.keys(properties).forEach(key => {
    if (key !== 'geometry') {
      filtered[key] = properties[key]
    }
  })
  
  return filtered
}

// 格式化属性值为字符串（避免Vue类型警告）
const formatPropertyValue = (value) => {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value)
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false'
  }
  if (Array.isArray(value)) {
    return JSON.stringify(value)
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return String(value)
}

// 更新要素属性
const updateFeatureProperty = (key, value) => {
  if (selectedFeature.value) {
    selectedFeature.value.set(key, value)
  }
}

// 添加属性
const addProperty = () => {
  uni.showModal({
    title: '添加属性',
    editable: true,
    placeholderText: '请输入属性名称',
    success: (res) => {
      if (res.confirm && res.content) {
        if (selectedFeature.value) {
          selectedFeature.value.set(res.content, '')
        }
      }
    }
  })
}

// 删除要素
const deleteFeature = () => {
  if (!selectedFeature.value) return
  
  uni.showModal({
    title: '确认删除',
    content: '确定要删除选中的要素吗？',
    success: (res) => {
      if (res.confirm && selectedFeature.value) {
        const featureId = selectedFeature.value.getId()
        
        // 从要素文件列表中移除
        const fileIndex = featureFiles.findIndex(f => f.id === featureId)
        if (fileIndex > -1) {
          featureFiles.splice(fileIndex, 1)
        }
        
        // 从地图移除要素
        vectorSource.removeFeature(selectedFeature.value)
        selectedFeature.value = null
        
        uni.showToast({
          title: '要素已删除',
          icon: 'success'
        })
      }
    }
  })
}

// 获取当前工具名称
const getCurrentToolName = () => {
  const tool = drawTools.find(t => t.type === currentTool.value)
  return tool ? tool.name : '未知'
}

// 创建要素文件项
const createFeatureFile = (feature, toolType) => {
  featureFileCounter++
  const fileId = feature.getId()
  const typeName = getFeatureTypeName(toolType)
  
  const featureFile = {
    id: fileId,
    name: `${typeName}${featureFileCounter}`,
    type: toolType,
    feature: feature,
    createTime: new Date().toISOString(),
    saved: false,
    visible: true,
    geometry: feature.getGeometry().getType(),
    coordinates: getFeatureCoordinateCount(feature)
  }
  
  featureFiles.push(featureFile)
  console.log('📁 创建要素文件:', featureFile.name)
}

// 获取要素类型中文名
const getFeatureTypeName = (type) => {
  const typeMap = {
    'Point': '点',
    'LineString': '线',
    'Polygon': '面', 
    'Circle': '圆'
  }
  return typeMap[type] || type
}

// 获取要素类型图标
const getFeatureTypeIcon = (type) => {
  const iconMap = {
    'Point': '📍',
    'LineString': '📏',
    'Polygon': '⬛',
    'Circle': '⭕'
  }
  return iconMap[type] || '📄'
}

// 获取要素坐标数量
const getFeatureCoordinateCount = (feature) => {
  const geometry = feature.getGeometry()
  const coords = geometry.getCoordinates()
  
  if (geometry.getType() === 'Point') return 1
  if (geometry.getType() === 'LineString') return coords.length
  if (geometry.getType() === 'Polygon') return coords[0].length - 1
  if (geometry.getType() === 'Circle') return 1
  
  return 0
}

// 编辑项目名称
const editProjectName = () => {
  uni.showModal({
    title: '编辑项目名称',
    editable: true,
    placeholderText: currentProjectName.value,
    success: (res) => {
      if (res.confirm && res.content.trim()) {
        currentProjectName.value = res.content.trim()
        uni.showToast({
          title: '项目名称已更新',
          icon: 'success'
        })
      }
    }
  })
}

// 切换要素文件可见性
const toggleFeatureFileVisibility = (fileId) => {
  const file = featureFiles.find(f => f.id === fileId)
  if (file) {
    file.visible = !file.visible
    // 使用隐藏样式（空数组）来真正隐藏要素，而不是null
    file.feature.setStyle(file.visible ? createDefaultStyle(file.feature) : createHiddenStyle())
    console.log(`🔄 切换要素 "${file.name}" 可见性: ${file.visible}`)
  }
}

// 删除要素文件
const deleteFeatureFile = (fileId) => {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这个要素文件吗？此操作不可恢复！',
    success: (res) => {
      if (res.confirm) {
        const fileIndex = featureFiles.findIndex(f => f.id === fileId)
        if (fileIndex > -1) {
          const file = featureFiles[fileIndex]
          
          // 如果是已保存的要素，记录到删除列表（用于服务器同步）
          if (file.saved && file.serverFeatureId) {
            deletedFeatures.push({
              id: file.serverFeatureId,
              name: file.name,
              deletedAt: new Date().toISOString()
            })
            console.log('📝 记录删除要素:', file.name, file.serverFeatureId)
          }
          
          // 从地图移除要素
          vectorSource.removeFeature(file.feature)
          
          // 从文件列表移除
          featureFiles.splice(fileIndex, 1)
          
          // 如果当前选中的是这个要素，清除选择
          if (selectedFeature.value && selectedFeature.value.getId() === fileId) {
            selectedFeature.value = null
          }
          
          uni.showToast({
            title: '要素文件已删除',
            icon: 'success'
          })
        }
      }
    }
  })
}

// 打开样式编辑器
const openStyleEditor = (fileId) => {
  const file = featureFiles.find(f => f.id === fileId)
  if (file) {
    currentEditingFeature.value = {
      ...file,
      typeName: getFeatureTypeName(file.type)
    }
    showStyleEditor.value = true
  }
}

// 关闭样式编辑器
const closeStyleEditor = () => {
  showStyleEditor.value = false
  setTimeout(() => {
    currentEditingFeature.value = null
  }, 300)
}

// 处理要素重命名
const handleFeatureRename = (newName) => {
  if (!currentEditingFeature.value || !newName || !newName.trim()) return
  
  const fileId = currentEditingFeature.value.id
  const file = featureFiles.find(f => f.id === fileId)
  
  if (file) {
    const oldName = file.name
    file.name = newName.trim()
    file.feature.set('name', file.name)
    file.saved = false // 标记为未保存
    
    // 更新当前编辑要素的名称
    currentEditingFeature.value.name = file.name
    
    console.log('✅ 要素已重命名:', oldName, '->', file.name)
  }
}

// 应用自定义样式
const applyCustomStyle = (styleConfig) => {
  if (!currentEditingFeature.value) return
  
  const fileId = currentEditingFeature.value.id
  const file = featureFiles.find(f => f.id === fileId)
  
  if (file) {
    // 保存自定义样式到文件对象
    file.customStyle = styleConfig
    file.saved = false // 标记为未保存
    
    // 创建新的样式并应用到要素
    const newStyle = createStyleFromConfig(file.type, styleConfig)
    file.feature.setStyle(newStyle)
    
    // 刷新地图显示
    if (map) {
      map.render()
    }
    
    showSuccess('样式已更新')
    closeStyleEditor()
    
    console.log('✅ 应用自定义样式:', file.name, styleConfig)
  }
}

// 根据配置创建样式
const createStyleFromConfig = (geometryType, config) => {
  const {
    fillColor = '#ff6b6b',
    fillOpacity = 0.3,
    strokeColor = '#2d9cdb',
    strokeWidth = 2,
    pointRadius = 8
  } = config
  
  // 转换颜色为RGBA格式
  const rgbaFill = hexToRgba(fillColor, fillOpacity)
  
  if (geometryType === 'Point') {
    return new Style({
      image: new Circle({
        radius: pointRadius,
        fill: new Fill({ color: strokeColor }),
        stroke: new Stroke({ color: '#ffffff', width: 2 })
      })
    })
  } else if (geometryType === 'LineString') {
    return new Style({
      stroke: new Stroke({
        color: strokeColor,
        width: strokeWidth,
        lineCap: 'round',
        lineJoin: 'round'
      })
    })
  } else if (geometryType === 'Polygon' || geometryType === 'Circle') {
    return new Style({
      fill: new Fill({ color: rgbaFill }),
      stroke: new Stroke({
        color: strokeColor,
        width: strokeWidth
      })
    })
  }
  
  // 默认样式
  return createDefaultStyle({ getGeometry: () => ({ getType: () => geometryType }) })
}

// 颜色转换函数
const hexToRgba = (hex, alpha) => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// 获取默认样式配置
const getDefaultStyleConfig = (geometryType) => {
  const configs = {
    'Point': {
      fillColor: '#ff6b6b',
      fillOpacity: 1,
      strokeColor: '#ff6b6b',
      strokeWidth: 2,
      pointRadius: 8
    },
    'LineString': {
      fillColor: '#4ecdc4',
      fillOpacity: 0.3,
      strokeColor: '#4ecdc4',
      strokeWidth: 3,
      pointRadius: 8
    },
    'Polygon': {
      fillColor: '#2d9cdb',
      fillOpacity: 0.3,
      strokeColor: '#2d9cdb',
      strokeWidth: 2,
      pointRadius: 8
    },
    'Circle': {
      fillColor: '#9b59b6',
      fillOpacity: 0.3,
      strokeColor: '#9b59b6',
      strokeWidth: 2,
      pointRadius: 8
    }
  }
  return configs[geometryType] || configs['Point']
}

// 缩放到要素文件
const zoomToFeatureFile = (fileId) => {
  const file = featureFiles.find(f => f.id === fileId)
  if (file) {
    const geometry = file.feature.getGeometry()
    const extent = geometry.getExtent()
    
    map.getView().fit(extent, {
      padding: [50, 50, 50, 50],
      duration: 500,
      maxZoom: 16
    })
  }
}

// 批量导出所有要素文件
const exportAllFeatures = async () => {
  if (featureFiles.length === 0) {
    uni.showToast({
      title: '没有要素可导出',
      icon: 'none'
    })
    return
  }

  // 根据当前模式选择保存方式
  if (syncMode.value === 'server' && geoServerAvailable.value) {
    // 保存到 GeoServer
    await saveDataToServer()
  } else {
    // 下载项目文件
    saveAsProject()
  }
}

/**
 * 保存数据到服务器（增量同步）
 */
const saveDataToServer = async () => {
  // 检查是否有需要同步的数据
  const hasUnsaved = featureFiles.some(f => !f.saved)
  const hasDeleted = deletedFeatures.length > 0
  
  if (!hasUnsaved && !hasDeleted) {
    uni.showToast({
      title: '所有数据已同步',
      icon: 'success'
    })
    return
  }

  try {
    loading.value = true
    loadingText.value = '正在同步到服务器...'

    // 调用增量同步函数
    await saveToGeoServer()

    loading.value = false
  } catch (error) {
    loading.value = false
    console.error('❌ 同步到服务器失败:', error)
    
    uni.showModal({
      title: '服务器同步失败',
      content: '是否改为下载到本地文件？',
      success: (res) => {
        if (res.confirm) {
          saveAsProject()
        }
      }
    })
  }
}

/**
 * 下载项目文件（核心下载逻辑）
 */
const downloadProjectFile = (projectName) => {
  console.log('📦 开始执行下载逻辑，项目名称:', projectName)
  console.log('要素文件数量:', featureFiles.length)

  try {
    const allFeatures = featureFiles.map(f => f.feature)
    console.log('提取的要素数量:', allFeatures.length)

    // 将要素转换为标准的经纬度坐标（EPSG:4326）保存
    const geojson = new GeoJSON().writeFeatures(allFeatures, {
      dataProjection: 'EPSG:4326',
      featureProjection: 'EPSG:3857'
    })
    console.log('GeoJSON 转换成功，长度:', geojson.length)

    const dataStr = JSON.stringify(JSON.parse(geojson), null, 2)
    console.log('格式化 JSON 成功，长度:', dataStr.length)

    // 创建下载链接
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    console.log('Blob URL 创建成功:', url)

    const a = document.createElement('a')
    a.href = url
    a.download = `${projectName}.geojson`
    document.body.appendChild(a)
    console.log('下载链接元素已添加，准备触发点击')

    a.click()
    console.log('点击事件已触发')

    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    console.log('✅ 下载完成，清理资源成功')

    return true
  } catch (error) {
    console.error('❌ 下载项目文件失败:', error)
    return false
  }
}

// 清空所有要素文件
const clearAllFeatureFiles = () => {
  if (featureFiles.length === 0 && loadedLayers.length === 0) {
    uni.showToast({
      title: '没有要素数据可清空',
      icon: 'none'
    })
    return
  }
  
  const hasDrawnFeatures = featureFiles.length > 0
  const hasLoadedLayers = loadedLayers.length > 0
  
  let content = '确定要清空以下数据吗？\n'
  if (hasDrawnFeatures) {
    content += `• ${featureFiles.length}个绘制要素文件\n`
  }
  if (hasLoadedLayers) {
    content += `• ${loadedLayers.length}个加载的图层文件\n`
  }
  content += '\n此操作不可恢复！'
  
  uni.showModal({
    title: '确认清空要素数据',
    content,
    success: (res) => {
      if (res.confirm) {
        let clearCount = 0
        
        // 清除绘制的要素文件
        if (hasDrawnFeatures) {
          // 在服务器模式下，记录已保存的要素到删除列表
          if (syncMode.value === 'server') {
            featureFiles.forEach(file => {
              if (file.saved && file.serverFeatureId) {
                deletedFeatures.push({
                  id: file.serverFeatureId,
                  name: file.name,
                  deletedAt: new Date().toISOString()
                })
              }
            })
          }
          
          featureFiles.forEach(file => {
            vectorSource.removeFeature(file.feature)
          })
          clearCount += featureFiles.length
          featureFiles.splice(0)
          featureFileCounter = 0
        }
        
        // 清除加载的图层
        if (hasLoadedLayers) {
          loadedLayers.forEach(layerInfo => {
            try {
              console.log('🗑️ 清理图层:', layerInfo.name, layerInfo.type)
              cleanupLayer(layerInfo)
              console.log('✅ 已移除加载的图层:', layerInfo.name)
            } catch (error) {
              console.warn('⚠️ 移除图层失败:', layerInfo.name, error)
            }
          })
          clearCount += loadedLayers.length
          loadedLayers.splice(0)
          loadedLayerCounter = 0
        }
        
        // 清除选择
        selectedFeature.value = null
        
        // 强制刷新地图显示
        map.updateSize()
        map.render()
        
        uni.showToast({
          title: `已清空 ${clearCount} 项要素数据`,
          icon: 'success',
          duration: 2000
        })
        
        console.log(`✅ 要素清空完成: 清除了${clearCount}项数据`)
      }
    }
  })
}

// 获取图层图标
const getLayerIcon = (layerType) => {
  const iconMap = {
    'vector': '📄',
    'image': '🖼️',
    'geotiff': '🗺️'
  }
  return iconMap[layerType] || '📁'
}

// 检测GeoJSON数据的坐标系统
const detectWebMercatorCoordinates = (geojsonData) => {
  try {
    if (!geojsonData.features || geojsonData.features.length === 0) {
      return false
    }
    
    // 检查第一个要素的坐标
    const firstFeature = geojsonData.features[0]
    const geometry = firstFeature.geometry
    
    let sampleCoord = null
    
    // 根据几何类型提取样本坐标
    if (geometry.type === 'Point') {
      sampleCoord = geometry.coordinates
    } else if (geometry.type === 'LineString') {
      sampleCoord = geometry.coordinates[0]
    } else if (geometry.type === 'Polygon') {
      sampleCoord = geometry.coordinates[0][0]
    }
    
    if (!sampleCoord) {
      return false
    }
    
    const [x, y] = sampleCoord
    
    // Web墨卡托坐标的特征：
    // X坐标范围大约在 -20037508 到 20037508 之间
    // Y坐标范围大约在 -20048966 到 20048966 之间
    // 经纬度坐标范围：经度 -180 到 180，纬度 -90 到 90
    
    const isWebMercatorX = Math.abs(x) > 180 && Math.abs(x) <= 20037508
    const isWebMercatorY = Math.abs(y) > 90 && Math.abs(y) <= 20048966
    
    console.log(`坐标检测: X=${x}, Y=${y}, isWebMercatorX=${isWebMercatorX}, isWebMercatorY=${isWebMercatorY}`)
    
    return isWebMercatorX && isWebMercatorY
  } catch (error) {
    console.warn('坐标系统检测失败:', error)
    return false // 默认假设是经纬度坐标
  }
}

// 获取分类颜色（用于分类结果可视化）
const getClassColor = (value) => {
  // 常见的分类颜色映射
  const colorMap = {
    0: [0, 0, 0],         // 黑色 - 无数据
    1: [34, 139, 34],     // 绿色 - 植被
    2: [255, 215, 0],     // 金色 - 农田
    3: [139, 69, 19],     // 棕色 - 裸地
    4: [70, 130, 180],    // 蓝色 - 水体
    5: [220, 20, 60],     // 红色 - 建筑
    6: [128, 128, 128],   // 灰色 - 道路
    7: [255, 182, 193],   // 粉色 - 其他
    8: [173, 216, 230],   // 浅蓝 - 湿地
    9: [255, 255, 224],   // 浅黄 - 沙地
    10: [240, 248, 255]   // 白色 - 雪/冰
  }
  
  return colorMap[value] || [200, 200, 200] // 默认浅灰色
}

// 切换已加载图层的显示/隐藏
const toggleLoadedLayer = (layer) => {
  layer.visible = !layer.visible
  layer.layer.setVisible(layer.visible)
}

// 缩放到已加载图层
const zoomToLoadedLayer = (layer) => {
  try {
    let extent = null
    
    if (layer.type === 'vector') {
      extent = layer.layer.getSource().getExtent()
    } else if (layer.type === 'image') {
      extent = layer.extent
    }
    
    if (extent) {
      map.getView().fit(extent, { padding: [50, 50, 50, 50], duration: 500 })
    }
  } catch (error) {
    console.error('缩放到图层失败:', error)
  }
}

// 移除已加载图层
const removeLoadedLayer = (layer) => {
  uni.showModal({
    title: '确认移除',
    content: `确定要移除图层"${layer.name}"吗？`,
    success: (res) => {
      if (res.confirm) {
        try {
          console.log('🗑️ 开始移除图层:', layer.name, layer.type)
          
          // 完整的图层清理流程
          cleanupLayer(layer)
          
          // 从列表中移除
          const index = loadedLayers.findIndex(l => l.id === layer.id)
          if (index > -1) {
            loadedLayers.splice(index, 1)
          }
          
          // 强制刷新地图
          map.updateSize()
          map.render()
          
          console.log('✅ 图层移除完成:', layer.name)
          uni.showToast({
            title: '图层已移除',
            icon: 'success'
          })
        } catch (error) {
          console.error('❌ 移除图层失败:', error)
          uni.showToast({
            title: '移除失败',
            icon: 'none'
          })
        }
      }
    }
  })
}

// 清除所有加载的图层
const clearAllLoadedLayers = () => {
  if (loadedLayers.length === 0) {
    uni.showToast({
      title: '没有加载的图层可清除',
      icon: 'none'
    })
    return
  }
  
  const layerList = loadedLayers.map(layer => `• ${layer.name}`).join('\n')
  
  uni.showModal({
    title: '确认清除加载的数据',
    content: `确定要清除所有 ${loadedLayers.length} 个加载的图层吗？\n\n包括:\n${layerList}\n\n注意：这不会影响你绘制的要素，此操作不可恢复！`,
    success: (res) => {
      if (res.confirm) {
        let successCount = 0
        let failCount = 0
        
        // 移除所有加载的图层
        loadedLayers.forEach(layerInfo => {
          try {
            console.log('🗑️ 清理图层:', layerInfo.name, layerInfo.type)
            cleanupLayer(layerInfo)
            successCount++
            console.log('✅ 已移除加载的图层:', layerInfo.name)
          } catch (error) {
            failCount++
            console.warn('⚠️ 移除图层失败:', layerInfo.name, error)
          }
        })
        
        // 清空图层列表
        loadedLayers.splice(0)
        loadedLayerCounter = 0
        
        // 强制刷新地图
        map.updateSize()
        map.render()
        
        // 显示结果
        if (failCount === 0) {
          uni.showToast({
            title: `成功清除 ${successCount} 个图层`,
            icon: 'success',
            duration: 2000
          })
        } else {
          uni.showToast({
            title: `清除完成：成功${successCount}个，失败${failCount}个`,
            icon: 'none',
            duration: 3000
          })
        }
        
        console.log(`✅ 加载图层清除完成: 成功${successCount}个，失败${failCount}个`)
      }
    }
  })
}

// 完整清理图层的辅助函数
const cleanupLayer = (layerInfo) => {
  if (!layerInfo || !layerInfo.layer) {
    console.warn('⚠️ 图层信息无效:', layerInfo)
    return
  }
  
  const layer = layerInfo.layer
  
  try {
    console.log(`🧹 开始清理${layerInfo.type}类型图层:`, layerInfo.name)
    
    // 根据图层类型进行不同的清理
    if (layerInfo.type === 'vector') {
      // 矢量图层清理
      const source = layer.getSource()
      if (source) {
        console.log('📄 清理矢量数据源')
        // 清空数据源中的所有要素
        source.clear()
        // 移除所有事件监听器
        source.un('addfeature')
        source.un('removefeature')
        source.un('changefeature')
      }
    } else if (layerInfo.type === 'image' || layerInfo.type === 'geotiff') {
      // 影像图层清理
      const source = layer.getSource()
      if (source) {
        console.log('🖼️ 清理影像数据源')
        // 清理影像缓存
        if (typeof source.clear === 'function') {
          source.clear()
        }
      }
    }
    
    // 设置图层为不可见
    layer.setVisible(false)
    
    // 从地图中移除图层
    map.removeLayer(layer)
    console.log('✅ 图层已从地图移除')
    
    // 强制清理图层引用
    if (typeof layer.dispose === 'function') {
      layer.dispose()
      console.log('✅ 图层资源已释放')
    }
    
  } catch (error) {
    console.error('❌ 清理图层时发生错误:', error)
    // 即使出错也尝试基本的移除操作
    try {
      map.removeLayer(layer)
    } catch (removeError) {
      console.error('❌ 基本移除操作也失败:', removeError)
    }
    throw error
  }
}

// ===== 项目管理功能 =====

// 格式化项目创建时间
const formatProjectTime = () => {
  return projectCreateTime.value.toLocaleString('zh-CN')
}

// 更新项目名称
const updateProjectName = () => {
  allFilesSaved.value = false
  console.log('项目名称已更新:', currentProjectName.value)
}

// 新建项目
const newProject = () => {
  uni.showModal({
    title: '新建项目',
    content: '确定要新建项目吗？当前未保存的更改将会丢失。',
    success: (res) => {
      if (res.confirm) {
        // 清空所有数据
        featureFiles.splice(0)
        loadedLayers.forEach(layer => cleanupLayer(layer))
        loadedLayers.splice(0)
        
        // 重置项目信息
        currentProjectName.value = '新建项目'
        projectCreateTime.value = new Date()
        allFilesSaved.value = true
        featureFileCounter = 0
        loadedLayerCounter = 0
        
        // 清空地图
        if (vectorSource) {
          vectorSource.clear()
        }
        
        uni.showToast({
          title: '新项目已创建',
          icon: 'success'
        })
      }
    }
  })
}

// 打开项目
const openProject = () => {
  // #ifdef H5
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.geojson,.json'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        try {
          const projectData = JSON.parse(event.target.result)
          loadProjectData(projectData, file.name)
        } catch (error) {
          uni.showToast({
            title: '项目文件格式错误',
            icon: 'none'
          })
        }
      }
      reader.readAsText(file)
    }
  }
  input.click()
  // #endif
  
  // #ifndef H5
  uni.showToast({
    title: '当前环境暂不支持',
    icon: 'none'
  })
  // #endif
}

// 加载项目数据
const loadProjectData = (projectData, fileName) => {
  try {
    // 设置项目信息
    currentProjectName.value = fileName.replace('.geojson', '').replace('.json', '')
    projectCreateTime.value = new Date()
    
    // 加载要素数据
    loadVectorFile(JSON.stringify(projectData), fileName, '.geojson')
    
    allFilesSaved.value = true
    uni.showToast({
      title: '项目加载成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('加载项目失败:', error)
    uni.showToast({
      title: '项目加载失败',
      icon: 'none'
    })
  }
}

// 下载项目（入口函数）
const saveAsProject = () => {
  console.log('📥 开始下载项目，当前要素数量:', featureFiles.length)

  if (featureFiles.length === 0) {
    uni.showToast({
      title: '没有要素可下载',
      icon: 'none'
    })
    return
  }

  uni.showModal({
    title: '下载项目',
    editable: true,
    placeholderText: currentProjectName.value,
    success: (res) => {
      console.log('对话框结果:', res)

      if (res.confirm) {
        const projectName = (res.content && res.content.trim()) || currentProjectName.value
        console.log('项目名称:', projectName)

        if (downloadProjectFile(projectName)) {
          uni.showToast({
            title: `项目 "${projectName}" 已下载`,
            icon: 'success',
            duration: 2000
          })
        } else {
          uni.showToast({
            title: '下载失败',
            icon: 'none'
          })
        }
      } else {
        console.log('用户取消下载')
      }
    }
  })
}

// ===== 已移除旧的预警系统功能 =====


// ===== 首页预警系统功能 =====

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
  console.log('🔍 应用筛选条件 - 距离:', currentRadius.value, '等级:', currentLevel.value)
  await refreshAlertsData({ force: true })
  console.log('✅ 筛选数据已刷新')
}

const expandSearchRadius = async () => {
  const currentIndex = radiusOptions.findIndex(opt => opt.value === currentRadius.value)
  if (currentIndex < radiusOptions.length - 1) {
    currentRadius.value = radiusOptions[currentIndex + 1].value
    await applyFilters()
  }
}

// 刷新预警信息数据
const refreshAlertsData = async (options = {}) => {
  const { force = false } = options

  try {
    isLoadingAlerts.value = true
    await refreshNearbyAlertsShared({
      radius: currentRadius.value,
      level: currentLevel.value,
      force,
      useCache: !force // 当force为true时不使用缓存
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

const selectShelter = async (shelter) => {
  console.log('📍 选择避险点:', shelter.name)
  
  if (!shelter || !shelter.location) {
    uni.showToast({ title: '避险点位置信息缺失', icon: 'none' })
    return
  }
  
  // 设置为当前目标
  selectedDestination.value = { ...shelter, title: shelter.name }
  
  // 规划路线
  await planRouteTo(selectedDestination.value)
}

// ===== 路线规划功能 =====

// 清除路线图层
const clearRouteLayers = () => {
  try {
    if (routeLayer && map) {
      map.removeLayer(routeLayer)
      routeLayer = null
    }
    if (routeMarkersLayer && map) {
      map.removeLayer(routeMarkersLayer)
      routeMarkersLayer = null
    }
    console.log('✅ 路线图层已清除')
  } catch (error) {
    console.error('❌ 清除路线图层失败:', error)
  }
}

// 在地图上绘制路线
const drawRouteOnMap = (paths, from, to) => {
  if (!map || !paths || paths.length === 0) {
    console.warn('⚠️ 无法绘制路线：地图或路径数据无效')
    return
  }
  
  try {
    // 清除旧路线
    clearRouteLayers()
    
    console.log('🎨 开始绘制路线，路径点数量:', paths.length)
    
    // 将路径点转换为 OpenLayers 坐标
    const coordinates = paths.map(p => fromLonLat([p.lng, p.lat]))
    
    // 创建路线几何
    const routeGeometry = new LineString(coordinates)
    
    // 创建路线要素
    const routeFeature = new Feature({
      geometry: routeGeometry,
      name: '导航路线'
    })
    
    // 创建路线样式
    const routeStyle = new Style({
      stroke: new Stroke({
        color: '#007AFF',
        width: 6,
        lineCap: 'round',
        lineJoin: 'round'
      })
    })
    
    routeFeature.setStyle(routeStyle)
    
    // 创建路线图层
    const routeSource = new VectorSource({
      features: [routeFeature]
    })
    
    routeLayer = new VectorLayer({
      source: routeSource,
      zIndex: 1002 // 确保路线在其他图层之上
    })
    
    map.addLayer(routeLayer)
    console.log('✅ 路线图层已添加')
    
    // 创建起终点标记
    if (from && to) {
      const startPoint = new Feature({
        geometry: new Point(fromLonLat([from.lng, from.lat])),
        name: '起点'
      })
      
      const endPoint = new Feature({
        geometry: new Point(fromLonLat([to.lng, to.lat])),
        name: '终点'
      })
      
      // 起点样式（绿色）
      const startStyle = new Style({
        image: new Circle({
          radius: 8,
          fill: new Fill({ color: '#28a745' }),
          stroke: new Stroke({ color: '#ffffff', width: 3 })
        }),
        text: new Text({
          text: '起',
          font: 'bold 12px sans-serif',
          fill: new Fill({ color: '#ffffff' }),
          offsetY: 0
        })
      })
      
      // 终点样式（红色）
      const endStyle = new Style({
        image: new Circle({
          radius: 8,
          fill: new Fill({ color: '#dc3545' }),
          stroke: new Stroke({ color: '#ffffff', width: 3 })
        }),
        text: new Text({
          text: '终',
          font: 'bold 12px sans-serif',
          fill: new Fill({ color: '#ffffff' }),
          offsetY: 0
        })
      })
      
      startPoint.setStyle(startStyle)
      endPoint.setStyle(endStyle)
      
      const markersSource = new VectorSource({
        features: [startPoint, endPoint]
      })
      
      routeMarkersLayer = new VectorLayer({
        source: markersSource,
        zIndex: 1003 // 确保标记在路线之上
      })
      
      map.addLayer(routeMarkersLayer)
      console.log('✅ 起终点标记已添加')
    }
    
    // 调整视图以包含整条路线
    const extent = routeGeometry.getExtent()
    map.getView().fit(extent, {
      padding: [80, 80, 80, 80],
      duration: 1000,
      maxZoom: 16
    })
    
    console.log('✅ 路线绘制完成')
  } catch (error) {
    console.error('❌ 绘制路线失败:', error)
    uni.showToast({
      title: '路线绘制失败',
      icon: 'none'
    })
  }
}

// 规划路线
const planRouteTo = async (item) => {
  console.log('🗺️ 开始路线规划，目标:', item)
  
  if (!item || !item.location) {
    console.error('❌ 目标地点无效或缺少位置信息')
    uni.showToast({
      title: '目标位置信息缺失',
      icon: 'none'
    })
    return
  }
  
  const to = { lat: item.location.lat, lng: item.location.lng }
  console.log('📍 终点坐标:', to)
  
  // 获取起点位置
  let from = null
  if (currentLocation.value && currentLocation.value.lat && currentLocation.value.lng) {
    from = { lat: currentLocation.value.lat, lng: currentLocation.value.lng }
    console.log('📍 起点坐标(当前位置):', from)
  } else if (map && map.getView()) {
    // 使用地图中心作为起点
    const center = map.getView().getCenter()
    const lonlat = toLonLat(center)
    from = { lat: lonlat[1], lng: lonlat[0] }
    console.log('📍 起点坐标(地图中心):', from)
  }
  
  if (!from) {
    console.error('❌ 缺少起点位置')
    uni.showToast({ 
      title: '请先定位获取当前位置', 
      icon: 'none' 
    })
    return
  }
  
  try {
    routing.value = true
    console.log('🚗 请求路线规划，模式:', routeMode.value)
    
    const { paths, distance, duration } = await getRoute({ 
      from, 
      to, 
      mode: routeMode.value 
    })
    
    console.log('✅ 路线规划成功:', { pathsCount: paths.length, distance, duration })
    routeInfo.value = { distance, duration }
    
    // 绘制路线
    console.log('🎨 开始绘制路线')
    drawRouteOnMap(paths, from, to)
    
    uni.showToast({ 
      title: `路线已规划 ${formatDistance(distance)}`, 
      icon: 'success',
      duration: 2000
    })
    
    console.log('✅ 路线规划完成')
  } catch (error) {
    console.error('❌ 路线规划失败:', error)
    uni.showToast({ 
      title: error.message || '路线规划失败', 
      icon: 'none' 
    })
  } finally {
    routing.value = false
  }
}

// 设置路线模式并重新规划
const setRouteMode = async (mode) => {
  if (mode !== 'driving' && mode !== 'walking') return
  if (routeMode.value === mode) return
  
  routeMode.value = mode
  console.log('🚗 切换路线模式:', mode)
  
  // 如果已有目标地点，重新规划路线
  if (selectedDestination.value) {
    await planRouteTo(selectedDestination.value)
  }
}

// 清空路线
const handleResetRoute = () => {
  clearRouteLayers()
  selectedDestination.value = null
  routeInfo.value = { distance: 0, duration: 0 }
  uni.showToast({ title: '路线已清空', icon: 'none' })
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
  
  // 重置地图选点相关状态
  exitMapSelectMode()
  clearMapSelectMarker()
}

const hideUploadModal = () => {
  showUpload.value = false
  uploading.value = false
  // 退出地图选点模式
  exitMapSelectMode()
}

const handleModalOverlayClick = () => {
  // 如果处于地图选点模式，不关闭弹窗
  if (!isMapSelectMode.value) {
    hideUploadModal()
  }
}

// 地图选点相关方法
const handleMapSelect = (coordinate) => {
  try {
    // 将地图坐标转换为经纬度
    const lonLat = toLonLat(coordinate)
    const [lng, lat] = lonLat
    
    // 保存选中的位置
    selectedReportLocation.value = { lng, lat }
    
    // 更新表单中的位置信息
    uploadForm.value.region = {
      coordinates: { lat, lng }
    }
    
    // 添加或更新地图标记
    updateMapSelectMarker(coordinate)
    
    // 不立即退出选点模式，让用户确认
    // exitMapSelectMode()
    
    // 显示成功提示
    uni.showToast({
      title: '位置已选中，可继续选择或确认使用',
      icon: 'success',
      duration: 2000
    })
    
    console.log('地图选点完成:', { lng, lat })
  } catch (error) {
    console.error('地图选点失败:', error)
    uni.showToast({
      title: '选点失败，请重试',
      icon: 'none'
    })
  }
}

const startMapSelectMode = () => {
  isMapSelectMode.value = true
  
  // 显示不同的提示信息，取决于是否在弹窗中
  if (showUpload.value) {
    uni.showToast({
      title: '弹窗已切换为侧边栏模式，请在地图上选择位置',
      icon: 'none',
      duration: 3000
    })
  } else {
    uni.showToast({
      title: '请在地图上点击选择位置',
      icon: 'none',
      duration: 2000
    })
  }
  
  // 改变地图光标样式
  if (window.map) {
    window.map.getTargetElement().style.cursor = 'crosshair'
  }
  
  // 添加地图容器的选择模式样式
  const mapContainer = document.querySelector('.map-container')
  if (mapContainer) {
    mapContainer.classList.add('selecting')
  }
}

const exitMapSelectMode = () => {
  isMapSelectMode.value = false
  
  // 恢复地图光标样式
  if (window.map) {
    window.map.getTargetElement().style.cursor = 'default'
  }
  
  // 移除地图容器的选择模式样式
  const mapContainer = document.querySelector('.map-container')
  if (mapContainer) {
    mapContainer.classList.remove('selecting')
  }
}

const updateMapSelectMarker = (coordinate) => {
  try {
    // 如果已存在标记，先移除
    if (mapSelectMarker.value && window.map) {
      window.map.removeOverlay(mapSelectMarker.value)
    }
    
    // 创建新的标记
    const marker = new Overlay({
      position: coordinate,
      positioning: 'center-center',
      element: createMapSelectMarkerElement(),
      stopEvent: false
    })
    
    if (window.map) {
      window.map.addOverlay(marker)
      mapSelectMarker.value = marker
    }
  } catch (error) {
    console.error('更新地图选点标记失败:', error)
  }
}

const createMapSelectMarkerElement = () => {
  const element = document.createElement('div')
  element.className = 'map-select-marker'
  element.innerHTML = '📍'
  element.style.cssText = `
    font-size: 24px;
    color: #ff4444;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    pointer-events: none;
    transform: translate(-50%, -100%);
  `
  return element
}

const clearMapSelectMarker = () => {
  if (mapSelectMarker.value && window.map) {
    window.map.removeOverlay(mapSelectMarker.value)
    mapSelectMarker.value = null
  }
  selectedReportLocation.value = null
}

const clearLocationSelection = () => {
  uploadForm.value.region = {}
  selectedReportLocation.value = null
  clearMapSelectMarker()
  uni.showToast({
    title: '位置已清除',
    icon: 'success',
    duration: 1000
  })
}

const confirmMapSelection = () => {
  if (selectedReportLocation.value) {
    exitMapSelectMode()
    uni.showToast({
      title: '位置确认成功，请继续填写其他信息',
      icon: 'success',
      duration: 2000
    })
  }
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

// ===== GPS定位功能 =====

/**
 * 安全状态检测 - 定位刷新后检查附近灾害
 */
const checkUserSafetyAfterLocationRefresh = async () => {
  if (!currentLocation.value) return

  try {
    console.log('🛡️ 开始安全状态监测...')

    // 强制刷新10km内预警数据（仅用于安全检测）
    const alertResult = await refreshNearbyAlertsShared({
      radius: 10000,
      force: true,
      useCache: false,
      minInterval: 0
    })
    const latestAlerts = Array.isArray(alertResult?.list) ? alertResult.list : (alerts.value || [])

    // 确保避险点数据已刷新（使用当前位置）
    const shelterResult = await refreshNearbySheltersShared({
      lat: currentLocation.value.lat,
      lng: currentLocation.value.lng,
      radius: 10000,
      force: true,
      minInterval: 0
    })
    const latestShelters = Array.isArray(shelterResult?.list) ? shelterResult.list : (shelters.value || [])

    // 调用通知服务检查安全状态
    const dangerList = notificationService.checkSafetyStatus(
      currentLocation.value,
      latestAlerts,
      latestShelters
    )

    if (!dangerList.length) {
      console.log('✅ 附近无危险，安全')

      // 恢复用户设置的筛选范围，避免10km检测数据覆盖显示
      await refreshAlertsData({ force: true })

      // 刷新地图标记
      await loadShelterMarkers()
      loadAlertMarkers()

      return
    }

    console.log(`⚠️ 检测到 ${dangerList.length} 个危险预警`)

    const now = Date.now()
    const popupList = []

    // 遍历危险预警，添加通知并过滤冷却中的
    dangerList.forEach(item => {
      const alertId = item.alert._id || item.alert.id || item.alert.title
      const key = `${alertId}_${item.dangerLevel}_${Math.round(item.distance / 100)}`

      // 检查冷却时间
      if (lastSafetyNotifyMap[key] && now - lastSafetyNotifyMap[key] < SAFETY_NOTIFY_COOLDOWN) {
        console.log(`⏱️ 通知冷却中: ${item.alert.title}`)
        return
      }

      // 记录通知时间
      lastSafetyNotifyMap[key] = now

      // 添加到通知历史
      const cfg = notificationService.LEVEL_CONFIG[item.dangerLevel]
      notificationService.addNotification({
        type: 'safety_alert',
        dangerLevel: item.dangerLevel,
        title: `${cfg?.icon || '⚠️'} ${item.alert.title || '附近灾害预警'}`,
        desc: item.alert.description || '附近存在有效灾害点，请注意避险',
        levelText: cfg?.text || '预警',
        distText: item.distText,
        alert: item.alert,
        nearestShelter: item.nearestShelter,
        distance: item.distance
      })

      // 加入弹窗队列
      popupList.push(item)
    })

    // 恢复用户设置的筛选范围，避免10km检测数据覆盖显示
    await refreshAlertsData({ force: true })

    // 刷新地图标记
    await loadShelterMarkers()
    loadAlertMarkers()

    // 触发危险弹窗
    if (popupList.length && webNavBarRef.value?.showDangerAlerts) {
      console.log(`🚨 触发 ${popupList.length} 个危险弹窗`)
      webNavBarRef.value.showDangerAlerts(popupList)
    }
  } catch (error) {
    console.warn('⚠️ 安全状态监测失败:', error)
  }
}

// 处理定位按钮点击
const handleLocationClick = async () => {
  if (isLocating.value) return

  isLocating.value = true
  locationError.value = ''

  try {
    console.log('🎯 开始获取GPS定位...')
    
    // 使用已有的定位服务
    const { position } = await locateWithFallback()
    
    if (position && position.lat && position.lng) {
      currentLocation.value = {
        lat: position.lat,
        lng: position.lng,
        accuracy: position.accuracy || null
      }
      locationUpdateTime.value = new Date().toLocaleTimeString('zh-CN')
      
      console.log('✅ GPS定位成功:', currentLocation.value)
      
      // 在地图上显示定位点
      showLocationOnMap()

      // 定位成功后执行安全状态监测和数据刷新
      setTimeout(async () => {
        try {
          console.log('🔄 定位成功，开始安全状态监测与数据刷新...')
          await checkUserSafetyAfterLocationRefresh()
        } catch (error) {
          console.warn('安全状态监测失败:', error)
        }
      }, 1000) // 延迟1秒执行，确保地图视图已更新

      uni.showToast({
        title: '定位成功',
        icon: 'success',
        duration: 2000
      })
    } else {
      throw new Error('无法获取有效的位置信息')
    }
  } catch (error) {
    console.error('❌ GPS定位失败:', error)
    locationError.value = getLocationErrorMessage(error)
    
    uni.showToast({
      title: '定位失败',
      icon: 'none',
      duration: 2000
    })
  } finally {
    isLocating.value = false
  }
}

// 在地图上显示定位点
const showLocationOnMap = () => {
  if (!currentLocation.value || !map) return
  
  try {
    // 清除之前的定位标记
    if (locationMarker && map) {
      map.removeLayer(locationMarker)
      locationMarker = null
    }
    
    const coords = fromLonLat([currentLocation.value.lng, currentLocation.value.lat])
    
    // 创建定位点要素
    const locationFeature = new Feature({
      geometry: new Point(coords),
      name: '我的位置',
      type: 'location'
    })
    locationFeature.setId('current-location')
    
    // 创建定位点样式
    const locationStyle = new Style({
      image: new Circle({
        radius: 12,
        fill: new Fill({
          color: '#4285F4'
        }),
        stroke: new Stroke({
          color: '#ffffff',
          width: 3
        })
      })
    })
    
    // 如果有精度信息，显示精度圆圈
    if (currentLocation.value.accuracy) {
      const accuracyCircle = new Feature({
        geometry: new GeomCircle(coords, currentLocation.value.accuracy)
      })
      
      const accuracyStyle = new Style({
        fill: new Fill({
          color: 'rgba(66, 133, 244, 0.1)'
        }),
        stroke: new Stroke({
          color: '#4285F4',
          width: 1,
          lineDash: [5, 5]
        })
      })
      
      accuracyCircle.setStyle(accuracyStyle)
      locationFeature.setGeometry(new GeometryCollection([
        locationFeature.getGeometry(),
        accuracyCircle.getGeometry()
      ]))
    }
    
    locationFeature.setStyle(locationStyle)
    
    // 创建定位图层
    const locationSource = new VectorSource({
      features: [locationFeature]
    })
    
    locationMarker = new VectorLayer({
      source: locationSource,
      zIndex: 1001 // 确保在最上层
    })
    
    map.addLayer(locationMarker)
    
    // 移动地图视图到定位点
    map.getView().animate({
      center: coords,
      zoom: Math.max(map.getView().getZoom(), 15),
      duration: 1000
    })
    
    console.log('✅ 定位点已显示在地图上')
  } catch (error) {
    console.error('❌ 在地图上显示定位点失败:', error)
    uni.showToast({
      title: '地图显示失败',
      icon: 'none'
    })
  }
}

// 复制位置信息到剪贴板
const copyLocationToClipboard = () => {
  if (!currentLocation.value) return
  
  const locationText = `经度: ${formatCoordinate(currentLocation.value.lng)}°\n纬度: ${formatCoordinate(currentLocation.value.lat)}°`
  
  // #ifdef H5
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(locationText).then(() => {
      uni.showToast({
        title: '坐标已复制',
        icon: 'success'
      })
    }).catch(() => {
      // 降级方案
      copyLocationFallback(locationText)
    })
  } else {
    copyLocationFallback(locationText)
  }
  // #endif
  
  // #ifndef H5
  uni.setClipboardData({
    data: locationText,
    success: () => {
      uni.showToast({
        title: '坐标已复制',
        icon: 'success'
      })
    },
    fail: () => {
      uni.showToast({
        title: '复制失败',
        icon: 'none'
      })
    }
  })
  // #endif
}

// 降级复制方案
const copyLocationFallback = (text) => {
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    
    uni.showToast({
      title: '坐标已复制',
      icon: 'success'
    })
  } catch (error) {
    console.error('降级复制失败:', error)
    uni.showModal({
      title: '位置信息',
      content: text,
      showCancel: false,
      confirmText: '知道了'
    })
  }
}

// 获取定位错误信息
const getLocationErrorMessage = (error) => {
  if (!error) return '未知错误'
  
  const message = error.message || error.toString()
  
  if (message.includes('permission') || message.includes('denied')) {
    return '位置权限被拒绝，请在设置中允许位置访问'
  } else if (message.includes('timeout') || message.includes('超时')) {
    return '定位超时，请检查GPS信号或网络连接'
  } else if (message.includes('unavailable') || message.includes('不可用')) {
    return '位置服务不可用，请开启GPS'
  } else if (message.includes('network') || message.includes('网络')) {
    return '网络定位失败，请检查网络连接'
  } else {
    return message.length > 50 ? '定位服务暂时不可用' : message
  }
}

// 清除定位标记
const clearLocationMarker = () => {
  if (locationMarker && map) {
    map.removeLayer(locationMarker)
    locationMarker = null
  }
}

// 格式化坐标显示，智能精度
const formatCoordinate = (coordinate) => {
  if (typeof coordinate !== 'number' || isNaN(coordinate)) {
    return '0.000000'
  }
  
  // 转换为字符串以分析小数位数
  const coordStr = coordinate.toString()
  
  // 如果原始数据有更多小数位，保留原始精度，最多10位
  if (coordStr.includes('.')) {
    const decimalPart = coordStr.split('.')[1]
    const actualPrecision = Math.min(decimalPart.length, 10)
    
    // 至少保留8位小数，如果原始数据精度更高则保留更高精度
    const precision = Math.max(actualPrecision, 8)
    return coordinate.toFixed(precision)
  } else {
    // 没有小数部分，默认8位精度
    return coordinate.toFixed(8)
  }
}

// ===== 左侧边栏功能 =====

// 清空所有要素
const clearAllFeatures = () => {
  uni.showModal({
    title: '确认清空',
    content: '此操作将清空地图上所有绘制的要素，是否继续？',
    confirmText: '确定',
    cancelText: '取消',
    success: (res) => {
      if (res.confirm) {
        if (vectorSource) {
          vectorSource.clear()
          featureFiles.splice(0, featureFiles.length)
          selectedFeature.value = null
          uni.showToast({
            title: '已清空所有要素',
            icon: 'success'
          })
        }
      }
    }
  })
}

// 文件管理功能
const getFileIcon = (type) => {
  const iconMap = {
    'geojson': '🗺️',
    'kml': '📍',
    'gpx': '🧭',
    'tiff': '🖼️',
    'geotiff': '🗾'
  }
  return iconMap[type.toLowerCase()] || '📄'
}

const exportAllFiles = () => {
  if (loadedFiles.value.length === 0) {
    uni.showToast({
      title: '暂无文件可导出',
      icon: 'none'
    })
    return
  }
  
  uni.showModal({
    title: '批量导出',
    content: `即将导出 ${loadedFiles.value.length} 个文件`,
    success: (res) => {
      if (res.confirm) {
        // 实现批量导出逻辑
        uni.showToast({
          title: '导出功能开发中',
          icon: 'none'
        })
      }
    }
  })
}

const clearAllFiles = () => {
  uni.showModal({
    title: '确认清空',
    content: '此操作将清空所有已加载的文件，是否继续？',
    success: (res) => {
      if (res.confirm) {
        loadedFiles.value = []
        // 清空地图上的图层
        if (map) {
          const layers = map.getLayers().getArray().slice()
          layers.forEach(layer => {
            if (layer.get('isDataLayer')) {
              map.removeLayer(layer)
            }
          })
        }
        uni.showToast({
          title: '已清空所有文件',
          icon: 'success'
        })
      }
    }
  })
}

const toggleFileVisibility = (fileId) => {
  const file = loadedFiles.value.find(f => f.id === fileId)
  if (file) {
    file.visible = !file.visible
    // 在地图上切换图层显示
    if (map) {
      const layers = map.getLayers().getArray()
      const targetLayer = layers.find(layer => layer.get('fileId') === fileId)
      if (targetLayer) {
        targetLayer.setVisible(file.visible)
      }
    }
  }
}

const zoomToFile = (fileId) => {
  const file = loadedFiles.value.find(f => f.id === fileId)
  if (file && file.extent && map) {
    map.getView().fit(file.extent, {
      duration: 1000,
      padding: [20, 20, 20, 20]
    })
  }
}

const removeFile = (fileId) => {
  uni.showModal({
    title: '删除文件',
    content: '确定要删除此文件吗？',
    success: (res) => {
      if (res.confirm) {
        const fileIndex = loadedFiles.value.findIndex(f => f.id === fileId)
        if (fileIndex !== -1) {
          loadedFiles.value.splice(fileIndex, 1)
          
          // 从地图移除对应图层
          if (map) {
            const layers = map.getLayers().getArray().slice()
            layers.forEach(layer => {
              if (layer.get('fileId') === fileId) {
                map.removeLayer(layer)
              }
            })
          }
          
          uni.showToast({
            title: '文件已删除',
            icon: 'success'
          })
        }
      }
    }
  })
}

// 绘制工具功能
const finishDrawing = () => {
  if (drawInteraction) {
    drawInteraction.finishDrawing()
    uni.showToast({
      title: '绘制完成',
      icon: 'success'
    })
  }
}

const cancelDrawing = () => {
  if (drawInteraction) {
    drawInteraction.abortDrawing()
    setDrawTool('select')
    uni.showToast({
      title: '已取消绘制',
      icon: 'none'
    })
  }
}

// 监听预警数据变化
watch(alerts, (newAlerts) => {
  if (alertSource && newAlerts) {
    loadAlertMarkers()
  }
}, { deep: true })

// 监听避险点数据变化
watch(shelters, (newShelters) => {
  if (shelterSource && newShelters) {
    loadShelterMarkers()
  }
}, { deep: true })

// 全局错误处理
const setupErrorHandlers = () => {
  // 处理未捕获的Promise错误
  window.addEventListener('unhandledrejection', (event) => {
    console.warn('🔄 捕获到未处理的Promise错误:', event.reason)
    // 静默处理浏览器扩展和消息端口错误
    if (event.reason && event.reason.message && 
        (event.reason.message.includes('message port closed') || 
         event.reason.message.includes('Extension context invalidated'))) {
      event.preventDefault()
    }
  })
  
  // 处理全局JavaScript错误  
  window.addEventListener('error', (event) => {
    // 过滤掉浏览器扩展相关的错误
    if (event.message.includes('message port closed') || 
        event.message.includes('Extension context invalidated') ||
        event.message.includes('chrome-extension')) {
      event.preventDefault()
      return false
    }
  })
}

// 自动定位功能
const performInitialLocation = async () => {
  if (!autoLocationEnabled.value) {
    console.log('🔕 自动定位功能已禁用')
    return
  }
  
  // 确保地图已经初始化
  if (!map) {
    console.log('⏳ 地图未初始化，延迟自动定位...')
    setTimeout(performInitialLocation, 500)
    return
  }
  
  console.log('🎯 开始自动定位...')
  isInitialLocationLoading.value = true
  
  try {
    // 使用现有的定位逻辑，但不显示加载提示（避免重复）
    const { position } = await locateWithFallback()
    
    if (position && position.lat && position.lng) {
      // 更新定位数据
      currentLocation.value = {
        lat: position.lat,
        lng: position.lng,
        accuracy: position.accuracy || null
      }
      
      locationUpdateTime.value = new Date().toLocaleTimeString('zh-CN')
      locationError.value = ''
      
      console.log('✅ 自动定位成功:', currentLocation.value)
      
      // 在地图上显示定位点并调整视图
      showLocationOnMap()
      
      // 显示成功提示
      uni.showToast({
        title: '定位成功，地图已调整到当前位置',
        icon: 'success',
        duration: 2000
      })
      
      // 定位成功后自动获取避险点数据
      setTimeout(async () => {
        try {
          console.log('🔄 自动定位成功，获取附近避险点数据...')
          await fetchRealShelterData()
          await loadShelterMarkers()
        } catch (error) {
          console.warn('自动获取避险点数据失败:', error)
        }
      }, 1000)
      
    } else {
      throw new Error('定位数据无效')
    }
  } catch (error) {
    console.error('❌ 自动定位失败:', error)
    locationError.value = error.message || '自动定位失败'
    
    // 不显示错误提示，避免干扰用户，用户可以手动点击定位按钮
    console.log('💡 自动定位失败，用户可以手动进行定位')
  } finally {
    isInitialLocationLoading.value = false
  }
}

// 切换自动定位设置
const toggleAutoLocation = () => {
  autoLocationEnabled.value = !autoLocationEnabled.value
  
  // 保存设置到本地存储
  saveAutoLocationSetting()
  
  const statusText = autoLocationEnabled.value ? '已启用' : '已禁用'
  uni.showToast({
    title: `自动定位${statusText}`,
    icon: autoLocationEnabled.value ? 'success' : 'none',
    duration: 1500
  })
  
  // 如果启用了自动定位且当前没有位置信息，立即进行定位
  if (autoLocationEnabled.value && !currentLocation.value) {
    setTimeout(performInitialLocation, 500)
  }
  
  console.log('⚙️ 自动定位设置已更改:', autoLocationEnabled.value)
}

/**
 * 添加 lifeline:user_drawings WMS 图层（性能优化版）
 */
const addUserDrawingsWMSLayer = () => {
  try {
    // 创建 WMS 数据源 - 添加性能优化参数
    const wmsSource = new TileWMS({
      url: '/geoserver/wms',
      params: {
        'LAYERS': 'lifeline:user_drawings',
        'TILED': true,
        'VERSION': '1.3.0',
        'FORMAT': 'image/png8', // 使用PNG8减小图片大小
        'TRANSPARENT': true
      },
      serverType: 'geoserver',
      crossOrigin: 'anonymous',
      // 性能优化配置
      transition: 0, // 禁用过渡动画，减少重绘
      cacheSize: 512, // 增加缓存大小（默认2048瓦片）
      tileLoadFunction: undefined, // 使用默认加载函数
      // 添加瓦片网格配置以优化加载
      tileGrid: undefined // 使用默认瓦片网格
    })

    // 预加载事件 - 减少加载时的卡顿
    wmsSource.on('tileloadstart', function() {
      // 可选：添加加载指示器
    })
    
    wmsSource.on('tileloadend', function() {
      // 可选：移除加载指示器
    })
    
    wmsSource.on('tileloaderror', function(event) {
      console.warn('⚠️ WMS瓦片加载失败:', event)
    })

    // 创建 WMS 图层 - 添加渲染优化
    userDrawingsWMSLayer.value = new TileLayer({
      name: 'user_drawings_wms',
      source: wmsSource,
      opacity: 0.7,
      visible: wmsLayerVisible.value,
      zIndex: 500, // 在底图之上，矢量图层之下
      // 性能优化配置
      preload: 0, // 不预加载额外层级（减少请求）
      useInterimTilesOnError: false, // 出错时不使用临时瓦片
      // 启用GPU加速渲染
      className: 'ol-layer-wms-optimized'
    })

    // 添加到地图
    map.addLayer(userDrawingsWMSLayer.value)
    
    console.log('✅ 已添加 lifeline:user_drawings WMS 图层（性能优化）')
    
    uni.showToast({
      title: '已连接GeoServer图层',
      icon: 'success',
      duration: 2000
    })
  } catch (error) {
    console.error('❌ 添加 WMS 图层失败:', error)
    uni.showToast({
      title: 'WMS图层加载失败',
      icon: 'none'
    })
  }
}

/**
 * 切换 WMS 图层可见性
 */
const toggleWMSLayerVisibility = () => {
  if (userDrawingsWMSLayer.value) {
    wmsLayerVisible.value = !wmsLayerVisible.value
    userDrawingsWMSLayer.value.setVisible(wmsLayerVisible.value)
    
    uni.showToast({
      title: `WMS图层已${wmsLayerVisible.value ? '显示' : '隐藏'}`,
      icon: 'success'
    })
    
    console.log(`🔄 WMS图层可见性: ${wmsLayerVisible.value}`)
  }
}

/**
 * 刷新 WMS 图层
 */
const refreshWMSLayer = () => {
  if (userDrawingsWMSLayer.value) {
    const source = userDrawingsWMSLayer.value.getSource()
    source.refresh()
    
    uni.showToast({
      title: 'WMS图层已刷新',
      icon: 'success'
    })
    
    console.log('🔄 WMS图层已刷新')
  }
}

/**
 * 从 GeoServer 加载用户绘制数据
 */
const loadDataFromGeoServer = async () => {
  try {
    loading.value = true
    loadingText.value = '加载服务器数据...'

    // 优化：减少初始加载数量，避免超时
    const geojson = await geoServerService.getFeatures('user_drawings', {
      maxFeatures: 1000  // 从5000减少到1000，避免超时
    })

    console.log('📥 从GeoServer加载的数据:', geojson)

    // 解析为 OpenLayers Features
    const format = new GeoJSON()
    const features = format.readFeatures(geojson, {
      featureProjection: 'EPSG:3857'
    })

    console.log(`✅ 解析了 ${features.length} 个要素`)

    // 添加到地图
    vectorSource.clear()
    featureFiles.splice(0) // 清空现有文件列表
    deletedFeatures.splice(0) // 清空删除列表
    
    // 同时处理GeoJSON原始数据和OpenLayers Features
    const geojsonFeatures = geojson.features || []
    
    features.forEach((feature, index) => {
      vectorSource.addFeature(feature)
      
      // 尝试从多个来源获取ID
      let featureId = feature.getId()
      
      // 如果OpenLayers没有解析到ID，尝试从原始GeoJSON中获取
      if (!featureId && geojsonFeatures[index]) {
        featureId = geojsonFeatures[index].id
        if (featureId) {
          feature.setId(featureId) // 设置到OpenLayers feature中
          console.log(`📝 从GeoJSON提取ID: ${featureId}`)
        }
      }
      
      console.log(`要素 ${index}: ID=${featureId}, 名称=${feature.get('feature_name')}`)
      
      // 恢复自定义样式
      let customStyle = null
      const customStyleStr = feature.get('custom_style')
      if (customStyleStr) {
        try {
          customStyle = JSON.parse(customStyleStr)
          // 应用自定义样式到要素
          const geometryType = feature.getGeometry().getType()
          const style = createStyleFromConfig(geometryType, customStyle)
          feature.setStyle(style)
          console.log(`🎨 已恢复要素样式: ${feature.get('feature_name')}`)
        } catch (error) {
          console.warn(`⚠️ 解析样式数据失败:`, error)
        }
      }
      
      // 添加到文件管理列表
      featureFiles.push({
        id: featureId || `feature_${Date.now()}_${Math.random()}`,
        name: feature.get('feature_name') || feature.get('name') || '未命名要素',
        type: feature.getGeometry().getType(),
        coordinates: getFeatureCoordinateCount(feature),
        feature: feature,
        saved: true, // 从服务器加载的数据标记为已保存
        visible: true, // 添加可见性属性，默认为显示状态
        serverFeatureId: featureId, // 保存服务器要素ID，用于删除/更新操作
        customStyle: customStyle // 保存自定义样式配置
      })
    })

    loading.value = false
    
    uni.showToast({
      title: `已加载 ${features.length} 个要素`,
      icon: 'success'
    })

    console.log(`✅ 从 GeoServer 加载 ${features.length} 个要素`)
  } catch (error) {
    loading.value = false
    console.error('❌ 加载 GeoServer 数据失败:', error)

    // 降级到本地模式
    syncMode.value = 'local'

    // 提供更详细的错误信息
    let errorMsg = '加载失败，已切换到本地模式'
    if (error.message.includes('超时')) {
      errorMsg = 'GeoServer响应超时，已切换到本地模式'
    } else if (error.message.includes('网络')) {
      errorMsg = '网络连接失败，已切换到本地模式'
    }

    uni.showToast({
      title: errorMsg,
      icon: 'none',
      duration: 3000
    })
  }
}

/**
 * 同步到 GeoServer（增量同步）
 */
const saveToGeoServer = async (features = null) => {
  const format = new GeoJSON()
  let insertCount = 0
  let updateCount = 0
  let deleteCount = 0
  let errorCount = 0
  let readOnlyError = false

  try {
    // 1. 同步删除操作
    if (deletedFeatures.length > 0) {
      console.log(`🗑️ 同步删除 ${deletedFeatures.length} 个要素...`)

      // 过滤掉没有有效ID的要素
      const validDeletes = deletedFeatures.filter(d => {
        if (!d.id || d.id === 'undefined' || d.id.startsWith('feature_')) {
          console.warn(`⚠️ 跳过无效ID的删除: ${d.name} (ID: ${d.id})`)
          return false
        }
        return true
      })

      console.log(`🔍 有效删除请求: ${validDeletes.length}/${deletedFeatures.length}`)

      for (const deleted of validDeletes) {
        try {
          console.log(`🗑️ 删除要素: ${deleted.name} (ID: ${deleted.id})`)
          await geoServerService.deleteFeature('user_drawings', deleted.id)
          deleteCount++
          console.log(`✅ 删除成功: ${deleted.name}`)
        } catch (error) {
          console.error(`❌ 删除要素失败 ${deleted.name}:`, error)

          // 检查是否是只读错误
          if (error.message && error.message.includes('READ_ONLY')) {
            readOnlyError = true
            console.error('⚠️ GeoServer 图层为只读状态，无法执行删除操作')
          }

          errorCount++
        }
      }
      // 清空删除列表
      deletedFeatures.splice(0)
    }

    // 2. 同步新增/修改操作（区分 INSERT 和 UPDATE）
    const unsavedFiles = featureFiles.filter(f => !f.saved)
    
    if (unsavedFiles.length > 0) {
      console.log(`💾 处理 ${unsavedFiles.length} 个未保存的要素...`)
      
      for (const fileItem of unsavedFiles) {
        try {
          const feature = fileItem.feature
          let geometry = feature.getGeometry()

          // 如果是Circle类型，先转换为Polygon
          if (geometry.getType() === 'Circle') {
            console.log('🔄 将Circle转换为Polygon')
            const polygon = fromCircle(geometry)
            geometry = polygon
            feature.setGeometry(polygon)
          }

          // 转换为 GeoJSON
          const geojson = JSON.parse(format.writeFeature(feature, {
            featureProjection: 'EPSG:3857',
            dataProjection: 'EPSG:4326'
          }))

          // 准备数据
          const featureData = {
            type: 'Feature',
            geometry: geojson.geometry,
            properties: {
              user_id: 'current_user', // 替换为实际用户ID
              feature_name: fileItem.name || '未命名',
              feature_type: fileItem.type || feature.getGeometry().getType(),
              properties: JSON.stringify(feature.getProperties()),
              custom_style: fileItem.customStyle ? JSON.stringify(fileItem.customStyle) : null
            }
          }

          // 判断是更新还是插入
          if (fileItem.serverFeatureId) {
            // 已有服务器ID，执行更新操作
            console.log(`🔄 更新要素: ${fileItem.name} (ID: ${fileItem.serverFeatureId})`)
            
            const updateProperties = {
              feature_name: fileItem.name || '未命名',
              feature_type: fileItem.type || feature.getGeometry().getType(),
              properties: JSON.stringify(feature.getProperties()),
              custom_style: fileItem.customStyle ? JSON.stringify(fileItem.customStyle) : null
            }
            
            await geoServerService.updateFeature('user_drawings', fileItem.serverFeatureId, updateProperties)
            console.log(`✅ 更新要素成功: ${fileItem.name}`)
            
            updateCount++
          } else {
            // 没有服务器ID，执行插入操作
            console.log(`➕ 插入新要素: ${fileItem.name}`)
            
            const result = await geoServerService.insertFeature('user_drawings', featureData)
            
            // 保存服务器返回的要素ID
            if (result.featureId) {
              fileItem.serverFeatureId = result.featureId
              fileItem.id = result.featureId
              feature.setId(result.featureId)
              console.log(`💾 插入要素成功，获得ID: ${result.featureId}`)
            } else {
              console.warn(`⚠️ 插入成功但未获得服务器ID: ${fileItem.name}`)
            }
            
            insertCount++
          }

          // 标记为已保存
          fileItem.saved = true

        } catch (error) {
          console.error(`❌ 保存要素失败 ${fileItem.name}:`, error)

          // 检查是否是只读错误
          if (error.message && error.message.includes('READ_ONLY')) {
            readOnlyError = true
            console.error('⚠️ GeoServer 图层为只读状态，无法执行新增/更新操作')
          }

          errorCount++
        }
      }
    }

    // 3. 显示同步结果
    const messages = []
    if (insertCount > 0) messages.push(`新增 ${insertCount} 个`)
    if (updateCount > 0) messages.push(`更新 ${updateCount} 个`)
    if (deleteCount > 0) messages.push(`删除 ${deleteCount} 个`)
    if (errorCount > 0) messages.push(`失败 ${errorCount} 个`)

    const resultMessage = messages.length > 0
      ? `同步完成：${messages.join('，')}`
      : '没有需要同步的数据'

    // 如果有只读错误，给出特殊提示
    if (readOnlyError) {
      uni.showModal({
        title: '图层只读提示',
        content: 'GeoServer 图层 "user_drawings" 为只读状态，无法修改。\n\n解决方法：\n1. 在 GeoServer 管理界面中，找到该图层设置\n2. 确保数据存储（Data Store）不是只读的\n3. 检查图层的事务（Transaction）功能是否启用\n4. 或切换到本地模式进行保存',
        showCancel: true,
        cancelText: '切换到本地',
        confirmText: '知道了',
        success: (res) => {
          if (res.cancel) {
            // 切换到本地模式
            syncMode.value = 'local'
            uni.showToast({
              title: '已切换到本地模式',
              icon: 'success'
            })
          }
        }
      })
      return
    }

    uni.showToast({
      title: resultMessage,
      icon: errorCount > 0 ? 'none' : 'success',
      duration: 2000
    })

    console.log(`✅ GeoServer 同步完成: 新增 ${insertCount}, 更新 ${updateCount}, 删除 ${deleteCount}, 失败 ${errorCount}`)
    
    // 刷新 WMS 图层以显示更新后的数据
    if (insertCount > 0 || updateCount > 0 || deleteCount > 0) {
      setTimeout(refreshWMSLayer, 1000)
    }
    
    return {
      success: errorCount === 0,
      insertCount,
      updateCount,
      deleteCount,
      errorCount
    }
  } catch (error) {
    console.error('❌ GeoServer 同步失败:', error)
    uni.showToast({
      title: '同步失败',
      icon: 'error'
    })
    throw error
  }
}

/**
 * 计算未同步的数据数量
 */
const unsyncedCount = computed(() => {
  const unsavedCount = featureFiles.filter(f => !f.saved).length
  const deletedCount = deletedFeatures.length
  return unsavedCount + deletedCount
})

/**
 * 同步状态提示
 */
const syncStatusText = computed(() => {
  if (syncMode.value !== 'server') return ''
  
  const count = unsyncedCount.value
  if (count === 0) return '已全部同步'
  
  const unsaved = featureFiles.filter(f => !f.saved).length
  const deleted = deletedFeatures.length
  const parts = []
  if (unsaved > 0) parts.push(`${unsaved}个未保存`)
  if (deleted > 0) parts.push(`${deleted}个待删除`)
  
  return parts.join('，')
})

/**
 * 同步模式标题
 */
const syncModeTitle = computed(() => {
  if (!geoServerAvailable.value) {
    return 'GeoServer 离线 - 仅本地模式'
  }
  return syncMode.value === 'server' 
    ? '当前：服务器模式 - 数据保存到 GeoServer' 
    : '当前：本地模式 - 数据保存到浏览器'
})

/**
 * 切换同步模式
 */
const toggleSyncMode = async () => {
  if (!geoServerAvailable.value) {
    uni.showModal({
      title: '服务器不可用',
      content: 'GeoServer 服务器当前不可用，无法切换到服务器模式。',
      showCancel: false
    })
    return
  }

  uni.showModal({
    title: '切换同步模式',
    content: `确定要切换到${syncMode.value === 'local' ? '服务器' : '本地'}模式吗？`,
    success: async (res) => {
      if (res.confirm) {
        const newMode = syncMode.value === 'local' ? 'server' : 'local'
        
        if (newMode === 'server') {
          // 切换到服务器模式，加载服务器数据
          await loadDataFromGeoServer()
        }
        
        syncMode.value = newMode
        
        uni.showToast({
          title: `已切换到${newMode === 'server' ? '服务器' : '本地'}模式`,
          icon: 'success'
        })
      }
    }
  })
}

/**
 * 用户手势触发的定位
 */
const manualLocation = async () => {
  try {
    console.log('🎯 手动定位请求...')
    loading.value = true
    loadingText.value = '正在定位...'
    
    const location = await locateWithFallback()
    
    if (location) {
      showUserLocation(location)
      
      // 获取附近避险点数据
      if (map && map.getView()) {
        setTimeout(() => fetchRealShelterData(), 500)
      }
      
      uni.showToast({
        title: '定位成功',
        icon: 'success'
      })
    } else {
      uni.showToast({
        title: '定位失败',
        icon: 'none'
      })
    }
  } catch (error) {
    console.error('❌ 手动定位失败:', error)
    uni.showToast({
      title: '定位失败',
      icon: 'none'
    })
  } finally {
    loading.value = false
  }
}

// 页面生命周期
onMounted(() => {
  // 恢复自动定位设置
  loadAutoLocationSetting()

  // 设置错误处理
  setupErrorHandlers()

  setTimeout(() => {
    try {
      initMap()
      refreshAlertsData({ force: true }) // 初始化预警数据

      // 如果启用了自动定位，则触发初始定位
      if (autoLocationEnabled.value) {
        console.log('🎯 自动定位已启用，开始初始定位...')
        setTimeout(performInitialLocation, 800)
      } else {
        console.log('🎯 地图初始化完成，自动定位未启用')
      }
    } catch (error) {
      console.error('❌ 初始化失败:', error)
      loading.value = false
    }
  }, 100)
})

onUnmounted(() => {
  // 清理定位标记
  clearLocationMarker()
  
  // 清理路线图层
  clearRouteLayers()
  
  // 清理全局事件监听器
  try {
    // 注意：实际应用中应该保存监听器引用以便正确移除
    // 这里只是示例性清理，实际效果有限
  } catch (error) {
    // 忽略清理错误
  }
  
  if (map) {
    map.dispose()
    map = null
  }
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
  margin-top: 70px;
  min-height: calc(100vh - 70px);
}

/* GIS布局 - 三栏布局 */
.gis-layout {
  display: flex;
  height: calc(100vh - 70px);
  gap: 0;
}

/* 左侧边栏 */
.left-sidebar {
  width: 300px;
  height: 100%;
  background: white;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0;
  flex-shrink: 0;
}

/* 地图容器 - 性能优化版 */
.map-container {
  flex: 1;
  position: relative;
  overscroll-behavior: contain;
  background: #f0f0f0;
  /* 启用硬件加速 */
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  will-change: transform;
  /* 优化渲染性能 */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* 右侧边栏 */
.right-sidebar {
  width: 360px;
  height: 100%;
  background: white;
  box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  flex-shrink: 0;
}

.map-content {
  width: 100%;
  height: 100%;
  overscroll-behavior: contain;
  /* 启用硬件加速 */
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
}

/* OpenLayers 地图容器优化 */
#openlayers-gis-map {
  width: 100%;
  height: 100%;
  /* 启用GPU加速 */
  transform: translate3d(0, 0, 0);
  -webkit-transform: translate3d(0, 0, 0);
  will-change: transform;
  /* 优化渲染 */
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* OpenLayers 图层优化 */
.ol-layer {
  transform: translate3d(0, 0, 0);
  -webkit-transform: translate3d(0, 0, 0);
}

/* WMS图层优化 */
.ol-layer-wms-optimized canvas {
  /* 启用图像平滑优化 */
  image-rendering: -webkit-optimize-contrast;
  image-rendering: crisp-edges;
}

/* ===== 左侧边栏样式 ===== */

/* 信息卡片 - 紧凑模式 */
.info-card.compact {
  margin-bottom: 0;
  border-bottom: 1px solid #f0f0f0;
  border-radius: 0;
}

.info-card.compact .card-header {
  padding: 10px 14px;
  cursor: pointer;
  user-select: none;
  transition: background 0.2s ease;
}

.info-card.compact .card-header:hover {
  background: rgba(102, 126, 234, 0.05);
}

.info-card.compact .card-content {
  padding: 0 14px 12px 14px;
}

/* 折叠图标 */
.collapse-icon {
  font-size: 12px;
  color: #999;
  transition: transform 0.2s ease;
  margin-left: auto;
}

.collapse-icon.small {
  font-size: 10px;
  padding: 2px 6px;
  cursor: pointer;
}

.collapse-icon.small:hover {
  color: #667eea;
}

/* 项目管理样式 */
.project-info {
  margin-bottom: 16px;
}

.project-info.compact {
  margin-bottom: 10px;
}

.project-name-input {
  width: 100%;
  height: 44px;
  line-height: 22px;
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  background: white;
  transition: all 0.2s ease;
  margin-bottom: 8px;
  box-sizing: border-box;
}

.project-name-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.project-time {
  font-size: 12px;
  color: #666;
}

.project-status {
  display: flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #dc3545;
}

.status-dot.saved {
  background: #28a745;
}

.status-text {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

/* GeoServer 同步模式指示器样式 */
.sync-mode-indicator {
  padding: 8px 0;
  margin-top: 8px;
}

.sync-mode-indicator.compact {
  padding: 6px 0;
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.sync-mode-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(102, 126, 234, 0.05);
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  flex: 1;
}

.sync-mode-item:hover {
  background: rgba(102, 126, 234, 0.1);
}

.sync-icon {
  font-size: 14px;
}

.sync-text {
  flex: 1;
  font-size: 12px;
  font-weight: 500;
  color: #333;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 0 0 1px rgba(0,0,0,0.1);
}

.status-indicator.online {
  background: #4caf50;
  animation: pulse 2s infinite;
}

.status-indicator.offline {
  background: #f44336;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* GeoServer 图层控制样式 */
.geoserver-controls {
  padding: 8px 0;
  border-top: 1px solid #f5f5f5;
  margin-top: 6px;
}

.geoserver-controls.compact {
  padding: 6px 0;
  margin-top: 4px;
}

.control-header {
  margin-bottom: 8px;
}

.control-title {
  font-size: 13px;
  font-weight: 600;
  color: #333;
}

.layer-controls {
  background: rgba(102, 126, 234, 0.03);
  border-radius: 4px;
  padding: 6px;
}

.layer-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 6px;
}

.layer-item.compact {
  padding: 3px 4px;
}

.layer-name {
  font-size: 11px;
  color: #555;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.layer-buttons {
  display: flex;
  gap: 4px;
}

.layer-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.8);
  border: 1px solid #e0e0e0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.layer-btn:hover {
  background: rgba(102, 126, 234, 0.1);
  border-color: #667eea;
}

.layer-btn.active {
  background: rgba(102, 126, 234, 0.15);
  border-color: #667eea;
}

.layer-btn .btn-icon {
  font-size: 11px;
}

/* 项目工具栏 - 单行布局 */
.project-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
  flex-wrap: wrap;
}

.project-toolbar.compact {
  padding: 6px 0;
  gap: 4px;
}

.toolbar-btn {
  position: relative;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.toolbar-btn:hover {
  background: rgba(102, 126, 234, 0.1);
  border-color: #667eea;
  transform: translateY(-1px);
}

.toolbar-btn.active {
  background: #667eea;
  border-color: #667eea;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.toolbar-btn.active .btn-icon {
  color: white;
}

.toolbar-btn .btn-icon {
  font-size: 16px;
  transition: color 0.2s ease;
}

/* Tooltip样式 */
.toolbar-btn::after {
  content: attr(title);
  position: absolute;
  bottom: -32px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  z-index: 1000;
  pointer-events: none;
}

.toolbar-btn:hover::after {
  opacity: 1;
  visibility: visible;
  bottom: -28px;
}

/* 分隔线 */
.separator {
  width: 1px;
  height: 24px;
  background: #e0e0e0;
  margin: 0 4px;
}

/* 绘制工具单行工具栏样式 */
.draw-tools-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.draw-tools-toolbar.compact {
  padding: 6px 0;
  gap: 4px;
  margin-bottom: 8px;
}

.draw-tool-btn {
  position: relative;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.draw-tool-btn:hover {
  background: rgba(0, 122, 255, 0.1);
  border-color: #007AFF;
  transform: translateY(-1px);
}

.draw-tool-btn.active {
  background: #007AFF;
  border-color: #007AFF;
  box-shadow: 0 2px 8px rgba(0, 122, 255, 0.3);
}

.draw-tool-btn.active .tool-icon {
  color: white;
}

.draw-tool-btn .tool-icon {
  font-size: 16px;
  transition: color 0.2s ease;
}

.draw-tool-btn .tool-icon {
  font-size: 16px;
  transition: color 0.2s ease;
}

/* 绘制工具Tooltip样式 */
.draw-tool-btn::after {
  content: attr(title);
  position: absolute;
  bottom: -32px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 11px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  z-index: 1000;
  pointer-events: none;
}

.draw-tool-btn:hover::after {
  opacity: 1;
  visibility: visible;
  bottom: -28px;
}

/* 绘制选项 */
.draw-options {
  border-top: 1px solid #f0f0f0;
  padding-top: 8px;
  display: flex;
  gap: 6px;
}

.draw-options.compact {
  padding-top: 6px;
  gap: 4px;
}

.draw-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background: #f8f9fa;
  border-radius: 6px;
  flex: 1;
}

.option-label {
  font-size: 11px;
  color: #666;
}

.option-btn {
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.option-btn:hover {
  background: #007AFF;
  border-color: #007AFF;
}

.option-btn:hover .option-icon {
  color: white;
}

.option-icon {
  font-size: 12px;
  font-weight: 600;
}

/* 文件管理样式 */
.file-actions {
  display: flex;
  gap: 4px;
}

.file-action-btn {
  position: relative;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.file-action-btn:hover {
  background: rgba(102, 126, 234, 0.1);
  border-color: #667eea;
}

.file-action-btn::after {
  content: attr(title);
  position: absolute;
  bottom: -28px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  color: white;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 10px;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  z-index: 1000;
  pointer-events: none;
}

.file-action-btn:hover::after {
  opacity: 1;
  visibility: visible;
}

.action-icon {
  font-size: 12px;
}

.loaded-files-list {
  max-height: 200px;
  overflow-y: auto;
}

.loaded-files-list.compact {
  max-height: 180px;
}

.loaded-file-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 6px;
  margin-bottom: 6px;
  transition: all 0.2s ease;
}

.loaded-file-item.compact {
  padding: 6px 8px;
  margin-bottom: 4px;
}

.loaded-file-item:hover {
  background: rgba(102, 126, 234, 0.05);
}

.file-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.file-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.file-details {
  flex: 1;
  min-width: 0;
}

.file-name {
  font-size: 12px;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 2px;
}

.file-meta {
  font-size: 10px;
  color: #666;
}

.file-controls {
  display: flex;
  gap: 2px;
}

.file-control {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.file-control:hover {
  background: #667eea;
  border-color: #667eea;
}

.file-control:hover .control-icon {
  color: white;
}

.control-icon {
  font-size: 10px;
  transition: color 0.2s ease;
}

/* 批量操作 */
.batch-actions {
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
}

.batch-actions.compact {
  gap: 4px;
  margin-bottom: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 12px;
  border: 1px solid transparent;
}

.action-btn.compact {
  padding: 6px 10px;
  font-size: 11px;
}

.action-btn .btn-icon {
  font-size: 14px;
}

.action-btn.compact .btn-icon {
  font-size: 12px;
}

.action-btn .btn-text {
  font-weight: 500;
}

.batch-export-btn {
  background: #17a2b8;
  color: white;
  flex: 1;
}

.batch-export-btn:hover {
  background: #138496;
}

.clear-all-btn {
  background: #dc3545;
  color: white;
  flex: 1;
}

.clear-all-btn.compact {
  flex: 0 0 auto;
}

.clear-all-btn:hover {
  background: #c82333;
}

.sync-badge {
  display: inline-block;
  background: rgba(255, 255, 255, 0.3);
  padding: 1px 5px;
  border-radius: 10px;
  font-size: 10px;
  margin-left: 4px;
}

/* 同步状态提示 */
.sync-status-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: rgba(23, 162, 184, 0.1);
  border-radius: 6px;
  margin-bottom: 8px;
}

.sync-status-tip.compact {
  padding: 4px 8px;
  margin-bottom: 6px;
}

.sync-status-tip .status-icon {
  font-size: 12px;
}

.sync-status-tip .status-text {
  font-size: 11px;
  color: #17a2b8;
  flex: 1;
}

/* 要素文件列表 */
.feature-file-list {
  max-height: 300px;
  overflow-y: auto;
}

.feature-file-list.compact {
  max-height: 250px;
}

.feature-file-list .file-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: #f8f9fa;
  border-radius: 6px;
  margin-bottom: 6px;
  transition: all 0.2s ease;
}

.feature-file-list .file-item.compact {
  padding: 6px 8px;
  margin-bottom: 4px;
  gap: 6px;
}

.feature-file-list .file-item:hover {
  background: rgba(102, 126, 234, 0.05);
}

.feature-file-list .file-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.feature-file-list .file-details {
  flex: 1;
  min-width: 0;
}

.feature-file-list .file-name {
  font-size: 12px;
  font-weight: 600;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-bottom: 2px;
}

.feature-file-list .file-meta {
  display: flex;
  gap: 6px;
  font-size: 10px;
  color: #666;
}

.feature-file-list .file-type {
  color: #007AFF;
}

.feature-file-list .file-coords {
  color: #666;
}

.feature-file-list .file-status {
  font-size: 10px;
  color: #999;
  flex-shrink: 0;
}

.feature-file-list .file-status.saved {
  color: #28a745;
  font-weight: 600;
}

.feature-file-list .file-actions {
  display: flex;
  gap: 2px;
  flex-shrink: 0;
}

.feature-file-list .file-control {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.feature-file-list .file-control:hover {
  background: #667eea;
  border-color: #667eea;
}

.feature-file-list .file-control:hover .control-icon {
  color: white;
}

.feature-file-list .file-control.delete-control:hover {
  background: #dc3545;
  border-color: #dc3545;
}

.feature-file-list .control-icon {
  font-size: 10px;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 12px;
  text-align: center;
}

.empty-state.compact {
  padding: 16px 12px;
}

.empty-state .empty-icon {
  font-size: 32px;
  margin-bottom: 8px;
  opacity: 0.5;
}

.empty-state .empty-title {
  font-size: 13px;
  font-weight: 600;
  color: #666;
  margin-bottom: 4px;
}

.empty-state .empty-desc {
  font-size: 11px;
  color: #999;
  line-height: 1.5;
}

/* 数据导入样式 */
.import-options {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.import-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  background: #f8f9fa;
  border: 2px dashed #dee2e6;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.import-btn.compact {
  padding: 12px;
}

.import-btn:hover {
  background: rgba(102, 126, 234, 0.1);
  border-color: #667eea;
  transform: translateY(-1px);
}

.import-icon {
  font-size: 20px;
  margin-bottom: 6px;
}

.import-text {
  font-size: 13px;
  font-weight: 600;
  color: #333;
  margin-bottom: 2px;
}

.import-desc {
  font-size: 10px;
  color: #666;
  text-align: center;
}

/* 缩放控件 - 右上角 */
.zoom-controls {
  position: absolute;
  top: 20px;
  right: 20px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  backdrop-filter: blur(10px);
  pointer-events: auto;
}

.zoom-btn {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  background: rgba(255, 255, 255, 0.95);
  user-select: none;
}

.zoom-btn:hover {
  background: rgba(102, 126, 234, 0.1);
}

.zoom-btn:active {
  background: rgba(102, 126, 234, 0.2);
  transform: scale(0.95);
}

.zoom-icon {
  font-size: 20px;
  font-weight: 500;
  color: #333;
}

.zoom-separator {
  height: 1px;
  background: #e0e0e0;
}

/* 地图控制面板 - 左侧中部 */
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
  bottom: 20px;
  right: 20px;
  z-index: 1000;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.unified-layer-group {
  display: flex;
  background: rgba(255,255,255,0.95);
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
  backdrop-filter: blur(10px);
}

.unified-layer-btn {
  padding: 10px 16px;
  background: rgba(255,255,255,0.95);
  border-right: 1px solid #e0e0e0;
  transition: all 0.2s ease;
  cursor: pointer;
  min-width: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}

.unified-layer-btn:last-child {
  border-right: none;
}

.unified-layer-btn:hover {
  background: rgba(0,122,255,0.1);
}

.unified-layer-btn.active {
  background: #007AFF;
  color: white;
}

.unified-layer-btn.active:hover {
  background: #0056CC;
}

.unified-btn-text {
  font-size: 14px;
  color: #333;
  font-weight: 500;
  white-space: nowrap;
}

.unified-layer-btn.active .unified-btn-text {
  color: white;
  font-weight: 600;
}

/* 数据图层按钮组优化（两个按钮均匀分割） */
.unified-layer-group:nth-last-child(1) {
  /* 最后一个按钮组（数据图层组）的样式 */
  width: 180px; /* 与3个按钮组相同的总宽度 */
}

.unified-layer-group:nth-last-child(1) .unified-layer-btn {
  /* 2个按钮均匀分割总宽度 */
  flex: 1;
  min-width: 0; /* 允许flex收缩 */
}

/* 路线信息卡片 - 地图底部居中 */
.route-info-card {
  position: absolute;
  bottom: 32px;
  z-index: 1000;
  background: rgba(255,255,255,0.95);
  border-radius: 12px;
  padding: 12px 16px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  gap: 12px;
  white-space: nowrap;
}

.route-info-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.route-info-text {
  font-size: 14px;
  color: #333;
  font-weight: 600;
}

/* 居中辅助：底部居中显示 */
.route-info-centered {
  left: 50%;
  transform: translateX(-50%);
}

/* 清除路线按钮 */
.route-clear-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(220, 53, 69, 0.1);
  border-radius: 50%;
  cursor: pointer;
  transition: all 0.3s ease;
}

.route-clear-btn:hover {
  background: rgba(220, 53, 69, 0.2);
  transform: scale(1.1);
}

.clear-btn-text {
  font-size: 16px;
  color: #dc3545;
  font-weight: bold;
}

/* ===== GPS定位功能样式 ===== */

.action-btn.location {
  background: linear-gradient(135deg, #4285F4 0%, #34A853 100%);
  color: white;
}

.action-btn.location:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(66, 133, 244, 0.3);
}

.action-btn.location.loading {
  opacity: 0.7;
  pointer-events: none;
  cursor: not-allowed;
}

/* 定位状态样式 */
.location-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 20px;
  text-align: center;
}

.location-status.error {
  padding: 25px 20px;
}

.location-status.auto-locating {
  background: rgba(102, 126, 234, 0.1);
  border: 1px solid rgba(102, 126, 234, 0.2);
  border-radius: 12px;
  padding: 25px 20px;
}

.location-status.auto-locating .status-title {
  color: #667eea;
  font-weight: 600;
}

.status-icon {
  font-size: 40px;
  margin-bottom: 12px;
}

.status-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.status-desc {
  font-size: 13px;
  color: #666;
  line-height: 1.4;
  margin-bottom: 16px;
}

.status-actions {
  display: flex;
  justify-content: center;
}

.status-btn {
  background: #4285F4;
  color: white;
  padding: 8px 20px;
  border-radius: 16px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}

.status-btn:hover {
  background: #3367D6;
  transform: translateY(-1px);
}

/* 小型加载动画 */
.loading-spinner-small {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(66, 133, 244, 0.2);
  border-top-color: #4285F4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 12px;
}

/* 定位信息样式 */
.location-info {
  padding: 0;
}

.location-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f5f5f5;
}

.location-item:last-child {
  border-bottom: none;
  margin-bottom: 8px;
}

.location-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.location-value {
  font-size: 12px;
  color: #333;
  font-weight: 600;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
}

/* 定位操作按钮 */
/* 自动定位切换开关 */
.auto-location-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 8px;
  transition: all 0.3s ease;
  margin-right: 10px;
}

.auto-location-toggle:hover {
  background: rgba(0, 0, 0, 0.05);
}

.toggle-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.toggle-switch {
  width: 36px;
  height: 20px;
  background: #ddd;
  border-radius: 10px;
  position: relative;
  transition: all 0.3s ease;
}

.toggle-switch.active {
  background: #667eea;
}

.toggle-handle {
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  position: absolute;
  top: 2px;
  left: 2px;
  transition: all 0.3s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.toggle-switch.active .toggle-handle {
  transform: translateX(16px);
}

.location-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.location-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 12px;
  font-weight: 500;
}

.location-btn:first-child {
  background: #4285F4;
  color: white;
}

.location-btn:first-child:hover {
  background: #3367D6;
  transform: translateY(-1px);
}

.location-btn.secondary {
  background: #f8f9fa;
  color: #666;
  border: 1px solid #e0e0e0;
}

.location-btn.secondary:hover {
  background: #e9ecef;
  border-color: #ced4da;
  transform: translateY(-1px);
}

.location-btn .btn-icon {
  font-size: 13px;
}

.location-btn .btn-text {
  font-size: 12px;
}

/* ===== 右侧边栏预警系统样式（参考首页设计） ===== */

/* 卡片头部样式 */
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

.tip-text {
  font-size: 13px;
  color: #999;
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

.action-btn.upload {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.action-btn.upload:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn-icon {
  font-size: 14px;
}

.btn-text {
  font-weight: 500;
  font-size: 12px;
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

/* 内容列表 */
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

/* 列表项内容 */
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

.meta-status {
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 500;
  white-space: nowrap;
}

.meta-status.available {
  color: #4caf50;
  background: rgba(76, 175, 80, 0.1);
}

.meta-status.unavailable {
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


/* 信息卡片 */
.info-card {
  background: white;
  border-radius: 10px;
  padding: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  flex-shrink: 0;
  overflow: hidden;
  margin-bottom: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid #f0f0f0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}

.card-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.card-count {
  font-size: 11px;
  color: #666;
  background: rgba(102, 126, 234, 0.1);
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.clear-loaded-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(244, 67, 54, 0.1);
  border: 1px solid rgba(244, 67, 54, 0.3);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.clear-loaded-btn:hover {
  background: rgba(244, 67, 54, 0.2);
  border-color: #f44336;
  transform: scale(1.05);
}

.clear-loaded-btn:active {
  transform: scale(0.95);
}

.clear-icon {
  font-size: 12px;
  color: #f44336;
}

.close-btn {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-radius: 50%;
  font-size: 16px;
  color: #999;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #f0f0f0;
  color: #333;
}

.card-content {
  padding: 12px 14px;
}

/* 图层列表 */
.layer-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.layer-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.layer-item:hover {
  background: rgba(102, 126, 234, 0.1);
}

.layer-info {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
}

.layer-icon {
  font-size: 18px;
}

.layer-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.layer-name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.layer-count {
  font-size: 12px;
  color: #666;
}

.layer-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.layer-toggle {
  padding: 4px 10px;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.layer-toggle:hover {
  background: #667eea;
  border-color: #667eea;
}

.layer-toggle:hover .toggle-text {
  color: white;
}

.layer-toggle.active {
  background: #667eea;
  border-color: #667eea;
}

.toggle-text {
  font-size: 11px;
  color: #666;
  font-weight: 500;
}

.layer-toggle.active .toggle-text {
  color: white;
}

.layer-control {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.layer-control:hover {
  background: #f0f0f0;
  border-color: #667eea;
}

.control-icon-small {
  font-size: 12px;
}

/* 属性面板 */
.property-section {
  margin-bottom: 20px;
}

.property-section:last-child {
  margin-bottom: 0;
}

.section-title {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
}

.property-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.property-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.property-value {
  font-size: 13px;
  color: #333;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.property-item-editable {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.property-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 13px;
  background: white;
  transition: all 0.2s ease;
}

.property-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.coordinates-textarea {
  width: 100%;
  height: 80px;
  padding: 8px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 12px;
  font-family: 'SF Mono', 'Monaco', 'Consolas', monospace;
  background: #f8f9fa;
  color: #333;
  resize: vertical;
}

.property-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  color: white;
}

.add-btn {
  background: #667eea;
}

.add-btn:hover {
  background: #5a67d8;
  transform: translateY(-1px);
}

.delete-btn {
  background: #f56565;
}

.delete-btn:hover {
  background: #e53e3e;
  transform: translateY(-1px);
}

.btn-icon {
  font-size: 14px;
}

.btn-text {
  font-size: 12px;
}

/* 要素文件管理样式 */
.project-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.project-name-btn {
  background: #667eea;
  justify-content: flex-start;
  padding: 10px 12px;
  border-radius: 6px;
}

.project-name-btn:hover {
  background: #5a67d8;
}

.project-name-btn .btn-text {
  font-weight: 500;
  font-size: 13px;
  color: white;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.action-row {
  display: flex;
  gap: 8px;
}

.export-all-btn {
  background: #4CAF50;
  flex: 1;
}

.export-all-btn:hover {
  background: #45a049;
}

.clear-all-btn {
  background: #f44336;
  flex: 1;
}

.clear-all-btn:hover {
  background: #d32f2f;
}

/* 同步徽章 */
.sync-badge {
  display: inline-block;
  margin-left: 4px;
  padding: 1px 6px;
  background: #ff6b6b;
  color: white;
  border-radius: 10px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
}

/* 同步状态提示 */
.sync-status-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  margin-top: 8px;
  background: rgba(102, 126, 234, 0.1);
  border-left: 3px solid #667eea;
  border-radius: 4px;
}

.sync-status-tip .status-icon {
  font-size: 14px;
}

.sync-status-tip .status-text {
  font-size: 12px;
  color: #667eea;
  font-weight: 500;
}

/* 要素文件列表 */
.feature-file-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: #f8f9fa;
  border-radius: 6px;
  border: 1px solid #e9ecef;
  transition: all 0.2s ease;
}

.file-item:hover {
  background: rgba(102, 126, 234, 0.05);
  border-color: #667eea;
}

.file-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.file-details {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.file-name {
  font-size: 13px;
  font-weight: 600;
  color: #333;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-meta {
  display: flex;
  gap: 6px;
  align-items: center;
}

.file-type {
  font-size: 10px;
  color: #667eea;
  background: rgba(102, 126, 234, 0.1);
  padding: 1px 5px;
  border-radius: 3px;
  font-weight: 500;
}

.file-coords {
  font-size: 10px;
  color: #6c757d;
}

.file-status {
  font-size: 10px;
  color: #28a745;
  font-weight: 500;
  flex-shrink: 0;
  margin-right: 4px;
}

.file-actions {
  display: flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
}

.file-control {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.file-control:hover {
  background: #e9ecef;
  border-color: #667eea;
}

.file-control.active {
  background: #28a745;
  border-color: #28a745;
}

.file-control.active .control-icon {
  filter: brightness(0) invert(1);
}

.file-control.delete-control:hover {
  background: #f8d7da;
  border-color: #dc3545;
}

.control-icon {
  font-size: 11px;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-title {
  font-size: 16px;
  font-weight: 600;
  color: #6c757d;
  margin-bottom: 8px;
}

.empty-desc {
  font-size: 13px;
  color: #adb5bd;
  line-height: 1.4;
}

/* 状态信息 */
.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
}

.status-item:last-child {
  border-bottom: none;
}

.status-label {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.status-value {
  font-size: 13px;
  color: #333;
  font-weight: 500;
  word-break: break-all;
}

/* 左下角 Toast 加载提示 */
.toast-loading {
  position: fixed;
  bottom: 20px;
  left: 20px;
  z-index: 9999;
  pointer-events: none;
}

.toast-loading-content {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
  color: white;
  padding: 12px 20px;
  border-radius: 50px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  animation: slideInLeft 0.3s ease-out;
}

@keyframes slideInLeft {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.toast-loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.toast-loading-text {
  color: white;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

/* 移除旧的全屏加载遮罩样式（已废弃） */
.loading-overlay {
  display: none;
}

.loading-spinner {
  display: none;
}

.loading-text {
  display: none;
}

/* ===== 首页预警系统样式 ===== */

/* 筛选标签 */
.filter-tags {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
  padding: 0 14px;
}

.filter-tag {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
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

/* 弹窗样式 */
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
  transition: all 0.3s ease;
}

/* 地图选点模式下的弹窗样式 */
.modal-overlay.map-select-mode {
  background: rgba(0, 0, 0, 0.1);
  align-items: flex-start;
  justify-content: flex-end;
  padding: 0;
  pointer-events: none;
}

.modal-overlay.map-select-mode .modal-content {
  pointer-events: all;
}

.modal-content {
  background: white;
  border-radius: 20px;
  width: 100%;
  max-width: 500px;
  max-height: 85vh;
  overflow-y: auto;
  animation: slideUp 0.3s ease;
  transition: all 0.3s ease;
}

.modal-content.large {
  max-width: 650px;
}

/* 样式编辑器模态框 - 优化尺寸避免滚动 */
.modal-content.style-editor-modal {
  max-width: 900px;
  width: 92%;
  max-height: 90vh;
  height: 650px;
  overflow: hidden;
  padding: 0;
}

.modal-content.style-editor-modal > * {
  width: 100%;
  height: 100%;
}

/* 响应式调整 */
@media (max-width: 1024px) {
  .modal-content.style-editor-modal {
    max-width: 95%;
    height: 85vh;
  }
}

@media (max-width: 768px) {
  .modal-content.style-editor-modal {
    width: 98%;
    max-width: 100%;
    height: 90vh;
  }
}

/* 侧边栏模式样式 */
.modal-content.sidebar-mode {
  width: 400px;
  max-width: 400px;
  height: 100vh;
  max-height: 100vh;
  border-radius: 0;
  margin: 0;
  animation: slideInRight 0.3s ease;
  box-shadow: -2px 0 10px rgba(0, 0, 0, 0.1);
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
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

/* 表单样式 */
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
  height: 46px;
  line-height: 20px;
  padding: 12px 16px;
  border: 1px solid #e0e0e0;
  border-radius: 10px;
  font-size: 14px;
  background: #f8f9fa;
  transition: all 0.3s ease;
  box-sizing: border-box;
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
  line-height: 20px;
  background: #f8f9fa;
  min-height: 100px;
  resize: vertical;
  transition: all 0.3s ease;
  box-sizing: border-box;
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

/* 新增地图选点上报样式 */
.location-methods {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.location-methods .location-btn {
  flex: 1;
  background: #667eea;
  color: white;
  padding: 12px 16px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 14px;
  font-weight: 500;
  min-height: 48px;
}

.location-methods .location-btn:hover {
  background: #5568d3;
  transform: translateY(-2px);
}

.location-methods .location-btn.loading {
  opacity: 0.7;
  pointer-events: none;
}

.location-methods .location-btn:disabled {
  opacity: 0.6;
  pointer-events: none;
}

.location-methods .map-select-btn {
  background: #28a745;
}

.location-methods .map-select-btn:hover {
  background: #218838;
}

.selected-location {
  background: rgba(40, 167, 69, 0.1);
  border: 1px solid rgba(40, 167, 69, 0.3);
  border-radius: 10px;
  padding: 15px;
  margin-bottom: 15px;
}

.location-status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.status-icon {
  font-size: 18px;
}

.status-text {
  font-size: 14px;
  font-weight: 600;
  color: #28a745;
  flex: 1;
}

.clear-location-btn {
  background: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.clear-location-btn:hover {
  background: rgba(220, 53, 69, 0.2);
}

.coordinate-display {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.coordinate-item {
  font-size: 13px;
  color: #666;
  background: rgba(40, 167, 69, 0.1);
  padding: 4px 8px;
  border-radius: 6px;
  font-family: monospace;
}

.map-select-tip {
  background: rgba(255, 193, 7, 0.1);
  border: 1px solid rgba(255, 193, 7, 0.3);
  border-radius: 10px;
  padding: 15px;
  margin-bottom: 15px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tip-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.tip-icon {
  font-size: 20px;
  flex-shrink: 0;
}

.tip-content {
  flex: 1;
}

.tip-text {
  font-size: 14px;
  color: #856404;
  line-height: 1.4;
}

.cancel-select-btn {
  background: rgba(220, 53, 69, 0.1);
  color: #dc3545;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  flex-shrink: 0;
  align-self: flex-start;
}

.cancel-select-btn:hover {
  background: rgba(220, 53, 69, 0.2);
}

.tip-actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 10px;
}

.confirm-select-btn {
  background: rgba(40, 167, 69, 0.9);
  color: white;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  flex-shrink: 0;
  align-self: flex-start;
  font-weight: 600;
}

.confirm-select-btn:hover {
  background: rgba(40, 167, 69, 1);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(40, 167, 69, 0.4);
}

.location-detail {
  margin-top: 15px;
}

.detail-label {
  display: block;
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
  font-weight: 500;
}

/* 地图选点标记样式 */
.map-select-marker {
  position: relative;
  z-index: 1000;
}

/* 地图选点模式时的光标样式 */
.map-container.selecting {
  cursor: crosshair !important;
}

.map-container.selecting * {
  cursor: crosshair !important;
}

/* 侧边栏模式专用样式 */
.sidebar-select-status {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  text-align: center;
}

.status-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: 12px;
}

.status-icon {
  font-size: 24px;
}

.status-title {
  font-size: 18px;
  font-weight: 600;
}

.status-desc {
  font-size: 14px;
  opacity: 0.9;
  line-height: 1.4;
  margin-bottom: 15px;
}

.status-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

.action-btn-small {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 80px;
  text-align: center;
}

.action-btn-small:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: translateY(-2px);
}

.action-btn-small.confirm {
  background: rgba(40, 167, 69, 0.9);
  color: white;
  font-weight: 600;
}

.action-btn-small.confirm:hover {
  background: rgba(40, 167, 69, 1);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(40, 167, 69, 0.4);
}

/* 在侧边栏模式下隐藏常规的地图选点提示 */
.modal-content.sidebar-mode .map-select-tip {
  display: none;
}

/* 在常规模式下隐藏侧边栏专用状态 */
.modal-content:not(.sidebar-mode) .sidebar-select-status {
  display: none;
}

/* 侧边栏模式下的表单优化 */
.modal-content.sidebar-mode .modal-body {
  padding: 20px;
  max-height: calc(100vh - 140px);
}

.modal-content.sidebar-mode .form-item {
  margin-bottom: 16px;
}

.modal-content.sidebar-mode .location-methods .location-btn {
  min-height: 40px;
  font-size: 13px;
  padding: 10px 12px;
}

/* 移动端响应式优化 */
@media screen and (max-width: 768px) {
  /* 移动端不使用侧边栏模式，保持全屏弹窗 */
  .modal-overlay.map-select-mode {
    background: rgba(0, 0, 0, 0.3);
    align-items: center;
    justify-content: center;
    padding: 20px;
    pointer-events: all;
  }
  
  .modal-content.sidebar-mode {
    width: 100%;
    max-width: 90vw;
    height: auto;
    max-height: 80vh;
    border-radius: 20px;
    margin: 0;
    animation: slideUp 0.3s ease;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  }
  
  /* 移动端显示常规提示，隐藏侧边栏专用状态 */
  .modal-content.sidebar-mode .map-select-tip {
    display: flex;
  }
  
  .modal-content.sidebar-mode .sidebar-select-status {
    display: none;
  }
  
  /* 移动端地图选点特殊样式 */
  .mobile-map-select-hint {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 15px;
    border-radius: 10px;
    margin-bottom: 15px;
    text-align: center;
  }
  
  .mobile-hint-text {
    font-size: 14px;
    line-height: 1.4;
  }
}

/* 平板端优化 */
@media screen and (max-width: 992px) and (min-width: 769px) {
  .modal-content.sidebar-mode {
    width: 350px;
    max-width: 350px;
  }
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

/* ===== 响应式设计 ===== */

/* 大屏幕 (>1200px) - 正常三栏布局 */
@media screen and (min-width: 1201px) {
  .left-sidebar {
    width: 320px;
  }
  
  .right-sidebar {
    width: 380px;
  }
}

/* 中等屏幕 (993px - 1200px) - 缩小侧边栏 */
@media screen and (max-width: 1200px) and (min-width: 993px) {
  .left-sidebar {
    width: 280px;
  }
  
  .right-sidebar {
    width: 320px;
  }
  
  .tool-grid {
    grid-template-columns: 1fr;
  }
  
  .sensor-grid {
    grid-template-columns: 1fr;
  }
  
  .alert-overview {
    grid-template-columns: 1fr;
  }
  
  .status-grid {
    grid-template-columns: 1fr;
  }
}

/* 平板屏幕 (769px - 992px) - 垂直堆叠布局 */
@media screen and (max-width: 992px) and (min-width: 769px) {
  .gis-layout {
    flex-direction: column;
    height: 100vh;
  }
  
  .left-sidebar,
  .right-sidebar {
    width: 100%;
    height: 200px;
    overflow-y: auto;
    flex-shrink: 0;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  }
  
  .map-container {
    flex: 1;
    min-height: 300px;
  }
  
  /* 平板端简化显示 */
  .tool-grid {
    grid-template-columns: repeat(4, 1fr);
  }
  
  .sensor-grid {
    grid-template-columns: repeat(4, 1fr);
  }
  
  .alert-overview {
    grid-template-columns: repeat(4, 1fr);
  }
  
  .status-grid {
    grid-template-columns: repeat(4, 1fr);
  }
  
  .emergency-facilities {
    display: none; /* 平板端隐藏应急设施列表 */
  }
}

/* 手机屏幕 (≤768px) - 单栏布局 */
@media screen and (max-width: 768px) {
  .main-wrapper {
    margin-top: 0;
  }
  
  .gis-layout {
    flex-direction: column;
    height: 100vh;
  }
  
  .left-sidebar,
  .right-sidebar {
    width: 100%;
    height: auto;
    max-height: 40vh;
    overflow-y: auto;
    flex-shrink: 0;
  }
  
  /* GPS定位移动端优化 */
  .location-status {
    padding: 20px 15px;
  }
  
  /* 自动定位切换开关移动端优化 */
  .auto-location-toggle {
    padding: 6px 8px;
    margin-right: 8px;
  }
  
  .toggle-label {
    font-size: 11px;
  }
  
  .toggle-switch {
    width: 32px;
    height: 18px;
  }
  
  .toggle-handle {
    width: 14px;
    height: 14px;
  }
  
  .toggle-switch.active .toggle-handle {
    transform: translateX(14px);
  }
  
  .status-icon {
    font-size: 36px;
  }
  
  .status-title {
    font-size: 15px;
  }
  
  .status-desc {
    font-size: 12px;
  }
  
  .location-actions {
    flex-direction: column;
    gap: 6px;
  }
  
  .location-btn {
    padding: 8px 10px;
    font-size: 11px;
  }
  
  .map-container {
    flex: 1;
    min-height: 200px;
  }
  
  /* 手机端简化显示 */
  .tool-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .sensor-grid {
    grid-template-columns: 1fr;
  }
  
  .alert-overview {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .status-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .zoom-controls {
    top: 10px;
    right: 10px;
  }
  
  .unified-layer-container {
    bottom: 10px;
    right: 10px;
  }
  
  /* 手机端隐藏部分功能 */
  .project-toolbar {
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .toolbar-btn {
    width: 36px;
    height: 36px;
  }
  
  .draw-tools-toolbar {
    justify-content: center;
  }
  
  .draw-tool-btn {
    width: 36px;
    height: 36px;
  }
  
  .batch-actions {
    flex-direction: column;
  }
  
  .import-options .import-btn {
    padding: 12px;
  }
  
  .import-icon {
    font-size: 20px;
  }
}

/* 超小屏幕 (≤480px) - 最小化布局 */
@media screen and (max-width: 480px) {
  .left-sidebar,
  .right-sidebar {
    max-height: 35vh;
  }
  
  .tool-grid {
    grid-template-columns: 1fr;
  }
  
  .alert-overview {
    grid-template-columns: 1fr;
  }
  
  .status-grid {
    grid-template-columns: 1fr;
  }
  
  /* GPS定位超小屏幕优化 */
  .location-status {
    padding: 16px 12px;
  }
  
  .status-icon {
    font-size: 32px;
    margin-bottom: 8px;
  }
  
  .status-title {
    font-size: 14px;
    margin-bottom: 6px;
  }
  
  .status-desc {
    font-size: 11px;
    margin-bottom: 12px;
  }
  
  .location-item {
    padding: 8px 0;
  }
  
  .location-label,
  .location-value {
    font-size: 12px;
  }
  
  .location-btn {
    padding: 6px 8px;
    font-size: 10px;
  }
  
  .location-btn .btn-icon {
    font-size: 11px;
  }
  
  .project-toolbar {
    justify-content: center;
  }
  
  .draw-tools-toolbar {
    justify-content: center;
    gap: 6px;
  }
  
  .batch-actions {
    flex-direction: column;
    gap: 6px;
  }
  
  .action-btn {
    padding: 8px 12px;
    font-size: 12px;
  }
  
  .btn-text {
    font-size: 11px;
  }
}

/* 滚动条优化 */
.left-sidebar::-webkit-scrollbar,
.right-sidebar::-webkit-scrollbar {
  width: 4px;
}

.left-sidebar::-webkit-scrollbar-track,
.right-sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.left-sidebar::-webkit-scrollbar-thumb,
.right-sidebar::-webkit-scrollbar-thumb {
  background: #e0e0e0;
  border-radius: 2px;
}

.left-sidebar::-webkit-scrollbar-thumb:hover,
.right-sidebar::-webkit-scrollbar-thumb:hover {
  background: #ccc;
}


</style>

