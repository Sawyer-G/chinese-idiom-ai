# 开发指南

本文档为想要对成语学习系统进行开发和贡献的开发者提供详细的指引。

## 📋 目录

1. [开发环境设置](#开发环境设置)
2. [项目架构](#项目架构)
3. [开发工作流](#开发工作流)
4. [后端开发](#后端开发)
5. [前端开发](#前端开发)
6. [测试指南](#测试指南)
7. [生产部署](#生产部署)
8. [故障排除](#故障排除)

---

## 开发环境设置

### 系统要求

- **操作系统**: macOS, Linux 或 Windows (with WSL2)
- **Python**: 3.8+
- **Node.js**: 14.0+
- **MongoDB**: 4.4+ (可通过Docker运行)
- **Redis**: 6.0+ (可通过Docker运行)
- **Docker**: 20.10+ (可选，用于运行MongoDB和Redis)

### 1. 使用Docker快速启动依赖服务

```bash
# 启动MongoDB和Redis
docker-compose up -d mongodb app_redis

# 查看服务状态
docker-compose ps
```

### 2. 后端环境设置

```bash
cd backend

# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
source venv/bin/activate  # macOS/Linux
# 或
.\venv\Scripts\activate   # Windows

# 升级pip
pip install --upgrade pip

# 安装依赖
pip install -r requirements.txt

# 创建.env文件
cp .env.example .env

# 编辑.env，配置以下关键项：
# - DEEPSEEK_API_KEY: 从 https://www.deepseek.com 获取
# - GOOGLE_OAUTH2_CLIENT_ID/SECRET: 从Google Cloud Console获取
# - MONGODB_USERNAME/PASSWORD: 按你的本地或容器数据库配置填写；开源模板默认不提供用户名密码
# - EMAIL_HOST_USER/PASSWORD: 邮件服务配置
# - PADDLE_CLIENT_TOKEN: 从 https://www.paddle.com 获取（开发用test token）

# 运行迁移
python manage.py migrate

# 创建超级用户（可选）
python manage.py createsuperuser

# 启动开发服务器
python manage.py runserver
```

访问 http://localhost:8000 验证后端运行正常。

### 3. 前端环境设置

```bash
cd frontend

# 创建.env文件
cp .env.example .env

# 编辑.env，配置：
# - REACT_APP_API_URL=http://localhost:8000/api
# - REACT_APP_GOOGLE_CLIENT_ID: 与后端相同
# - REACT_APP_PADDLE_CLIENT_TOKEN: 开发环境使用test token

# 安装依赖
npm install

# 启动开发服务器
npm start
```

访问 http://localhost:3000 验证前端运行正常。

---

## 项目架构

### 后端架构

```
Django REST API
├── Authentication Layer
│   ├── JWT认证
│   ├── Google OAuth2
│   └── 用户会话管理
├── Business Logic Layer
│   ├── Idiom Service (成语管理)
│   ├── Chat Service (AI对话)
│   ├── Subscription Service (订阅管理)
│   └── Search Service (搜索功能)
├── Data Layer
│   ├── MongoDB (主要数据存储)
│   ├── Redis (缓存)
│   └── SQLite (开发环境)
└── External Services
    ├── DeepSeek AI
    ├── Google OAuth2
    ├── Paddle Payment
    └── SMTP Email
```

### 前端架构

```
React Application
├── Routing Layer (React Router)
├── Component Layer
│   ├── Pages (LandingPage, Login, etc.)
│   ├── Components (SearchBox, IdiomCard, etc.)
│   └── UI Components (Tabs, Modal, etc.)
├── Service Layer
│   ├── authService
│   ├── idiomService
│   ├── chatService
│   └── subscriptionService
├── State Management
│   ├── Context API
│   └── Local State (useState)
└── Styling
    └── Tailwind CSS
```

---

## 开发工作流

### 1. 创建特性分支

```bash
# 更新主分支
git checkout main
git pull origin main

# 创建特性分支
git checkout -b feature/your-feature-name

# 或修复bug
git checkout -b bugfix/issue-description
```

### 2. 编写代码

遵循项目的代码风格规范（见[CONTRIBUTING.md](CONTRIBUTING.md)）。

### 3. 提交更改

```bash
# 查看修改
git status
git diff

# 暂存更改
git add .

# 提交
git commit -m "feat: add new feature"
```

### 4. 推送并创建Pull Request

```bash
# 推送到远程
git push origin feature/your-feature-name

# 在GitHub上创建Pull Request
```

---

## 后端开发

### 项目结构详解

```
backend/
├── chengyu/
│   ├── apps/
│   │   ├── login/          # 用户认证
│   │   │   ├── models.py        # User模型
│   │   │   ├── views.py         # 认证视图
│   │   │   ├── serializers.py   # 数据序列化
│   │   │   ├── urls.py          # URL路由
│   │   │   ├── authentication.py # 自定义认证
│   │   │   └── tests.py         # 测试
│   │   │
│   │   ├── idioms/         # 成语管理
│   │   │   ├── models.py        # Idiom, IdiomAnalysis模型
│   │   │   ├── views.py         # 成语视图
│   │   │   ├── serializers.py   # 序列化器
│   │   │   └── urls.py
│   │   │
│   │   ├── chat/           # AI聊天
│   │   │   ├── models.py        # ChatMessage模型
│   │   │   ├── views.py         # 聊天视图
│   │   │   └── urls.py
│   │   │
│   │   ├── subscription/   # 订阅管理
│   │   │   ├── models.py        # Subscription模型
│   │   │   ├── views.py         # 订阅视图
│   │   │   └── urls.py
│   │   │
│   │   ├── search/         # 搜索
│   │   └── support/        # 用户支持
│   │
│   ├── chengyu/           # 项目配置
│   │   ├── settings.py     # Django设置
│   │   ├── urls.py         # 全局URL配置
│   │   ├── wsgi.py
│   │   ├── asgi.py
│   │   └── middleware.py   # 自定义中间件
│   │
│   ├── data/              # 数据文件
│   └── manage.py
│
└── scripts/               # 启动脚本
```

### 常见开发任务

#### 添加新的API端点

1. **在models.py中定义模型**

```python
# apps/your_app/models.py
from mongoengine import Document, StringField

class YourModel(Document):
    name = StringField(required=True)
    description = StringField()
    
    meta = {
        'collection': 'your_collection',
        'indexes': ['name']
    }
```

2. **创建serializers.py**

```python
# apps/your_app/serializers.py
from rest_framework_mongoengine import serializers
from .models import YourModel

class YourModelSerializer(serializers.DocumentSerializer):
    class Meta:
        model = YourModel
        fields = ['id', 'name', 'description']
```

3. **在views.py中创建视图**

```python
# apps/your_app/views.py
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import YourModel
from .serializers import YourModelSerializer

@api_view(['GET', 'POST'])
def your_endpoint(request):
    if request.method == 'POST':
        serializer = YourModelSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=201)
    
    items = YourModel.objects.all()
    serializer = YourModelSerializer(items, many=True)
    return Response(serializer.data)
```

4. **在urls.py中注册路由**

```python
# apps/your_app/urls.py
from django.urls import path
from . import views

urlpatterns = [
    path('your-endpoint/', views.your_endpoint),
]
```

5. **在项目urls.py中包含**

```python
# chengyu/urls.py
from django.urls import path, include

urlpatterns = [
    path('api/your-app/', include('apps.your_app.urls')),
]
```

#### 调用DeepSeek AI API

```python
# 示例：生成成语分析
import requests
from django.conf import settings

def generate_idiom_analysis(idiom_word):
    headers = {
        'Authorization': f'Bearer {settings.DEEPSEEK_API_KEY}',
        'Content-Type': 'application/json'
    }
    
    payload = {
        'model': 'deepseek-chat',
        'messages': [
            {
                'role': 'user',
                'content': f'请分析成语"{idiom_word}"的含义、故事和用法'
            }
        ]
    }
    
    response = requests.post(
        settings.DEEPSEEK_BASE_URL + '/chat/completions',
        json=payload,
        headers=headers
    )
    
    return response.json()
```

#### 使用Redis缓存

```python
from django.core.cache import cache

def get_idiom_with_cache(idiom_id):
    cache_key = f'idiom:{idiom_id}'
    
    # 尝试从缓存获取
    idiom = cache.get(cache_key)
    if idiom is None:
        # 从数据库获取
        idiom = Idiom.objects.get(id=idiom_id)
        # 缓存30分钟
        cache.set(cache_key, idiom, 60 * 30)
    
    return idiom
```

### 调试技巧

```bash
# 启用Django调试工具栏
# 在 .env 中设置 DEBUG=True

# 运行Django shell
python manage.py shell

# 查看数据库查询日志
python manage.py runserver --verbosity 3

# 使用pdb调试
import pdb; pdb.set_trace()

# 查看MongoDB日志
docker logs mongodb | tail -f
```

---

## 前端开发

### React组件最佳实践

#### 函数组件与Hooks

```typescript
// 使用函数组件和Hooks
import React, { useState, useEffect } from 'react';

interface IdiomProps {
  id: string;
}

export const IdiomDetail: React.FC<IdiomProps> = ({ id }) => {
  const [idiom, setIdiom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchIdiom = async () => {
      try {
        setLoading(true);
        const data = await idiomService.getDetail(id);
        setIdiom(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchIdiom();
  }, [id]);

  if (loading) return <div>加载中...</div>;
  if (error) return <div>错误: {error}</div>;
  if (!idiom) return <div>未找到</div>;

  return <div>{/* 渲染组件 */}</div>;
};
```

#### 自定义Hooks

```typescript
// hooks/useIdiom.ts
import { useState, useEffect } from 'react';
import { idiomService } from '../services/idiomService';

export const useIdiom = (id: string) => {
  const [idiom, setIdiom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    idiomService
      .getDetail(id)
      .then(setIdiom)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  return { idiom, loading, error };
};
```

#### API服务层

```typescript
// services/idiomService.ts
import axios from './axiosConfig';

const API_BASE = '/api/idioms';

export const idiomService = {
  search: (query: string) => 
    axios.get(`${API_BASE}/search/?q=${query}`),
  
  getDetail: (id: string) => 
    axios.get(`${API_BASE}/${id}/`),
  
  getDaily: () => 
    axios.get(`${API_BASE}/daily/`),
};
```

### 样式指南

使用Tailwind CSS编写样式：

```typescript
export const Card = () => (
  <div className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow">
    <h2 className="text-lg font-bold text-gray-900 mb-2">标题</h2>
    <p className="text-gray-600">描述文本</p>
  </div>
);
```

### 调试技巧

```bash
# 使用React DevTools浏览器扩展
# 检查组件状态和props

# 启用详细日志
export DEBUG=*

# 使用Chrome DevTools调试
# F12 → Console → 查看错误

# 验证API调用
# Network标签 → 查看请求和响应
```

---

## 测试指南

### 后端测试

```bash
# 运行所有测试
cd backend
python manage.py test

# 运行特定应用的测试
python manage.py test apps.idioms

# 运行特定测试类
python manage.py test apps.idioms.tests.TestIdiomAPI

# 运行特定测试方法
python manage.py test apps.idioms.tests.TestIdiomAPI.test_search_idiom

# 启用详细输出
python manage.py test --verbosity 2
```

#### 编写后端测试

```python
# apps/idioms/tests.py
from django.test import TestCase
from rest_framework.test import APIClient
from apps.login.models import User
from .models import Idiom

class IdiomAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123'
        )
        self.idiom = Idiom.objects.create(
            word='卧虎藏龙',
            pinyin='wò hǔ cáng lóng',
            explanation='隐藏着未被发现的人才'
        )
    
    def test_search_idiom(self):
        response = self.client.get('/api/idioms/search/?q=卧虎藏龙')
        self.assertEqual(response.status_code, 200)
        self.assertIn('卧虎藏龙', str(response.data))
    
    def test_get_idiom_detail(self):
        response = self.client.get(f'/api/idioms/{self.idiom.id}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['word'], '卧虎藏龙')
```

### 前端测试

```bash
# 运行所有测试
cd frontend
npm test

# 运行特定文件的测试
npm test -- IdiomDetail.test.tsx

# 覆盖率报告
npm test -- --coverage
```

#### 编写前端测试

```typescript
// components/IdiomDetail.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import { IdiomDetail } from './IdiomDetail';
import * as idiomService from '../services/idiomService';

jest.mock('../services/idiomService');

describe('IdiomDetail', () => {
  it('should render idiom details', async () => {
    const mockIdiom = {
      id: '1',
      word: '卧虎藏龙',
      explanation: '隐藏着未被发现的人才'
    };
    
    (idiomService.getDetail as jest.Mock).mockResolvedValue(mockIdiom);
    
    render(<IdiomDetail id="1" />);
    
    await waitFor(() => {
      expect(screen.getByText('卧虎藏龙')).toBeInTheDocument();
    });
  });
});
```

---

## 生产部署

### 前置要求

- 服务器 (Linux推荐 Ubuntu 20.04+)
- 域名
- SSL证书 (Let's Encrypt)
- GitHub Token (用于部署)

### 部署步骤

#### 1. 准备服务器

```bash
# 安装必要工具
sudo apt update
sudo apt install -y docker.io docker-compose git curl

# 启动Docker服务
sudo systemctl start docker
sudo systemctl enable docker
```

#### 2. 配置环境

```bash
# 克隆仓库
git clone https://github.com/Sawyer-G/chinese-idiom-ai.git
cd chinese-idiom

# 复制并编辑生产环境配置
cp backend/.env.example backend/.env.prod

# 编辑所有必要的API密钥和配置
nano backend/.env.prod
```

#### 3. 启动服务

```bash
# 使用GITHUB_TOKEN运行部署脚本
export GITHUB_TOKEN=your_github_token
./deploy.sh

# 或直接使用docker-compose
docker-compose -f docker-compose.yml up -d
```

#### 4. 验证部署

```bash
# 查看容器状态
docker-compose ps

# 查看日志
docker-compose logs -f backend
docker-compose logs -f frontend

# 测试API
curl http://localhost:8000/api/idioms/search/?q=test
```

#### 5. 配置Nginx反向代理

```nginx
# nginx/conf.d/default.conf 示例
server {
    listen 80;
    server_name example.com;

    # 重定向HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name example.com;

    ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    # 前端
    location / {
        proxy_pass http://frontend:3000;
    }

    # 后端API
    location /api/ {
        proxy_pass http://backend:8000;
    }

    # Django管理后台
    location /admin/ {
        proxy_pass http://backend:8000;
    }
}
```

#### 6. 自动HTTPS配置

```bash
# 使用Let's Encrypt获取SSL证书
docker run -it --rm --name certbot \
  -v "/etc/letsencrypt:/etc/letsencrypt" \
  -v "/var/lib/letsencrypt:/var/lib/letsencrypt" \
  -p 80:80 \
  certbot/certbot certonly --standalone \
  -d example.com
```

---

## 故障排除

### 常见问题

#### MongoDB连接失败

```bash
# 检查MongoDB运行状态
docker-compose ps | grep mongodb

# 查看MongoDB日志
docker-compose logs mongodb

# 重启MongoDB
docker-compose restart mongodb
```

#### Redis连接失败

```bash
# 检查Redis运行状态
docker-compose ps | grep redis

# 测试Redis连接
docker exec redis redis-cli ping
```

#### API返回401 Unauthorized

```bash
# 检查JWT令牌是否有效
# 在前端检查localStorage中的access_token

# 刷新令牌
# 发送POST请求到 /api/login/token/refresh/
```

#### 前端构建失败

```bash
# 清除缓存
rm -rf node_modules package-lock.json
npm install

# 检查Node版本
node --version

# 重新构建
npm run build
```

### 获取帮助

- 📖 查看 [README.md](README.md)
- 💬 提交 Issue: https://github.com/Sawyer-G/chinese-idiom-ai/issues
- 🧭 维护者联系：通过仓库 Issue 或 Discussions

---

祝您开发愉快! 🚀
