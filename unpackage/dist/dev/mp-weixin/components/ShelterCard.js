"use strict";
const common_vendor = require("../common/vendor.js");
const services_sharedData = require("../services/sharedData.js");
const services_location = require("../services/location.js");
const _sfc_main = {
  __name: "ShelterCard",
  props: {
    showTip: {
      type: Boolean,
      default: false
    }
  },
  emits: ["shelter-click"],
  setup(__props, { expose: __expose, emit: __emit }) {
    const emit = __emit;
    const refreshing = common_vendor.ref(false);
    const showCacheTip = common_vendor.ref(false);
    const formatDistance = (distance) => {
      if (!distance || typeof distance !== "number" || distance <= 0)
        return "—";
      if (distance < 1e3)
        return `${Math.round(distance)}米`;
      const km = distance / 1e3;
      const value = km >= 100 ? Math.round(km) : Math.round(km * 10) / 10;
      return `${value}公里`;
    };
    const handleShelterClick = (shelter) => {
      emit("shelter-click", shelter);
    };
    const handleRefresh = async () => {
      if (refreshing.value)
        return;
      try {
        refreshing.value = true;
        common_vendor.index.showLoading({ title: "正在查询避险点..." });
        const { position } = await services_location.locateWithFallback();
        if (position && typeof position.lat === "number" && typeof position.lng === "number") {
          try {
            const startTime = Date.now();
            const nearby = await services_location.queryNearbyShelters({
              lat: position.lat,
              lng: position.lng,
              forceRefresh: false
              // 允许使用缓存
            });
            const queryTime = Date.now() - startTime;
            showCacheTip.value = queryTime < 100;
            const listForCard = (nearby || []).map((item, idx) => ({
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
            if (listForCard.length > 0) {
              common_vendor.index.showToast({
                title: `发现${listForCard.length}个避险点`,
                icon: "success",
                duration: 1500
              });
            } else {
              common_vendor.index.showToast({
                title: "附近暂无避险点",
                icon: "none",
                duration: 2e3
              });
            }
          } catch (e) {
            const errorMsg = e.message || "查询失败";
            let userMsg = "查询避险点失败";
            if (errorMsg.includes("请求过于频繁")) {
              userMsg = errorMsg;
            } else if (errorMsg.includes("请求量已达到上限") || errorMsg.includes("配额")) {
              userMsg = "服务繁忙，请稍后再试";
            } else if (errorMsg.includes("网络")) {
              userMsg = "网络连接失败，请检查网络";
            } else if (errorMsg.includes("超时")) {
              userMsg = "请求超时，请重试";
            }
            common_vendor.index.showToast({
              title: userMsg,
              icon: "none",
              duration: 2500
            });
          }
        } else {
          common_vendor.index.showToast({
            title: "定位失败，请检查位置权限",
            icon: "none",
            duration: 2e3
          });
        }
      } catch (e) {
        const errorMsg = e.message || "定位失败";
        let userMsg = "定位失败";
        if (errorMsg.includes("权限")) {
          userMsg = "请授予位置权限";
        } else if (errorMsg.includes("超时")) {
          userMsg = "定位超时，请重试";
        } else if (errorMsg.includes("网络")) {
          userMsg = "网络连接失败";
        }
        common_vendor.index.showToast({
          title: userMsg,
          icon: "none",
          duration: 2e3
        });
      } finally {
        common_vendor.index.hideLoading();
        refreshing.value = false;
      }
    };
    __expose({ handleRefresh });
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: __props.showTip
      }, __props.showTip ? {} : {}, {
        b: showCacheTip.value
      }, showCacheTip.value ? {} : {}, {
        c: common_vendor.t(common_vendor.unref(services_sharedData.shelters).length),
        d: common_vendor.t(refreshing.value ? "⟳" : "🔄"),
        e: common_vendor.t(refreshing.value ? "刷新中" : "刷新"),
        f: common_vendor.o(handleRefresh),
        g: refreshing.value ? 1 : "",
        h: common_vendor.f(common_vendor.unref(services_sharedData.shelters), (shelter, index, i0) => {
          return {
            a: common_vendor.t(shelter.name),
            b: common_vendor.t(shelter.distance),
            c: common_vendor.t(shelter.address),
            d: common_vendor.t(shelter.statusText),
            e: common_vendor.n(shelter.status),
            f: index,
            g: common_vendor.o(($event) => handleShelterClick(shelter), index)
          };
        }),
        i: !common_vendor.unref(services_sharedData.shelters).length
      }, !common_vendor.unref(services_sharedData.shelters).length ? {} : {});
    };
  }
};
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-45477430"]]);
wx.createComponent(Component);
//# sourceMappingURL=../../.sourcemap/mp-weixin/components/ShelterCard.js.map
