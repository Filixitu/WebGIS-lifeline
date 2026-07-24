<template>
	<view class="web-sidebar" :class="{ collapsed: isCollapsed }">
		<!-- 折叠按钮 -->
		<view class="collapse-btn" @click="toggleCollapse">
			<text class="collapse-icon">{{ isCollapsed ? '▶' : '◀' }}</text>
		</view>

		<!-- 侧边栏内容 -->
		<view class="sidebar-content" v-if="!isCollapsed">
			<!-- 标题 -->
			<view class="sidebar-header">
				<text class="header-icon">🧭</text>
				<text class="header-title">应急指导</text>
			</view>

			<!-- 标签页 -->
			<view class="guide-tabs">
				<view
					class="guide-tab"
					:class="{ active: activeGuideTab === 'rescue' }"
					@click="activeGuideTab = 'rescue'"
				>
					救援联系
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
					灾害指导
				</view>
			</view>

			<!-- 内容区域 -->
			<view class="guide-content">
				<!-- 救援联系方式 -->
				<view v-if="activeGuideTab === 'rescue'" class="tab-content">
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

				<!-- 应急物资 -->
				<view v-else-if="activeGuideTab === 'supplies'" class="tab-content">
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

				<!-- 灾害类型指导 -->
				<view v-else class="tab-content">
					<view class="disaster-list">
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
							<view class="disaster-level" :class="guide.level">{{ guide.levelText }}</view>
						</view>
					</view>

					<!-- 灾害详情 -->
					<view v-if="selectedDisasterGuide" class="disaster-detail">
						<view class="detail-title-row">
							<text class="detail-title">{{ selectedDisasterGuide.icon }} {{ selectedDisasterGuide.title }}</text>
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
import { ref, onMounted, computed } from 'vue'

const isCollapsed = ref(false)
const activeGuideTab = ref('rescue')
const expandedCategory = ref(null)
const selectedDisasterGuide = ref(null)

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

onMounted(() => {
	loadSuppliesStatus()
	selectedDisasterGuide.value = disasterGuides.value[0] || null
})

</script>

<style scoped>
.web-sidebar {
	position: fixed;
	left: 0;
	top: 70px;
	bottom: 0;
	width: 260px;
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
	display: flex;
	flex-direction: column;
	overflow: hidden;
}

.sidebar-header {
	display: flex;
	align-items: center;
	gap: 10px;
	padding: 20px 15px 15px;
	border-bottom: 1px solid #dbe9fb;
}

.header-icon {
	font-size: 24px;
}

.header-title {
	font-size: 16px;
	font-weight: 600;
	color: #1f2937;
}

.guide-tabs {
	display: flex;
	gap: 8px;
	padding: 12px 15px;
	background: #f8fbff;
	border-bottom: 1px solid #eef2f7;
	flex-shrink: 0;
}

.guide-tab {
	padding: 6px 12px;
	border-radius: 999px;
	font-size: 12px;
	color: #4b5563;
	background: #e5edf8;
	cursor: pointer;
	transition: all 0.2s ease;
	white-space: nowrap;
}

.guide-tab.active {
	background: #2f80ed;
	color: #fff;
}

.guide-content {
	flex: 1;
	overflow-y: auto;
	padding: 15px;
}

.tab-content {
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
	transition: all 0.2s ease;
}

.contact-card:hover {
	border-color: #2f80ed;
	box-shadow: 0 2px 8px rgba(47, 128, 237, 0.1);
}

.contact-main {
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.contact-name {
	font-size: 14px;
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
	transition: all 0.2s ease;
}

.contact-call:hover {
	background: #1e6fd1;
}

.disaster-list {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.disaster-card {
	background: #f8fbff;
	border: 1px solid #e6efff;
	border-radius: 10px;
	padding: 10px;
	cursor: pointer;
	display: flex;
	flex-direction: column;
	gap: 6px;
	transition: all 0.2s ease;
}

.disaster-card:hover {
	border-color: #2f80ed;
	box-shadow: 0 2px 8px rgba(47, 128, 237, 0.1);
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

.disaster-detail {
	margin-top: 15px;
	padding: 12px;
	background: #fbfdff;
	border: 1px solid #e6efff;
	border-radius: 10px;
}

.detail-title-row {
	margin-bottom: 12px;
	padding-bottom: 10px;
	border-bottom: 1px solid #eef2f7;
}

.detail-title {
	font-size: 14px;
	font-weight: 600;
	color: #1f2937;
}

.detail-block {
	margin-bottom: 12px;
	padding: 10px;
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
	margin-bottom: 8px;
}

.detail-list-item {
	font-size: 12px;
	color: #4b5563;
	line-height: 1.7;
	margin-bottom: 4px;
}

.detail-list-item:last-child {
	margin-bottom: 0;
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
	transition: all 0.2s ease;
}

.supply-category-header:hover {
	background: #eef5ff;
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
	font-weight: 500;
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
	background: #fff;
}

.supply-item {
	display: flex;
	flex-direction: column;
	gap: 6px;
	padding: 10px;
	border-radius: 8px;
	background: #f8fbff;
	border: 1px solid #f2f4f8;
	cursor: pointer;
	transition: all 0.2s ease;
}

.supply-item:hover {
	border-color: #2f80ed;
	box-shadow: 0 2px 6px rgba(47, 128, 237, 0.08);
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
	padding-left: 26px;
}

.guide-content::-webkit-scrollbar {
	width: 6px;
}

.guide-content::-webkit-scrollbar-thumb {
	background: #ddd;
	border-radius: 3px;
}

.guide-content::-webkit-scrollbar-thumb:hover {
	background: #ccc;
}
</style>
