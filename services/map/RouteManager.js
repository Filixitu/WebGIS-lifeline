/**
 * OpenLayers 路径规划管理器
 * 负责路径规划、路线渲染和导航功能
 */

import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Feature } from 'ol'
import { LineString, Point } from 'ol/geom'
import { Style, Stroke, Icon, Circle, Fill } from 'ol/style'
import { fromLonLat } from 'ol/proj'

class RouteManager {
  constructor(map) {
    this.map = map
    this.routeLayer = null
    this.routeMarkerLayer = null
    this.currentRoute = null
    this.routeServices = this.initRouteServices()
    this.initLayers()
  }

  /**
   * 初始化路径规划服务配置
   */
  initRouteServices() {
    return {
      osrm: {
        name: 'OSRM (Open Source Routing Machine)',
        baseUrl: 'https://router.project-osrm.org/route/v1',
        profiles: {
          driving: 'driving',
          walking: 'foot',
          cycling: 'bicycle'
        }
      },
      graphhopper: {
        name: 'GraphHopper',
        baseUrl: 'https://graphhopper.com/api/1/route',
        profiles: {
          driving: 'car',
          walking: 'foot',
          cycling: 'bike'
        },
        // 需要API Key
        apiKey: 'YOUR_GRAPHHOPPER_API_KEY'
      },
      openroute: {
        name: 'OpenRouteService',
        baseUrl: 'https://api.openrouteservice.org/v2/directions',
        profiles: {
          driving: 'driving-car',
          walking: 'foot-walking',
          cycling: 'cycling-regular'
        },
        // 需要API Key
        apiKey: 'YOUR_OPENROUTE_API_KEY'
      }
    }
  }

  /**
   * 初始化路径图层
   */
  initLayers() {
    // 路径线图层
    this.routeLayer = new VectorLayer({
      name: 'route',
      source: new VectorSource(),
      zIndex: 500
    })
    
    // 路径标记图层（起点、终点）
    this.routeMarkerLayer = new VectorLayer({
      name: 'routeMarkers',
      source: new VectorSource(),
      zIndex: 600
    })

    this.map.addLayer(this.routeLayer)
    this.map.addLayer(this.routeMarkerLayer)
  }

  /**
   * 规划路径
   * @param {Object} from - 起点坐标 {lng, lat}
   * @param {Object} to - 终点坐标 {lng, lat}
   * @param {Object} options - 配置选项
   * @returns {Promise<Object>} 路径信息
   */
  async planRoute(from, to, options = {}) {
    const {
      mode = 'driving',
      service = 'osrm',
      alternatives = false,
      avoidTolls = false,
      avoidHighways = false
    } = options

    console.log(`🗺️ 开始路径规划: ${from.lng},${from.lat} -> ${to.lng},${to.lat}`)

    try {
      let routeData
      
      switch (service) {
        case 'osrm':
          routeData = await this.planRouteWithOSRM(from, to, mode, alternatives)
          break
        case 'graphhopper':
          routeData = await this.planRouteWithGraphHopper(from, to, mode, options)
          break
        case 'openroute':
          routeData = await this.planRouteWithOpenRoute(from, to, mode, options)
          break
        default:
          throw new Error(`不支持的路径规划服务: ${service}`)
      }

      // 渲染路径
      this.renderRoute(routeData, from, to)
      
      // 保存当前路径
      this.currentRoute = {
        ...routeData,
        from,
        to,
        mode,
        service
      }

      console.log('✅ 路径规划完成')
      return routeData

    } catch (error) {
      console.error('❌ 路径规划失败:', error)
      throw error
    }
  }

  /**
   * 使用 OSRM 服务规划路径
   * @param {Object} from - 起点
   * @param {Object} to - 终点
   * @param {string} mode - 交通方式
   * @param {boolean} alternatives - 是否获取备选路径
   * @returns {Promise<Object>} 路径数据
   */
  async planRouteWithOSRM(from, to, mode, alternatives) {
    const service = this.routeServices.osrm
    const profile = service.profiles[mode] || 'driving'
    
    const url = `${service.baseUrl}/${profile}/${from.lng},${from.lat};${to.lng},${to.lat}` +
                `?overview=full&geometries=geojson&alternatives=${alternatives ? 'true' : 'false'}&steps=true`

    const response = await fetch(url)
    const data = await response.json()

    if (data.code !== 'Ok') {
      throw new Error(data.message || '路径规划失败')
    }

    const route = data.routes[0]
    
    return {
      paths: route.geometry.coordinates.map(coord => ({ lng: coord[0], lat: coord[1] })),
      distance: route.distance,
      duration: route.duration,
      steps: route.legs[0].steps.map(step => ({
        instruction: step.maneuver.type,
        distance: step.distance,
        duration: step.duration,
        geometry: step.geometry.coordinates.map(coord => ({ lng: coord[0], lat: coord[1] }))
      })),
      alternatives: data.routes.slice(1).map(alt => ({
        paths: alt.geometry.coordinates.map(coord => ({ lng: coord[0], lat: coord[1] })),
        distance: alt.distance,
        duration: alt.duration
      }))
    }
  }

