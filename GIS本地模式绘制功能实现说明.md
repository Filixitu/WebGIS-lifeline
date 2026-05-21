# GIS 本地模式绘制功能实现说明

> 详细说明 `pages/gis/gis.vue` 中如何实现点线面要素的绘制、编辑和管理功能

---

## 一、技术架构

### 核心技术栈
```
Vue 3 Composition API
    ↓
OpenLayers 10.6.1
    ↓
矢量数据层（VectorLayer）
    ↓
交互工具（Draw/Modify/Select）
```

### 关键依赖
```javascript
import { Map, View } from 'ol'                    // 地图核心
import VectorLayer from 'ol/layer/Vector'         // 矢量图层
import VectorSource from 'ol/source/Vector'       // 矢量数据源
import { Draw, Modify, Snap, Select } from 'ol/interaction'  // 交互工具
import { Style, Fill, Stroke, Circle } from 'ol/style'       // 样式系统
import { GeoJSON } from 'ol/format'               // 数据格式转换
import Feature from 'ol/Feature'                  // 要素对象
```

---

## 二、核心实现流程

### 1. 地图初始化

#### 代码位置：第 1132-1339 行

```javascript
const initMap = async () => {
  // 1. 创建矢量数据源（用于存储所有绘制的要素）
  vectorSource = new VectorSource()
  
  // 2. 创建矢量图层（显示绘制的要素）
  vectorLayer = new VectorLayer({
    source: vectorSource,
    style: createDefaultStyle,  // 自定义样式函数
    zIndex: 999                 // 确保在最上层
  })
  
  // 3. 创建地图实例
  map = new Map({
    target: 'openlayers-gis-map',  // DOM 容器 ID
    layers: [
      // 底图图层（腾讯、高德、卫星）
      tileLayer,
      // 矢量绘制图层
      vectorLayer
    ],
    view: new View({
      center: fromLonLat([116.4074, 39.9042]),  // 初始中心点
      zoom: 12,                                  // 初始缩放级别
      projection: 'EPSG:3857'                    // Web墨卡托投影
    })
  })
  
  // 4. 初始化交互工具
  initInteractions()
  
  // 5. 绑定地图事件
  bindEvents()
}
```

**关键点：**
- **VectorSource**：存储所有绘制要素的数据容器
- **VectorLayer**：将要素可视化显示在地图上
- **坐标系**：EPSG:3857（Web Mercator），适用于 Web 地图显示

---

### 2. 交互工具初始化

#### 代码位置：第 1342-1386 行

```javascript
const initInteractions = () => {
  // 1. 选择工具 - 用于选中要素
  selectInteraction = new Select({
    style: createSelectedStyle  // 选中时的高亮样式
  })
  map.addInteraction(selectInteraction)
  
  // 2. 修改工具 - 用于编辑已选中的要素
  modifyInteraction = new Modify({
    features: selectInteraction.getFeatures()  // 绑定到选中的要素
  })
  map.addInteraction(modifyInteraction)
  
  // 3. 捕捉工具 - 自动捕捉到附近的节点
  snapInteraction = new Snap({
    source: vectorSource  // 捕捉到矢量数据源中的要素
  })
  map.addInteraction(snapInteraction)
  
  // 4. 监听选择事件
  selectInteraction.on('select', (event) => {
    if (event.selected.length > 0) {
      selectedFeature.value = event.selected[0]  // 保存选中的要素
    } else {
      selectedFeature.value = null
    }
  })
  
  // 5. 监听修改事件
  modifyInteraction.on('modifyend', (event) => {
    const modifiedFeatures = event.features.getArray()
    modifiedFeatures.forEach(feature => {
      // 更新要素文件的坐标数量和保存状态
      updateFeatureFile(feature)
    })
  })
}
```

**交互工具说明：**
- **Select**：点击选中要素
- **Modify**：拖动节点编辑几何形状
- **Snap**：绘制时自动吸附到其他要素的顶点（提高精度）

---

### 3. 绘制工具切换

#### 代码位置：第 2289-2330 行

```javascript
const setDrawTool = (toolType) => {
  // 1. 移除旧的绘制交互
  if (drawInteraction) {
    map.removeInteraction(drawInteraction)
    drawInteraction = null
  }
  
  currentTool.value = toolType
  
  // 2. 如果是选择工具，不需要绘制交互
  if (toolType === 'select') {
    return
  }
  
  // 3. 创建新的绘制交互
  drawInteraction = new Draw({
    source: vectorSource,          // 绘制结果添加到矢量数据源
    type: toolType === 'Circle' ? 'Circle' : toolType  // 几何类型
  })
  
  // 4. 监听绘制完成事件
  drawInteraction.on('drawend', (event) => {
    const feature = event.feature  // 获取绘制的要素
    const featureId = `${toolType}_${Date.now()}`  // 生成唯一 ID
    
    // 设置要素属性
    feature.setId(featureId)
    feature.setProperties({
      name: `${toolType}_${Date.now()}`,
      type: toolType,
      createTime: new Date().toISOString(),
      description: '',
      fileId: featureId
    })
    
    // 自动创建要素文件项（用于管理）
    createFeatureFile(feature, toolType)
    
    console.log('✅ 绘制完成:', toolType)
  })
  
  // 5. 添加绘制交互到地图
  map.addInteraction(drawInteraction)
}
```

