# Web-lifeline 基于 uni-id 云对象的登录与数据隔离实施方案

## 1. 目标与范围

本文档用于指导你在当前 `Web-lifeline` 项目中，落地：

1. 基于 `uni-id` 的用户登录（账号体系）
2. 基于 `uni-id` 的用户数据隔离（每个用户只能读写自己的数据）
3. 将当前 `profile` 页中的本地数据（紧急联系人、应急物资状态）迁移为云端存储

适用范围：
- 前端：`pages/profile/profile.vue`、`services/user.js`
- 云端：`uniCloud-aliyun/cloudfunctions`、`uniCloud-aliyun/database`

---

## 2. 当前项目现状（已结合代码分析）

### 2.1 已具备能力

- 已集成 `uni-id-pages`，并在 `pages.json` 中配置了登录页和 `uniIdRouter.needLogin`。
- `profile` 页已经根据 `store.hasLogin` 控制登录态展示。
- `services/user.js` 已有 `uni_id_token` 存储与 `uniCloud.importObject('UserObject')` 的调用预留。

### 2.2 当前问题

1. **云对象 `UserObject` 尚未落地**
   - 前端已调用 `UserObject`，但云端未发现对应 `cloudfunctions/UserObject/index.obj.js`。

2. **数据仍用本地存储，未隔离**
   - `profile.vue` 直接使用：
     - `emergency_contacts`
     - `supplies_status`
   - 这些 key 是全局 key，不区分用户，存在串数据风险。

3. **数据库 schema 与权限未建立**
   - 当前 `database` 目录未看到与用户业务数据对应的集合（如 `user_emergency_contacts`、`user_supplies_status`）。

---

## 3. 总体技术方案

采用“**uni-id 认证 + 云对象业务接口 + 数据库 owner 字段隔离 + 前端登录态门禁**”四层方案。

### 3.1 架构分层

1. 认证层：`uni-id-pages` + `uni-id-common`
2. 业务接口层：`UserObject` 云对象
3. 数据层：`uniCloud` 集合（每条记录带 `user_id`）
4. 前端门禁层：页面访问控制 + 读写时强制带登录态

### 3.2 数据隔离原则

- 后端永远通过 `uniID` 解析出的 `uid` 作为真实用户身份。
- 查询条件统一附加 `user_id = uid`。
- 新增/更新时统一写入 `user_id = uid`。
- 数据库权限策略禁止跨用户读写。

---

## 4. 实施步骤（按顺序执行）

## 第 1 步：初始化并确认 uni-id 云端配置

### 4.1.1 在项目中补齐标准 uni-id 云函数目录（若未自动生成）

在 `uniCloud-aliyun/cloudfunctions` 中确认以下内容：

- `uni-id-co`（推荐）或 `uni-id`（旧版）
- `common/uni-config-center`
- `common/uni-id-common`

> 建议直接使用 HBuilderX 的“uni-id-pages 初始化向导”再次检查并补齐，避免手工漏配置。

### 4.1.2 配置 provider 与密钥

在 `uni-config-center` 的 `uni-id` 配置中完成：

- token secret（生产环境必须更换）
- passwordSecret（与线上一致）
- 登录方式开关（用户名密码、手机验证码等）

### 4.1.3 初始化系统表

上传并执行 uni-id 相关数据库 schema（如 `uni-id-users` 等系统集合）。

验收标准：
- 能打开 `uni-id-pages` 登录/注册页面
- 能成功注册并登录

---

## 第 2 步：创建业务数据模型（用于隔离）

为当前 profile 模块建立两类业务集合。

### 4.2.1 集合一：`user_emergency_contacts`

字段建议：

- `user_id`: string（必填，索引）
- `contacts`: array（联系人数组）
  - `name`: string
  - `relation`: string
  - `phone`: string
- `created_at`: timestamp
- `updated_at`: timestamp

索引建议：
- 唯一索引：`user_id`

### 4.2.2 集合二：`user_supplies_status`

字段建议：

- `user_id`: string（必填，索引）
- `status_map`: object（对应分类与勾选状态）
- `created_at`: timestamp
- `updated_at`: timestamp

索引建议：
- 唯一索引：`user_id`

### 4.2.3 权限策略建议

若通过云对象统一访问，可先将集合权限设置为仅云函数/云对象可访问；
不建议前端直连数据库进行敏感读写。

验收标准：
- 两个集合可创建成功
- `user_id` 唯一索引生效

