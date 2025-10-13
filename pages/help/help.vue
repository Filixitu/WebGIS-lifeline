<template>
	<view class="container">

		<!-- 灾害类型指导 -->
		<view class="disaster-guides">
			<text class="section-title">灾害类型指导</text>
			<view class="guide-grid">
				<view class="guide-item" v-for="(guide, index) in disasterGuides" :key="index" @click="viewGuide(guide)">
					<view class="guide-icon">{{ guide.icon }}</view>
					<text class="guide-title">{{ guide.title }}</text>
					<text class="guide-desc">{{ guide.description }}</text>
					<view class="guide-level" :class="guide.level">{{ guide.levelText }}</view>
				</view>
			</view>
		</view>

		<!-- 应急步骤 -->
		<view class="emergency-steps">
			<text class="section-title">应急避险步骤</text>
			<view class="steps-list">
				<view class="step-item" v-for="(step, index) in emergencySteps" :key="index">
					<view class="step-number">{{ index + 1 }}</view>
					<view class="step-content">
						<text class="step-title">{{ step.title }}</text>
						<text class="step-desc">{{ step.description }}</text>
						<view class="step-tips">
							<text class="tip-label">注意事项：</text>
							<text class="tip-text">{{ step.tips }}</text>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 指导详情弹层 -->
		<view v-if="showGuideDetail" class="guide-detail-mask" @click="closeGuideDetail">
			<view class="guide-detail-panel" @click.stop>
				<view class="detail-header">
					<text class="detail-title">{{ selectedGuide?.title }}</text>
					<text class="detail-close" @click="closeGuideDetail">✕</text>
				</view>
				<scroll-view scroll-y class="detail-scroll">
					<view class="detail-section" v-if="currentDetails.warnSigns?.length">
						<text class="detail-section-title">预警征兆</text>
						<view class="detail-list">
							<text class="detail-item" v-for="(item, i) in currentDetails.warnSigns" :key="'ws-'+i">• {{ item }}</text>
						</view>
					</view>

					<view class="detail-section" v-if="currentDetails.before?.length">
						<text class="detail-section-title">事前准备</text>
						<view class="detail-list">
							<text class="detail-item" v-for="(item, i) in currentDetails.before" :key="'bf-'+i">• {{ item }}</text>
						</view>
					</view>

					<view class="detail-section" v-if="currentDetails.during?.length">
						<text class="detail-section-title">事发自救</text>
						<view class="detail-list">
							<text class="detail-item" v-for="(item, i) in currentDetails.during" :key="'dr-'+i">• {{ item }}</text>
						</view>
					</view>

					<view class="detail-section" v-if="currentDetails.after?.length">
						<text class="detail-section-title">事后处置</text>
						<view class="detail-list">
							<text class="detail-item" v-for="(item, i) in currentDetails.after" :key="'af-'+i">• {{ item }}</text>
						</view>
					</view>

					<view class="detail-section danger" v-if="currentDetails.forbidden?.length">
						<text class="detail-section-title">禁忌</text>
						<view class="detail-list">
							<text class="detail-item" v-for="(item, i) in currentDetails.forbidden" :key="'fb-'+i">• {{ item }}</text>
						</view>
					</view>
				</scroll-view>
				<view class="detail-footer">
					<view class="detail-btn" @click="closeGuideDetail">我已了解</view>
				</view>
			</view>
		</view>

		<!-- 应急物资 -->
		<view class="emergency-supplies">
			<text class="section-title">应急物资清单</text>
			<view class="supplies-grid">
				<view class="supply-item" v-for="(supply, index) in emergencySupplies" :key="index">
					<view class="supply-icon">{{ supply.icon }}</view>
					<text class="supply-name">{{ supply.name }}</text>
					<text class="supply-desc">{{ supply.description }}</text>
					<view class="supply-priority" :class="supply.priority">{{ supply.priorityText }}</view>
				</view>
			</view>
		</view>

		<!-- 联系救援 -->
		<view class="rescue-contacts">
			<text class="section-title">救援联系方式</text>
			<view class="contact-list">
				<view class="contact-item" v-for="(contact, index) in rescueContacts" :key="index" @click="callRescue(contact)">
					<view class="contact-icon">{{ contact.icon }}</view>
					<view class="contact-content">
						<text class="contact-name">{{ contact.name }}</text>
						<text class="contact-phone">{{ contact.phone }}</text>
						<text class="contact-desc">{{ contact.description }}</text>
					</view>
					<view class="contact-call">
						<text class="call-icon">📞</text>
					</view>
				</view>
			</view>
		</view>

    
		
		<!-- 底部导航 -->
		<TabBar />
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import TabBar from '@/components/TabBar.vue'