  /**
   * 使用 GraphHopper 服务规划路径
   * @param {Object} from - 起点
   * @param {Object} to - 终点
   * @param {string} mode - 交通方式
   * @param {Object} options - 选项
   * @returns {Promise<Object>} 路径数据
   */
  async planRouteWithGraphHopper(from, to, mode, options) {
    const service = this.routeServices.graphhopper
    const profile = service.profiles[mode] || 'car'

    const params = new URLSearchParams({
      point: `${from.lat},${from.lng}`,
      point: `${to.lat},${to.lng}`,
      vehicle: profile,
      key: service.apiKey,
      points_encoded: false,
      type: 'json'
    })

    if (options.avoidTolls) params.append('ch.disable', true)
    if (options.avoidHighways) params.append('block_area', 'highway')

    const url = `${service.baseUrl}?${params.toString()}`
    const response = await fetch(url)
    const data = await response.json()

    if (data.info?.errors?.length > 0) {
      throw new Error(data.info.errors[0].message)
    }

    const path = data.paths[0]
    
    return {
      paths: path.points.coordinates.map(coord => ({ lng: coord[0], lat: coord[1] })),
      distance: path.distance,
      duration: path.time / 1000, // 转换为秒
      steps: path.instructions?.map(inst => ({
        instruction: inst.text,
        distance: inst.distance,
        duration: inst.time / 1000
      })) || []
    }
  }

