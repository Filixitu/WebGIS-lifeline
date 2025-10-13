"use strict";
const common_vendor = require("../common/vendor.js");
const _sfc_main = {
  __name: "TabBar",
  setup(__props) {
    const tabList = common_vendor.ref([
      {
        path: "/pages/index/index",
        text: "首页",
        icon: "🏠"
      },
      {
        path: "/pages/map/map",
        text: "地图",
        icon: "🗺️"
      },
      {
        path: "/pages/news/news",
        text: "资讯",
        icon: "📋"
      },
      {
        path: "/pages/help/help",
        text: "指导",
        icon: "🆘"
      },
      {
        path: "/pages/profile/profile",
        text: "我的",
        icon: "👤"
      }
    ]);
    const currentTab = common_vendor.ref("/pages/index/index");
    const switchTab = (path) => {
      if (currentTab.value === path) {
        return;
      }
      common_vendor.index.switchTab({
        url: path,
        fail: () => {
          common_vendor.index.showToast({ title: "页面切换失败", icon: "error" });
        }
      });
    };
    const getCurrentPage = () => {
      const pages = getCurrentPages();
      if (pages.length > 0) {
        const currentPage = pages[pages.length - 1];
        return "/" + currentPage.route;
      }
      return "/pages/index/index";
    };
    const handleRouteChanged = (routePath) => {
      if (typeof routePath === "string" && routePath) {
        currentTab.value = routePath;
      } else {
        currentTab.value = getCurrentPage();
      }
    };
    common_vendor.onMounted(() => {
      currentTab.value = getCurrentPage();
      try {
        common_vendor.index.$on("route-changed", handleRouteChanged);
      } catch (error) {
      }
    });
    common_vendor.onUnmounted(() => {
      try {
        common_vendor.index.$off("route-changed", handleRouteChanged);
      } catch (error) {
      }
    });
    return (_ctx, _cache) => {
      return {
        a: common_vendor.f(tabList.value, (item, index, i0) => {
          return {
            a: common_vendor.t(item.icon),
            b: common_vendor.t(item.text),
            c: index,
            d: currentTab.value === item.path ? 1 : "",
            e: common_vendor.o(($event) => switchTab(item.path), index)
          };
        })
      };
    };
  }
};
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-89ca1f91"]]);
wx.createComponent(Component);
//# sourceMappingURL=../../.sourcemap/mp-weixin/components/TabBar.js.map
