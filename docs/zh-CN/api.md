# 成语学习系统接口文档

## 基础信息

- 基础URL：`http://localhost:8000/api`
- 配置方式：通过环境变量 `REACT_APP_API_BASE_URL` 配置
- 认证方式：Bearer Token（在请求头中添加 `Authorization: Bearer <token>`）

## 1. 认证服务 (AuthService)

### 1.1 用户登录
- 接口：`/api/auth/login`
- 方法：POST
- 请求参数：
```typescript
{
  email: string;     // 用户邮箱
  password: string;  // 用户密码
}
```
- 响应数据：
```typescript
{
  token: string;     // 认证令牌
  user: {
    id: string;      // 用户ID
    email: string;   // 用户邮箱
    name: string;    // 用户名称
  }
}
```

### 1.2 发送验证码
- 接口：`/api/auth/verification-code`
- 方法：POST
- 请求参数：
```typescript
{
  email: string;     // 目标邮箱
}
```

### 1.3 重置密码
- 接口：`/api/auth/reset-password`
- 方法：POST
- 请求参数：
```typescript
{
  email: string;           // 用户邮箱
  verificationCode: string; // 验证码
  newPassword: string;     // 新密码
}
```

### 1.4 用户注册
- 接口：`/api/auth/register`
- 方法：POST
- 请求参数：
```typescript
{
  email: string;           // 邮箱
  password: string;        // 密码
  nickname: string;        // 昵称
  verificationCode: string; // 验证码
}
```

## 2. 订阅服务 (SubscriptionService)

### 2.1 获取当前订阅
- 接口：`/api/subscriptions/current`
- 方法：GET
- 响应数据：
```typescript
{
  id: string;
  currentPlan: '免费版' | '一次付费' | '连续订阅';
  autoRenew: boolean;
  status: '使用中' | '已过期' | '已取消';
}
```

### 2.2 获取账单周期
- 接口：`/api/subscriptions/billing-cycle`
- 方法：GET
- 响应数据：
```typescript
{
  startDate: string;        // 开始日期
  endDate: string;         // 结束日期
  nextBillingDate: string; // 下次计费日期
  remainingDays: number;   // 剩余天数
}
```

### 2.3 获取订阅历史
- 接口：`/api/subscriptions/history`
- 方法：GET
- 响应数据：
```typescript
[{
  id: string;
  type: string;           // 订阅类型
  startDate: string;      // 开始日期
  endDate: string;        // 结束日期
  status: '使用中' | '已过期' | '已取消';
  amount: string;         // 金额
}]
```

### 2.4 创建订阅
- 接口：`/api/subscriptions`
- 方法：POST
- 请求参数：
```typescript
{
  plan: '一次付费' | '连续订阅'
}
```

### 2.5 取消订阅
- 接口：`/api/subscriptions/cancel`
- 方法：POST

### 2.6 更新自动续费设置
- 接口：`/api/subscriptions/auto-renew`
- 方法：PUT
- 请求参数：
```typescript
{
  autoRenew: boolean
}
```

## 3. 成语服务 (IdiomService)

### 3.1 获取每日成语
- 接口：`/api/idioms/daily`
- 方法：GET
- 响应数据：
```typescript
{
  word: string;            // 成语
  characters: [{          // 字符信息
    char: string;         // 汉字
    pinyin: string;       // 拼音
    meaning: string;      // 含义
  }];
  story: [{              // 故事
    id: string;
    content: string;
  }];
  moral: [{              // 寓意
    id: string;
    content: string;
  }];
  usage: [{              // 用法
    id: string;
    content: string;
    example: string;
  }];
  comments: {            // 评注
    literal: string;
    story: string;
    moral: string;
  }
}
```

### 3.2 获取成语详情
- 接口：`/api/idioms/{word}`
- 方法：GET
- 响应数据：同每日成语

### 3.3 获取相关成语
- 接口：`/api/idioms/{word}/related`
- 方法：GET
- 响应数据：`string[]` (相关成语列表)

### 3.4 获取成语分类
- 接口：`/api/idioms/{word}/categories`
- 方法：GET
- 响应数据：`string[]` (分类列表)

## 4. 搜索服务 (SearchService)

### 4.1 搜索成语
- 接口：`/api/idioms/search`
- 方法：GET
- 请求参数：
```typescript
{
  q: string;          // 搜索关键词
  page: number;       // 页码（默认1）
  pageSize: number;   // 每页数量（默认10）
}
```
- 响应数据：
```typescript
{
  data: [{
    word: string;      // 成语
    pinyin: string;    // 拼音
    brief: string;     // 简介
    categories: string[]; // 分类
  }];
  total: number;       // 总数
  page: number;        // 当前页
  pageSize: number;    // 每页数量
}
``` 