# GeoServer 连接指南

> 本文档提供核心配置和代码，帮助您快速连接自己的 GeoServer 服务

---

## 📋 前置要求

### 1. GeoServer 环境
- ✅ GeoServer 已安装并运行（推荐 2.24+）
- ✅ PostgreSQL + PostGIS 数据库已配置
- ✅ GeoServer 中已创建工作空间（workspace）
- ✅ 已发布至少一个图层用于测试

### 2. 数据库准备

在 PostgreSQL 中执行以下 SQL 创建测试表：

```sql
-- 创建用户绘制数据表
CREATE TABLE user_drawings (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50),
  feature_name VARCHAR(100),
  feature_type VARCHAR(20),
  geom GEOMETRY(Geometry, 4326),
  properties JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建空间索引
CREATE INDEX idx_user_drawings_geom ON user_drawings USING GIST(geom);

-- 插入测试数据
INSERT INTO user_drawings (user_id, feature_name, feature_type, geom, properties) VALUES
('test', '测试点位', 'Point', 
 ST_SetSRID(ST_MakePoint(116.4074, 39.9042), 4326),
 '{"description": "测试数据"}');
```

### 3. GeoServer 配置

在 GeoServer 管理界面中：

1. **创建工作空间**
   - 名称：`lifeline`（或您自定义的名称）
   - URI：`http://lifeline.gis`

2. **添加 PostGIS 数据存储**
   - Workspace: `lifeline`
   - 名称：`lifeline_postgis`
   - Host: `localhost`
   - Port: `5432`
   - Database: `lifeline_gis`
   - Schema: `public`
   - User/Password: 您的数据库凭据

3. **发布图层**
   - 发布 `user_drawings` 表为图层
   - 图层名：`user_drawings`

4. **配置 CORS（跨域）**

编辑 `geoserver/webapps/geoserver/WEB-INF/web.xml`，在 `</web-app>` 前添加：

```xml
<!-- CORS Filter -->
<filter>
  <filter-name>CorsFilter</filter-name>
  <filter-class>org.apache.catalina.filters.CorsFilter</filter-class>
  <init-param>
    <param-name>cors.allowed.origins</param-name>
    <param-value>*</param-value>
  </init-param>
  <init-param>
    <param-name>cors.allowed.methods</param-name>
    <param-value>GET,POST,PUT,DELETE,OPTIONS,HEAD</param-value>
  </init-param>
</filter>

<filter-mapping>
  <filter-name>CorsFilter</filter-name>
  <url-pattern>/*</url-pattern>
</filter-mapping>
```

重启 GeoServer 使配置生效。

---

## 🔧 核心配置

### 步骤 1: 修改服务配置

打开 `services/geoServerService.js`，修改以下配置：

```javascript
class GeoServerService {
  constructor() {
    // ⚠️ 重要：修改为您的 GeoServer 地址
    this.baseUrl = '/geoserver'  // 开发环境使用代理
    
    // ⚠️ 重要：修改为您的工作空间名称
    this.workspace = 'lifeline'
    
    this.timeout = 10000
    
    // 开发环境检测
    this.isDevelopment = process.env.NODE_ENV === 'development'
    
    // 生产环境：修改为实际 GeoServer 地址
    if (!this.isDevelopment) {
      this.baseUrl = 'http://your-server-ip:8080/geoserver'
    }
  }
  // ... 其他代码保持不变
}
```

**配置说明：**
- `baseUrl`: GeoServer 服务器地址
  - 开发环境：使用代理路径 `/geoserver`
  - 生产环境：使用完整地址如 `http://192.168.1.100:8080/geoserver`
- `workspace`: 您在 GeoServer 中创建的工作空间名称

### 步骤 2: 配置 H5 开发代理

打开 `manifest.json`，找到 `h5.devServer.proxy` 配置：

```json
{
  "h5": {
    "devServer": {
      "port": 8080,
      "proxy": {
        "/geoserver": {
          "target": "http://localhost:8081",
          "changeOrigin": true,
          "secure": false
        }
      }
    }
  }
}
```

**修改说明：**
- `target`: 修改为您的 GeoServer 实际地址和端口
  - 如：`http://192.168.1.100:8080` 或 `http://your-domain.com:8080`

---

## 💻 核心代码文件

### 文件位置
```
services/geoServerService.js  ← GeoServer 服务封装（核心文件）
pages/gis/gis.vue             ← GIS 数据管理页面
manifest.json                 ← 应用配置（包含代理设置）
```

### GeoServer 服务 API

`services/geoServerService.js` 提供以下核心方法：

