/**
 * 统一错误处理中间件
 * 用于云对象和云函数的错误处理和日志记录
 */

/**
 * 错误类型枚举
 */
const ErrorTypes = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  PERMISSION_ERROR: 'PERMISSION_ERROR', 
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
  DATABASE_ERROR: 'DATABASE_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  SYSTEM_ERROR: 'SYSTEM_ERROR'
}

/**
 * 自定义业务错误类
 */
class BusinessError extends Error {
  constructor(type, message, code = -1, details = null) {
    super(message)
    this.name = 'BusinessError'
    this.type = type
    this.code = code
    this.details = details
    this.timestamp = new Date().toISOString()
  }
}

/**
 * 错误处理器类
 */
class ErrorHandler {
  /**
   * 包装云对象方法，统一错误处理
   * @param {Function} fn 要包装的方法
   * @returns {Function} 包装后的方法
   */
  static wrapMethod(fn) {
    return async function(...args) {
      const methodName = this.getMethodName ? this.getMethodName() : 'unknown'
      const startTime = Date.now()
      
      try {
        // 记录方法调用开始
        console.log(`[${methodName}] 开始执行`, {
          args: ErrorHandler._sanitizeArgs(args),
          timestamp: new Date().toISOString()
        })
        
        const result = await fn.apply(this, args)
        
        // 记录成功日志
        const duration = Date.now() - startTime
        console.log(`[${methodName}] 执行成功`, {
          duration: `${duration}ms`,
          resultCode: result?.code,
          timestamp: new Date().toISOString()
        })
        
        return result
        
      } catch (error) {
        // 记录错误日志
        const duration = Date.now() - startTime
        console.error(`[${methodName}] 执行失败`, {
          duration: `${duration}ms`,
          error: error.message,
          type: error.type || 'UNKNOWN_ERROR',
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
          args: ErrorHandler._sanitizeArgs(args),
          timestamp: new Date().toISOString()
        })
        
        // 转换为统一错误响应格式
        return ErrorHandler._formatErrorResponse(error, methodName)
      }
    }
  }

  /**
   * 包装云函数，统一错误处理
   * @param {Function} fn 云函数主体
   * @returns {Function} 包装后的函数
   */
  static wrapCloudFunction(fn) {
    return async function(event, context) {
      const functionName = context.function_name || 'unknown'
      const startTime = Date.now()
      
      try {
        console.log(`[${functionName}] 云函数开始执行`, {
          event: ErrorHandler._sanitizeArgs([event])[0],
          requestId: context.request_id,
          timestamp: new Date().toISOString()
        })
        
        const result = await fn(event, context)
        
        const duration = Date.now() - startTime
        console.log(`[${functionName}] 云函数执行成功`, {
          duration: `${duration}ms`,
          success: result?.success,
          timestamp: new Date().toISOString()
        })
        
        return result
        
      } catch (error) {
        const duration = Date.now() - startTime
        console.error(`[${functionName}] 云函数执行失败`, {
          duration: `${duration}ms`,
          error: error.message,
          type: error.type || 'UNKNOWN_ERROR',
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
          requestId: context.request_id,
          timestamp: new Date().toISOString()
        })
        
        return {
          success: false,
          code: error.code || -1,
          message: ErrorHandler._getUserFriendlyMessage(error),
          error: process.env.NODE_ENV === 'development' ? error.message : undefined,
          timestamp: new Date().toISOString()
        }
      }
    }
  }

  /**
   * 创建业务错误
   * @param {String} type 错误类型
   * @param {String} message 错误信息
   * @param {Number} code 错误码
   * @param {Object} details 错误详情
   * @returns {BusinessError} 业务错误实例
   */
  static createError(type, message, code = -1, details = null) {
    return new BusinessError(type, message, code, details)
  }

  /**
   * 验证必需参数
   * @param {Object} params 参数对象
   * @param {Array} requiredFields 必需字段列表
   * @throws {BusinessError} 验证失败时抛出错误
   */
  static validateRequired(params, requiredFields) {
    const missing = []
    
    for (const field of requiredFields) {
      if (params[field] === undefined || params[field] === null || params[field] === '') {
        missing.push(field)
      }
    }
    
    if (missing.length > 0) {
      throw ErrorHandler.createError(
        ErrorTypes.VALIDATION_ERROR,
        `缺少必需参数: ${missing.join(', ')}`,
        400,
        { missingFields: missing }
      )
    }
  }

