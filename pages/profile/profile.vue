<template>
	<view class="web-container">
		<!-- 顶部导航栏 -->
		<WebNavBar />
		
		<!-- 侧边栏 -->
		<WebSidebar />
		
		<!-- 主内容区 -->
		<view class="main-wrapper">
			<view class="content-container">
				<!-- 用户信息卡片 -->
				<view class="profile-header">
					<view class="user-card" v-if="hasLogin">
						<view class="user-bg"></view>
						<view class="user-main">
							<view class="avatar-section" @click="toUserInfoPage">
								<image :src="userInfo.avatar || defaultAvatar" mode="aspectFill" class="user-avatar"></image>
								<view class="avatar-badge">✓</view>
							</view>
							<view class="user-details">
								<text class="username">{{ userInfo.nickname || userInfo.username || '用户' }}</text>
								<text class="user-desc">{{ userInfo.mobile || '点击完善个人信息' }}</text>
								<view class="user-tags">
									<view class="user-tag verified">
										<text class="tag-icon">✓</text>
										<text>已认证</text>
									</view>
								</view>
							</view>
						</view>
					</view>
					
					<view class="login-card" v-else>
						<view class="login-content" @click="toLogin">
							<view class="default-avatar">👤</view>
							<view class="login-info">
								<text class="login-title">点击登录</text>
								<text class="login-desc">登录后可设置紧急联系人和管理应急物资</text>
							</view>
							<view class="login-arrow">›</view>
						</view>
					</view>
				</view>

				<!-- 功能区域网格 -->
				<view class="feature-sections">
					<!-- 应急管理 -->
					<view class="section-card emergency-section" v-if="hasLogin">
						<view class="section-header">
							<text class="section-icon">🚨</text>
							<text class="section-title">应急管理</text>
						</view>
						<view class="menu-grid">
							<view class="menu-card" @click="toEmergencyContacts">
								<view class="menu-icon-wrapper emergency">
									<text class="menu-icon">📞</text>
								</view>
								<view class="menu-info">
									<text class="menu-title">紧急联系人</text>
									<text class="menu-subtitle">设置家人和朋友联系方式</text>
								</view>
							</view>
							<view class="menu-card" @click="toSafetyChecklist">
								<view class="menu-icon-wrapper safety">
									<text class="menu-icon">✓</text>
								</view>
								<view class="menu-info">
									<text class="menu-title">应急物资清单</text>
									<text class="menu-subtitle">管理应急物资准备情况</text>
								</view>
							</view>
						</view>
					</view>

					<!-- 账户设置 -->
					<view class="section-card account-section" v-if="hasLogin">
						<view class="section-header">
							<text class="section-icon">⚙️</text>
							<text class="section-title">账户设置</text>
						</view>
						<view class="menu-list">
							<view class="menu-item" @click="toUserInfoPage">
								<view class="item-left">
									<view class="item-icon user">👤</view>
									<text class="item-text">个人资料</text>
								</view>
								<text class="item-arrow">›</text>
							</view>
							<view class="menu-item" @click="toSecuritySettings">
								<view class="item-left">
									<view class="item-icon lock">🔒</view>
									<text class="item-text">安全设置</text>
								</view>
								<text class="item-arrow">›</text>
							</view>
							<view class="menu-item" @click="toNotificationSettings">
								<view class="item-left">
									<view class="item-icon notification">🔔</view>
									<text class="item-text">通知设置</text>
								</view>
								<text class="item-arrow">›</text>
							</view>
						</view>
					</view>

					<!-- 其他功能 -->
					<view class="section-card other-section">
						<view class="section-header">
							<text class="section-icon">📌</text>
							<text class="section-title">其他</text>
						</view>
						<view class="menu-list">
							<view class="menu-item" @click="toAbout">
								<view class="item-left">
									<view class="item-icon about">ℹ️</view>
									<text class="item-text">关于生命线</text>
								</view>
								<text class="item-arrow">›</text>
							</view>
							<view class="menu-item" @click="toFeedback" v-if="hasLogin">
								<view class="item-left">
									<view class="item-icon feedback">💬</view>
									<text class="item-text">意见反馈</text>
								</view>
								<text class="item-arrow">›</text>
							</view>
							<view class="menu-item" @click="toHelp">
								<view class="item-left">
									<view class="item-icon help">❓</view>
									<text class="item-text">使用帮助</text>
								</view>
								<text class="item-arrow">›</text>
							</view>
						</view>
					</view>
				</view>

				<!-- 退出登录 -->
				<view class="logout-section" v-if="hasLogin">
					<view class="logout-btn" @click="handleLogout">
						<text class="logout-icon">🚪</text>
						<text>退出登录</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 紧急联系人弹窗 -->
		<view v-if="showEmergencyModal" class="modal-overlay" @click="closeEmergencyModal">
			<view class="modal-content emergency-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">紧急联系人</text>
					<text class="modal-close" @click="closeEmergencyModal">✕</text>
				</view>
				<view class="modal-body">
					<view class="emergency-list">
						<view class="emergency-item" v-for="(contact, index) in emergencyContacts" :key="index">
							<view class="contact-info">
								<text class="contact-name">{{ contact.name }}</text>
								<text class="contact-relation">{{ contact.relation }}</text>
								<text class="contact-phone">{{ contact.phone }}</text>
							</view>
							<view class="contact-actions">
								<view class="action-btn call" @click="callContact(contact.phone)">
									<text>📞</text>
								</view>
								<view class="action-btn delete" @click="deleteContact(index)">
									<text>🗑️</text>
								</view>
							</view>
						</view>
						<view v-if="emergencyContacts.length === 0" class="empty-state-small">
							<text class="empty-icon">📞</text>
							<text class="empty-text">暂无紧急联系人</text>
						</view>
					</view>
				</view>
				<view class="modal-footer">
					<view class="add-btn" @click="showAddContactForm">
						<text class="add-icon">➕</text>
						<text>添加联系人</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 添加联系人表单 -->
		<view v-if="showAddContactModal" class="modal-overlay" @click="closeAddContactModal">
			<view class="modal-content add-contact-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">添加紧急联系人</text>
					<text class="modal-close" @click="closeAddContactModal">✕</text>
				</view>
				<view class="modal-body">
					<view class="form-item">
						<text class="form-label">姓名 *</text>
						<input 
							class="form-input" 
							v-model="contactForm.name" 
							placeholder="请输入联系人姓名"
							maxlength="20"
						/>
					</view>
					
					<view class="form-item">
						<text class="form-label">关系 *</text>
						<view class="relation-options">
							<view 
								class="relation-tag" 
								v-for="rel in relationOptions" 
								:key="rel"
								:class="{ active: contactForm.relation === rel }"
								@click="contactForm.relation = rel"
							>
								{{ rel }}
							</view>
						</view>
					</view>
					
					<view class="form-item">
						<text class="form-label">电话号码 *</text>
						<input 
							class="form-input" 
							v-model="contactForm.phone" 
							placeholder="请输入手机号码"
							type="number"
							maxlength="11"
						/>
					</view>
				</view>
				<view class="modal-footer">
					<view class="modal-btn cancel" @click="closeAddContactModal">取消</view>
					<view class="modal-btn confirm" @click="confirmAddContact">确定</view>
				</view>
			</view>
		</view>

		<!-- 应急物资清单弹窗 -->
		<view v-if="showSuppliesModal" class="modal-overlay" @click="closeSuppliesModal">
			<view class="modal-content supplies-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">应急物资清单</text>
					<text class="modal-close" @click="closeSuppliesModal">✕</text>
				</view>
				<view class="modal-body supplies-body">
					<view class="category-item" v-for="(category, catIndex) in suppliesCategories" :key="catIndex">
						<view class="category-header">
							<text class="category-icon">{{ category.icon }}</text>
							<text class="category-name">{{ category.name }}</text>
							<text class="category-progress">{{ getCategoryProgress(category) }}</text>
						</view>
						<view class="supplies-list">
							<view 
								class="supply-item" 
								v-for="(item, index) in category.items" 
								:key="index"
								@click="toggleSupply(catIndex, index)"
							>
								<view class="supply-checkbox" :class="{ checked: item.checked }">
									<text>{{ item.checked ? '✓' : '' }}</text>
								</view>
								<view class="supply-info">
									<text class="supply-name">{{ item.name }}</text>
									<text class="supply-note">{{ item.note }}</text>
								</view>
							</view>
						</view>
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import { store, mutations } from '@/uni_modules/uni-id-pages/common/store.js'
import WebNavBar from '@/components/WebNavBar.vue'
import WebSidebar from '@/components/WebSidebar.vue'

