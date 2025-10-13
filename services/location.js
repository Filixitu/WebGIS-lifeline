// 腾讯地图定位与附近避险点查询服务（uni-app）
// 说明：统一封装设备定位 + IP 定位兜底，以及"避难场所"附近检索（10KM内，分页）
// 优化：添加缓存、节流、请求延迟和智能重试机制

import { searchPlaces } from './qqmap.js'

// ========== 缓存管理 ==========
const shelterCache = {
  data: null,         // 缓存的避险点数据
  position: null,     // 缓存时的位置
  timestamp: 0,       // 缓存时间戳
  ttl: 5 * 60 * 1000  // 缓存有效期：5分钟
}

// 检查缓存是否有效
function isCacheValid(lat, lng) {
  if (!shelterCache.data || !shelterCache.position) return false
  
  // 检查时间是否过期
  const now = Date.now()
  if (now - shelterCache.timestamp > shelterCache.ttl) {
    console.log('🔄 缓存已过期')
    return false
  }
  
  // 检查位置变化（超过500米则认为位置变化较大，需要重新查询）
  const distance = getDistanceMeters(
    shelterCache.position.lat,
    shelterCache.position.lng,
    lat,
    lng
  )
  
  if (distance > 500) {
    console.log(`🔄 位置变化${distance}米，超过阈值`)
    return false
  }
  
  console.log('✅ 使用缓存数据')
  return true
}

// 保存缓存
function saveCache(data, lat, lng) {
  shelterCache.data = data
  shelterCache.position = { lat, lng }
  shelterCache.timestamp = Date.now()
  console.log(`💾 缓存已保存，共${data.length}条数据`)
}

// 清除缓存
export function clearShelterCache() {
  shelterCache.data = null
  shelterCache.position = null
  shelterCache.timestamp = 0
  console.log('🗑️ 缓存已清除')
}

// ========== 请求节流 ==========
let lastRequestTime = 0
const MIN_REQUEST_INTERVAL = 2000 // 最小请求间隔：2秒

function checkThrottle() {
  const now = Date.now()
  const elapsed = now - lastRequestTime
  
  if (elapsed < MIN_REQUEST_INTERVAL) {
    const waitTime = Math.ceil((MIN_REQUEST_INTERVAL - elapsed) / 1000)
    throw new Error(`请求过于频繁，请${waitTime}秒后再试`)
  }
  
  lastRequestTime = now
}

// ========== 工具函数：延迟 ==========
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// #ifdef MP-WEIXIN
const QQMAP_BASE = 'https://apis.map.qq.com/ws'
// #endif
// #ifndef MP-WEIXIN
const QQMAP_BASE = '/api/qq-map/ws'
// #endif
const QQMAP_KEY = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'

function request(url, data = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${QQMAP_BASE}${url}`,
      method: 'GET',
      data: { key: QQMAP_KEY, ...data },
      timeout: 10000,
      success: (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`))
          return
        }
        const body = res.data
        if (body.status !== 0) {
          reject(new Error(body.message || `QQMap Error: ${body.status}`))
          return
        }
        resolve(body)
      },
      fail: (err) => reject(err)
    })
  })
}

// 逆地址解析
async function reverseGeocode(lat, lng) {
  const body = await request('/geocoder/v1/', {
    location: `${lat},${lng}`,
    get_poi: 1,
    poi_options: 'radius=1000;policy=2;orderby=_distance'
  })
  const result = body.result || {}
  let detailedAddress = ''
  let formattedAddress = ''

  if (result.formatted_addresses?.recommend) {
    formattedAddress = result.formatted_addresses.recommend
    detailedAddress = formattedAddress
  } else if (result.address) {
    detailedAddress = result.address
    formattedAddress = result.address
  }
  if (result.address_component) {
    const a = result.address_component
    const full = `${a.province}${a.city}${a.district || ''}${a.street || ''}${a.street_number || ''}`
    if (!detailedAddress || detailedAddress.length < full.length) detailedAddress = full
  }

  let nearbyPOI = ''
  if (Array.isArray(result.pois) && result.pois.length) {
    const p = result.pois[0]
    nearbyPOI = `附近：${p.title}(${p._distance}m)`
  }
  let reference = ''
  const ref = result.address_reference || {}
  reference = ref.landmark_l1?.title || ref.famous_area?.title || ref.business_area?.title || ''

  return {
    address: detailedAddress || `经度: ${lng.toFixed(6)}, 纬度: ${lat.toFixed(6)}`,
    formattedAddress,
    nearbyPOI,
    reference,
    addressComponent: result.address_component,
    pois: result.pois || []
  }
}