```javascript
import geoServerService from '@/services/geoServerService.js'

// 1. 健康检查 - 测试连接
const isAvailable = await geoServerService.healthCheck()

// 2. 获取要素数据（WFS GetFeature）
const geojson = await geoServerService.getFeatures('user_drawings', {
  maxFeatures: 1000,
  srsName: 'EPSG:4326'
})

// 3. 插入新要素（WFS-T Insert）
await geoServerService.insertFeature('user_drawings', {
  type: 'Feature',
  geometry: {
    type: 'Point',
    coordinates: [116.4074, 39.9042]
  },
  properties: {
    user_id: 'test_user',
    feature_name: '测试点',
    feature_type: 'Point'
  }
})

// 4. 更新要素（WFS-T Update）
await geoServerService.updateFeature('user_drawings', 'feature_id', {
  feature_name: '新名称'
})

// 5. 删除要素（WFS-T Delete）
await geoServerService.deleteFeature('user_drawings', 'feature_id')

// 6. 空间查询 - 附近查询
const nearbyData = await geoServerService.queryNearby(
  'user_drawings',
  [116.4074, 39.9042],  // 中心点 [lng, lat]
  5000                   // 范围（米）
)

// 7. 空间查询 - 边界框查询
const bboxData = await geoServerService.queryByBBox(
  'user_drawings',
  [minx, miny, maxx, maxy]  // 边界框
)

// 8. 获取 WMS 图层 URL
const wmsUrl = geoServerService.getWMSLayerUrl('user_drawings')
```

---

## 🚀 快速测试

### 方法 1：浏览器直接测试

在浏览器地址栏访问（替换为您的地址）：

```
http://localhost:8081/geoserver/lifeline/wfs?
  service=WFS&
  version=2.0.0&
  request=GetFeature&
  typeName=lifeline:user_drawings&
  outputFormat=application/json
```

如果返回 GeoJSON 数据，说明 GeoServer 配置正确。

### 方法 2：在项目中测试

在 `pages/gis/gis.vue` 的 `onMounted` 中添加：

```javascript
onMounted(async () => {
  // 测试 GeoServer 连接
  const available = await geoServerService.healthCheck()
  console.log('GeoServer 状态:', available ? '✅ 在线' : '❌ 离线')
  
  if (available) {
    // 测试获取数据
    try {
      const data = await geoServerService.getFeatures('user_drawings')
      console.log('✅ 成功获取数据:', data)
    } catch (error) {
      console.error('❌ 获取数据失败:', error)
    }
  }
  
  // ... 其他初始化代码
})
```

运行项目，查看浏览器控制台输出。

---

## ⚙️ 配置参数说明

### 必须修改的配置

| 配置项 | 文件位置 | 说明 | 示例 |
|--------|---------|------|------|
| GeoServer 地址 | `services/geoServerService.js` | 第 9、18 行 | `http://192.168.1.100:8080/geoserver` |
| 工作空间名称 | `services/geoServerService.js` | 第 10 行 | `lifeline` 或您的工作空间 |
| 代理目标地址 | `manifest.json` | `h5.devServer.proxy['/geoserver'].target` | `http://localhost:8081` |

### 可选配置

| 配置项 | 文件位置 | 默认值 | 说明 |
|--------|---------|--------|------|
| 请求超时时间 | `geoServerService.js` 第 11 行 | 10000ms | 调整超时时长 |
| 最大要素数 | 调用 `getFeatures` 时传入 | 1000 | 单次查询最大数量 |
| 坐标系 | 调用 `getFeatures` 时传入 | EPSG:4326 | 数据坐标系统 |

---

## 🔍 常见问题排查

### 1. CORS 跨域错误

**错误信息：**
```
Access to fetch at 'http://xxx/geoserver/wfs' from origin 'http://localhost:8080' 
has been blocked by CORS policy
```

**解决方案：**
- 方案 A：在 GeoServer 的 `web.xml` 中配置 CORS（见上文）
- 方案 B：使用代理（开发环境推荐）
- 方案 C：部署时使用同域名

### 2. GeoServer 连接失败

**错误信息：**
```
Failed to fetch
```

**检查清单：**
1. ✅ GeoServer 是否正在运行？
   ```bash
   # 访问管理界面测试
   http://localhost:8081/geoserver/web
   ```

2. ✅ 地址和端口是否正确？
   - 检查 `geoServerService.js` 中的 `baseUrl`
   - 检查 `manifest.json` 中的代理配置

3. ✅ 防火墙是否阻止？
   - Windows：检查防火墙规则
   - Linux：检查 iptables

### 3. WFS 请求返回空数据

**可能原因：**
1. 图层未发布或名称不匹配
2. 数据表中没有数据
3. 权限配置问题

**解决方法：**
```javascript
// 1. 检查图层是否存在
const exists = await geoServerService.checkLayer('lifeline', 'user_drawings')
console.log('图层存在:', exists)

// 2. 检查数据库
// 在 PostgreSQL 中执行：
SELECT COUNT(*) FROM user_drawings;
```

### 4. WFS-T 写入失败

**错误信息：**
```
WFS-T 请求失败: 500
```

**检查：**
1. ✅ GeoServer 数据存储配置是否正确
2. ✅ 数据库用户是否有写权限
3. ✅ 表结构是否匹配
4. ✅ 几何字段名是否为 `geom`

---

## 📊 数据流程图

