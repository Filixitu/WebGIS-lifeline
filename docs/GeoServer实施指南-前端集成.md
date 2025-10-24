# GeoServer 实施指南 - 前端集成

## 概述

本文档详细说明如何在 **gis.vue** 页面中集成 GeoServer,实现前后端联动的专业 GIS 数据管理系统。

---

## 第一部分:创建 GeoServer 服务层

### 1.1 创建 GeoServer 服务

创建文件: `services/geoServerService.js`

```javascript
/**
 * GeoServer 服务
 * 提供 WFS/WMS 数据访问和空间查询功能
 */

class GeoServerService {
  constructor() {
    // GeoServer 基础配置
    this.baseUrl = 'http://localhost:8080/geoserver'
    this.workspace = 'lifeline'
    this.timeout = 10000 // 10秒超时
  }

  /**
   * WFS GetFeature 请求 - 获取要素数据
   * @param {string} typeName - 图层名称,如 'user_drawings'
   * @param {object} options - 查询选项
   * @returns {Promise<object>} GeoJSON 数据
   */
  async getFeatures(typeName, options = {}) {
    const {
      bbox = null,          // 边界框 [minx, miny, maxx, maxy]
      cqlFilter = null,     // CQL 过滤条件
      maxFeatures = 1000,   // 最大要素数
      srsName = 'EPSG:4326' // 坐标系
    } = options

    const params = {
      service: 'WFS',
      version: '2.0.0',
      request: 'GetFeature',
      typeName: `${this.workspace}:${typeName}`,
      outputFormat: 'application/json',
      srsName: srsName,
      maxFeatures: maxFeatures
    }

    // 添加边界框过滤
    if (bbox) {
      params.bbox = bbox.join(',')
    }

    // 添加 CQL 过滤
    if (cqlFilter) {
      params.cql_filter = cqlFilter
    }

    try {
      const url = `${this.baseUrl}/wfs?${this.buildQueryString(params)}`
      const response = await this.fetchWithTimeout(url)
      
      if (!response.ok) {
        throw new Error(`WFS 请求失败: ${response.status} ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('❌ GeoServer WFS 请求失败:', error)
      throw error
    }
  }

  /**
   * WFS-T Insert - 插入新要素
   * @param {string} typeName - 图层名称
   * @param {object} feature - GeoJSON Feature 对象
   * @returns {Promise<object>} 插入结果
   */
  async insertFeature(typeName, feature) {
    try {
      const transaction = this.buildWFSTransaction('Insert', typeName, feature)
      const response = await this.postWFSTransaction(transaction)
      
      return {
        success: true,
        featureId: this.extractFeatureId(response),
        response: response
      }
    } catch (error) {
      console.error('❌ 插入要素失败:', error)
      throw error
    }
  }

  /**
   * WFS-T Update - 更新要素
   * @param {string} typeName - 图层名称
   * @param {string} featureId - 要素ID
   * @param {object} properties - 更新的属性
   * @returns {Promise<object>} 更新结果
   */
  async updateFeature(typeName, featureId, properties) {
    try {
      const transaction = this.buildWFSUpdateTransaction(
        typeName, 
        featureId, 
        properties
      )
      const response = await this.postWFSTransaction(transaction)
      
      return {
        success: true,
        response: response
      }
    } catch (error) {
      console.error('❌ 更新要素失败:', error)
      throw error
    }
  }

  /**
   * WFS-T Delete - 删除要素
   * @param {string} typeName - 图层名称
   * @param {string} featureId - 要素ID
   * @returns {Promise<object>} 删除结果
   */
  async deleteFeature(typeName, featureId) {
    try {
      const transaction = this.buildWFSTransaction('Delete', typeName, null, featureId)
      const response = await this.postWFSTransaction(transaction)
      
      return {
        success: true,
        response: response
      }
    } catch (error) {
      console.error('❌ 删除要素失败:', error)
      throw error
    }
  }

  /**
   * 获取 WMS 图层 URL
   * @param {string} layers - 图层名称
   * @param {object} options - WMS 参数
   * @returns {string} WMS URL
   */
  getWMSLayerUrl(layers, options = {}) {
    const {
      format = 'image/png',
      transparent = true,
      version = '1.3.0',
      styles = ''
    } = options

    const params = {
      service: 'WMS',
      version: version,
      request: 'GetMap',
      layers: `${this.workspace}:${layers}`,
      styles: styles,
      format: format,
      transparent: transparent,
      width: 256,
      height: 256,
      srs: 'EPSG:3857'
    }

    return `${this.baseUrl}/wms?${this.buildQueryString(params)}&bbox={bbox-epsg-3857}`
  }

  /**
   * 空间查询 - 查找指定范围内的要素
   * @param {string} typeName - 图层名称
   * @param {array} point - 中心点 [lng, lat]
   * @param {number} distance - 距离(米)
   * @returns {Promise<object>} 查询结果
   */
  async queryNearby(typeName, point, distance) {
    const cqlFilter = `DWITHIN(geom, POINT(${point[0]} ${point[1]}), ${distance}, meters)`
    return await this.getFeatures(typeName, { cqlFilter })
  }

  /**
   * 空间查询 - 查找边界框内的要素
   * @param {string} typeName - 图层名称
   * @param {array} bbox - 边界框 [minx, miny, maxx, maxy]
   * @returns {Promise<object>} 查询结果
   */
  async queryByBBox(typeName, bbox) {
    return await this.getFeatures(typeName, { bbox })
  }

  /**
   * 构建 WFS Transaction XML
   * @private
   */
  buildWFSTransaction(operation, typeName, feature, featureId = null) {
    const nsPrefix = this.workspace
    
    if (operation === 'Insert') {
      return `<?xml version="1.0" encoding="UTF-8"?>
<wfs:Transaction 
  service="WFS" 
  version="2.0.0"
  xmlns:wfs="http://www.opengis.net/wfs/2.0"
  xmlns:gml="http://www.opengis.net/gml/3.2"
  xmlns:${nsPrefix}="http://${nsPrefix}.gis">
  <wfs:Insert>
    <${nsPrefix}:${typeName}>
      ${this.buildFeatureXML(feature)}
    </${nsPrefix}:${typeName}>
  </wfs:Insert>
</wfs:Transaction>`
    } else if (operation === 'Delete') {
      return `<?xml version="1.0" encoding="UTF-8"?>
<wfs:Transaction 
  service="WFS" 
  version="2.0.0"
  xmlns:wfs="http://www.opengis.net/wfs/2.0"
  xmlns:ogc="http://www.opengis.net/ogc"
  xmlns:${nsPrefix}="http://${nsPrefix}.gis">
  <wfs:Delete typeName="${nsPrefix}:${typeName}">
    <ogc:Filter>
      <ogc:FeatureId fid="${featureId}"/>
    </ogc:Filter>
  </wfs:Delete>
</wfs:Transaction>`
    }
  }

  /**
   * 构建 WFS Update Transaction XML
   * @private
   */
  buildWFSUpdateTransaction(typeName, featureId, properties) {
    const nsPrefix = this.workspace
    const propertyUpdates = Object.entries(properties).map(([key, value]) => `
      <wfs:Property>
        <wfs:ValueReference>${key}</wfs:ValueReference>
        <wfs:Value>${this.escapeXML(value)}</wfs:Value>
      </wfs:Property>
    `).join('')

    return `<?xml version="1.0" encoding="UTF-8"?>
<wfs:Transaction 
  service="WFS" 
  version="2.0.0"
  xmlns:wfs="http://www.opengis.net/wfs/2.0"
  xmlns:ogc="http://www.opengis.net/ogc"
  xmlns:${nsPrefix}="http://${nsPrefix}.gis">
  <wfs:Update typeName="${nsPrefix}:${typeName}">
    ${propertyUpdates}
    <ogc:Filter>
      <ogc:FeatureId fid="${featureId}"/>
    </ogc:Filter>
  </wfs:Update>
</wfs:Transaction>`
  }

  /**
   * 从 GeoJSON Feature 构建 XML
   * @private
   */
  buildFeatureXML(feature) {
    const properties = feature.properties || {}
    const geometry = feature.geometry

    let xml = ''

    // 添加属性
    for (const [key, value] of Object.entries(properties)) {
      if (key !== 'geometry') {
        xml += `<${this.workspace}:${key}>${this.escapeXML(value)}</${this.workspace}:${key}>\n`
      }
    }

    // 添加几何
    xml += `<${this.workspace}:geom>\n${this.geometryToGML(geometry)}\n</${this.workspace}:geom>`

    return xml
  }

  /**
   * 将 GeoJSON 几何转换为 GML
   * @private
   */
  geometryToGML(geometry) {
    if (!geometry) return ''

    const type = geometry.type
    const coordinates = geometry.coordinates

    if (type === 'Point') {
      return `<gml:Point srsName="EPSG:4326">
        <gml:pos>${coordinates[0]} ${coordinates[1]}</gml:pos>
      </gml:Point>`
    } else if (type === 'LineString') {
      const posList = coordinates.map(c => `${c[0]} ${c[1]}`).join(' ')
      return `<gml:LineString srsName="EPSG:4326">
        <gml:posList>${posList}</gml:posList>
      </gml:LineString>`
    } else if (type === 'Polygon') {
      const posList = coordinates[0].map(c => `${c[0]} ${c[1]}`).join(' ')
      return `<gml:Polygon srsName="EPSG:4326">
        <gml:exterior>
          <gml:LinearRing>
            <gml:posList>${posList}</gml:posList>
          </gml:LinearRing>
        </gml:exterior>
      </gml:Polygon>`
    }

    return ''
  }

  /**
   * 发送 WFS Transaction 请求
   * @private
   */
  async postWFSTransaction(transactionXML) {
    try {
      const response = await fetch(`${this.baseUrl}/wfs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/xml'
        },
        body: transactionXML
      })

      if (!response.ok) {
        throw new Error(`WFS-T 请求失败: ${response.status}`)
      }

      const text = await response.text()
      return text
    } catch (error) {
      console.error('❌ WFS Transaction 失败:', error)
      throw error
    }
  }

  /**
   * 从 WFS-T 响应中提取 FeatureId
   * @private
   */
  extractFeatureId(xmlResponse) {
    const match = xmlResponse.match(/fid="([^"]+)"/)
    return match ? match[1] : null
  }

  /**
   * 构建查询字符串
   * @private
   */
  buildQueryString(params) {
    return Object.entries(params)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&')
  }

  /**
   * 带超时的 fetch
   * @private
   */
  async fetchWithTimeout(url) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(url, {
        signal: controller.signal
      })
      clearTimeout(timeout)
      return response
    } catch (error) {
      clearTimeout(timeout)
      if (error.name === 'AbortError') {
        throw new Error('请求超时')
      }
      throw error
    }
  }

  /**
   * XML 转义
   * @private
   */
  escapeXML(str) {
    if (typeof str !== 'string') return str
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
  }

  /**
   * 健康检查
   * @returns {Promise<boolean>} GeoServer 是否可用
   */
  async healthCheck() {
    try {
      const url = `${this.baseUrl}/rest/about/version.json`
      const response = await this.fetchWithTimeout(url)
      return response.ok
    } catch (error) {
      console.warn('⚠️ GeoServer 不可用:', error.message)
      return false
    }
  }
}

// 导出单例
export default new GeoServerService()
```

---

## 第二部分:集成到 gis.vue 页面

### 2.1 导入 GeoServer 服务

修改 `pages/gis/gis.vue`:

```javascript
// 在 <script setup> 中添加
import geoServerService from '@/services/geoServerService.js'

// 添加响应式状态
const geoServerAvailable = ref(false)
const syncMode = ref('local') // 'local' 或 'server'
```

### 2.2 初始化时检查 GeoServer 连接

```javascript
// 在 initMap 函数中添加
const initMap = async () => {
  loading.value = true
  loadingText.value = '初始化地图...'

  try {
    // ... 现有的地图初始化代码 ...

    // 检查 GeoServer 连接
    geoServerAvailable.value = await geoServerService.healthCheck()
    
    if (geoServerAvailable.value) {
      console.log('✅ GeoServer 连接成功')
      syncMode.value = 'server'
      
      // 可选:从服务器加载已有数据
      await loadDataFromGeoServer()
    } else {
      console.warn('⚠️ GeoServer 不可用,使用本地模式')
      syncMode.value = 'local'
    }

    loading.value = false
  } catch (error) {
    console.error('❌ 地图初始化失败:', error)
    loading.value = false
  }
}
```

### 2.3 从 GeoServer 加载数据

```javascript
/**
 * 从 GeoServer 加载用户绘制数据
 */
const loadDataFromGeoServer = async () => {
  try {
    loading.value = true
    loadingText.value = '加载服务器数据...'

    const geojson = await geoServerService.getFeatures('user_drawings', {
      maxFeatures: 5000
    })

    // 解析为 OpenLayers Features
    const format = new GeoJSON()
    const features = format.readFeatures(geojson, {
      featureProjection: 'EPSG:3857'
    })

    // 添加到地图
    vectorSource.clear()
    vectorSource.addFeatures(features)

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
    
    uni.showToast({
      title: '服务器数据加载失败,使用本地模式',
      icon: 'none'
    })
  }
}
```

### 2.4 保存数据到 GeoServer

修改 `saveData` 函数:

```javascript
/**
 * 保存数据
 * - 如果 GeoServer 可用,保存到服务器
 * - 否则保存到本地存储
 */
const saveData = async () => {
  try {
    const features = vectorSource.getFeatures()
    
    if (features.length === 0) {
      uni.showToast({
        title: '没有数据需要保存',
        icon: 'none'
      })
      return
    }

    loading.value = true
    loadingText.value = '正在保存数据...'

    if (syncMode.value === 'server' && geoServerAvailable.value) {
      // 保存到 GeoServer
      await saveToGeoServer(features)
    } else {
      // 保存到本地存储
      saveToLocalStorage(features)
    }

    loading.value = false
  } catch (error) {
    loading.value = false
    console.error('❌ 保存失败:', error)
    
    uni.showToast({
      title: '保存失败',
      icon: 'none'
    })
  }
}

/**
 * 保存到 GeoServer
 */
const saveToGeoServer = async (features) => {
  const format = new GeoJSON()
  let successCount = 0
  let errorCount = 0

  for (const feature of features) {
    try {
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
          feature_name: feature.get('name') || '未命名',
          feature_type: feature.get('type') || feature.getGeometry().getType(),
          properties: JSON.stringify(feature.getProperties())
        }
      }

      // 插入到 GeoServer
      await geoServerService.insertFeature('user_drawings', featureData)
      successCount++
    } catch (error) {
      console.error('保存要素失败:', error)
      errorCount++
    }
  }

  uni.showToast({
    title: `已保存 ${successCount} 个要素` + (errorCount > 0 ? `,${errorCount} 个失败` : ''),
    icon: successCount > 0 ? 'success' : 'none'
  })

  console.log(`✅ 保存到 GeoServer: 成功 ${successCount}, 失败 ${errorCount}`)
}

/**
 * 保存到本地存储 (原有逻辑)
 */
const saveToLocalStorage = (features) => {
  const format = new GeoJSON()
  const geojson = format.writeFeatures(features)
  const dataStr = JSON.stringify(JSON.parse(geojson), null, 2)
  
  uni.setStorageSync('gis_data', dataStr)
  
  uni.showToast({
    title: '数据已保存到本地',
    icon: 'success'
  })
}
```

### 2.5 绘制完成时自动保存到服务器(可选)

```javascript
// 修改 setDrawTool 函数中的 drawend 事件
drawInteraction.on('drawend', async (event) => {
  const feature = event.feature
  
  // 设置基础属性
  feature.setId(`${toolType}_${Date.now()}`)
  feature.setProperties({
    name: `${toolType}_${Date.now()}`,
    type: toolType,
    createTime: new Date().toISOString(),
    description: ''
  })

  console.log('✅ 绘制完成:', toolType)

  // 如果启用服务器模式,自动保存到 GeoServer
  if (syncMode.value === 'server' && geoServerAvailable.value) {
    try {
      const format = new GeoJSON()
      const geojson = JSON.parse(format.writeFeature(feature, {
        featureProjection: 'EPSG:3857',
        dataProjection: 'EPSG:4326'
      }))

      const featureData = {
        type: 'Feature',
        geometry: geojson.geometry,
        properties: {
          user_id: 'current_user',
          feature_name: feature.get('name'),
          feature_type: toolType,
          properties: JSON.stringify(feature.getProperties())
        }
      }

      const result = await geoServerService.insertFeature('user_drawings', featureData)
      
      // 将服务器返回的 ID 设置为要素 ID
      if (result.featureId) {
        feature.setId(result.featureId)
      }

      console.log('✅ 要素已同步到 GeoServer')
    } catch (error) {
      console.error('❌ 同步到 GeoServer 失败:', error)
      // 失败不影响本地绘制
    }
  }
})
```

---

## 第三部分:添加 UI 控制

### 3.1 添加同步模式切换按钮

在模板中添加:

```vue
<!-- 在地图控制面板中添加 -->
<view class="map-controls">
  <!-- 现有的控制按钮 -->
  
  <!-- 同步模式指示器 -->
  <view class="control-item" @click="toggleSyncMode" :title="syncModeTitle">
    <text class="control-icon">{{ syncMode === 'server' ? '☁️' : '💾' }}</text>
    <text class="control-text">{{ syncMode === 'server' ? '服务器' : '本地' }}</text>
    <view v-if="!geoServerAvailable" class="status-dot offline"></view>
    <view v-else class="status-dot online"></view>
  </view>
</view>
```

### 3.2 添加样式

```vue
<style scoped>
/* 状态指示器 */
.status-dot {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 2px solid white;
}

.status-dot.online {
  background: #4caf50;
  animation: pulse 2s infinite;
}

.status-dot.offline {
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
</style>
```

### 3.3 实现切换函数

```javascript
/**
 * 切换同步模式
 */
const toggleSyncMode = async () => {
  if (!geoServerAvailable.value) {
    uni.showModal({
      title: '服务器不可用',
      content: 'GeoServer 服务器当前不可用,无法切换到服务器模式。',
      showCancel: false
    })
    return
  }

  uni.showModal({
    title: '切换同步模式',
    content: `确定要切换到${syncMode.value === 'local' ? '服务器' : '本地'}模式吗?`,
    success: async (res) => {
      if (res.confirm) {
        const newMode = syncMode.value === 'local' ? 'server' : 'local'
        
        if (newMode === 'server') {
          // 切换到服务器模式,加载服务器数据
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
 * 同步模式标题
 */
const syncModeTitle = computed(() => {
  if (!geoServerAvailable.value) {
    return 'GeoServer 离线 - 仅本地模式'
  }
  return syncMode.value === 'server' 
    ? '当前:服务器模式 - 数据保存到 GeoServer' 
    : '当前:本地模式 - 数据保存到浏览器'
})
```

---

## 第四部分:高级功能

### 4.1 空间查询示例

```javascript
/**
 * 查询附近的避险点
 */
const queryNearbyShelters = async () => {
  if (!geoServerAvailable.value) {
    uni.showToast({
      title: 'GeoServer 服务不可用',
      icon: 'none'
    })
    return
  }

  try {
    loading.value = true
    loadingText.value = '查询附近避险点...'

    const center = map.getView().getCenter()
    const lonLat = toLonLat(center)
    
    // 查询 5 公里范围内的避险点
    const result = await geoServerService.queryNearby(
      'shelters',
      lonLat,
      5000 // 5000米
    )

    // 显示查询结果
    displayShelterResults(result)

    loading.value = false
  } catch (error) {
    loading.value = false
    console.error('查询失败:', error)
  }
}

/**
 * 显示避险点查询结果
 */
const displayShelterResults = (geojson) => {
  // 创建新图层显示结果
  const format = new GeoJSON()
  const features = format.readFeatures(geojson, {
    featureProjection: 'EPSG:3857'
  })

  // 创建高亮图层
  const resultSource = new VectorSource({
    features: features
  })

  const resultLayer = new VectorLayer({
    source: resultSource,
    style: new Style({
      image: new Circle({
        radius: 12,
        fill: new Fill({ color: '#00ff00' }),
        stroke: new Stroke({ color: '#ffffff', width: 3 })
      })
    }),
    zIndex: 2000
  })

  map.addLayer(resultLayer)

  // 缩放到结果
  if (features.length > 0) {
    const extent = resultSource.getExtent()
    map.getView().fit(extent, { padding: [50, 50, 50, 50], duration: 500 })
  }

  uni.showToast({
    title: `找到 ${features.length} 个避险点`,
    icon: 'success'
  })
}
```

### 4.2 批量导入到 GeoServer

```javascript
/**
 * 批量导入本地数据到 GeoServer
 */
const batchImportToGeoServer = async () => {
  uni.showModal({
    title: '批量导入',
    content: '是否将当前所有本地数据导入到 GeoServer?',
    success: async (res) => {
      if (res.confirm) {
        const features = vectorSource.getFeatures()
        
        if (features.length === 0) {
          uni.showToast({
            title: '没有数据可导入',
            icon: 'none'
          })
          return
        }

        loading.value = true
        loadingText.value = `正在导入 ${features.length} 个要素...`

        await saveToGeoServer(features)

        loading.value = false
      }
    }
  })
}
```

---

## 第五部分:错误处理和降级

### 5.1 自动降级机制

```javascript
/**
 * GeoServer 操作包装器 - 自动降级
 */
const geoServerOperation = async (operation, fallback = null) => {
  if (!geoServerAvailable.value) {
    if (fallback) {
      return await fallback()
    }
    throw new Error('GeoServer 不可用')
  }

  try {
    return await operation()
  } catch (error) {
    console.error('GeoServer 操作失败:', error)
    
    // 标记 GeoServer 不可用
    geoServerAvailable.value = false
    syncMode.value = 'local'
    
    uni.showToast({
      title: 'GeoServer 连接失败,已切换到本地模式',
      icon: 'none',
      duration: 3000
    })

    // 执行降级操作
    if (fallback) {
      return await fallback()
    }
    
    throw error
  }
}

// 使用示例
const saveDataWithFallback = async () => {
  await geoServerOperation(
    // 主操作:保存到 GeoServer
    () => saveToGeoServer(vectorSource.getFeatures()),
    // 降级操作:保存到本地
    () => saveToLocalStorage(vectorSource.getFeatures())
  )
}
```

### 5.2 重试机制

```javascript
/**
 * 带重试的 GeoServer 请求
 */
const geoServerRequestWithRetry = async (requestFn, maxRetries = 3) => {
  let lastError = null
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await requestFn()
    } catch (error) {
      lastError = error
      console.warn(`请求失败,重试 ${i + 1}/${maxRetries}:`, error)
      
      // 等待一段时间再重试
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)))
    }
  }
  
  throw lastError
}
```

---

## 第六部分:性能优化

### 6.1 按需加载数据

```javascript
/**
 * 根据地图视野加载数据
 */
const loadDataInView = async () => {
  if (syncMode.value !== 'server') return

  try {
    const extent = map.getView().calculateExtent(map.getSize())
    const bbox = extent // 已经是 EPSG:3857

    const geojson = await geoServerService.queryByBBox('user_drawings', bbox)
    
    // 更新地图显示
    // ...
  } catch (error) {
    console.error('加载视野数据失败:', error)
  }
}

// 监听地图移动
map.on('moveend', debounce(loadDataInView, 500))

// 防抖函数
function debounce(func, wait) {
  let timeout
  return function(...args) {
    clearTimeout(timeout)
    timeout = setTimeout(() => func.apply(this, args), wait)
  }
}
```

---

## 总结

完成以上集成后,您的 gis.vue 页面将具备:

✅ **本地模式**: 离线工作,数据保存到浏览器  
✅ **服务器模式**: 在线协作,数据保存到 GeoServer  
✅ **自动降级**: GeoServer 不可用时自动切换到本地模式  
✅ **空间查询**: 利用 GeoServer 的空间分析能力  
✅ **数据同步**: 本地和服务器数据双向同步  

---

**下一步**: 阅读 **GeoServer实施指南-数据管理.md** 了解数据的导入导出和管理功能。

**文档版本**: v1.0  
**创建日期**: 2024年10月21日

