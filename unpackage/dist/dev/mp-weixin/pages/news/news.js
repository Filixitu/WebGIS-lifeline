"use strict";
const common_vendor = require("../../common/vendor.js");
const services_newsService = require("../../services/newsService.js");
if (!Math) {
  TabBar();
}
const TabBar = () => "../../components/TabBar.js";
const _sfc_main = {
  __name: "news",
  setup(__props) {
    const searchText = common_vendor.ref("");
    const activeCategory = common_vendor.ref("all");
    const showSearchHistory = common_vendor.ref(false);
    const searchHistory = common_vendor.ref([]);
    const searchDebounceTimer = common_vendor.ref(null);
    const loading = common_vendor.ref(false);
    const loadingMore = common_vendor.ref(false);
    const hasMore = common_vendor.ref(false);
    const currentPage = common_vendor.ref(1);
    const pageLimit = common_vendor.ref(20);
    const newsList = common_vendor.ref([]);
    const initSearchHistory = () => {
      try {
        const history = common_vendor.index.getStorageSync("news_search_history");
        if (history) {
          searchHistory.value = JSON.parse(history);
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/news/news.vue:185", "加载搜索历史失败:", e);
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
        common_vendor.index.setStorageSync("news_search_history", JSON.stringify(newHistory));
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/news/news.vue:211", "保存搜索历史失败:", e);
      }
    };
    const hotNews = common_vendor.ref([]);
    const knowledgeCards = common_vendor.ref([
      {
        title: "山体滑坡避险",
        description: "了解山体滑坡的征兆和避险方法",
        icon: "🏔️"
      },
      {
        title: "泥石流防范",
        description: "泥石流灾害的预防和应对措施",
        icon: "🌊"
      },
      {
        title: "地面沉降监测",
        description: "地面沉降的监测方法和预警机制",
        icon: "📊"
      },
      {
        title: "应急物资准备",
        description: "地质灾害应急物资清单和准备方法",
        icon: "🛡️"
      }
    ]);
    const getCategoryIcon = (category) => {
      const iconMap = {
        "warning": "⚠️",
        "knowledge": "📖",
        "news": "📋",
        "guide": "🛡️"
      };
      return iconMap[category] || "📋";
    };
    const filteredNews = common_vendor.computed(() => {
      return newsList.value;
    });
    const loadNews = async (isRefresh = false) => {
      if (loading.value || loadingMore.value)
        return;
      if (isRefresh) {
        loading.value = true;
        currentPage.value = 1;
      } else {
        loadingMore.value = true;
      }
      try {
        const params = {
          page: currentPage.value,
          limit: pageLimit.value,
          status: "published"
        };
        if (activeCategory.value !== "all") {
          params.category = activeCategory.value;
        }
        if (searchText.value.trim()) {
          params.keyword = searchText.value.trim();
        }
        const result = await services_newsService.newsService.getNews(params);
        if (isRefresh) {
          newsList.value = result.list.map(formatNewsItem);
        } else {
          newsList.value = [...newsList.value, ...result.list.map(formatNewsItem)];
        }
        hasMore.value = result.hasMore;
      } catch (error) {
        common_vendor.index.showToast({
          title: "加载资讯失败",
          icon: "none"
        });
      } finally {
        loading.value = false;
        loadingMore.value = false;
      }
    };
    const loadHotNews = async () => {
      try {
        const result = await services_newsService.newsService.getHotNews(3);
        hotNews.value = result.map((item) => ({
          id: item._id,
          title: item.title,
          description: item.summary,
          views: item.read_count || 0
        }));
      } catch (error) {
      }
    };
    const formatNewsItem = (item) => {
      return {
        id: item._id,
        title: item.title,
        description: item.summary,
        category: item.category,
        categoryText: services_newsService.newsService.formatNewsForDisplay(item).categoryText,
        time: services_newsService.newsService.formatNewsForDisplay(item).timeAgo,
        source: item.source || "官方",
        views: item.read_count || 0,
        icon: getCategoryIcon(item.category)
      };
    };
    const switchCategory = async (category) => {
      if (activeCategory.value === category)
        return;
      activeCategory.value = category;
      currentPage.value = 1;
      showSearchHistory.value = false;
      await loadNews(true);
    };
    const onSearchInput = () => {
      if (searchDebounceTimer.value) {
        clearTimeout(searchDebounceTimer.value);
      }
      if (!searchText.value.trim()) {
        showSearchHistory.value = true;
        return;
      }
      searchDebounceTimer.value = setTimeout(() => {
        handleSearch();
      }, 500);
    };
    const handleSearch = async () => {
      showSearchHistory.value = false;
      if (searchText.value.trim()) {
        saveSearchHistory(searchText.value);
        currentPage.value = 1;
        await loadNews(true);
      } else {
        currentPage.value = 1;
        await loadNews(true);
      }
    };
    const clearSearch = async () => {
      searchText.value = "";
      showSearchHistory.value = false;
      currentPage.value = 1;
      await loadNews(true);
    };
    const selectHistoryItem = (keyword) => {
      searchText.value = keyword;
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
              common_vendor.index.removeStorageSync("news_search_history");
              common_vendor.index.showToast({
                title: "已清空",
                icon: "success"
              });
            } catch (e) {
              common_vendor.index.__f__("error", "at pages/news/news.vue:403", "清空搜索历史失败:", e);
            }
          }
        }
      });
    };
    const viewNewsDetail = async (item) => {
      try {
        const detail = await services_newsService.newsService.getNewsDetail(item.id);
        common_vendor.index.showModal({
          title: detail.title,
          content: `${detail.content || detail.summary}

来源: ${detail.source || "官方"}
时间: ${services_newsService.newsService.formatNewsForDisplay(detail).publishTime}
阅读量: ${detail.read_count || 0}`,
          confirmText: "确定",
          showCancel: false
        });
      } catch (error) {
      }
    };
    const viewKnowledge = (card) => {
      common_vendor.index.showModal({
        title: card.title,
        content: card.description,
        confirmText: "了解更多",
        cancelText: "关闭",
        success: (res) => {
          if (res.confirm) {
            common_vendor.index.showToast({
              title: "功能开发中",
              icon: "none"
            });
          }
        }
      });
    };
    const importTestData = async () => {
      common_vendor.index.showModal({
        title: "确认导入",
        content: "将导入6条测试资讯数据到数据库，确定继续吗？",
        success: async (res) => {
          if (res.confirm) {
            common_vendor.index.showLoading({ title: "导入中..." });
            try {
              const dataImport = common_vendor.tr.importObject("data-import");
              const result = await dataImport.importNewsData();
              common_vendor.index.hideLoading();
              if (result.code === 0) {
                common_vendor.index.showToast({
                  title: `成功导入${result.data.inserted}条数据！`,
                  icon: "success",
                  duration: 2e3
                });
                setTimeout(() => {
                  loadNews(true);
                  loadHotNews();
                }, 500);
              } else {
                common_vendor.index.showModal({
                  title: "导入失败",
                  content: result.message || "未知错误",
                  showCancel: false
                });
              }
            } catch (error) {
              common_vendor.index.hideLoading();
              common_vendor.index.showModal({
                title: "导入失败",
                content: error.message || "网络错误，请检查云服务配置",
                showCancel: false
              });
            }
          }
        }
      });
    };
    common_vendor.onMounted(() => {
      initSearchHistory();
      loadNews(true);
      loadHotNews();
    });
    return (_ctx, _cache) => {
      return common_vendor.e({
        a: common_vendor.o([($event) => searchText.value = $event.detail.value, onSearchInput]),
        b: common_vendor.o(handleSearch),
        c: common_vendor.o(($event) => showSearchHistory.value = true),
        d: searchText.value,
        e: searchText.value
      }, searchText.value ? {
        f: common_vendor.o(clearSearch)
      } : {}, {
        g: showSearchHistory.value && searchHistory.value.length > 0 && !searchText.value
      }, showSearchHistory.value && searchHistory.value.length > 0 && !searchText.value ? {
        h: common_vendor.o(clearSearchHistory),
        i: common_vendor.f(searchHistory.value, (item, index, i0) => {
          return {
            a: common_vendor.t(item),
            b: index,
            c: common_vendor.o(($event) => selectHistoryItem(item), index)
          };
        })
      } : {}, {
        j: searchText.value && !loading.value
      }, searchText.value && !loading.value ? {
        k: common_vendor.t(filteredNews.value.length)
      } : {}, {
        l: activeCategory.value === "all" ? 1 : "",
        m: common_vendor.o(($event) => switchCategory("all")),
        n: activeCategory.value === "warning" ? 1 : "",
        o: common_vendor.o(($event) => switchCategory("warning")),
        p: activeCategory.value === "knowledge" ? 1 : "",
        q: common_vendor.o(($event) => switchCategory("knowledge")),
        r: activeCategory.value === "news" ? 1 : "",
        s: common_vendor.o(($event) => switchCategory("news")),
        t: activeCategory.value === "guide" ? 1 : "",
        v: common_vendor.o(($event) => switchCategory("guide")),
        w: loading.value
      }, loading.value ? {} : {}, {
        x: !loading.value && filteredNews.value.length === 0
      }, !loading.value && filteredNews.value.length === 0 ? {
        y: common_vendor.o(importTestData)
      } : {}, {
        z: common_vendor.f(filteredNews.value, (item, index, i0) => {
          return {
            a: common_vendor.t(item.icon),
            b: common_vendor.t(item.categoryText),
            c: common_vendor.n(item.category),
            d: common_vendor.t(item.time),
            e: common_vendor.t(item.title),
            f: common_vendor.t(item.description),
            g: common_vendor.t(item.source),
            h: common_vendor.t(item.views),
            i: item.id || index,
            j: common_vendor.o(($event) => viewNewsDetail(item), item.id || index)
          };
        }),
        A: common_vendor.f(hotNews.value, (item, index, i0) => {
          return {
            a: common_vendor.t(index + 1),
            b: common_vendor.t(item.title),
            c: common_vendor.t(item.description),
            d: common_vendor.t(item.views),
            e: index,
            f: common_vendor.o(($event) => viewNewsDetail(item), index)
          };
        }),
        B: common_vendor.f(knowledgeCards.value, (card, index, i0) => {
          return {
            a: common_vendor.t(card.icon),
            b: common_vendor.t(card.title),
            c: common_vendor.t(card.description),
            d: index,
            e: common_vendor.o(($event) => viewKnowledge(card), index)
          };
        })
      });
    };
  }
};
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["__scopeId", "data-v-24bc9d41"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/news/news.js.map
