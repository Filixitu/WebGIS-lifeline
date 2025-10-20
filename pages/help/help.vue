<template>
	<view class="web-container">
		<!-- 顶部导航栏 -->
		<WebNavBar />
		
		<!-- 侧边栏 -->
		<WebSidebar />
		
		<!-- 主内容区 -->
		<view class="main-wrapper">
			<view class="content-container">
				<!-- 页面标题 -->
				<view class="page-header">
					<view class="header-content">
						<view class="header-icon">🛡️</view>
						<view class="header-text">
							<text class="header-title">应急指导</text>
							<text class="header-subtitle">地质灾害避险知识与应急措施</text>
						</view>
					</view>
				</view>

				<!-- 灾害类型指导 -->
				<view class="section-container">
					<view class="section-header">
						<text class="section-icon">⚠️</text>
						<text class="section-title">灾害类型指导</text>
					</view>
					<view class="guide-grid">
						<view 
							class="guide-card" 
							v-for="(guide, index) in disasterGuides" 
							:key="index" 
							@click="viewGuide(guide)"
						>
							<view class="guide-icon-wrapper">
								<text class="guide-icon">{{ guide.icon }}</text>
							</view>
							<text class="guide-title">{{ guide.title }}</text>
							<text class="guide-desc">{{ guide.description }}</text>
							<view class="guide-level" :class="guide.level">
								<text>{{ guide.levelText }}</text>
							</view>
						</view>
					</view>
				</view>

				<!-- 应急避险步骤 -->
				<view class="section-container">
					<view class="section-header">
						<text class="section-icon">📋</text>
						<text class="section-title">应急避险步骤</text>
					</view>
					<view class="steps-container">
						<view 
							class="step-card" 
							v-for="(step, index) in emergencySteps" 
							:key="index"
						>
							<view class="step-number-wrapper">
								<text class="step-number">{{ index + 1 }}</text>
							</view>
							<view class="step-content">
								<text class="step-title">{{ step.title }}</text>
								<text class="step-desc">{{ step.description }}</text>
								<view class="step-tips">
									<text class="tip-icon">💡</text>
									<text class="tip-text">{{ step.tips }}</text>
								</view>
							</view>
						</view>
					</view>
				</view>

				<!-- 两栏布局：应急物资 + 救援联系 -->
				<view class="two-column-layout">
					<!-- 应急物资 -->
					<view class="column-card">
						<view class="section-header">
							<text class="section-icon">📦</text>
							<text class="section-title">应急物资清单</text>
						</view>
						<view class="supplies-grid">
							<view 
								class="supply-card" 
								v-for="(supply, index) in emergencySupplies" 
								:key="index"
							>
								<view class="supply-icon">{{ supply.icon }}</view>
								<view class="supply-content">
									<text class="supply-name">{{ supply.name }}</text>
									<text class="supply-desc">{{ supply.description }}</text>
								</view>
								<view class="supply-priority" :class="supply.priority">
									{{ supply.priorityText }}
								</view>
							</view>
						</view>
					</view>

					<!-- 救援联系 -->
					<view class="column-card">
						<view class="section-header">
							<text class="section-icon">📞</text>
							<text class="section-title">救援联系方式</text>
						</view>
						<view class="contact-list">
							<view 
								class="contact-card" 
								v-for="(contact, index) in rescueContacts" 
								:key="index"
								@click="callRescue(contact)"
							>
								<view class="contact-icon">{{ contact.icon }}</view>
								<view class="contact-content">
									<text class="contact-name">{{ contact.name }}</text>
									<text class="contact-number">{{ contact.number }}</text>
								</view>
								<view class="contact-action">
									<text class="action-icon">📞</text>
								</view>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 指导详情弹窗 -->
		<view v-if="showGuideDetail" class="modal-overlay" @click="closeGuideDetail">
			<view class="modal-content detail-modal" @click.stop>
				<view class="modal-header">
					<view class="header-left">
						<text class="modal-icon">{{ selectedGuide?.icon }}</text>
						<text class="modal-title">{{ selectedGuide?.title }}</text>
					</view>
					<text class="modal-close" @click="closeGuideDetail">✕</text>
				</view>
				<view class="modal-body">
					<!-- 预警征兆 -->
					<view class="detail-section" v-if="currentDetails.warnSigns?.length">
						<view class="detail-section-header">
							<text class="detail-icon">👀</text>
							<text class="detail-section-title">预警征兆</text>
						</view>
						<view class="detail-list">
							<view class="detail-item" v-for="(item, i) in currentDetails.warnSigns" :key="'ws-'+i">
								<text class="item-dot">•</text>
								<text class="item-text">{{ item }}</text>
							</view>
						</view>
					</view>

					<!-- 事前准备 -->
					<view class="detail-section" v-if="currentDetails.before?.length">
						<view class="detail-section-header">
							<text class="detail-icon">📝</text>
							<text class="detail-section-title">事前准备</text>
						</view>
						<view class="detail-list">
							<view class="detail-item" v-for="(item, i) in currentDetails.before" :key="'bf-'+i">
								<text class="item-dot">•</text>
								<text class="item-text">{{ item }}</text>
							</view>
						</view>
					</view>

					<!-- 事发自救 -->
					<view class="detail-section" v-if="currentDetails.during?.length">
						<view class="detail-section-header">
							<text class="detail-icon">🚨</text>
							<text class="detail-section-title">事发自救</text>
						</view>
						<view class="detail-list">
							<view class="detail-item" v-for="(item, i) in currentDetails.during" :key="'dr-'+i">
								<text class="item-dot">•</text>
								<text class="item-text">{{ item }}</text>
							</view>
						</view>
					</view>

					<!-- 事后处置 -->
					<view class="detail-section" v-if="currentDetails.after?.length">
						<view class="detail-section-header">
							<text class="detail-icon">✅</text>
							<text class="detail-section-title">事后处置</text>
						</view>
						<view class="detail-list">
							<view class="detail-item" v-for="(item, i) in currentDetails.after" :key="'af-'+i">
								<text class="item-dot">•</text>
								<text class="item-text">{{ item }}</text>
							</view>
						</view>
					</view>

					<!-- 禁忌事项 -->
					<view class="detail-section danger" v-if="currentDetails.forbidden?.length">
						<view class="detail-section-header">
							<text class="detail-icon">⛔</text>
							<text class="detail-section-title">禁忌事项</text>
						</view>
						<view class="detail-list">
							<view class="detail-item" v-for="(item, i) in currentDetails.forbidden" :key="'fb-'+i">
								<text class="item-dot">•</text>
								<text class="item-text">{{ item }}</text>
							</view>
						</view>
					</view>
				</view>
				<view class="modal-footer">
					<view class="modal-btn confirm" @click="closeGuideDetail">
						<text>我已了解</text>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import WebNavBar from '@/components/WebNavBar.vue'
