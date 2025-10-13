"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("../common/vendor.js");
const services_qqmap = require("./qqmap.js");
const shelterCache = {
  data: null,
  // 缓存的避险点数据
  position: null,
  // 缓存时的位置
  timestamp: 0,
  // 缓存时间戳
  ttl: 5 * 60 * 1e3
  // 缓存有效期：5分钟
};
function isCacheValid(lat, lng) {
  if (!shelterCache.data || !shelterCache.position)
    return false;
  const now = Date.now();
  if (now - shelterCache.timestamp > shelterCache.ttl) {
    common_vendor.index.__f__("log", "at services/location.js:22", "🔄 缓存已过期");
    return false;
  }
  const distance = getDistanceMeters(
    shelterCache.position.lat,
    shelterCache.position.lng,
    lat,
    lng
  );
  if (distance > 500) {
    common_vendor.index.__f__("log", "at services/location.js:35", `🔄 位置变化${distance}米，超过阈值`);
    return false;
  }
  common_vendor.index.__f__("log", "at services/location.js:39", "✅ 使用缓存数据");
  return true;
}
function saveCache(data, lat, lng) {
  shelterCache.data = data;
  shelterCache.position = { lat, lng };
  shelterCache.timestamp = Date.now();
  common_vendor.index.__f__("log", "at services/location.js:48", `💾 缓存已保存，共${data.length}条数据`);
}
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 2e3;
function checkThrottle() {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_REQUEST_INTERVAL) {
    const waitTime = Math.ceil((MIN_REQUEST_INTERVAL - elapsed) / 1e3);
    throw new Error(`请求过于频繁，请${waitTime}秒后再试`);
  }
  lastRequestTime = now;
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
const QQMAP_BASE = "https://apis.map.qq.com/ws";
const QQMAP_KEY = "HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW";
function request(url, data = {}) {
  return new Promise((resolve, reject) => {
    common_vendor.index.request({
      url: `${QQMAP_BASE}${url}`,
      method: "GET",
      data: { key: QQMAP_KEY, ...data },
      timeout: 1e4,
      success: (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const body = res.data;
        if (body.status !== 0) {
          reject(new Error(body.message || `QQMap Error: ${body.status}`));
          return;
        }
        resolve(body);
      },
      fail: (err) => reject(err)
    });
  });
}
async function reverseGeocode(lat, lng) {
  var _a, _b, _c, _d;
  const body = await request("/geocoder/v1/", {
    location: `${lat},${lng}`,
    get_poi: 1,
    poi_options: "radius=1000;policy=2;orderby=_distance"
  });
  const result = body.result || {};
  let detailedAddress = "";
  let formattedAddress = "";
  if ((_a = result.formatted_addresses) == null ? void 0 : _a.recommend) {
    formattedAddress = result.formatted_addresses.recommend;
    detailedAddress = formattedAddress;
  } else if (result.address) {
    detailedAddress = result.address;
    formattedAddress = result.address;
  }
  if (result.address_component) {
    const a = result.address_component;
    const full = `${a.province}${a.city}${a.district || ""}${a.street || ""}${a.street_number || ""}`;
    if (!detailedAddress || detailedAddress.length < full.length)
      detailedAddress = full;
  }
  let nearbyPOI = "";
  if (Array.isArray(result.pois) && result.pois.length) {
    const p = result.pois[0];
    nearbyPOI = `附近：${p.title}(${p._distance}m)`;
  }
  let reference = "";
  const ref = result.address_reference || {};
  reference = ((_b = ref.landmark_l1) == null ? void 0 : _b.title) || ((_c = ref.famous_area) == null ? void 0 : _c.title) || ((_d = ref.business_area) == null ? void 0 : _d.title) || "";
  return {
    address: detailedAddress || `经度: ${lng.toFixed(6)}, 纬度: ${lat.toFixed(6)}`,
    formattedAddress,
    nearbyPOI,
    reference,
    addressComponent: result.address_component,
    pois: result.pois || []
  };
}
async function locateByIP() {
  var _a;
  const body = await request("/location/v1/ip");
  const loc = (_a = body.result) == null ? void 0 : _a.location;
  if (!loc || typeof loc.lat !== "number" || typeof loc.lng !== "number") {
    throw new Error("IP定位返回无效坐标");
  }
  const geoInfo = await reverseGeocode(loc.lat, loc.lng).catch(() => null);
  return { position: { lat: loc.lat, lng: loc.lng }, geoInfo };
}
function getDeviceLocationOnce(config) {
  return new Promise((resolve, reject) => {
    common_vendor.index.getLocation({
      ...config,
      success: (res) => resolve(res),
      fail: (err) => reject(err)
    });
  });
}
async function locateWithFallback() {
  const configs = [
    { type: "wgs84" },
    { type: "gcj02" },
    { type: "wgs84", geocode: false }
  ];
  for (let i = 0; i < configs.length; i++) {
    try {
      const res = await getDeviceLocationOnce(configs[i]);
      const lat = res.latitude;
      const lng = res.longitude;
      const geoInfo = await reverseGeocode(lat, lng).catch(() => null);
      return { position: { lat, lng }, geoInfo };
    } catch (e) {
    }
  }
  return await locateByIP();
}
function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (d) => d * Math.PI / 180;
  const R = 6371e3;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
