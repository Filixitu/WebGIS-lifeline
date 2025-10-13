"use strict";
const common_vendor = require("../common/vendor.js");
class AlertService {
  constructor() {
    this.alertObj = common_vendor.tr.importObject("alert-service");
    this.locationCache = null;
    this.locationCacheTime = 0;
    this.alertsCache = null;
    this.alertsCacheTime = 0;
  }
  /**
   * 获取预警列表
   * @param {Object} params 查询参数
   * @returns {Object} 预警列表数据
   */
  async getAlerts(params = {}) {
    try {
      const result = await this.alertObj.getAlerts(params);
      if (result.code === 0) {
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:25", "获取预警信息失败:", error);
      common_vendor.index.showToast({
        title: "获取预警信息失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 获取附近的预警信息（基于用户位置）
   * @param {Object} options 查询选项
   * @param {Number} options.radius 范围半径（米），默认50000（50km）
   * @param {String} options.level 预警等级过滤（可选）
   * @param {String} options.type 灾害类型过滤（可选）
   * @param {Number} options.page 页码，默认1
   * @param {Number} options.limit 每页数量，默认20
   * @param {Boolean} options.useCache 是否使用缓存，默认true
   * @returns {Object} 预警列表数据（包含距离信息）
   */
  async getNearbyAlerts(options = {}) {
    const {
      radius = 5e4,
      level,
      type,
      page = 1,
      limit = 20,
      useCache = true
    } = options;
    try {
      const now = Date.now();
      if (useCache && this.alertsCache && now - this.alertsCacheTime < 3 * 60 * 1e3) {
        common_vendor.index.__f__("log", "at services/alertService.js:59", "使用预警数据缓存");
        return this.alertsCache;
      }
      common_vendor.index.__f__("log", "at services/alertService.js:64", "开始获取用户位置...");
      const userLocation = await this._getUserLocation();
      common_vendor.index.__f__("log", "at services/alertService.js:66", "用户位置:", userLocation);
      common_vendor.index.__f__("log", "at services/alertService.js:69", `查询 ${radius / 1e3}km 范围内的预警...`);
      const result = await this.alertObj.getNearbyAlerts({
        userLocation,
        radius,
        level,
        type,
        page,
        limit
      });
      if (result.code === 0) {
        const formattedData = {
          ...result.data,
          list: result.data.list.map((alert) => this.formatAlertForDisplay(alert))
        };
        this.alertsCache = formattedData;
        this.alertsCacheTime = now;
        common_vendor.index.__f__("log", "at services/alertService.js:90", `成功获取 ${formattedData.list.length} 条附近预警`);
        return formattedData;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:96", "获取附近预警信息失败:", error);
      let errorMessage = "获取附近预警失败";
      if (error.message) {
        if (error.message.includes("无法获取用户位置") || error.message.includes("定位")) {
          errorMessage = "定位失败，请检查定位权限";
        } else if (error.message.includes("网络") || error.message.includes("timeout")) {
          errorMessage = "网络连接失败";
        } else if (error.message.includes("权限")) {
          errorMessage = "权限不足，请重新登录";
        } else if (error.code && error.code !== 0) {
          errorMessage = error.message;
        }
      }
      if (this.alertsCache) {
        common_vendor.index.__f__("log", "at services/alertService.js:116", "📦 使用缓存数据作为降级方案");
        common_vendor.index.showToast({
          title: "网络异常，显示缓存数据",
          icon: "none",
          duration: 2e3
        });
        return this.alertsCache;
      }
      try {
        common_vendor.index.__f__("log", "at services/alertService.js:127", "🔄 尝试降级方案：获取全部预警");
        const fallbackResult = await this.getAlerts({ status: "active", limit: 20 });
        if (fallbackResult && fallbackResult.list && fallbackResult.list.length > 0) {
          common_vendor.index.showToast({
            title: "定位失败，显示全部预警",
            icon: "none",
            duration: 2e3
          });
          const formattedData = {
            list: fallbackResult.list.map((alert) => this.formatAlertForDisplay(alert)),
            total: fallbackResult.total || fallbackResult.list.length,
            page: 1,
            limit: 20
          };
          this.alertsCache = formattedData;
          this.alertsCacheTime = Date.now();
          return formattedData;
        }
      } catch (fallbackError) {
        common_vendor.index.__f__("error", "at services/alertService.js:147", "降级方案也失败:", fallbackError);
      }
      {
        common_vendor.index.showToast({
          title: errorMessage,
          icon: "none",
          duration: 2500
        });
      }
      throw error;
    }
  }
  /**
   * 获取用户位置（带缓存）
   * @returns {Object} 用户位置 {lat, lng}
   * @private
   */
  async _getUserLocation() {
    const now = Date.now();
    if (this.locationCache && now - this.locationCacheTime < 5 * 60 * 1e3) {
      const cachedLat = this.locationCache.lat;
      const cachedLng = this.locationCache.lng;
      try {
        const { locateWithFallback: locateWithFallback2 } = require("./location.js");
        const { position: position2 } = await locateWithFallback2();
        if (position2 && position2.lat && position2.lng) {
          const distance = this._calculateDistance(
            cachedLat,
            cachedLng,
            position2.lat,
            position2.lng
          );
          if (distance < 500) {
            common_vendor.index.__f__("log", "at services/alertService.js:190", "位置变化小于500米，使用缓存位置");
            return this.locationCache;
          }
          this.locationCache = { lat: position2.lat, lng: position2.lng };
          this.locationCacheTime = now;
          return this.locationCache;
        }
      } catch (error) {
        common_vendor.index.__f__("log", "at services/alertService.js:200", "定位失败，使用缓存位置");
        return this.locationCache;
      }
    }
    const { locateWithFallback } = require("./location.js");
    const { position } = await locateWithFallback();
    if (!position || !position.lat || !position.lng) {
      throw new Error("无法获取用户位置");
    }
    this.locationCache = { lat: position.lat, lng: position.lng };
    this.locationCacheTime = now;
    return this.locationCache;
  }
  /**
   * 简单距离计算（用于缓存判断）
   * @private
   */
  _calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371e3;
    const toRad = (deg) => deg * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }
  /**
   * 清除缓存
   */
  clearCache() {
    this.locationCache = null;
    this.locationCacheTime = 0;
    this.alertsCache = null;
    this.alertsCacheTime = 0;
    common_vendor.index.__f__("log", "at services/alertService.js:244", "预警服务缓存已清除");
  }
  /**
   * 强制刷新附近预警（不使用缓存）
   * @param {Object} options 查询选项
   * @returns {Object} 预警列表数据
   */
  async forceRefreshNearbyAlerts(options = {}) {
    this.clearCache();
    return await this.getNearbyAlerts({
      ...options,
      useCache: false
    });
  }
  /**
   * 获取缓存状态信息
   * @returns {Object} 缓存状态
   */
  getCacheStatus() {
    var _a;
    const now = Date.now();
    return {
      hasLocationCache: !!this.locationCache,
      locationCacheAge: this.locationCache ? Math.round((now - this.locationCacheTime) / 1e3) : null,
      hasAlertsCache: !!this.alertsCache,
      alertsCacheAge: this.alertsCache ? Math.round((now - this.alertsCacheTime) / 1e3) : null,
      alertsCacheCount: this.alertsCache ? (_a = this.alertsCache.list) == null ? void 0 : _a.length : 0
    };
  }
  /**
   * 获取预警统计
   * @returns {Object} 预警统计数据
   */
  async getAlertStats() {
    try {
      const result = await this.alertObj.getAlertStats();
      if (result.code === 0) {
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:291", "获取预警统计失败:", error);
      return {
        total: 0,
        high: 0,
        medium: 0,
        low: 0,
        critical: 0
      };
    }
  }
  /**
   * 获取预警详情
   * @param {String} id 预警ID
   * @returns {Object} 预警详情数据
   */
  async getAlertDetail(id) {
    try {
      const result = await this.alertObj.getAlertDetail(id);
      if (result.code === 0) {
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:316", "获取预警详情失败:", error);
      common_vendor.index.showToast({
        title: "获取预警详情失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 创建预警信息
   * @param {Object} alertData 预警数据
   * @returns {Object} 创建结果
   */
  async createAlert(alertData) {
    try {
      common_vendor.index.__f__("log", "at services/alertService.js:332", "发送到云对象的数据:", alertData);
      const validation = this.validateAlertData(alertData);
      if (!validation.isValid) {
        common_vendor.index.__f__("error", "at services/alertService.js:337", "数据验证失败:", validation.errors);
        common_vendor.index.showToast({
          title: `数据验证失败: ${validation.errors[0]}`,
          icon: "none"
        });
        throw new Error(`数据验证失败: ${validation.errors.join(", ")}`);
      }
      const result = await this.alertObj.createAlert(alertData);
      common_vendor.index.__f__("log", "at services/alertService.js:346", "云对象返回结果:", result);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "创建成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message || "创建失败");
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:358", "创建预警失败:", error);
      let errorMessage = "创建预警失败";
      if (error.message) {
        if (error.message.includes("网络")) {
          errorMessage = "网络连接失败，请检查网络";
        } else if (error.message.includes("权限")) {
          errorMessage = "权限不足，请重新登录";
        } else if (error.message.includes("参数")) {
          errorMessage = "参数错误，请检查输入信息";
        } else {
          errorMessage = error.message;
        }
      }
      common_vendor.index.showToast({
        title: errorMessage,
        icon: "none",
        duration: 3e3
      });
      throw error;
    }
  }
  /**
   * 更新预警信息
   * @param {String} id 预警ID
   * @param {Object} updateData 更新数据
   * @returns {Object} 更新结果
   */
  async updateAlert(id, updateData) {
    try {
      const result = await this.alertObj.updateAlert(id, updateData);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "更新成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:402", "更新预警失败:", error);
      common_vendor.index.showToast({
        title: "更新预警失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 删除预警信息
   * @param {String} id 预警ID
   * @returns {Object} 删除结果
   */
  async deleteAlert(id) {
    try {
      const result = await this.alertObj.deleteAlert(id);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "删除成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:429", "删除预警失败:", error);
      common_vendor.index.showToast({
        title: "删除预警失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 批量更新预警状态
   * @param {Array} ids 预警ID数组
   * @param {String} status 新状态
   * @returns {Object} 批量更新结果
   */
  async batchUpdateStatus(ids, status) {
    try {
      const result = await this.alertObj.batchUpdateStatus(ids, status);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "批量更新成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/alertService.js:457", "批量更新失败:", error);
      common_vendor.index.showToast({
        title: "批量更新失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 格式化预警数据用于显示
   * @param {Object} alert 原始预警数据
   * @returns {Object} 格式化后的预警数据
   */
  formatAlertForDisplay(alert) {
    var _a, _b, _c;
    const levelMap = {
      "critical": { text: "紧急", class: "critical", color: "#ff4757" },
      "high": { text: "高风险", class: "high", color: "#ff6b6b" },
      "medium": { text: "中风险", class: "medium", color: "#fa709a" },
      "low": { text: "低风险", class: "low", color: "#43e97b" }
    };
    const typeMap = {
      "earthquake": "地震",
      "landslide": "滑坡",
      "flood": "洪水",
      "typhoon": "台风",
      "fire": "火灾",
      "other": "其他"
    };
    const statusMap = {
      "active": "有效",
      "updated": "已更新",
      "cancelled": "已取消",
      "expired": "已过期"
    };
    return {
      ...alert,
      levelText: ((_a = levelMap[alert.level]) == null ? void 0 : _a.text) || alert.level,
      levelClass: ((_b = levelMap[alert.level]) == null ? void 0 : _b.class) || "low",
      levelColor: ((_c = levelMap[alert.level]) == null ? void 0 : _c.color) || "#43e97b",
      typeText: typeMap[alert.type] || alert.type,
      statusText: statusMap[alert.status] || alert.status,
      time: this.formatTime(alert.create_time),
      effectiveTime: this.formatDateTime(alert.effective_time),
      expireTime: this.formatDateTime(alert.expire_time)
    };
  }
  /**
   * 格式化时间为相对时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 格式化后的时间
   */
  formatTime(timestamp) {
    if (!timestamp)
      return "未知时间";
    const date = new Date(timestamp);
    const now = /* @__PURE__ */ new Date();
    const diff = now - date;
    if (diff < 6e4) {
      return "刚刚";
    } else if (diff < 36e5) {
      return `${Math.floor(diff / 6e4)}分钟前`;
    } else if (diff < 864e5) {
      return `${Math.floor(diff / 36e5)}小时前`;
    } else if (diff < 2592e6) {
      return `${Math.floor(diff / 864e5)}天前`;
    } else {
      return date.toLocaleDateString("zh-CN");
    }
  }
  /**
   * 格式化完整日期时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 格式化后的日期时间
   */
  formatDateTime(timestamp) {
    if (!timestamp)
      return "未设定";
    const date = new Date(timestamp);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }
  /**
   * 验证预警数据
   * @param {Object} alertData 预警数据
   * @returns {Object} 验证结果
   */
  validateAlertData(alertData) {
    const errors = [];
    if (!alertData.title || alertData.title.trim() === "") {
      errors.push("预警标题不能为空");
    }
    if (!alertData.level) {
      errors.push("预警等级不能为空");
    }
    if (!alertData.type) {
      errors.push("灾害类型不能为空");
    }
    if (!alertData.description || alertData.description.trim() === "") {
      errors.push("预警描述不能为空");
    }
    if (alertData.region && alertData.region.coordinates) {
      const { lat, lng } = alertData.region.coordinates;
      if (!lat || !lng || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        errors.push("经纬度坐标无效");
      }
    }
    if (alertData.effective_time && alertData.expire_time) {
      const effectiveDate = new Date(alertData.effective_time);
      const expireDate = new Date(alertData.expire_time);
      if (expireDate <= effectiveDate) {
        errors.push("过期时间必须晚于生效时间");
      }
    }
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
const alertService = new AlertService();
exports.alertService = alertService;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/alertService.js.map
