/**
 * 前端错误处理工具
 * 统一处理API错误、网络错误和业务异常
 */

/**
 * 错误类型枚举
 */
const ErrorTypes = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  BUSINESS_ERROR: 'BUSINESS_ERROR',
  SYSTEM_ERROR: 'SYSTEM_ERROR',
  TIMEOUT_ERROR: 'TIMEOUT_ERROR'
}

/**
 * 错误处理器类
 */
class ErrorHandler {
  
  /**
   * 统一处理API错误
   * @param {Error|Object} error 错误对象
   * @param {Boolean} showToast 是否显示提示
   * @param {Object} options 处理选项
   * @returns {String} 错误信息
   */
  static handleApiError(error, showToast = true, options = {}) {
    let message = '操作失败，请稍后重试'
    let errorType = ErrorTypes.SYSTEM_ERROR
    
    try {
      // 处理网络错误
      if (!error) {
        message = '未知错误'
      } else if (error.errCode) {
        // uni-app网络错误
        errorType = ErrorTypes.NETWORK_ERROR
        message = ErrorHandler._getNetworkErrorMessage(error.errCode)
      } else if (error.code) {
        // 业务错误
        errorType = ErrorTypes.BUSINESS_ERROR
        message = error.message || '业务处理失败'
        
        // 特殊错误码处理
        if (error.code === 401 || error.code === 'TOKEN_EXPIRED') {
          errorType = ErrorTypes.TOKEN_EXPIRED
          message = '登录已过期，请重新登录'
          ErrorHandler._handleTokenExpired()
        } else if (error.code === 403 || error.code === 'PERMISSION_DENIED') {
          errorType = ErrorTypes.PERMISSION_DENIED
          message = '权限不足，无法执行此操作'
        } else if (error.code === 400 || error.code === 'VALIDATION_ERROR') {
          errorType = ErrorTypes.VALIDATION_ERROR
          message = error.message || '参数验证失败'
        }
      } else if (error.message) {
        // 其他错误
        message = error.message
        
        // 检查是否为网络相关错误
        if (ErrorHandler._isNetworkError(error.message)) {
          errorType = ErrorTypes.NETWORK_ERROR
          message = '网络连接失败，请检查网络设置'
        } else if (ErrorHandler._isTimeoutError(error.message)) {
          errorType = ErrorTypes.TIMEOUT_ERROR
          message = '操作超时，请稍后重试'
        }
      }
      
      // 显示用户提示
      if (showToast && !options.silent) {
        ErrorHandler._showErrorToast(message, errorType, options)
      }
      
      // 记录错误日志
      ErrorHandler._logError(error, errorType, message, options)
      
      return message
      
    } catch (handlerError) {
      console.error('错误处理器异常:', handlerError)
      
      if (showToast) {
        uni.showToast({
          title: '系统异常',
          icon: 'none',
          duration: 2000
        })
      }
      
      return '系统异常'
    }
  }
  
  /**
   * 处理promise错误
   * @param {Promise} promise Promise对象
   * @param {Object} options 处理选项
   * @returns {Promise} 包装后的Promise
   */
  static wrapPromise(promise, options = {}) {
    return promise.catch(error => {
      const message = ErrorHandler.handleApiError(error, options.showToast !== false, options)
      
      if (options.throwError !== false) {
        throw new Error(message)
      }
      
      return options.defaultValue || null
    })
  }
  
  /**
   * 包装API调用
   * @param {Function} apiCall API调用函数
   * @param {Object} options 选项
   * @returns {Function} 包装后的函数
   */
  static wrapApiCall(apiCall, options = {}) {
    return async (...args) => {
      try {
        const result = await apiCall(...args)
        return result
      } catch (error) {
        ErrorHandler.handleApiError(error, options.showToast !== false, options)
        
        if (options.throwError !== false) {
          throw error
        }
        
        return options.defaultValue || null
      }
    }
  }
  
  /**
   * 全局错误处理
   * @param {Error} error 错误对象
   * @param {String} source 错误来源
   */
  static handleGlobalError(error, source = 'unknown') {
    console.error(`全局错误[${source}]:`, error)
    
    // 记录到错误监控服务
    ErrorHandler._reportError(error, source)
    
    // 显示友好提示
    if (process.env.NODE_ENV === 'production') {
      uni.showToast({
        title: '系统异常，请稍后重试',
        icon: 'none',
        duration: 3000
      })
    } else {
      uni.showModal({
        title: '开发环境错误',
        content: error.message || '未知错误',
        showCancel: false
      })
    }
  }
  
