"use strict";
const common_vendor = require("../../common/vendor.js");
if (!Math) {
  TabBar();
}
const TabBar = () => "../../components/TabBar.js";
const _sfc_main = {
  __name: "help",
  setup(__props) {
    const disasterGuides = common_vendor.ref([
      {
        title: "山体滑坡",
        description: "了解山体滑坡的征兆和避险方法",
        icon: "🏔️",
        level: "high",
        levelText: "高风险"
      },
      {
        title: "泥石流",
        description: "泥石流灾害的预防和应对措施",
        icon: "🌊",
        level: "high",
        levelText: "高风险"
      },
      {
        title: "地面沉降",
        description: "地面沉降的监测和避险指导",
        icon: "📊",
        level: "medium",
        levelText: "中风险"
      },
      {
        title: "地震",
        description: "地震发生时的正确避险方法",
        icon: "🌋",
        level: "high",
        levelText: "高风险"
      }
    ]);
    const emergencySteps = common_vendor.ref([
      {
        title: "保持冷静",
        description: "遇到地质灾害时，首先要保持冷静，不要惊慌失措。冷静的头脑是避险成功的关键。",
        tips: "深呼吸，稳定情绪，避免做出冲动行为"
      },
      {
        title: "远离危险区域",
        description: "立即远离山体、陡坡、河流等危险区域，寻找开阔平坦的地方。",
        tips: "不要贪恋财物，生命安全最重要"
      },
      {
        title: "寻找安全地点",
        description: "寻找开阔平坦的地方，避免在建筑物、树木下停留。选择地势较高的安全区域。",
        tips: "注意观察周围环境，选择最佳避险位置"
      },
      {
        title: "保持通讯畅通",
        description: "确保手机电量充足，保持与外界联系。及时向家人和救援部门报告情况。",
        tips: "准备备用电源，保持通讯设备可用"
      },
      {
        title: "听从指挥",
        description: "听从救援人员指挥，有序撤离到安全区域。配合救援工作，不要擅自行动。",
        tips: "服从现场指挥，配合救援工作"
      }
    ]);
    const guideDetailsMap = {
      "山体滑坡": {
        warnSigns: [
          "坡体出现裂缝、鼓胀、掉块，树木/电线杆倾斜",
          "地表突现涌水、泥水增多，井水变浑或水位异常",
          "夜间或雨后听到异响/隆隆声",
          "房屋门窗变形，墙体开裂，地面突起或下陷"
        ],
        before: [
          "持续强降雨期间尽量远离陡坡和斜坡脚",
          "提前规划撤离路线与临时安全集合点",
          "准备应急包（手电、饮水、食品、急救包、哨子、充电宝）",
          "关注当地预警信息，发现征兆及时上报"
        ],
        during: [
          "迅速远离滑坡方向，向垂直于滑坡移动方向的两侧撤离",
          "避开沟谷、河道及堆积物堆，勿在危岩、危房下停留",
          "来不及撤离时就地趴下，双手护头，选择坚固遮挡物",
          "听从现场指挥，有序撤离，照顾儿童与老人"
        ],
        after: [
          "不要立即返回危险区，等待专业人员勘查",
          "远离滑坡堆积体，防止二次滑动",
          "检查煤气/电力/自来水，如有泄漏及时报告",
          "受困时利用手机、哨子、敲击声求援，节省体力"
        ],
        forbidden: [
          "切勿逆向跑向滑坡体",
          "切勿围观拍照或在堆积体上逗留",
          "切勿擅自清理大体量滚石与土方"
        ]
      },
      "泥石流": {
        warnSigns: [
          "上游突降暴雨或短时强降雨",
          "沟道内水流突然变浑、含沙量增大并伴有木石",
          "听到山谷内持续轰鸣或夹杂撞击声",
          "沟道口或河道水位迅速上涨"
        ],
        before: [
          "雨季避免在沟谷、峡谷、河床等区域停留或搭建",
          "提前熟悉最近的高地与安全撤离路线",
          "备好应急物资，保持通讯畅通",
          "听从气象和自然资源部门的预警与劝离"
        ],
        during: [
          "立即向两侧高地迅速撤离，切勿沿沟谷方向跑动",
          "不要跨越急流或被泥石流淹没的路段桥梁",
          "来不及撤离时攀爬到就近高地或坚固高处",
          "驾驶中遇险立即弃车朝高处逃离"
        ],
        after: [
          "远离沟道，警惕次生灾害和堰塞风险",
          "清点人员，注意卫生防疫，饮用安全水源",
          "向有关部门报平安与险情，等待专业救援",
          "非专业勿进入沟道内施救"
        ],
        forbidden: [
          "切勿顺沟方向奔跑",
          "切勿涉水穿越急流",
          "切勿在桥梁或涵洞下避险"
        ]
      },
      "地面沉降": {
        warnSigns: [
          "房屋墙体、地面出现裂缝，门窗变形",
          "道路、管线、井盖周边出现下陷",
          "地基空鼓、地面鼓包或局部塌陷"
        ],
        before: [
          "关注周边施工与地下抽采动态，避免在疑似区建造重物",
          "对老旧房屋进行巡检与加固",
          "记录并上报异常裂缝与下陷点",
          "准备简易应急包与联系人清单"
        ],
        during: [
          "发现突然塌陷迅速远离塌陷区，警戒他人靠近",
          "室内出现大裂缝或结构变形时，迅速撤至安全空旷处",
          "避免在疑似空洞区上方停留或通行"
        ],
        after: [
          "联系专业机构勘察评估，切勿擅自回屋",
          "检查水电气线路安全，防止次生事故",
          "听从处置建议，必要时进行地基加固或避让"
        ],
        forbidden: [
          "切勿在塌陷边缘聚集围观",
          "切勿擅自下到塌陷坑内"
        ]
      },
      "地震": {
        warnSigns: [
          "地震无可靠短临预警，主要依托权威发布",
          "感到明显震动、建筑物晃动、物品坠落"
        ],
        before: [
          "固定高大家具与热水器，准备应急包与灭火器",
          "熟悉家中躲避三角区与就近疏散路线",
          "参与演练，制定家庭应急联系方案"
        ],
        during: [
          "室内：就近蹲伏于承重墙角、内墙墙根、坚固家具旁护头",
          "远离窗户、外墙与悬挂物，勿使用电梯",
          "室外：远离建筑物、桥梁、电线杆，前往空旷地",
          "行车中：减速靠边停车，留在车内等待震动结束"
        ],
        after: [
          "迅速有序撤离至空旷地集合，清点人员",
          "警惕余震与火灾、燃气泄漏等次生灾害",
          "仅在确认安全后方可返回室内取物",
          "通过权威渠道获取信息，避免谣言"
        ],
        forbidden: [
          "切勿跳楼、跳窗逃生",
          "切勿乘坐电梯",
          "切勿在楼梯口拥堵停留"
        ]
      }
    };
    const showGuideDetail = common_vendor.ref(false);
    const selectedGuide = common_vendor.ref(null);
    const currentDetails = common_vendor.computed(() => {
      var _a;
      const title = (_a = selectedGuide == null ? void 0 : selectedGuide.value) == null ? void 0 : _a.title;
      return guideDetailsMap[title] || { warnSigns: [], before: [], during: [], after: [], forbidden: [] };
    });
    const viewGuide = (guide) => {
      selectedGuide.value = guide;
      showGuideDetail.value = true;
    };
    const closeGuideDetail = () => {
      showGuideDetail.value = false;
      selectedGuide.value = null;
    };
    const emergencySupplies = common_vendor.ref([
      {
        name: "手电筒",
        description: "照明设备，确保夜间安全",
        icon: "🔦",
        priority: "high",
        priorityText: "必备"
      },
      {
        name: "饮用水",
        description: "每人至少准备3天用量",
        icon: "💧",
        priority: "high",
        priorityText: "必备"
      },
      {
        name: "食物",
        description: "干粮、罐头等不易变质食物",
        icon: "🍪",
        priority: "high",
        priorityText: "必备"
      },
      {
        name: "急救包",
        description: "基本医疗用品和药品",
        icon: "🏥",
        priority: "medium",
        priorityText: "重要"
      },
      {
        name: "保暖衣物",
        description: "防寒保暖，应对恶劣天气",
        icon: "🧥",
        priority: "medium",
        priorityText: "重要"
      },
      {
        name: "充电宝",
        description: "保持通讯设备电量充足",
        icon: "🔋",
        priority: "medium",
        priorityText: "重要"
      }
    ]);
    const rescueContacts = common_vendor.ref([
      {
        name: "地质灾害应急中心",
        phone: "010-12345678",
        description: "专业地质灾害救援服务",
        icon: "🏔️"
      },
      {
        name: "消防救援队",
        phone: "119",
        description: "火灾和紧急救援",
        icon: "🚒"
      },
      {
        name: "医疗急救",
        phone: "120",
        description: "医疗急救服务",
        icon: "🚑"
      },
      {
        name: "报警电话",
        phone: "110",
        description: "紧急情况报警",
        icon: "🚔"
      }
    ]);
    const callRescue = (contact) => {
      common_vendor.index.showModal({
        title: "联系救援",
        content: `是否拨打${contact.name}？
电话：${contact.phone}`,
        confirmText: "拨打",
        cancelText: "取消",
        success: (res) => {
          if (res.confirm) {
            common_vendor.index.makePhoneCall({
              phoneNumber: contact.phone,
              success: () => {
                common_vendor.index.showToast({
                  title: "正在拨打电话",
                  icon: "success"
                });
              }
            });
          }
        }
      });
    };
    return (_ctx, _cache) => {
      var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
      return common_vendor.e({
        a: common_vendor.f(disasterGuides.value, (guide, index, i0) => {
          return {
            a: common_vendor.t(guide.icon),
            b: common_vendor.t(guide.title),
            c: common_vendor.t(guide.description),
            d: common_vendor.t(guide.levelText),
            e: common_vendor.n(guide.level),
            f: index,
            g: common_vendor.o(($event) => viewGuide(guide), index)
          };
        }),
        b: common_vendor.f(emergencySteps.value, (step, index, i0) => {
          return {
            a: common_vendor.t(index + 1),
            b: common_vendor.t(step.title),
            c: common_vendor.t(step.description),
            d: common_vendor.t(step.tips),
            e: index
          };
        }),
        c: showGuideDetail.value
      }, showGuideDetail.value ? common_vendor.e({
        d: common_vendor.t((_a = selectedGuide.value) == null ? void 0 : _a.title),
        e: common_vendor.o(closeGuideDetail),
        f: (_b = currentDetails.value.warnSigns) == null ? void 0 : _b.length
      }, ((_c = currentDetails.value.warnSigns) == null ? void 0 : _c.length) ? {
        g: common_vendor.f(currentDetails.value.warnSigns, (item, i, i0) => {
          return {
            a: common_vendor.t(item),
            b: "ws-" + i
          };
        })
      } : {}, {
        h: (_d = currentDetails.value.before) == null ? void 0 : _d.length
      }, ((_e = currentDetails.value.before) == null ? void 0 : _e.length) ? {
        i: common_vendor.f(currentDetails.value.before, (item, i, i0) => {
          return {
            a: common_vendor.t(item),
            b: "bf-" + i
          };
        })
      } : {}, {
        j: (_f = currentDetails.value.during) == null ? void 0 : _f.length
      }, ((_g = currentDetails.value.during) == null ? void 0 : _g.length) ? {
        k: common_vendor.f(currentDetails.value.during, (item, i, i0) => {
          return {
            a: common_vendor.t(item),
            b: "dr-" + i
          };
        })
      } : {}, {
        l: (_h = currentDetails.value.after) == null ? void 0 : _h.length
      }, ((_i = currentDetails.value.after) == null ? void 0 : _i.length) ? {
        m: common_vendor.f(currentDetails.value.after, (item, i, i0) => {
          return {
            a: common_vendor.t(item),
            b: "af-" + i
          };
        })
      } : {}, {
        n: (_j = currentDetails.value.forbidden) == null ? void 0 : _j.length
      }, ((_k = currentDetails.value.forbidden) == null ? void 0 : _k.length) ? {
        o: common_vendor.f(currentDetails.value.forbidden, (item, i, i0) => {
          return {
            a: common_vendor.t(item),
            b: "fb-" + i
          };
        })
      } : {}, {
        p: common_vendor.o(closeGuideDetail),
        q: common_vendor.o(() => {
        }),
        r: common_vendor.o(closeGuideDetail)
      }) : {}, {
        s: common_vendor.f(emergencySupplies.value, (supply, index, i0) => {
          return {
            a: common_vendor.t(supply.icon),
            b: common_vendor.t(supply.name),
            c: common_vendor.t(supply.description),
            d: common_vendor.t(supply.priorityText),
            e: common_vendor.n(supply.priority),
            f: index
          };
        }),
        t: common_vendor.f(rescueContacts.value, (contact, index, i0) => {
          return {
            a: common_vendor.t(contact.icon),
            b: common_vendor.t(contact.name),
            c: common_vendor.t(contact.phone),
            d: common_vendor.t(contact.description),
            e: index,
            f: common_vendor.o(($event) => callRescue(contact), index)
          };
        })
      });
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-5194e907"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/help/help.js.map
