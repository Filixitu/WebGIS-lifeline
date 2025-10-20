/**
 * OpenLayers 地理定位服务
 * 提供定位获取、地址解析等功能
 */

import { transform } from 'ol/proj'

class GeolocationService {
  constructor() {
    this.currentPosition = null
    this.watchId = null
    this.geocodingServices = this.initGeocodingServices()
  }

  /**
   * 初始化地理编码服务配置
   */
  initGeocodingServices() {
    return {
      nominatim: {
        name: 'Nominatim (OpenStreetMap)',
        baseUrl: 'https://nominatim.openstreetmap.org',
        searchUrl: '/search',
        reverseUrl: '/reverse'
      },
      photon: {
        name: 'Photon',
        baseUrl: 'https://photon.komoot.io',
        searchUrl: '/api',
        reverseUrl: '/reverse'
      },
      mapbox: {
        name: 'Mapbox Geocoding',
        baseUrl: 'https://api.mapbox.com/geocoding/v5/mapbox.places',
        apiKey: 'YOUR_MAPBOX_API_KEY'
      }
    }
  }

  /**
   * 获取当前位置
   * @param {Object} options - 定位选项
   * @returns {Promise<Object>} 位置信息
   */
  getCurrentPosition(options = {}) {
    const {
      enableHighAccuracy = true,
      timeout = 10000,
      maximumAge = 60000,
      fallbackToIP = true
    } = options

    return new Promise((resolve, reject) => {
      console.log('🔍 开始获取当前位置...')

      if (!navigator.geolocation) {
        const error = new Error('浏览器不支持地理定位')
        if (fallbackToIP) {
          console.warn('⚠️ 地理定位不支持，尝试IP定位')
          this.getLocationByIP()
            .then(resolve)
            .catch(reject)
        } else {
          reject(error)
        }
        return
      }

      const positionOptions = {
        enableHighAccuracy,
        timeout,
        maximumAge
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const coords = position.coords
            const locationData = {
              latitude: coords.latitude,
              longitude: coords.longitude,
              accuracy: coords.accuracy,
              altitude: coords.altitude,
              altitudeAccuracy: coords.altitudeAccuracy,
              heading: coords.heading,
              speed: coords.speed,
              timestamp: position.timestamp
            }

            // 获取地址信息
            try {
              const addressInfo = await this.reverseGeocode(coords.latitude, coords.longitude)
              locationData.address = addressInfo
            } catch (geoError) {
              console.warn('⚠️ 逆地址解析失败:', geoError)
              locationData.address = {
                display_name: `纬度: ${coords.latitude.toFixed(6)}, 经度: ${coords.longitude.toFixed(6)}`,
                formatted: `纬度: ${coords.latitude.toFixed(6)}, 经度: ${coords.longitude.toFixed(6)}`
              }
            }

            this.currentPosition = locationData
            console.log('✅ 定位成功:', locationData)
            resolve(locationData)

          } catch (error) {
            console.error('❌ 位置处理失败:', error)
            reject(error)
          }
        },
        (error) => {
          console.error('❌ 地理定位失败:', error)
          
          let errorMessage = '定位失败'
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = '用户拒绝定位请求'
              break
            case error.POSITION_UNAVAILABLE:
              errorMessage = '位置信息不可用'
              break
            case error.TIMEOUT:
              errorMessage = '定位请求超时'
              break
          }

          if (fallbackToIP) {
            console.warn('⚠️ GPS定位失败，尝试IP定位')
            this.getLocationByIP()
              .then(resolve)
              .catch(() => reject(new Error(errorMessage)))
          } else {
            reject(new Error(errorMessage))
          }
        },
        positionOptions
      )
    })
  }

  /**
   * 通过IP获取位置（回退方案）
   * @returns {Promise<Object>} 位置信息
   */
  async getLocationByIP() {
    console.log('🌐 尝试IP定位...')
    
    try {
      // 使用多个IP定位服务
      const ipServices = [
        'https://ipapi.co/json/',
        'https://api.ipify.org?format=json',
        'https://httpbin.org/ip'
      ]

      for (const serviceUrl of ipServices) {
        try {
          const response = await fetch(serviceUrl)
          const data = await response.json()
          
          if (data.latitude && data.longitude) {
            const locationData = {
              latitude: parseFloat(data.latitude),
              longitude: parseFloat(data.longitude),
              accuracy: 10000, // IP定位精度较低
              source: 'ip',
              timestamp: Date.now()
            }

            // 获取地址信息
            try {
              const addressInfo = await this.reverseGeocode(locationData.latitude, locationData.longitude)
              locationData.address = addressInfo
            } catch (geoError) {
              console.warn('⚠️ IP定位逆地址解析失败:', geoError)
              locationData.address = {
                display_name: data.city || data.region || '未知位置',
                formatted: `${data.country || ''} ${data.region || ''} ${data.city || ''}`
              }
            }

            this.currentPosition = locationData
            console.log('✅ IP定位成功:', locationData)
            return locationData
          }
        } catch (serviceError) {
          console.warn('⚠️ IP服务请求失败:', serviceUrl, serviceError)
          continue
        }
      }

      throw new Error('所有IP定位服务都失败')

    } catch (error) {
      console.error('❌ IP定位失败:', error)
      throw error
    }
  }

  /**
   * 开始位置监听
   * @param {Function} callback - 位置更新回调
   * @param {Object} options - 监听选项
   * @returns {number} 监听ID
   */
  watchPosition(callback, options = {}) {
    const {
      enableHighAccuracy = true,
      timeout = 10000,
      maximumAge = 30000
    } = options

    if (!navigator.geolocation) {
      throw new Error('浏览器不支持地理定位')
    }

    const positionOptions = {
      enableHighAccuracy,
      timeout,
      maximumAge
    }

    this.watchId = navigator.geolocation.watchPosition(
      async (position) => {
        try {
          const coords = position.coords
          const locationData = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy,
            timestamp: position.timestamp
          }

          // 获取地址信息（可选，避免频繁请求）
          if (this.shouldUpdateAddress(locationData)) {
            try {
              const addressInfo = await this.reverseGeocode(coords.latitude, coords.longitude)
              locationData.address = addressInfo
            } catch (geoError) {
              console.warn('⚠️ 位置监听逆地址解析失败:', geoError)
            }
          }

          this.currentPosition = locationData
          callback(locationData)

        } catch (error) {
          console.error('❌ 位置监听处理失败:', error)
        }
      },
      (error) => {
        console.error('❌ 位置监听失败:', error)
        callback(null, error)
      },
      positionOptions
    )

    console.log('✅ 位置监听已启动，ID:', this.watchId)
    return this.watchId
  }

  /**
   * 停止位置监听
   */
  stopWatching() {
    if (this.watchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId)
      this.watchId = null
      console.log('✅ 位置监听已停止')
    }
  }

  /**
   * 判断是否需要更新地址信息
   * @param {Object} newLocation - 新位置
   * @returns {boolean} 是否需要更新
   */
  shouldUpdateAddress(newLocation) {
    if (!this.currentPosition || !this.currentPosition.address) {
      return true
    }

    // 计算距离，如果移动超过100米则更新地址
    const distance = this.calculateDistance(
      this.currentPosition.latitude,
      this.currentPosition.longitude,
      newLocation.latitude,
      newLocation.longitude
    )

    return distance > 100 // 100米
  }

  /**
   * 逆地址解析
   * @param {number} lat - 纬度
   * @param {number} lng - 经度
   * @param {string} service - 服务提供商
   * @returns {Promise<Object>} 地址信息
   */
  async reverseGeocode(lat, lng, service = 'nominatim') {
    console.log(`🔍 逆地址解析: ${lat}, ${lng}`)
    
    const serviceConfig = this.geocodingServices[service]
    if (!serviceConfig) {
      throw new Error(`不支持的地理编码服务: ${service}`)
    }

    try {
      let url, response, data

      switch (service) {
        case 'nominatim':
          url = `${serviceConfig.baseUrl}${serviceConfig.reverseUrl}?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
          response = await fetch(url)
          data = await response.json()
          
          return {
            display_name: data.display_name,
            formatted: data.display_name,
            country: data.address?.country,
            state: data.address?.state,
            city: data.address?.city || data.address?.town || data.address?.village,
            district: data.address?.suburb || data.address?.district,
            street: data.address?.road,
            house_number: data.address?.house_number,
            postcode: data.address?.postcode,
            raw: data
          }

        case 'photon':
          url = `${serviceConfig.baseUrl}${serviceConfig.reverseUrl}?lat=${lat}&lon=${lng}&limit=1`
          response = await fetch(url)
          data = await response.json()
          
          if (data.features && data.features.length > 0) {
            const feature = data.features[0]
            const props = feature.properties
            
            return {
              display_name: props.name || `${lat}, ${lng}`,
              formatted: props.name || `${lat}, ${lng}`,
              country: props.country,
              state: props.state,
              city: props.city,
              district: props.district,
              street: props.street,
              raw: feature
            }
          }
          throw new Error('未找到地址信息')

        case 'mapbox':
          if (!serviceConfig.apiKey || serviceConfig.apiKey === 'YOUR_MAPBOX_API_KEY') {
            throw new Error('Mapbox API Key 未配置')
          }
          
          url = `${serviceConfig.baseUrl}/${lng},${lat}.json?access_token=${serviceConfig.apiKey}`
          response = await fetch(url)
          data = await response.json()
          
          if (data.features && data.features.length > 0) {
            const feature = data.features[0]
            
            return {
              display_name: feature.place_name,
              formatted: feature.place_name,
              raw: feature
            }
          }
          throw new Error('未找到地址信息')

        default:
          throw new Error(`未实现的服务: ${service}`)
      }

    } catch (error) {
      console.error('❌ 逆地址解析失败:', error)
      throw error
    }
  }

  /**
   * 地址搜索（正向地理编码）
   * @param {string} query - 搜索关键词
   * @param {Object} options - 搜索选项
   * @returns {Promise<Array>} 搜索结果
   */
  async searchAddress(query, options = {}) {
    const {
      service = 'nominatim',
      limit = 5,
      bounds = null,
      countryCode = null
    } = options

    console.log(`🔍 地址搜索: ${query}`)
    
    const serviceConfig = this.geocodingServices[service]
    if (!serviceConfig) {
      throw new Error(`不支持的地理编码服务: ${service}`)
    }

    try {
      let url, response, data

      switch (service) {
        case 'nominatim':
          url = `${serviceConfig.baseUrl}${serviceConfig.searchUrl}?format=json&q=${encodeURIComponent(query)}&limit=${limit}&addressdetails=1`
          
          if (bounds) {
            url += `&viewbox=${bounds.join(',')}&bounded=1`
          }
          
          if (countryCode) {
            url += `&countrycodes=${countryCode}`
          }
          
          response = await fetch(url)
          data = await response.json()
          
          return data.map(item => ({
            id: item.place_id,
            display_name: item.display_name,
            latitude: parseFloat(item.lat),
            longitude: parseFloat(item.lon),
            importance: item.importance,
            address: {
              country: item.address?.country,
              state: item.address?.state,
              city: item.address?.city || item.address?.town || item.address?.village,
              district: item.address?.suburb || item.address?.district,
              street: item.address?.road
            },
            raw: item
          }))

        case 'photon':
          url = `${serviceConfig.baseUrl}${serviceConfig.searchUrl}?q=${encodeURIComponent(query)}&limit=${limit}`
          
          if (bounds) {
            url += `&bbox=${bounds.join(',')}`
          }
          
          response = await fetch(url)
          data = await response.json()
          
          return data.features.map(feature => ({
            id: feature.properties.osm_id,
            display_name: feature.properties.name,
            latitude: feature.geometry.coordinates[1],
            longitude: feature.geometry.coordinates[0],
            address: {
              country: feature.properties.country,
              state: feature.properties.state,
              city: feature.properties.city,
              district: feature.properties.district,
              street: feature.properties.street
            },
            raw: feature
          }))

        default:
          throw new Error(`未实现的服务: ${service}`)
      }

    } catch (error) {
      console.error('❌ 地址搜索失败:', error)
      throw error
    }
  }

  /**
   * 计算两点间距离
   * @param {number} lat1 - 纬度1
   * @param {number} lng1 - 经度1
   * @param {number} lat2 - 纬度2
   * @param {number} lng2 - 经度2
   * @returns {number} 距离（米）
   */
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371000 // 地球半径（米）
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  /**
   * 获取当前位置信息
   * @returns {Object|null} 当前位置
   */
  getCurrentPositionData() {
    return this.currentPosition
  }

  /**
   * 坐标系转换
   * @param {Array} coordinate - 坐标 [lng, lat]
   * @param {string} fromProj - 原坐标系
   * @param {string} toProj - 目标坐标系
   * @returns {Array} 转换后的坐标
   */
  transformCoordinate(coordinate, fromProj = 'EPSG:4326', toProj = 'EPSG:3857') {
    return transform(coordinate, fromProj, toProj)
  }

  /**
   * 获取可用的地理编码服务
   * @returns {Array} 服务列表
   */
  getAvailableGeocodingServices() {
    return Object.keys(this.geocodingServices).map(key => ({
      key,
      name: this.geocodingServices[key].name
    }))
  }

  /**
   * 销毁定位服务
   */
  destroy() {
    this.stopWatching()
    this.currentPosition = null
    console.log('✅ 地理定位服务已销毁')
  }
}

export default GeolocationService
