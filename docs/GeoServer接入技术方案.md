# GeoServer 接入技术方案

## 一、架构可行性分析

### 1.1 当前技术栈
- **云数据库**: uniCloud-aliyun（阿里云 NoSQL 数据库）
- **主要数据**: 
  - 预警信息（alert_info）- 带简单经纬度坐标
  - 资讯信息（news_info）
  - 用户数据（uni-id）
- **数据特点**: 业务逻辑数据，简单的点位坐标

### 1.2 GeoServer 优势
- **空间数据专业性**: 支持复杂的空间几何类型（点、线、面、多边形）
- **标准协议**: WMS、WFS、WCS 等 OGC 标准
- **空间查询**: 支持复杂的空间分析（缓冲区、叠加、相交等）
- **性能优化**: 空间索引、瓦片缓存
- **数据管理**: 支持 PostGIS、Oracle Spatial、Shapefile 等多种数据源

### 1.3 两者互补性
| 维度 | uniCloud 云数据库 | GeoServer + 空间数据库 |
|------|------------------|---------------------|
| **适用场景** | 业务逻辑数据 | 空间地理数据 |
| **数据类型** | 预警、资讯、用户 | 避险点、行政区划、风险区域 |
| **查询能力** | 简单范围查询 | 复杂空间分析 |
| **性能** | 云端弹性扩展 | 本地高性能查询 |
| **成本** | 按量计费 | 本地服务器成本 |
| **维护** | 托管服务 | 自主维护 |

## 二、推荐架构方案

### 方案一：混合架构（推荐）⭐

```
┌─────────────────┐
│   前端应用      │
│  (uni-app)      │
└────────┬────────┘
         │
    ┌────┴─────┐
    │          │
    ▼          ▼
┌────────┐  ┌──────────────┐
│uniCloud│  │   GeoServer  │
│云数据库 │  │  (WMS/WFS)   │
└────────┘  └───────┬──────┘
  │                 │
  ▼                 ▼
业务数据         空间数据
- 预警信息       - 避险点详细信息
- 资讯内容       - 行政区划边界
- 用户信息       - 灾害风险区域
                - 道路网络
                - 地形数据
```

### 数据分工

#### uniCloud 云数据库负责：
1. **动态业务数据**
   - 预警信息的发布、更新、状态管理
   - 资讯的创建、编辑、点赞、阅读统计
   - 用户认证、权限、个人设置
   - 实时消息推送

2. **轻量级位置数据**
   - 预警的简单点位坐标（用于快速列表展示）
   - 用户上报的位置信息

#### GeoServer + PostGIS 负责：
1. **静态空间数据**
   - 避险点完整信息（容量、设施、服务范围多边形）
   - 行政区划矢量边界
   - 灾害风险区域（滑坡易发区、洪水淹没范围）
   - 关键基础设施（医院、消防站、学校）

2. **空间分析服务**
   - 缓冲区分析（某点 N 公里范围内的避险点）
   - 空间叠加（某区域内的所有风险点）
   - 路径规划的网络分析
   - 热力图渲染

## 三、具体实施方案

### 3.1 技术架构

#### 后端服务层
```javascript
// 新增服务：services/geoServerService.js

class GeoServerService {
  constructor() {
    this.baseUrl = 'http://your-server:8080/geoserver'
    this.workspace = 'lifeline'  // 工作空间
  }

  // WFS 查询：获取附近避险点
  async queryNearbyShelters(lng, lat, radius) {
    const cql_filter = `DWITHIN(geom, POINT(${lng} ${lat}), ${radius}, meters)`
    const params = {
      service: 'WFS',
      version: '2.0.0',
      request: 'GetFeature',
      typeName: `${this.workspace}:shelters`,
      outputFormat: 'application/json',
      cql_filter: cql_filter
    }
    // 发起请求...
  }

  // WMS 获取风险区域图层
  getHazardLayerUrl(bbox, width, height) {
    return `${this.baseUrl}/wms?
      service=WMS&
      version=1.3.0&
      request=GetMap&
      layers=${this.workspace}:hazard_zones&
      bbox=${bbox}&
      width=${width}&
      height=${height}&
      srs=EPSG:4326&
      format=image/png&
      transparent=true
    `
  }
}

export default new GeoServerService()
```

#### 云函数扩展
```javascript
// uniCloud-aliyun/cloudfunctions/geo-proxy/index.obj.js
// 作为代理，避免前端跨域问题

const axios = require('axios')

module.exports = {
  async queryGeoData(params) {
    try {
      const { type, queryParams } = params
      
      const geoServerUrl = 'http://your-local-server:8080/geoserver'
      
      // 根据查询类型构建请求
      let url, config
      
      switch(type) {
        case 'nearbyShelters':
          url = `${geoServerUrl}/wfs`
          config = {
            params: {
              service: 'WFS',
              version: '2.0.0',
              request: 'GetFeature',
              typeName: 'lifeline:shelters',
              outputFormat: 'application/json',
              cql_filter: queryParams.cql_filter
            }
          }
          break
        // ... 其他查询类型
      }
      
      const response = await axios.get(url, config)
      
      return {
        code: 0,
        message: '查询成功',
        data: response.data
      }
    } catch (error) {
      console.error('GeoServer 查询失败:', error)
      return {
        code: -1,
        message: 'GIS 数据查询失败',
        error: error.message
      }
    }
  }
}
```

