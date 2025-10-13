// 备用数据源服务（默认本地存储）；增强：支持云端登录/注册与资料同步

const STORAGE_KEY = 'lifeline_user_info'
const EMERGENCY_STORAGE_KEY = 'lifeline_emergency_contacts'
const TOKEN_KEY = 'uni_id_token'
const TOKEN_EXPIRED_KEY = 'uni_id_token_expired'

export const backupDatabase = {
  type: 'localStorage',
  status: 'connected'
}

function nowMs() { return Date.now() }

function getToken() {
  try {
    const token = uni.getStorageSync(TOKEN_KEY)
    const expiredStr = uni.getStorageSync(TOKEN_EXPIRED_KEY)
    const expired = Number(expiredStr || 0)
    if (token && expired && expired > nowMs()) return { token, expired }
    return { token: '', expired: 0 }
  } catch (_) { return { token: '', expired: 0 } }
}

function setToken(token, expired) {
  try {
    uni.setStorageSync(TOKEN_KEY, token || '')
    uni.setStorageSync(TOKEN_EXPIRED_KEY, String(expired || 0))
    if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.setUniIdToken === 'function') {
      uniCloud.setUniIdToken(token || '')
    }
  } catch (_) {}
}

function clearToken() {
  try {
    uni.removeStorageSync(TOKEN_KEY)
    uni.removeStorageSync(TOKEN_EXPIRED_KEY)
    if (typeof uniCloud !== 'undefined' && uniCloud && typeof uniCloud.setUniIdToken === 'function') {
      uniCloud.setUniIdToken('')
    }
  } catch (_) {}
}

export function isLoggedIn() {
  const { token, expired } = getToken()
  return !!token && expired > nowMs()
}

function userObject() {
  if (typeof uniCloud === 'undefined' || !uniCloud || typeof uniCloud.importObject !== 'function') return null
  try { return uniCloud.importObject('UserObject', { customUI: true }) } catch (_) { return null }
}

// 本地实现（游客模式）
function localGetUserInfo() {
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        const cached = uni.getStorageSync(STORAGE_KEY)
        if (cached) { resolve(cached); return }
      } catch (_) {}
      const mock = { name: '张三', phone: '13800008888', location: '北京市朝阳区' }
      try { uni.setStorageSync(STORAGE_KEY, mock) } catch (_) {}
      resolve(mock)
    }, 120)
  })
}

function localUpdateUserInfo(newInfo) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const sanitized = {
        name: String(newInfo?.name || ''),
        phone: String(newInfo?.phone || ''),
        location: String(newInfo?.location || '')
      }
      try { uni.setStorageSync(STORAGE_KEY, sanitized) } catch (_) {}
      resolve(sanitized)
    }, 120)
  })
}

function localGetEmergencyContacts() {
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        const cached = uni.getStorageSync(EMERGENCY_STORAGE_KEY)
        if (cached) {
          if (Array.isArray(cached)) { resolve(cached.slice(0, 5)); return }
          if (cached && typeof cached === 'object' && ('name' in cached || 'phone' in cached)) {
            const arr = [{ name: String(cached.name || ''), phone: String(cached.phone || '') }]
            try { uni.setStorageSync(EMERGENCY_STORAGE_KEY, arr) } catch (_) {}
            resolve(arr)
            return
          }
        }
      } catch (_) {}
      resolve([])
    }, 100)
  })
}

function localUpdateEmergencyContacts(contacts) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const sanitized = (Array.isArray(contacts) ? contacts : [])
        .map(c => ({ name: String(c?.name || ''), phone: String(c?.phone || '') }))
        .filter(c => c.name || c.phone)
        .slice(0, 5)
      try { uni.setStorageSync(EMERGENCY_STORAGE_KEY, sanitized) } catch (_) {}
      resolve(sanitized)
    }, 120)
  })
}

// 公共API：自动根据是否登录选择云端或本地
export async function getUserInfo() {
  if (!isLoggedIn()) return localGetUserInfo()
  const obj = userObject()
  if (!obj) return localGetUserInfo()
  const res = await obj.getProfile()
  if (res && res.code === 0 && res.data) {
    const data = {
      name: String(res.data.name || ''),
      phone: String(res.data.phone || ''),
      location: String(res.data.location || '')
    }
    return data
  }
  return localGetUserInfo()
}

export async function updateUserInfo(newInfo) {
  if (!isLoggedIn()) return localUpdateUserInfo(newInfo)
  const obj = userObject()
  if (!obj) return localUpdateUserInfo(newInfo)
  await obj.updateProfile({ name: newInfo?.name, phone: newInfo?.phone, location: newInfo?.location })
  // 读取一次最新值，保证与服务端一致
  return getUserInfo()
}

export async function getEmergencyContacts() {
  if (!isLoggedIn()) return localGetEmergencyContacts()
  const obj = userObject()
  if (!obj) return localGetEmergencyContacts()
  const res = await obj.getEmergencyContacts()
  if (res && res.code === 0 && Array.isArray(res.data)) {
    return res.data
  }
  return localGetEmergencyContacts()
}

export async function updateEmergencyContacts(contacts) {
  if (!isLoggedIn()) return localUpdateEmergencyContacts(contacts)
  const obj = userObject()
  if (!obj) return localUpdateEmergencyContacts(contacts)
  const res = await obj.updateEmergencyContacts(contacts || [])
  if (res && res.code === 0 && Array.isArray(res.data)) return res.data
  return localUpdateEmergencyContacts(contacts)
}

// 登录/注册/退出
export async function login(username, password) {
  const obj = userObject()
  if (!obj) throw new Error('云对象不可用')
  const res = await obj.loginByPassword({ username, password })
  if (!res || res.code !== 0 || !res.data) throw new Error(res?.message || '登录失败')
  setToken(res.data.token, res.data.tokenExpired)
  return true
}

export async function register(payload) {
  const obj = userObject()
  if (!obj) throw new Error('云对象不可用')
  const res = await obj.registerAccount(payload || {})
  if (!res || res.code !== 0 || !res.data) throw new Error(res?.message || '注册失败')
  setToken(res.data.token, res.data.tokenExpired)
  return true
}

export async function logout() {
  const obj = userObject()
  try { if (obj) await obj.logout() } catch (_) {}
  clearToken()
  return true
}

// Backwards-compat helpers (不再使用)
export function getEmergencyContact() {
  return getEmergencyContacts().then(arr => arr[0] || { name: '', phone: '' })
}
export function updateEmergencyContact(contact) {
  return updateEmergencyContacts([contact])
}