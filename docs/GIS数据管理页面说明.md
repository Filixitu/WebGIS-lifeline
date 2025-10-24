# GIS数据管理页面功能说明

## 概述

GIS数据管理页面是基于OpenLayers构建的专业地理信息系统管理界面，提供点、线、面等地理数据的可视化展示、绘制编辑和数据管理功能。该页面适用于地理数据的采集、编辑、分析和管理需求。

## 页面访问

- **页面路径**: `/pages/gis/gis`
- **导航位置**: 顶部导航栏 → "GIS数据管理"
- **页面标题**: "GIS数据管理平台"

## 主要功能

### 1. 多图层地图显示

#### 基础图层
- **OpenStreetMap**: 标准开源地图
- **高德地图**: 高德矢量地图
  - URL: `https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}`
- **卫星图**: 高德卫星图像
  - URL: `https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}`

#### 图层切换
- 顶部工具栏下拉选择
- 单选模式，同时只显示一个基础图层

### 2. 地理数据绘制

#### 支持的几何类型
```javascript
const drawTools = [
  { type: 'select', name: '选择', icon: '👆', tooltip: '选择和编辑要素' },
  { type: 'Point', name: '点', icon: '📍', tooltip: '绘制点' },
  { type: 'LineString', name: '线', icon: '📏', tooltip: '绘制线条' },
  { type: 'Polygon', name: '面', icon: '⬛', tooltip: '绘制多边形' },
  { type: 'Circle', name: '圆', icon: '⭕', tooltip: '绘制圆形' }
]
```

#### 绘制操作
1. 选择绘制工具
2. 在地图上点击开始绘制
3. 对于线和面，连续点击添加节点
4. 双击完成绘制

#### 样式配置
```javascript
// 默认样式
const defaultStyles = {
  Point: {
    radius: 8,
    fill: '#ff6b6b',
    stroke: '#ffffff',
    strokeWidth: 2
  },
  LineString: {
    stroke: '#4ecdc4',
    strokeWidth: 3,
    lineCap: 'round'
  },
  Polygon: {
    fill: 'rgba(45, 156, 219, 0.3)',
    stroke: '#2d9cdb',
    strokeWidth: 2
  },
  Circle: {
    fill: 'rgba(155, 89, 182, 0.3)',
    stroke: '#9b59b6',
    strokeWidth: 2
  }
}
```

### 3. 数据编辑功能

#### 选择和修改
- **选择工具**: 点击要素进行选择
- **修改交互**: 选中要素后可拖拽节点修改几何形状
- **捕获功能**: 自动吸附到附近的要素节点

#### 属性编辑
- **基本信息**: ID、类型、创建时间
- **几何信息**: 坐标显示（支持复制）
- **自定义属性**: 动态添加和编辑属性
- **属性操作**: 添加新属性、删除要素

### 4. 图层管理

#### 左侧图层面板
```javascript
const dataLayers = [
  { key: 'points', name: '点数据', icon: '📍', visible: true },
  { key: 'lines', name: '线数据', icon: '📏', visible: true },
  { key: 'polygons', name: '面数据', icon: '⬛', visible: true }
]
```

#### 图层操作
- **显示/隐藏**: 勾选框控制图层可见性
- **缩放到图层**: 🔍 按钮缩放到图层范围
- **清空图层**: 🗑️ 按钮清空指定类型的要素
- **要素计数**: 实时显示各图层的要素数量

### 5. 数据管理

#### 数据保存和加载
```javascript
// 保存到本地存储
const saveData = () => {
  const geojson = new GeoJSON().writeFeatures(vectorSource.getFeatures())
  uni.setStorageSync('gis_data', JSON.stringify(geojson, null, 2))
}

// 从本地存储加载
const loadData = () => {
  const dataStr = uni.getStorageSync('gis_data')
  const features = new GeoJSON().readFeatures(JSON.parse(dataStr))
  vectorSource.addFeatures(features)
}
```

#### 数据导出
- **格式**: GeoJSON标准格式
- **文件名**: `gis_data_YYYY-MM-DD.geojson`
- **内容**: 包含几何和属性信息的完整数据

#### 数据清空
- **全部清空**: 清除所有要素数据
- **按类型清空**: 分别清空点、线、面数据
- **确认机制**: 防止误操作的确认对话框

### 6. 用户界面

#### 顶部工具栏
- **页面标题**: 📍 GIS数据管理平台
- **底图切换**: 下拉选择基础图层
- **绘制工具**: 工具按钮组，当前工具高亮显示
- **操作按钮**: 清空、保存、加载、导出