import WebSidebar from '@/components/WebSidebar.vue'

// 灾害类型指导
const disasterGuides = ref([
	{
		title: '山体滑坡',
		description: '山体滑坡的识别与避险',
		icon: '🏔️',
		level: 'high',
		levelText: '高风险'
	},
	{
		title: '泥石流',
		description: '泥石流的预防与逃生',
		icon: '🌊',
		level: 'high',
		levelText: '高风险'
	},
	{
		title: '地面沉降',
		description: '地面沉降的监测与应对',
		icon: '📉',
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

// 查看指导详情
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
		description: '基本药品和急救用品',
		icon: '💊',
		priority: 'high',
		priorityText: '必备'
	},
	{
		name: '收音机',
		description: '电池供电，获取救援信息',
		icon: '📻',
		priority: 'medium',
		priorityText: '重要'
	},
	{
		name: '充电宝',
		description: '保证通讯设备供电',
		icon: '🔋',
		priority: 'medium',
		priorityText: '重要'
	},
	{
		name: '防护用品',
		description: '口罩、手套、雨衣等',
		icon: '🧤',
		priority: 'medium',
		priorityText: '重要'
	},
	{
		name: '绳索工具',
		description: '绳子、哨子等求救工具',
		icon: '🪢',
		priority: 'low',
		priorityText: '推荐'
	}
])

// 救援联系方式
const rescueContacts = ref([
	{
		name: '火警',
		number: '119',
		icon: '🚒'
	},
	{
		name: '急救',
		number: '120',
		icon: '🚑'
	},
	{
		name: '报警',
		number: '110',
		icon: '🚓'
	},
	{
		name: '地质灾害应急',
		number: '12119',
		icon: '⚠️'
	}
])

// 拨打救援电话
const callRescue = (contact) => {
	uni.showModal({
		title: '拨打电话',
		content: `确定要拨打${contact.name}：${contact.number}吗？`,
		confirmText: '拨打',
		cancelText: '取消',
		success: (res) => {
			if (res.confirm) {
				uni.makePhoneCall({
					phoneNumber: contact.number
				})
			}
		}
	})
}
</script>

