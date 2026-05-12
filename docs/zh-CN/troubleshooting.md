# Troubleshooting Guide

常见问题和解决方案

## 📋 目录

1. [安装问题](#安装问题)
2. [开发环境问题](#开发环境问题)
3. [部署问题](#部署问题)
4. [运行时错误](#运行时错误)
5. [性能问题](#性能问题)
6. [其他问题](#其他问题)

---

## 安装问题

### Python版本不兼容

**问题**: `ERROR: This script requires Python 3.8 or newer`

**解决**:
```bash
# 检查Python版本
python --version

# 如果版本不符，安装新版本
# 在 macOS:
brew install python@3.9

# 在 Linux (Ubuntu):
sudo apt install python3.9

# 创建虚拟环境时指定版本
python3.9 -m venv venv
```

### npm依赖冲突

**问题**: `npm ERR! code ERESOLVE` 或 `npm ERR! ERESOLVE unable to resolve dependency tree`

**解决**:
```bash
# 使用--legacy-peer-deps标志
npm install --legacy-peer-deps

# 或清除缓存后重新安装
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### pip依赖冲突

**问题**: `ERROR: pip's dependency resolver does not currently take into account all the packages`

**解决**:
```bash
# 升级pip
pip install --upgrade pip

# 使用特定的依赖解析器
pip install -r requirements.txt --use-deprecated=legacy-resolver

# 或逐个安装关键包
pip install Django==4.0
pip install djangorestframework
# ... 等等
```

---

## 开发环境问题

### MongoDB连接失败

**问题**: `ConnectionFailure: connection closed` 或 `cannot connect to MongoDB`

**解决**:
```bash
# 检查MongoDB是否运行
docker ps | grep mongodb

# 启动MongoDB容器
docker-compose up -d mongodb

# 验证连接
mongo --host localhost:27017 -u admin -p your_password

# 查看MongoDB日志
docker logs mongodb

# 检查.env文件中的MongoDB配置
cat backend/.env | grep MONGODB
```

### Redis连接失败

**问题**: `ConnectionError: Error -2 connecting to redis`

**解决**:
```bash
# 检查Redis是否运行
docker ps | grep redis

# 启动Redis容器
docker-compose up -d app_redis

# 测试Redis连接
docker exec app_redis redis-cli ping
# 应该返回 PONG

# 查看Redis日志
docker logs app_redis
```

### 端口已被占用

**问题**: `Address already in use` 或 `error: EADDRINUSE: address already in use :::3000`

**解决**:
```bash
# 查找占用端口的进程
lsof -i :8000      # 后端
lsof -i :3000      # 前端
lsof -i :27017     # MongoDB
lsof -i :6379      # Redis

# 杀死进程
kill -9 <PID>

# 或更改端口号
python manage.py runserver 8001  # 后端
npm start -- --port 3001          # 前端
```

### 数据库迁移失败

**问题**: `django.core.management.base.SystemCheckError` 或 `No module named 'django'`

**解决**:
```bash
# 确保虚拟环境已激活
source venv/bin/activate

# 重新安装Django
pip install Django==4.0

# 运行迁移
python manage.py migrate

# 如果还有问题，检查数据库连接
python manage.py dbshell
```

---

## 部署问题

### Docker镜像构建失败

**问题**: `Error response from daemon: failed to build`

**解决**:
```bash
# 清除Docker缓存
docker builder prune

# 重新构建
docker-compose build --no-cache

# 查看详细日志
docker-compose build --verbose

# 检查Dockerfile语法
docker build -f backend/Dockerfile backend/
```

### Docker Compose启动失败

**问题**: `ERROR: for backend Cannot start service`

**解决**:
```bash
# 查看详细错误
docker-compose logs backend

# 检查配置文件语法
docker-compose config

# 重启服务
docker-compose restart

# 强制重建并启动
docker-compose up -d --build
```

### HTTPS/SSL证书错误

**问题**: `SSL: CERTIFICATE_VERIFY_FAILED` 或 `unable to get local issuer certificate`

**解决**:
```bash
# 验证证书
openssl x509 -in /etc/letsencrypt/live/your-domain/fullchain.pem -text

# 更新证书
docker run -it --rm --name certbot \
  -v "/etc/letsencrypt:/etc/letsencrypt" \
  certbot/certbot renew

# 验证Nginx配置
docker exec nginx nginx -t
```

---

## 运行时错误

### 401 Unauthorized错误

**问题**: API返回 `401 Unauthorized`

**解决**:
```bash
# 检查JWT令牌
# 在前端浏览器控制台中：
console.log(localStorage.getItem('access_token'))

# 刷新令牌
fetch('http://localhost:8000/api/login/token/refresh/', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    'refresh': localStorage.getItem('refresh_token')
  })
})

# 或重新登录
```

### CORS错误

**问题**: `Access to XMLHttpRequest has been blocked by CORS policy`

**解决**:
```bash
# 检查.env文件中的CORS配置
cat backend/.env | grep CORS

# 在 backend/chengyu/settings.py 中检查CORS_ALLOWED_ORIGINS
# 确保包含前端URL

# 例如：
# CORS_ALLOWED_ORIGINS = [
#     "http://localhost:3000",
#     "https://example.com"
# ]

# 重启后端服务
python manage.py runserver
```

### API超时

**问题**: `timeout of 30000ms exceeded` 或 `504 Gateway Timeout`

**解决**:
```bash
# 增加超时时间（前端 axiosConfig.ts）
const API_TIMEOUT = 60000; // 60秒

# 检查后端性能
# 查看服务器日志
docker logs backend

# 检查数据库查询性能
# 在 MongoDB 中启用profiling
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().pretty()
```

---

## 性能问题

### 页面加载缓慢

**问题**: 前端页面加载很慢

**解决**:
```bash
# 分析束大小
npm run build
npm analyze  # 如果已配置

# 启用compression
# 在 nginx 配置中添加：
# gzip on;
# gzip_types text/plain text/css application/json;

# 优化React渲染
# 使用React DevTools Profiler检查

# 清除浏览器缓存
# Cmd+Shift+R (macOS) 或 Ctrl+Shift+R (Windows/Linux)
```

### API响应慢

**问题**: API请求响应时间长

**解决**:
```bash
# 检查数据库索引
# 在 MongoDB 中
db.collection_name.getIndexes()

# 检查慢查询日志
docker exec mongodb mongod --profile 1

# 添加缓存
from django.views.decorators.cache import cache_page
@cache_page(60 * 5)  # 缓存5分钟

# 优化N+1查询
# 使用 select_related 和 prefetch_related
```

### 内存泄漏

**问题**: 内存使用不断增加

**解决**:
```bash
# 后端：检查Django内存使用
pip install django-extensions
python manage.py shell_plus --print-sql

# 前端：使用Chrome DevTools
# DevTools → Memory → Take snapshot → 比较

# 检查是否有事件监听未清理
useEffect(() => {
  const handler = () => {};
  window.addEventListener('resize', handler);
  
  // 必须清理
  return () => {
    window.removeEventListener('resize', handler);
  };
}, []);
```

---

## 其他问题

### 邮件发送失败

**问题**: 无法发送验证邮件

**解决**:
```bash
# 检查.env中的邮件配置
cat backend/.env | grep EMAIL

# 测试邮件发送
python manage.py shell
>>> from django.core.mail import send_mail
>>> send_mail('Test', 'Test email', 'from@example.com', ['to@example.com'])

# 检查应用密码（如使用Gmail）
# Gmail → 帐户设置 → 安全 → 应用密码

# 查看邮件日志
docker logs backend | grep mail
```

### 支付集成问题

**问题**: Paddle支付失败

**解决**:
```bash
# 检查Paddle凭证
cat backend/.env | grep PADDLE

# 验证Webhook端点
# Paddle Dashboard → Notifications → Webhook设置

# 测试Webhook
curl -X POST http://localhost:8000/api/subscription/webhook/

# 查看支付日志
docker logs backend | grep paddle
```

### GitHub部署脚本问题

**问题**: 部署脚本失败

**解决**:
```bash
# 设置GitHub Token环境变量
export GITHUB_TOKEN=your_github_token

# 验证Token权限
curl -H "Authorization: token $GITHUB_TOKEN" https://api.github.com/user

# 运行脚本并查看详细信息
bash -x ./deploy.sh

# 检查权限
ls -la deploy.sh
chmod +x deploy.sh
```

---

## 获取帮助

如果以上解决方案都不能解决您的问题：

1. 📖 查看 [development.md](development.md)
2. 🐛 提交 [GitHub Issue](https://github.com/Sawyer-G/chinese-idiom-ai/issues)
3. 💬 开始 [GitHub Discussion](https://github.com/Sawyer-G/chinese-idiom-ai/discussions)
4. 🧭 通过仓库 Issue 或 Discussions 联系维护者

提供以下信息会有帮助：
- 错误日志的完整文本
- 您的操作系统和版本
- 已安装的软件版本
- 您尝试过的解决步骤

---

祝您使用愉快！🚀
