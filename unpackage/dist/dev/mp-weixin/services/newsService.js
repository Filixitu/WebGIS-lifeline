"use strict";
const common_vendor = require("../common/vendor.js");
class NewsService {
  constructor() {
    this.newsObj = common_vendor.tr.importObject("news-service");
  }
  /**
   * 获取资讯列表
   * @param {Object} params 查询参数
   * @returns {Object} 资讯列表数据
   */
  async getNews(params = {}) {
    var _a, _b;
    try {
      common_vendor.index.__f__("log", "at services/newsService.js:14", "==================== 资讯服务调用开始 ====================");
      common_vendor.index.__f__("log", "at services/newsService.js:15", "1. 调用参数:", JSON.stringify(params, null, 2));
      common_vendor.index.__f__("log", "at services/newsService.js:16", "2. 云对象状态:", this.newsObj ? "已初始化" : "未初始化");
      if (!this.newsObj) {
        common_vendor.index.__f__("error", "at services/newsService.js:20", "❌ 云对象未初始化！");
        throw new Error("云对象未初始化，请检查 uniCloud 配置");
      }
      common_vendor.index.__f__("log", "at services/newsService.js:24", "3. 开始调用云对象 news-service.getNews()...");
      const result = await this.newsObj.getNews(params);
      common_vendor.index.__f__("log", "at services/newsService.js:27", "4. 云对象返回完整结果:", JSON.stringify(result, null, 2));
      common_vendor.index.__f__("log", "at services/newsService.js:28", "5. 返回码 (code):", result.code);
      common_vendor.index.__f__("log", "at services/newsService.js:29", "6. 返回消息 (message):", result.message);
      common_vendor.index.__f__("log", "at services/newsService.js:30", "7. 返回数据 (data):", result.data);
      if (result.code === 0) {
        common_vendor.index.__f__("log", "at services/newsService.js:33", "✅ 获取资讯成功！数据条数:", ((_b = (_a = result.data) == null ? void 0 : _a.list) == null ? void 0 : _b.length) || 0);
        common_vendor.index.__f__("log", "at services/newsService.js:34", "==================== 资讯服务调用成功 ====================");
        return result.data;
      } else {
        common_vendor.index.__f__("error", "at services/newsService.js:37", "❌ 云对象返回错误码:", result.code);
        common_vendor.index.__f__("error", "at services/newsService.js:38", "❌ 错误信息:", result.message);
        common_vendor.index.__f__("error", "at services/newsService.js:39", "❌ 错误详情:", result.error);
        throw new Error(result.message || result.error || "云服务返回错误");
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:43", "==================== 资讯服务调用失败 ====================");
      common_vendor.index.__f__("error", "at services/newsService.js:44", "❌ 错误类型:", error.constructor.name);
      common_vendor.index.__f__("error", "at services/newsService.js:45", "❌ 错误消息:", error.message);
      common_vendor.index.__f__("error", "at services/newsService.js:46", "❌ 完整错误对象:", error);
      let errorMessage = "获取资讯失败";
      let suggestion = "";
      if (error.message) {
        if (error.message.includes("cloud object") || error.message.includes("云对象")) {
          errorMessage = "云对象调用失败";
          suggestion = "请检查: 1.云对象是否已上传 2.服务空间是否正确关联";
        } else if (error.message.includes("网络") || error.message.includes("network")) {
          errorMessage = "网络连接失败";
          suggestion = "请检查网络连接";
        } else if (error.message.includes("权限") || error.message.includes("permission")) {
          errorMessage = "权限不足";
          suggestion = "请检查数据库权限配置";
        } else if (error.message.includes("参数") || error.message.includes("param")) {
          errorMessage = "参数错误";
          suggestion = "请检查传入的参数格式";
        } else {
          errorMessage = error.message;
        }
      }
      common_vendor.index.__f__("error", "at services/newsService.js:70", "💡 错误提示:", errorMessage);
      if (suggestion) {
        common_vendor.index.__f__("error", "at services/newsService.js:72", "💡 解决建议:", suggestion);
      }
      common_vendor.index.__f__("error", "at services/newsService.js:74", "==================== 错误详情结束 ====================");
      common_vendor.index.showToast({
        title: errorMessage.substring(0, 20),
        icon: "none",
        duration: 3e3
      });
      throw error;
    }
  }
  /**
   * 获取资讯详情
   * @param {String} id 资讯ID
   * @returns {Object} 资讯详情数据
   */
  async getNewsDetail(id) {
    try {
      const result = await this.newsObj.getNewsDetail(id);
      if (result.code === 0) {
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:100", "获取资讯详情失败:", error);
      common_vendor.index.showToast({
        title: "获取资讯详情失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 获取热门资讯
   * @param {Number} limit 数量限制
   * @returns {Array} 热门资讯列表
   */
  async getHotNews(limit = 10) {
    var _a;
    try {
      common_vendor.index.__f__("log", "at services/newsService.js:116", "==================== 获取热门资讯 ====================");
      common_vendor.index.__f__("log", "at services/newsService.js:117", "请求数量:", limit);
      const result = await this.newsObj.getHotNews(limit);
      common_vendor.index.__f__("log", "at services/newsService.js:120", "热门资讯返回结果:", JSON.stringify(result, null, 2));
      if (result.code === 0) {
        common_vendor.index.__f__("log", "at services/newsService.js:123", "✅ 获取热门资讯成功，数量:", ((_a = result.data) == null ? void 0 : _a.length) || 0);
        return result.data;
      } else {
        common_vendor.index.__f__("error", "at services/newsService.js:126", "❌ 获取热门资讯失败:", result.message);
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:130", "❌ 获取热门资讯异常:", error.message);
      return [];
    }
  }
  /**
   * 创建资讯
   * @param {Object} newsData 资讯数据
   * @returns {Object} 创建结果
   */
  async createNews(newsData) {
    try {
      const result = await this.newsObj.createNews(newsData);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "创建成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:153", "创建资讯失败:", error);
      common_vendor.index.showToast({
        title: "创建资讯失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 更新资讯
   * @param {String} id 资讯ID
   * @param {Object} updateData 更新数据
   * @returns {Object} 更新结果
   */
  async updateNews(id, updateData) {
    try {
      const result = await this.newsObj.updateNews(id, updateData);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "更新成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:181", "更新资讯失败:", error);
      common_vendor.index.showToast({
        title: "更新资讯失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 资讯点赞
   * @param {String} id 资讯ID
   * @returns {Object} 点赞结果
   */
  async likeNews(id) {
    try {
      const result = await this.newsObj.likeNews(id);
      if (result.code === 0) {
        common_vendor.index.showToast({
          title: "点赞成功",
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:208", "点赞失败:", error);
      common_vendor.index.showToast({
        title: "点赞失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 获取资讯统计
   * @returns {Object} 资讯统计数据
   */
  async getNewsStats() {
    try {
      const result = await this.newsObj.getNewsStats();
      if (result.code === 0) {
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:230", "获取资讯统计失败:", error);
      return {
        total: 0,
        warning: 0,
        knowledge: 0,
        news: 0,
        guide: 0,
        totalReads: 0,
        totalLikes: 0
      };
    }
  }
  /**
   * 批量操作资讯
   * @param {Array} ids 资讯ID数组
   * @param {String} action 操作类型
   * @returns {Object} 批量操作结果
   */
  async batchNewsOperation(ids, action) {
    try {
      const result = await this.newsObj.batchNewsOperation(ids, action);
      if (result.code === 0) {
        const successCount = result.data.filter((item) => item.success).length;
        common_vendor.index.showToast({
          title: `批量${action}成功: ${successCount}/${ids.length}`,
          icon: "success"
        });
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:263", "批量操作失败:", error);
      common_vendor.index.showToast({
        title: "批量操作失败",
        icon: "none"
      });
      throw error;
    }
  }
  /**
   * 获取相关资讯推荐
   * @param {String} id 资讯ID
   * @param {Number} limit 推荐数量
   * @returns {Array} 相关资讯列表
   */
  async getRelatedNews(id, limit = 5) {
    try {
      const result = await this.newsObj.getRelatedNews(id, limit);
      if (result.code === 0) {
        return result.data.map((news) => this.formatNewsForDisplay(news));
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:287", "获取相关资讯失败:", error);
      return [];
    }
  }
  /**
   * 获取标签云
   * @param {Number} limit 标签数量
   * @returns {Array} 标签统计列表
   */
  async getTagCloud(limit = 20) {
    try {
      const result = await this.newsObj.getTagCloud(limit);
      if (result.code === 0) {
        return result.data;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      common_vendor.index.__f__("error", "at services/newsService.js:306", "获取标签云失败:", error);
      return [];
    }
  }
  /**
   * 格式化资讯数据用于显示
   * @param {Object} news 原始资讯数据
   * @returns {Object} 格式化后的资讯数据
   */
  formatNewsForDisplay(news) {
    var _a, _b, _c;
    const categoryMap = {
      "warning": { text: "预警信息", class: "warning", color: "#ff6b6b" },
      "knowledge": { text: "安全知识", class: "knowledge", color: "#4facfe" },
      "news": { text: "新闻动态", class: "news", color: "#43e97b" },
      "guide": { text: "应急指导", class: "guide", color: "#fa709a" }
    };
    const statusMap = {
      "draft": "草稿",
      "published": "已发布",
      "hidden": "已隐藏"
    };
    return {
      ...news,
      categoryText: ((_a = categoryMap[news.category]) == null ? void 0 : _a.text) || news.category,
      categoryClass: ((_b = categoryMap[news.category]) == null ? void 0 : _b.class) || "news",
      categoryColor: ((_c = categoryMap[news.category]) == null ? void 0 : _c.color) || "#43e97b",
      statusText: statusMap[news.status] || news.status,
      publishTime: this.formatDateTime(news.publish_time),
      createTime: this.formatDateTime(news.create_time),
      timeAgo: this.formatTimeAgo(news.publish_time || news.create_time),
      readCountText: this.formatCount(news.read_count),
      likeCountText: this.formatCount(news.like_count)
    };
  }
  /**
   * 格式化日期时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 格式化后的日期时间
   */
  formatDateTime(timestamp) {
    if (!timestamp)
      return "未知时间";
    const date = new Date(timestamp);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }
  /**
   * 格式化相对时间
   * @param {Date|String} timestamp 时间戳
   * @returns {String} 相对时间
   */
  formatTimeAgo(timestamp) {
    if (!timestamp)
      return "未知时间";
    const date = new Date(timestamp);
    const now = /* @__PURE__ */ new Date();
    const diff = now - date;
    if (diff < 6e4) {
      return "刚刚";
    } else if (diff < 36e5) {
      return `${Math.floor(diff / 6e4)}分钟前`;
    } else if (diff < 864e5) {
      return `${Math.floor(diff / 36e5)}小时前`;
    } else if (diff < 2592e6) {
      return `${Math.floor(diff / 864e5)}天前`;
    } else {
      return date.toLocaleDateString("zh-CN");
    }
  }
  /**
   * 格式化数量显示
   * @param {Number} count 数量
   * @returns {String} 格式化后的数量
   */
  formatCount(count) {
    if (!count || count === 0)
      return "0";
    if (count < 1e3) {
      return count.toString();
    } else if (count < 1e4) {
      return `${(count / 1e3).toFixed(1)}k`;
    } else if (count < 1e5) {
      return `${Math.floor(count / 1e3)}k`;
    } else {
      return `${(count / 1e4).toFixed(1)}w`;
    }
  }
  /**
   * 验证资讯数据
   * @param {Object} newsData 资讯数据
   * @returns {Object} 验证结果
   */
  validateNewsData(newsData) {
    const errors = [];
    if (!newsData.title || newsData.title.trim() === "") {
      errors.push("资讯标题不能为空");
    }
    if (!newsData.category) {
      errors.push("资讯分类不能为空");
    }
    if (!newsData.summary || newsData.summary.trim() === "") {
      errors.push("资讯摘要不能为空");
    }
    if (!newsData.content || newsData.content.trim() === "") {
      errors.push("资讯内容不能为空");
    }
    if (newsData.title && newsData.title.length > 100) {
      errors.push("标题长度不能超过100个字符");
    }
    if (newsData.summary && newsData.summary.length > 200) {
      errors.push("摘要长度不能超过200个字符");
    }
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
const newsService = new NewsService();
exports.newsService = newsService;
//# sourceMappingURL=../../.sourcemap/mp-weixin/services/newsService.js.map
