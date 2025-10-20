/**
 * OpenLayers 标记管理器
 * 负责各种标记的创建、管理和样式控制
 */

import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Feature } from 'ol'
import { Point } from 'ol/geom'
import { Style, Icon, Text, Fill, Stroke, Circle } from 'ol/style'
import { fromLonLat } from 'ol/proj'

class MarkerManager {
  constructor(map) {
    this.map = map
    this.layers = new Map()
    this.features = new Map()
    this.initLayers()
  }

  /**
   * 初始化各种图层
   */
  initLayers() {
    // 用户位置图层
    this.layers.set('userLocation', this.createLayer('userLocation', 1000))
    
    // 避险点图层
    this.layers.set('shelters', this.createLayer('shelters', 800))
    
    // 搜索结果图层
    this.layers.set('searchResults', this.createLayer('searchResults', 900))
    
    // 预警点图层
    this.layers.set('alerts', this.createLayer('alerts', 850))

    // 添加所有图层到地图
    this.layers.forEach(layer => {
      this.map.addLayer(layer)
    })
  }

  /**
   * 创建矢量图层
   * @param {string} name - 图层名称
   * @param {number} zIndex - 图层层级
   * @returns {VectorLayer} 矢量图层
   */
  createLayer(name, zIndex = 100) {
    const source = new VectorSource()
    const layer = new VectorLayer({
      name: name,
      source: source,
      zIndex: zIndex
    })
    return layer
  }

  /**
   * 添加用户位置标记
   * @param {Array} coordinates - 坐标 [lng, lat]
   * @param {Object} options - 配置选项
   */
  addUserLocationMarker(coordinates, options = {}) {
    const {
      accuracy = null,
      showAccuracy = true,
      animate = true
    } = options

    const layer = this.layers.get('userLocation')
    const source = layer.getSource()
    
    // 清除旧标记
    source.clear()

    // 创建位置标记
    const locationFeature = new Feature({
      geometry: new Point(fromLonLat(coordinates)),
      type: 'userLocation'
    })

    // 位置标记样式
    locationFeature.setStyle(new Style({
      image: new Circle({
        radius: 8,
        fill: new Fill({ color: '#007AFF' }),
        stroke: new Stroke({ color: '#FFFFFF', width: 3 })
      })
    }))

    source.addFeature(locationFeature)

    // 如果有精度信息，添加精度圆圈
    if (accuracy && showAccuracy && accuracy > 0) {
      const accuracyFeature = new Feature({
        geometry: new Point(fromLonLat(coordinates)),
        type: 'userLocationAccuracy'
      })

      accuracyFeature.setStyle(new Style({
        image: new Circle({
          radius: accuracy / Math.cos(coordinates[1] * Math.PI / 180) / this.map.getView().getResolution(),
          fill: new Fill({ color: 'rgba(0, 122, 255, 0.1)' }),
          stroke: new Stroke({ color: 'rgba(0, 122, 255, 0.3)', width: 1 })
        })
      }))

      source.addFeature(accuracyFeature)
    }

    // 动画效果
    if (animate) {
      this.animateMarker(locationFeature)
    }

    console.log('✅ 用户位置标记已添加')
  }

