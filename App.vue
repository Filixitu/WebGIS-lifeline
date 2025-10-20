<script>
	import uniIdPageInit from '@/uni_modules/uni-id-pages/init.js';
	export default {
		onLaunch: async function() {
			await uniIdPageInit()
		},
		onShow: function() {},
		onHide: function() {}
	}
</script>

<style>
/* 全局样式 - Web端优化 */
page {
	background-color: #f5f7fa;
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
}

button, .clickable, [class*="btn"], [class*="item"] {
	cursor: pointer;
}

input, textarea {
	cursor: text;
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
}

::-webkit-scrollbar-thumb:hover {
	background: #a8a8a8;
}
/* #endif */
</style>
