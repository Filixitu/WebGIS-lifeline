/**
 * GeoServer 服务
 * 提供 WFS/WMS 数据访问和空间查询功能
 */

class GeoServerService {
    constructor() {
      // GeoServer 基础配置 - 使用代理路径避免CORS问题
      this.baseUrl = '/geoserver'  // 使用代理路径
      this.workspace = 'lifeline'
      this.timeout = 30000 // 30秒超时（WFS查询可能较慢）
      this.wmsTimeout = 10000 // WMS请求10秒超时

      // 开发环境检测
      this.isDevelopment = process.env.NODE_ENV === 'development'

      // 如果是生产环境，使用直接URL
      if (!this.isDevelopment) {
        this.baseUrl = 'http://localhost:8081/geoserver'
      }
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
        srsName = 'EPSG:4326', // 坐标系
        retries = 2           // 重试次数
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

      const url = `${this.baseUrl}/wfs?${this.buildQueryString(params)}`

      // 重试机制
      for (let attempt = 0; attempt <= retries; attempt++) {
        try {
          console.log(`🔄 WFS 请求尝试 ${attempt + 1}/${retries + 1}: ${typeName}`)

          const response = await this.fetchWithTimeout(url)

          if (!response.ok) {
            throw new Error(`WFS 请求失败: ${response.status} ${response.statusText}`)
          }

          const data = await response.json()
          console.log(`✅ WFS 请求成功，获取 ${data.features?.length || 0} 个要素`)
          return data
        } catch (error) {
          console.error(`❌ WFS 请求失败 (尝试 ${attempt + 1}/${retries + 1}):`, error.message)

          // 如果是最后一次尝试，抛出错误
          if (attempt === retries) {
            throw error
          }

          // 等待后重试（指数退避）
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
        }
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
        console.log(`🗑️ 删除要素请求: typeName=${typeName}, featureId=${featureId}`)
        
        const transaction = this.buildWFSTransaction('Delete', typeName, null, featureId)
        console.log('📝 删除XML:', transaction)
        
        const response = await this.postWFSTransaction(transaction)
        
        return {
          success: true,
          response: response
        }
      } catch (error) {
        console.error('❌ 删除要素失败:', error)
        console.error('   typeName:', typeName)
        console.error('   featureId:', featureId)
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
        // WFS 2.0 使用 fes (Filter Encoding Specification) 命名空间
        return `<?xml version="1.0" encoding="UTF-8"?>
  <wfs:Transaction 
    service="WFS" 
    version="2.0.0"
    xmlns:wfs="http://www.opengis.net/wfs/2.0"
    xmlns:fes="http://www.opengis.net/fes/2.0"
    xmlns:${nsPrefix}="http://${nsPrefix}.gis">
    <wfs:Delete typeName="${nsPrefix}:${typeName}">
      <fes:Filter>
        <fes:ResourceId rid="${featureId}"/>
      </fes:Filter>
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
      const propertyUpdates = Object.entries(properties).map(([key, value]) => {
        // 处理 NULL 值
        if (value === null || value === undefined) {
          return `
        <wfs:Property>
          <wfs:ValueReference>${key}</wfs:ValueReference>
          <wfs:Value></wfs:Value>
        </wfs:Property>`
        }
        return `
        <wfs:Property>
          <wfs:ValueReference>${key}</wfs:ValueReference>
          <wfs:Value>${this.escapeXML(value)}</wfs:Value>
        </wfs:Property>`
      }).join('')
  
      return `<?xml version="1.0" encoding="UTF-8"?>
  <wfs:Transaction 
    service="WFS" 
    version="2.0.0"
    xmlns:wfs="http://www.opengis.net/wfs/2.0"
    xmlns:fes="http://www.opengis.net/fes/2.0"
    xmlns:${nsPrefix}="http://${nsPrefix}.gis">
    <wfs:Update typeName="${nsPrefix}:${typeName}">
      ${propertyUpdates}
      <fes:Filter>
        <fes:ResourceId rid="${featureId}"/>
      </fes:Filter>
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
      if (!geometry) {
        console.error('❌ 几何对象为空')
        return ''
      }

      const type = geometry.type
      const coordinates = geometry.coordinates

      console.log('🔄 转换几何类型:', type, '坐标:', coordinates)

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
      } else if (type === 'MultiPolygon') {
        // 处理多边形集合
        const polygons = coordinates.map(polygon => {
          const posList = polygon[0].map(c => `${c[0]} ${c[1]}`).join(' ')
          return `<gml:polygonMember>
            <gml:Polygon srsName="EPSG:4326">
              <gml:exterior>
                <gml:LinearRing>
                  <gml:posList>${posList}</gml:posList>
                </gml:LinearRing>
              </gml:exterior>
            </gml:Polygon>
          </gml:polygonMember>`
        }).join('\n')

        return `<gml:MultiPolygon srsName="EPSG:4326">
          ${polygons}
        </gml:MultiPolygon>`
      }

      console.error('❌ 不支持的几何类型:', type)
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

        const text = await response.text()

        if (!response.ok) {
          console.error('❌ WFS-T 响应错误:')
          console.error('   状态码:', response.status)
          console.error('   响应内容:', text)

          // 检查是否是只读错误
          if (text.includes('is read-only') || text.includes('read only')) {
            throw new Error('READ_ONLY: 图层为只读状态，无法修改。请检查 GeoServer 图层配置。')
          }

          // 检查是否是权限错误
          if (text.includes('permission') || text.includes('unauthorized')) {
            throw new Error('PERMISSION_DENIED: 没有权限修改此图层。')
          }

          throw new Error(`WFS-T 请求失败: ${response.status} - ${text.substring(0, 200)}`)
        }

        // 检查响应中是否包含异常
        if (text.includes('ExceptionReport') || text.includes('Exception')) {
          console.error('❌ WFS-T 返回异常:', text)

          // 提取异常信息
          const exceptionMatch = text.match(/<ows:ExceptionText>([^<]+)<\/ows:ExceptionText>/)
          if (exceptionMatch) {
            const exceptionText = exceptionMatch[1]

            // 检查是否是只读错误
            if (exceptionText.includes('is read-only') || exceptionText.includes('read only')) {
              throw new Error('READ_ONLY: 图层为只读状态，无法修改。请检查 GeoServer 图层配置。')
            }

            throw new Error(`WFS-T 异常: ${exceptionText}`)
          }

          throw new Error(`WFS-T 返回异常: ${text.substring(0, 300)}`)
        }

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
      // 尝试多种模式匹配
      const patterns = [
        /fid="([^"]+)"/,           // 标准 fid 属性
        /resourceId="([^"]+)"/,    // WFS 2.0 resourceId
        /<fes:ResourceId rid="([^"]+)"/, // Filter 中的 ResourceId
        /FeatureId>([^<]+)</       // FeatureId 标签内容
      ]
      
      for (const pattern of patterns) {
        const match = xmlResponse.match(pattern)
        if (match) {
          console.log('✅ 提取到 FeatureId:', match[1])
          return match[1]
        }
      }
      
      console.warn('⚠️ 无法从响应中提取 FeatureId:', xmlResponse.substring(0, 200))
      return null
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
     * @param {string} url - 请求URL
     * @param {number} customTimeout - 自定义超时时间（毫秒）
     */
    async fetchWithTimeout(url, customTimeout = null) {
      const controller = new AbortController()
      const timeoutDuration = customTimeout || this.timeout
      const timeout = setTimeout(() => controller.abort(), timeoutDuration)

      try {
        const response = await fetch(url, {
          signal: controller.signal
        })
        clearTimeout(timeout)
        return response
      } catch (error) {
        clearTimeout(timeout)
        if (error.name === 'AbortError') {
          throw new Error(`请求超时（${timeoutDuration/1000}秒）`)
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
     * 健康检查 - 使用WFS GetCapabilities（无需认证）
     * @returns {Promise<boolean>} GeoServer 是否可用
     */
    async healthCheck() {
      try {
        // 使用WFS GetCapabilities，这个服务通常不需要认证
        const url = `${this.baseUrl}/wfs?service=WFS&request=GetCapabilities&version=2.0.0`
        const response = await this.fetchWithTimeout(url)
        
        if (response.ok) {
          const text = await response.text()
          // 检查响应是否包含WFS_Capabilities，确认是有效的GeoServer响应
          return text.includes('WFS_Capabilities') || text.includes('wfs:WFS_Capabilities')
        }
        
        return false
      } catch (error) {
        console.warn('⚠️ GeoServer 不可用:', error.message)
        return false
      }
    }
  
    /**
     * 检查特定工作空间和图层是否存在
     * @param {string} workspace - 工作空间名称
     * @param {string} typeName - 图层名称  
     * @returns {Promise<boolean>} 图层是否存在
     */
    async checkLayer(workspace, typeName) {
      try {
        const url = `${this.baseUrl}/wfs?service=WFS&request=GetCapabilities&version=2.0.0`
        const response = await this.fetchWithTimeout(url)
        
        if (response.ok) {
          const text = await response.text()
          // 检查图层是否在capabilities中
          const layerName = `${workspace}:${typeName}`
          return text.includes(layerName)
        }
        
        return false
      } catch (error) {
        console.warn('⚠️ 检查图层失败:', error.message)
        return false
      }
    }
  
    /**
     * GeoServer 操作包装器 - 自动降级
     */
    async withFallback(operation, fallback = null) {
      try {
        return await operation()
      } catch (error) {
        console.error('GeoServer 操作失败:', error)
        
        if (fallback) {
          console.log('执行降级操作...')
          return await fallback()
        }
        
        throw error
      }
    }
  }
  
  // 导出单例
  export default new GeoServerService()
  