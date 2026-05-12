# 成语学习系统前端

基于 React + TypeScript 开发的成语学习系统前端项目。

## 开发环境

- Node.js >= 14.0.0
- npm >= 6.14.0

## 快速开始

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
npm start
```
启动开发服务器，访问 http://localhost:3000

### 生产构建
```bash
npm run build
```
构建生产环境代码到 `build` 目录

## 项目结构
```
frontend/
├── public/                    # 静态资源
│   ├── index.html            # HTML 模板
│   ├── favicon.ico           # 网站图标
│   └── robots.txt            # 搜索引擎配置
├── src/                       # 源代码
│   ├── assets/               # 静态资源（图片、字体等）
│   ├── components/           # 可复用组件
│   ├── pages/                # 页面组件
│   ├── layouts/              # 布局组件
│   ├── hooks/                # 自定义 Hooks
│   ├── contexts/             # 状态管理
│   ├── services/             # API 服务
│   ├── utils/                # 工具函数
│   ├── App.tsx               # 根组件
│   ├── main.tsx              # 入口文件
│   └── routes.tsx            # 路由配置
├── docs/                      # 项目文档
│   └── api.md                # API 文档
├── .env                      # 环境变量
├── .eslintrc                 # ESLint 配置
├── package.json              # 项目配置和依赖
└── vite.config.js            # 构建工具配置
```

## 技术栈

- React 18
- TypeScript
- Tailwind CSS
- Axios
- React Router

## 开发规范

1. **代码风格**
   - 使用 ESLint 进行代码检查
   - 使用 Prettier 进行代码格式化
   - 遵循 TypeScript 严格模式

2. **组件开发**
   - 优先使用函数组件和 Hooks
   - 组件文件使用 .tsx 扩展名
   - 每个组件一个文件

3. **状态管理**
   - 局部状态使用 useState
   - 全局状态使用 Context
   - 复杂状态考虑使用 Redux

4. **样式规范**
   - 使用 Tailwind CSS 工具类
   - 复杂样式使用 CSS Module
   - 遵循移动优先原则

## 环境变量

在 `.env` 文件中配置：

```bash
REACT_APP_API_BASE_URL=http://localhost:8000/api  # API 基础地址
```

## 项目文档

- [接口文档](./docs/api.md) - 详细的 API 接口说明文档

## 常见问题

1. **开发环境启动失败**
   - 检查 Node.js 版本是否符合要求
   - 检查是否正确安装依赖
   - 检查端口 3000 是否被占用

2. **接口请求失败**
   - 确认后端服务是否正常运行
   - 检查 .env 文件配置是否正确
   - 查看浏览器控制台网络请求日志

## 部署说明

1. 构建生产环境代码
```bash
npm run build
```

2. 将 `build` 目录下的文件部署到 Web 服务器

3. 配置服务器将所有请求重定向到 index.html