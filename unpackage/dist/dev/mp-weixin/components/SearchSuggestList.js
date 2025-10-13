"use strict";
const common_vendor = require("../common/vendor.js");
const _sfc_main = {
  __name: "SearchSuggestList",
  props: {
    suggestions: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false }
  },
  emits: ["select"],
  setup(__props) {
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.f(__props.suggestions, (item, idx, i0) => {
          return common_vendor.e({
            a: common_vendor.t(item.title || item.name || item.address || item.keyword),
            b: item.address
          }, item.address ? {
            c: common_vendor.t(item.address)
          } : {}, {
            d: item.id || idx,
            e: common_vendor.o(($event) => _ctx.$emit("select", item), item.id || idx)
          });
        }),
        b: !__props.suggestions.length && !__props.loading
      }, !__props.suggestions.length && !__props.loading ? {} : {}, {
        c: __props.loading
      }, __props.loading ? {} : {});
    };
  }
};
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-c0278bd2"]]);
wx.createComponent(Component);
//# sourceMappingURL=../../.sourcemap/mp-weixin/components/SearchSuggestList.js.map
