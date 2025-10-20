/**
 * OpenLayers 地图服务核心类
 * 提供地图初始化、视图控制、图层管理等基础功能
 */

import { Map, View } from 'ol'
import TileLayer from 'ol/layer/Tile'
import { OSM, XYZ } from 'ol/source'
import { fromLonLat, toLonLat, transform } from 'ol/proj'
import { defaults as defaultControls, ScaleLine, FullScreen } from 'ol/control'

class OpenLayersService {
  constructor() {
    this.map = null
    this.view = null
    this.currentTileSource = 'osm'
    this.tileSources = this.initTileSources()
  }

  /**
   * 初始化瓦片数据源配置
   */
  initTileSources() {
    return {
      osm: {
        name: 'OpenStreetMap',
        source: () => new OSM()
      },
      amap: {
        name: '高德地图',
        source: () => new XYZ({
          url: 'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
          attributions: '© 高德地图'
        })
      },
      amap_satellite: {
        name: '高德卫星图',
        source: () => new XYZ({
          url: 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
          attributions: '© 高德地图'
        })
      },
      baidu: {
        name: '百度地图',
        source: () => new XYZ({
          url: 'https://maponline1.bdimg.com/onlinelabel/?qt=tile&x={x}&y={y}&z={z}&styles=pl&udt=20200327&scaler=1',
          attributions: '© 百度地图',
          // 百度地图使用特殊的坐标系，需要自定义投影
          projection: 'BD-MC'
        })
      },
      tiandi: {
        name: '天地图',
        source: () => new XYZ({
          url: 'https://t0.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=您的天地图API_KEY',
          attributions: '© 天地图'
        })
      }
    }
  }

  /**
   * 初始化地图
   * @param {string} target - 地图容器ID
   * @param {Object} options - 配置选项
   */
  initMap(target, options = {}) {
    const {
      center = [116.4074, 39.9042],
      zoom = 12,
      minZoom = 3,
      maxZoom = 18,
      tileSource = 'osm'
    } = options

    // 创建视图
    this.view = new View({
      center: fromLonLat(center),
      zoom: zoom,
      minZoom: minZoom,
      maxZoom: maxZoom,
      projection: 'EPSG:3857' // Web Mercator 投影
    })

    // 创建地图实例
    this.map = new Map({
      target: target,
      layers: [
        new TileLayer({
          name: 'baseLayer',
          source: this.tileSources[tileSource].source()
        })
      ],
      view: this.view,
      controls: defaultControls().extend([
        new ScaleLine({
          units: 'metric',
          bar: true,
          steps: 4,
          text: true,
          minWidth: 140
        }),
        new FullScreen()
      ])
    })

    // 设置当前瓦片源
    this.currentTileSource = tileSource

    // 绑定事件
    this.bindEvents()

    console.log('✅ OpenLayers 地图初始化完成')
    return this.map
  }

  /**
   * 绑定地图事件
   */
  bindEvents() {
    // 地图点击事件
    this.map.on('click', (event) => {
      const coordinate = toLonLat(event.coordinate)
      console.log('地图点击坐标:', coordinate)
      this.onMapClick && this.onMapClick(coordinate, event)
    })

    // 地图移动结束事件
    this.map.on('moveend', () => {
      const center = this.getCenter()
      const zoom = this.getZoom()
      console.log('地图移动结束:', { center, zoom })
      this.onMapMoveEnd && this.onMapMoveEnd({ center, zoom })
    })

    // 缩放变化事件
    this.view.on('change:resolution', () => {
      const zoom = this.getZoom()
      this.onZoomChange && this.onZoomChange(zoom)
    })
  }

  /**
   * 切换瓦片数据源
   * @param {string} sourceType - 数据源类型
   */
  switchTileSource(sourceType) {
    if (!this.tileSources[sourceType]) {
      console.warn('不支持的瓦片源:', sourceType)
      return false
    }

    const baseLayer = this.map.getLayers().getArray().find(layer => 
      layer.get('name') === 'baseLayer'
    )

    if (baseLayer) {
      baseLayer.setSource(this.tileSources[sourceType].source())
      this.currentTileSource = sourceType
      console.log('✅ 切换瓦片源至:', this.tileSources[sourceType].name)
      return true
    }

    return false
  }

  /**
   * 获取可用的瓦片源列表
   */
  getAvailableTileSources() {
    return Object.keys(this.tileSources).map(key => ({
      key,
      name: this.tileSources[key].name
    }))
  }

  /**
   * 设置地图中心点
   * @param {Array} coordinates - 经纬度坐标 [lng, lat]
   * @param {number} zoom - 缩放级别（可选）
   */
  setCenter(coordinates, zoom = null) {
    const center = fromLonLat(coordinates)
    this.view.setCenter(center)
    
    if (zoom !== null) {
      this.view.setZoom(zoom)
    }
  }