// IP 定位
async function locateByIP() {
  const body = await request('/location/v1/ip')
  const loc = body.result?.location
  if (!loc || typeof loc.lat !== 'number' || typeof loc.lng !== 'number') {
    throw new Error('IP定位返回无效坐标')
  }
  const geoInfo = await reverseGeocode(loc.lat, loc.lng).catch(() => null)
  return { position: { lat: loc.lat, lng: loc.lng }, geoInfo }
}

// 设备定位
function getDeviceLocationOnce(config) {
  return new Promise((resolve, reject) => {
    uni.getLocation({
      ...config,
      success: (res) => resolve(res),
      fail: (err) => reject(err)
    })
  })
}

export async function locateWithFallback() {
  const configs = [
    { type: 'wgs84' },
    { type: 'gcj02' },
    { type: 'wgs84', geocode: false }
  ]
  for (let i = 0; i < configs.length; i++) {
    try {
      const res = await getDeviceLocationOnce(configs[i])
      const lat = res.latitude
      const lng = res.longitude
      const geoInfo = await reverseGeocode(lat, lng).catch(() => null)
      return { position: { lat, lng }, geoInfo }
    } catch (e) {
      // try next
    }
  }
  // fallback IP
  return await locateByIP()
}

// 计算距离（米）
function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

// ========== 智能重试机制 ==========
// 带指数退避的请求重试
async function requestWithRetry(requestFn, maxRetries = 3) {
  let lastError = null
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await requestFn()
    } catch (error) {
      lastError = error
      const errorMsg = error.message || String(error)
      
      // 检查是否是限流错误
      const isRateLimit = errorMsg.includes('请求量已达到上限') || 
                         errorMsg.includes('QQMap Error: 122') ||
                         errorMsg.includes('配额')
      
      if (isRateLimit && attempt < maxRetries - 1) {
        // 指数退避：第1次等1秒，第2次等2秒，第3次等4秒
        const waitTime = Math.pow(2, attempt) * 1000
        console.log(`⚠️ 遇到限流，${waitTime/1000}秒后重试（第${attempt + 1}次）`)
        await sleep(waitTime)
        continue
      }
      
      // 如果不是限流错误，或已达到最大重试次数，则抛出错误
      throw error
    }
  }
  
  throw lastError
}

// 查询附近"避难场所"并返回带距离的结果（已优化：缓存 + 节流 + 延迟 + 重试）
export async function queryNearbyShelters({ lat, lng, radius = 10000, forceRefresh = false }) {
  // 1. 检查缓存（除非强制刷新）
  if (!forceRefresh && isCacheValid(lat, lng)) {
    return shelterCache.data
  }
  
  // 2. 检查节流
  try {
    checkThrottle()
  } catch (error) {
    // 如果被节流但有缓存，返回缓存数据
    if (shelterCache.data && shelterCache.data.length > 0) {
      console.log('⚠️ 请求被节流，返回缓存数据')
      return shelterCache.data
    }
    throw error
  }
  
  // 3. 执行查询（带智能重试）
  const all = []
  const PAGE_SIZE = 20
  let pageIndex = 1
  
  while (true) {
    try {
      // 使用带重试的请求
      const result = await requestWithRetry(async () => {
        return await searchPlaces({
          keyword: '避难场所',
          location: { lat, lng },
          radius,
          pageSize: PAGE_SIZE,
          pageIndex
        })
      })
      
      const { data } = result
      
      if (Array.isArray(data) && data.length) {
        all.push(...data)
      }
      
      // 结束条件
      if (!data || data.length < PAGE_SIZE) break
      if (pageIndex >= 5) break
      
      // 分页请求之间添加延迟，降低QPS
      if (data.length === PAGE_SIZE) {
        console.log(`⏱️ 第${pageIndex}页查询完成，等待600ms后继续...`)
        await sleep(600) // 每页之间间隔600ms
      }
      
      pageIndex += 1
    } catch (error) {
      console.error(`❌ 第${pageIndex}页查询失败:`, error.message)
      
      // 如果已经有部分数据，继续使用；否则抛出错误
      if (all.length > 0) {
        console.log(`⚠️ 已获取${all.length}条数据，停止继续查询`)
        break
      }
      
      // 如果有缓存数据，返回缓存
      if (shelterCache.data && shelterCache.data.length > 0) {
        console.log('⚠️ 查询失败，返回缓存数据')
        return shelterCache.data
      }
      
      throw error
    }
  }
  
  // 4. 数据处理和排序
  const enriched = all
    .filter(item => (item.title || '').includes('避难场所'))
    .map((item) => {
      const d = getDistanceMeters(lat, lng, item.location?.lat, item.location?.lng)
      return { ...item, distanceMeters: d }
    })
    .filter(item => item.distanceMeters <= radius)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
  
  // 5. 保存缓存
  if (enriched.length > 0) {
    saveCache(enriched, lat, lng)
  }
  
  return enriched
}

export default { locateWithFallback, queryNearbyShelters }