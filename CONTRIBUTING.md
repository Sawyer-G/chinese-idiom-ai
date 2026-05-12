# Contributing to Chinese Idiom Learning System

我们热欢迎您的贡献！无论是报告bug、提出功能建议、还是提交代码，您都能帮助改进这个项目。

## 行为准则

请遵守我们的[行为准则](CODE_OF_CONDUCT.md)，创造一个包容和尊重的社区环境。

## 如何贡献

### 报告Bug

发现bug？请创建一个 Issue，并包含：

- **清晰的标题和描述** - 说明问题是什么
- **复现步骤** - 如何重现这个bug
- **预期行为** - 应该发生什么
- **实际行为** - 实际发生了什么
- **环境信息** - 操作系统、浏览器/Python版本等
- **截图或日志** - 如果适用

### 建议功能

想要建议新功能？请创建一个 Issue，并包含：

- **清晰的标题** - 功能的简短描述
- **详细说明** - 这个功能是什么，为什么有用
- **代码示例** - 如果可能的话，展示如何使用
- **相关资源** - 链接到相关问题或讨论

### 提交代码

1. **Fork 仓库**
   ```bash
   git clone https://github.com/your-username/chinese-idiom-ai.git
   cd chinese-idiom-ai
   ```

2. **创建特性分支**
   ```bash
   git checkout -b feature/your-feature-name
   # 或修复bug
   git checkout -b bugfix/bug-description
   ```

3. **进行修改**
   - 遵循项目的代码风格
   - 添加或更新必要的测试
   - 更新相关的文档

4. **提交更改**
   ```bash
   git commit -m "feat: add your feature description"
   # 或
   git commit -m "fix: resolve issue #123"
   ```
   
   参考 [Conventional Commits](https://www.conventionalcommits.org/) 来编写更好的commit信息。

5. **推送到您的fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **创建 Pull Request**
   - 填写PR模板
   - 链接相关的issue
   - 提供清晰的改动说明

## 开发指南

### 设置开发环境

详见 [docs/zh-CN/development.md](docs/zh-CN/development.md)

### 代码风格

#### Python (Backend)

- 遵循 [PEP 8](https://www.python.org/dev/peps/pep-0008/)
- 使用 Black 进行格式化
- 使用 isort 管理导入
- 类型提示是推荐的

```python
def greet(name: str) -> str:
    """Greet someone by name."""
    return f"Hello, {name}!"
```

#### TypeScript/React (Frontend)

- 使用 Prettier 进行代码格式化
- 遵循 Airbnb JavaScript 风格指南
- 使用 TypeScript 严格模式
- 添加类型定义

```typescript
interface User {
  id: string;
  email: string;
  name: string;
}

const getUserName = (user: User): string => user.name;
```

### 测试

在提交前请确保测试通过：

**后端**
```bash
cd backend
python manage.py test
```

**前端**
```bash
cd frontend
npm test
```

### 提交规范

使用 Conventional Commits 规范：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat:` 新功能
- `fix:` 修复bug
- `docs:` 文档更新
- `style:` 代码风格改进（不影响功能）
- `refactor:` 代码重构
- `perf:` 性能优化
- `test:` 测试相关
- `chore:` 构建、依赖等

**例子:**
```
feat(idiom): add daily recommendation feature

- Implement background task for daily idiom selection
- Add API endpoint for fetching daily idiom
- Add UI component for displaying daily idiom

Closes #123
```

## PR评审过程

1. 我们会审查您的PR代码
2. 可能会要求进行更改
3. 一旦批准，我们会合并您的PR
4. 您的贡献会在下一个版本中发布

## 获得帮助

- 📖 查看 [docs/zh-CN/development.md](docs/zh-CN/development.md) 获取开发指南
- 💬 在 [Discussions](https://github.com/Sawyer-G/chinese-idiom-ai/discussions) 中提问
- 🐛 查看 [Issues](https://github.com/Sawyer-G/chinese-idiom-ai/issues) 列表了解已知问题

## 许可证

通过提交PR，您同意您的贡献将在 MIT License 下发布。

---

感谢您的贡献！🎉
