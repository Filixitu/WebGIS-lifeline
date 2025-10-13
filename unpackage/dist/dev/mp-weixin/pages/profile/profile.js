"use strict";
const common_vendor = require("../../common/vendor.js");
const uni_modules_uniIdPages_common_store = require("../../uni_modules/uni-id-pages/common/store.js");
const TabBar = () => "../../components/TabBar.js";
const _sfc_main = {
  name: "ProfilePage",
  components: {
    TabBar
  },
  data() {
    return {
      loginType: "weixin",
      loginTypeOption: [{
        "value": "weixin",
        "text": "微信登录"
      }, {
        "value": "univerify",
        "text": "一键登录"
      }, {
        "value": "username",
        "text": "账号密码"
      }, {
        "value": "smsCode",
        "text": "手机验证码"
      }],
      defaultAvatar: "/static/logo.png",
      showEmergencyModal: false,
      showSuppliesModal: false,
      showAddContactModal: false,
      contactForm: {
        name: "",
        relation: "",
        phone: ""
      },
      relationOptions: ["父亲", "母亲", "配偶", "子女", "兄弟姐妹", "朋友", "其他"],
      emergencyContacts: [],
      suppliesCategories: [
        {
          name: "饮食物资",
          icon: "🍞",
          items: [
            { name: "饮用水", note: "每人至少3升/天", checked: false },
            { name: "干粮/压缩饼干", note: "至少3天用量", checked: false },
            { name: "罐头食品", note: "易开罐优先", checked: false },
            { name: "高热量食品", note: "巧克力、坚果等", checked: false }
          ]
        },
        {
          name: "照明工具",
          icon: "🔦",
          items: [
            { name: "手电筒", note: "备用电池", checked: false },
            { name: "应急灯", note: "LED灯优先", checked: false },
            { name: "荧光棒", note: "化学发光", checked: false },
            { name: "打火机/火柴", note: "防水包装", checked: false }
          ]
        },
        {
          name: "医疗用品",
          icon: "🏥",
          items: [
            { name: "急救包", note: "创可贴、纱布等", checked: false },
            { name: "常用药品", note: "感冒、腹泻等", checked: false },
            { name: "个人药品", note: "处方药", checked: false },
            { name: "消毒用品", note: "酒精、碘伏", checked: false }
          ]
        },
        {
          name: "通讯工具",
          icon: "📱",
          items: [
            { name: "充电宝", note: "大容量", checked: false },
            { name: "备用手机", note: "老年机", checked: false },
            { name: "充电线", note: "多接口", checked: false },
            { name: "收音机", note: "手摇发电", checked: false }
          ]
        },
        {
          name: "其他装备",
          icon: "🎒",
          items: [
            { name: "应急包/背包", note: "防水耐用", checked: false },
            { name: "雨衣/雨具", note: "轻便型", checked: false },
            { name: "保暖衣物", note: "压缩真空袋", checked: false },
            { name: "多功能刀具", note: "瑞士军刀", checked: false },
            { name: "口哨", note: "求救信号", checked: false },
            { name: "绳索", note: "10米以上", checked: false }
          ]
        }
      ]
    };
  },
  computed: {
    hasLogin() {
      return uni_modules_uniIdPages_common_store.store.hasLogin;
    },
    userInfo() {
      return uni_modules_uniIdPages_common_store.store.userInfo;
    }
  },
  onShow() {
    this.checkLoginStatus();
    this.loadEmergencyData();
    try {
      common_vendor.index.$emit("route-changed", "/pages/profile/profile");
    } catch (error) {
    }
  },
  methods: {
    checkLoginStatus() {
    },
    loadEmergencyData() {
      if (this.hasLogin) {
        const savedContacts = common_vendor.index.getStorageSync("emergencyContacts");
        if (savedContacts) {
          this.emergencyContacts = savedContacts;
        }
        const savedSupplies = common_vendor.index.getStorageSync("suppliesCategories");
        if (savedSupplies) {
          this.suppliesCategories = savedSupplies;
        }
      }
    },
    // 跳转登录页面
    toLogin() {
      if (this.loginType == "username") {
        common_vendor.index.navigateTo({
          url: "/uni_modules/uni-id-pages/pages/login/login-withpwd"
        });
      } else {
        common_vendor.index.navigateTo({
          url: "/uni_modules/uni-id-pages/pages/login/login-withoutpwd?type=" + this.loginType,
          animationType: "slide-in-right",
          animationDuration: 300
        });
      }
    },
    // 跳转个人资料页面
    toUserInfoPage() {
      common_vendor.index.navigateTo({
        url: "/uni_modules/uni-id-pages/pages/userinfo/userinfo?showLoginManage=true"
      });
    },
    // 跳转安全设置
    toSecuritySettings() {
      common_vendor.index.navigateTo({
        url: "/uni_modules/uni-id-pages/pages/userinfo/change_pwd/change_pwd"
      });
    },
    toEmergencyContacts() {
      this.showEmergencyModal = true;
    },
    closeEmergencyModal() {
      this.showEmergencyModal = false;
    },
    showAddContactForm() {
      this.contactForm = {
        name: "",
        relation: "",
        phone: ""
      };
      this.showAddContactModal = true;
    },
    closeAddContactModal() {
      this.showAddContactModal = false;
    },
    confirmAddContact() {
      if (!this.contactForm.name.trim()) {
        common_vendor.index.showToast({ title: "请输入姓名", icon: "none" });
        return;
      }
      if (!this.contactForm.relation) {
        common_vendor.index.showToast({ title: "请选择关系", icon: "none" });
        return;
      }
      if (!this.contactForm.phone.trim()) {
        common_vendor.index.showToast({ title: "请输入电话号码", icon: "none" });
        return;
      }
      const phoneReg = /^1[3-9]\d{9}$/;
      if (!phoneReg.test(this.contactForm.phone)) {
        common_vendor.index.showToast({ title: "请输入正确的手机号码", icon: "none" });
        return;
      }
      const contact = {
        name: this.contactForm.name.trim(),
        relation: this.contactForm.relation,
        phone: this.contactForm.phone.trim()
      };
      this.emergencyContacts.push(contact);
      common_vendor.index.setStorageSync("emergencyContacts", this.emergencyContacts);
      this.closeAddContactModal();
      common_vendor.index.showToast({ title: "添加成功", icon: "success" });
    },
    callContact(phone) {
      common_vendor.index.makePhoneCall({
        phoneNumber: phone
      });
    },
    deleteContact(index) {
      common_vendor.index.showModal({
        title: "确认删除",
        content: "确定要删除这个联系人吗？",
        success: (res) => {
          if (res.confirm) {
            this.emergencyContacts.splice(index, 1);
            common_vendor.index.setStorageSync("emergencyContacts", this.emergencyContacts);
            common_vendor.index.showToast({ title: "已删除", icon: "success" });
          }
        }
      });
    },
    toSafetyChecklist() {
      this.showSuppliesModal = true;
    },
    closeSuppliesModal() {
      this.showSuppliesModal = false;
    },
    toggleSupply(catIndex, itemIndex) {
      this.suppliesCategories[catIndex].items[itemIndex].checked = !this.suppliesCategories[catIndex].items[itemIndex].checked;
      common_vendor.index.setStorageSync("suppliesCategories", this.suppliesCategories);
    },
    getCategoryProgress(category) {
      const total = category.items.length;
      const checked = category.items.filter((item) => item.checked).length;
      return `${checked}/${total}`;
    },
    toNotificationSettings() {
      common_vendor.index.showModal({
        title: "通知设置",
        content: "可自定义预警通知的接收方式和时间。\n\n功能开发中，敬请期待！",
        showCancel: false
      });
    },
    toFeedback() {
      common_vendor.index.showModal({
        title: "意见反馈",
        content: "感谢您使用生命线！请告诉我们您的建议和意见。\n\n功能开发中，敬请期待！",
        showCancel: false
      });
    },
    // 跳转关于页面
    toAbout() {
      common_vendor.index.showModal({
        title: "关于生命线",
        content: "生命线 v1.0\n\n基于地理空间大数据的智能地质灾害预警与应急避险系统\n\n© 2024 生命线团队",
        showCancel: false
      });
    },
    // 跳转帮助中心
    toHelp() {
      common_vendor.index.navigateTo({
        url: "/pages/help/help"
      });
    },
    // 处理退出登录
    handleLogout() {
      common_vendor.index.showModal({
        title: "提示",
        content: "确定要退出登录吗？",
        success: (res) => {
          if (res.confirm) {
            uni_modules_uniIdPages_common_store.mutations.logout();
            common_vendor.index.showToast({
              title: "已退出登录",
              icon: "success"
            });
          }
        }
      });
    }
  }
};
if (!Array) {
  const _easycom_uni_data_checkbox2 = common_vendor.resolveComponent("uni-data-checkbox");
  const _easycom_uni_forms_item2 = common_vendor.resolveComponent("uni-forms-item");
  const _component_TabBar = common_vendor.resolveComponent("TabBar");
  (_easycom_uni_data_checkbox2 + _easycom_uni_forms_item2 + _component_TabBar)();
}
const _easycom_uni_data_checkbox = () => "../../uni_modules/uni-data-checkbox/components/uni-data-checkbox/uni-data-checkbox.js";
const _easycom_uni_forms_item = () => "../../uni_modules/uni-forms/components/uni-forms-item/uni-forms-item.js";
if (!Math) {
  (_easycom_uni_data_checkbox + _easycom_uni_forms_item)();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $options.hasLogin
  }, $options.hasLogin ? {
    b: $options.userInfo.avatar || $data.defaultAvatar,
    c: common_vendor.o((...args) => $options.toUserInfoPage && $options.toUserInfoPage(...args)),
    d: common_vendor.t($options.userInfo.nickname || $options.userInfo.username || "用户"),
    e: common_vendor.t($options.userInfo.mobile || "点击完善个人信息")
  } : {
    f: common_vendor.o((...args) => $options.toLogin && $options.toLogin(...args))
  }, {
    g: !$options.hasLogin
  }, !$options.hasLogin ? {
    h: common_vendor.o(($event) => $data.loginType = $event),
    i: common_vendor.p({
      multiple: false,
      localdata: $data.loginTypeOption,
      mode: "button",
      modelValue: $data.loginType
    }),
    j: common_vendor.p({
      label: "登录方式",
      labelWidth: "80"
    }),
    k: common_vendor.o((...args) => $options.toLogin && $options.toLogin(...args))
  } : {}, {
    l: $options.hasLogin
  }, $options.hasLogin ? {
    m: common_vendor.o((...args) => $options.toEmergencyContacts && $options.toEmergencyContacts(...args))
  } : {}, {
    n: $options.hasLogin
  }, $options.hasLogin ? {
    o: common_vendor.o((...args) => $options.toSafetyChecklist && $options.toSafetyChecklist(...args))
  } : {}, {
    p: $options.hasLogin
  }, $options.hasLogin ? {
    q: common_vendor.o((...args) => $options.toUserInfoPage && $options.toUserInfoPage(...args))
  } : {}, {
    r: $options.hasLogin
  }, $options.hasLogin ? {
    s: common_vendor.o((...args) => $options.toSecuritySettings && $options.toSecuritySettings(...args))
  } : {}, {
    t: $options.hasLogin
  }, $options.hasLogin ? {
    v: common_vendor.o((...args) => $options.toNotificationSettings && $options.toNotificationSettings(...args))
  } : {}, {
    w: common_vendor.o((...args) => $options.toAbout && $options.toAbout(...args)),
    x: $options.hasLogin
  }, $options.hasLogin ? {
    y: common_vendor.o((...args) => $options.toFeedback && $options.toFeedback(...args))
  } : {}, {
    z: common_vendor.o((...args) => $options.toHelp && $options.toHelp(...args)),
    A: $options.hasLogin
  }, $options.hasLogin ? {
    B: common_vendor.o((...args) => $options.handleLogout && $options.handleLogout(...args))
  } : {}, {
    C: $data.showEmergencyModal
  }, $data.showEmergencyModal ? common_vendor.e({
    D: common_vendor.o((...args) => $options.closeEmergencyModal && $options.closeEmergencyModal(...args)),
    E: common_vendor.f($data.emergencyContacts, (contact, index, i0) => {
      return {
        a: common_vendor.t(contact.name),
        b: common_vendor.t(contact.relation),
        c: common_vendor.t(contact.phone),
        d: common_vendor.o(($event) => $options.callContact(contact.phone), index),
        e: common_vendor.o(($event) => $options.deleteContact(index), index),
        f: index
      };
    }),
    F: $data.emergencyContacts.length === 0
  }, $data.emergencyContacts.length === 0 ? {} : {}, {
    G: common_vendor.o((...args) => $options.showAddContactForm && $options.showAddContactForm(...args)),
    H: common_vendor.o(() => {
    }),
    I: common_vendor.o((...args) => $options.closeEmergencyModal && $options.closeEmergencyModal(...args))
  }) : {}, {
    J: $data.showAddContactModal
  }, $data.showAddContactModal ? {
    K: common_vendor.o((...args) => $options.closeAddContactModal && $options.closeAddContactModal(...args)),
    L: $data.contactForm.name,
    M: common_vendor.o(($event) => $data.contactForm.name = $event.detail.value),
    N: common_vendor.f($data.relationOptions, (rel, k0, i0) => {
      return {
        a: common_vendor.t(rel),
        b: rel,
        c: $data.contactForm.relation === rel ? 1 : "",
        d: common_vendor.o(($event) => $data.contactForm.relation = rel, rel)
      };
    }),
    O: $data.contactForm.phone,
    P: common_vendor.o(($event) => $data.contactForm.phone = $event.detail.value),
    Q: common_vendor.o((...args) => $options.closeAddContactModal && $options.closeAddContactModal(...args)),
    R: common_vendor.o((...args) => $options.confirmAddContact && $options.confirmAddContact(...args)),
    S: common_vendor.o(() => {
    }),
    T: common_vendor.o((...args) => $options.closeAddContactModal && $options.closeAddContactModal(...args))
  } : {}, {
    U: $data.showSuppliesModal
  }, $data.showSuppliesModal ? {
    V: common_vendor.o((...args) => $options.closeSuppliesModal && $options.closeSuppliesModal(...args)),
    W: common_vendor.f($data.suppliesCategories, (category, catIndex, i0) => {
      return {
        a: common_vendor.t(category.icon),
        b: common_vendor.t(category.name),
        c: common_vendor.t($options.getCategoryProgress(category)),
        d: common_vendor.f(category.items, (item, index, i1) => {
          return {
            a: common_vendor.t(item.checked ? "✓" : ""),
            b: item.checked ? 1 : "",
            c: common_vendor.t(item.name),
            d: common_vendor.t(item.note),
            e: index,
            f: common_vendor.o(($event) => $options.toggleSupply(catIndex, index), index)
          };
        }),
        e: catIndex
      };
    }),
    X: common_vendor.o(() => {
    }),
    Y: common_vendor.o((...args) => $options.closeSuppliesModal && $options.closeSuppliesModal(...args))
  } : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-dd383ca2"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/profile/profile.js.map
