<script>
	import uniIdPageInit from '@/uni_modules/uni-id-pages/init.js';
	export default {
		onLaunch: async function() {
			// 性能优化：预加载关键资源
			this.preloadCriticalResources()

			// 初始化用户认证
			await uniIdPageInit()
		},
		onShow: function() {},
		onHide: function() {},
		methods: {
			// 预加载关键资源 - 在后台加载OpenLayers和GeoTIFF
			preloadCriticalResources() {
				// #ifdef H5
				if (typeof window !== 'undefined') {
					// 使用requestIdleCallback在浏览器空闲时预加载
					if ('requestIdleCallback' in window) {
						requestIdleCallback(() => {
							// 预加载OpenLayers库
							import('ol').catch(() => {})
							// 预加载GeoTIFF库
							import('geotiff').catch(() => {})
						}, { timeout: 2000 })
					} else {
						// 降级方案：使用setTimeout
						setTimeout(() => {
							import('ol').catch(() => {})
							import('geotiff').catch(() => {})
						}, 3000)
					}
				}
				// #endif
			}
		}
	}
</script>

<style>
/* 全局样式 - Web端优化 */
page {
	background-color: #f5f7fa;
	/* 性能优化：启用GPU加速 */
	will-change: auto;
}

/* 隐藏uni-app默认的导航栏样式（H5端） */
/* #ifdef H5 */
uni-page-head {
	display: none !important;
}
/* #endif */

/* Web端鼠标样式优化 */
/* #ifdef H5 */
* {
	-webkit-tap-highlight-color: transparent;
	/* 性能优化：减少重排 */
	box-sizing: border-box;
}

button, .clickable, [class*="btn"], [class*="item"] {
	cursor: pointer;
}

input, textarea {
	cursor: text;
}

/* 性能优化：使用contain属性限制重排范围 */
.web-container {
	contain: layout style paint;
}

/* 性能优化：延迟加载的组件使用content-visibility */
.lazy-component {
	content-visibility: auto;
}
/* #endif */

/* 滚动条美化（Web端） */
/* #ifdef H5 */
::-webkit-scrollbar {
	width: 8px;
	height: 8px;
}

::-webkit-scrollbar-track {
	background: #f1f1f1;
}

::-webkit-scrollbar-thumb {
	background: #c1c1c1;
	border-radius: 4px;
	/* 性能优化：使用GPU加速 */
	will-change: transform;
}

::-webkit-scrollbar-thumb:hover {
	background: #a8a8a8;
}
/* #endif */
</style>
