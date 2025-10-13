"use strict";
const common_vendor = require("../common/vendor.js");
const KEY_SHELTERS = "db_shelters";
const KEY_ALERTS = "db_alerts";
const defaultShelters = [
  { name: "市民广场避险点", distance: "500m", address: "市中心广场地下停车场", status: "available", statusText: "可用" },
  { name: "学校体育馆", distance: "1.2km", address: "市第一中学体育馆", status: "available", statusText: "可用" },
  { name: "社区活动中心", distance: "2.1km", address: "阳光社区活动中心", status: "full", statusText: "已满" }
];
const defaultAlerts = [
  {
    _id: "local-alert-1",
    title: "山体滑坡预警",
    description: "监测到XX区域存在山体滑坡风险，请及时避险。建议立即撤离危险区域，前往指定避险点。",
    time: "2小时前",
    level: "high",
    status: "有效",
    type: "landslide",
    source: "地质监测站",
    location: { lat: 39.9042, lng: 116.4074 },
    priority: 80
  },
  {
    _id: "local-alert-2",
    title: "地面沉降预警",
    description: "XX地区地面沉降速度异常，建议加强监测。请关注周边建筑物安全状况。",
    time: "4小时前",
    level: "medium",
    status: "有效",
    type: "other",
    source: "城市安全监测中心",
    location: { lat: 39.9142, lng: 116.4174 },
    priority: 60
  },
  {
    _id: "local-alert-3",
    title: "强降雨预警",
    description: "预计未来6小时将有强降雨，请注意防范。避免前往低洼地带和地质灾害易发区。",
    time: "6小时前",
    level: "low",
    status: "有效",
    type: "flood",
    source: "气象局",
    location: { lat: 39.8942, lng: 116.3974 },
    priority: 40
  },
  {
    _id: "local-alert-4",
    title: "台风预警信息",
    description: "第X号台风正在靠近，预计将对本地区造成影响。请提前做好防护准备。",
    time: "8小时前",
    level: "high",
    status: "有效",
    type: "typhoon",
    source: "台风预警中心",
    location: { lat: 39.9242, lng: 116.3874 },
    priority: 85
  },
  {
    _id: "local-alert-5",
    title: "地震监测信息",
    description: "监测到轻微地震活动，震级较小，无需恐慌，但请保持关注。",
    time: "12小时前",
    level: "low",
    status: "有效",
    type: "earthquake",
    source: "地震监测中心",
    location: { lat: 39.8842, lng: 116.4274 },
    priority: 45
  }
];
const safeParse = (raw, fallback) => {
  try {
    if (!raw)
      return fallback;
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : fallback;
  } catch (_) {
    return fallback;
  }
};
const getShelters = () => {
  try {
    const raw = common_vendor.index.getStorageSync(KEY_SHELTERS);
    const list = safeParse(raw, defaultShelters);
    if (!raw)
      common_vendor.index.setStorageSync(KEY_SHELTERS, JSON.stringify(list));
    return list;
  } catch (_) {
    return [...defaultShelters];
  }
};
const setShelters = (list) => {
  try {
    common_vendor.index.setStorageSync(KEY_SHELTERS, JSON.stringify(list || []));
  } catch (_) {
  }
};
const getAlerts = () => {
  try {
    const raw = common_vendor.index.getStorageSync(KEY_ALERTS);
    const list = safeParse(raw, defaultAlerts);
    if (!raw)
      common_vendor.index.setStorageSync(KEY_ALERTS, JSON.stringify(list));
    return list;
  } catch (_) {
    return [...defaultAlerts];
  }
};
const setAlerts = (list) => {
  try {
    common_vendor.index.setStorageSync(KEY_ALERTS, JSON.stringify(list || []));
  } catch (_) {
  }
};
exports.getAlerts = getAlerts;
exports.getShelters = getShelters;
exports.setAlerts = setAlerts;
exports.setShelters = setShelters;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/db.js.map
