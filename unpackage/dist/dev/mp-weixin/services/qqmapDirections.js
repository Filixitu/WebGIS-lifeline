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
function decodePolyline(polylineArray) {
  if (!Array.isArray(polylineArray) || polylineArray.length < 2)
    return [];
  const list = polylineArray.slice();
  for (let i = 2; i < list.length; i++) {
    list[i] = list[i - 2] + list[i] / 1e6;
  }
  const path = [];
  for (let i = 0; i < list.length; i += 2) {
    path.push({ lat: list[i], lng: list[i + 1] });
  }
  return path;
}
async function getRoute({ from, to, mode = "driving" }) {
  if (!from || !to || typeof from.lat !== "number" || typeof from.lng !== "number" || typeof to.lat !== "number" || typeof to.lng !== "number") {
    throw new Error("无效的起终点坐标");
  }
  const endpointMap = {
    driving: "/direction/v1/driving",
    walking: "/direction/v1/walking"
  };
  const url = endpointMap[mode] || endpointMap.driving;
  const params = {
    from: `${from.lat},${from.lng}`,
    to: `${to.lat},${to.lng}`
  };
  const body = await request(url, params);
  const result = body.result || {};
  const route = result.routes && result.routes[0] || {};
  const polyline = route.polyline || [];
  const paths = decodePolyline(polyline);
  const distance = route.distance || 0;
  const duration = route.duration || 0;
  return { paths, distance, duration, raw: body };
}
exports.getRoute = getRoute;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/qqmapDirections.js.map