// 灾害类型指导
const disasterGuides = ref([
	{
		title: '山体滑坡',
		description: '了解山体滑坡的征兆和避险方法',
		icon: '🏔️',
		level: 'high',
		levelText: '高风险'
	},
	{
		title: '泥石流',
		description: '泥石流灾害的预防和应对措施',
		icon: '🌊',
		level: 'high',
		levelText: '高风险'
	},
	{
		title: '地面沉降',
		description: '地面沉降的监测和避险指导',
		icon: '📊',
		level: 'medium',
		levelText: '中风险'
	},
	{
		title: '地震',
		description: '地震发生时的正确避险方法',
		icon: '🌋',
		level: 'high',
		levelText: '高风险'
	}
])

// 应急避险步骤
const emergencySteps = ref([
	{
		title: '保持冷静',
		description: '遇到地质灾害时，首先要保持冷静，不要惊慌失措。冷静的头脑是避险成功的关键。',
		tips: '深呼吸，稳定情绪，避免做出冲动行为'
	},
	{
		title: '远离危险区域',
		description: '立即远离山体、陡坡、河流等危险区域，寻找开阔平坦的地方。',
		tips: '不要贪恋财物，生命安全最重要'
	},
	{
		title: '寻找安全地点',
		description: '寻找开阔平坦的地方，避免在建筑物、树木下停留。选择地势较高的安全区域。',
		tips: '注意观察周围环境，选择最佳避险位置'
	},
	{
		title: '保持通讯畅通',
		description: '确保手机电量充足，保持与外界联系。及时向家人和救援部门报告情况。',
		tips: '准备备用电源，保持通讯设备可用'
	},
	{
		title: '听从指挥',
		description: '听从救援人员指挥，有序撤离到安全区域。配合救援工作，不要擅自行动。',
		tips: '服从现场指挥，配合救援工作'
	}
])

