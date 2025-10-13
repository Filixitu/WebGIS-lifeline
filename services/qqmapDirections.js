// 腾讯地图 WebService 路径规划封装（uni-app）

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