**支持的几何类型：**
- **Point**（点）：单个坐标点
- **LineString**（线）：多个点连接的线条
- **Polygon**（多边形）：封闭的区域
- **Circle**（圆）：圆形区域

---

### 4. 要素文件管理系统

#### 代码位置：第 3124-3144 行

```javascript
// 每个绘制的要素都会创建一个文件项
const createFeatureFile = (feature, toolType) => {
  featureFileCounter++  // 文件计数器
  const fileId = feature.getId()
  const typeName = getFeatureTypeName(toolType)  // 中文名称
  
  const featureFile = {
    id: fileId,                              // 唯一标识
    name: `${typeName}${featureFileCounter}`, // 显示名称（如：点1、线2）
    type: toolType,                          // 几何类型
    feature: feature,                        // OpenLayers Feature 对象
    createTime: new Date().toISOString(),   // 创建时间
    saved: false,                            // 保存状态
    visible: true,                           // 可见性
    geometry: feature.getGeometry().getType(), // 几何类型
    coordinates: getFeatureCoordinateCount(feature)  // 坐标数量
  }
  
  featureFiles.push(featureFile)  // 添加到文件列表
  console.log('📁 创建要素文件:', featureFile.name)
}
```

**文件管理功能：**
- 显示/隐藏要素
- 缩放到要素
- 编辑要素样式
- 删除要素
- 重命名要素

---

### 5. 样式系统

#### 代码位置：第 1496-1566 行

```javascript
// 默认样式（根据几何类型自动选择）
const createDefaultStyle = (feature) => {
  const geometry = feature.getGeometry()
  const geometryType = geometry.getType()
  
  const styles = {
    'Point': new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: '#ff6b6b' }),      // 红色填充
        stroke: new Stroke({ color: '#ffffff', width: 2 })  // 白色边框
      })
    }),
    
    'LineString': new Style({
      stroke: new Stroke({ 
        color: '#4ecdc4',   // 青色线条
        width: 3,
        lineCap: 'round',   // 圆形端点
        lineJoin: 'round'   // 圆形连接
      })
    }),
    
    'Polygon': new Style({
      fill: new Fill({ color: 'rgba(45, 156, 219, 0.3)' }),  // 半透明蓝色
      stroke: new Stroke({ color: '#2d9cdb', width: 2 })
    }),
    
    'Circle': new Style({
      fill: new Fill({ color: 'rgba(155, 89, 182, 0.3)' }),  // 半透明紫色
      stroke: new Stroke({ color: '#9b59b6', width: 2 })
    })
  }
  
  return styles[geometryType] || styles['Point']
}
```

**样式特点：**
- 点：实心圆形标记
- 线：圆角线条
- 面：半透明填充 + 实线边框
- 圆：半透明填充 + 实线边框

---

### 6. 数据保存到本地

#### 代码位置：第 3485-3534 行

```javascript
const saveDataToLocal = () => {
  uni.showModal({
    title: '保存项目',
    editable: true,
    placeholderText: currentProjectName.value,
    success: (res) => {
      if (res.confirm) {
        const projectName = res.content.trim() || currentProjectName.value
        
        try {
          // 1. 获取所有要素
          const allFeatures = featureFiles.map(f => f.feature)
          
          // 2. 转换为 GeoJSON 格式（标准经纬度坐标 EPSG:4326）
          const geojson = new GeoJSON().writeFeatures(allFeatures, {
            dataProjection: 'EPSG:4326',      // 输出坐标系（经纬度）
            featureProjection: 'EPSG:3857'   // 源坐标系（Web墨卡托）
          })
          
          // 3. 格式化 JSON（方便阅读）
          const dataStr = JSON.stringify(JSON.parse(geojson), null, 2)
          
          // 4. 创建下载链接
          const blob = new Blob([dataStr], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          
          const a = document.createElement('a')
          a.href = url
          a.download = `${projectName}.geojson`
          document.body.appendChild(a)
          a.click()
          document.body.removeChild(a)
          URL.revokeObjectURL(url)
          
          // 5. 标记所有文件为已保存
          featureFiles.forEach(f => f.saved = true)
          
          uni.showToast({
            title: `项目 "${projectName}" 已保存到本地`,
            icon: 'success'
          })
        } catch (error) {
          console.error('导出项目失败:', error)
          uni.showToast({ title: '保存失败', icon: 'none' })
        }
      }
    }
  })
}
```

