// 腾讯地图 WebService API 封装（uni-app）

// 小程序端直连腾讯地图正式域名；H5 走本地代理以避免 CORS
// #ifdef MP-WEIXIN
const BASE = 'https://apis.map.qq.com/ws'
// #endif
// #ifndef MP-WEIXIN
const BASE = '/api/qq-map/ws'
// #endif
const KEY = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'

function request(url, data = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE}${url}`,
      method: 'GET',
      data: { key: KEY, ...data },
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

// 地点搜索：boundary=nearby(lat,lng,radius) | region(city) | rectangle
export function searchPlaces({ keyword, location, radius = 5000, pageSize = 20, pageIndex = 1, region = '' }) {
  if (!keyword || !keyword.trim()) {
    return Promise.resolve({ count: 0, data: [] })
  }
  const params = { keyword: keyword.trim(), page_size: pageSize, page_index: pageIndex }
  if (location && typeof location.lat === 'number' && typeof location.lng === 'number') {
    params.boundary = `nearby(${location.lat},${location.lng},${radius})`
  } else if (region) {
    params.region = region
  }

  return request('/place/v1/search', params).then((body) => {
    console.log('🔍 腾讯地图搜索API原始响应:', body)
    
    const data = (body.data || []).map((item, idx) => {
      // 确保location对象格式正确
      let location = null
      if (item.location && typeof item.location === 'object') {
        if (typeof item.location.lat === 'number' && typeof item.location.lng === 'number') {
          location = { lat: item.location.lat, lng: item.location.lng }
        } else if (typeof item.location.lat === 'string' && typeof item.location.lng === 'string') {
          // 尝试转换字符串坐标为数字
          const lat = parseFloat(item.location.lat)
          const lng = parseFloat(item.location.lng)
          if (!isNaN(lat) && !isNaN(lng)) {
            location = { lat, lng }
          }
        }
      }
      
      const processedItem = {
        id: item.id || `${Date.now()}-${idx}`,
        title: item.title,
        address: item.address,
        category: item.category,
        location: location,
        _raw: item
      }
      
      console.log('📍 处理后的地点数据:', processedItem)
      return processedItem
    }).filter(item => item.location !== null) // 过滤掉没有有效坐标的地点
    
    return { count: body.count || data.length, data }
  })
}

// 关键词建议（可选）
export function suggestPlaces({ keyword, region = '', location = null }) {
  if (!keyword || !keyword.trim()) {
    return Promise.resolve([])
  }
  const params = { keyword: keyword.trim() }
  if (region) params.region = region
  
  // 添加位置参数以获取更准确的建议
  if (location && typeof location.lat === 'number' && typeof location.lng === 'number') {
    params.location = `${location.lat},${location.lng}`
  }
  
  return request('/place/v1/suggestion', params).then((body) => {
    console.log('💡 搜索建议API原始响应:', body)
    
    // 处理建议数据，确保包含坐标信息
    const suggestions = (body.data || []).map((item, idx) => {
      let location = null
      
      // 尝试提取坐标信息
      if (item.location && typeof item.location === 'object') {
        if (typeof item.location.lat === 'number' && typeof item.location.lng === 'number') {
          location = { lat: item.location.lat, lng: item.location.lng }
        } else if (typeof item.location.lat === 'string' && typeof item.location.lng === 'string') {
          const lat = parseFloat(item.location.lat)
          const lng = parseFloat(item.location.lng)
          if (!isNaN(lat) && !isNaN(lng)) {
            location = { lat, lng }
          }
        }
      }
      
      return {
        id: item.id || `suggest-${Date.now()}-${idx}`,
        title: item.title,
        address: item.address || '',
        category: item.category || '',
        location: location,
        _raw: item
      }
    })
    
    console.log('💡 处理后的搜索建议:', suggestions)
    return suggestions
  })
}

export default { searchPlaces, suggestPlaces }