```
┌─────────────┐
│  前端页面    │
│  gis.vue    │
└──────┬──────┘
       │ 调用
       ▼
┌────────────────────┐
│  GeoServer 服务    │
│geoServerService.js │
└──────┬─────────────┘
       │ HTTP/WFS
       ▼
┌─────────────────┐      ┌──────────────┐
│   GeoServer     │◄─────│  PostgreSQL  │
│   (WFS/WMS)     │      │  + PostGIS   │
└─────────────────┘      └──────────────┘
```

---

## 🎯 集成检查清单

完成以下所有项目即可成功连接 GeoServer：

### 服务器端
- [ ] PostgreSQL 和 PostGIS 已安装
- [ ] 创建了空间数据库
- [ ] 创建了数据表并添加了空间索引
- [ ] GeoServer 已安装并运行
- [ ] 创建了工作空间
- [ ] 添加了 PostGIS 数据存储
- [ ] 发布了图层
- [ ] 配置了 CORS

### 项目端
- [ ] 修改了 `geoServerService.js` 中的 `baseUrl`
- [ ] 修改了 `geoServerService.js` 中的 `workspace`
- [ ] 修改了 `manifest.json` 中的代理配置
- [ ] 在项目中导入了 `geoServerService`
- [ ] 测试了 `healthCheck()` 方法
- [ ] 测试了 `getFeatures()` 方法

### 验证测试
- [ ] 浏览器可以直接访问 WFS 接口
- [ ] 项目控制台显示 GeoServer 在线
- [ ] 可以成功获取数据
- [ ] 可以成功插入数据
- [ ] 可以成功更新/删除数据

---

## 📚 参考资源

### 官方文档
- [GeoServer 官方文档](https://docs.geoserver.org/)
- [WFS 标准规范](https://www.ogc.org/standards/wfs)
- [PostGIS 文档](https://postgis.net/documentation/)

### 项目文档
- `docs/GeoServer接入技术方案.md` - 详细技术方案
- `docs/GeoServer实施指南-环境搭建.md` - 环境搭建步骤
- `docs/GeoServer实施指南-前端集成.md` - 前端集成详解

---

## 💡 快速配置模板

### 本地开发环境

```javascript
// services/geoServerService.js
constructor() {
  this.baseUrl = '/geoserver'
  this.workspace = 'lifeline'
  this.timeout = 10000
  this.isDevelopment = true
}
```

```json
// manifest.json
{
  "h5": {
    "devServer": {
      "proxy": {
        "/geoserver": {
          "target": "http://localhost:8081",
          "changeOrigin": true
        }
      }
    }
  }
}
```

### 生产环境

```javascript
// services/geoServerService.js
constructor() {
  this.baseUrl = 'http://your-server.com:8080/geoserver'
  this.workspace = 'lifeline'
  this.timeout = 10000
  this.isDevelopment = false
}
```

---

## 🎓 使用示例

### 完整示例：在地图上加载和保存数据

```vue
<script setup>
import { ref, onMounted } from 'vue'
import geoServerService from '@/services/geoServerService.js'

const loading = ref(false)
const features = ref([])

// 初始化
onMounted(async () => {
  // 1. 检查连接
  const available = await geoServerService.healthCheck()
  
  if (!available) {
    console.error('GeoServer 不可用')
    return
  }
  
  // 2. 加载数据
  await loadData()
})

// 加载数据
const loadData = async () => {
  try {
    loading.value = true
    
    const geojson = await geoServerService.getFeatures('user_drawings', {
      maxFeatures: 1000
    })
    
    features.value = geojson.features
    console.log(`加载了 ${features.value.length} 个要素`)
    
  } catch (error) {
    console.error('加载失败:', error)
  } finally {
    loading.value = false
  }
}

// 保存新要素
const saveFeature = async (geometry, properties) => {
  try {
    loading.value = true
    
    const result = await geoServerService.insertFeature('user_drawings', {
      type: 'Feature',
      geometry: geometry,
      properties: {
        user_id: 'current_user',
        feature_name: properties.name || '未命名',
        feature_type: geometry.type,
        properties: JSON.stringify(properties)
      }
    })
    
    console.log('保存成功，ID:', result.featureId)
    
    // 重新加载数据
    await loadData()
    
  } catch (error) {
    console.error('保存失败:', error)
  } finally {
    loading.value = false
  }
}
</script>
```

---

## ✅ 完成

按照本指南配置后，您的项目将能够：

✅ 连接到 GeoServer 服务器  
✅ 读取空间数据（WFS GetFeature）  
✅ 写入空间数据（WFS-T Insert/Update/Delete）  
✅ 执行空间查询（附近查询、边界框查询）  
✅ 加载 WMS 图层  
✅ 自动处理连接异常和降级  

---

**文档版本**: v1.0  
**创建日期**: 2024年10月30日  
**适用项目**: Web-lifeline  
**技术栈**: uni-app + OpenLayers + GeoServer + PostGIS

如有问题，请参考项目 `docs/` 目录下的详细文档。
