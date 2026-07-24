# GeoServer 图层配置指南

## 问题描述

当尝试通过 WFS-T（Web Feature Service - Transactional）对 GeoServer 图层进行修改（插入、更新、删除）时，出现以下错误：

```
{http://lifeline.gis}user_drawings is read-only
```

这表示图层被配置为只读状态，无法执行写操作。

## 解决方案

### 1. 检查数据存储（Data Store）配置

1. 登录 GeoServer 管理界面（通常是 `http://localhost:8080/geoserver/web`）
2. 导航到：**数据（Data）** → **数据存储（Stores）**
3. 找到 `user_drawings` 图层所在的数据存储
4. 点击编辑，检查以下配置：

   **对于 PostGIS 数据库：**
   - 确保数据库用户有写权限
   - 检查连接参数中没有 `readOnly=true`
   
   **对于 Shapefile：**
   - 确保文件系统权限允许写入
   - 文件所在目录必须有写权限

### 2. 检查图层配置

1. 导航到：**数据（Data）** → **图层（Layers）**
2. 找到 `lifeline:user_drawings` 图层
3. 点击编辑，检查：
   - **数据（Data）** 标签页：确保数据源正确
   - **发布（Publishing）** 标签页：检查是否有限制

### 3. 检查工作空间安全设置

1. 导航到：**安全（Security）** → **数据（Data）**
2. 找到 `lifeline.user_drawings` 的规则
3. 确保规则允许写操作（Write）：
   ```
   lifeline.user_drawings.w=*
   ```
   或者针对特定用户/角色：
   ```
   lifeline.user_drawings.w=ROLE_ADMINISTRATOR,ROLE_EDITOR
   ```

### 4. 启用 WFS-T 支持

1. 导航到：**服务（Services）** → **WFS**
2. 确保以下选项已启用：
   - **Service Level**：选择 `Complete` 或 `Transactional`
   - **Maximum number of features**：设置合理的数值（如 1000000）

### 5. PostGIS 数据库权限配置

如果使用 PostGIS 数据库，需要确保数据库用户有足够权限：

```sql
-- 授予表的所有权限
GRANT ALL PRIVILEGES ON TABLE user_drawings TO your_geoserver_user;

-- 授予序列的使用权限（如果有自增ID）
GRANT USAGE, SELECT ON SEQUENCE user_drawings_gid_seq TO your_geoserver_user;

-- 授予架构权限
GRANT ALL ON SCHEMA public TO your_geoserver_user;
```

### 6. 验证配置

配置完成后，可以通过以下方式验证：

#### 6.1 使用 WFS-T 测试请求

```xml
<?xml version="1.0" encoding="UTF-8"?>
<wfs:Transaction 
  service="WFS" 
  version="2.0.0"
  xmlns:wfs="http://www.opengis.net/wfs/2.0"
  xmlns:gml="http://www.opengis.net/gml/3.2"
  xmlns:lifeline="http://lifeline.gis">
  <wfs:Insert>
    <lifeline:user_drawings>
      <lifeline:user_id>test_user</lifeline:user_id>
      <lifeline:feature_name>测试点</lifeline:feature_name>
      <lifeline:feature_type>Point</lifeline:feature_type>
      <lifeline:geom>
        <gml:Point srsName="EPSG:4326">
          <gml:pos>104.06 30.67</gml:pos>
        </gml:Point>
      </lifeline:geom>
    </lifeline:user_drawings>
  </wfs:Insert>
</wfs:Transaction>
```

使用 curl 或 Postman 发送到：
```
POST http://localhost:8080/geoserver/wfs
Content-Type: application/xml
```

#### 6.2 检查日志

查看 GeoServer 日志文件（通常在 `GEOSERVER_DATA_DIR/logs/geoserver.log`）：
- 成功的事务会显示 `Transaction successful`
- 失败的事务会显示详细的错误信息

## 应用程序处理

当前应用已增强了错误处理：

1. **自动检测只读错误**：识别 `is read-only` 错误
2. **友好提示**：向用户显示配置建议
3. **回退方案**：提供切换到本地模式的选项
4. **错误日志**：记录详细的错误信息便于调试

## 常见问题

### Q: 为什么本地开发可以，生产环境不行？

A: 检查生产环境的数据库连接字符串，可能包含了只读参数或使用了只读数据库副本。

### Q: 修改后仍然报错？

A: 重启 GeoServer 服务，某些配置需要重启才能生效。

### Q: 如何临时禁用只读限制？

A: 不建议禁用安全限制。应该通过正确配置权限来解决问题。

## 参考资源

- [GeoServer WFS-T 文档](https://docs.geoserver.org/stable/en/user/services/wfs/reference.html)
- [GeoServer 安全配置](https://docs.geoserver.org/stable/en/user/security/index.html)
- [PostGIS 权限管理](https://www.postgresql.org/docs/current/sql-grant.html)
