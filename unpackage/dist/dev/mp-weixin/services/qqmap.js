"use strict";
const common_vendor = require("../common/vendor.js");
const BASE = "https://apis.map.qq.com/ws";
const KEY = "HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW";
function request(url, data = {}) {
  return new Promise((resolve, reject) => {
    common_vendor.index.request({
      url: `${BASE}${url}`,
      method: "GET",
      data: { key: KEY, ...data },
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
function searchPlaces({ keyword, location, radius = 5e3, pageSize = 20, pageIndex = 1, region = "" }) {
  if (!keyword || !keyword.trim()) {
    return Promise.resolve({ count: 0, data: [] });
  }
  const params = { keyword: keyword.trim(), page_size: pageSize, page_index: pageIndex };
  if (location && typeof location.lat === "number" && typeof location.lng === "number") {
    params.boundary = `nearby(${location.lat},${location.lng},${radius})`;
  } else if (region) {
    params.region = region;
  }
  return request("/place/v1/search", params).then((body) => {
    common_vendor.index.__f__("log", "at services/qqmap.js:49", "🔍 腾讯地图搜索API原始响应:", body);
    const data = (body.data || []).map((item, idx) => {
      let location2 = null;
      if (item.location && typeof item.location === "object") {
        if (typeof item.location.lat === "number" && typeof item.location.lng === "number") {
          location2 = { lat: item.location.lat, lng: item.location.lng };
        } else if (typeof item.location.lat === "string" && typeof item.location.lng === "string") {
          const lat = parseFloat(item.location.lat);
          const lng = parseFloat(item.location.lng);
          if (!isNaN(lat) && !isNaN(lng)) {
            location2 = { lat, lng };
          }
        }
      }
      const processedItem = {
        id: item.id || `${Date.now()}-${idx}`,
        title: item.title,
        address: item.address,
        category: item.category,
        location: location2,
        _raw: item
      };
      common_vendor.index.__f__("log", "at services/qqmap.js:76", "📍 处理后的地点数据:", processedItem);
      return processedItem;
    }).filter((item) => item.location !== null);
    return { count: body.count || data.length, data };
  });
}
function suggestPlaces({ keyword, region = "", location = null }) {
  if (!keyword || !keyword.trim()) {
    return Promise.resolve([]);
  }
  const params = { keyword: keyword.trim() };
  if (region)
    params.region = region;
  if (location && typeof location.lat === "number" && typeof location.lng === "number") {
    params.location = `${location.lat},${location.lng}`;
  }
  return request("/place/v1/suggestion", params).then((body) => {
    common_vendor.index.__f__("log", "at services/qqmap.js:98", "💡 搜索建议API原始响应:", body);
    const suggestions = (body.data || []).map((item, idx) => {
      let location2 = null;
      if (item.location && typeof item.location === "object") {
        if (typeof item.location.lat === "number" && typeof item.location.lng === "number") {
          location2 = { lat: item.location.lat, lng: item.location.lng };
        } else if (typeof item.location.lat === "string" && typeof item.location.lng === "string") {
          const lat = parseFloat(item.location.lat);
          const lng = parseFloat(item.location.lng);
          if (!isNaN(lat) && !isNaN(lng)) {
            location2 = { lat, lng };
          }
        }
      }
      return {
        id: item.id || `suggest-${Date.now()}-${idx}`,
        title: item.title,
        address: item.address || "",
        category: item.category || "",
        location: location2,
        _raw: item
      };
    });
    common_vendor.index.__f__("log", "at services/qqmap.js:127", "💡 处理后的搜索建议:", suggestions);
    return suggestions;
  });
}
exports.searchPlaces = searchPlaces;
exports.suggestPlaces = suggestPlaces;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/qqmap.js.map
