<template>
	<view class="profile-container">
		<!-- 用户信息区域 -->
		<view class="user-header">
			<view class="header-bg"></view>
			<view class="user-info" v-if="hasLogin">
				<view class="avatar-wrapper" @click="toUserInfoPage">
					<image :src="userInfo.avatar || defaultAvatar" mode="aspectFill" class="user-avatar"></image>
					<view class="avatar-badge">
						<text class="badge-icon">✓</text>
					</view>
				</view>
				<view class="user-details">
					<text class="username">{{ userInfo.nickname || userInfo.username || '用户' }}</text>
					<text class="user-desc">{{ userInfo.mobile || '点击完善个人信息' }}</text>
					<view class="user-tags">
						<text class="user-tag">已认证</text>
					</view>
				</view>
			</view>
			<view class="login-prompt" v-else @click="toLogin">
				<view class="default-avatar">👤</view>
				<view class="login-text">
					<text class="login-title">点击登录</text>
					<text class="login-desc">登录后可设置紧急联系人</text>
				</view>
			</view>
		</view>

		<!-- 登录方式选择区域 -->
		<view class="login-section" v-if="!hasLogin">
			<view class="section-title">选择登录方式</view>
			<uni-forms-item label="登录方式" labelWidth="80">
				<uni-data-checkbox 
					:multiple="false" 
					v-model="loginType" 
					:localdata="loginTypeOption" 
					mode="button"
				></uni-data-checkbox>
			</uni-forms-item>
			<button class="login-btn" @click="toLogin">立即登录</button>
		</view>

		<!-- 功能菜单区域 -->
		<view class="menu-sections">
			<!-- 应急管理 -->
			<view class="menu-section">
				<text class="section-title">应急管理</text>
				<view class="menu-items">
					<view class="menu-item" @click="toEmergencyContacts" v-if="hasLogin">
						<view class="menu-icon emergency">📞</view>
						<view class="menu-content">
							<text class="menu-text">紧急联系人</text>
							<text class="menu-subtitle">设置家人和朋友联系方式</text>
						</view>
						<text class="menu-arrow">›</text>
					</view>
					<view class="menu-item" @click="toSafetyChecklist" v-if="hasLogin">
						<view class="menu-icon safety">✓</view>
						<view class="menu-content">
							<text class="menu-text">应急物资清单</text>
							<text class="menu-subtitle">管理应急物资准备情况</text>
						</view>
						<text class="menu-arrow">›</text>
					</view>
				</view>
			</view>

			<!-- 账户设置 -->
			<view class="menu-section">
				<text class="section-title">账户设置</text>
				<view class="menu-items">
					<view class="menu-item" @click="toUserInfoPage" v-if="hasLogin">
						<view class="menu-icon user">👤</view>
						<text class="menu-text">个人资料</text>
						<text class="menu-arrow">›</text>
					</view>
					<view class="menu-item" @click="toSecuritySettings" v-if="hasLogin">
						<view class="menu-icon lock">🔒</view>
						<text class="menu-text">安全设置</text>
						<text class="menu-arrow">›</text>
					</view>
					<view class="menu-item" @click="toNotificationSettings" v-if="hasLogin">
						<view class="menu-icon notification">🔔</view>
						<text class="menu-text">通知设置</text>
						<text class="menu-arrow">›</text>
					</view>
				</view>
			</view>

			<!-- 其他功能 -->
			<view class="menu-section">
				<text class="section-title">其他</text>
				<view class="menu-items">
					<view class="menu-item" @click="toAbout">
						<view class="menu-icon about">ℹ️</view>
						<text class="menu-text">关于生命线</text>
						<text class="menu-arrow">›</text>
					</view>
					<view class="menu-item" @click="toFeedback" v-if="hasLogin">
						<view class="menu-icon feedback">💬</view>
						<text class="menu-text">意见反馈</text>
						<text class="menu-arrow">›</text>
					</view>
					<view class="menu-item" @click="toHelp">
						<view class="menu-icon help">❓</view>
						<text class="menu-text">使用帮助</text>
						<text class="menu-arrow">›</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 退出登录按钮 -->
		<view class="logout-section" v-if="hasLogin">
			<button class="logout-btn" @click="handleLogout">退出登录</button>
		</view>

		<!-- 紧急联系人弹窗 -->
		<view v-if="showEmergencyModal" class="modal-mask" @click="closeEmergencyModal">
			<view class="modal-content emergency-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">紧急联系人</text>
					<text class="modal-close" @click="closeEmergencyModal">✕</text>
				</view>
				<scroll-view class="modal-body" scroll-y>
					<view class="emergency-list">
						<view class="emergency-item" v-for="(contact, index) in emergencyContacts" :key="index">
							<view class="contact-info">
								<text class="contact-name">{{ contact.name }}</text>
								<text class="contact-relation">{{ contact.relation }}</text>
								<text class="contact-phone">{{ contact.phone }}</text>
							</view>
							<view class="contact-actions">
								<view class="action-btn call" @click="callContact(contact.phone)">
									<text class="btn-icon">📞</text>
								</view>
								<view class="action-btn delete" @click="deleteContact(index)">
									<text class="btn-icon">🗑️</text>
								</view>
							</view>
						</view>
						<view v-if="emergencyContacts.length === 0" class="empty-state-small">
							<text class="empty-icon">📞</text>
							<text class="empty-text">暂无紧急联系人</text>
						</view>
					</view>
				</scroll-view>
				<view class="modal-footer">
					<view class="add-btn" @click="showAddContactForm">
						<text class="add-icon">➕</text>
						<text class="add-text">添加联系人</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 添加联系人表单弹窗 -->
		<view v-if="showAddContactModal" class="modal-mask" @click="closeAddContactModal">
			<view class="modal-content add-contact-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">添加紧急联系人</text>
					<text class="modal-close" @click="closeAddContactModal">✕</text>
				</view>
				<view class="form-body">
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
				<view class="form-footer">
					<view class="form-btn cancel" @click="closeAddContactModal">取消</view>
					<view class="form-btn confirm" @click="confirmAddContact">确定</view>
				</view>
			</view>
		</view>

		<!-- 应急物资清单弹窗 -->
		<view v-if="showSuppliesModal" class="modal-mask" @click="closeSuppliesModal">
			<view class="modal-content supplies-modal" @click.stop>
				<view class="modal-header">
					<text class="modal-title">应急物资清单</text>
					<text class="modal-close" @click="closeSuppliesModal">✕</text>
				</view>
				<view class="supplies-body">
					<view class="supplies-categories">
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
										<text class="check-icon">{{ item.checked ? '✓' : '' }}</text>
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
		
		<!-- 底部导航 -->
		<TabBar />
	</view>