**保存格式：GeoJSON**
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "id": "Point_1698123456789",
      "geometry": {
        "type": "Point",
        "coordinates": [116.4074, 39.9042]
      },
      "properties": {
        "name": "点1",
        "type": "Point",
        "createTime": "2024-10-30T10:30:45.123Z",
        "description": ""
      }
    }
  ]
}
```

---

### 7. 数据加载

#### 代码位置：第 2486-2627 行

```javascript
const loadVectorFile = (content, fileName, fileExt) => {
  try {
    let features = []
    let format = null
    
    // 1. 根据文件类型选择解析器
    if (fileExt === '.geojson' || fileExt === '.json') {
      format = new GeoJSON()
      const jsonData = JSON.parse(content)
      
      // 2. 智能检测坐标系统
      const isWebMercator = detectWebMercatorCoordinates(jsonData)
      
      // 3. 读取要素并转换坐标系
      features = format.readFeatures(jsonData, {
        dataProjection: isWebMercator ? 'EPSG:3857' : 'EPSG:4326',
        featureProjection: 'EPSG:3857'  // 统一转换到地图坐标系
      })
    }
    
    // 4. 为每个要素添加默认属性
    features.forEach((feature, index) => {
      if (!feature.getId()) {
        feature.setId(`loaded_${Date.now()}_${index}`)
      }
      feature.set('source', fileName)
      feature.set('loadTime', new Date().toISOString())
    })
    
    // 5. 创建新图层并添加到地图
    const newSource = new VectorSource({ features })
    const newLayer = new VectorLayer({
      source: newSource,
      style: createDefaultStyle,
      zIndex: 1000 + loadedLayerCounter
    })
    map.addLayer(newLayer)
    
    // 6. 缩放到数据范围
    const extent = newSource.getExtent()
    map.getView().fit(extent, { 
      padding: [50, 50, 50, 50], 
      duration: 500 
    })
    
  } catch (error) {
    console.error('❌ 加载失败:', error)
  }
}
```

**支持的文件格式：**
- `.geojson` / `.json` - GeoJSON 格式
- `.kml` - Google Earth KML
- `.gpx` - GPS 轨迹文件

---

## 三、绘制工具详解

### 绘制工具配置

#### 代码位置：第 1122-1128 行

```javascript
const drawTools = [
  { type: 'select', name: '选择', icon: '👆', tooltip: '选择和编辑要素' },
  { type: 'Point', name: '点', icon: '📍', tooltip: '绘制点' },
  { type: 'LineString', name: '线', icon: '📏', tooltip: '绘制线条' },
  { type: 'Polygon', name: '面', icon: '⬛', tooltip: '绘制多边形' },
  { type: 'Circle', name: '圆', icon: '⭕', tooltip: '绘制圆形' }
]
```

### 绘制操作步骤

#### 1. 点（Point）绘制
```
用户点击"点"工具
    ↓
调用 setDrawTool('Point')
    ↓
创建 Draw 交互（type: 'Point'）
    ↓
用户在地图上点击一次
    ↓
触发 'drawend' 事件
    ↓
创建 Feature 对象
    ↓
添加到 vectorSource
    ↓
自动显示在地图上
    ↓
创建要素文件项
```

#### 2. 线（LineString）绘制
```
用户点击"线"工具
    ↓
调用 setDrawTool('LineString')
    ↓
用户在地图上点击多次（每次点击添加一个节点）
    ↓
双击或按 Enter 完成绘制
    ↓
触发 'drawend' 事件
    ↓
创建包含所有节点的线要素
    ↓
添加到地图并创建文件项
```

#### 3. 面（Polygon）绘制
```
用户点击"面"工具
    ↓
调用 setDrawTool('Polygon')
    ↓
用户在地图上点击多次（至少3个点）
    ↓
双击或点击起点完成绘制（自动闭合）
    ↓
创建多边形要素
    ↓
添加到地图并创建文件项
```

#### 4. 圆（Circle）绘制
```
用户点击"圆"工具
    ↓
调用 setDrawTool('Circle')
    ↓
用户在地图上点击确定圆心
    ↓
拖动鼠标确定半径
    ↓
再次点击完成绘制
    ↓
创建圆形要素
    ↓