  /**
   * 验证表单数据
   * @param {Object} data 表单数据
   * @param {Object} rules 验证规则
   * @returns {Object} 验证结果
   */
  static validateForm(data, rules) {
    const errors = {}
    let isValid = true
    
    for (const [field, fieldRules] of Object.entries(rules)) {
      const value = data[field]
      const fieldErrors = []
      
      // 必填验证
      if (fieldRules.required) {
        if (value === undefined || value === null || value === '') {
          fieldErrors.push(fieldRules.requiredMessage || `${field}不能为空`)
          isValid = false
        }
      }
      
      // 类型验证
      if (value !== undefined && value !== null && value !== '' && fieldRules.type) {
        if (!ErrorHandler._validateType(value, fieldRules.type)) {
          fieldErrors.push(fieldRules.typeMessage || `${field}类型错误`)
          isValid = false
        }
      }
      
      // 长度验证
      if (value && fieldRules.length) {
        const len = typeof value === 'string' ? value.length : 0
        if (fieldRules.length.min && len < fieldRules.length.min) {
          fieldErrors.push(`${field}长度不能少于${fieldRules.length.min}个字符`)
          isValid = false
        }
        if (fieldRules.length.max && len > fieldRules.length.max) {
          fieldErrors.push(`${field}长度不能超过${fieldRules.length.max}个字符`)
          isValid = false
        }
      }
      
      // 正则验证
      if (value && fieldRules.pattern) {
        if (!fieldRules.pattern.test(value)) {
          fieldErrors.push(fieldRules.patternMessage || `${field}格式不正确`)
          isValid = false
        }
      }
      
      // 自定义验证
      if (value && fieldRules.validator) {
        const customResult = fieldRules.validator(value, data)
        if (customResult !== true) {
          fieldErrors.push(customResult || `${field}验证失败`)
          isValid = false
        }
      }
      
      if (fieldErrors.length > 0) {
        errors[field] = fieldErrors
      }
    }
    
    return {
      isValid,
      errors,
      firstError: isValid ? null : Object.values(errors)[0][0]
    }
  }
  
  // 私有方法
  
  /**
   * 获取网络错误信息
   * @private
   */
  static _getNetworkErrorMessage(errCode) {
    const networkErrors = {
      '-1': '网络异常，请检查网络连接',
      '600': '网络超时，请稍后重试',
      '601': '网络异常，请检查网络连接',
      '602': 'SSL证书验证失败',
      '603': 'Android平台中网络请求异常'
    }
    
    return networkErrors[errCode] || '网络请求失败'
  }
  
  /**
   * 判断是否为网络错误
   * @private
   */
  static _isNetworkError(message) {
    const networkKeywords = ['network', 'connection', 'timeout', 'disconnected', '网络', '连接']
    return networkKeywords.some(keyword => message.toLowerCase().includes(keyword))
  }
  
  /**
   * 判断是否为超时错误
   * @private
   */
  static _isTimeoutError(message) {
    const timeoutKeywords = ['timeout', 'time out', '超时']
    return timeoutKeywords.some(keyword => message.toLowerCase().includes(keyword))
  }
  
  /**
   * 处理token过期
   * @private
   */
  static _handleTokenExpired() {
    // 清除本地token
    try {
      uni.removeStorageSync('token')
      uni.removeStorageSync('user_info')
    } catch (e) {
      console.error('清除token失败:', e)
    }
    
    // 跳转到登录页
    setTimeout(() => {
      uni.reLaunch({
        url: '/pages/login/login'
      })
    }, 1500)
  }
  
  /**
   * 显示错误提示
   * @private
   */
  static _showErrorToast(message, errorType, options) {
    const toastOptions = {
      title: message,
      icon: 'none',
      duration: 3000,
      ...options.toastOptions
    }
    
    // 根据错误类型调整提示样式
    if (errorType === ErrorTypes.NETWORK_ERROR) {
      toastOptions.duration = 5000
    } else if (errorType === ErrorTypes.TOKEN_EXPIRED) {
      toastOptions.duration = 1500
    }
    
    uni.showToast(toastOptions)
  }
  
  /**
   * 记录错误日志
   * @private
   */
  static _logError(error, errorType, message, options) {
    const logData = {
      error: {
        message: error.message || message,
        code: error.code,
        type: errorType,
        stack: error.stack
      },
      context: {
        url: getCurrentPageUrl(),
        timestamp: new Date().toISOString(),
        userAgent: getSystemInfo(),
        options: options
      }
    }
    
    // 开发环境直接打印
    if (process.env.NODE_ENV === 'development') {
      console.error('错误详情:', logData)
    }
    
    // 生产环境可以发送到日志服务
    // ErrorHandler._sendToLogService(logData)
  }
  
  /**
   * 上报错误到监控服务
   * @private
   */
  static _reportError(error, source) {
    try {
      // TODO: 集成错误监控服务 (如Sentry等)
      console.log('错误上报:', {
        message: error.message,
        stack: error.stack,
        source: source,
        timestamp: new Date().toISOString()
      })
    } catch (reportError) {
      console.error('错误上报失败:', reportError)
    }
  }
  
  /**
   * 验证数据类型
   * @private
   */
  static _validateType(value, type) {
    switch (type) {
      case 'string':
        return typeof value === 'string'
      case 'number':
        return typeof value === 'number' && !isNaN(value)
      case 'boolean':
        return typeof value === 'boolean'
      case 'array':
        return Array.isArray(value)
      case 'object':
        return typeof value === 'object' && value !== null && !Array.isArray(value)
      case 'email':
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      case 'phone':
        return /^1[3-9]\d{9}$/.test(value)
      case 'url':
        return /^https?:\/\/.+$/.test(value)
      default:
        return true
    }
  }
}

/**
 * 获取当前页面路径
 */
function getCurrentPageUrl() {
  try {
    const pages = getCurrentPages()
    const currentPage = pages[pages.length - 1]
    return currentPage ? currentPage.route : 'unknown'
  } catch (e) {
    return 'unknown'
  }
}

/**
 * 获取系统信息
 */
function getSystemInfo() {
  try {
    return uni.getSystemInfoSync()
  } catch (e) {
    return {}
  }
}

// 导出
export default ErrorHandler
export { ErrorTypes }