export default {
	name: 'ProfilePage',
	components: {
		WebNavBar,
		WebSidebar
	},
	data() {
		return {
			loginType: "weixin",
			defaultAvatar: '/static/logo.png',
			showEmergencyModal: false,
			showSuppliesModal: false,
			showAddContactModal: false,
			contactForm: {
				name: '',
				relation: '',
				phone: ''
			},
			relationOptions: ['父亲', '母亲', '配偶', '子女', '兄弟姐妹', '朋友', '其他'],
			emergencyContacts: [],
			suppliesCategories: [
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
			]
		}
	},
	computed: {
		hasLogin() {
			return store.hasLogin
		},
		userInfo() {
			return store.userInfo
		}
	},
	onLoad() {
		this.loadEmergencyContacts()
		this.loadSuppliesStatus()
	},
	methods: {
		// 登录相关
		toLogin() {
			uni.navigateTo({
				url: '/uni_modules/uni-id-pages/pages/login/login-withpwd'
			})
		},
		
		// 导航方法
		toUserInfoPage() {
			if (!this.hasLogin) {
				this.toLogin()
				return
			}
			uni.navigateTo({
				url: '/uni_modules/uni-id-pages/pages/userinfo/userinfo'
			})
		},
		
		toSecuritySettings() {
			uni.showToast({ title: '功能开发中', icon: 'none' })
		},
		
		toNotificationSettings() {
			uni.showToast({ title: '功能开发中', icon: 'none' })
		},
		
		toAbout() {
			uni.showModal({
				title: '关于生命线',
				content: '生命线 v1.0.0\n地质灾害预警与应急避险应用\n\n致力于为用户提供及时准确的地质灾害预警信息，帮助用户做好应急准备，保障生命安全。',
				showCancel: false
			})
		},
		
		toFeedback() {
			uni.showToast({ title: '功能开发中', icon: 'none' })
		},
		
		toHelp() {
			uni.switchTab({ url: '/pages/help/help' })
		},
		
		// 紧急联系人相关
		toEmergencyContacts() {
			this.showEmergencyModal = true
		},
		
		closeEmergencyModal() {
			this.showEmergencyModal = false
		},
		
		showAddContactForm() {
			this.contactForm = {
				name: '',
				relation: '',
				phone: ''
			}
			this.showAddContactModal = true
		},
		
		closeAddContactModal() {
			this.showAddContactModal = false
		},
		
		confirmAddContact() {
			if (!this.contactForm.name || !this.contactForm.relation || !this.contactForm.phone) {
				uni.showToast({ title: '请填写完整信息', icon: 'none' })
				return
			}
			
			if (!/^1[3-9]\d{9}$/.test(this.contactForm.phone)) {
				uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
				return
			}
			
			this.emergencyContacts.push({ ...this.contactForm })
			this.saveEmergencyContacts()
			this.closeAddContactModal()
			uni.showToast({ title: '添加成功', icon: 'success' })
		},
		
		callContact(phone) {
			uni.makePhoneCall({ phoneNumber: phone })
		},
		
		deleteContact(index) {
			uni.showModal({
				title: '确认删除',
				content: '确定要删除这个联系人吗？',
				success: (res) => {
					if (res.confirm) {
						this.emergencyContacts.splice(index, 1)
						this.saveEmergencyContacts()
						uni.showToast({ title: '删除成功', icon: 'success' })
					}
				}
			})
		},
		
		loadEmergencyContacts() {
			try {
				const contacts = uni.getStorageSync('emergency_contacts')
				if (contacts) {
					this.emergencyContacts = JSON.parse(contacts)
				}
			} catch (e) {
				console.error('加载紧急联系人失败:', e)
			}
		},
		
		saveEmergencyContacts() {
			try {
				uni.setStorageSync('emergency_contacts', JSON.stringify(this.emergencyContacts))
			} catch (e) {
				console.error('保存紧急联系人失败:', e)
			}
		},
		
		// 应急物资相关
		toSafetyChecklist() {
			this.showSuppliesModal = true
		},
		
		closeSuppliesModal() {
			this.showSuppliesModal = false
		},
		
		toggleSupply(catIndex, itemIndex) {
			this.suppliesCategories[catIndex].items[itemIndex].checked = 
				!this.suppliesCategories[catIndex].items[itemIndex].checked
			this.saveSuppliesStatus()
		},
		
		getCategoryProgress(category) {
			const total = category.items.length
			const checked = category.items.filter(item => item.checked).length
			return `${checked}/${total}`
		},
		
		loadSuppliesStatus() {
			try {
				const status = uni.getStorageSync('supplies_status')
				if (status) {
					const savedStatus = JSON.parse(status)
					this.suppliesCategories.forEach((category, catIndex) => {
						category.items.forEach((item, itemIndex) => {
							if (savedStatus[catIndex] && savedStatus[catIndex][itemIndex] !== undefined) {
								item.checked = savedStatus[catIndex][itemIndex]
							}
						})
					})
				}
			} catch (e) {
				console.error('加载物资状态失败:', e)
			}
		},
		
		saveSuppliesStatus() {
			try {
				const status = {}
				this.suppliesCategories.forEach((category, catIndex) => {
					status[catIndex] = {}
					category.items.forEach((item, itemIndex) => {
						status[catIndex][itemIndex] = item.checked
					})
				})
				uni.setStorageSync('supplies_status', JSON.stringify(status))
			} catch (e) {
				console.error('保存物资状态失败:', e)
			}
		},
		
		// 退出登录
		handleLogout() {
			uni.showModal({
				title: '确认退出',
				content: '确定要退出登录吗？',
				success: (res) => {
					if (res.confirm) {
						mutations.logout()
						uni.showToast({ title: '已退出登录', icon: 'success' })
					}
				}
			})
		}
	}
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
	max-width: 1200px;
	margin: 0 auto;
	padding: 30px;
}