</template>

<script>
import { store, mutations } from '@/uni_modules/uni-id-pages/common/store.js'
import TabBar from '@/components/TabBar.vue'

export default {
	name: 'ProfilePage',
	components: {
		TabBar
	},
	data() {
		return {
			loginType: "weixin",
			loginTypeOption: [{
				"value": "weixin",
				"text": "微信登录"
			}, {
				"value": "univerify", 
				"text": "一键登录"
			}, {
				"value": "username",
				"text": "账号密码"
			}, {
				"value": "smsCode",
				"text": "手机验证码"
			}],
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
	onShow() {
		this.checkLoginStatus()
		this.loadEmergencyData()
		try {
			uni.$emit('route-changed', '/pages/profile/profile')
		} catch (error) {}
	},
	methods: {
		checkLoginStatus() {},
		
		loadEmergencyData() {
			if (this.hasLogin) {
				const savedContacts = uni.getStorageSync('emergencyContacts')
				if (savedContacts) {
					this.emergencyContacts = savedContacts
				}
				
				const savedSupplies = uni.getStorageSync('suppliesCategories')
				if (savedSupplies) {
					this.suppliesCategories = savedSupplies
				}
			}
		},
		
		// 跳转登录页面
		toLogin() {
			if (this.loginType == 'username') {
				uni.navigateTo({
					url: "/uni_modules/uni-id-pages/pages/login/login-withpwd"
				})
			} else {
				uni.navigateTo({
					url: "/uni_modules/uni-id-pages/pages/login/login-withoutpwd?type=" + this.loginType,
					animationType: "slide-in-right",
					animationDuration: 300
				})
			}
		},
		
		// 跳转个人资料页面
		toUserInfoPage() {
			uni.navigateTo({
				url: "/uni_modules/uni-id-pages/pages/userinfo/userinfo?showLoginManage=true"
			})
		},
		
		// 跳转安全设置
		toSecuritySettings() {
			uni.navigateTo({
				url: "/uni_modules/uni-id-pages/pages/userinfo/change_pwd/change_pwd"
			})
		},
		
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
			if (!this.contactForm.name.trim()) {
				uni.showToast({ title: '请输入姓名', icon: 'none' })
				return
			}
			if (!this.contactForm.relation) {
				uni.showToast({ title: '请选择关系', icon: 'none' })
				return
			}
			if (!this.contactForm.phone.trim()) {
				uni.showToast({ title: '请输入电话号码', icon: 'none' })
				return
			}
			
			const phoneReg = /^1[3-9]\d{9}$/
			if (!phoneReg.test(this.contactForm.phone)) {
				uni.showToast({ title: '请输入正确的手机号码', icon: 'none' })
				return
			}
			
			const contact = {
				name: this.contactForm.name.trim(),
				relation: this.contactForm.relation,
				phone: this.contactForm.phone.trim()
			}
			
			this.emergencyContacts.push(contact)
			uni.setStorageSync('emergencyContacts', this.emergencyContacts)
			this.closeAddContactModal()
			uni.showToast({ title: '添加成功', icon: 'success' })
		},
		
		callContact(phone) {
			uni.makePhoneCall({
				phoneNumber: phone
			})
		},
		
		deleteContact(index) {
			uni.showModal({
				title: '确认删除',
				content: '确定要删除这个联系人吗？',
				success: (res) => {
					if (res.confirm) {
						this.emergencyContacts.splice(index, 1)
						uni.setStorageSync('emergencyContacts', this.emergencyContacts)
						uni.showToast({ title: '已删除', icon: 'success' })
					}
				}
			})
		},
		
		toSafetyChecklist() {
			this.showSuppliesModal = true
		},
		
		closeSuppliesModal() {
			this.showSuppliesModal = false
		},
		
		toggleSupply(catIndex, itemIndex) {
			this.suppliesCategories[catIndex].items[itemIndex].checked = 
				!this.suppliesCategories[catIndex].items[itemIndex].checked
			uni.setStorageSync('suppliesCategories', this.suppliesCategories)
		},
		
		getCategoryProgress(category) {
			const total = category.items.length
			const checked = category.items.filter(item => item.checked).length
			return `${checked}/${total}`
		},
		
		toNotificationSettings() {
			uni.showModal({
				title: '通知设置',
				content: '可自定义预警通知的接收方式和时间。\n\n功能开发中，敬请期待！',
				showCancel: false
			})
		},
		
		toFeedback() {
			uni.showModal({
				title: '意见反馈',
				content: '感谢您使用生命线！请告诉我们您的建议和意见。\n\n功能开发中，敬请期待！',
				showCancel: false
			})
		},
		
		// 跳转关于页面
		toAbout() {
			uni.showModal({
				title: '关于生命线',
				content: '生命线 v1.0\n\n基于地理空间大数据的智能地质灾害预警与应急避险系统\n\n© 2024 生命线团队',
				showCancel: false
			})
		},
		
		// 跳转帮助中心
		toHelp() {
			uni.navigateTo({
				url: '/pages/help/help'
			})
		},
		
		// 处理退出登录
		handleLogout() {
			uni.showModal({
				title: '提示',
				content: '确定要退出登录吗？',
				success: (res) => {
					if (res.confirm) {
						mutations.logout()
						uni.showToast({
							title: '已退出登录',
							icon: 'success'
						})
					}
				}
			})
		}
	}
}
</script>

<style lang="scss" scoped>
.profile-container {
	min-height: 100vh;
	background: #f5f7fa;
	padding-bottom: calc(120rpx + env(safe-area-inset-bottom));
}

/* 用户信息区域 */
.user-header {
	position: relative;
	padding: 60rpx 30rpx 80rpx;
	overflow: hidden;
	
	.header-bg {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 100%;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		z-index: 0;
	}
	
	.user-info, .login-prompt {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		color: white;
	}
	
	.avatar-wrapper {
		position: relative;
		margin-right: 24rpx;
		
		.user-avatar {
			width: 120rpx;
			height: 120rpx;
			border-radius: 60rpx;
			border: 5rpx solid rgba(255,255,255,0.3);
			box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.15);
		}
		
		.avatar-badge {
			position: absolute;
			bottom: 0;
			right: 0;
			width: 36rpx;
			height: 36rpx;
			background: linear-gradient(135deg, #4caf50 0%, #43a047 100%);
			border-radius: 18rpx;
			border: 3rpx solid white;
			display: flex;
			align-items: center;
			justify-content: center;
			
			.badge-icon {
				font-size: 18rpx;
				color: white;
				font-weight: bold;
			}
		}
	}
	
	.default-avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 60rpx;
		border: 5rpx solid rgba(255,255,255,0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 56rpx;
		margin-right: 24rpx;
		background: rgba(255,255,255,0.15);
		box-shadow: 0 6rpx 20rpx rgba(0,0,0,0.15);
	}
	
	.user-details, .login-text {
		flex: 1;
		
		.username, .login-title {
			display: block;
			font-size: 36rpx;
			font-weight: 700;
			margin-bottom: 10rpx;
			letter-spacing: 0.5rpx;
		}
		
		.user-desc, .login-desc {
			display: block;
			font-size: 24rpx;
			opacity: 0.9;
			margin-bottom: 10rpx;
		}
		
		.user-tags {
			display: flex;
			gap: 12rpx;
			margin-top: 12rpx;
			
			.user-tag {
				background: rgba(255,255,255,0.25);
				padding: 6rpx 16rpx;
				border-radius: 20rpx;
				font-size: 22rpx;
				backdrop-filter: blur(10rpx);
			}
		}
	}
}

/* 登录区域 */
.login-section {
	background: white;
	margin: 24rpx;
	border-radius: 24rpx;
	padding: 30rpx;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
	
	.section-title {
		display: block;
		font-size: 30rpx;
		font-weight: 600;
		color: #333;
		margin-bottom: 24rpx;
	}
	
	.login-btn {
		width: 100%;
		height: 88rpx;
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		color: white;
		border: none;
		border-radius: 16rpx;
		font-size: 28rpx;
		font-weight: 600;
		margin-top: 24rpx;
		box-shadow: 0 4rpx 16rpx rgba(102, 126, 234, 0.3);
		transition: transform 0.2s ease;
	}
	
	.login-btn:active {
		transform: scale(0.98);
	}
}

/* 功能菜单区域 */
.menu-sections {
	padding: 0 24rpx;
}

.menu-section {
	background: white;
	border-radius: 24rpx;
	margin-bottom: 24rpx;
	overflow: hidden;
	box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
	
	.section-title {
		display: block;
		font-size: 24rpx;
		font-weight: 600;
		color: #999;
		padding: 24rpx 24rpx 12rpx;
		letter-spacing: 0.5rpx;
	}
	
	.menu-items {
		.menu-item {
			display: flex;
			align-items: center;
			padding: 24rpx;
			border-bottom: 1rpx solid #f5f5f5;
			transition: all 0.2s ease;
			
			&:last-child {
				border-bottom: none;
			}
			
			&:active {
				background: #f8f9fa;
				transform: scale(0.99);
			}
			
			.menu-icon {
				width: 72rpx;
				height: 72rpx;
				border-radius: 18rpx;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 32rpx;
				margin-right: 20rpx;
				flex-shrink: 0;
				
				&.emergency {
					background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
				}
				
				&.safety {
					background: linear-gradient(135deg, #4caf50 0%, #43a047 100%);
				}
				
				&.report {
					background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
				}
				
				&.user {
					background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
				}
				
				&.lock {
					background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
				}
				
				&.notification {
					background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
				}
				
				&.about {
					background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
				}
				
				&.feedback {
					background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
				}
				
				&.help {
					background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
				}
			}
			
			.menu-content {
				flex: 1;
				display: flex;
				flex-direction: column;
				gap: 4rpx;
				
				.menu-subtitle {
					font-size: 20rpx;
					color: #999;
					line-height: 1.4;
				}
			}
			
			.menu-text {
				flex: 1;
				font-size: 28rpx;
				color: #333;
				font-weight: 500;
			}
			
			.menu-arrow {
				font-size: 36rpx;
				color: #d0d0d0;
				font-weight: 300;
			}
		}
	}
}

/* 退出登录区域 */
.logout-section {
	padding: 24rpx;
	
	.logout-btn {
		width: 100%;
		height: 88rpx;
		background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
		color: white;
		border: none;
		border-radius: 16rpx;
		font-size: 28rpx;
		font-weight: 600;
		box-shadow: 0 4rpx 16rpx rgba(255, 107, 107, 0.3);
		transition: transform 0.2s ease;
	}
	
	.logout-btn:active {
		transform: scale(0.98);
	}
}

/* 弹窗样式 */
.modal-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background: rgba(0, 0, 0, 0.6);
	display: flex;
	align-items: center;
	justify-content: center;
	z-index: 9999;
	padding: 40rpx;
}

.modal-content {
	background: white;
	border-radius: 24rpx;
	width: 100%;
	max-width: 680rpx;
	max-height: 75vh;
	display: flex;
	flex-direction: column;
	animation: slideUp 0.3s ease;
}

.add-contact-modal {
	max-height: 600rpx;
}

@keyframes slideUp {
	from {
		transform: translateY(100rpx);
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
	padding: 30rpx;
	border-bottom: 1rpx solid #f0f0f0;
}

.modal-title {
	font-size: 30rpx;
	font-weight: 600;
	color: #333;
}

.modal-close {
	font-size: 32rpx;
	color: #999;
	padding: 10rpx;
	line-height: 1;
	transition: color 0.2s ease;
}

.modal-close:active {
	color: #666;
}

.modal-body {
	flex: 1;
	overflow-y: auto;
	padding: 30rpx;
	max-height: 50vh;
}

.supplies-body {
	flex: 1;
	overflow-y: scroll;
	padding: 20rpx 30rpx;
	max-height: 60vh;
}

.modal-footer {
	padding: 20rpx 30rpx;
	border-top: 1rpx solid #f0f0f0;
	flex-shrink: 0;
}

/* 紧急联系人 */
.emergency-list {
	display: flex;
	flex-direction: column;
	gap: 16rpx;
}

.emergency-item {
	background: #f8f9fa;
	border-radius: 16rpx;
	padding: 24rpx;
	display: flex;
	align-items: center;
	justify-content: space-between;
}

.contact-info {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 8rpx;
}

.contact-name {
	font-size: 28rpx;
	font-weight: 600;
	color: #333;
}

.contact-relation {
	font-size: 22rpx;
	color: #667eea;
	background: rgba(102, 126, 234, 0.1);
	padding: 4rpx 10rpx;
	border-radius: 12rpx;
	display: inline-block;
}

.contact-phone {
	font-size: 24rpx;
	color: #666;
}

.contact-actions {
	display: flex;
	gap: 12rpx;
}

.action-btn {
	width: 68rpx;
	height: 68rpx;
	border-radius: 34rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	font-size: 28rpx;
	transition: transform 0.2s ease;
	box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.1);
	
	&:active {
		transform: scale(0.95);
	}
	
	&.call {
		background: linear-gradient(135deg, #4caf50 0%, #43a047 100%);
	}
	
	&.delete {
		background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
	}
}

.add-btn {
	width: 100%;
	height: 88rpx;
	background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
	border-radius: 16rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 12rpx;
	color: white;
	
	.add-icon {
		font-size: 32rpx;
	}
	
	.add-text {
		font-size: 28rpx;
		font-weight: 600;
	}
}

/* 应急物资清单 */
.supplies-categories {
	display: flex;
	flex-direction: column;
	gap: 20rpx;
}

.category-item {
	background: #f8f9fa;
	border-radius: 16rpx;
	overflow: hidden;
}

.category-header {
	background: white;
	padding: 16rpx 20rpx;
	display: flex;
	align-items: center;
	gap: 12rpx;
	border-bottom: 1rpx solid #f0f0f0;
}

.category-icon {
	font-size: 28rpx;
}

.category-name {
	flex: 1;
	font-size: 24rpx;
	font-weight: 600;
	color: #333;
}

.category-progress {
	font-size: 20rpx;
	color: #667eea;
	font-weight: 600;
	background: rgba(102, 126, 234, 0.1);
	padding: 4rpx 10rpx;
	border-radius: 12rpx;
}

.supplies-list {
	padding: 8rpx;
}

.supply-item {
	display: flex;
	align-items: center;
	padding: 12rpx 10rpx;
	background: white;
	border-radius: 10rpx;
	margin-bottom: 6rpx;
	gap: 12rpx;
	transition: background 0.2s;
	
	&:last-child {
		margin-bottom: 0;
	}
	
	&:active {
		background: #f5f5f5;
	}
}

.supply-checkbox {
	width: 36rpx;
	height: 36rpx;
	border: 3rpx solid #d0d0d0;
	border-radius: 8rpx;
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	transition: all 0.2s;
	
	&.checked {
		background: linear-gradient(135deg, #4caf50 0%, #43a047 100%);
		border-color: #4caf50;
		
		.check-icon {
			color: white;
			font-size: 20rpx;
			font-weight: bold;
		}
	}
}

.supply-info {
	flex: 1;
	display: flex;
	flex-direction: column;
	gap: 4rpx;
}

.supply-name {
	font-size: 24rpx;
	color: #333;
	font-weight: 500;
}

.supply-note {
	font-size: 20rpx;
	color: #999;
	line-height: 1.3;
}

/* 添加联系人表单 */
.form-body {
	padding: 30rpx;
}

.form-item {
	margin-bottom: 28rpx;
}

.form-label {
	display: block;
	font-size: 24rpx;
	color: #333;
	margin-bottom: 12rpx;
	font-weight: 500;
}

.form-input {
	width: 100%;
	padding: 16rpx 20rpx;
	border: 1rpx solid #e0e0e0;
	border-radius: 12rpx;
	font-size: 24rpx;
	background: #f8f9fa;
	transition: all 0.2s ease;
	
	&:focus {
		border-color: #667eea;
		background: white;
		box-shadow: 0 2rpx 8rpx rgba(102, 126, 234, 0.1);
	}
}

.relation-options {
	display: flex;
	flex-wrap: wrap;
	gap: 12rpx;
}

.relation-tag {
	padding: 10rpx 18rpx;
	background: #f8f9fa;
	border: 2rpx solid #e0e0e0;
	border-radius: 20rpx;
	font-size: 22rpx;
	color: #666;
	transition: all 0.2s ease;
	
	&:active {
		transform: scale(0.98);
	}
	
	&.active {
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		border-color: #667eea;
		color: white;
		box-shadow: 0 2rpx 8rpx rgba(102, 126, 234, 0.3);
	}
}

.form-footer {
	display: flex;
	gap: 20rpx;
	padding: 20rpx 30rpx;
	border-top: 1rpx solid #f0f0f0;
}

.form-btn {
	flex: 1;
	text-align: center;
	padding: 18rpx;
	border-radius: 16rpx;
	font-size: 26rpx;
	font-weight: 600;
	transition: all 0.2s ease;
	
	&.cancel {
		background: #f8f9fa;
		color: #666;
		border: 1rpx solid #e0e0e0;
	}
	
	&.cancel:active {
		background: #f0f0f0;
	}
	
	&.confirm {
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		color: white;
		box-shadow: 0 2rpx 8rpx rgba(102, 126, 234, 0.3);
	}
	
	&.confirm:active {
		transform: scale(0.98);
	}
}

/* 空状态 */
.empty-state-small {
	text-align: center;
	padding: 60rpx 40rpx;
	
	.empty-icon {
		font-size: 72rpx;
		display: block;
		opacity: 0.3;
		margin-bottom: 16rpx;
	}
	
	.empty-text {
		font-size: 24rpx;
		color: #999;
		display: block;
	}
}

/* 响应式适配 */
@media (max-width: 750rpx) {
	.menu-sections {
		padding: 0 16rpx;
	}
}
</style>