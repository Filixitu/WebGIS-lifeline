"use strict";
const common_vendor = require("../../common/vendor.js");
const services_qqmap = require("../../services/qqmap.js");
const services_qqmapDirections = require("../../services/qqmapDirections.js");
const services_sharedData = require("../../services/sharedData.js");
if (!Math) {
  (SearchSuggestList + SearchResultList + ShelterCard + TabBar)();
}
const TabBar = () => "../../components/TabBar.js";
const SearchSuggestList = () => "../../components/SearchSuggestList.js";
const SearchResultList = () => "../../components/SearchResultList.js";
const ShelterCard = () => "../../components/ShelterCard.js";
const _sfc_main = {
  __name: "map",
  setup(__props) {
    const searchText = common_vendor.ref("");
    const locationStatus = common_vendor.ref("定位中...");
    const currentAddress = common_vendor.ref("正在获取位置信息...");
    const currentCoords = common_vendor.ref("");
    const locationDetails = common_vendor.ref({
      nearbyPOI: "",
      reference: "",
      addressComponent: null,
      pois: []
    });
    const currentMapType = common_vendor.ref("vector");
    const mapLayers = common_vendor.ref({
      shelter: null,
      // 避险点图层（自定义开关）
      search: null,
      // 搜索结果点图层（常规搜索）
      searchHighlight: null,
      // 搜索高亮单点
      route: null,
      // 路线图层
      routeMarkers: null
      // 起终点标记层
    });
    const routeMode = common_vendor.ref("driving");
    const routing = common_vendor.ref(false);
    const routeInfo = common_vendor.ref({ distance: 0, duration: 0 });
    const selectedDestination = common_vendor.ref(null);
    const mpCenter = common_vendor.ref({ lat: 39.9042, lng: 116.4074 });
    const mpScale = common_vendor.ref(12);
    const mpMarkers = common_vendor.ref([]);
    const mpPolylines = common_vendor.ref([]);
    let mpCtx = null;
    const getStatusClass = (status) => {
      switch (status) {
        case "已定位":
          return "status-success";
        case "定位中...":
          return "status-loading";
        case "定位失败":
          return "status-error";
        default:
          return "status-loading";
      }
    };
    const handleLocation = () => {
      common_vendor.index.showLoading({
        title: "定位中..."
      });
      common_vendor.index.getSetting({
        success: (res) => {
          if (res.authSetting["scope.userLocation"] !== false) {
            common_vendor.index.authorize({
              scope: "scope.userLocation",
              success: () => {
                common_vendor.index.__f__("log", "at pages/map/map.vue:275", "定位授权成功");
                tryDeviceLocation().then(() => {
                  common_vendor.index.__f__("log", "at pages/map/map.vue:277", "设备定位流程完成");
                }).catch((error) => {
                  common_vendor.index.__f__("warn", "at pages/map/map.vue:279", "设备定位失败，使用IP定位:", error);
                  fallbackToIPLocation();
                });
              },
              fail: () => {
                common_vendor.index.__f__("log", "at pages/map/map.vue:284", "用户拒绝定位授权，引导去设置");
                common_vendor.index.showModal({
                  title: "位置权限",
                  content: "需要获取您的地理位置，请在设置中开启位置权限",
                  confirmText: "去设置",
                  success: (modalRes) => {
                    if (modalRes.confirm) {
                      common_vendor.index.openSetting({
                        success: () => {
                          fallbackToIPLocation();
                        },
                        fail: () => {
                          fallbackToIPLocation();
                        }
                      });
                    } else {
                      fallbackToIPLocation();
                    }
                  }
                });
              }
            });
          } else {
            common_vendor.index.__f__("log", "at pages/map/map.vue:309", "用户已拒绝定位权限，使用IP定位");
            fallbackToIPLocation();
          }
        },
        fail: () => {
          fallbackToIPLocation();
        }
      });
    };
    const fallbackToIPLocation = () => {
      getLocationByIP().then((result) => {
        common_vendor.index.hideLoading();
        if (result && result.position) {
          updateMapCenter(result.position, result.geoInfo);
          try {
            checkNearbyDisasters();
          } catch (e) {
          }
          common_vendor.index.showToast({
            title: "IP定位成功",
            icon: "success",
            duration: 2e3
          });
        }
      }).catch((error) => {
        common_vendor.index.hideLoading();
        common_vendor.index.__f__("error", "at pages/map/map.vue:335", "IP定位也失败了:", error);
        locationStatus.value = "定位失败";
        currentAddress.value = "无法获取位置信息";
        currentCoords.value = "";
        common_vendor.index.showToast({
          title: "定位失败",
          icon: "error",
          duration: 3e3
        });
      });
    };
    const tryDeviceLocation = () => {
      return new Promise((resolve, reject) => {
        const tryGetLocation = (attempt = 1) => {
          const configs = [
            { type: "wgs84" },
            // 尝试WGS84坐标系
            { type: "gcj02" },
            // 尝试国测局坐标系
            { type: "wgs84", geocode: false }
            // 尝试不解析地址
          ];
          if (attempt > configs.length) {
            common_vendor.index.hideLoading();
            locationStatus.value = "定位失败";
            currentAddress.value = "无法获取位置信息";
            currentCoords.value = "";
            reject(new Error("设备定位所有方式都失败"));
            return;
          }
          const config = configs[attempt - 1];
          common_vendor.index.__f__("log", "at pages/map/map.vue:370", `尝试设备定位方式 ${attempt}:`, config);
          common_vendor.index.getLocation({
            ...config,
            success: (res) => {
              common_vendor.index.hideLoading();
              locationStatus.value = "已定位";
              currentCoords.value = `${res.longitude.toFixed(6)}, ${res.latitude.toFixed(6)}`;
              const position = { lat: res.latitude, lng: res.longitude };
              reverseGeocoding(res.latitude, res.longitude).then((geoResult) => {
                currentAddress.value = geoResult.address;
                locationDetails.value = {
                  nearbyPOI: geoResult.nearbyPOI,
                  reference: geoResult.reference,
                  addressComponent: geoResult.addressComponent,
                  pois: geoResult.pois
                };
                common_vendor.index.__f__("log", "at pages/map/map.vue:397", "设备定位逆地址解析成功:", geoResult);
                updateMapCenter(position);
                try {
                  checkNearbyDisasters();
                } catch (e) {
                }
                common_vendor.index.__f__("log", "at pages/map/map.vue:404", "设备定位成功，地图位置更新成功");
                common_vendor.index.showToast({
                  title: "设备定位成功",
                  icon: "success"
                });
                resolve();
              }).catch((geoError) => {
                common_vendor.index.__f__("warn", "at pages/map/map.vue:414", "设备定位逆地址解析失败，使用设备返回的地址:", geoError);
                if (res.address && config.geocode !== false) {
                  currentAddress.value = res.address;
                } else {
                  currentAddress.value = `经度: ${res.longitude.toFixed(6)}, 纬度: ${res.latitude.toFixed(6)}`;
                }
                updateMapCenter(position);
                common_vendor.index.__f__("log", "at pages/map/map.vue:428", "设备定位成功，地图位置更新成功");
                common_vendor.index.showToast({
                  title: "定位成功（地址解析部分失败）",
                  icon: "success",
                  duration: 3e3
                });
                resolve();
              });
            },
            fail: (err) => {
              common_vendor.index.__f__("error", "at pages/map/map.vue:441", `设备定位尝试 ${attempt} 失败:`, err);
              if (err.errMsg && err.errMsg.includes("translate coordinate system")) {
                common_vendor.index.__f__("log", "at pages/map/map.vue:445", "坐标系统转换失败，尝试下一种方式");
                setTimeout(() => {
                  tryGetLocation(attempt + 1);
                }, 500);
              } else if (err.errMsg && err.errMsg.includes("requiredPrivateInfos")) {
                common_vendor.index.hideLoading();
                common_vendor.index.__f__("warn", "at pages/map/map.vue:452", "定位权限未正确声明在 requiredPrivateInfos 中，请检查 manifest.json 配置");
                common_vendor.index.__f__("log", "at pages/map/map.vue:453", "解决方案：");
                common_vendor.index.__f__("log", "at pages/map/map.vue:454", '1. 在 manifest.json 的 mp-weixin 配置中添加 requiredPrivateInfos: ["getLocation"]');
                common_vendor.index.__f__("log", "at pages/map/map.vue:455", "2. 清理缓存并重新编译小程序");
                common_vendor.index.__f__("log", "at pages/map/map.vue:456", "3. 在微信公众平台配置隐私政策");
                common_vendor.index.showToast({
                  title: "权限配置问题，使用网络定位",
                  icon: "none",
                  duration: 2e3
                });
                getLocationByIP().then((result) => {
                  locationStatus.value = "已定位";
                  currentAddress.value = result.address || "IP定位成功";
                  currentCoords.value = result.coords || "";
                  if (result.position) {
                    try {
                      updateMapCenter(result.position, result.geoInfo);
                    } catch (_) {
                    }
                    try {
                      if (result.position.lat && result.position.lng)
                        mpCenter.value = { lat: result.position.lat, lng: result.position.lng };
                    } catch (_) {
                    }
                  }
                  resolve();
                }).catch((e) => {
                  reject(new Error("定位失败"));
                });
              } else {
                common_vendor.index.hideLoading();
                locationStatus.value = "定位失败";
                currentAddress.value = "无法获取位置信息";
                currentCoords.value = "";
                let errorMsg = "定位失败";
                if (err.errMsg) {
                  if (err.errMsg.includes("permission")) {
                    errorMsg = "请授权位置权限";
                  } else if (err.errMsg.includes("timeout")) {
                    errorMsg = "定位超时，请重试";
                  } else if (err.errMsg.includes("network")) {
                    errorMsg = "网络连接失败";
                  }
                }
                reject(new Error(errorMsg));
              }
            }
          });
        };
        tryGetLocation();
      });
    };
    const handleRoute = () => {
      if (!selectedDestination.value) {
        if (searchResults.value.length === 1) {
          selectedDestination.value = searchResults.value[0];
        } else {
          common_vendor.index.showToast({ title: "请先选择目标地点", icon: "none" });
          return;
        }
      }
      planRouteTo(selectedDestination.value);
    };
    const getDistanceMeters = (lat1, lng1, lat2, lng2) => {
      const toRad = (d) => d * Math.PI / 180;
      const R = 6371e3;
      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return Math.round(R * c);
    };
    function promptEmergencyHelp() {
      common_vendor.index.showModal({
        title: "紧急求助",
        content: "将向紧急联系人发送求助信息（示例）。是否继续？",
        confirmText: "发送",
        cancelText: "取消",
        success: (res) => {
          if (res.confirm) {
            common_vendor.index.showToast({ title: "已发出求助信号", icon: "none" });
          }
        }
      });
    }
    async function navigateToNearestShelter() {
      var _a, _b, _c;
      try {
        let list = Array.isArray((_a = services_sharedData.shelters) == null ? void 0 : _a.value) ? services_sharedData.shelters.value : [];
        if (!list.length) {
          try {
            await handleShelter();
          } catch (e) {
          }
          list = Array.isArray((_b = services_sharedData.shelters) == null ? void 0 : _b.value) ? services_sharedData.shelters.value : [];
        }
        if (!list.length) {
          common_vendor.index.showToast({ title: "附近暂无避险点", icon: "none" });
          return;
        }
        const withLoc = list.filter((s) => s && s.location && typeof s.location.lat === "number" && typeof s.location.lng === "number");
        if (!withLoc.length) {
          common_vendor.index.showToast({ title: "避险点坐标缺失", icon: "none" });
          return;
        }
        let centerLat = null;
        let centerLng = null;
        if (currentPosition && typeof currentPosition.lat === "number") {
          centerLat = currentPosition.lat;
          centerLng = currentPosition.lng;
        } else if (mpCenter.value) {
          centerLat = mpCenter.value.lat;
          centerLng = mpCenter.value.lng;
        }
        const ranked = withLoc.map((s) => {
          const d = typeof s.distanceMeters === "number" && s.distanceMeters > 0 ? s.distanceMeters : typeof centerLat === "number" && typeof centerLng === "number" ? getDistanceMeters(centerLat, centerLng, s.location.lat, s.location.lng) : Number.POSITIVE_INFINITY;
          return { s, d };
        }).sort((a, b) => a.d - b.d);
        const nearest = (_c = ranked[0]) == null ? void 0 : _c.s;
        if (!nearest) {
          common_vendor.index.showToast({ title: "无法获取最近避险点", icon: "none" });
          return;
        }
        selectedDestination.value = { ...nearest, title: nearest.name };
        await planRouteTo(selectedDestination.value);
      } catch (e) {
        common_vendor.index.__f__("warn", "at pages/map/map.vue:596", "导航到最近避险点失败:", e);
        common_vendor.index.showToast({ title: "导航失败", icon: "none" });
      }
    }
    async function checkNearbyDisasters() {
      var _a;
      try {
        let centerLat = null;
        let centerLng = null;
        if (currentPosition && typeof currentPosition.lat === "number") {
          centerLat = currentPosition.lat;
          centerLng = currentPosition.lng;
        } else if (mpCenter.value) {
          centerLat = mpCenter.value.lat;
          centerLng = mpCenter.value.lng;
        }
        if (typeof centerLat !== "number" || typeof centerLng !== "number")
          return;
        const list = Array.isArray((_a = services_sharedData.alerts) == null ? void 0 : _a.value) ? services_sharedData.alerts.value : [];
        const candidates = list.filter((a) => a && a.location && typeof a.location.lat === "number" && typeof a.location.lng === "number");
        if (!candidates.length)
          return;
        const enriched = candidates.map((a) => ({
          ...a,
          _distance: getDistanceMeters(centerLat, centerLng, a.location.lat, a.location.lng)
        })).sort((a, b) => a._distance - b._distance);
        const within5 = enriched.filter((x) => x._distance <= 5e3);
        if (within5.length) {
          const nearest = within5[0];
          common_vendor.index.showModal({
            title: "高风险灾害预警",
            content: `附近${nearest._distance < 1e3 ? `${Math.round(nearest._distance)}米` : `${(nearest._distance / 1e3).toFixed(1)}公里`}发生：${nearest.title}
${nearest.description || ""}
是否需要紧急求助？`,
            confirmText: "紧急求助",
            cancelText: "稍后",
            success: (res) => {
              if (res.confirm) {
                promptEmergencyHelp();
              }
              common_vendor.index.showModal({
                title: "前往避险点",
                content: "是否导航到最近避险点？",
                confirmText: "去导航",
                cancelText: "取消",
                success: (res2) => {
                  if (res2.confirm)
                    navigateToNearestShelter();
                }
              });
            }
          });
          return;
        }
        const within10 = enriched.filter((x) => x._distance <= 1e4);
        if (within10.length) {
          const nearest = within10[0];
          common_vendor.index.showModal({
            title: "中风险预警",
            content: `附近${nearest._distance < 1e3 ? `${Math.round(nearest._distance)}米` : `${(nearest._distance / 1e3).toFixed(1)}公里`}发生：${nearest.title}
${nearest.description || ""}`,
            showCancel: false
          });
        }
      } catch (e) {
        common_vendor.index.__f__("warn", "at pages/map/map.vue:658", "灾害检测失败:", e);
      }
    }
    const handleShelter = async () => {
      try {
        let centerLat = null;
        let centerLng = null;
        if (currentPosition && typeof currentPosition.lat === "number") {
          centerLat = currentPosition.lat;
          centerLng = currentPosition.lng;
        } else if (mpCenter.value) {
          centerLat = mpCenter.value.lat;
          centerLng = mpCenter.value.lng;
        }
        if (typeof centerLat !== "number" || typeof centerLng !== "number") {
          common_vendor.index.showToast({ title: "请先定位获取当前位置", icon: "none" });
          return;
        }
        common_vendor.index.showLoading({ title: "正在查询附近避险点" });
        const { queryNearbyShelters } = await "../../services/location.js";
        const enriched = await queryNearbyShelters({
          lat: centerLat,
          lng: centerLng,
          forceRefresh: false
          // 允许使用缓存
        });
        try {
          if (mapLayers.value.shelter) {
            try {
              mapLayers.value.shelter.setMap(null);
            } catch (e) {
            }
            mapLayers.value.shelter = null;
            createShelterLayer();
          }
        } catch (e) {
        }
        const listForCard = enriched.map((item, idx) => ({
          id: item.id || `${Date.now()}-${idx}`,
          name: item.title,
          address: item.address || "",
          distance: formatDistance(item.distanceMeters),
          distanceMeters: item.distanceMeters,
          location: item.location,
          status: "open",
          statusText: "可用",
          source: "qqmap"
        }));
        services_sharedData.replaceShelters(listForCard);
        if (!listForCard.length) {
          common_vendor.index.showToast({ title: "附近暂无避险点", icon: "none", duration: 2e3 });
        } else {
          common_vendor.index.showToast({ title: `发现${listForCard.length}个避险点`, icon: "success", duration: 1500 });
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:722", "查询避险点失败:", e);
        const errorMsg = e.message || "查询失败";
        let userMsg = "避险点查询失败";
        if (errorMsg.includes("请求过于频繁")) {
          userMsg = errorMsg;
        } else if (errorMsg.includes("请求量已达到上限") || errorMsg.includes("配额")) {
          userMsg = "服务繁忙，请稍后再试";
        } else if (errorMsg.includes("网络")) {
          userMsg = "网络连接失败，请检查网络";
        } else if (errorMsg.includes("超时")) {
          userMsg = "请求超时，请重试";
        }
        common_vendor.index.showToast({ title: userMsg, icon: "none", duration: 2500 });
      } finally {
        common_vendor.index.hideLoading();
      }
    };
    const switchToVectorMap = () => {
      try {
        if (mapLayers.value.shelter) {
          mpMarkers.value = [];
          mapLayers.value.shelter = null;
        }
        currentMapType.value = "vector";
        setTimeout(() => {
          if (mpCtx) {
            try {
              mpCtx.moveToLocation({
                latitude: mpCenter.value.lat,
                longitude: mpCenter.value.lng,
                success: () => {
                  common_vendor.index.__f__("log", "at pages/map/map.vue:768", "标准地图切换并重新定位成功");
                }
              });
            } catch (e) {
              common_vendor.index.__f__("warn", "at pages/map/map.vue:772", "地图重新定位失败:", e);
            }
          }
        }, 100);
        common_vendor.index.showToast({
          title: "已切换到标准地图",
          icon: "success"
        });
        common_vendor.index.__f__("log", "at pages/map/map.vue:782", "切换到标准地图成功");
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:784", "切换到标准地图失败:", error);
        common_vendor.index.showToast({
          title: "标准地图切换失败",
          icon: "error"
        });
      }
    };
    const toggleShelterLayer = () => {
      try {
        if (!mapLayers.value.shelter) {
          createShelterLayer();
          common_vendor.index.showToast({
            title: "已显示避险点",
            icon: "success"
          });
          common_vendor.index.__f__("log", "at pages/map/map.vue:809", "避险点图层已开启");
        } else {
          mpMarkers.value = [];
          mapLayers.value.shelter = null;
          common_vendor.index.showToast({
            title: "已隐藏避险点",
            icon: "success"
          });
          common_vendor.index.__f__("log", "at pages/map/map.vue:820", "避险点图层已关闭");
        }
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:823", "避险点图层切换失败:", error);
        common_vendor.index.showToast({
          title: "避险点图层功能异常",
          icon: "none",
          duration: 2e3
        });
      }
    };
    const createShelterLayer = () => {
      var _a, _b, _c;
      try {
        const items = Array.isArray((_a = services_sharedData.shelters) == null ? void 0 : _a.value) ? services_sharedData.shelters.value : [];
        mpMarkers.value = items.map((s, idx) => {
          var _a2, _b2;
          return {
            id: Number(s.id || idx + 1),
            latitude: (_a2 = s.location) == null ? void 0 : _a2.lat,
            longitude: (_b2 = s.location) == null ? void 0 : _b2.lng,
            width: 22,
            height: 22,
            zIndex: 1,
            // 设置较低层级，不遮挡定位标记
            callout: { content: s.name || "", display: "BYCLICK" }
          };
        });
        if (items[0])
          mpCenter.value = { lat: (_b = items[0].location) == null ? void 0 : _b.lat, lng: (_c = items[0].location) == null ? void 0 : _c.lng };
        mapLayers.value.shelter = true;
        common_vendor.index.__f__("log", "at pages/map/map.vue:847", "避险点图层创建成功，标记数量:", items.length);
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:849", "创建避险点图层失败:", error);
        throw error;
      }
    };
    const searchResults = common_vendor.ref([]);
    const isSearching = common_vendor.ref(false);
    const searchError = common_vendor.ref("");
    const suggestList = common_vendor.ref([]);
    const suggestLoading = common_vendor.ref(false);
    const showSuggest = common_vendor.ref(false);
    const searchHistory = common_vendor.ref([]);
    const showSearchHistory = common_vendor.ref(false);
    const initSearchHistory = () => {
      try {
        const history = common_vendor.index.getStorageSync("map_search_history");
        if (history) {
          searchHistory.value = JSON.parse(history);
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:873", "加载搜索历史失败:", e);
      }
    };
    const saveSearchHistory = (keyword) => {
      if (!keyword || keyword.trim() === "")
        return;
      const trimmedKeyword = keyword.trim();
      const newHistory = searchHistory.value.filter((item) => item !== trimmedKeyword);
      newHistory.unshift(trimmedKeyword);
      if (newHistory.length > 10) {
        newHistory.pop();
      }
      searchHistory.value = newHistory;
      try {
        common_vendor.index.setStorageSync("map_search_history", JSON.stringify(newHistory));
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:899", "保存搜索历史失败:", e);
      }
    };
    const clearSearchLayers = () => {
      if (!mapLayers.value.shelter) {
        mpMarkers.value = [];
      }
      mapLayers.value.search = null;
      mapLayers.value.searchHighlight = null;
    };
    const renderSearchResultsOnMap = (results) => {
      common_vendor.index.__f__("log", "at pages/map/map.vue:915", "🗺️ 开始在地图上渲染搜索结果:", results);
      if (!results || results.length === 0) {
        common_vendor.index.__f__("warn", "at pages/map/map.vue:917", "⚠️ 没有搜索结果需要渲染");
        return;
      }
      try {
        const markers = results.map((item, idx) => {
          if (!item.location || typeof item.location.lat !== "number" || typeof item.location.lng !== "number") {
            common_vendor.index.__f__("error", "at pages/map/map.vue:924", "❌ 地点缺少有效坐标:", item);
            return null;
          }
          return {
            id: Number(item.id || idx + 1e3),
            latitude: item.location.lat,
            longitude: item.location.lng,
            width: 20,
            height: 20,
            zIndex: 2,
            // 搜索结果层级稍高于避险点，但低于定位标记
            callout: { content: item.title || "", display: "BYCLICK" }
          };
        }).filter((marker) => marker !== null);
        common_vendor.index.__f__("log", "at pages/map/map.vue:939", "📍 生成的地图标记:", markers);
        mpMarkers.value = markers;
        if (results[0] && results[0].location) {
          const newCenter = { lat: results[0].location.lat, lng: results[0].location.lng };
          common_vendor.index.__f__("log", "at pages/map/map.vue:944", "🎯 地图中心更新为:", newCenter);
          mpCenter.value = newCenter;
          mpScale.value = Math.max(12, mpScale.value);
          common_vendor.index.__f__("log", "at pages/map/map.vue:947", "🔍 地图缩放级别:", mpScale.value);
        }
        common_vendor.index.__f__("log", "at pages/map/map.vue:950", "✅ 地图渲染完成");
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:952", "❌ 地图渲染失败:", e);
      }
    };
    const highlightSearchItem = (item) => {
      common_vendor.index.__f__("log", "at pages/map/map.vue:958", "⭐ 开始高亮搜索地点:", item);
      if (!item) {
        common_vendor.index.__f__("warn", "at pages/map/map.vue:961", "⚠️ 没有地点信息需要高亮");
        return;
      }
      if (!item.location || typeof item.location.lat !== "number" || typeof item.location.lng !== "number") {
        common_vendor.index.__f__("error", "at pages/map/map.vue:966", "❌ 地点缺少有效坐标，无法高亮:", item.location);
        return;
      }
      try {
        const centerId = 999999;
        const others = (mpMarkers.value || []).filter((m) => Number(m.id) !== centerId);
        const newCenter = { lat: item.location.lat, lng: item.location.lng };
        common_vendor.index.__f__("log", "at pages/map/map.vue:975", "🎯 高亮地点中心:", newCenter);
        mpCenter.value = newCenter;
        mpScale.value = Math.max(15, mpScale.value);
        const highlightMarker = {
          id: centerId,
          latitude: mpCenter.value.lat,
          longitude: mpCenter.value.lng,
          width: 28,
          height: 28,
          zIndex: 3,
          // 高亮标记层级较高，但仍低于定位标记
          callout: { content: item.title || "", display: "ALWAYS" }
        };
        mpMarkers.value = [...others, highlightMarker];
        common_vendor.index.__f__("log", "at pages/map/map.vue:990", "✅ 地点高亮完成，标记数量:", mpMarkers.value.length);
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:992", "❌ 高亮地点失败:", e);
      }
    };
    const handleSearch = async () => {
      const keyword = searchText.value.trim();
      if (!keyword)
        return;
      showSuggest.value = false;
      showSearchHistory.value = false;
      isSearching.value = true;
      searchError.value = "";
      saveSearchHistory(keyword);
      try {
        const center = mpCenter.value;
        const location = center ? { lat: center.lat, lng: center.lng } : currentPosition ? { lat: currentPosition.lat, lng: currentPosition.lng } : null;
        const { data } = await services_qqmap.searchPlaces({ keyword, location, radius: 5e3, pageSize: 20, pageIndex: 1 });
        const isShelterKeyword = keyword.includes("避难场所");
        if (isShelterKeyword && Array.isArray(data) && data.length) {
          const target = data[0];
          selectedDestination.value = target;
          await planRouteTo(target);
          closeSearchPanels(true);
        } else {
          searchResults.value = data;
          renderSearchResultsOnMap(data);
          if (data.length === 0) {
            common_vendor.index.showToast({ title: "无搜索结果", icon: "none", duration: 2e3 });
          } else {
            common_vendor.index.showToast({ title: `找到${data.length}个结果`, icon: "success", duration: 1500 });
          }
        }
      } catch (e) {
        searchError.value = e.message || "搜索失败";
        common_vendor.index.showToast({ title: searchError.value, icon: "none" });
      } finally {
        isSearching.value = false;
      }
    };
    const clearSearch = () => {
      searchText.value = "";
      showSuggest.value = false;
      showSearchHistory.value = false;
      suggestList.value = [];
      searchResults.value = [];
      clearSearchLayers();
    };
    const selectHistoryItem = (keyword) => {
      searchText.value = keyword;
      showSearchHistory.value = false;
      handleSearch();
    };
    const clearSearchHistory = () => {
      common_vendor.index.showModal({
        title: "确认清空",
        content: "确定要清空所有搜索历史吗？",
        success: (res) => {
          if (res.confirm) {
            searchHistory.value = [];
            try {
              common_vendor.index.removeStorageSync("map_search_history");
              common_vendor.index.showToast({
                title: "已清空",
                icon: "success"
              });
            } catch (e) {
              common_vendor.index.__f__("error", "at pages/map/map.vue:1072", "清空搜索历史失败:", e);
            }
          }
        }
      });
    };
    const formatDistance = (distance) => {
      if (!distance || typeof distance !== "number" || distance <= 0)
        return "—";
      if (distance < 1e3)
        return `${Math.round(distance)}米`;
      const km = distance / 1e3;
      const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10;
      return `${value}公里`;
    };
    const selectSearchResult = (item) => {
      common_vendor.index.__f__("log", "at pages/map/map.vue:1092", "🎯 选择搜索结果:", item);
      try {
        searchResults.value = [item];
        renderSearchResultsOnMap([item]);
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:1099", "❌ 刷新搜索结果失败:", e);
      }
      try {
        highlightSearchItem(item);
        selectedDestination.value = item;
        common_vendor.index.__f__("log", "at pages/map/map.vue:1106", "✅ 地点选择和高亮完成");
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:1108", "❌ 高亮地点失败:", e);
      }
    };
    let suggestTimer = null;
    const onSearchInput = (e) => {
      var _a;
      const val = typeof e === "string" ? e : ((_a = e == null ? void 0 : e.detail) == null ? void 0 : _a.value) ?? searchText.value;
      searchText.value = val;
      if (!val.trim()) {
        suggestList.value = [];
        showSuggest.value = false;
        showSearchHistory.value = true;
        return;
      }
      showSuggest.value = true;
      showSearchHistory.value = false;
      if (suggestTimer)
        clearTimeout(suggestTimer);
      suggestTimer = setTimeout(async () => {
        try {
          suggestLoading.value = true;
          const center = mpCenter.value;
          const location = center ? { lat: center.lat, lng: center.lng } : null;
          const data = await services_qqmap.suggestPlaces({ keyword: val, location });
          suggestList.value = data;
        } catch (e2) {
          common_vendor.index.__f__("error", "at pages/map/map.vue:1135", "获取搜索建议失败:", e2);
          suggestList.value = [];
        } finally {
          suggestLoading.value = false;
        }
      }, 250);
    };
    const onSelectSuggest = async (item) => {
      const keyword = item.title || item.name || item.address || "";
      common_vendor.index.__f__("log", "at pages/map/map.vue:1145", "🔍 点击搜索建议:", keyword, item);
      searchText.value = keyword;
      showSuggest.value = false;
      showSearchHistory.value = false;
      saveSearchHistory(keyword);
      let fullItem = null;
      if (item.location && typeof item.location.lat === "number" && typeof item.location.lng === "number") {
        fullItem = {
          id: item.id || `suggest-${Date.now()}`,
          title: item.title || keyword,
          address: item.address || "",
          category: item.category || "",
          location: { lat: item.location.lat, lng: item.location.lng }
        };
        common_vendor.index.__f__("log", "at pages/map/map.vue:1166", "✅ 建议已包含坐标，直接使用:", fullItem);
      }
      if (!fullItem) {
        try {
          const center = mpCenter.value;
          common_vendor.index.__f__("log", "at pages/map/map.vue:1173", "📍 建议无坐标，使用搜索API查询:", keyword);
          const { data } = await services_qqmap.searchPlaces({
            keyword,
            location: center ? { lat: center.lat, lng: center.lng } : null,
            pageSize: 5,
            // 增加结果数量，提高匹配概率
            pageIndex: 1
          });
          common_vendor.index.__f__("log", "at pages/map/map.vue:1182", "🔍 搜索API返回数据:", data);
          if (data && data.length > 0) {
            fullItem = data.find((d) => d.title === keyword) || data[0];
            common_vendor.index.__f__("log", "at pages/map/map.vue:1187", "📍 获取到的完整地点信息:", fullItem);
          } else {
            common_vendor.index.__f__("warn", "at pages/map/map.vue:1189", "⚠️ 搜索返回数据为空");
            common_vendor.index.showToast({ title: "未找到该地点信息", icon: "none", duration: 2e3 });
            return;
          }
        } catch (e) {
          common_vendor.index.__f__("error", "at pages/map/map.vue:1194", "❌ 搜索地点失败:", e);
          common_vendor.index.showToast({ title: "搜索失败，请重试", icon: "none" });
          return;
        }
      }
      if (!fullItem || !fullItem.location || typeof fullItem.location.lat !== "number" || typeof fullItem.location.lng !== "number") {
        common_vendor.index.__f__("error", "at pages/map/map.vue:1202", "❌ 地点信息缺少有效坐标:", fullItem);
        common_vendor.index.showToast({ title: "该地点无坐标信息", icon: "none" });
        return;
      }
      const isShelter = (fullItem.title || "").includes("避难场所");
      if (isShelter) {
        common_vendor.index.__f__("log", "at pages/map/map.vue:1210", "🏠 检测到避险点，开始规划路线");
        selectedDestination.value = fullItem;
        planRouteTo(fullItem);
        closeSearchPanels(true);
      } else {
        common_vendor.index.__f__("log", "at pages/map/map.vue:1215", "🗺️ 普通地点，在地图上标记");
        searchResults.value = [fullItem];
        renderSearchResultsOnMap([fullItem]);
        selectSearchResult(fullItem);
        common_vendor.index.__f__("log", "at pages/map/map.vue:1219", "✅ 地点标记完成");
      }
    };
    const setRouteMode = async (mode) => {
      if (mode !== "driving" && mode !== "walking")
        return;
      if (routeMode.value === mode)
        return;
      routeMode.value = mode;
      if (selectedDestination.value && mapLayers.value.route) {
        await planRouteTo(selectedDestination.value);
      }
    };
    const handleReset = () => {
      try {
        closeSearchPanels(true);
      } catch (e) {
        try {
          if (mapLayers.value.search)
            mapLayers.value.search.setMap(null);
        } catch (e2) {
        }
        mapLayers.value.search = null;
        try {
          if (mapLayers.value.searchHighlight)
            mapLayers.value.searchHighlight.setMap(null);
        } catch (e3) {
        }
        mapLayers.value.searchHighlight = null;
      }
      searchText.value = "";
      clearRouteLayers();
      selectedDestination.value = null;
      routeInfo.value = { distance: 0, duration: 0 };
      common_vendor.index.showToast({ title: "已清空", icon: "none" });
    };
    const clearRouteLayers = () => {
      mpPolylines.value = [];
      if (mpMarkers.value && mpMarkers.value.length > 0) {
        mpMarkers.value = mpMarkers.value.filter(
          (marker) => Number(marker.id) !== 10001 && Number(marker.id) !== 10002
        );
      }
      mapLayers.value.route = null;
      mapLayers.value.routeMarkers = null;
    };
    const drawRouteOnMap = (paths, from, to) => {
      clearRouteLayers();
      if (!paths || paths.length === 0)
        return;
      try {
        mpPolylines.value = [
          {
            points: paths.map((p) => ({ latitude: p.lat, longitude: p.lng })),
            color: "#007AFF",
            width: 6,
            borderColor: "#FFFFFF",
            borderWidth: 2
          }
        ];
        const routeMarkers = [];
        if (from) {
          routeMarkers.push({
            id: 10001,
            latitude: from.lat,
            longitude: from.lng,
            width: 30,
            height: 30,
            zIndex: 4,
            // 路线起点层级较高
            callout: { content: "起点", display: "BYCLICK" }
          });
        }
        if (to) {
          routeMarkers.push({
            id: 10002,
            latitude: to.lat,
            longitude: to.lng,
            width: 30,
            height: 30,
            zIndex: 4,
            // 路线终点层级较高
            callout: { content: "终点", display: "BYCLICK" }
          });
        }
        const existingMarkers = mpMarkers.value || [];
        mpMarkers.value = [...existingMarkers, ...routeMarkers];
        mapLayers.value.route = true;
        if (paths.length > 0) {
          const latitudes = paths.map((p) => p.lat);
          const longitudes = paths.map((p) => p.lng);
          const minLat = Math.min(...latitudes);
          const maxLat = Math.max(...latitudes);
          const minLng = Math.min(...longitudes);
          const maxLng = Math.max(...longitudes);
          mpCenter.value = {
            lat: (minLat + maxLat) / 2,
            lng: (minLng + maxLng) / 2
          };
          const latRange = maxLat - minLat;
          const lngRange = maxLng - minLng;
          const maxRange = Math.max(latRange, lngRange);
          if (maxRange > 0.1) {
            mpScale.value = 8;
          } else if (maxRange > 0.05) {
            mpScale.value = 10;
          } else if (maxRange > 0.01) {
            mpScale.value = 12;
          } else {
            mpScale.value = 14;
          }
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:1349", "绘制路线失败:", e);
      }
    };
    const planRouteTo = async (item) => {
      var _a, _b;
      if (!item || !item.location)
        return;
      const to = { lat: item.location.lat, lng: item.location.lng };
      let from = null;
      if (currentPosition) {
        from = { lat: currentPosition.lat || ((_a = currentPosition.getLat) == null ? void 0 : _a.call(currentPosition)), lng: currentPosition.lng || ((_b = currentPosition.getLng) == null ? void 0 : _b.call(currentPosition)) };
      } else if (mpCenter.value) {
        from = { lat: mpCenter.value.lat, lng: mpCenter.value.lng };
      }
      if (!from) {
        common_vendor.index.showToast({ title: "缺少起点位置，请先定位", icon: "none" });
        return;
      }
      try {
        routing.value = true;
        const { paths, distance, duration } = await services_qqmapDirections.getRoute({ from, to, mode: routeMode.value });
        routeInfo.value = { distance, duration };
        drawRouteOnMap(paths, from, to);
        common_vendor.index.showToast({ title: "路线已规划", icon: "success" });
      } catch (e) {
        common_vendor.index.showToast({ title: e.message || "路线规划失败", icon: "none" });
      } finally {
        routing.value = false;
      }
    };
    const navigateWithLocation = async (target) => {
      try {
        let hasPos = currentPosition && typeof currentPosition.lat === "number" && typeof currentPosition.lng === "number";
        if (!hasPos) {
          try {
            await tryDeviceLocation();
            hasPos = currentPosition && typeof currentPosition.lat === "number";
          } catch (_) {
            try {
              await getLocationByIP();
            } catch (_2) {
            }
          }
        }
        selectedDestination.value = { ...target, title: target.name };
        await planRouteTo(selectedDestination.value);
      } catch (e) {
        common_vendor.index.showToast({ title: "定位或导航失败", icon: "none" });
      }
    };
    const closeSearchPanels = (clearLayersFlag = false) => {
      showSuggest.value = false;
      searchResults.value = [];
      if (clearLayersFlag)
        clearSearchLayers();
    };
    const selectShelter = (shelter) => {
      if (!shelter || !shelter.location) {
        common_vendor.index.showToast({ title: "目标无有效坐标", icon: "none" });
        return;
      }
      selectedDestination.value = { ...shelter, title: shelter.name };
      planRouteTo(selectedDestination.value);
    };
    let currentPosition = null;
    const onMPMarkerTap = (e) => {
      var _a, _b;
      try {
        const markerId = (_a = e == null ? void 0 : e.detail) == null ? void 0 : _a.markerId;
        if (!markerId)
          return;
        const numId = Number(markerId);
        const item = (searchResults.value || []).find((r) => Number(r.id || r._id) === numId);
        if (item) {
          selectedDestination.value = item;
          planRouteTo(item);
          return;
        }
        const s = (((_b = services_sharedData.shelters) == null ? void 0 : _b.value) || []).find((x) => Number(x.id) === numId);
        if (s)
          selectShelter(s);
      } catch (_) {
      }
    };
    const onMapUpdated = (e) => {
      common_vendor.index.__f__("log", "at pages/map/map.vue:1444", "📍 地图更新:", e);
      if (mpCtx && e.type === "end") {
        try {
          mpCtx.moveToLocation({
            success: () => {
              common_vendor.index.__f__("log", "at pages/map/map.vue:1450", "✅ 地图更新后定位成功");
            }
          });
        } catch (err) {
          common_vendor.index.__f__("log", "at pages/map/map.vue:1454", "移动到定位失败:", err);
        }
      }
    };
    const updateMapCenter = (position, geoInfo) => {
      try {
        currentPosition = position;
        mpCenter.value = { lat: position.lat, lng: position.lng };
        common_vendor.index.__f__("log", "at pages/map/map.vue:1464", "地图中心更新成功");
      } catch (error) {
        common_vendor.index.__f__("warn", "at pages/map/map.vue:1466", "地图中心更新失败:", error);
      }
    };
    const reverseGeocoding = (lat, lng) => {
      return new Promise((resolve, reject) => {
        const apiBase = "https://apis.map.qq.com/ws";
        const key = "HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW";
        const url = `${apiBase}/geocoder/v1/?location=${lat},${lng}&key=${key}&get_poi=1&poi_options=radius=1000;policy=2;orderby=_distance`;
        common_vendor.index.request({
          url,
          method: "GET",
          timeout: 1e4,
          // 10秒超时
          success: (res) => {
            common_vendor.index.__f__("log", "at pages/map/map.vue:1698", "逆地址解析API响应:", res.data);
            if (res.statusCode !== 200) {
              reject(new Error(`HTTP错误: ${res.statusCode}`));
              return;
            }
            if (!res.data) {
              reject(new Error("响应数据为空"));
              return;
            }
            if (res.data.status === 0) {
              const result = res.data.result;
              let detailedAddress = "";
              let formattedAddress = "";
              if (result.formatted_addresses && result.formatted_addresses.recommend) {
                formattedAddress = result.formatted_addresses.recommend;
                detailedAddress = formattedAddress;
              } else if (result.address) {
                detailedAddress = result.address;
                formattedAddress = result.address;
              }
              if (result.address_component) {
                const addr = result.address_component;
                const fullAddress = `${addr.province}${addr.city}${addr.district || ""}${addr.street || ""}${addr.street_number || ""}`;
                if (!detailedAddress || detailedAddress.length < fullAddress.length) {
                  detailedAddress = fullAddress;
                }
              }
              let nearbyPOI = "";
              if (result.pois && result.pois.length > 0) {
                const closestPOI = result.pois[0];
                nearbyPOI = `附近：${closestPOI.title}(${closestPOI._distance}m)`;
              }
              let reference = "";
              if (result.address_reference) {
                if (result.address_reference.landmark_l1) {
                  reference = result.address_reference.landmark_l1.title;
                } else if (result.address_reference.famous_area) {
                  reference = result.address_reference.famous_area.title;
                } else if (result.address_reference.business_area) {
                  reference = result.address_reference.business_area.title;
                }
              }
              resolve({
                address: detailedAddress || `经度: ${lng.toFixed(6)}, 纬度: ${lat.toFixed(6)}`,
                formattedAddress,
                nearbyPOI,
                reference,
                addressComponent: result.address_component,
                pois: result.pois || []
              });
            } else {
              let errorMessage = `逆地址解析失败 (${res.data.status})`;
              if (res.data.message) {
                errorMessage += `: ${res.data.message}`;
              }
              switch (res.data.status) {
                case 121:
                  errorMessage = "API密钥无效";
                  break;
                case 122:
                  errorMessage = "API请求配额用尽";
                  break;
                case 123:
                  errorMessage = "API没有权限";
                  break;
                case 311:
                  errorMessage = "坐标格式错误";
                  break;
                case 310:
                  errorMessage = "请求参数错误";
                  break;
              }
              reject(new Error(errorMessage));
            }
          },
          fail: (err) => {
            common_vendor.index.__f__("error", "at pages/map/map.vue:1795", "逆地址解析请求失败:", err);
            let errorMessage = "网络请求失败";
            if (err.errMsg) {
              if (err.errMsg.includes("timeout")) {
                errorMessage = "请求超时，请检查网络连接";
              } else if (err.errMsg.includes("network")) {
                errorMessage = "网络连接失败";
              } else if (err.errMsg.includes("abort")) {
                errorMessage = "请求被取消";
              }
            }
            reject(new Error(errorMessage));
          }
        });
      });
    };
    const getLocationByIP = () => {
      return new Promise((resolve, reject) => {
        const apiBase = "https://apis.map.qq.com/ws";
        const key = "HEZBZ-LHL3M-UO66E-6DDFU-YS5FZ-4JFWW";
        const url = `${apiBase}/location/v1/ip?key=${key}`;
        common_vendor.index.request({
          url,
          method: "GET",
          timeout: 8e3,
          // 8秒超时
          success: (res) => {
            common_vendor.index.__f__("log", "at pages/map/map.vue:1830", "IP定位API响应:", res.data);
            if (res.statusCode !== 200) {
              reject(new Error(`HTTP错误: ${res.statusCode}`));
              return;
            }
            if (!res.data) {
              reject(new Error("IP定位响应数据为空"));
              return;
            }
            if (res.data.status === 0) {
              const result = res.data.result;
              const location = result.location;
              if (!location || !location.lat || !location.lng) {
                reject(new Error("IP定位返回的坐标信息无效"));
                return;
              }
              const position = { lat: location.lat, lng: location.lng };
              reverseGeocoding(location.lat, location.lng).then((geoResult) => {
                locationStatus.value = "已定位";
                currentCoords.value = `${location.lng.toFixed(6)}, ${location.lat.toFixed(6)}`;
                currentAddress.value = geoResult.address;
                locationDetails.value = {
                  nearbyPOI: geoResult.nearbyPOI,
                  reference: geoResult.reference,
                  addressComponent: geoResult.addressComponent,
                  pois: geoResult.pois
                };
                common_vendor.index.__f__("log", "at pages/map/map.vue:1869", "IP定位逆地址解析成功:", geoResult);
                resolve({
                  position,
                  address: geoResult.address,
                  coords: currentCoords.value,
                  geoInfo: geoResult
                });
              }).catch((geoError) => {
                common_vendor.index.__f__("warn", "at pages/map/map.vue:1878", "IP定位逆地址解析失败，使用IP定位返回的地址:", geoError);
                locationStatus.value = "已定位";
                currentCoords.value = `${location.lng.toFixed(6)}, ${location.lat.toFixed(6)}`;
                if (result.ad_info) {
                  const adInfo = result.ad_info;
                  currentAddress.value = `${adInfo.nation} ${adInfo.province} ${adInfo.city} ${adInfo.district}`;
                } else {
                  currentAddress.value = `经度: ${location.lng.toFixed(6)}, 纬度: ${location.lat.toFixed(6)}`;
                }
                resolve({
                  position,
                  address: currentAddress.value,
                  coords: currentCoords.value
                });
              });
            } else {
              let errorMessage = `IP定位失败 (${res.data.status})`;
              if (res.data.message) {
                errorMessage += `: ${res.data.message}`;
              }
              switch (res.data.status) {
                case 121:
                  errorMessage = "API密钥无效";
                  break;
                case 122:
                  errorMessage = "API请求配额用尽";
                  break;
                case 123:
                  errorMessage = "API没有权限";
                  break;
                case 311:
                  errorMessage = "IP地址格式错误";
                  break;
                case 310:
                  errorMessage = "请求参数错误";
                  break;
              }
              reject(new Error(errorMessage));
            }
          },
          fail: (err) => {
            common_vendor.index.__f__("error", "at pages/map/map.vue:1929", "IP定位请求失败:", err);
            let errorMessage = "IP定位网络请求失败";
            if (err.errMsg) {
              if (err.errMsg.includes("timeout")) {
                errorMessage = "IP定位请求超时，请检查网络连接";
              } else if (err.errMsg.includes("network")) {
                errorMessage = "IP定位网络连接失败";
              } else if (err.errMsg.includes("abort")) {
                errorMessage = "IP定位请求被取消";
              }
            }
            reject(new Error(errorMessage));
          }
        });
      });
    };
    const initMap = () => {
      try {
        mpCtx = common_vendor.index.createMapContext("wx-map");
        common_vendor.index.__f__("log", "at pages/map/map.vue:1953", "微信小程序地图上下文已创建");
        setTimeout(() => {
          if (mpCtx) {
            try {
              mpCtx.moveToLocation({
                success: () => {
                  common_vendor.index.__f__("log", "at pages/map/map.vue:1961", "✅ 已移动到用户位置（真机上会显示蓝色定位标记）");
                },
                fail: (err) => {
                  common_vendor.index.__f__("log", "at pages/map/map.vue:1964", "⚠️ 移动到用户位置失败:", err);
                  common_vendor.index.__f__("log", "at pages/map/map.vue:1965", "💡 提示：开发工具模拟器不支持真实定位，蓝色定位标记仅在真机上显示");
                }
              });
            } catch (e) {
              common_vendor.index.__f__("log", "at pages/map/map.vue:1969", "moveToLocation 调用失败:", e);
            }
          }
        }, 1e3);
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/map/map.vue:1974", "地图上下文创建失败:", e);
      }
    };
    common_vendor.onMounted(() => {
      initSearchHistory();
      setTimeout(() => {
        initMap();
        setTimeout(async () => {
          var _a;
          try {
            const preselected = (_a = services_sharedData.selectedShelter) == null ? void 0 : _a.value;
            if (preselected && preselected.location) {
              await navigateWithLocation(preselected);
              try {
                services_sharedData.setSelectedShelter(null);
              } catch (_) {
              }
            } else {
              handleLocation();
            }
          } catch (_) {
            handleLocation();
          }
        }, 500);
      }, 100);
    });
    common_vendor.onUnmounted(() => {
      mpMarkers.value = [];
      mpPolylines.value = [];
      mapLayers.value.search = null;
      mapLayers.value.searchHighlight = null;
      mapLayers.value.route = null;
      mapLayers.value.routeMarkers = null;
      mapLayers.value.shelter = null;
      common_vendor.index.__f__("log", "at pages/map/map.vue:2016", "小程序地图页面资源清理完成");
    });
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: mpCenter.value.lat,
        b: mpCenter.value.lng,
        c: mpScale.value,
        d: mpMarkers.value,
        e: mpPolylines.value,
        f: common_vendor.o(onMPMarkerTap),
        g: common_vendor.o(onMapUpdated),
        h: mapLayers.value.route
      }, mapLayers.value.route ? {
        i: routeMode.value === "driving" ? 1 : "",
        j: common_vendor.o(($event) => setRouteMode("driving")),
        k: routeMode.value === "walking" ? 1 : "",
        l: common_vendor.o(($event) => setRouteMode("walking"))
      } : {}, {
        m: currentMapType.value === "vector" && !mapLayers.value.risk ? 1 : "",
        n: common_vendor.o(switchToVectorMap),
        o: mapLayers.value.shelter ? 1 : "",
        p: common_vendor.o(toggleShelterLayer),
        q: mapLayers.value.route && routeInfo.value.distance > 0
      }, mapLayers.value.route && routeInfo.value.distance > 0 ? {
        r: common_vendor.t(formatDistance(routeInfo.value.distance))
      } : {}, {
        s: common_vendor.o([($event) => searchText.value = $event.detail.value, onSearchInput]),
        t: common_vendor.o(handleSearch),
        v: common_vendor.o(($event) => showSearchHistory.value = true),
        w: searchText.value,
        x: searchText.value
      }, searchText.value ? {
        y: common_vendor.o(clearSearch)
      } : {}, {
        z: showSearchHistory.value && searchHistory.value.length > 0 && !searchText.value && !showSuggest.value
      }, showSearchHistory.value && searchHistory.value.length > 0 && !searchText.value && !showSuggest.value ? {
        A: common_vendor.o(clearSearchHistory),
        B: common_vendor.f(searchHistory.value, (item, index, i0) => {
          return {
            a: common_vendor.t(item),
            b: index,
            c: common_vendor.o(($event) => selectHistoryItem(item), index)
          };
        })
      } : {}, {
        C: showSuggest.value && suggestList.value.length
      }, showSuggest.value && suggestList.value.length ? {
        D: common_vendor.o(onSelectSuggest),
        E: common_vendor.p({
          suggestions: suggestList.value,
          loading: suggestLoading.value
        })
      } : {}, {
        F: searchResults.value.length
      }, searchResults.value.length ? {
        G: common_vendor.o(selectSearchResult),
        H: common_vendor.p({
          results: searchResults.value,
          loading: isSearching.value
        })
      } : {}, {
        I: common_vendor.o(handleLocation),
        J: common_vendor.o(handleRoute),
        K: common_vendor.o(toggleShelterLayer),
        L: common_vendor.o(handleReset),
        M: common_vendor.t(locationStatus.value),
        N: common_vendor.n(getStatusClass(locationStatus.value)),
        O: common_vendor.t(currentAddress.value),
        P: common_vendor.t(currentCoords.value),
        Q: locationDetails.value.nearbyPOI
      }, locationDetails.value.nearbyPOI ? {
        R: common_vendor.t(locationDetails.value.nearbyPOI)
      } : {}, {
        S: locationDetails.value.reference
      }, locationDetails.value.reference ? {
        T: common_vendor.t(locationDetails.value.reference)
      } : {}, {
        U: locationDetails.value.addressComponent
      }, locationDetails.value.addressComponent ? common_vendor.e({
        V: locationDetails.value.addressComponent.province
      }, locationDetails.value.addressComponent.province ? {
        W: common_vendor.t(locationDetails.value.addressComponent.province)
      } : {}, {
        X: locationDetails.value.addressComponent.city
      }, locationDetails.value.addressComponent.city ? {
        Y: common_vendor.t(locationDetails.value.addressComponent.city)
      } : {}, {
        Z: locationDetails.value.addressComponent.district
      }, locationDetails.value.addressComponent.district ? {
        aa: common_vendor.t(locationDetails.value.addressComponent.district)
      } : {}, {
        ab: locationDetails.value.addressComponent.street
      }, locationDetails.value.addressComponent.street ? {
        ac: common_vendor.t(locationDetails.value.addressComponent.street)
      } : {}, {
        ad: locationDetails.value.addressComponent.street_number
      }, locationDetails.value.addressComponent.street_number ? {
        ae: common_vendor.t(locationDetails.value.addressComponent.street_number)
      } : {}) : {}, {
        af: common_vendor.o(selectShelter)
      });
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-e06b858f"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/map/map.js.map