#### 左侧图层面板
- **可折叠设计**: ◀/▶ 按钮控制面板显示
- **基础图层管理**: 单选基础图层
- **数据图层管理**: 多选数据图层，显示要素计数
- **图层操作**: 缩放、清空功能

#### 右侧属性面板
- **自动弹出**: 选中要素时自动显示
- **属性编辑**: 实时编辑要素属性
- **几何信息**: 只读坐标信息显示
- **要素操作**: 删除要素功能

#### 底部状态栏
```javascript
const statusInfo = {
  mouseCoordinates: '当前鼠标坐标',
  mapZoom: '地图缩放级别',
  totalFeatures: '要素总数',
  currentTool: '当前工具'
}
```

### 7. 交互功能

#### 地图交互
- **缩放**: 鼠标滚轮、双击缩放
- **平移**: 鼠标拖拽移动地图
- **全屏**: 全屏显示控件
- **比例尺**: 地图比例尺显示

#### 要素交互
- **点击选择**: 点击要素进行选择
- **悬停高亮**: 鼠标悬停显示高亮效果
- **拖拽编辑**: 选中要素后拖拽节点修改

#### 快捷键支持（规划中）
- `Ctrl+Z`: 撤销操作
- `Delete`: 删除选中要素
- `Escape`: 取消当前操作

## 技术实现

### 核心依赖
```javascript
import { Map, View } from 'ol'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { OSM, XYZ } from 'ol/source'
import { Draw, Modify, Snap, Select } from 'ol/interaction'
import { GeoJSON } from 'ol/format'
```

### 地图初始化
```javascript
const map = new Map({
  target: 'openlayers-gis-map',
  layers: [baseLayers, vectorLayer],
  view: new View({
    center: fromLonLat([116.4074, 39.9042]), // 北京
    zoom: 12,
    minZoom: 3,
    maxZoom: 20
  }),
  controls: [ScaleLine, FullScreen]
})
```

### 数据结构
```javascript
// GeoJSON要素属性结构
const featureProperties = {
  id: 'unique_identifier',
  name: 'feature_name',
  type: 'Point|LineString|Polygon|Circle',
  createTime: 'ISO_datetime',
  description: 'user_description',
  // ...自定义属性
}
```

## 使用场景

### 1. 数据采集
- 实地调研数据标注
- GPS轨迹记录和编辑
- 兴趣点(POI)采集

### 2. 数据编辑
- 现有数据的修正和更新
- 属性信息的补充和完善
- 几何形状的调整优化

### 3. 数据分析
- 空间分布分析
- 距离和面积测量
- 几何关系查询

### 4. 数据管理
- 分类存储和组织
- 版本控制和备份
- 数据导入导出

## 扩展功能

### 计划中的功能
1. **坐标系转换**: 支持多种坐标系统
2. **空间分析**: 缓冲区、相交、包含等分析
3. **数据导入**: 支持Shapefile、KML等格式
4. **样式编辑**: 自定义要素显示样式
5. **测量工具**: 距离、面积、角度测量
6. **打印输出**: 地图打印和PDF导出

### 可集成的服务
1. **WMS/WFS服务**: 标准OGC服务集成
2. **PostgreSQL/PostGIS**: 空间数据库支持
3. **云存储**: 阿里云OSS、腾讯云COS集成
4. **用户权限**: 多用户协作和权限管理

## 注意事项

### 1. 浏览器兼容性
- Chrome 90+: ✅ 完全支持
- Firefox 88+: ✅ 完全支持  
- Safari 14+: ✅ 基本支持
- Edge 90+: ✅ 完全支持

### 2. 性能考虑
- 单次加载要素建议不超过1000个
- 复杂多边形可能影响渲染性能
- 大数据量建议使用聚合显示

### 3. 数据安全
- 本地存储数据需定期备份
- 敏感数据建议服务器端存储
- 导出数据注意信息安全

### 4. 移动端适配
- 响应式设计支持平板和手机
- 触摸交互优化
- 工具栏自动折叠

## 常见问题

### Q: 如何导入外部GeoJSON数据？
A: 目前支持通过"加载"功能读取本地存储的数据，外部文件导入功能正在开发中。

### Q: 为什么绘制的圆形导出后变成了多边形？
A: Circle几何类型在GeoJSON标准中会自动转换为Polygon，这是正常现象。

### Q: 可以修改要素的显示样式吗？
A: 当前版本使用预设样式，自定义样式功能在后续版本中提供。

### Q: 支持离线使用吗？
A: 地图瓦片需要网络加载，但已绘制的数据可以离线编辑和保存。

---

**页面版本**: v1.0  
**创建日期**: 2024年10月20日  
**最后更新**: 2024年10月20日  
**维护团队**: 开发团队