// 详细指导内容（按灾害类型）
const guideDetailsMap = {
    '山体滑坡': {
        warnSigns: [
            '坡体出现裂缝、鼓胀、掉块，树木/电线杆倾斜',
            '地表突现涌水、泥水增多，井水变浑或水位异常',
            '夜间或雨后听到异响/隆隆声',
            '房屋门窗变形，墙体开裂，地面突起或下陷'
        ],
        before: [
            '持续强降雨期间尽量远离陡坡和斜坡脚',
            '提前规划撤离路线与临时安全集合点',
            '准备应急包（手电、饮水、食品、急救包、哨子、充电宝）',
            '关注当地预警信息，发现征兆及时上报'
        ],
        during: [
            '迅速远离滑坡方向，向垂直于滑坡移动方向的两侧撤离',
            '避开沟谷、河道及堆积物堆，勿在危岩、危房下停留',
            '来不及撤离时就地趴下，双手护头，选择坚固遮挡物',
            '听从现场指挥，有序撤离，照顾儿童与老人'
        ],
        after: [
            '不要立即返回危险区，等待专业人员勘查',
            '远离滑坡堆积体，防止二次滑动',
            '检查煤气/电力/自来水，如有泄漏及时报告',
            '受困时利用手机、哨子、敲击声求援，节省体力'
        ],
        forbidden: [
            '切勿逆向跑向滑坡体',
            '切勿围观拍照或在堆积体上逗留',
            '切勿擅自清理大体量滚石与土方'
        ]
    },
    '泥石流': {
        warnSigns: [
            '上游突降暴雨或短时强降雨',
            '沟道内水流突然变浑、含沙量增大并伴有木石',
            '听到山谷内持续轰鸣或夹杂撞击声',
            '沟道口或河道水位迅速上涨'
        ],
        before: [
            '雨季避免在沟谷、峡谷、河床等区域停留或搭建',
            '提前熟悉最近的高地与安全撤离路线',
            '备好应急物资，保持通讯畅通',
            '听从气象和自然资源部门的预警与劝离'
        ],
        during: [
            '立即向两侧高地迅速撤离，切勿沿沟谷方向跑动',
            '不要跨越急流或被泥石流淹没的路段桥梁',
            '来不及撤离时攀爬到就近高地或坚固高处',
            '驾驶中遇险立即弃车朝高处逃离'
        ],
        after: [
            '远离沟道，警惕次生灾害和堰塞风险',
            '清点人员，注意卫生防疫，饮用安全水源',
            '向有关部门报平安与险情，等待专业救援',
            '非专业勿进入沟道内施救'
        ],
        forbidden: [
            '切勿顺沟方向奔跑',
            '切勿涉水穿越急流',
            '切勿在桥梁或涵洞下避险'
        ]
    },
    '地面沉降': {
        warnSigns: [
            '房屋墙体、地面出现裂缝，门窗变形',
            '道路、管线、井盖周边出现下陷',
            '地基空鼓、地面鼓包或局部塌陷'
        ],
        before: [
            '关注周边施工与地下抽采动态，避免在疑似区建造重物',
            '对老旧房屋进行巡检与加固',
            '记录并上报异常裂缝与下陷点',
            '准备简易应急包与联系人清单'
        ],
        during: [
            '发现突然塌陷迅速远离塌陷区，警戒他人靠近',
            '室内出现大裂缝或结构变形时，迅速撤至安全空旷处',
            '避免在疑似空洞区上方停留或通行'
        ],
        after: [
            '联系专业机构勘察评估，切勿擅自回屋',
            '检查水电气线路安全，防止次生事故',
            '听从处置建议，必要时进行地基加固或避让'
        ],
        forbidden: [
            '切勿在塌陷边缘聚集围观',
            '切勿擅自下到塌陷坑内'
        ]
    },
    '地震': {
        warnSigns: [
            '地震无可靠短临预警，主要依托权威发布',
            '感到明显震动、建筑物晃动、物品坠落'
        ],
        before: [
            '固定高大家具与热水器，准备应急包与灭火器',
            '熟悉家中躲避三角区与就近疏散路线',
            '参与演练，制定家庭应急联系方案'
        ],
        during: [
            '室内：就近蹲伏于承重墙角、内墙墙根、坚固家具旁护头',
            '远离窗户、外墙与悬挂物，勿使用电梯',
            '室外：远离建筑物、桥梁、电线杆，前往空旷地',
            '行车中：减速靠边停车，留在车内等待震动结束'
        ],
        after: [
            '迅速有序撤离至空旷地集合，清点人员',
            '警惕余震与火灾、燃气泄漏等次生灾害',
            '仅在确认安全后方可返回室内取物',
            '通过权威渠道获取信息，避免谣言'
        ],
        forbidden: [
            '切勿跳楼、跳窗逃生',
            '切勿乘坐电梯',
            '切勿在楼梯口拥堵停留'
        ]
    }
}

const showGuideDetail = ref(false)
const selectedGuide = ref(null)

const currentDetails = computed(() => {
    const title = selectedGuide?.value?.title
    return guideDetailsMap[title] || { warnSigns: [], before: [], during: [], after: [], forbidden: [] }
})

// 查看指导详情（打开弹层）
const viewGuide = (guide) => {
    selectedGuide.value = guide
    showGuideDetail.value = true
}

const closeGuideDetail = () => {
    showGuideDetail.value = false
    selectedGuide.value = null
}