添加到地图并创建文件项
```

---

## 四、要素管理功能

### 1. 显示/隐藏要素

#### 代码位置：第 3199-3208 行

```javascript
const toggleFeatureFileVisibility = (fileId) => {
  const file = featureFiles.find(f => f.id === fileId)
  if (file) {
    file.visible = !file.visible
    
    // 通过设置样式来控制可见性
    // 显示：使用默认样式
    // 隐藏：使用空样式数组（完全不渲染）
    file.feature.setStyle(
      file.visible 
        ? createDefaultStyle(file.feature) 
        : createHiddenStyle()  // 返回 []
    )
  }
}
```

**原理：**
- OpenLayers 通过样式函数控制要素渲染
- 返回空数组 `[]` 可以完全隐藏要素，无需从数据源中移除

### 2. 缩放到要素

#### 代码位置：第 3407-3420 行

```javascript
const zoomToFeatureFile = (fileId) => {
  const file = featureFiles.find(f => f.id === fileId)
  if (file) {
    // 1. 获取要素的几何对象
    const geometry = file.feature.getGeometry()
    
    // 2. 计算几何的边界范围
    const extent = geometry.getExtent()
    
    // 3. 调整地图视图以适应边界范围
    map.getView().fit(extent, {
      padding: [50, 50, 50, 50],  // 四周留白
      duration: 500,               // 动画时长
      maxZoom: 16                  // 最大缩放级别
    })
  }
}
```

### 3. 删除要素

#### 代码位置：第 3210-3250 行

```javascript
const deleteFeatureFile = (fileId) => {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这个要素文件吗？此操作不可恢复！',
    success: (res) => {
      if (res.confirm) {
        const fileIndex = featureFiles.findIndex(f => f.id === fileId)
        if (fileIndex > -1) {
          const file = featureFiles[fileIndex]
          
          // 1. 如果是服务器模式且已保存，记录到删除列表
          if (file.saved && file.serverFeatureId) {
            deletedFeatures.push({
              id: file.serverFeatureId,
              name: file.name,
              deletedAt: new Date().toISOString()
            })
          }
          
          // 2. 从地图移除要素
          vectorSource.removeFeature(file.feature)
          
          // 3. 从文件列表移除
          featureFiles.splice(fileIndex, 1)
          
          // 4. 清除选择状态
          if (selectedFeature.value?.getId() === fileId) {
            selectedFeature.value = null
          }
          
          uni.showToast({ title: '要素文件已删除', icon: 'success' })
        }
      }
    }
  })
}
```

### 4. 编辑要素属性

#### 代码位置：第 594-656 行（模板）+ 第 3066-3086 行（逻辑）

```javascript
// 要素属性面板（右侧边栏）
<view class="info-card" v-if="selectedFeature">
  <view class="card-header">
    <text class="card-title">要素属性</text>
  </view>
  
  <view class="card-content">
    <!-- 基本信息：类型、ID -->
    <view class="property-section">
      <text class="property-label">类型</text>
      <text class="property-value">{{ getFeatureType(selectedFeature) }}</text>
    </view>
    
    <!-- 坐标信息：可复制的坐标列表 -->
    <view class="property-section">
      <textarea 
        :value="formatCoordinates(selectedFeature)" 
        readonly 
        class="coordinates-textarea"
      ></textarea>
    </view>
    
    <!-- 自定义属性：可编辑 -->
    <view class="property-section">
      <view v-for="(value, key) in getFeatureProperties(selectedFeature)">
        <input 
          :value="formatPropertyValue(value)" 
          @input="updateFeatureProperty(key, $event.detail.value)"
        />
      </view>
    </view>
  </view>
</view>

// 更新属性的方法
const updateFeatureProperty = (key, value) => {
  if (selectedFeature.value) {
    selectedFeature.value.set(key, value)  // 直接修改要素属性
  }
}
```

---

## 五、高级功能

### 1. 样式自定义

#### 代码位置：第 3292-3318 行

```javascript
const applyCustomStyle = (styleConfig) => {
  const file = featureFiles.find(f => f.id === currentEditingFeature.value.id)
  
  if (file) {
    // 1. 保存样式配置
    file.customStyle = styleConfig
    file.saved = false  // 标记为未保存
    
    // 2. 创建新样式
    const newStyle = createStyleFromConfig(file.type, styleConfig)
    
    // 3. 应用到要素
    file.feature.setStyle(newStyle)
    
    // 4. 刷新地图
    map.render()
  }
}

// 样式配置示例
const styleConfig = {
  fillColor: '#ff6b6b',      // 填充颜色
  fillOpacity: 0.3,          // 填充透明度
  strokeColor: '#2d9cdb',    // 边框颜色
  strokeWidth: 2,            // 边框宽度
  pointRadius: 8             // 点半径
}
```

**使用组件：**
- `FeatureStyleEditor.vue`：可视化样式编辑器
- 支持颜色选择、透明度调节、线宽调整等

### 2. 批量操作

#### 清空所有要素（代码位置：第 3536-3621 行）

```javascript
const clearAllFeatureFiles = () => {
  uni.showModal({
    title: '确认清空要素数据',
    content: '此操作不可恢复！',
    success: (res) => {
      if (res.confirm) {
        // 1. 记录已保存的要素到删除列表（服务器模式）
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
        
        // 2. 从地图移除所有要素
        featureFiles.forEach(file => {
          vectorSource.removeFeature(file.feature)
        })
        
        // 3. 清空文件列表
        featureFiles.splice(0)
        featureFileCounter = 0
        
        // 4. 刷新地图
        map.render()
      }
    }
  })
}
```

### 3. 要素修改

**通过 Modify 交互工具：**

```javascript
// 用户操作流程
1. 点击"选择"工具（👆）
2. 点击要素进行选中
3. 拖动要素的顶点进行修改
4. 触发 'modifyend' 事件（第 1374-1385 行）
5. 自动更新坐标数量和保存状态
```

**实现代码：**
```javascript
modifyInteraction.on('modifyend', (event) => {
  const modifiedFeatures = event.features.getArray()
  modifiedFeatures.forEach(feature => {
    const fileId = feature.getId()
    const file = featureFiles.find(f => f.id === fileId)
    if (file) {
      // 更新坐标数量
      file.coordinates = getFeatureCoordinateCount(feature)
      // 标记为未保存
      file.saved = false
    }
  })
})
```

---

## 六、数据结构

### 要素文件数据结构

```javascript
{
  id: 'Point_1698123456789',           // 唯一标识
  name: '点1',                          // 显示名称
  type: 'Point',                       // 几何类型
  feature: Feature,                    // OpenLayers Feature 对象
  createTime: '2024-10-30T10:30:45Z', // 创建时间
  saved: false,                        // 是否已保存
  visible: true,                       // 是否可见
  geometry: 'Point',                   // 几何类型（冗余）
  coordinates: 1,                      // 坐标数量
  serverFeatureId: 'user_drawings.1',  // 服务器ID（仅服务器模式）
  customStyle: { ... }                 // 自定义样式配置
}
```

### GeoJSON 数据结构

```javascript
{
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 'Point_1698123456789',
      geometry: {
        type: 'Point',                // 几何类型
        coordinates: [116.4074, 39.9042]  // 坐标数组
      },
      properties: {                   // 自定义属性
        name: '点1',
        type: 'Point',
        createTime: '2024-10-30T10:30:45.123Z',
        description: '测试点位',
        fileId: 'Point_1698123456789'
      }
    }
  ]
}
```

---

## 七、关键功能实现细节

### 1. 坐标系转换

```javascript
// WGS84（经纬度）→ Web Mercator（地图坐标）
const mapCoord = fromLonLat([lng, lat])

