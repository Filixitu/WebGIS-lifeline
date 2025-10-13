"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
const uni_modules_uniIdPages_init = require("./uni_modules/uni-id-pages/init.js");
if (!Math) {
  "./pages/index/index.js";
  "./pages/profile/profile.js";
  "./pages/news/news.js";
  "./pages/map/map.js";
  "./pages/help/help.js";
  "./uni_modules/uni-id-pages/pages/userinfo/deactivate/deactivate.js";
  "./uni_modules/uni-id-pages/pages/userinfo/userinfo.js";
  "./uni_modules/uni-id-pages/pages/userinfo/bind-mobile/bind-mobile.js";
  "./uni_modules/uni-id-pages/pages/login/login-withoutpwd.js";
  "./uni_modules/uni-id-pages/pages/login/login-withpwd.js";
  "./uni_modules/uni-id-pages/pages/login/login-smscode.js";
  "./uni_modules/uni-id-pages/pages/register/register.js";
  "./uni_modules/uni-id-pages/pages/register/register-by-email.js";
  "./uni_modules/uni-id-pages/pages/retrieve/retrieve.js";
  "./uni_modules/uni-id-pages/pages/retrieve/retrieve-by-email.js";
  "./uni_modules/uni-id-pages/pages/common/webview/webview.js";
  "./uni_modules/uni-id-pages/pages/userinfo/change_pwd/change_pwd.js";
  "./uni_modules/uni-id-pages/pages/userinfo/set-pwd/set-pwd.js";
  "./uni_modules/uni-id-pages/pages/userinfo/realname-verify/realname-verify.js";
}
const _sfc_main = {
  onLaunch: async function() {
    await uni_modules_uniIdPages_init.uniIdPageInit();
  },
  onShow: function() {
  },
  onHide: function() {
  }
};
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  app.mixin({
    onShow() {
      try {
        const pages = typeof getCurrentPages === "function" ? getCurrentPages() : [];
        let currentRoutePath = "";
        if (Array.isArray(pages) && pages.length > 0) {
          const currentPage = pages[pages.length - 1];
          currentRoutePath = "/" + (currentPage.route || "").replace(/^\/*/, "");
        }
        const tabBarPages = /* @__PURE__ */ new Set([
          "/pages/index/index",
          "/pages/map/map",
          "/pages/news/news",
          "/pages/help/help",
          "/pages/profile/profile"
        ]);
        const isTabBarPage = currentRoutePath && tabBarPages.has(currentRoutePath);
        if (isTabBarPage && typeof common_vendor.index !== "undefined" && common_vendor.index.hideTabBar) {
          const ret = common_vendor.index.hideTabBar({ animation: false, success() {
          }, fail() {
          } });
          if (ret && typeof ret.catch === "function") {
            ret.catch(() => {
            });
          }
        }
        if (currentRoutePath) {
          common_vendor.index.$emit("route-changed", currentRoutePath);
        }
      } catch (error) {
      }
    }
  });
  return {
    app
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
//# sourceMappingURL=../.sourcemap/mp-weixin/app.js.map