// 应急物资
const emergencySupplies = ref([
	{
		name: '手电筒',
		description: '照明设备，确保夜间安全',
		icon: '🔦',
		priority: 'high',
		priorityText: '必备'
	},
	{
		name: '饮用水',
		description: '每人至少准备3天用量',
		icon: '💧',
		priority: 'high',
		priorityText: '必备'
	},
	{
		name: '食物',
		description: '干粮、罐头等不易变质食物',
		icon: '🍪',
		priority: 'high',
		priorityText: '必备'
	},
	{
		name: '急救包',
		description: '基本医疗用品和药品',
		icon: '🏥',
		priority: 'medium',
		priorityText: '重要'
	},
	{
		name: '保暖衣物',
		description: '防寒保暖，应对恶劣天气',
		icon: '🧥',
		priority: 'medium',
		priorityText: '重要'
	},
	{
		name: '充电宝',
		description: '保持通讯设备电量充足',
		icon: '🔋',
		priority: 'medium',
		priorityText: '重要'
	}
])

// 救援联系方式
const rescueContacts = ref([
	{
		name: '地质灾害应急中心',
		phone: '010-12345678',
		description: '专业地质灾害救援服务',
		icon: '🏔️'
	},
	{
		name: '消防救援队',
		phone: '119',
		description: '火灾和紧急救援',
		icon: '🚒'
	},
	{
		name: '医疗急救',
		phone: '120',
		description: '医疗急救服务',
		icon: '🚑'
	},
	{
		name: '报警电话',
		phone: '110',
		description: '紧急情况报警',
		icon: '🚔'
	}
])

// 联系救援
const callRescue = (contact) => {
	uni.showModal({
		title: '联系救援',
		content: `是否拨打${contact.name}？\n电话：${contact.phone}`,
		confirmText: '拨打',
		cancelText: '取消',
		success: (res) => {
			if (res.confirm) {
				uni.makePhoneCall({
					phoneNumber: contact.phone,
					success: () => {
						uni.showToast({
							title: '正在拨打电话',
							icon: 'success'
						})
					}
				})
			}
		}
	})
}
</script>

<style scoped>
.container {
	min-height: 100vh;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	padding: 30rpx;
	padding-bottom: 170rpx;
}

/* 页面头部/紧急求助已删除 */

/* 灾害类型指导 */
.disaster-guides {
	background: white;
	border-radius: 24rpx;
	padding: 30rpx;
	margin-bottom: 24rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.1);
}

.section-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #333;
	margin-bottom: 24rpx;
	display: block;
}

.guide-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16rpx;
}

.guide-item {
	background: #f8f9fa;
	border-radius: 16rpx;
	padding: 24rpx;
	text-align: center;
	position: relative;
	transition: transform 0.2s ease;
}

.guide-item:active {
	transform: scale(0.95);
}

.guide-icon {
	font-size: 48rpx;
	margin-bottom: 12rpx;
	display: block;
}

.guide-title {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
	display: block;
	margin-bottom: 6rpx;
}

.guide-desc {
	font-size: 20rpx;
	color: #666;
	display: block;
	margin-bottom: 12rpx;
	line-height: 1.3;
}

.guide-level {
	font-size: 18rpx;
	padding: 4rpx 8rpx;
	border-radius: 12rpx;
	position: absolute;
	top: 12rpx;
	right: 12rpx;
}

.guide-level.high {
	background: rgba(244,67,54,0.1);
	color: #f44336;
}

.guide-level.medium {
	background: rgba(255,152,0,0.1);
	color: #ff9800;
}

.guide-level.low {
	background: rgba(76,175,80,0.1);
	color: #4caf50;
}

/* 应急步骤 */
.emergency-steps {
	background: white;
	border-radius: 24rpx;
	padding: 30rpx;
	margin-bottom: 24rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.1);
}

.steps-list {
	display: flex;
	flex-direction: column;
	gap: 24rpx;
}

.step-item {
	display: flex;
	align-items: flex-start;
	gap: 16rpx;
}

.step-number {
	width: 56rpx;
	height: 56rpx;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	color: white;
	font-size: 26rpx;
	font-weight: bold;
	flex-shrink: 0;
}

.step-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.step-title {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
}

.step-desc {
	font-size: 22rpx;
	color: #666;
	line-height: 1.4;
}

.step-tips {
	background: rgba(102,126,234,0.1);
	border-radius: 12rpx;
	padding: 12rpx;
	margin-top: 8rpx;
}