// Web Mercator → WGS84
const lonLat = toLonLat([x, y])

// 保存时统一转换为经纬度
const geojson = new GeoJSON().writeFeatures(features, {
  dataProjection: 'EPSG:4326',      // 输出：经纬度
  featureProjection: 'EPSG:3857'   // 源：Web墨卡托
})
```

### 2. 智能坐标系检测

#### 代码位置：第 3633-3676 行

```javascript
const detectWebMercatorCoordinates = (geojsonData) => {
  // 提取第一个要素的坐标
  const sampleCoord = extractSampleCoordinate(geojsonData)
  const [x, y] = sampleCoord
  
  // 判断坐标范围
  // Web Mercator: X ∈ [-20037508, 20037508], Y ∈ [-20048966, 20048966]
  // 经纬度: X ∈ [-180, 180], Y ∈ [-90, 90]
  
  const isWebMercatorX = Math.abs(x) > 180 && Math.abs(x) <= 20037508
  const isWebMercatorY = Math.abs(y) > 90 && Math.abs(y) <= 20048966
  
  return isWebMercatorX && isWebMercatorY
}
```

### 3. 要素坐标计数

#### 代码位置：第 3168-3179 行

```javascript
const getFeatureCoordinateCount = (feature) => {
  const geometry = feature.getGeometry()
  const coords = geometry.getCoordinates()
  
  if (geometry.getType() === 'Point') {
    return 1  // 点：1个坐标
  }
  if (geometry.getType() === 'LineString') {
    return coords.length  // 线：节点数量
  }
  if (geometry.getType() === 'Polygon') {
    return coords[0].length - 1  // 面：外环节点数（不含重复的闭合点）
  }
  if (geometry.getType() === 'Circle') {
    return 1  // 圆：圆心坐标
  }
  
  return 0
}
```

### 4. 坐标格式化显示

#### 代码位置：第 3008-3029 行

```javascript
const formatCoordinates = (feature) => {
  const geometry = feature.getGeometry()
  const type = geometry.getType()
  let coordinates = geometry.getCoordinates()
  
  if (type === 'Point') {
    // 点：单个坐标
    const lonlat = toLonLat(coordinates)
    return `${lonlat[0].toFixed(6)}, ${lonlat[1].toFixed(6)}`
  } 
  else if (type === 'LineString') {
    // 线：多行坐标
    return coordinates.map(coord => {
      const lonlat = toLonLat(coord)
      return `${lonlat[0].toFixed(6)}, ${lonlat[1].toFixed(6)}`
    }).join('\n')
  } 
  else if (type === 'Polygon') {
    // 面：外环坐标
    return coordinates[0].map(coord => {
      const lonlat = toLonLat(coord)
      return `${lonlat[0].toFixed(6)}, ${lonlat[1].toFixed(6)}`
    }).join('\n')
  }
  
  return '复杂几何'
}
```

**输出示例：**
```
点：116.407400, 39.904200
线：
116.407400, 39.904200
116.417400, 39.914200
116.427400, 39.924200

面：
116.407400, 39.904200
116.417400, 39.904200
116.417400, 39.914200
116.407400, 39.914200
```

---

## 八、性能优化措施

### 1. 事件节流与防抖

#### 代码位置：第 1388-1407 行

```javascript
// 节流函数 - 限制执行频率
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

// 防抖函数 - 延迟执行
const debounce = (func, wait) => {
  let timeout
  return function(...args) {
    clearTimeout(timeout)
    timeout = setTimeout(() => func.apply(this, args), wait)
  }
}

// 应用到高频事件
map.on('pointermove', throttle(updateCoordinates, 50))  // 50ms更新一次
map.on('moveend', debounce(updateView, 200))  // 200ms延迟
```

### 2. 地图渲染优化

#### 代码位置：第 1204-1278 行

```javascript
map = new Map({
  // 性能优化配置
  pixelRatio: 1,              // 固定像素比率（避免高DPI性能问题）
  moveTolerance: 1,           // 移动容差（减少事件触发）
  maxTilesLoading: 16,        // 限制并发瓦片数量
  
  view: new View({
    constrainResolution: true,        // 限制分辨率
    smoothResolutionConstraint: false, // 禁用平滑分辨率
    smoothExtentConstraint: false     // 禁用平滑范围
  })
})

