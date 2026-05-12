# 安全政策

## 报告安全漏洞

如果您在本项目中发现安全漏洞，**请不要**在公开渠道中披露可被直接利用的细节。

### 报告程序

请按照以下步骤报告安全漏洞：

1. **优先使用仓库的安全联系方式**（如已配置 GitHub Security Advisories）
2. **如果仓库尚未配置私密安全通道**，请先提交一条最小化信息的 Issue，仅说明存在安全问题，不公开利用细节
2. **包含以下信息**：
   - 漏洞的详细描述
   - 复现步骤（如适用）
   - 潜在的影响和严重程度
   - 建议的修复方案（如有）

3. **预期响应时间**：
   - 初始确认：24小时内
   - 漏洞评估和计划：3-5个工作日
   - 修复和发布：根据严重程度而定

### 安全更新发布

- 重大安全漏洞将立即发布修补版本
- 安全更新将通过 [Releases](https://github.com/Sawyer-G/chinese-idiom-ai/releases) 页面公布
- 更新日志中会明确标记安全相关的修复

## 安全最佳实践

### 敏感信息

**不要**在以下地方提交敏感信息：

- ❌ GitHub issues或pull requests
- ❌ commit历史
- ❌ 代码注释
- ❌ 文档中

**应该**使用环境变量来管理：

- ✅ API密钥
- ✅ 数据库密码
- ✅ 支付凭证
- ✅ 私钥

### 依赖项安全

我们定期更新项目依赖以修复已知的安全漏洞：

```bash
# 后端
pip install --upgrade pip
pip list --outdated

# 前端
npm audit
npm audit fix
```

### 代码审查

所有代码更改都需经过审查，特别是涉及以下方面的代码：

- 用户认证和授权
- 数据存储和传输
- API端点安全
- 第三方服务集成

## 支持的版本

| 版本 | 支持状态 | 安全修复 |
|------|---------|---------|
| 1.0+ | ✅ 活跃 | 是 |
| < 1.0 | ⚠️ 限制支持 | 仅关键漏洞 |

## 安全配置建议

### 生产环境

```bash
# 启用HTTPS
# 在 nginx 配置中启用 SSL/TLS

# 强化密钥
# 使用强加密算法，定期轮换密钥

# 数据库安全
# 启用MongoDB认证
# 使用加密连接

# API安全
# 启用CORS白名单
# 实施速率限制
# 使用JWT令牌
```

### 监控和日志

- 定期审查应用日志
- 监控异常访问模式
- 设置安全告警

## 安全相关资源

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Django安全文档](https://docs.djangoproject.com/en/stable/topics/security/)
- [React安全最佳实践](https://cheatsheetseries.owasp.org/cheatsheets/React_Security_Cheat_Sheet.html)

---

感谢您帮助保护本项目的安全。
