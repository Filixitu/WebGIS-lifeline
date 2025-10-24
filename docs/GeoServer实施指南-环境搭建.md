# GeoServer 实施指南 - 环境搭建

## 第一步:安装 PostgreSQL + PostGIS

### Windows 环境安装

#### 1. 下载 PostgreSQL
```
访问: https://www.postgresql.org/download/windows/
推荐版本: PostgreSQL 14.x 或更高
选择: Windows x86-64 installer
```

#### 2. 安装步骤
```powershell
# 1. 运行安装程序
# 2. 设置安装目录: C:\Program Files\PostgreSQL\14
# 3. 选择组件:
#    ✅ PostgreSQL Server
#    ✅ pgAdmin 4 (管理工具)
#    ✅ Stack Builder (用于安装 PostGIS)
#    ✅ Command Line Tools

# 4. 设置数据目录: C:\Program Files\PostgreSQL\14\data
# 5. 设置超级用户密码: (记住这个密码!)
# 6. 端口: 5432 (默认)
# 7. 区域设置: Chinese, China (或 C)
```

#### 3. 安装 PostGIS 扩展
```powershell
# 方法一: 通过 Stack Builder
# 1. 安装完成后会自动启动 Stack Builder
# 2. 选择 PostgreSQL 14 实例
# 3. 在 "Spatial Extensions" 中选择 PostGIS
# 4. 下载并安装

# 方法二: 单独下载安装
# 访问: https://postgis.net/windows_downloads/
# 下载与 PostgreSQL 版本匹配的 PostGIS 安装包
```

#### 4. 创建空间数据库
```sql
-- 打开 pgAdmin 4 或使用 psql 命令行

-- 创建数据库
CREATE DATABASE lifeline_gis
  WITH OWNER = postgres
  ENCODING = 'UTF8'
  LC_COLLATE = 'Chinese_China.936'
  LC_CTYPE = 'Chinese_China.936';

-- 连接到新数据库
\c lifeline_gis

-- 启用 PostGIS 扩展
CREATE EXTENSION postgis;
CREATE EXTENSION postgis_topology;

-- 验证安装
SELECT PostGIS_Version();
-- 应该看到类似: 3.3.2 的版本号
```

#### 5. 创建 GIS 用户
```sql
-- 创建专用的 GIS 用户
CREATE USER gis_user WITH PASSWORD 'your_secure_password';

-- 授予权限
GRANT ALL PRIVILEGES ON DATABASE lifeline_gis TO gis_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO gis_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO gis_user;

-- 设置默认权限(针对未来创建的表)
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
  GRANT ALL ON TABLES TO gis_user;
```

---

## 第二步:安装 GeoServer

### 1. 安装 Java 运行环境

```powershell
# GeoServer 需要 Java 11 或更高版本

# 方法一: 下载 OpenJDK
# 访问: https://adoptium.net/
# 下载: Eclipse Temurin JDK 17 (LTS)
# 安装到: C:\Program Files\Eclipse Adoptium\jdk-17

# 方法二: 使用 Chocolatey (推荐)
choco install openjdk17

# 验证安装
java -version
# 应该看到: openjdk version "17.x.x"
```

### 2. 设置 JAVA_HOME 环境变量

```powershell
# 打开系统环境变量设置
# 1. 右键"此电脑" -> 属性 -> 高级系统设置
# 2. 点击"环境变量"
# 3. 在"系统变量"中新建:
#    变量名: JAVA_HOME
#    变量值: C:\Program Files\Eclipse Adoptium\jdk-17

# 4. 编辑 Path 变量,添加:
#    %JAVA_HOME%\bin

# 验证
echo %JAVA_HOME%
java -version
```

### 3. 下载和安装 GeoServer

```powershell
# 访问 GeoServer 官网
# https://geoserver.org/download/

# 下载 Stable 版本 (推荐 2.24.x)
# 选择: Platform Independent Binary
# 文件: geoserver-2.24.1-bin.zip

# 解压到目标目录
# 例如: C:\GeoServer\geoserver-2.24.1

# 目录结构:
# C:\GeoServer\geoserver-2.24.1\
# ├── bin\           # 启动脚本
# ├── data_dir\      # 数据目录
# ├── webapps\       # Web应用
# └── ...
```

### 4. 启动 GeoServer

```powershell
# 进入 bin 目录
cd C:\GeoServer\geoserver-2.24.1\bin

# 启动 GeoServer (Windows)
.\startup.bat

# 或者设置为 Windows 服务(高级)
# 使用 wrapper.conf 配置

# 等待启动完成,看到以下信息:
# INFO: Started ServerConnector@xxxxx{HTTP/1.1,[http/1.1]}{0.0.0.0:8080}
```