// 瓦片图层优化
new TileLayer({
  source: new XYZ({
    transition: 0,              // 禁用瓦片过渡动画
    cacheSize: 512,             // 增加缓存大小
    crossOrigin: 'anonymous'    // 允许跨域
  }),
  preload: 0,                   // 不预加载
  useInterimTilesOnError: false // 出错时不使用临时瓦片
})
```

### 3. CSS 硬件加速

#### 代码位置：第 5796-5862 行

```css
/* 启用 GPU 加速 */
.map-container {
  transform: translateZ(0);
  -webkit-transform: translateZ(0);
  will-change: transform;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

#openlayers-gis-map {
  transform: translate3d(0, 0, 0);
  -webkit-transform: translate3d(0, 0, 0);
  will-change: transform;
  -webkit-font-smoothing: antialiased;
}

.ol-layer {
  transform: translate3d(0, 0, 0);
}
```

---

## 九、完整操作流程示例

### 场景：绘制并保存一个多边形

```
1. 用户点击"面"工具按钮（⬛）
   → 触发 setDrawTool('Polygon')
   → 创建 Draw 交互，type='Polygon'

2. 用户在地图上点击 4 次，形成一个矩形
   → 每次点击添加一个顶点
   → 实时显示绘制预览

3. 用户双击完成绘制
   → 触发 'drawend' 事件
   → 创建 Feature 对象，包含几何和属性
   → 自动添加到 vectorSource
   → 地图自动渲染要素

4. 系统自动创建要素文件
   → createFeatureFile() 被调用
   → 生成文件项：{ id, name: '面1', type: 'Polygon', ... }
   → 添加到 featureFiles 数组
   → 在左侧边栏显示文件项

5. 用户点击要素文件的"样式"按钮（🎨）
   → 打开 FeatureStyleEditor 组件
   → 用户调整填充颜色为红色，透明度 50%
   → 点击应用
   → 要素样式实时更新

6. 用户点击"保存项目"按钮（💾）
   → 弹出项目名称输入框
   → 用户输入"我的测试区域"
   → 点击确认
   → saveDataToLocal() 被调用
   → 所有要素转换为 GeoJSON 格式
   → 浏览器自动下载 "我的测试区域.geojson" 文件

7. 用户可以重新打开这个文件
   → 点击"打开项目"按钮（📂）
   → 选择之前保存的 .geojson 文件
   → loadVectorFile() 解析文件
   → 要素恢复到地图上，样式保持
```

---

## 十、技术要点总结

### 1. OpenLayers 核心概念

| 概念 | 说明 | 作用 |
|------|------|------|
| **Map** | 地图容器 | 管理所有图层和视图 |
| **View** | 地图视图 | 控制中心点、缩放级别、投影 |
| **Layer** | 图层 | 组织和管理数据（瓦片图层、矢量图层） |
| **Source** | 数据源 | 提供图层的实际数据 |
| **Feature** | 要素 | 单个地理对象（点、线、面） |
| **Geometry** | 几何 | 要素的空间形状（Point、LineString、Polygon） |
| **Style** | 样式 | 要素的视觉表现（颜色、线宽、符号） |
| **Interaction** | 交互 | 用户与地图的交互方式（绘制、修改、选择） |

### 2. 数据流向

```
用户操作（点击地图）
    ↓
Draw 交互捕获
    ↓
生成 Feature 对象
    ↓
添加到 VectorSource
    ↓
VectorLayer 渲染显示
    ↓
创建要素文件项
    ↓
UI 列表更新
    ↓
用户保存操作
    ↓
转换为 GeoJSON
    ↓
下载到本地文件
```

### 3. 本地模式 vs 服务器模式

| 特性 | 本地模式 | 服务器模式 |
|------|---------|-----------|
| **数据存储** | 浏览器内存 + 本地文件 | GeoServer + PostGIS |
| **持久化** | 手动导出 GeoJSON 文件 | 自动同步到数据库 |
| **协作** | 不支持 | 支持多人协作 |
| **数据量** | 适合小规模（<1000要素） | 适合大规模（>10000要素） |
| **空间查询** | 基本查询（OpenLayers） | 高级查询（PostGIS） |
| **网络依赖** | 无（完全离线） | 需要连接 GeoServer |
| **适用场景** | 个人使用、临时绘制 | 团队协作、数据管理 |

---

## 十一、常用操作代码示例

### 示例 1：程序化创建点要素

```javascript
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'

// 创建点要素
const createPointFeature = (lng, lat, name) => {
  const point = new Feature({
    geometry: new Point(fromLonLat([lng, lat])),
    name: name,
    type: 'Point',
    description: '程序创建的点'
  })
  
  point.setId(`point_${Date.now()}`)
  
  // 添加到地图
  vectorSource.addFeature(point)
  
  return point
}

// 使用
const myPoint = createPointFeature(116.4074, 39.9042, '天安门')
```

### 示例 2：程序化创建线要素

```javascript
import LineString from 'ol/geom/LineString'

// 创建线要素
const createLineFeature = (coordinates, name) => {
  // coordinates: [[lng1, lat1], [lng2, lat2], ...]
  const mapCoords = coordinates.map(coord => fromLonLat(coord))
  
  const line = new Feature({
    geometry: new LineString(mapCoords),
    name: name,
    type: 'LineString'
  })
  
  line.setId(`line_${Date.now()}`)
  vectorSource.addFeature(line)
  
  return line
}

