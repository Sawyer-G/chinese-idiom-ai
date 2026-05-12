# 成语学习系统后端

基于 Django + Django REST framework + MongoDB 开发的成语学习系统后端项目。

## 主要功能

- 用户认证与授权
  - JWT认证
  - Google OAuth2登录
  - 邮箱验证
- 成语管理
  - 成语搜索与查询
  - AI生成成语详细分析
  - 每日成语推荐
- 聊天系统
  - 基于DeepSeek的AI对话
  - 聊天历史记录
- 订阅管理
  - Paddle支付集成
  - 订阅状态管理

## 技术栈

- Python >= 3.8
- Django >= 4.0
- Django REST framework
- MongoDB + MongoEngine
- Redis (缓存)
- DeepSeek AI API
- JWT认证
- Google OAuth2
- Paddle支付

## 快速开始

### 1. 创建虚拟环境
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或
.\venv\Scripts\activate  # Windows
```

### 2. 安装依赖
```bash
pip install -r requirements.txt
```

### 数据库迁移
```bash
python manage.py makemigrations
python manage.py migrate
```
### 3. 环境变量配置
在 `.env` 文件中配置以下环境变量：

### 创建超级用户
```bash
# DeepSeek API配置
DEEPSEEK_BASE_URL=your_api_base_url
DEEPSEEK_API_KEY=your_api_key

# MongoDB配置
MONGODB_DB=chengyu_db
MONGODB_HOST=localhost
MONGODB_PORT=27017
MONGODB_USERNAME=
MONGODB_PASSWORD=
MONGODB_AUTH_SOURCE=admin

# Google OAuth2配置
GOOGLE_OAUTH2_CLIENT_ID=your_client_id
GOOGLE_OAUTH2_CLIENT_SECRET=your_client_secret

# 邮件服务配置
EMAIL_HOST=smtp.example.com
EMAIL_PORT=465
EMAIL_USE_SSL=True
EMAIL_HOST_USER=your_email
EMAIL_HOST_PASSWORD=your_password

# Paddle支付配置
PADDLE_CLIENT_TOKEN=your_client_token
PADDLE_WEBHOOK_SECRET=your_webhook_secret
PADDLE_PRICE_MONTHLY=price_id_monthly
PADDLE_PRICE_YEARLY=price_id_yearly
```

### 4. 运行开发服务器
```bash
python manage.py runserver
```
启动开发服务器，访问 http://localhost:8000

## SimpleUI 管理后台
访问 http://localhost:8000/admin 进入管理后台

## 项目结构
```
backend/
├── manage.py                  # Django 管理脚本
├── chengyu/                   # Django 项目配置目录
│   ├── settings.py            # 配置文件（数据库、中间件等）
│   ├── urls.py                # 根路由
│   ├── asgi.py                # ASGI 配置
│   └── wsgi.py                # WSGI 配置
├── apps/                      # Django 应用目录
│   ├── idioms/                # 成语应用
│   │   ├── migrations/        # 数据库迁移文件
│   │   ├── serializers.py     # DRF 序列化器
│   │   ├── views.py           # API 视图
│   │   ├── urls.py            # 应用路由
│   │   └── models.py          # 数据模型
│   └── chat/                  # 聊天应用
├── requirements.txt           # Python 依赖
├── .env                       # 环境变量（数据库密码等）
└── README.md                  # 后端说明文档
```

## API文档

### 成语相关API
- `GET /api/idioms/` - 获取成语列表
- `GET /api/idioms/<word>/` - 获取成语详情
- `POST /api/idioms/search/` - 搜索成语
- `GET /api/idioms/daily/` - 获取每日成语
- `POST /api/idioms/generate/` - 生成成语分析

### 用户认证API
- `POST /api/auth/register/` - 用户注册
- `POST /api/auth/login/` - 用户登录
- `POST /api/auth/google/` - Google登录
- `POST /api/auth/verify-email/` - 邮箱验证

### 聊天API
- `GET /api/chat/messages/` - 获取聊天历史
- `POST /api/chat/messages/` - 发送新消息

## 开发规范

1. **代码风格**
   - 遵循PEP 8规范
   - 使用类型注解
   - 编写详细的文档字符串

2. **API开发**
   - RESTful设计原则
   - 统一的错误处理
   - 请求参数验证

3. **安全性**
   - JWT token认证
   - 密码加密存储
   - CORS配置

4. **日志记录**
   - 详细的错误日志
   - 用户操作日志
   - API调用日志

## 部署说明

1. **生产环境配置**
```bash
# 创建新的 app
python manage.py startapp app_name

# 数据库操作
python manage.py makemigrations  # 创建数据库迁移文件
python manage.py migrate         # 执行数据库迁移
python manage.py showmigrations  # 查看迁移状态

# 静态文件收集
python manage.py collectstatic

# Django Shell
python manage.py shell

# 测试
python manage.py test
python manage.py test app_name  # 测试特定应用

# 清理会话
python manage.py clearsessions

# 导入/导出数据
python manage.py dumpdata > db.json      # 导出数据
python manage.py loaddata db.json        # 导入数据
```

## SimpleUI 配置

在 `settings.py` 中配置 SimpleUI：

```python
INSTALLED_APPS = [
    'simpleui',
    'django.contrib.admin',
    ...
]

# SimpleUI 配置
SIMPLEUI_HOME_TITLE = '成语学习系统管理后台'
SIMPLEUI_LOGO = 'https://your-logo-url.com'
SIMPLEUI_HOME_INFO = False
```

## 环境变量

在 `.env` 文件中配置：

```bash
DEBUG=True
SECRET_KEY=your-secret-key
DATABASE_URL=postgres://user:password@localhost:5432/dbname
REDIS_URL=redis://localhost:6379/0
```

## 常见问题

1. **MongoDB连接问题**
   - 检查MongoDB服务是否运行
   - 验证连接字符串格式
   - 确认用户权限设置

2. **DeepSeek API调用失败**
   - 检查API密钥配置
   - 确认API调用限制
   - 查看错误日志

3. **邮件发送失败**
   - 验证SMTP配置
   - 检查邮箱密码或授权码
   - 确认SSL/TLS设置

## 部署说明

1. 收集静态文件
```bash
python manage.py collectstatic
```

2. 配置生产环境设置
```bash
export DJANGO_SETTINGS_MODULE=chengyu.settings.production
```

3. 使用 Gunicorn 运行
```bash
gunicorn chengyu.wsgi:application
```