"use strict";
const common_vendor = require("../common/vendor.js");
const services_db = require("./db.js");
const services_alertService = require("./alertService.js");
let newsService = null;
try {
  newsService = require("./newsService.js").default;
} catch (error) {
}
const shelters = common_vendor.ref(services_db.getShelters());
const alerts = common_vendor.ref(services_db.getAlerts());
const selectedShelter = common_vendor.ref(null);
common_vendor.ref([]);
common_vendor.ref([]);
const alertStats = common_vendor.ref({
  total: 0,
  high: 0,
  medium: 0,
  low: 0,
  critical: 0
});
const loading = common_vendor.reactive({
  alerts: false,
  news: false,
  shelters: false
});
const globalState = common_vendor.reactive({
  currentPosition: null,
  isLocationEnabled: false,
  lastUpdateTime: null
});
common_vendor.watch(shelters, (val) => services_db.setShelters(val), { deep: true });
common_vendor.watch(alerts, (val) => services_db.setAlerts(val), { deep: true });
const refreshAlerts = async (params = {}) => {
  if (!services_alertService.alertService || loading.alerts)
    return;
  try {
    loading.alerts = true;
    const alertData = await services_alertService.alertService.getAlerts({
      status: "active",
      limit: 50,
      ...params
    });
    const formattedAlerts = (alertData.list || []).map(
      (alert) => services_alertService.alertService.formatAlertForDisplay(alert)
    );
    alerts.value = formattedAlerts;
    const stats = await services_alertService.alertService.getAlertStats();
    alertStats.value = stats;
    globalState.lastUpdateTime = /* @__PURE__ */ new Date();
  } catch (error) {
    common_vendor.index.__f__("error", "at services/sharedData.js:79", "刷新预警数据失败:", error);
  } finally {
    loading.alerts = false;
  }
};
const replaceShelters = (list) => {
  shelters.value = Array.isArray(list) ? list : [];
};
const addAlertLocal = (item) => {
  alerts.value = [item, ...alerts.value];
  if (services_alertService.alertService && item.level) {
    alertStats.value.total++;
    alertStats.value[item.level] = (alertStats.value[item.level] || 0) + 1;
  }
};
const setSelectedShelter = (item) => {
  selectedShelter.value = item || null;
};
const formatAlertForDisplay = (alert) => {
  var _a, _b;
  const levelMap = {
    "critical": { text: "紧急", class: "critical" },
    "high": { text: "高风险", class: "high" },
    "medium": { text: "中风险", class: "medium" },
    "low": { text: "低风险", class: "low" }
  };
  const typeMap = {
    "earthquake": "地震",
    "landslide": "滑坡",
    "flood": "洪水",
    "typhoon": "台风",
    "fire": "火灾",
    "other": "其他"
  };
  return {
    ...alert,
    levelText: ((_a = levelMap[alert.level]) == null ? void 0 : _a.text) || alert.level,
    levelClass: ((_b = levelMap[alert.level]) == null ? void 0 : _b.class) || "low",
    typeText: typeMap[alert.type] || alert.type,
    time: formatTime(alert.create_time),
    status: getStatusText(alert.status)
  };
};
const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  const now = /* @__PURE__ */ new Date();
  const diff = now - date;
  if (diff < 6e4) {
    return "刚刚";
  } else if (diff < 36e5) {
    return `${Math.floor(diff / 6e4)}分钟前`;
  } else if (diff < 864e5) {
    return `${Math.floor(diff / 36e5)}小时前`;
  } else {
    return date.toLocaleDateString("zh-CN");
  }
};
const getStatusText = (status) => {
  const statusMap = {
    "active": "有效",
    "updated": "已更新",
    "cancelled": "已取消",
    "expired": "已过期"
  };
  return statusMap[status] || status;
};
const getLastUpdateTimeText = () => {
  if (!globalState.lastUpdateTime)
    return "未更新";
  const now = /* @__PURE__ */ new Date();
  const diff = now - globalState.lastUpdateTime;
  if (diff < 6e4) {
    return "刚刚更新";
  } else if (diff < 36e5) {
    return `${Math.floor(diff / 6e4)}分钟前更新`;
  } else {
    return globalState.lastUpdateTime.toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit"
    }) + "更新";
  }
};
exports.addAlertLocal = addAlertLocal;
exports.alerts = alerts;
exports.formatAlertForDisplay = formatAlertForDisplay;
exports.getLastUpdateTimeText = getLastUpdateTimeText;
exports.refreshAlerts = refreshAlerts;
exports.replaceShelters = replaceShelters;
exports.selectedShelter = selectedShelter;
exports.setSelectedShelter = setSelectedShelter;
exports.shelters = shelters;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/sharedData.js.map