// 使用
const route = createLineFeature([
  [116.4074, 39.9042],
  [116.4174, 39.9142],
  [116.4274, 39.9242]
], '测试路线')
```

### 示例 3：程序化创建面要素

```javascript
import Polygon from 'ol/geom/Polygon'

// 创建多边形要素
const createPolygonFeature = (coordinates, name) => {
  // coordinates: [[lng1, lat1], [lng2, lat2], ..., [lng1, lat1]]
  // 注意：首尾坐标相同（闭合）
  const mapCoords = [coordinates.map(coord => fromLonLat(coord))]
  
  const polygon = new Feature({
    geometry: new Polygon(mapCoords),
    name: name,
    type: 'Polygon'
  })
  
  polygon.setId(`polygon_${Date.now()}`)
  vectorSource.addFeature(polygon)
  
  return polygon
}

// 使用
const area = createPolygonFeature([
  [116.40, 39.90],
  [116.42, 39.90],
  [116.42, 39.92],
  [116.40, 39.92],
  [116.40, 39.90]  // 闭合
], '测试区域')
```

### 示例 4：批量导入要素

```javascript
// 从 GeoJSON 字符串批量导入
const importFromGeoJSON = (geojsonString) => {
  const format = new GeoJSON()
  const jsonData = JSON.parse(geojsonString)
  
  const features = format.readFeatures(jsonData, {
    dataProjection: 'EPSG:4326',
    featureProjection: 'EPSG:3857'
  })
  
  // 批量添加到数据源
  vectorSource.addFeatures(features)
  
  // 创建文件项
  features.forEach(feature => {
    createFeatureFile(feature, feature.getGeometry().getType())
  })
  
  console.log(`导入了 ${features.length} 个要素`)
}
```

### 示例 5：查询所有要素

```javascript
// 获取所有绘制的要素
const getAllFeatures = () => {
  return vectorSource.getFeatures()
}

// 按类型筛选要素
const getFeaturesByType = (type) => {
  return vectorSource.getFeatures().filter(feature => {
    return feature.getGeometry().getType() === type
  })
}

// 使用
const allPoints = getFeaturesByType('Point')
const allLines = getFeaturesByType('LineString')
const allPolygons = getFeaturesByType('Polygon')
```

---

## 十二、扩展开发建议

### 1. 添加新的绘制工具

```javascript
// 在 drawTools 数组中添加
const drawTools = [
  // ... 现有工具
  { type: 'MultiPoint', name: '多点', icon: '📌', tooltip: '绘制多个点' },
  { type: 'Rectangle', name: '矩形', icon: '▭', tooltip: '绘制矩形' }
]

// 在 setDrawTool 中处理
if (toolType === 'Rectangle') {
  drawInteraction = new Draw({
    source: vectorSource,
    type: 'Circle',
    geometryFunction: createBox()  // 使用矩形几何函数
  })
}
```

### 2. 添加测量功能

```javascript
import { getLength, getArea } from 'ol/sphere'

// 测量线长度
const measureLength = (lineFeature) => {
  const geometry = lineFeature.getGeometry()
  const length = getLength(geometry, { projection: 'EPSG:3857' })
  return `${(length / 1000).toFixed(2)} 公里`
}

// 测量面积
const measureArea = (polygonFeature) => {
  const geometry = polygonFeature.getGeometry()
  const area = getArea(geometry, { projection: 'EPSG:3857' })
  return `${(area / 1000000).toFixed(2)} 平方公里`
}
```

### 3. 添加撤销/重做功能

```javascript
// 操作历史栈
const undoStack = []
const redoStack = []

// 记录操作
const recordOperation = (operation) => {
  undoStack.push(operation)
  redoStack.length = 0  // 清空重做栈
}

// 撤销
const undo = () => {
  if (undoStack.length > 0) {
    const operation = undoStack.pop()
    redoStack.push(operation)
    operation.undo()  // 执行撤销操作
  }
}

// 重做
const redo = () => {
  if (redoStack.length > 0) {
    const operation = redoStack.pop()
    undoStack.push(operation)
    operation.redo()  // 执行重做操作
  }
}
```

---

## 十三、常见问题

### Q1: 为什么绘制的要素不显示？

**可能原因：**
1. 要素被添加到了错误的数据源
2. 图层的 zIndex 太低被其他图层遮挡
3. 坐标系转换错误导致要素在可视范围外
4. 样式函数返回了 null 或空数组

**解决方法：**
```javascript
// 检查要素是否已添加
console.log('要素数量:', vectorSource.getFeatures().length)

// 检查图层是否可见
console.log('图层可见性:', vectorLayer.getVisible())

// 检查要素范围
const extent = vectorSource.getExtent()
console.log('数据范围:', extent)

// 缩放到数据范围
map.getView().fit(extent, { padding: [50, 50, 50, 50] })
```

### Q2: 如何修改已绘制要素的样式？

```javascript
// 方法1：使用样式编辑器（UI方式）
openStyleEditor(fileId)