### 5. 访问 GeoServer 管理界面

```
浏览器访问: http://localhost:8080/geoserver

默认登录信息:
用户名: admin
密码: geoserver

⚠️ 首次登录后立即修改密码!
```

### 6. 修改默认密码

```
1. 登录 GeoServer 管理界面
2. 点击右上角 "admin" -> "Change Password"
3. 输入新密码并确认
4. 保存更改
```

---

## 第三步:配置 GeoServer 连接 PostGIS

### 1. 创建工作空间 (Workspace)

```
1. 登录 GeoServer 管理界面
2. 左侧菜单: Data -> Workspaces
3. 点击 "Add new workspace"
4. 填写:
   Name: lifeline
   Namespace URI: http://lifeline.gis
   Default Workspace: ✅ 勾选
5. 点击 "Submit" 保存
```

### 2. 添加数据存储 (Data Store)

```
1. 左侧菜单: Data -> Stores
2. 点击 "Add new Store"
3. 选择: "PostGIS - PostGIS Database"
4. 填写连接信息:

   Basic Store Info:
   - Workspace: lifeline
   - Data Source Name: lifeline_postgis
   - Description: Web-lifeline 空间数据库

   Connection Parameters:
   - dbtype: postgis
   - host: localhost
   - port: 5432
   - database: lifeline_gis
   - schema: public
   - user: gis_user
   - passwd: your_secure_password
   - Expose primary keys: ✅ 勾选
   - Support on the fly geometry simplification: ✅ 勾选

5. 点击 "Save"
```

### 3. 测试连接

```
保存后如果没有错误提示,说明连接成功!

如果连接失败,检查:
1. PostgreSQL 是否正在运行
2. 数据库名称、用户名、密码是否正确
3. PostgreSQL 是否允许本地连接
   检查文件: C:\Program Files\PostgreSQL\14\data\pg_hba.conf
   应该包含:
   host    all    all    127.0.0.1/32    md5
```

---

## 第四步:创建示例数据表

### 1. 创建 GIS 数据表

在 pgAdmin 或 psql 中执行:

```sql
-- 1. 绘制要素表 (用于存储用户绘制的数据)
CREATE TABLE user_drawings (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(50),
  feature_name VARCHAR(100),
  feature_type VARCHAR(20), -- Point, LineString, Polygon, Circle
  geom GEOMETRY(Geometry, 4326), -- 支持所有几何类型
  properties JSONB, -- 自定义属性
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 创建空间索引
CREATE INDEX idx_user_drawings_geom ON user_drawings USING GIST(geom);

-- 2. 避险点表
CREATE TABLE shelters (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  address VARCHAR(200),
  geom GEOMETRY(Point, 4326),
  capacity INTEGER,
  facilities JSONB,
  status VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_shelters_geom ON shelters USING GIST(geom);

-- 3. 插入测试数据
INSERT INTO user_drawings (user_id, feature_name, feature_type, geom, properties) VALUES
('test_user', '测试点', 'Point', 
 ST_SetSRID(ST_MakePoint(116.4074, 39.9042), 4326),
 '{"description": "天安门广场", "color": "red"}'),
('test_user', '测试线', 'LineString',
 ST_SetSRID(ST_MakeLine(ARRAY[
   ST_MakePoint(116.4074, 39.9042),
   ST_MakePoint(116.4174, 39.9142)
 ]), 4326),
 '{"description": "测试路线"}');

INSERT INTO shelters (name, address, geom, capacity, status) VALUES
('朝阳公园避险点', '北京市朝阳区朝阳公园南路1号', 
 ST_SetSRID(ST_MakePoint(116.4803, 39.9334), 4326), 
 5000, 'active'),
('奥林匹克森林公园避险点', '北京市朝阳区北辰东路15号',
 ST_SetSRID(ST_MakePoint(116.3974, 40.0074), 4326),
 10000, 'active');

-- 验证数据
SELECT id, feature_name, feature_type, 
       ST_AsText(geom) as geometry,
       properties
FROM user_drawings;
```

---

## 第五步:在 GeoServer 中发布图层

### 1. 发布用户绘制图层

```
1. 进入 GeoServer 管理界面
2. 左侧菜单: Data -> Layers
3. 点击 "Add a new layer"
4. 选择: lifeline:lifeline_postgis
5. 找到 "user_drawings" 表,点击 "Publish"
6. 配置图层:

   Data 标签页:
   - Name: user_drawings
   - Title: 用户绘制数据
   - Abstract: 用户在GIS页面绘制的空间数据

   Coordinate Reference Systems:
   - Native SRS: EPSG:4326
   - Declared SRS: EPSG:4326
   - SRS handling: Force declared

   Bounding Boxes:
   - 点击 "Compute from data"
   - 点击 "Compute from native bounds"

   Publishing 标签页:
   - Default Style: 选择合适的样式

7. 点击 "Save" 保存
```