### 3.2 前端集成

#### 地图页面改造
```javascript
// pages/map/map.vue 部分代码

import geoServerService from '@/services/geoServerService.js'
import alertService from '@/services/alertService.js'

export default {
  data() {
    return {
      // 现有的云数据库预警
      alerts: [],
      // 来自 GeoServer 的避险点
      shelters: [],
      // 风险区域图层
      hazardLayerVisible: false
    }
  },
  
  methods: {
    async loadData() {
      // 并行加载两个数据源
      const [alertsData, sheltersData] = await Promise.all([
        // 从云数据库获取预警信息（快速、实时）
        alertService.getNearbyAlerts({
          radius: 50000,
          useCache: true
        }),
        
        // 从 GeoServer 获取避险点（详细、空间分析）
        geoServerService.queryNearbyShelters(
          this.userLocation.lng,
          this.userLocation.lat,
          50000
        )
      ])
      
      this.alerts = alertsData.list
      this.shelters = sheltersData.features
      
      // 在地图上渲染
      this.renderMarkers()
    },
    
    // 切换风险区域图层
    toggleHazardLayer() {
      this.hazardLayerVisible = !this.hazardLayerVisible
      
      if (this.hazardLayerVisible) {
        // 添加 WMS 图层到地图
        const layerUrl = geoServerService.getHazardLayerUrl(
          this.currentBounds,
          this.mapWidth,
          this.mapHeight
        )
        
        // #ifdef H5
        // 在 H5 地图上添加图层
        this.addWMSLayer(layerUrl)
        // #endif
      }
    }
  }
}
```

### 3.3 数据库设计

#### PostGIS 数据表设计示例

```sql
-- 1. 避险点表（详细版）
CREATE TABLE shelters (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  address VARCHAR(200),
  geom GEOMETRY(Point, 4326),  -- 点位置
  service_area GEOMETRY(Polygon, 4326),  -- 服务范围（多边形）
  capacity INTEGER,  -- 容纳人数
  facilities JSONB,  -- 设施信息
  status VARCHAR(20),  -- 状态
  contact VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建空间索引
CREATE INDEX idx_shelters_geom ON shelters USING GIST(geom);
CREATE INDEX idx_shelters_service_area ON shelters USING GIST(service_area);

-- 2. 行政区划表
CREATE TABLE admin_regions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  level INTEGER,  -- 行政级别（省1、市2、区3）
  geom GEOMETRY(MultiPolygon, 4326),
  population INTEGER,
  properties JSONB
);

CREATE INDEX idx_admin_regions_geom ON admin_regions USING GIST(geom);

-- 3. 灾害风险区域表
CREATE TABLE hazard_zones (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50),  -- 灾害类型
  level VARCHAR(20),  -- 风险等级
  geom GEOMETRY(MultiPolygon, 4326),
  description TEXT,
  last_updated TIMESTAMP
);

CREATE INDEX idx_hazard_zones_geom ON hazard_zones USING GIST(geom);

-- 4. 道路网络（用于路径分析）
CREATE TABLE road_network (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100),
  road_type VARCHAR(50),
  geom GEOMETRY(LineString, 4326),
  oneway BOOLEAN,
  speed_limit INTEGER
);

CREATE INDEX idx_road_network_geom ON road_network USING GIST(geom);
```

### 3.4 GeoServer 配置

#### 工作空间和数据存储
```xml
<!-- 1. 创建工作空间：lifeline -->
<!-- 2. 添加数据存储：PostGIS 连接 -->
<dataStore>
  <name>lifeline_postgis</name>
  <connectionParameters>
    <host>localhost</host>
    <port>5432</port>
    <database>lifeline_gis</database>
    <schema>public</schema>
    <user>gis_user</user>
    <passwd>password</passwd>
  </connectionParameters>
</dataStore>

<!-- 3. 发布图层 -->
<!-- - lifeline:shelters -->
<!-- - lifeline:admin_regions -->
<!-- - lifeline:hazard_zones -->
<!-- - lifeline:road_network -->
```

#### 样式配置（SLD）
```xml
<!-- 避险点样式：根据容量大小调整图标 -->
<FeatureTypeStyle>
  <Rule>
    <Name>Large Capacity</Name>
    <Filter>
      <PropertyIsGreaterThan>
        <PropertyName>capacity</PropertyName>
        <Literal>500</Literal>
      </PropertyIsGreaterThan>
    </Filter>
    <PointSymbolizer>
      <Graphic>
        <Mark>
          <WellKnownName>circle</WellKnownName>
          <Fill>
            <CssParameter name="fill">#00FF00</CssParameter>
          </Fill>
        </Mark>
        <Size>16</Size>
      </Graphic>
    </PointSymbolizer>
  </Rule>
  <!-- 其他规则... -->
</FeatureTypeStyle>
```