  /**
   * 平滑移动到指定位置
   * @param {Array} coordinates - 经纬度坐标 [lng, lat]
   * @param {number} zoom - 缩放级别（可选）
   * @param {number} duration - 动画持续时间（毫秒）
   */
  flyTo(coordinates, zoom = null, duration = 1000) {
    const center = fromLonLat(coordinates)
    
    this.view.animate(
      {
        center: center,
        zoom: zoom || this.view.getZoom(),
        duration: duration
      }
    )
  }

  /**
   * 获取当前地图中心点
   * @returns {Array} 经纬度坐标 [lng, lat]
   */
  getCenter() {
    return toLonLat(this.view.getCenter())
  }

  /**
   * 设置缩放级别
   * @param {number} zoom - 缩放级别
   */
  setZoom(zoom) {
    this.view.setZoom(zoom)
  }

  /**
   * 获取当前缩放级别
   * @returns {number} 缩放级别
   */
  getZoom() {
    return Math.round(this.view.getZoom())
  }

  /**
   * 设置地图可视范围
   * @param {Array} extent - 范围 [minLng, minLat, maxLng, maxLat]
   * @param {Object} options - 选项
   */
  fitBounds(extent, options = {}) {
    const { padding = [20, 20, 20, 20], duration = 1000, maxZoom = 18 } = options
    
    // 转换坐标系
    const transformedExtent = [
      ...transform([extent[0], extent[1]], 'EPSG:4326', 'EPSG:3857'),
      ...transform([extent[2], extent[3]], 'EPSG:4326', 'EPSG:3857')
    ]

    this.view.fit(transformedExtent, {
      padding,
      duration,
      maxZoom
    })
  }

  /**
   * 获取当前地图边界
   * @returns {Array} 边界 [minLng, minLat, maxLng, maxLat]
   */
  getBounds() {
    const extent = this.view.calculateExtent(this.map.getSize())
    const bottomLeft = toLonLat([extent[0], extent[1]])
    const topRight = toLonLat([extent[2], extent[3]])
    
    return [bottomLeft[0], bottomLeft[1], topRight[0], topRight[1]]
  }

  /**
   * 添加自定义控件
   * @param {ol.control.Control} control - OpenLayers 控件
   */
  addControl(control) {
    this.map.addControl(control)
  }

  /**
   * 移除控件
   * @param {ol.control.Control} control - OpenLayers 控件
   */
  removeControl(control) {
    this.map.removeControl(control)
  }

  /**
   * 设置事件监听器
   * @param {string} eventType - 事件类型
   * @param {Function} callback - 回调函数
   */
  on(eventType, callback) {
    switch (eventType) {
      case 'click':
        this.onMapClick = callback
        break
      case 'moveend':
        this.onMapMoveEnd = callback
        break
      case 'zoomchange':
        this.onZoomChange = callback
        break
      default:
        this.map.on(eventType, callback)
    }
  }

  /**
   * 移除事件监听器
   * @param {string} eventType - 事件类型
   * @param {Function} callback - 回调函数
   */
  off(eventType, callback) {
    this.map.un(eventType, callback)
  }

  /**
   * 获取地图实例
   * @returns {ol.Map} OpenLayers 地图实例
   */
  getMap() {
    return this.map
  }

  /**
   * 销毁地图实例
   */
  destroy() {
    if (this.map) {
      this.map.dispose()
      this.map = null
      this.view = null
      console.log('✅ OpenLayers 地图已销毁')
    }
  }

  /**
   * 屏幕坐标转地理坐标
   * @param {Array} pixel - 屏幕坐标 [x, y]
   * @returns {Array} 地理坐标 [lng, lat]
   */
  pixelToCoordinate(pixel) {
    const coordinate = this.map.getCoordinateFromPixel(pixel)
    return toLonLat(coordinate)
  }

  /**
   * 地理坐标转屏幕坐标
   * @param {Array} coordinate - 地理坐标 [lng, lat]
   * @returns {Array} 屏幕坐标 [x, y]
   */
  coordinateToPixel(coordinate) {
    const pixel = this.map.getPixelFromCoordinate(fromLonLat(coordinate))
    return pixel
  }

  /**
   * 更新地图尺寸（容器大小变化时调用）
   */
  updateSize() {
    this.map.updateSize()
  }

  /**
   * 获取地图当前状态
   * @returns {Object} 地图状态信息
   */
  getMapState() {
    return {
      center: this.getCenter(),
      zoom: this.getZoom(),
      bounds: this.getBounds(),
      tileSource: this.currentTileSource,
      projection: this.view.getProjection().getCode()
    }
  }
}

export default OpenLayersService