### 2. 发布避险点图层

重复上述步骤,发布 `shelters` 表为图层。

### 3. 测试图层

```
1. 左侧菜单: Data -> Layer Preview
2. 找到 "lifeline:user_drawings"
3. 点击 "OpenLayers" 预览
4. 应该能看到之前插入的测试数据
```

---

## 第六步:配置 CORS (跨域资源共享)

为了让前端能够访问 GeoServer,需要配置 CORS。

### 方法一:修改 GeoServer web.xml (推荐)

```xml
<!-- 编辑文件: C:\GeoServer\geoserver-2.24.1\webapps\geoserver\WEB-INF\web.xml -->

<!-- 在 </web-app> 之前添加: -->

<!-- CORS Filter -->
<filter>
  <filter-name>CorsFilter</filter-name>
  <filter-class>org.apache.catalina.filters.CorsFilter</filter-class>
  <init-param>
    <param-name>cors.allowed.origins</param-name>
    <param-value>*</param-value>
  </init-param>
  <init-param>
    <param-name>cors.allowed.methods</param-name>
    <param-value>GET,POST,PUT,DELETE,OPTIONS,HEAD</param-value>
  </init-param>
  <init-param>
    <param-name>cors.allowed.headers</param-name>
    <param-value>Content-Type,X-Requested-With,accept,Origin,Access-Control-Request-Method,Access-Control-Request-Headers</param-value>
  </init-param>
  <init-param>
    <param-name>cors.exposed.headers</param-name>
    <param-value>Access-Control-Allow-Origin,Access-Control-Allow-Credentials</param-value>
  </init-param>
  <init-param>
    <param-name>cors.support.credentials</param-name>
    <param-value>true</param-value>
  </init-param>
</filter>

<filter-mapping>
  <filter-name>CorsFilter</filter-name>
  <url-pattern>/*</url-pattern>
</filter-mapping>
```

### 重启 GeoServer

```powershell
# 停止
cd C:\GeoServer\geoserver-2.24.1\bin
.\shutdown.bat

# 启动
.\startup.bat
```

---

## 第七步:验证安装

### 检查清单

```
✅ PostgreSQL 正在运行
   服务: postgresql-x64-14
   端口: 5432

✅ PostGIS 扩展已启用
   测试: SELECT PostGIS_Version();

✅ 空间数据库已创建
   数据库: lifeline_gis

✅ GeoServer 正在运行
   访问: http://localhost:8080/geoserver

✅ 工作空间已创建
   名称: lifeline

✅ 数据存储已连接
   连接: lifeline_postgis

✅ 图层已发布
   图层: user_drawings, shelters

✅ CORS 已配置
   测试跨域请求
```

### 测试 WFS 请求

在浏览器中访问:
```
http://localhost:8080/geoserver/lifeline/wfs?
  service=WFS&
  version=2.0.0&
  request=GetFeature&
  typeName=lifeline:user_drawings&
  outputFormat=application/json
```

应该返回 GeoJSON 格式的数据。

---

## 常见问题

### 1. PostgreSQL 服务无法启动
```
解决方案:
1. 检查端口 5432 是否被占用
2. 查看日志: C:\Program Files\PostgreSQL\14\data\log\
3. 尝试以管理员身份重启服务
```

### 2. GeoServer 启动失败
```
解决方案:
1. 检查 JAVA_HOME 是否正确设置
2. 检查端口 8080 是否被占用
3. 查看日志: C:\GeoServer\geoserver-2.24.1\logs\
```

### 3. 无法连接到 PostGIS
```
解决方案:
1. 验证数据库凭据
2. 检查 PostgreSQL 是否允许本地连接
3. 编辑 pg_hba.conf 添加:
   host  all  all  127.0.0.1/32  md5
4. 重启 PostgreSQL 服务
```

---

## 下一步

环境搭建完成后,继续阅读:
- **GeoServer实施指南-前端集成.md** - 如何在 gis.vue 中集成 GeoServer
- **GeoServer实施指南-数据管理.md** - 数据导入导出和管理
- **GeoServer实施指南-高级功能.md** - 空间查询和分析

---

**文档版本**: v1.0  
**创建日期**: 2024年10月21日  
**适用版本**: PostgreSQL 14+, PostGIS 3.3+, GeoServer 2.24+

