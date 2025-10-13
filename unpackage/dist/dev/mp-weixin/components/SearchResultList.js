"use strict";
const common_vendor = require("../common/vendor.js");
const _sfc_main = {
  __name: "SearchResultList",
  props: {
    results: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false }
  },
  emits: ["select"],
  setup(__props) {
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.f(__props.results, (item, idx, i0) => {
          return {
            a: common_vendor.t(item.title),
            b: common_vendor.t(item.address),
            c: item.id || idx,
            d: common_vendor.o(($event) => _ctx.$emit("select", item), item.id || idx)
          };
        }),
        b: !__props.results.length && !__props.loading
      }, !__props.results.length && !__props.loading ? {} : {}, {
        c: __props.loading
      }, __props.loading ? {} : {});
    };
  }
};
const Component = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-54bcec41"]]);
wx.createComponent(Component);
//# sourceMappingURL=../../.sourcemap/mp-weixin/components/SearchResultList.js.map