// 方法2：程序化修改
const changeFeatureStyle = (feature, config) => {
  const newStyle = new Style({
    fill: new Fill({ color: config.fillColor }),
    stroke: new Stroke({ 
      color: config.strokeColor, 
      width: config.strokeWidth 
    })
  })
  feature.setStyle(newStyle)
  map.render()  // 刷新显示
}
```

### Q3: 如何导出特定类型的要素？

```javascript
const exportPointsOnly = () => {
  // 1. 筛选点要素
  const points = featureFiles.filter(f => f.type === 'Point')
  const pointFeatures = points.map(f => f.feature)
  
  // 2. 转换为 GeoJSON
  const geojson = new GeoJSON().writeFeatures(pointFeatures, {
    dataProjection: 'EPSG:4326',
    featureProjection: 'EPSG:3857'
  })
  
  // 3. 下载
  downloadGeoJSON(geojson, '点要素集合.geojson')
}
```

### Q4: 如何实现要素的拖拽移动？

```javascript
import Translate from 'ol/interaction/Translate'

// 添加平移交互
const translateInteraction = new Translate({
  features: selectInteraction.getFeatures()
})
map.addInteraction(translateInteraction)

// 监听平移结束
translateInteraction.on('translateend', (event) => {
  event.features.forEach(feature => {
    console.log('要素已移动:', feature.getId())
    // 更新文件状态
    updateFeatureFileStatus(feature.getId(), { saved: false })
  })
})
```

---

## 十四、最佳实践

### 1. 要素ID管理

```javascript
// ✅ 推荐：使用时间戳 + 类型
const featureId = `${toolType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

// ❌ 不推荐：简单递增（容易冲突）
const featureId = `feature_${counter++}`
```

### 2. 坐标精度控制

```javascript
// 保存时使用6-8位小数精度（厘米级）
const formatCoord = (coord) => {
  return Number(coord.toFixed(8))  // 约 1.1mm 精度
}

// GPS 一般精度：
// 6位小数 ≈ 0.11米
// 7位小数 ≈ 1.1厘米
// 8位小数 ≈ 1.1毫米
```

### 3. 内存管理

```javascript
// 清理大量要素时，分批处理
const clearFeaturesInBatches = (features, batchSize = 100) => {
  let index = 0
  
  const clearBatch = () => {
    const batch = features.slice(index, index + batchSize)
    batch.forEach(f => vectorSource.removeFeature(f))
    
    index += batchSize
    
    if (index < features.length) {
      setTimeout(clearBatch, 10)  // 异步分批处理
    } else {
      console.log('清理完成')
    }
  }
  
  clearBatch()
}
```

### 4. 错误处理

```javascript
// 统一错误处理包装器
const safeMapOperation = async (operation, fallback) => {
  try {
    return await operation()
  } catch (error) {
    console.error('地图操作失败:', error)
    
    // 显示用户友好的错误提示
    uni.showToast({
      title: '操作失败，请重试',
      icon: 'none'
    })
    
    // 执行降级方案
    if (fallback) {
      return await fallback()
    }
  }
}
```

---

## 十五、调试技巧

### 1. 查看所有要素

```javascript
// 在浏览器控制台执行
window.debugFeatures = () => {
  const features = vectorSource.getFeatures()
  console.table(features.map(f => ({
    ID: f.getId(),
    类型: f.getGeometry().getType(),
    名称: f.get('name'),
    可见: f.getStyle() !== null
  })))
}
```

### 2. 导出当前视图范围的要素

```javascript
window.exportViewFeatures = () => {
  const extent = map.getView().calculateExtent()
  const features = vectorSource.getFeaturesInExtent(extent)
  console.log(`视图范围内有 ${features.length} 个要素`)
  return features
}
```

### 3. 检查地图状态

```javascript
window.debugMap = () => {
  console.log('地图中心:', toLonLat(map.getView().getCenter()))
  console.log('缩放级别:', map.getView().getZoom())
  console.log('图层数量:', map.getLayers().getLength())
  console.log('要素数量:', vectorSource.getFeatures().length)
  console.log('同步模式:', syncMode.value)
  console.log('GeoServer:', geoServerAvailable.value ? '在线' : '离线')
}
```

---

## 十六、参考资源

### 官方文档
- [OpenLayers API 文档](https://openlayers.org/en/latest/apidoc/)
- [OpenLayers 示例](https://openlayers.org/en/latest/examples/)
- [GeoJSON 规范](https://geojson.org/)

### 项目文件
- `pages/gis/gis.vue` - GIS 页面主文件
- `services/geoServerService.js` - GeoServer 服务
- `components/FeatureStyleEditor.vue` - 样式编辑器组件

### 学习路径
1. 熟悉 OpenLayers 基础概念（Map、Layer、Source）
2. 理解坐标系转换（EPSG:4326 ↔ EPSG:3857）
3. 掌握交互工具使用（Draw、Modify、Select）
4. 学习 GeoJSON 格式规范
5. 了解样式系统（Style、Fill、Stroke）

---

**文档版本**: v1.0  
**创建日期**: 2024年10月30日  
**适用版本**: OpenLayers 10.6.1 + Vue 3  
**代码文件**: `pages/gis/gis.vue` (8940行)
