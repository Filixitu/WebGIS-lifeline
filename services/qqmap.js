// 腾讯地图 WebService API 封装（uni-app）

// 小程序端直连腾讯地图正式域名；H5 走本地代理以避免 CORS
// #ifdef MP-WEIXIN
const BASE = 'https://apis.map.qq.com/ws'
// #endif
// #ifndef MP-WEIXIN
const BASE = '/api/qq-map/ws'
// #endif
const KEY = 'HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW'

// 错误状态码映射
function getErrorMessage(status) {
  const errorMap = {
    110: 'API密钥无效',
    111: 'API密钥已过期',
    120: '配额已用完',
    121: '配额不足',
    310: '请求参数错误',
    311: '关键参数缺失',
    400: '请求数据格式错误',
    401: '未授权的请求',
    403: '访问被拒绝',
    404: 'API接口不存在',
    500: '服务器内部错误'
  }
  return errorMap[status]
}

function request(url, data = {}) {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    // 小程序端使用uni.request
    const fullUrl = `${BASE}${url}`
    console.log('腾讯地图API请求:', fullUrl)
    
    uni.request({
      url: fullUrl,
      method: 'GET',
      data: { key: KEY, ...data },
      timeout: 10000,
      success: (res) => {
        handleApiResponse(res.data, resolve, reject)
      },
      fail: (err) => reject(err)
    })
    // #endif
    
    // #ifndef MP-WEIXIN
    // H5端使用JSONP方式绕过CORS
    const callbackName = 'qqmapApi_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5)
    const params = new URLSearchParams({ key: KEY, ...data, output: 'jsonp', callback: callbackName })
    const fullUrl = `https://apis.map.qq.com/ws${url}?${params.toString()}`
    
    console.log('使用JSONP腾讯地图API')
    
    // 设置全局回调函数
    window[callbackName] = (response) => {
      // 清理回调函数
      delete window[callbackName]
      // 移除script标签
      document.body.removeChild(script)
      
      handleApiResponse(response, resolve, reject)
    }
    
    // 创建script标签发起JSONP请求
    const script = document.createElement('script')
    script.src = fullUrl
    script.onerror = () => {
      delete window[callbackName]
      document.body.removeChild(script)
      reject(new Error('JSONP请求失败'))
    }
    
    // 设置超时
    setTimeout(() => {
      if (window[callbackName]) {
        delete window[callbackName]
        if (document.body.contains(script)) {
          document.body.removeChild(script)
        }
        reject(new Error('请求超时'))
      }
    }, 10000)
    
    document.body.appendChild(script)
    // #endif
  })
}

// 处理API响应的通用函数
function handleApiResponse(body, resolve, reject) {
  if (!body) {
    reject(new Error('响应数据为空'))
    return
  }
  
  if (body.status !== 0) {
    const errorMessage = body.message || getErrorMessage(body.status) || `API错误: ${body.status}`
    reject(new Error(errorMessage))
    return
  }
  
  resolve(body)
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
    console.log('🔍 搜索API请求成功')
    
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
    console.log('💡 搜索建议API请求成功')
    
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
    
    return suggestions
  })
}

export default { searchPlaces, suggestPlaces }