  /**
   * 验证参数类型
   * @param {Object} params 参数对象
   * @param {Object} schema 类型schema
   * @throws {BusinessError} 验证失败时抛出错误
   */
  static validateTypes(params, schema) {
    const errors = []
    
    for (const [field, expectedType] of Object.entries(schema)) {
      if (params[field] !== undefined) {
        const actualType = typeof params[field]
        if (actualType !== expectedType) {
          errors.push(`${field} 应为 ${expectedType} 类型，实际为 ${actualType}`)
        }
      }
    }
    
    if (errors.length > 0) {
      throw ErrorHandler.createError(
        ErrorTypes.VALIDATION_ERROR,
        `参数类型错误: ${errors.join(', ')}`,
        400,
        { typeErrors: errors }
      )
    }
  }

  /**
   * 验证权限
   * @param {Object} context 上下文对象
   * @param {Array} requiredRoles 需要的角色
   * @throws {BusinessError} 权限不足时抛出错误
   */
  static validatePermission(context, requiredRoles = []) {
    if (!context.uid) {
      throw ErrorHandler.createError(
        ErrorTypes.PERMISSION_ERROR,
        '需要登录才能执行此操作',
        401
      )
    }
    
    if (requiredRoles.length > 0) {
      const userRoles = context.role || []
      const hasPermission = requiredRoles.some(role => userRoles.includes(role))
      
      if (!hasPermission) {
        throw ErrorHandler.createError(
          ErrorTypes.PERMISSION_ERROR,
          '权限不足，无法执行此操作',
          403,
          { requiredRoles, userRoles }
        )
      }
    }
  }

  /**
   * 处理数据库错误
   * @param {Error} error 数据库错误
   * @returns {BusinessError} 业务错误
   */
  static handleDatabaseError(error) {
    if (error.code === 11000) {
      return ErrorHandler.createError(
        ErrorTypes.DUPLICATE_RESOURCE,
        '数据已存在，请检查后重试',
        409
      )
    }
    
    return ErrorHandler.createError(
      ErrorTypes.DATABASE_ERROR,
      '数据库操作失败',
      500,
      { originalError: error.message }
    )
  }

  // 私有方法

  /**
   * 格式化错误响应
   * @private
   */
  static _formatErrorResponse(error, methodName) {
    if (error instanceof BusinessError) {
      return {
        code: error.code,
        message: error.message,
        type: error.type,
        details: error.details,
        timestamp: error.timestamp
      }
    }
    
    // 处理系统错误
    const userMessage = ErrorHandler._getUserFriendlyMessage(error)
    
    return {
      code: -1,
      message: userMessage,
      type: ErrorTypes.SYSTEM_ERROR,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      timestamp: new Date().toISOString()
    }
  }

  /**
   * 获取用户友好的错误信息
   * @private
   */
  static _getUserFriendlyMessage(error) {
    if (error instanceof BusinessError) {
      return error.message
    }
    
    // 常见系统错误的友好提示
    if (error.code === 'NETWORK_ERROR') {
      return '网络连接失败，请检查网络设置'
    }
    
    if (error.code === 'TIMEOUT') {
      return '操作超时，请稍后重试'
    }
    
    if (error.message && error.message.includes('timeout')) {
      return '操作超时，请稍后重试'
    }
    
    if (error.message && error.message.includes('network')) {
      return '网络异常，请检查网络连接'
    }
    
    return '服务异常，请稍后重试'
  }

  /**
   * 清理敏感参数
   * @private
   */
  static _sanitizeArgs(args) {
    const sensitiveFields = ['password', 'token', 'secret', 'key', 'auth']
    
    return args.map(arg => {
      if (typeof arg === 'object' && arg !== null) {
        const sanitized = { ...arg }
        for (const field of sensitiveFields) {
          if (sanitized[field]) {
            sanitized[field] = '***'
          }
        }
        return sanitized
      }
      return arg
    })
  }
}

// 导出
module.exports = {
  ErrorHandler,
  ErrorTypes,
  BusinessError
}