---

## 第 3 步：实现 `UserObject` 云对象

### 4.3.1 新增云对象目录

创建：`uniCloud-aliyun/cloudfunctions/UserObject/index.obj.js`

### 4.3.2 建议接口清单

1. `loginByPassword({ username, password })`
2. `registerAccount(payload)`
3. `logout()`
4. `getProfile()` / `updateProfile(data)`
5. `getEmergencyContacts()` / `updateEmergencyContacts(contacts)`
6. `getSuppliesStatus()` / `updateSuppliesStatus(statusMap)`

### 4.3.3 关键实现要点

- 每个业务接口先通过 `uni-id-common` 获取当前用户 `uid`。
- 所有查询都带 `where({ user_id: uid })`。
- upsert 模式：不存在则创建，存在则更新。
- 写入时自动维护 `updated_at`。
- 对手机号、联系人数量、字段长度做后端校验。

### 4.3.4 返回规范建议

统一返回：

- 成功：`{ code: 0, message: 'ok', data: ... }`
- 失败：`{ code: 非0, message: '具体错误' }`

与前端 `services/user.js` 现有风格保持一致。

验收标准：
- 登录后可成功调用 `getEmergencyContacts/getSuppliesStatus`
- 切换账号后读取到不同数据

---

## 第 4 步：前端服务层改造（`services/user.js`）

### 4.4.1 保留当前“云端优先、本地兜底”策略

你当前 `services/user.js` 已具备这个思路，建议增强如下：

1. 新增：
   - `getSuppliesStatus()`
   - `updateSuppliesStatus(status)`

2. 登录后调用 `uniCloud.setUniIdToken(token)`（你已实现）

3. 对云对象错误做统一降级：
   - 网络异常时可临时回退本地（可选）
   - 但应提示“当前为离线数据，待同步”

### 4.4.2 本地存储 key 用户化（仅作为兜底缓存）

当前 `profile.vue` 使用全局 key，建议改为：

- `emergency_contacts_${uid}`
- `supplies_status_${uid}`

若拿不到 uid，则只读不写或使用游客 key。

---

## 第 5 步：页面改造（`pages/profile/profile.vue`）

### 4.5.1 替换数据来源

把以下方法从“直接 storage”改为“调用 `services/user.js`”：

- `loadEmergencyContacts` → `await getEmergencyContacts()`
- `saveEmergencyContacts` → `await updateEmergencyContacts(...)`
- `loadSuppliesStatus` → `await getSuppliesStatus()`
- `saveSuppliesStatus` → `await updateSuppliesStatus(...)`

### 4.5.2 增加登录态监听与切换清理

- `onShow` 时检测登录态变化，重新拉取用户数据。
- 退出登录后清空内存态（数组、表单状态），避免 UI 残留。

### 4.5.3 交互优化建议

- 首次打开 profile：显示加载态 skeleton。
- 保存联系人/物资时：显示“保存中”状态，防止重复提交。

验收标准：
- 登录后新增联系人，刷新页面数据仍在（云端）
- 退出后再登录另一个账号，不会看到前一个账号的数据

---

## 第 6 步：数据迁移策略（避免老用户丢数据）

考虑已有本地数据用户，建议做“一次性迁移”：

1. 登录成功后检查本地旧 key：
   - `emergency_contacts`
   - `supplies_status`
2. 若云端无数据且本地有数据：上传到云端。
3. 迁移成功后写入标记：`migration_done_${uid}=1`。
4. 后续仅使用云端 + 用户化缓存。

---

## 第 7 步：安全与风控要求

1. **后端权限优先**：不要相信前端传入的 `user_id`。
2. **输入校验**：手机号、数组长度、字段类型必须后端校验。
3. **频率限制**：对登录接口做基础频控（防暴力破解）。
4. **敏感日志脱敏**：禁止打印明文密码/token。
5. **token 生命周期**：设置合理过期时间，支持刷新或重新登录。

---

## 5. 联调与验收清单

## 5.1 功能验收

- [ ] 用户注册成功
- [ ] 用户登录成功
- [ ] 个人资料可读写
- [ ] 紧急联系人可增删改查
- [ ] 应急物资状态可保存并恢复
- [ ] 退出登录后访问受限页面会被引导到登录

## 5.2 隔离验收（关键）

- [ ] A 账号写入联系人 X
- [ ] 切换到 B 账号后，看不到 X
- [ ] 切回 A 账号，X 仍存在
- [ ] 数据库中每条记录均有 `user_id`

