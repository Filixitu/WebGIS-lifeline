<template>
	<view class="web-sidebar" :class="{ collapsed: isCollapsed }">
		<!-- 折叠按钮 -->
		<view class="collapse-btn" @click="toggleCollapse">
			<text class="collapse-icon">{{ isCollapsed ? '▶' : '◀' }}</text>
		</view>

		<!-- 侧边栏内容 -->
		<view class="sidebar-content">
			<!-- 快速功能区 -->
			<view class="sidebar-section">
				<view class="section-title" v-if="!isCollapsed">
					<text class="title-icon">⚡</text>
					<text class="title-text">快速功能</text>
				</view>
				
				<view class="quick-actions">
					<view 
						class="quick-action-item" 
						v-for="(action, index) in quickActions" 
						:key="index"
						@click="handleQuickAction(action.type)"
						:title="action.text"
					>
						<text class="action-icon">{{ action.icon }}</text>
						<text class="action-text" v-if="!isCollapsed">{{ action.text }}</text>
					</view>
				</view>
			</view>


			<!-- 底部信息 -->
			<view class="sidebar-footer" v-if="!isCollapsed">
				<view class="footer-item">
					<text class="footer-icon">📍</text>
					<text class="footer-text">{{ locationText }}</text>
				</view>
				<view class="footer-item">
					<text class="footer-icon">🕐</text>
					<text class="footer-text">{{ currentTime }}</text>
				</view>
			</view>
		</view>

		<!-- 应急指导窗口 -->
		<view v-if="showEmergencyGuide" class="guide-overlay" @click="closeEmergencyGuide">
			<view class="guide-window" @click.stop>
				<view class="guide-header">
					<view class="guide-header-left">
						<text class="guide-title">应急指导</text>
						<text class="guide-subtitle">快速点击浏览</text>
					</view>
					<text class="guide-close" @click="closeEmergencyGuide">✕</text>
				</view>

				<view class="guide-tabs">
					<view
						class="guide-tab"
						:class="{ active: activeGuideTab === 'rescue' }"
						@click="activeGuideTab = 'rescue'"
					>
						救援联系方式
					</view>
					<view
						class="guide-tab"
						:class="{ active: activeGuideTab === 'supplies' }"
						@click="activeGuideTab = 'supplies'"
					>
						应急物资
					</view>
					<view
						class="guide-tab"
						:class="{ active: activeGuideTab === 'disaster' }"
						@click="activeGuideTab = 'disaster'"
					>
						灾害类型指导
					</view>
				</view>

				<view class="guide-body" v-if="activeGuideTab === 'rescue'">
					<view class="contacts-list">
						<view
							class="contact-card"
							v-for="(contact, index) in rescueContacts"
							:key="`${contact.number}-${index}`"
						>
							<view class="contact-main">
								<text class="contact-name">{{ contact.name }}</text>
								<text class="contact-meta">{{ contact.number }}</text>
							</view>
							<view class="contact-call" @click="callContact(contact.number)">拨打</view>
						</view>
					</view>
				</view>

				<view class="guide-body" v-else-if="activeGuideTab === 'supplies'">
					<view
						class="supply-category"
						v-for="(category, catIndex) in suppliesCategories"
						:key="category.name"
					>
						<view class="supply-category-header" @click="toggleCategory(catIndex)">
							<view class="supply-category-title">
								<text>{{ category.icon }}</text>
								<text>{{ category.name }}</text>
							</view>
							<view class="supply-category-right">
								<text class="supply-progress">{{ getCategoryProgress(category) }}</text>
								<text class="supply-arrow">{{ expandedCategory === catIndex ? '▲' : '▼' }}</text>
							</view>
						</view>
						<view v-if="expandedCategory === catIndex" class="supply-items">
							<view class="supply-item" v-for="(item, itemIndex) in category.items" :key="item.name" @click="toggleSupply(catIndex, itemIndex)">
								<view class="supply-item-head">
									<view class="supply-check" :class="{ checked: item.checked }">
										<text>{{ item.checked ? '✓' : '' }}</text>
									</view>
									<text class="supply-item-name">{{ item.name }}</text>
								</view>
								<text class="supply-item-note">{{ item.note }}</text>
							</view>
						</view>
					</view>
				</view>

				<view class="guide-body disaster-layout" v-else>
					<view class="disaster-list-panel">
						<view
							class="disaster-card"
							:class="{ active: selectedDisasterGuide?.title === guide.title }"
							v-for="(guide, index) in disasterGuides"
							:key="`${guide.title}-${index}`"
							@click="openDisasterDetail(guide)"
						>
							<view class="disaster-card-top">
								<text class="disaster-icon">{{ guide.icon }}</text>
								<text class="disaster-title">{{ guide.title }}</text>
							</view>
							<text class="disaster-desc">{{ guide.description }}</text>
							<view class="disaster-level" :class="guide.level">{{ guide.levelText }}</view>
						</view>
					</view>

					<view v-if="selectedDisasterGuide" class="disaster-detail-panel">
						<view class="detail-title-row">
							<text class="detail-title">{{ selectedDisasterGuide.icon }} {{ selectedDisasterGuide.title }}处置要点</text>
						</view>

						<view class="detail-block" v-if="currentDisasterDetails.warnSigns?.length">
							<text class="detail-block-title">预警征兆</text>
							<view class="detail-list-item" v-for="(item, i) in currentDisasterDetails.warnSigns" :key="`ws-${i}`">
								<text>• {{ item }}</text>
							</view>
						</view>

						<view class="detail-block" v-if="currentDisasterDetails.during?.length">
							<text class="detail-block-title">事发自救</text>
							<view class="detail-list-item" v-for="(item, i) in currentDisasterDetails.during" :key="`dr-${i}`">
								<text>• {{ item }}</text>
							</view>
						</view>

						<view class="detail-block danger" v-if="currentDisasterDetails.forbidden?.length">
							<text class="detail-block-title">禁忌事项</text>
							<view class="detail-list-item" v-for="(item, i) in currentDisasterDetails.forbidden" :key="`fb-${i}`">
								<text>• {{ item }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'

const isCollapsed = ref(false)
const currentTime = ref('')
const locationText = ref('定位中...')
const showEmergencyGuide = ref(false)
const activeGuideTab = ref('rescue')
const expandedCategory = ref(0)
const selectedDisasterGuide = ref(null)
let timeInterval = null

const quickActions = ref([
	{ icon: '🗺️', text: '查看地图', type: 'map' },
	{ icon: '📍', text: '附近避险点', type: 'shelter' },
	{ icon: '📢', text: '查看预警', type: 'alerts' },
	{ icon: '📋', text: '安全资讯', type: 'news' },
	{ icon: '🧭', text: '应急指导', type: 'guide' }
])

const rescueContacts = ref([
	{ name: '火警', number: '119', icon: '🚒' },
	{ name: '急救', number: '120', icon: '🚑' },
	{ name: '报警', number: '110', icon: '🚓' },
	{ name: '地质灾害应急', number: '12119', icon: '⚠️' }
])

const disasterGuides = ref([
	{ title: '山体滑坡', description: '山体滑坡的识别与避险', icon: '🏔️', level: 'high', levelText: '高风险' },
	{ title: '泥石流', description: '泥石流的预防与逃生', icon: '🌊', level: 'high', levelText: '高风险' },
	{ title: '地面沉降', description: '地面沉降的监测与应对', icon: '📉', level: 'medium', levelText: '中风险' },
	{ title: '地震', description: '地震发生时的正确避险方法', icon: '🌋', level: 'high', levelText: '高风险' },
	{ title: '洪水', description: '洪水来临时的避险与转移', icon: '🌧️', level: 'high', levelText: '高风险' },
	{ title: '火灾', description: '火灾发生时的逃生与处置', icon: '🔥', level: 'high', levelText: '高风险' }
])

const guideDetailsMap = {
	'山体滑坡': {
		warnSigns: ['坡体出现裂缝、鼓胀、掉块，树木/电线杆倾斜', '地表突现涌水、泥水增多，井水变浑或水位异常'],
		during: ['迅速远离滑坡方向，向两侧撤离', '避开沟谷、河道及堆积物堆，勿在危岩危房下停留'],
		forbidden: ['切勿逆向跑向滑坡体', '切勿围观拍照或在堆积体上逗留']
	},
	'泥石流': {
		warnSigns: ['沟道内水流突然变浑、含沙量增大并伴有木石', '听到山谷内持续轰鸣或夹杂撞击声'],
		during: ['立即向两侧高地撤离，切勿沿沟谷方向跑动', '来不及撤离时攀爬到就近高地或坚固高处'],
		forbidden: ['切勿顺沟方向奔跑', '切勿涉水穿越急流']
	},
	'地面沉降': {
		warnSigns: ['房屋墙体、地面出现裂缝，门窗变形', '道路、井盖周边出现下陷'],
		during: ['发现突然塌陷迅速远离塌陷区，警戒他人靠近', '室内出现结构变形时，迅速撤至安全空旷处'],
		forbidden: ['切勿在塌陷边缘聚集围观', '切勿擅自下到塌陷坑内']
	},
	'地震': {
		warnSigns: ['感到明显震动、建筑物晃动、物品坠落'],
		during: ['室内就近蹲伏并护头，远离窗户与悬挂物', '室外远离建筑物、桥梁、电线杆，前往空旷地'],
		forbidden: ['切勿跳楼跳窗逃生', '切勿乘坐电梯']
	},
	'洪水': {
		warnSigns: ['持续强降雨，河道水位快速上涨', '街道积水迅速加深，排水不畅'],
		during: ['立即向高处、坚固建筑高层转移，远离河道和地下空间', '切断电源燃气，携带必要证件和通讯设备有序撤离'],
		forbidden: ['切勿涉水通过未知深度积水区', '切勿在桥下、地下车库和下穿通道停留']
	},
	'火灾': {
		warnSigns: ['闻到焦糊味、看到烟雾或明火', '电气设备异常发热、跳闸频繁'],
		during: ['立即报警并组织撤离，弯腰低姿沿安全出口有序逃生', '用湿毛巾捂住口鼻，关闭身后房门延缓火势蔓延'],
		forbidden: ['切勿乘坐电梯逃生', '切勿贪恋财物返回火场']
	}
}

const suppliesCategories = ref([
	{
		name: '饮食物资',
		icon: '🍞',
		items: [
			{ name: '饮用水', note: '每人至少3升/天', checked: false },
			{ name: '干粮/压缩饼干', note: '至少3天用量', checked: false },
			{ name: '罐头食品', note: '易开罐优先', checked: false },
			{ name: '高热量食品', note: '巧克力、坚果等', checked: false }
		]
	},
	{
		name: '照明工具',
		icon: '🔦',
		items: [
			{ name: '手电筒', note: '备用电池', checked: false },
			{ name: '应急灯', note: 'LED灯优先', checked: false },
			{ name: '荧光棒', note: '化学发光', checked: false },
			{ name: '打火机/火柴', note: '防水包装', checked: false }
		]
	},
	{
		name: '医疗用品',
		icon: '🏥',
		items: [
			{ name: '急救包', note: '创可贴、纱布等', checked: false },
			{ name: '常用药品', note: '感冒、腹泻等', checked: false },
			{ name: '个人药品', note: '处方药', checked: false },
			{ name: '消毒用品', note: '酒精、碘伏', checked: false }
		]
	},
	{
		name: '通讯工具',
		icon: '📱',
		items: [
			{ name: '充电宝', note: '大容量', checked: false },
			{ name: '备用手机', note: '老年机', checked: false },
			{ name: '充电线', note: '多接口', checked: false },
			{ name: '收音机', note: '手摇发电', checked: false }
		]
	},
	{
		name: '其他装备',
		icon: '🎒',
		items: [
			{ name: '应急包/背包', note: '防水耐用', checked: false },
			{ name: '雨衣/雨具', note: '轻便型', checked: false },
			{ name: '保暖衣物', note: '压缩真空袋', checked: false },
			{ name: '多功能刀具', note: '瑞士军刀', checked: false },
			{ name: '口哨', note: '求救信号', checked: false },
			{ name: '绳索', note: '10米以上', checked: false }
		]
	}
])

const toggleCollapse = () => {
	isCollapsed.value = !isCollapsed.value
}

const handleQuickAction = (type) => {
	switch (type) {
		case 'map':
			uni.switchTab({ url: '/pages/map/map' })
			break
		case 'shelter':
			uni.switchTab({ url: '/pages/map/map' })
			uni.showToast({ title: '正在查看附近避险点', icon: 'none' })
			break
		case 'alerts':
			uni.switchTab({ url: '/pages/index/index' })
			break
		case 'news':
			uni.switchTab({ url: '/pages/news/news' })
			break
		case 'guide':
			openEmergencyGuide()
			break
	}
}

const openEmergencyGuide = () => {
	activeGuideTab.value = 'rescue'
	expandedCategory.value = 0
	selectedDisasterGuide.value = disasterGuides.value[0] || null
	loadSuppliesStatus()
	showEmergencyGuide.value = true
}

const closeEmergencyGuide = () => {
	showEmergencyGuide.value = false
}

const openDisasterDetail = (guide) => {
	selectedDisasterGuide.value = guide
}

const currentDisasterDetails = computed(() => {
	const title = selectedDisasterGuide.value?.title
	return guideDetailsMap[title] || { warnSigns: [], during: [], forbidden: [] }
})

const toggleCategory = (index) => {
	expandedCategory.value = expandedCategory.value === index ? -1 : index
}

const getCategoryProgress = (category) => {
	const total = category.items.length
	const checked = category.items.filter(item => item.checked).length
	return `${checked}/${total}`
}

const callContact = (phone) => {
	if (!phone) {
		uni.showToast({ title: '号码无效', icon: 'none' })
		return
	}
	uni.makePhoneCall({ phoneNumber: phone })
}

const toggleSupply = (catIndex, itemIndex) => {
	suppliesCategories.value[catIndex].items[itemIndex].checked = !suppliesCategories.value[catIndex].items[itemIndex].checked
	saveSuppliesStatus()
}

const saveSuppliesStatus = () => {
	try {
		const status = {}
		suppliesCategories.value.forEach((category, catIndex) => {
			status[catIndex] = {}
			category.items.forEach((item, itemIndex) => {
				status[catIndex][itemIndex] = item.checked
			})
		})
		uni.setStorageSync('supplies_status', JSON.stringify(status))
	} catch (e) {
		// 忽略保存异常
	}
}

const loadSuppliesStatus = () => {
	try {
		const status = uni.getStorageSync('supplies_status')
		if (!status) return
		const savedStatus = JSON.parse(status)
		suppliesCategories.value.forEach((category, catIndex) => {
			category.items.forEach((item, itemIndex) => {
				if (savedStatus[catIndex] && savedStatus[catIndex][itemIndex] !== undefined) {
					item.checked = savedStatus[catIndex][itemIndex]
				}
			})
		})
	} catch (e) {
		// 忽略读取异常，保持默认状态
	}
}

const updateTime = () => {
	const now = new Date()
	currentTime.value = now.toLocaleTimeString('zh-CN', {
		hour: '2-digit',
		minute: '2-digit'
	})
}

const getLocation = async () => {
	try {
		const location = uni.getStorageSync('userLocation')
		if (location && location.address) {
			locationText.value = location.address.substring(0, 10) + '...'
		}
	} catch (e) {
		locationText.value = '位置未知'
	}
}

onMounted(() => {
	updateTime()
	getLocation()
	timeInterval = setInterval(updateTime, 60000)
})

onUnmounted(() => {
	if (timeInterval) {
		clearInterval(timeInterval)
	}
})
</script>

<style scoped>
.web-sidebar {
	position: fixed;
	left: 0;
	top: 70px;
	bottom: 0;
	width: 240px;
	background: #f7fbff;
	border-right: 1px solid #dbe9fb;
	box-shadow: 2px 0 10px rgba(74, 144, 226, 0.06);
	transition: width 0.3s ease;
	z-index: 900;
	overflow: hidden;
}

.web-sidebar.collapsed {
	width: 70px;
}

.collapse-btn {
	position: absolute;
	top: 15px;
	right: 10px;
	width: 30px;
	height: 30px;
	background: #f5f5f5;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	transition: all 0.3s ease;
	z-index: 10;
}

.collapse-btn:hover {
	background: #e0e0e0;
	transform: scale(1.1);
}

.collapse-icon {
	font-size: 12px;
	color: #666;
}

.sidebar-content {
	height: 100%;
	overflow-y: auto;
	padding: 60px 15px 20px;
}

.collapsed .sidebar-content {
	padding: 60px 10px 20px;
}

.sidebar-section {
	margin-bottom: 30px;
}

.section-title {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 15px;
	padding: 0 5px;
	position: relative;
}

.title-icon {
	font-size: 18px;
}

.title-text {
	font-size: 14px;
	font-weight: 600;
	color: #333;
	white-space: nowrap;
}

.quick-actions {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.quick-action-item {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 12px 10px;
	background: #edf5ff;
	border-radius: 10px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.quick-action-item:hover {
	background: #dbe9fb;
	transform: translateX(5px);
}

.collapsed .quick-action-item {
	justify-content: center;
	padding: 12px 5px;
}

.action-icon {
	font-size: 20px;
	flex-shrink: 0;
}

.action-text {
	font-size: 13px;
	color: #555;
	white-space: nowrap;
}

.sidebar-footer {
	position: absolute;
	bottom: 0;
	left: 0;
	right: 0;
	padding: 15px;
	background: #edf5ff;
	border-top: 1px solid #dbe9fb;
}

.footer-item {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 8px;
}

.footer-item:last-child {
	margin-bottom: 0;
}

.footer-icon {
	font-size: 14px;
	color: #999;
}

.footer-text {
	font-size: 12px;
	color: #666;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.guide-overlay {
	position: fixed;
	left: 0;
	top: 0;
	right: 0;
	bottom: 0;
	background: rgba(15, 23, 42, 0.4);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 1200;
	padding: 20px;
}

.guide-window {
	width: min(760px, 100%);
	max-height: 82vh;
	background: #fff;
	border-radius: 16px;
	overflow: hidden;
	display: flex;
	flex-direction: column;
	box-shadow: 0 12px 40px rgba(15, 23, 42, 0.2);
}

.guide-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 18px 20px;
	border-bottom: 1px solid #eef2f7;
}

.guide-header-left {
	display: flex;
	flex-direction: column;
	gap: 3px;
}

.guide-title {
	font-size: 18px;
	font-weight: 600;
	color: #1f2937;
}

.guide-subtitle {
	font-size: 12px;
	color: #6b7280;
}

.guide-close {
	font-size: 22px;
	color: #6b7280;
	cursor: pointer;
}

.guide-tabs {
	display: flex;
	gap: 10px;
	padding: 12px 20px;
	background: #f8fbff;
	border-bottom: 1px solid #eef2f7;
}

.guide-tab {
	padding: 8px 14px;
	border-radius: 999px;
	font-size: 13px;
	color: #4b5563;
	background: #e5edf8;
	cursor: pointer;
}

.guide-tab.active {
	background: #2f80ed;
	color: #fff;
}

.guide-body {
	padding: 16px 20px 20px;
	overflow-y: auto;
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.contacts-list {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.contact-card {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12px;
	background: #f8fbff;
	border: 1px solid #ebf2ff;
	border-radius: 10px;
}

.contact-main {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.contact-name {
	font-size: 15px;
	font-weight: 600;
	color: #1f2937;
}

.contact-meta {
	font-size: 12px;
	color: #6b7280;
}

.contact-call {
	padding: 6px 12px;
	border-radius: 8px;
	background: #2f80ed;
	color: #fff;
	font-size: 12px;
	cursor: pointer;
}

.disaster-layout {
	display: grid;
	grid-template-columns: 260px 1fr;
	gap: 12px;
	min-height: 420px;
}

.disaster-list-panel {
	display: flex;
	flex-direction: column;
	gap: 10px;
	overflow-y: auto;
	padding-right: 4px;
}

.disaster-detail-panel {
	border: 1px solid #e6efff;
	border-radius: 10px;
	padding: 12px;
	background: #fbfdff;
	overflow-y: auto;
}

.disaster-card {
	background: #f8fbff;
	border: 1px solid #e6efff;
	border-radius: 10px;
	padding: 10px;
	cursor: pointer;
	display: flex;
	flex-direction: column;
	gap: 8px;
	transition: all 0.2s ease;
}

.disaster-card.active {
	border-color: #2f80ed;
	background: #eef5ff;
	box-shadow: 0 0 0 1px rgba(47, 128, 237, 0.2);
}

.disaster-card-top {
	display: flex;
	align-items: center;
	gap: 6px;
}

.disaster-icon {
	font-size: 18px;
}

.disaster-title {
	font-size: 14px;
	font-weight: 600;
	color: #1f2937;
}

.disaster-desc {
	font-size: 12px;
	color: #6b7280;
}

.disaster-level {
	align-self: flex-start;
	padding: 2px 8px;
	border-radius: 999px;
	font-size: 11px;
}

.disaster-level.high {
	background: #ffe8e8;
	color: #b91c1c;
}

.disaster-level.medium {
	background: #fff4df;
	color: #b45309;
}


.detail-title-row {
	margin-bottom: 10px;
}

.detail-title {
	font-size: 14px;
	font-weight: 600;
	color: #1f2937;
}

.detail-block {
	margin-bottom: 10px;
	padding: 8px;
	border-radius: 8px;
	background: #f6faff;
}

.detail-block:last-child {
	margin-bottom: 0;
}

.detail-block.danger {
	background: #fff3f3;
}

.detail-block-title {
	font-size: 13px;
	font-weight: 600;
	color: #374151;
	display: block;
	margin-bottom: 6px;
}

.detail-list-item {
	font-size: 12px;
	color: #4b5563;
	line-height: 1.6;
}

.supply-category {
	border: 1px solid #ebf2ff;
	border-radius: 10px;
	overflow: hidden;
}

.supply-category-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12px;
	background: #f8fbff;
	cursor: pointer;
}

.supply-category-title {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 14px;
	font-weight: 600;
	color: #1f2937;
}

.supply-category-right {
	display: flex;
	align-items: center;
	gap: 8px;
}

.supply-progress {
	font-size: 12px;
	color: #2f80ed;
}

.supply-arrow {
	font-size: 12px;
	color: #6b7280;
}

.supply-items {
	padding: 8px 12px 12px;
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.supply-item {
	display: flex;
	flex-direction: column;
	gap: 6px;
	padding: 8px;
	border-radius: 8px;
	background: #fff;
	border: 1px solid #f2f4f8;
}

.supply-item-head {
	display: flex;
	align-items: center;
	gap: 8px;
}

.supply-check {
	width: 18px;
	height: 18px;
	border: 2px solid #cbd5e1;
	border-radius: 5px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 12px;
	color: #fff;
	flex-shrink: 0;
	transition: all 0.2s ease;
}

.supply-check.checked {
	background: #22c55e;
	border-color: #22c55e;
}

.supply-item-name {
	font-size: 13px;
	font-weight: 500;
	color: #374151;
}

.supply-item-note {
	font-size: 12px;
	color: #9ca3af;
}

.sidebar-content::-webkit-scrollbar,
.guide-body::-webkit-scrollbar {
	width: 6px;
}

.sidebar-content::-webkit-scrollbar-thumb,
.guide-body::-webkit-scrollbar-thumb {
	background: #ddd;
	border-radius: 3px;
}

.sidebar-content::-webkit-scrollbar-thumb:hover,
.guide-body::-webkit-scrollbar-thumb:hover {
	background: #ccc;
}
</style>
