"use strict";
const common_vendor = require("../../common/vendor.js");
const common_assets = require("../../common/assets.js");
const services_sharedData = require("../../services/sharedData.js");
const services_location = require("../../services/location.js");
const services_alertService = require("../../services/alertService.js");
if (!Math) {
  (ShelterCard + TabBar)();
}
const TabBar = () => "../../components/TabBar.js";
const ShelterCard = () => "../../components/ShelterCard.js";
const _sfc_main = {
  __name: "index",
  setup(__props) {
    const status = common_vendor.ref({
      current: "安全",
      riskLevel: "低",
      updateTime: "刚刚更新"
    });
    const showFilterModal = common_vendor.ref(false);
    const currentRadius = common_vendor.ref(5e4);
    const currentLevel = common_vendor.ref("");
    const isLoadingAlerts = common_vendor.ref(false);
    const radiusOptions = [
      { label: "10km", value: 1e4 },
      { label: "30km", value: 3e4 },
      { label: "50km", value: 5e4 },
      { label: "100km", value: 1e5 }
    ];
    const levelOptions = [
      { label: "全部等级", value: "" },
      { label: "紧急", value: "critical" },
      { label: "高风险", value: "high" },
      { label: "中风险", value: "medium" },
      { label: "低风险", value: "low" }
    ];
    const showUpload = common_vendor.ref(false);
    const uploading = common_vendor.ref(false);
    const uploadForm = common_vendor.ref({
      title: "",
      description: "",
      level: "",
      type: "",
      locationText: "",
      source: "",
      region: {}
    });
    const formErrors = common_vendor.ref({});
    const alertLevels = [
      { value: "low", label: "低风险" },
      { value: "medium", label: "中风险" },
      { value: "high", label: "高风险" },
      { value: "critical", label: "紧急" }
    ];
    const alertTypes = [
      { value: "earthquake", label: "地震" },
      { value: "landslide", label: "滑坡" },
      { value: "flood", label: "洪水" },
      { value: "typhoon", label: "台风" },
      { value: "fire", label: "火灾" },
      { value: "other", label: "其他" }
    ];
    const nearestShelterDistance = common_vendor.computed(() => {
      var _a;
      const list = Array.isArray((_a = services_sharedData.shelters) == null ? void 0 : _a.value) ? services_sharedData.shelters.value : [];
      if (!list.length)
        return "—";
      const sorted = [...list].sort((a, b) => {
        const da = typeof a.distanceMeters === "number" ? a.distanceMeters : Number.MAX_SAFE_INTEGER;
        const db = typeof b.distanceMeters === "number" ? b.distanceMeters : Number.MAX_SAFE_INTEGER;
        return da - db;
      });
      const nearest = sorted[0];
      return (nearest == null ? void 0 : nearest.distance) || (typeof (nearest == null ? void 0 : nearest.distanceMeters) === "number" ? formatDistance(nearest.distanceMeters) : "—");
    });
    const filteredAlerts = common_vendor.computed(() => {
      let result = services_sharedData.alerts.value || [];
      if (currentLevel.value) {
        result = result.filter((alert) => alert.level === currentLevel.value);
      }
      return result;
    });
    const hasActiveFilters = common_vendor.computed(() => {
      return currentRadius.value !== 5e4 || currentLevel.value !== "";
    });
    const formatDistance = (distance) => {
      if (!distance || typeof distance !== "number" || distance <= 0)
        return "—";
      if (distance < 1e3)
        return `${Math.round(distance)}米`;
      const km = distance / 1e3;
      const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10;
      return `${value}公里`;
    };
    const selectRadius = (value) => {
      currentRadius.value = value;
    };
    const selectLevel = (value) => {
      currentLevel.value = value;
    };
    const getLevelText = (level) => {
      const option = levelOptions.find((opt) => opt.value === level);
      return option ? option.label : level;
    };
    const resetRadiusFilter = async () => {
      currentRadius.value = 5e4;
      await applyFilters();
    };
    const resetLevelFilter = () => {
      currentLevel.value = "";
    };
    const resetAllFilters = async () => {
      currentRadius.value = 5e4;
      currentLevel.value = "";
      showFilterModal.value = false;
      await applyFilters();
    };
    const applyFilters = async () => {
      showFilterModal.value = false;
      await refreshAlertsData();
    };
    const expandSearchRadius = async () => {
      const currentIndex = radiusOptions.findIndex((opt) => opt.value === currentRadius.value);
      if (currentIndex < radiusOptions.length - 1) {
        currentRadius.value = radiusOptions[currentIndex + 1].value;
        await applyFilters();
      }
    };
    const refreshAlertsData = async () => {
      try {
        isLoadingAlerts.value = true;
        common_vendor.index.__f__("log", "at pages/index/index.vue:493", "开始获取附近预警信息...");
        const result = await services_alertService.alertService.getNearbyAlerts({
          radius: currentRadius.value,
          // 使用当前筛选的范围
          level: currentLevel.value,
          // 使用当前等级筛选
          useCache: true
        });
        if (result && result.list) {
          services_sharedData.alerts.value = result.list;
          common_vendor.index.__f__("log", "at pages/index/index.vue:505", `成功获取 ${result.list.length} 条附近预警（总计${result.total}条）`);
          if (result.total > 0) {
            const hasHigh = result.list.some((a) => a.level === "high" || a.level === "critical");
            const hasMedium = result.list.some((a) => a.level === "medium");
            if (hasHigh) {
              status.value.riskLevel = "高";
              status.value.current = "注意";
            } else if (hasMedium) {
              status.value.riskLevel = "中";
              status.value.current = "安全";
            } else {
              status.value.riskLevel = "低";
              status.value.current = "安全";
            }
          } else {
            status.value.riskLevel = "低";
            status.value.current = "安全";
          }
        }
        status.value.updateTime = services_sharedData.getLastUpdateTimeText();
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/index/index.vue:532", "获取附近预警信息失败:", error);
        try {
          common_vendor.index.__f__("log", "at pages/index/index.vue:536", "尝试使用原方法获取预警...");
          await services_sharedData.refreshAlerts();
          common_vendor.index.__f__("log", "at pages/index/index.vue:538", "预警信息获取成功:", services_sharedData.alerts.value.length, "条");
        } catch (fallbackError) {
          common_vendor.index.__f__("error", "at pages/index/index.vue:540", "降级方案也失败，使用本地模拟数据:", fallbackError);
        }
      } finally {
        isLoadingAlerts.value = false;
      }
    };
    common_vendor.onMounted(async () => {
      await refreshAlertsData();
    });
    common_vendor.onShow(async () => {
      await refreshAlertsData();
    });
    const navigateToTab = (url) => {
      common_vendor.index.showLoading({ title: "加载中..." });
      setTimeout(() => {
        common_vendor.index.hideLoading();
        common_vendor.index.switchTab({
          url,
          fail: () => {
            common_vendor.index.showToast({ title: "页面跳转失败", icon: "error" });
          }
        });
      }, 300);
    };
    const navigateToMap = () => {
      common_vendor.index.showLoading({ title: "加载中..." });
      setTimeout(() => {
        common_vendor.index.hideLoading();
        common_vendor.index.switchTab({
          url: "/pages/map/map",
          fail: () => {
            common_vendor.index.showToast({ title: "页面跳转失败", icon: "error" });
          }
        });
      }, 300);
    };
    const selectShelter = (shelter) => {
      common_vendor.index.showModal({
        title: "查看路线",
        content: `${shelter.name}
距离: ${shelter.distance}
地址: ${shelter.address}

即将前往地图页面规划路线`,
        confirmText: "去导航",
        cancelText: "取消",
        success: (res) => {
          if (res.confirm) {
            services_sharedData.setSelectedShelter(shelter);
            common_vendor.index.switchTab({ url: "/pages/map/map" });
          }
        }
      });
    };
    const viewAlert = (alert) => {
      common_vendor.index.showModal({
        title: alert.title,
        content: `${alert.description}

时间: ${alert.time}
状态: ${alert.status}`,
        confirmText: "确定",
        showCancel: false
      });
    };
    const navigateToMonitor = () => {
      common_vendor.index.showLoading({ title: "加载中..." });
      setTimeout(() => {
        common_vendor.index.hideLoading();
        common_vendor.index.switchTab({
          url: "/pages/monitor/monitor",
          fail: () => {
            common_vendor.index.showToast({ title: "页面跳转失败", icon: "error" });
          }
        });
      }, 300);
    };
    const getStatusClass = (currentStatus) => {
      const classMap = {
        "安全": "status-safe",
        "注意": "status-warning",
        "危险": "status-danger"
      };
      return classMap[currentStatus] || "status-safe";
    };
    const getRiskClass = (riskLevel) => {
      const classMap = {
        "低": "risk-low",
        "中": "risk-medium",
        "高": "risk-high"
      };
      return classMap[riskLevel] || "risk-low";
    };
    const oneClickHelp = (type) => {
      let title = "";
      let content = "";
      switch (type) {
        case "location":
          title = "发送位置";
          content = "将发送当前位置信息给救援人员，是否继续？";
          break;
        case "contact":
          title = "联系家人";
          content = "将通知家人当前位置，是否继续？";
          break;
        case "emergency":
          title = "紧急求助";
          content = "将向所有紧急联系人发送求助信息，是否继续？";
          break;
      }
      common_vendor.index.showModal({
        title,
        content,
        confirmText: "发送",
        cancelText: "取消",
        success: (res) => {
          if (res.confirm) {
            common_vendor.index.showLoading({ title: "发送中..." });
            setTimeout(() => {
              common_vendor.index.hideLoading();
              common_vendor.index.showToast({ title: "信息已发送", icon: "success" });
            }, 1500);
          }
        }
      });
    };
    const showUploadModal = () => {
      showUpload.value = true;
      uploadForm.value = {
        title: "",
        description: "",
        level: "",
        type: "",
        locationText: "",
        source: "",
        region: {}
      };
      formErrors.value = {};
    };
    const hideUploadModal = () => {
      showUpload.value = false;
      uploading.value = false;
    };
    const getCurrentLocation = async () => {
      try {
        common_vendor.index.showLoading({ title: "获取位置中..." });
        const { position } = await services_location.locateWithFallback();
        if (position && position.lat && position.lng) {
          uploadForm.value.region = {
            coordinates: {
              lat: position.lat,
              lng: position.lng
            }
          };
          common_vendor.index.hideLoading();
          common_vendor.index.showToast({
            title: "位置获取成功",
            icon: "success"
          });
        }
      } catch (error) {
        common_vendor.index.hideLoading();
        common_vendor.index.showToast({
          title: "位置获取失败",
          icon: "none"
        });
      }
    };
    const validateForm = () => {
      const errors = {};
      if (!uploadForm.value.title || uploadForm.value.title.trim() === "") {
        errors.title = "请输入预警标题";
      } else if (uploadForm.value.title.length < 2) {
        errors.title = "标题至少需要2个字符";
      }
      if (!uploadForm.value.description || uploadForm.value.description.trim() === "") {
        errors.description = "请输入预警描述";
      } else if (uploadForm.value.description.length < 10) {
        errors.description = "描述至少需要10个字符";
      }
      if (!uploadForm.value.level) {
        errors.level = "请选择预警等级";
      }
      if (!uploadForm.value.type) {
        errors.type = "请选择灾害类型";
      }
      formErrors.value = errors;
      return Object.keys(errors).length === 0;
    };
    const submitUpload = async () => {
      if (!validateForm()) {
        common_vendor.index.showToast({
          title: "请完善必填信息",
          icon: "none"
        });
        return;
      }
      try {
        uploading.value = true;
        const now = /* @__PURE__ */ new Date();
        const expireTime = new Date(Date.now() + 24 * 60 * 60 * 1e3);
        const alertData = {
          title: uploadForm.value.title.trim(),
          description: uploadForm.value.description.trim(),
          level: uploadForm.value.level,
          type: uploadForm.value.type,
          source: uploadForm.value.source.trim() || "用户上报",
          status: "active",
          effective_time: now,
          // 直接传递Date对象
          expire_time: expireTime,
          // 直接传递Date对象
          priority: calculatePriority(uploadForm.value.level),
          region: uploadForm.value.region.coordinates ? {
            ...uploadForm.value.region,
            description: uploadForm.value.locationText.trim()
          } : {
            description: uploadForm.value.locationText.trim()
          }
        };
        try {
          const alertObj = common_vendor.tr.importObject("alert-service");
          const result = await alertObj.createAlert(alertData);
          if (result && result.code === 0) {
            common_vendor.index.showToast({
              title: "上报成功，感谢您的贡献！",
              icon: "success",
              duration: 3e3
            });
            hideUploadModal();
            const inserted = result.data || alertData;
            const formatted = services_sharedData.formatAlertForDisplay({
              ...inserted,
              create_time: inserted.create_time || Date.now()
            });
            services_sharedData.addAlertLocal(formatted);
            services_sharedData.refreshAlerts().catch(() => {
            });
          } else {
            throw new Error((result == null ? void 0 : result.message) || "云对象调用失败");
          }
        } catch (cloudError) {
          throw cloudError;
        }
      } catch (error) {
        let errorMessage = "上报失败，请稍后重试";
        if (error.message) {
          if (error.message.includes("云对象")) {
            errorMessage = "云服务连接失败，请检查网络或稍后重试";
          } else if (error.message.includes("权限")) {
            errorMessage = "权限不足，请重新登录";
          } else if (error.message.includes("参数")) {
            errorMessage = "参数错误：" + error.message;
          } else {
            errorMessage = error.message;
          }
        }
        common_vendor.index.showModal({
          title: "上报失败",
          content: `错误详情：${errorMessage}

请确保：
1. 网络连接正常
2. 云服务已部署
3. 输入信息完整`,
          confirmText: "重试",
          cancelText: "取消",
          success: (res) => {
            if (res.confirm) {
              setTimeout(() => submitUpload(), 1e3);
            }
          }
        });
      } finally {
        uploading.value = false;
      }
    };
    const calculatePriority = (level) => {
      const priorityMap = {
        "critical": 100,
        "high": 80,
        "medium": 60,
        "low": 40
      };
      return priorityMap[level] || 40;
    };
    const handleRefreshAlerts = async () => {
      try {
        isLoadingAlerts.value = true;
        common_vendor.index.showLoading({ title: "刷新中..." });
        const result = await services_alertService.alertService.forceRefreshNearbyAlerts({
          radius: currentRadius.value,
          level: currentLevel.value
        });
        if (result && result.list) {
          services_sharedData.alerts.value = result.list;
          if (result.total > 0) {
            const hasHigh = result.list.some((a) => a.level === "high" || a.level === "critical");
            const hasMedium = result.list.some((a) => a.level === "medium");
            if (hasHigh) {
              status.value.riskLevel = "高";
              status.value.current = "注意";
            } else if (hasMedium) {
              status.value.riskLevel = "中";
              status.value.current = "安全";
            } else {
              status.value.riskLevel = "低";
              status.value.current = "安全";
            }
          }
          common_vendor.index.showToast({
            title: `已更新，共${result.total}条预警`,
            icon: "success"
          });
        }
        status.value.updateTime = services_sharedData.getLastUpdateTimeText();
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/index/index.vue:904", "刷新预警失败:", error);
      } finally {
        isLoadingAlerts.value = false;
        common_vendor.index.hideLoading();
      }
    };
    const handlePullRefresh = () => {
      handleRefreshAlerts();
    };
    common_vendor.onMounted(() => {
      setInterval(() => {
        status.value.updateTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("zh-CN", {
          hour: "2-digit",
          minute: "2-digit"
        });
      }, 6e4);
    });
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.t(status.value.updateTime),
        b: common_vendor.t(status.value.current),
        c: common_vendor.n(getStatusClass(status.value.current)),
        d: common_vendor.t(status.value.riskLevel),
        e: common_vendor.n(getRiskClass(status.value.riskLevel)),
        f: common_vendor.t(nearestShelterDistance.value),
        g: common_vendor.o(($event) => oneClickHelp("location")),
        h: common_vendor.o(($event) => oneClickHelp("contact")),
        i: common_vendor.o(($event) => oneClickHelp("emergency")),
        j: common_vendor.o(selectShelter),
        k: common_vendor.p({
          showTip: true
        }),
        l: common_vendor.t(filteredAlerts.value.length),
        m: common_vendor.o(($event) => showFilterModal.value = true),
        n: common_vendor.o(handleRefreshAlerts),
        o: common_vendor.o(showUploadModal),
        p: hasActiveFilters.value
      }, hasActiveFilters.value ? common_vendor.e({
        q: currentRadius.value !== 5e4
      }, currentRadius.value !== 5e4 ? {
        r: common_vendor.t(currentRadius.value / 1e3),
        s: common_vendor.o(resetRadiusFilter)
      } : {}, {
        t: currentLevel.value
      }, currentLevel.value ? {
        v: common_vendor.t(getLevelText(currentLevel.value)),
        w: common_vendor.o(resetLevelFilter)
      } : {}, {
        x: common_vendor.o(resetAllFilters)
      }) : {}, {
        y: isLoadingAlerts.value
      }, isLoadingAlerts.value ? {} : filteredAlerts.value.length === 0 ? {
        A: common_vendor.t(currentRadius.value / 1e3),
        B: common_vendor.o(expandSearchRadius),
        C: common_vendor.o(handleRefreshAlerts)
      } : {
        D: common_vendor.f(filteredAlerts.value, (alert, index, i0) => {
          return common_vendor.e({
            a: alert.level === "high" || alert.level === "critical"
          }, alert.level === "high" || alert.level === "critical" ? {} : alert.level === "medium" ? {} : {}, {
            b: alert.level === "medium",
            c: common_vendor.t(alert.title),
            d: common_vendor.t(alert.description),
            e: alert.distanceText
          }, alert.distanceText ? {
            f: common_vendor.t(alert.distanceText)
          } : {}, {
            g: common_vendor.t(alert.time),
            h: common_vendor.t(alert.status),
            i: index,
            j: common_vendor.n(alert.level),
            k: common_vendor.o(($event) => viewAlert(alert), index)
          });
        }),
        E: common_vendor.o(handlePullRefresh)
      }, {
        z: filteredAlerts.value.length === 0,
        F: common_assets._imports_0,
        G: common_vendor.o(navigateToMap),
        H: common_vendor.o(navigateToMonitor),
        I: common_vendor.o(($event) => navigateToTab("/pages/news/news")),
        J: common_vendor.o(($event) => navigateToTab("/pages/help/help")),
        K: showFilterModal.value
      }, showFilterModal.value ? {
        L: common_vendor.o(($event) => showFilterModal.value = false),
        M: common_vendor.f(radiusOptions, (option, k0, i0) => {
          return {
            a: common_vendor.t(option.label),
            b: common_vendor.t(currentRadius.value === option.value ? "✓" : ""),
            c: option.value,
            d: currentRadius.value === option.value ? 1 : "",
            e: common_vendor.o(($event) => selectRadius(option.value), option.value)
          };
        }),
        N: common_vendor.f(levelOptions, (option, k0, i0) => {
          return {
            a: common_vendor.t(option.label),
            b: common_vendor.t(currentLevel.value === option.value ? "✓" : ""),
            c: option.value,
            d: currentLevel.value === option.value ? 1 : "",
            e: common_vendor.o(($event) => selectLevel(option.value), option.value)
          };
        }),
        O: common_vendor.o(resetAllFilters),
        P: common_vendor.o(applyFilters),
        Q: common_vendor.o(() => {
        }),
        R: common_vendor.o(($event) => showFilterModal.value = false)
      } : {}, {
        S: showUpload.value
      }, showUpload.value ? common_vendor.e({
        T: common_vendor.o(hideUploadModal),
        U: uploadForm.value.title,
        V: common_vendor.o(($event) => uploadForm.value.title = $event.detail.value),
        W: formErrors.value.title
      }, formErrors.value.title ? {
        X: common_vendor.t(formErrors.value.title)
      } : {}, {
        Y: uploadForm.value.description,
        Z: common_vendor.o(($event) => uploadForm.value.description = $event.detail.value),
        aa: formErrors.value.description
      }, formErrors.value.description ? {
        ab: common_vendor.t(formErrors.value.description)
      } : {}, {
        ac: common_vendor.f(alertLevels, (level, k0, i0) => {
          return {
            a: common_vendor.t(level.label),
            b: common_vendor.t(uploadForm.value.level === level.value ? "🔘" : "⚪"),
            c: level.value,
            d: uploadForm.value.level === level.value ? 1 : "",
            e: common_vendor.o(($event) => uploadForm.value.level = level.value, level.value)
          };
        }),
        ad: formErrors.value.level
      }, formErrors.value.level ? {
        ae: common_vendor.t(formErrors.value.level)
      } : {}, {
        af: common_vendor.f(alertTypes, (type, k0, i0) => {
          return {
            a: common_vendor.t(type.label),
            b: common_vendor.t(uploadForm.value.type === type.value ? "🔘" : "⚪"),
            c: type.value,
            d: uploadForm.value.type === type.value ? 1 : "",
            e: common_vendor.o(($event) => uploadForm.value.type = type.value, type.value)
          };
        }),
        ag: formErrors.value.type
      }, formErrors.value.type ? {
        ah: common_vendor.t(formErrors.value.type)
      } : {}, {
        ai: uploadForm.value.locationText,
        aj: common_vendor.o(($event) => uploadForm.value.locationText = $event.detail.value),
        ak: common_vendor.o(getCurrentLocation),
        al: uploadForm.value.source,
        am: common_vendor.o(($event) => uploadForm.value.source = $event.detail.value),
        an: common_vendor.o(hideUploadModal),
        ao: uploading.value
      }, uploading.value ? {} : {}, {
        ap: common_vendor.o(submitUpload),
        aq: uploading.value ? 1 : "",
        ar: common_vendor.o(() => {
        }),
        as: common_vendor.o(hideUploadModal)
      }) : {});
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-1cf27b2a"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/index/index.js.map