## 5.3 异常验收

- [ ] token 过期时自动跳转登录
- [ ] 云对象异常时有错误提示
- [ ] 弱网场景不导致页面崩溃

---

## 6. 推荐实施顺序（最小可用里程碑）

### M1（1天）

- uni-id 配置完成
- 登录/注册跑通

### M2（1天）

- `UserObject` 实现联系人与物资接口
- 数据库集合与索引完成

### M3（0.5~1天）

- `profile.vue` 改造为云端读写
- 完成账号隔离联调

### M4（0.5天）

- 增加迁移逻辑、异常提示、边界处理

---

## 7. 你下一步可以直接执行的任务

1. 先补齐并发布 `uni-id` 相关云端配置（第 1 步）。
2. 新建 `user_emergency_contacts`、`user_supplies_status` 两个集合（第 2 步）。
3. 创建 `UserObject` 并先实现 4 个接口：
   - `loginByPassword`
   - `getEmergencyContacts`
   - `updateEmergencyContacts`
   - `getSuppliesStatus`
4. 改造 `services/user.js` 增加物资状态接口。
5. 改造 `profile.vue` 的 4 个 load/save 方法。
6. 按第 5 章清单逐项验收。

---

如果你愿意，我下一步可以直接基于这个文档继续帮你做“代码落地版”：
- 先创建 `UserObject/index.obj.js` 的完整实现骨架；
- 再把 `profile.vue` 改成真正走云对象读写；
- 最后补一轮登录态与异常处理细节。


还差的核心步骤
1) 云对象 UserObject 还未落地（阻塞项）
文档要求有：uniCloud-aliyun/cloudfunctions/UserObject/index.obj.js
当前仓库没有这个目录/文件。
影响：services/user.js 虽然在调用 uniCloud.importObject('UserObject')，但后端接口不存在，实际无法走“按 uid 隔离”的云端读写。
2) 隔离用业务集合还未创建（阻塞项）
文档要求：
user_emergency_contacts
user_supplies_status
且 user_id 唯一索引
当前 uniCloud-aliyun/database 里未看到这两个集合的 schema/index 文件。
影响：没有“每用户一份数据”的落库模型，无法实现真正隔离。
3) profile.vue 仍在读写全局本地 key（未隔离）
当前仍使用：
emergency_contacts
supplies_status
这两个是全局 key，不区分账号。
影响：同设备切账号会串数据（你文档里提到的风险仍存在）。
4) services/user.js 只覆盖了联系人，未覆盖物资状态
已有：getEmergencyContacts / updateEmergencyContacts
缺少：getSuppliesStatus / updateSuppliesStatus
影响：profile 物资清单无法接入云端隔离。
5) 页面生命周期与登录态切换处理不足
文档要求 onShow 检测登录态变化并重新拉取。
当前 profile.vue 主要在 onLoad 加载一次。
影响：登录/退出/切账号后，页面数据可能残留或不刷新。
6) 本地兜底缓存还未“用户化 key”
文档建议本地兜底改成：
emergency_contacts_${uid}
supplies_status_${uid}
当前仍是固定 key。
影响：即使做了本地兜底，也会有跨账号污染风险。
7) 旧数据一次性迁移逻辑未实现
还没有“检测旧 key -> 首次登录迁移到云端 -> 写 migration_done_${uid}”这条链路。
影响：老用户历史本地数据无法无损迁移。
8) 安全侧要求还未体现到代码
后端输入校验、频控、敏感日志脱敏、token 过期处理细节等，当前仓库未看到对应落地。
影响：即使功能可用，安全与稳定性还不达标。
你当前“可能已完成但仓库无法确认”的部分
从你截图看，云端有 uni-id-users 数据，说明 uni-id 基础登录体系大概率已经跑通。
但这部分配置（uni-id-co、uni-config-center、系统表初始化）在当前仓库里不完整可见，所以我只能判断为“环境里可能已完成”。
建议你下一步就按这个顺序补齐
先建 UserObject（至少先实现 get/updateEmergencyContacts + get/updateSuppliesStatus + uid 鉴权）。
新建两个业务集合并加 user_id 唯一索引。
改 services/user.js 增加物资状态接口。
改 profile.vue 的 load/save 全部改走 service，不再直接 uni.getStorageSync(...)。
加 onShow 登录态变化刷新 + 退出后内存清空。
最后补迁移逻辑与异常提示。