<style scoped>
.web-container {
	min-height: 100vh;
	background: #f5f7fa;
}

.main-wrapper {
	margin-left: 240px;
	margin-top: 70px;
	min-height: calc(100vh - 70px);
	transition: margin-left 0.3s ease;
}

.content-container {
	max-width: 1400px;
	margin: 0 auto;
	padding: 30px;
}

/* 页面头部 */
.page-header {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 16px;
	padding: 28px;
	margin-bottom: 30px;
	color: white;
}

.header-content {
	display: flex;
	align-items: center;
	gap: 20px;
}

.header-icon {
	width: 70px;
	height: 70px;
	background: rgba(255, 255, 255, 0.2);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 36px;
}

.header-text {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.header-title {
	font-size: 32px;
	font-weight: 700;
}

.header-subtitle {
	font-size: 15px;
	opacity: 0.9;
}

/* 分组容器 */
.section-container {
	margin-bottom: 30px;
	background: white;
	border-radius: 16px;
	padding: 24px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.section-header {
	display: flex;
	align-items: center;
	gap: 12px;
	margin-bottom: 20px;
	padding-bottom: 16px;
	border-bottom: 2px solid #f0f0f0;
}

.section-icon {
	font-size: 24px;
}

.section-title {
	font-size: 20px;
	font-weight: 600;
	color: #333;
}

/* 灾害指导网格 */
.guide-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
	gap: 20px;
}

.guide-card {
	background: #f8f9fa;
	border-radius: 12px;
	padding: 20px;
	display: flex;
	flex-direction: column;
	align-items: center;
	text-align: center;
	gap: 12px;
	cursor: pointer;
	transition: all 0.3s ease;
	border: 2px solid transparent;
}

.guide-card:hover {
	background: white;
	border-color: #667eea;
	transform: translateY(-4px);
	box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.guide-icon-wrapper {
	width: 70px;
	height: 70px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.guide-icon {
	font-size: 36px;
}

.guide-title {
	font-size: 18px;
	font-weight: 600;
	color: #333;
}

.guide-desc {
	font-size: 13px;
	color: #666;
	line-height: 1.5;
}

.guide-level {
	padding: 4px 16px;
	border-radius: 12px;
	font-size: 12px;
	font-weight: 600;
}

.guide-level.high {
	background: rgba(255, 107, 107, 0.1);
	color: #ff6b6b;
}

.guide-level.medium {
	background: rgba(255, 152, 0, 0.1);
	color: #ff9800;
}

.guide-level.low {
	background: rgba(76, 175, 80, 0.1);
	color: #4caf50;
}

/* 应急步骤 */
.steps-container {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.step-card {
	display: flex;
	gap: 20px;
	padding: 20px;
	background: #f8f9fa;
	border-radius: 12px;
	transition: all 0.3s ease;
}

.step-card:hover {
	background: rgba(102, 126, 234, 0.05);
	transform: translateX(4px);
}

.step-number-wrapper {
	flex-shrink: 0;
	width: 50px;
	height: 50px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
}

.step-number {
	font-size: 24px;
	font-weight: 700;
	color: white;
}

.step-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.step-title {
	font-size: 18px;
	font-weight: 600;
	color: #333;
}

.step-desc {
	font-size: 14px;
	color: #666;
	line-height: 1.6;
}

.step-tips {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-top: 8px;
	padding: 10px 14px;
	background: rgba(102, 126, 234, 0.1);
	border-radius: 8px;
}

.tip-icon {
	font-size: 16px;
}

.tip-text {
	font-size: 13px;
	color: #667eea;
	line-height: 1.5;
}

/* 两栏布局 */
.two-column-layout {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 24px;
	margin-bottom: 30px;
}

.column-card {
	background: white;
	border-radius: 16px;
	padding: 24px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

/* 应急物资 */
.supplies-grid {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.supply-card {
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 14px;
	background: #f8f9fa;
	border-radius: 10px;
	transition: all 0.3s ease;
}

.supply-card:hover {
	background: #e9ecef;
	transform: translateX(4px);
}

.supply-icon {
	width: 44px;
	height: 44px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 10px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 22px;
	flex-shrink: 0;
}

.supply-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.supply-name {
	font-size: 15px;
	font-weight: 600;
	color: #333;
}

.supply-desc {
	font-size: 12px;
	color: #666;
}

.supply-priority {
	padding: 4px 12px;
	border-radius: 10px;
	font-size: 11px;
	font-weight: 600;
	flex-shrink: 0;
}

.supply-priority.high {
	background: rgba(255, 107, 107, 0.1);
	color: #ff6b6b;
}

.supply-priority.medium {
	background: rgba(255, 152, 0, 0.1);
	color: #ff9800;
}

.supply-priority.low {
	background: rgba(76, 175, 80, 0.1);
	color: #4caf50;
}

/* 救援联系 */
.contact-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.contact-card {
	display: flex;
	align-items: center;
	gap: 14px;
	padding: 16px;
	background: #f8f9fa;
	border-radius: 10px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.contact-card:hover {
	background: rgba(102, 126, 234, 0.1);
	transform: translateX(4px);
}

.contact-icon {
	width: 48px;
	height: 48px;
	background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 24px;
	flex-shrink: 0;
}

.contact-content {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.contact-name {
	font-size: 15px;
	font-weight: 600;
	color: #333;
}

.contact-number {
	font-size: 18px;
	font-weight: 700;
	color: #667eea;
}

.contact-action {
	flex-shrink: 0;
}

.action-icon {
	font-size: 24px;
}

/* 详情弹窗 */
.modal-overlay {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.5);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 9999;
	padding: 20px;
}

.modal-content {
	background: white;
	border-radius: 20px;
	width: 100%;
	max-width: 800px;
	max-height: 85vh;
	display: flex;
	flex-direction: column;
	animation: slideUp 0.3s ease;
}

@keyframes slideUp {
	from {
		transform: translateY(50px);
		opacity: 0;
	}
	to {
		transform: translateY(0);
		opacity: 1;
	}
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 24px 28px;
	border-bottom: 1px solid #f0f0f0;
	flex-shrink: 0;
}

.header-left {
	display: flex;
	align-items: center;
	gap: 12px;
}

.modal-icon {
	font-size: 28px;
}

.modal-title {
	font-size: 22px;
	font-weight: 600;
	color: #333;
}

.modal-close {
	font-size: 26px;
	color: #999;
	cursor: pointer;
	padding: 4px;
	transition: color 0.3s ease;
}

.modal-close:hover {
	color: #666;
}

.modal-body {
	flex: 1;
	overflow-y: auto;
	padding: 24px 28px;
}

.detail-section {
	margin-bottom: 24px;
}

.detail-section:last-child {
	margin-bottom: 0;
}

.detail-section.danger {
	background: rgba(255, 107, 107, 0.05);
	padding: 16px;
	border-radius: 12px;
	border-left: 4px solid #ff6b6b;
}

.detail-section-header {
	display: flex;
	align-items: center;
	gap: 10px;
	margin-bottom: 14px;
}

.detail-icon {
	font-size: 20px;
}

.detail-section-title {
	font-size: 17px;
	font-weight: 600;
	color: #333;
}

.detail-list {
	display: flex;
	flex-direction: column;
	gap: 10px;
}

.detail-item {
	display: flex;
	gap: 10px;
	align-items: flex-start;
}

.item-dot {
	color: #667eea;
	font-size: 16px;
	line-height: 1.6;
	flex-shrink: 0;
}

.item-text {
	flex: 1;
	font-size: 14px;
	color: #555;
	line-height: 1.6;
}

.modal-footer {
	padding: 20px 28px;
	border-top: 1px solid #f0f0f0;
	flex-shrink: 0;
}

.modal-btn {
	width: 100%;
	text-align: center;
	padding: 14px;
	border-radius: 12px;
	font-size: 16px;
	font-weight: 600;
	cursor: pointer;
	transition: all 0.3s ease;
}

.modal-btn.confirm {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
}

.modal-btn.confirm:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
	.main-wrapper {
		margin-left: 70px;
	}
}

@media screen and (max-width: 992px) {
	.two-column-layout {
		grid-template-columns: 1fr;
	}
	
	.guide-grid {
		grid-template-columns: repeat(2, 1fr);
	}
}

@media screen and (max-width: 768px) {
	.main-wrapper {
		margin-left: 0;
	}
	
	.content-container {
		padding: 20px;
	}
	
	.guide-grid {
		grid-template-columns: 1fr;
	}
	
	.step-card {
		flex-direction: column;
		align-items: flex-start;
	}
}
</style>