  /**
   * 使用 OpenRouteService 规划路径
   * @param {Object} from - 起点
   * @param {Object} to - 终点
   * @param {string} mode - 交通方式
   * @param {Object} options - 选项
   * @returns {Promise<Object>} 路径数据
   */
  async planRouteWithOpenRoute(from, to, mode, options) {
    const service = this.routeServices.openroute
    const profile = service.profiles[mode] || 'driving-car'

    const requestBody = {
      coordinates: [[from.lng, from.lat], [to.lng, to.lat]],
      format: 'geojson',
      instructions: true
    }

    if (options.avoidTolls || options.avoidHighways) {
      requestBody.options = {
        avoid_features: []
      }
      if (options.avoidTolls) requestBody.options.avoid_features.push('tollways')
      if (options.avoidHighways) requestBody.options.avoid_features.push('highways')
    }

    const response = await fetch(`${service.baseUrl}/${profile}/geojson`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': service.apiKey
      },
      body: JSON.stringify(requestBody)
    })

    const data = await response.json()

    if (data.error) {
      throw new Error(data.error.message)
    }

    const route = data.features[0]
    const properties = route.properties

    return {
      paths: route.geometry.coordinates.map(coord => ({ lng: coord[0], lat: coord[1] })),
      distance: properties.segments[0].distance,
      duration: properties.segments[0].duration,
      steps: properties.segments[0].steps?.map(step => ({
        instruction: step.instruction,
        distance: step.distance,
        duration: step.duration
      })) || []
    }
  }

  /**
   * 渲染路径到地图
   * @param {Object} routeData - 路径数据
   * @param {Object} from - 起点
   * @param {Object} to - 终点
   */
  renderRoute(routeData, from, to) {
    // 清除旧路径
    this.clearRoute()

    // 渲染主路径
    this.renderMainRoute(routeData.paths)
    
    // 渲染备选路径
    if (routeData.alternatives && routeData.alternatives.length > 0) {
      routeData.alternatives.forEach((alt, index) => {
        this.renderAlternativeRoute(alt.paths, index)
      })
    }

    // 添加起点和终点标记
    this.addRouteMarkers(from, to)

    // 调整地图视野
    this.fitRouteView(routeData.paths)
  }

  /**
   * 渲染主路径
   * @param {Array} paths - 路径坐标数组
   */
  renderMainRoute(paths) {
    const coordinates = paths.map(point => fromLonLat([point.lng, point.lat]))
    
    const routeFeature = new Feature({
      geometry: new LineString(coordinates),
      type: 'mainRoute'
    })

    routeFeature.setStyle(new Style({
      stroke: new Stroke({
        color: '#1890FF',
        width: 6,
        lineCap: 'round',
        lineJoin: 'round'
      })
    }))

    this.routeLayer.getSource().addFeature(routeFeature)
  }

  /**
   * 渲染备选路径
   * @param {Array} paths - 路径坐标数组
   * @param {number} index - 路径索引
   */
  renderAlternativeRoute(paths, index) {
    const coordinates = paths.map(point => fromLonLat([point.lng, point.lat]))
    
    const routeFeature = new Feature({
      geometry: new LineString(coordinates),
      type: 'alternativeRoute',
      index: index
    })

    routeFeature.setStyle(new Style({
      stroke: new Stroke({
        color: '#BFBFBF',
        width: 4,
        lineCap: 'round',
        lineJoin: 'round',
        lineDash: [5, 5]
      })
    }))

    this.routeLayer.getSource().addFeature(routeFeature)
  }

  /**
   * 添加起点和终点标记
   * @param {Object} from - 起点
   * @param {Object} to - 终点
   */
  addRouteMarkers(from, to) {
    // 起点标记
    const startFeature = new Feature({
      geometry: new Point(fromLonLat([from.lng, from.lat])),
      type: 'routeStart'
    })

    startFeature.setStyle(new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: '#52C41A' }),
        stroke: new Stroke({ color: '#FFFFFF', width: 2 })
      })
    }))

    // 终点标记
    const endFeature = new Feature({
      geometry: new Point(fromLonLat([to.lng, to.lat])),
      type: 'routeEnd'
    })

    endFeature.setStyle(new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: '#FF4D4F' }),
        stroke: new Stroke({ color: '#FFFFFF', width: 2 })
      })
    }))

    const source = this.routeMarkerLayer.getSource()
    source.addFeature(startFeature)
    source.addFeature(endFeature)
  }

  /**
   * 调整地图视野以适应路径
   * @param {Array} paths - 路径坐标数组
   */
  fitRouteView(paths) {
    if (paths.length === 0) return

    const coordinates = paths.map(point => fromLonLat([point.lng, point.lat]))
    const geometry = new LineString(coordinates)
    const extent = geometry.getExtent()

    this.map.getView().fit(extent, {
      padding: [50, 50, 50, 50],
      duration: 1000,
      maxZoom: 16
    })
  }

  /**
   * 清除当前路径
   */
  clearRoute() {
    this.routeLayer.getSource().clear()
    this.routeMarkerLayer.getSource().clear()
    this.currentRoute = null
    console.log('✅ 路径已清除')
  }

  /**
   * 获取当前路径信息
   * @returns {Object|null} 路径信息
   */
  getCurrentRoute() {
    return this.currentRoute
  }

  /**
   * 格式化距离显示
   * @param {number} distance - 距离（米）
   * @returns {string} 格式化的距离
   */
  formatDistance(distance) {
    if (distance < 1000) {
      return `${Math.round(distance)}米`
    } else {
      const km = distance / 1000
      return `${km.toFixed(1)}公里`
    }
  }

  /**
   * 格式化时间显示
   * @param {number} duration - 时长（秒）
   * @returns {string} 格式化的时间
   */
  formatDuration(duration) {
    const minutes = Math.round(duration / 60)
    
    if (minutes < 60) {
      return `${minutes}分钟`
    } else {
      const hours = Math.floor(minutes / 60)
      const remainingMinutes = minutes % 60
      return `${hours}小时${remainingMinutes}分钟`
    }
  }

  /**
   * 切换路径显示/隐藏
   * @param {boolean} visible - 是否显示
   */
  setRouteVisible(visible) {
    this.routeLayer.setVisible(visible)
    this.routeMarkerLayer.setVisible(visible)
  }

  /**
   * 高亮指定的备选路径
   * @param {number} index - 路径索引
   */
  highlightAlternativeRoute(index) {
    const source = this.routeLayer.getSource()
    const features = source.getFeatures()

    features.forEach(feature => {
      if (feature.get('type') === 'alternativeRoute') {
        if (feature.get('index') === index) {
          // 高亮选中的路径
          feature.setStyle(new Style({
            stroke: new Stroke({
              color: '#722ED1',
              width: 5,
              lineCap: 'round',
              lineJoin: 'round'
            })
          }))
        } else {
          // 恢复其他路径的普通样式
          feature.setStyle(new Style({
            stroke: new Stroke({
              color: '#BFBFBF',
              width: 4,
              lineCap: 'round',
              lineJoin: 'round',
              lineDash: [5, 5]
            })
          }))
        }
      }
    })
  }

  /**
   * 获取可用的路径规划服务
   * @returns {Array} 服务列表
   */
  getAvailableServices() {
    return Object.keys(this.routeServices).map(key => ({
      key,
      name: this.routeServices[key].name,
      profiles: Object.keys(this.routeServices[key].profiles)
    }))
  }

  /**
   * 销毁路径管理器
   */
  destroy() {
    this.clearRoute()
    
    if (this.routeLayer) {
      this.map.removeLayer(this.routeLayer)
    }
    
    if (this.routeMarkerLayer) {
      this.map.removeLayer(this.routeMarkerLayer)
    }
    
    console.log('✅ 路径管理器已销毁')
  }
}

export default RouteManager