## 四、实施步骤

### 第一阶段：基础搭建（1-2周）
1. ✅ 安装配置 PostgreSQL + PostGIS
2. ✅ 安装配置 GeoServer
3. ✅ 创建数据库和表结构
4. ✅ 导入基础空间数据（行政区划、道路网络）
5. ✅ 在 GeoServer 中发布基础图层

### 第二阶段：服务集成（2-3周）
1. ✅ 开发 `geoServerService.js` 前端服务
2. ✅ 开发 `geo-proxy` 云函数（可选）
3. ✅ 改造 `pages/map/map.vue` 集成 GeoServer 数据
4. ✅ 实现避险点详细信息查询
5. ✅ 实现空间范围查询

### 第三阶段：高级功能（2-3周）
1. ✅ WMS 图层叠加（风险区域、热力图）
2. ✅ 缓冲区分析（N公里范围内设施）
3. ✅ 空间统计（区域内资源统计）
4. ✅ 路径优化（基于路网的导航）

### 第四阶段：优化上线（1-2周）
1. ✅ 性能优化（瓦片缓存、查询优化）
2. ✅ 容错处理（GeoServer 不可用时降级）
3. ✅ 监控告警
4. ✅ 文档编写

## 五、注意事项

### 5.1 跨域问题
- **问题**: 前端直接调用 GeoServer 可能遇到 CORS 跨域
- **解决方案**:
  1. 在 GeoServer 中配置 CORS（推荐用于开发）
  2. 通过云函数代理（推荐用于生产）
  3. 使用 Nginx 反向代理

### 5.2 性能考虑
- 启用 GeoServer 的瓦片缓存（GeoWebCache）
- 对大数据集进行空间索引优化
- 对频繁查询的区域预先生成瓦片
- 云数据库用于实时小数据，GeoServer 用于大数据分析

### 5.3 数据同步
- **单向同步**: 云数据库 → GeoServer
  - 定时任务将重要预警位置同步到 PostGIS
  - 用于历史分析和空间统计
  
- **避免双向同步**: 防止数据不一致

### 5.4 降级策略
```javascript
// 如果 GeoServer 不可用，降级到云数据库
async loadShelters() {
  try {
    // 优先使用 GeoServer（功能更强）
    const data = await geoServerService.queryNearbyShelters(...)
    return data
  } catch (error) {
    console.warn('GeoServer 不可用，降级到云数据库')
    // 降级到云数据库简单查询
    const fallbackData = await uniCloud.callFunction({
      name: 'shelter-service',
      data: { action: 'getNearby', ... }
    })
    return fallbackData
  }
}
```

### 5.5 安全配置
- GeoServer 不要直接暴露到公网
- 通过云函数代理或 VPN/专线连接
- 配置 GeoServer 访问权限控制
- 敏感数据加密存储

## 六、成本估算

### 方案对比
| 成本项 | 纯云数据库方案 | 混合架构方案 |
|--------|--------------|------------|
| 云服务费用 | 中等 | 较低（空间数据本地存储） |
| 服务器成本 | 无 | 中等（一台本地服务器） |
| 开发成本 | 低 | 中等 |
| 维护成本 | 低 | 中等 |
| 功能强度 | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| 扩展性 | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

### 硬件建议
- **开发/测试环境**: 
  - CPU: 4核
  - 内存: 8GB
  - 存储: 100GB SSD
  
- **生产环境**:
  - CPU: 8核+
  - 内存: 16GB+
  - 存储: 500GB+ SSD
  - 网络: 带宽充足，低延迟

## 七、总结

### ✅ 优势
1. **职责分离**: 云数据库处理动态业务，GeoServer 处理空间分析
2. **性能提升**: 空间查询性能大幅提升
3. **功能增强**: 支持复杂的 GIS 分析
4. **成本优化**: 大数据量的空间数据本地存储更经济
5. **技术标准**: 基于 OGC 标准，易于集成其他 GIS 系统

### ⚠️ 挑战
1. **架构复杂度**: 需要维护两套数据系统
2. **开发成本**: 初期投入较高
3. **运维要求**: 需要 GIS 和数据库运维能力
4. **数据一致性**: 需要良好的数据同步机制

### 💡 建议
- 如果当前数据规模不大（< 10万空间对象），可以先继续使用云数据库
- 如果需要复杂空间分析、大数据量、或行业合规要求，建议引入 GeoServer
- 可以分阶段实施，先用 GeoServer 处理只读的静态数据，再逐步扩展

## 八、参考资源

- GeoServer 官方文档: https://docs.geoserver.org/
- PostGIS 文档: https://postgis.net/documentation/
- OGC 标准: https://www.ogc.org/standards/
- uniCloud 文档: https://uniapp.dcloud.net.cn/uniCloud/