async function requestWithRetry(requestFn, maxRetries = 3) {
  let lastError = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await requestFn();
    } catch (error) {
      lastError = error;
      const errorMsg = error.message || String(error);
      const isRateLimit = errorMsg.includes("请求量已达到上限") || errorMsg.includes("QQMap Error: 122") || errorMsg.includes("配额");
      if (isRateLimit && attempt < maxRetries - 1) {
        const waitTime = Math.pow(2, attempt) * 1e3;
        common_vendor.index.__f__("log", "at services/location.js:229", `⚠️ 遇到限流，${waitTime / 1e3}秒后重试（第${attempt + 1}次）`);
        await sleep(waitTime);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
async function queryNearbyShelters({ lat, lng, radius = 1e4, forceRefresh = false }) {
  if (!forceRefresh && isCacheValid(lat, lng)) {
    return shelterCache.data;
  }
  try {
    checkThrottle();
  } catch (error) {
    if (shelterCache.data && shelterCache.data.length > 0) {
      common_vendor.index.__f__("log", "at services/location.js:255", "⚠️ 请求被节流，返回缓存数据");
      return shelterCache.data;
    }
    throw error;
  }
  const all = [];
  const PAGE_SIZE = 20;
  let pageIndex = 1;
  while (true) {
    try {
      const result = await requestWithRetry(async () => {
        return await services_qqmap.searchPlaces({
          keyword: "避难场所",
          location: { lat, lng },
          radius,
          pageSize: PAGE_SIZE,
          pageIndex
        });
      });
      const { data } = result;
      if (Array.isArray(data) && data.length) {
        all.push(...data);
      }
      if (!data || data.length < PAGE_SIZE)
        break;
      if (pageIndex >= 5)
        break;
      if (data.length === PAGE_SIZE) {
        common_vendor.index.__f__("log", "at services/location.js:291", `⏱️ 第${pageIndex}页查询完成，等待600ms后继续...`);
        await sleep(600);
      }
      pageIndex += 1;
    } catch (error) {
      common_vendor.index.__f__("error", "at services/location.js:297", `❌ 第${pageIndex}页查询失败:`, error.message);
      if (all.length > 0) {
        common_vendor.index.__f__("log", "at services/location.js:301", `⚠️ 已获取${all.length}条数据，停止继续查询`);
        break;
      }
      if (shelterCache.data && shelterCache.data.length > 0) {
        common_vendor.index.__f__("log", "at services/location.js:307", "⚠️ 查询失败，返回缓存数据");
        return shelterCache.data;
      }
      throw error;
    }
  }
  const enriched = all.filter((item) => (item.title || "").includes("避难场所")).map((item) => {
    var _a, _b;
    const d = getDistanceMeters(lat, lng, (_a = item.location) == null ? void 0 : _a.lat, (_b = item.location) == null ? void 0 : _b.lng);
    return { ...item, distanceMeters: d };
  }).filter((item) => item.distanceMeters <= radius).sort((a, b) => a.distanceMeters - b.distanceMeters);
  if (enriched.length > 0) {
    saveCache(enriched, lat, lng);
  }
  return enriched;
}
exports.locateWithFallback = locateWithFallback;
exports.queryNearbyShelters = queryNearbyShelters;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/location.js.map
