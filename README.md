# 成语学习系统 (Chinese Idiom Learning System)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python Version](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://www.python.org/)
[![React Version](https://img.shields.io/badge/React-18.2+-blue.svg)](https://reactjs.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-green.svg)](https://www.docker.com/)

[English](README.en.md) | 中文

> **⚠️ 归档通知**
> 本项目已停止主动维护。作者目前没有精力继续开发，不再接受新功能请求，也无法保证 Bug 修复的响应时间。代码以现状（as-is）开放，欢迎 Fork 自行演进。

## 📚 项目介绍

成语学习系统是一个现代化的Web应用，融合AI技术帮助用户系统地学习和理解中文成语。用户可以搜索成语、查看详细分析、与AI进行交互式学习，以及通过订阅获取高级功能。

### ✨ 主要特性

- 🔍 **成语搜索与查询** - 快速查找成语，获取释义、例句、出处等
- 🤖 **AI智能分析** - 基于DeepSeek AI的深度分析，包括：
  - 字字释义 - 成语中每个字的详细解释
  - 历史故事 - 成语的历史背景和来源故事
  - 寓意分析 - 成语蕴含的人生哲理
  - 使用方法 - 实战应用场景和示例
- 💬 **AI对话系统** - 与AI助手交互，深化学习理解
- 👤 **用户认证** - 邮箱注册、Google OAuth2登录、邮箱验证
- 🎯 **个性化推荐** - 每日成语推荐
- 💳 **订阅管理** - 灵活的订阅计划，支持Paddle支付
- 📱 **响应式设计** - 完美支持桌面、平板、手机设备

## �️ 界面预览

### 成语思维导图分析

![成语思维导图](frontend/public/images/mindmap-preview.png)

> AI 将成语拆解为字义、历史故事、寓意、使用方法四个维度，以思维导图形式呈现。

### 演示视频

受 GitHub 限制，视频无法直接嵌入播放，可下载后预览：

- [演示片段一](frontend/public/videos/firstPart.mp4)
- [演示片段二](frontend/public/videos/secondPart.mp4)

## �🚀 快速开始

### 前提条件

- **后端**: Python 3.8+, MongoDB 4.4+, Redis 6.0+
- **前端**: Node.js 14.0+, npm 6.14+
- **部署**: Docker & Docker Compose

### 本地开发

详细的本地开发指南，请见 [docs/zh-CN/development.md](docs/zh-CN/development.md)

#### 1. 克隆仓库

```bash
git clone https://github.com/Sawyer-G/chinese-idiom-ai.git
cd chinese-idiom-ai
```

#### 2. 后端设置

```bash
cd backend

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # macOS/Linux
# 或
.\venv\Scripts\activate  # Windows

# 复制环境配置文件
cp .env.example .env

# 编辑 .env 文件，填入必要的API密钥和配置
# 详见 .env 文件中的注释

# 安装依赖
pip install -r requirements.txt

# 数据库迁移
python manage.py migrate

# 创建超级用户（可选）
python manage.py createsuperuser

# 运行开发服务器
python manage.py runserver
```

后端服务运行在 http://localhost:8000

#### 3. 前端设置

```bash
cd frontend

# 复制环境配置文件
cp .env.example .env

# 编辑 .env 文件，确保API_URL指向后端
# REACT_APP_API_URL=http://localhost:8000/api

# 安装依赖
npm install

# 启动开发服务器
npm start
```

前端应用运行在 http://localhost:3000

### Docker Compose 部署

```bash
# 复制生产环境配置
cp backend/.env.example backend/.env.prod

# 编辑配置文件
vim backend/.env.prod

# 启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f backend
```

## 📋 项目结构

```
chinese-idiom/
├── backend/                 # Django后端应用
│   ├── chengyu/            # Django项目配置
│   │   ├── apps/           # 应用模块
│   │   │   ├── login/      # 用户认证和授权
│   │   │   ├── idioms/     # 成语管理
│   │   │   ├── chat/       # AI聊天系统
│   │   │   ├── subscription/ # 订阅管理
│   │   │   ├── search/     # 搜索功能
│   │   │   └── support/    # 用户支持
│   │   └── settings.py     # Django配置
│   ├── data/               # 数据文件
│   ├── scripts/            # 启动脚本
│   ├── Dockerfile          # 后端Docker镜像
│   └── requirements.txt     # Python依赖
│
├── frontend/               # React前端应用
│   ├── src/
│   │   ├── components/     # React组件
│   │   ├── services/       # API服务层
│   │   ├── styles/         # 样式文件
│   │   └── App.tsx         # 根组件
│   ├── public/             # 静态资源
│   ├── Dockerfile          # 前端Docker镜像
│   └── package.json        # NPM依赖
│
├── nginx/                  # Nginx配置
│   └── conf.d/             # Nginx虚拟主机配置
│
├── docs/                   # 项目文档（中英文）
│   ├── zh-CN/
│   └── en/
├── docker-compose.yml      # Docker编排配置
├── deploy.sh               # 自动部署脚本
└── LICENSE                 # MIT许可证
```

## 🛠 技术栈

### 后端

- **框架**: Django 4.0+, Django REST Framework
- **数据库**: MongoDB (文档数据库), SQLite (开发环境)
- **缓存**: Redis
- **认证**: JWT, Google OAuth2
- **第三方服务**:
  - DeepSeek AI API - AI内容生成
  - Paddle API - 支付处理
  - SMTP - 邮件服务
- **部署**: Gunicorn, Nginx, Docker

### 前端

- **框架**: React 18.2+
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **路由**: React Router v7
- **HTTP客户端**: Axios
- **可视化**: ReactFlow
- **支付**: Paddle.js
- **部署**: Docker, Nginx

## 🔐 安全性

项目采取以下安全措施：

- 敏感信息通过环境变量管理
- JWT令牌用于API认证
- HTTPS支持
- CORS配置
- 密码加密存储
- SQL注入防护

**重要**: 从不在版本控制中提交敏感信息（API密钥、数据库密码等）。

## 📖 API文档

完整的API文档请见 [docs/zh-CN/api.md](docs/zh-CN/api.md)

### 核心端点示例

```bash
# 搜索成语
POST /api/idioms/search/
{
  "query": "卧虎藏龙"
}

# 获取成语详情
GET /api/idioms/{id}/

# 发送聊天消息
POST /api/chat/messages/
{
  "message": "什么是成语？"
}

# 创建订阅
POST /api/subscription/create/
{
  "plan_type": "recurring"
}
```

## 🧪 测试

运行项目的测试套件：

```bash
# 后端测试
cd backend
python manage.py test

# 前端测试
cd frontend
npm test
```

## 🚢 部署

### 生产环境部署

详见 [docs/zh-CN/development.md](docs/zh-CN/development.md) 中的生产部署章节。

### 使用自动化脚本部署

```bash
# 确保设置 GITHUB_TOKEN 环境变量
export GITHUB_TOKEN=your_github_token

# 运行部署脚本
./deploy.sh
```

### Nginx 域名配置（开源模板）

- 仓库中的 [nginx/conf.d/default.conf](nginx/conf.d/default.conf) 是 `example.com` 模板。
- 上线前请替换以下内容：
  - `example.com` / `www.example.com`
  - 证书路径 `/etc/nginx/ssl/example.com.pem` 和 `/etc/nginx/ssl/example.com.key`
  - API CORS 域名 `https://example.com`

## 📝 环境变量配置

### 后端 (.env)

参考 `backend/.env.example` 了解所有可用的环境变量。

**关键变量**:
- `DEEPSEEK_API_KEY` - DeepSeek AI API密钥
- `GOOGLE_OAUTH2_CLIENT_ID` - Google OAuth2凭证
- `PADDLE_CLIENT_TOKEN` - Paddle支付凭证
- `MONGODB_*` - MongoDB连接配置
- `EMAIL_*` - 邮件服务配置

### 前端 (.env)

参考 `frontend/.env.example` 了解所有可用的环境变量。

**关键变量**:
- `REACT_APP_API_URL` - 后端API地址
- `REACT_APP_GOOGLE_CLIENT_ID` - Google OAuth2凭证
- `REACT_APP_PADDLE_CLIENT_TOKEN` - Paddle支付凭证

## 🤝 贡献

我们欢迎贡献！请查看 [CONTRIBUTING.md](CONTRIBUTING.md)（中文）或 [CONTRIBUTING.en.md](CONTRIBUTING.en.md)（English）。

### 报告Bug

发现bug？请提交 Issue，包含尽可能多的信息帮助我们诊断问题。

### 提交功能建议

有想法？请提交 Discussion 或 Issue，分享您的想法。

## ⚠️ 当前限制与待完成项

- 订阅模块中，循环订阅的 Paddle 远程取消流程尚未完全实现；当前代码中已保留接口位置与本地状态处理。
- 如果你要启用订阅能力，请在生产环境中补齐 Paddle 取消订阅 API 调用、回调验证与完整退款流程测试。

## 📄 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE)。

## 📚 数据来源说明

本项目中的部分成语原始数据整理与构建参考了以下开源仓库：

- [mapull/chinese-dictionary](https://github.com/mapull/chinese-dictionary)
- [pwxcoo/chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua)

说明：

- 本项目代码、界面、工程配置以及基于原始数据进行的适配与整理部分，按本仓库的 MIT 许可证发布。
- 上述第三方仓库同样以 MIT 许可证公开，但其仓库说明中提到部分数据来自进一步收集、整理或抓取。
- 因此，本项目对第三方原始数据仅作来源标注与集成使用，不对更上游原始语料的权利完整性作额外承诺。
- 如果你计划将本项目中的数据用于再分发、商用或二次训练，建议同时审阅上述上游仓库的说明、许可证和数据来源背景，自行完成合规评估。

## 🙏 致谢

- [Django](https://www.djangoproject.com/) - Python Web框架
- [React](https://reactjs.org/) - JavaScript UI库
- [MongoDB](https://www.mongodb.com/) - NoSQL数据库
- [DeepSeek](https://www.deepseek.com/) - AI API服务
- [Paddle](https://www.paddle.com/) - 支付处理
- [mapull/chinese-dictionary](https://github.com/mapull/chinese-dictionary) - 成语与词典数据参考来源之一
- [pwxcoo/chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) - 成语与词典数据参考来源之一

## 📞 联系方式

- 🐛 报告问题: [GitHub Issues](https://github.com/Sawyer-G/chinese-idiom-ai/issues)
- 💬 讨论: [GitHub Discussions](https://github.com/Sawyer-G/chinese-idiom-ai/discussions)

---

Maintained as an open-source project on GitHub.
