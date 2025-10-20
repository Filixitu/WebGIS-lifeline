// 腾讯地图 WebService 路径规划封装（uni-app）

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
    console.log('路线规划API请求')
    
    uni.request({
      url: fullUrl,
      method: 'GET',
      data: { key: KEY, ...data },
      timeout: 10000,
      success: (res) => {
        handleDirectionsResponse(res.data, resolve, reject)
      },
      fail: (err) => reject(err)
    })
    // #endif
    
    // #ifndef MP-WEIXIN
    // H5端使用JSONP方式绕过CORS
    const callbackName = 'directions_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5)
    const params = new URLSearchParams({ key: KEY, ...data, output: 'jsonp', callback: callbackName })
    const fullUrl = `https://apis.map.qq.com/ws${url}?${params.toString()}`
    
    console.log('使用JSONP路线规划API')
    
    // 设置全局回调函数
    window[callbackName] = (response) => {
      // 清理回调函数
      delete window[callbackName]
      // 移除script标签
      document.body.removeChild(script)
      
      handleDirectionsResponse(response, resolve, reject)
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

// 处理路线规划API响应的通用函数
function handleDirectionsResponse(body, resolve, reject) {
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

// 解码腾讯地图 direction polyline（增量编码）
function decodePolyline(polylineArray) {
  if (!Array.isArray(polylineArray) || polylineArray.length < 2) return []
  const list = polylineArray.slice()
  for (let i = 2; i < list.length; i++) {
    list[i] = list[i - 2] + list[i] / 1000000
  }
  const path = []
  for (let i = 0; i < list.length; i += 2) {
    path.push({ lat: list[i], lng: list[i + 1] })
  }
  return path
}

/**
 * 获取路线
 * @param {Object} opts
 * @param {Object} opts.from {lat, lng}
 * @param {Object} opts.to {lat, lng}
 * @param {('driving'|'walking')} [opts.mode] 默认 driving
 * @returns {Promise<{paths: Array<{lat:number,lng:number}>, distance:number, duration:number, raw:any}>}
 */
export async function getRoute({ from, to, mode = 'driving' }) {
  if (!from || !to || typeof from.lat !== 'number' || typeof from.lng !== 'number' || typeof to.lat !== 'number' || typeof to.lng !== 'number') {
    throw new Error('无效的起终点坐标')
  }
  const endpointMap = {
    driving: '/direction/v1/driving',
    walking: '/direction/v1/walking'
  }
  const url = endpointMap[mode] || endpointMap.driving
  const params = {
    from: `${from.lat},${from.lng}`,
    to: `${to.lat},${to.lng}`
  }
  const body = await request(url, params)
  const result = body.result || {}
  const route = (result.routes && result.routes[0]) || {}
  const polyline = route.polyline || []
  const paths = decodePolyline(polyline)
  const distance = route.distance || 0
  const duration = route.duration || 0
  return { paths, distance, duration, raw: body }
}

export default { getRoute }