.tip-label {
	font-size: 20rpx;
	color: #667eea;
	font-weight: 600;
	display: block;
	margin-bottom: 4rpx;
}

.tip-text {
	font-size: 20rpx;
	color: #666;
	line-height: 1.3;
}

/* 指导详情弹层 */
.guide-detail-mask {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.45);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 1000;
}

.guide-detail-panel {
    width: 100%;
    max-height: 75vh;
    background: #ffffff;
    border-top-left-radius: 24rpx;
    border-top-right-radius: 24rpx;
    padding: 24rpx;
}

.detail-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8rpx;
}

.detail-title {
    font-size: 32rpx;
    font-weight: 700;
    color: #333;
}

.detail-close {
    font-size: 32rpx;
    color: #999;
}

.detail-scroll {
    max-height: 60vh;
}

.detail-section {
    margin-top: 16rpx;
    background: #f8f9fa;
    border-radius: 16rpx;
    padding: 16rpx;
}

.detail-section.danger {
    background: rgba(244,67,54,0.06);
}

.detail-section-title {
    font-size: 24rpx;
    font-weight: 600;
    color: #333;
    margin-bottom: 8rpx;
    display: block;
}

.detail-list {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
}

.detail-item {
    font-size: 22rpx;
    color: #555;
    line-height: 1.5;
}

.detail-footer {
    margin-top: 16rpx;
}

.detail-btn {
    width: 100%;
    text-align: center;
    background: linear-gradient(135deg, #9c27b0 0%, #7b1fa2 100%);
    color: #fff;
    border-radius: 16rpx;
    padding: 18rpx 0;
    font-size: 28rpx;
    font-weight: 600;
}

/* 应急物资 */
.emergency-supplies {
	background: white;
	border-radius: 24rpx;
	padding: 30rpx;
	margin-bottom: 24rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.1);
}

.supplies-grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 16rpx;
}

.supply-item {
	background: #f8f9fa;
	border-radius: 16rpx;
	padding: 20rpx;
	text-align: center;
	position: relative;
}

.supply-icon {
	font-size: 40rpx;
	margin-bottom: 8rpx;
	display: block;
}

.supply-name {
	font-size: 24rpx;
	font-weight: 600;
	color: #333;
	display: block;
	margin-bottom: 4rpx;
}

.supply-desc {
	font-size: 18rpx;
	color: #666;
	display: block;
	margin-bottom: 8rpx;
	line-height: 1.3;
}

.supply-priority {
	font-size: 18rpx;
	padding: 4rpx 8rpx;
	border-radius: 12rpx;
}

.supply-priority.high {
	background: rgba(244,67,54,0.1);
	color: #f44336;
}

.supply-priority.medium {
	background: rgba(255,152,0,0.1);
	color: #ff9800;
}

.supply-priority.low {
	background: rgba(76,175,80,0.1);
	color: #4caf50;
}

/* 救援联系方式 */
.rescue-contacts {
	background: white;
	border-radius: 24rpx;
	padding: 30rpx;
	margin-bottom: 24rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.1);
}

.contact-list {
	display: flex;
	flex-direction: column;
	gap: 16rpx;
}

.contact-item {
	display: flex;
	align-items: center;
	gap: 16rpx;
	padding: 20rpx;
	background: #f8f9fa;
	border-radius: 16rpx;
	transition: background-color 0.2s ease;
}

.contact-item:active {
	background: #e9ecef;
}

.contact-icon {
	width: 70rpx;
	height: 70rpx;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 36rpx;
	flex-shrink: 0;
}

.contact-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4rpx;
}

.contact-name {
	font-size: 26rpx;
	font-weight: 600;
	color: #333;
}

.contact-phone {
	font-size: 22rpx;
	color: #667eea;
}

.contact-desc {
	font-size: 20rpx;
	color: #666;
}

.contact-call {
	width: 56rpx;
	height: 56rpx;
	background: #4caf50;
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	transition: transform 0.2s ease;
}

.contact-call:active {
	transform: scale(0.9);
}

.call-icon {
	font-size: 28rpx;
	color: white;
}
</style> 