  /**
   * 添加避险点标记
   * @param {Array} shelters - 避险点数据数组
   * @param {Object} options - 配置选项
   */
  addShelterMarkers(shelters, options = {}) {
    const {
      showLabels = true,
      clusterDistance = 40,
      enableCluster = false
    } = options

    const layer = this.layers.get('shelters')
    const source = layer.getSource()
    
    // 清除旧标记
    source.clear()

    const features = shelters.map((shelter, index) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat([shelter.location.lng, shelter.location.lat])),
        type: 'shelter',
        data: shelter,
        id: shelter.id || `shelter_${index}`
      })

      // 设置避险点样式
      const style = this.createShelterStyle(shelter, showLabels)
      feature.setStyle(style)

      return feature
    })

    // 如果启用聚合
    if (enableCluster && features.length > 20) {
      this.enableClustering('shelters', clusterDistance)
    }

    source.addFeatures(features)
    
    // 保存特征引用
    features.forEach(feature => {
      this.features.set(feature.get('id'), feature)
    })

    console.log(`✅ 已添加 ${shelters.length} 个避险点标记`)
  }

  /**
   * 创建避险点样式
   * @param {Object} shelter - 避险点数据
   * @param {boolean} showLabel - 是否显示标签
   * @returns {Style} 样式对象
   */
  createShelterStyle(shelter, showLabel = true) {
    const baseStyle = {
      image: new Icon({
        src: this.getShelterIcon(shelter),
        scale: 0.8,
        anchor: [0.5, 1]
      })
    }

    if (showLabel) {
      baseStyle.text = new Text({
        text: shelter.name || '避险点',
        font: '12px Microsoft YaHei, sans-serif',
        fill: new Fill({ color: '#333333' }),
        stroke: new Stroke({ color: '#FFFFFF', width: 2 }),
        offsetY: -35,
        textAlign: 'center',
        maxAngle: 0,
        overflow: true
      })
    }

    return new Style(baseStyle)
  }

  /**
   * 获取避险点图标
   * @param {Object} shelter - 避险点数据
   * @returns {string} 图标路径
   */
  getShelterIcon(shelter) {
    // 根据避险点状态返回不同图标
    const status = shelter.status || 'unknown'
    const iconMap = {
      'open': '/static/icons/shelter-open.png',
      'closed': '/static/icons/shelter-closed.png',
      'full': '/static/icons/shelter-full.png',
      'unknown': '/static/icons/shelter-default.png'
    }
    
    return iconMap[status] || iconMap['unknown']
  }

  /**
   * 添加搜索结果标记
   * @param {Array} results - 搜索结果数组
   */
  addSearchResultMarkers(results) {
    const layer = this.layers.get('searchResults')
    const source = layer.getSource()
    
    // 清除旧标记
    source.clear()

    const features = results.map((result, index) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat([result.location.lng, result.location.lat])),
        type: 'searchResult',
        data: result,
        id: result.id || `search_${index}`
      })

      // 搜索结果样式
      feature.setStyle(new Style({
        image: new Icon({
          src: '/static/icons/search-result.png',
          scale: 0.9,
          anchor: [0.5, 1]
        }),
        text: new Text({
          text: result.title || '',
          font: '12px Microsoft YaHei, sans-serif',
          fill: new Fill({ color: '#FF6B6B' }),
          stroke: new Stroke({ color: '#FFFFFF', width: 2 }),
          offsetY: -30,
          textAlign: 'center'
        })
      }))

      return feature
    })

    source.addFeatures(features)
    
    features.forEach(feature => {
      this.features.set(feature.get('id'), feature)
    })

    console.log(`✅ 已添加 ${results.length} 个搜索结果标记`)
  }

  /**
   * 添加预警标记
   * @param {Array} alerts - 预警数据数组
   */
  addAlertMarkers(alerts) {
    const layer = this.layers.get('alerts')
    const source = layer.getSource()
    
    source.clear()

    const features = alerts.map((alert, index) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat([alert.location.lng, alert.location.lat])),
        type: 'alert',
        data: alert,
        id: alert.id || `alert_${index}`
      })

      // 预警样式（根据风险级别设置不同颜色）
      const riskColor = this.getRiskColor(alert.riskLevel || 'medium')
      
      feature.setStyle(new Style({
        image: new Circle({
          radius: 12,
          fill: new Fill({ color: riskColor }),
          stroke: new Stroke({ color: '#FFFFFF', width: 2 })
        }),
        text: new Text({
          text: '⚠️',
          font: '16px',
          fill: new Fill({ color: '#FFFFFF' })
        })
      }))

      return feature
    })

    source.addFeatures(features)
    
    features.forEach(feature => {
      this.features.set(feature.get('id'), feature)
    })

    console.log(`✅ 已添加 ${alerts.length} 个预警标记`)
  }

  /**
   * 获取风险等级对应颜色
   * @param {string} riskLevel - 风险等级
   * @returns {string} 颜色值
   */
  getRiskColor(riskLevel) {
    const colorMap = {
      'low': '#52C41A',
      'medium': '#FAAD14',
      'high': '#FF4D4F',
      'critical': '#A0161A'
    }
    return colorMap[riskLevel] || colorMap['medium']
  }

  /**
   * 高亮指定标记
   * @param {string} featureId - 特征ID
   * @param {Object} highlightStyle - 高亮样式
   */
  highlightMarker(featureId, highlightStyle = null) {
    const feature = this.features.get(featureId)
    if (!feature) return

    if (!highlightStyle) {
      highlightStyle = new Style({
        image: new Circle({
          radius: 15,
          fill: new Fill({ color: 'rgba(255, 107, 107, 0.3)' }),
          stroke: new Stroke({ color: '#FF6B6B', width: 3 })
        })
      })
    }

    // 保存原始样式
    if (!feature.get('originalStyle')) {
      feature.set('originalStyle', feature.getStyle())
    }

    feature.setStyle([feature.get('originalStyle'), highlightStyle])
  }

  /**
   * 取消高亮
   * @param {string} featureId - 特征ID
   */
  unhighlightMarker(featureId) {
    const feature = this.features.get(featureId)
    if (!feature) return

    const originalStyle = feature.get('originalStyle')
    if (originalStyle) {
      feature.setStyle(originalStyle)
    }
  }

  /**
   * 标记动画效果
   * @param {Feature} feature - 特征对象
   */
  animateMarker(feature) {
    let start = Date.now()
    const duration = 1000

    const animate = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / duration, 1)
      
      // 缩放动画
      const scale = 0.8 + 0.4 * (1 - progress)
      const opacity = 0.3 + 0.7 * progress

      const currentStyle = feature.getStyle()
      if (currentStyle && currentStyle.getImage()) {
        const newStyle = currentStyle.clone()
        newStyle.getImage().setScale(scale)
        newStyle.getImage().setOpacity(opacity)
        feature.setStyle(newStyle)
      }

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    animate()
  }

  /**
   * 启用聚合显示
   * @param {string} layerName - 图层名称
   * @param {number} distance - 聚合距离
   */
  enableClustering(layerName, distance = 40) {
    // 这里可以集成 ol-ext 的聚合功能
    // 需要先安装: npm install ol-ext
    console.log(`启用${layerName}图层聚合显示，距离: ${distance}px`)
  }

  /**
   * 清除指定图层的所有标记
   * @param {string} layerName - 图层名称
   */
  clearLayer(layerName) {
    const layer = this.layers.get(layerName)
    if (layer) {
      layer.getSource().clear()
      
      // 清除相关的特征引用
      this.features.forEach((feature, id) => {
        if (feature.get('type') === layerName.slice(0, -1)) { // 移除复数形式
          this.features.delete(id)
        }
      })
      
      console.log(`✅ 已清除${layerName}图层`)
    }
  }

  /**
   * 清除所有标记
   */
  clearAllMarkers() {
    this.layers.forEach((layer, name) => {
      layer.getSource().clear()
    })
    this.features.clear()
    console.log('✅ 已清除所有标记')
  }

  /**
   * 显示/隐藏图层
   * @param {string} layerName - 图层名称
   * @param {boolean} visible - 是否可见
   */
  setLayerVisible(layerName, visible) {
    const layer = this.layers.get(layerName)
    if (layer) {
      layer.setVisible(visible)
      console.log(`${visible ? '显示' : '隐藏'}${layerName}图层`)
    }
  }

  /**
   * 获取图层可见性
   * @param {string} layerName - 图层名称
   * @returns {boolean} 是否可见
   */
  isLayerVisible(layerName) {
    const layer = this.layers.get(layerName)
    return layer ? layer.getVisible() : false
  }

  /**
   * 根据类型获取特征
   * @param {string} type - 特征类型
   * @returns {Array} 特征数组
   */
  getFeaturesByType(type) {
    const features = []
    this.features.forEach(feature => {
      if (feature.get('type') === type) {
        features.push(feature)
      }
    })
    return features
  }

  /**
   * 获取指定位置附近的特征
   * @param {Array} coordinate - 坐标 [lng, lat]
   * @param {number} radius - 搜索半径（像素）
   * @returns {Array} 特征数组
   */
  getFeaturesNearby(coordinate, radius = 10) {
    const pixel = this.map.getPixelFromCoordinate(fromLonLat(coordinate))
    const features = []
    
    this.map.forEachFeatureAtPixel(pixel, (feature) => {
      features.push(feature)
    }, {
      hitTolerance: radius
    })
    
    return features
  }

  /**
   * 销毁标记管理器
   */
  destroy() {
    // 清除所有图层
    this.layers.forEach(layer => {
      this.map.removeLayer(layer)
    })
    
    this.layers.clear()
    this.features.clear()
    
    console.log('✅ 标记管理器已销毁')
  }
}

export default MarkerManager