/* 用户信息卡片 */
.profile-header {
	margin-bottom: 30px;
}

.user-card {
	position: relative;
	background: white;
	border-radius: 16px;
	overflow: hidden;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.user-bg {
	height: 120px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.user-main {
	display: flex;
	align-items: flex-start;
	gap: 24px;
	padding: 0 30px 30px 30px;
	margin-top: -50px;
	position: relative;
}

.avatar-section {
	flex-shrink: 0;
	position: relative;
	cursor: pointer;
}

.user-avatar {
	width: 100px;
	height: 100px;
	border-radius: 50%;
	border: 4px solid white;
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.avatar-badge {
	position: absolute;
	bottom: 5px;
	right: 5px;
	width: 28px;
	height: 28px;
	background: #43e97b;
	border-radius: 50%;
	border: 3px solid white;
	display: flex;
	align-items: center;
	justify-content: center;
	color: white;
	font-size: 14px;
	font-weight: bold;
}

.user-details {
	flex: 1;
	padding-top: 20px;
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.username {
	font-size: 26px;
	font-weight: 700;
	color: #333;
}

.user-desc {
	font-size: 14px;
	color: #666;
}

.user-tags {
	display: flex;
	gap: 10px;
	margin-top: 8px;
}

.user-tag {
	display: flex;
	align-items: center;
	gap: 4px;
	padding: 6px 14px;
	border-radius: 20px;
	font-size: 13px;
	font-weight: 500;
}

.user-tag.verified {
	background: rgba(67, 233, 123, 0.1);
	color: #43e97b;
}

.tag-icon {
	font-size: 12px;
}

/* 登录卡片 */
.login-card {
	background: white;
	border-radius: 16px;
	padding: 30px;
	box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.login-content {
	display: flex;
	align-items: center;
	gap: 20px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.login-content:hover {
	transform: translateX(4px);
}

.default-avatar {
	width: 70px;
	height: 70px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 50%;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 36px;
	flex-shrink: 0;
}

.login-info {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 6px;
}

.login-title {
	font-size: 22px;
	font-weight: 600;
	color: #333;
}

.login-desc {
	font-size: 14px;
	color: #666;
}

.login-arrow {
	font-size: 32px;
	color: #999;
}

/* 功能区域 */
.feature-sections {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
	gap: 24px;
	margin-bottom: 24px;
}

.section-card {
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
	font-size: 18px;
	font-weight: 600;
	color: #333;
}

/* 网格菜单 */
.menu-grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 16px;
}

.menu-card {
	display: flex;
	gap: 14px;
	padding: 18px;
	background: #f8f9fa;
	border-radius: 12px;
	cursor: pointer;
	transition: all 0.3s ease;
	border: 2px solid transparent;
}

.menu-card:hover {
	background: white;
	border-color: #667eea;
	transform: translateY(-4px);
	box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
}

.menu-icon-wrapper {
	width: 50px;
	height: 50px;
	border-radius: 12px;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
}

.menu-icon-wrapper.emergency {
	background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
}

.menu-icon-wrapper.safety {
	background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.menu-icon {
	font-size: 24px;
}

.menu-info {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.menu-title {
	font-size: 16px;
	font-weight: 600;
	color: #333;
}

.menu-subtitle {
	font-size: 12px;
	color: #666;
	line-height: 1.4;
}

/* 列表菜单 */
.menu-list {
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.menu-item {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 16px;
	background: #f8f9fa;
	border-radius: 10px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.menu-item:hover {
	background: rgba(102, 126, 234, 0.1);
	transform: translateX(4px);
}

.item-left {
	display: flex;
	align-items: center;
	gap: 14px;
}

.item-icon {
	width: 40px;
	height: 40px;
	border-radius: 10px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 20px;
}

.item-icon.user { background: rgba(102, 126, 234, 0.1); }
.item-icon.lock { background: rgba(255, 107, 107, 0.1); }
.item-icon.notification { background: rgba(255, 152, 0, 0.1); }
.item-icon.about { background: rgba(67, 233, 123, 0.1); }
.item-icon.feedback { background: rgba(79, 172, 254, 0.1); }
.item-icon.help { background: rgba(250, 112, 154, 0.1); }

.item-text {
	font-size: 15px;
	font-weight: 500;
	color: #333;
}

.item-arrow {
	font-size: 20px;
	color: #999;
}

/* 退出登录 */
.logout-section {
	margin-top: 30px;
}

.logout-btn {
	width: 100%;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	padding: 16px;
	background: white;
	border: 2px solid #ff6b6b;
	color: #ff6b6b;
	border-radius: 12px;
	font-size: 16px;
	font-weight: 600;
	cursor: pointer;
	transition: all 0.3s ease;
}

.logout-btn:hover {
	background: #ff6b6b;
	color: white;
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(255, 107, 107, 0.3);
}

.logout-icon {
	font-size: 18px;
}

/* 弹窗样式 */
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
	max-width: 600px;
	max-height: 80vh;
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

.modal-title {
	font-size: 20px;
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

.modal-footer {
	padding: 20px 28px;
	border-top: 1px solid #f0f0f0;
	flex-shrink: 0;
}

/* 紧急联系人 */
.emergency-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.emergency-item {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 16px;
	background: #f8f9fa;
	border-radius: 12px;
}

.contact-info {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.contact-name {
	font-size: 16px;
	font-weight: 600;
	color: #333;
}

.contact-relation {
	font-size: 13px;
	color: #999;
}

.contact-phone {
	font-size: 15px;
	color: #667eea;
	font-weight: 500;
}

.contact-actions {
	display: flex;
	gap: 8px;
}

.action-btn {
	width: 40px;
	height: 40px;
	border-radius: 10px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 18px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.action-btn.call {
	background: rgba(67, 233, 123, 0.1);
}

.action-btn.call:hover {
	background: #43e97b;
	transform: scale(1.1);
}

.action-btn.delete {
	background: rgba(255, 107, 107, 0.1);
}

.action-btn.delete:hover {
	background: #ff6b6b;
	transform: scale(1.1);
}

.empty-state-small {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: 40px;
	text-align: center;
	gap: 12px;
}

.empty-icon {
	font-size: 48px;
}

.empty-text {
	font-size: 14px;
	color: #999;
}

.add-btn {
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 8px;
	padding: 14px;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
	border-radius: 12px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.add-btn:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.add-icon {
	font-size: 18px;
}

/* 表单 */
.form-item {
	margin-bottom: 20px;
}

.form-label {
	display: block;
	font-size: 14px;
	color: #333;
	margin-bottom: 10px;
	font-weight: 500;
}

.form-input {
	width: 100%;
	padding: 12px 16px;
	border: 1px solid #e0e0e0;
	border-radius: 10px;
	font-size: 14px;
	background: #f8f9fa;
	transition: all 0.3s ease;
}

.form-input:focus {
	border-color: #667eea;
	background: white;
	outline: none;
}

.relation-options {
	display: grid;
	grid-template-columns: repeat(4, 1fr);
	gap: 10px;
}

.relation-tag {
	padding: 10px;
	text-align: center;
	background: #f8f9fa;
	border: 2px solid transparent;
	border-radius: 8px;
	font-size: 13px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.relation-tag:hover {
	background: #e9ecef;
}

.relation-tag.active {
	background: rgba(102, 126, 234, 0.1);
	border-color: #667eea;
	color: #667eea;
	font-weight: 600;
}

.modal-btn {
	flex: 1;
	text-align: center;
	padding: 14px;
	border-radius: 12px;
	font-size: 15px;
	font-weight: 600;
	cursor: pointer;
	transition: all 0.3s ease;
}

.modal-btn.cancel {
	background: #f8f9fa;
	color: #666;
}

.modal-btn.cancel:hover {
	background: #e9ecef;
}

.modal-btn.confirm {
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	color: white;
}

.modal-btn.confirm:hover {
	transform: translateY(-2px);
	box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

/* 应急物资 */
.supplies-body {
	display: flex;
	flex-direction: column;
	gap: 20px;
}

.category-item {
	border: 1px solid #f0f0f0;
	border-radius: 12px;
	overflow: hidden;
}

.category-header {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 16px 20px;
	background: #f8f9fa;
	border-bottom: 1px solid #f0f0f0;
}

.category-icon {
	font-size: 22px;
}

.category-name {
	flex: 1;
	font-size: 16px;
	font-weight: 600;
	color: #333;
}

.category-progress {
	font-size: 13px;
	color: #667eea;
	font-weight: 600;
}

.supplies-list {
	padding: 12px;
	display: flex;
	flex-direction: column;
	gap: 8px;
}

.supply-item {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 12px;
	background: white;
	border-radius: 8px;
	cursor: pointer;
	transition: all 0.3s ease;
}

.supply-item:hover {
	background: rgba(102, 126, 234, 0.05);
}

.supply-checkbox {
	width: 22px;
	height: 22px;
	border: 2px solid #ddd;
	border-radius: 6px;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 14px;
	color: white;
	flex-shrink: 0;
	transition: all 0.3s ease;
}

.supply-checkbox.checked {
	background: #43e97b;
	border-color: #43e97b;
}

.supply-info {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4px;
}

.supply-name {
	font-size: 14px;
	font-weight: 500;
	color: #333;
}

.supply-note {
	font-size: 12px;
	color: #999;
}

/* 响应式设计 */
@media screen and (max-width: 1200px) {
	.main-wrapper {
		margin-left: 70px;
	}
}

@media screen and (max-width: 992px) {
	.feature-sections {
		grid-template-columns: 1fr;
	}
	
	.menu-grid {
		grid-template-columns: 1fr;
	}
}

@media screen and (max-width: 768px) {
	.main-wrapper {
		margin-left: 0;
	}
	
	.content-container {
		padding: 20px;
	}
	
	.user-main {
		flex-direction: column;
		align-items: center;
		text-align: center;
	}
	
	.relation-options {
		grid-template-columns: repeat(2, 1fr);
	}
}
</style>

