import axios from './axiosConfig.ts';
import { resetSearchStatus } from './searchService.ts';
type AxiosResponse<T = any> = {
  data: T;
  status: number;
  statusText: string;
  headers: any;
  config: any;
};

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  username?: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    username: string;
    is_verified: boolean;
    avatar_url?: string;
    display_name?: string;
  };
  access: string;
  refresh: string;
}

interface ResetPasswordData {
  email: string;
  verificationCode: string;
  newPassword: string;
}

interface RegisterData {
  email: string;
  password: string;
  nickname: string;
  verificationCode: string;
}

// 测试用户数据
const TEST_USERS = [
  {
    email: 'test@test.com',
    password: 'test123',
    id: '1',
    name: 'Test User',
    verificationCode: '123456'
  },
  {
    email: 'demo@demo.com',
    password: 'demo123',
    id: '2',
    name: 'Demo User',
    verificationCode: '654321'
  }
];

// 存储发送的验证码
const verificationCodes: { [key: string]: string } = {};

interface LoginResponse {
  access: string;
  refresh: string;
  user: any;
}

interface GoogleAuthResponse {
  success: boolean;
  access?: string;
  refresh?: string;
  user?: any;
  error?: string;
}

// 默认头像
const DEFAULT_AVATAR = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIGNsYXNzPSJsdWNpZGUgbHVjaWRlLXVzZXIiPjxwYXRoIGQ9Ik0xOSAyMXYtMmE0IDQgMCAwIDAtNC00SDlhNCA0IDAgMCAwLTQgNHYyIi8+PGNpcmNsZSBjeD0iMTIiIGN5PSI3IiByPSI0Ii8+PC9zdmc+';

// 简化为直接返回默认头像
async function getAvatarUrl(): Promise<string> {
  return DEFAULT_AVATAR;
}

// 获取认证token的函数
export const getAuthToken = (): string | null => {
  return localStorage.getItem('token');
};

class AuthService {
  private static instance: AuthService;
  private token: string | null = null;

  private constructor() {}

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async login(credentials: { email: string; password: string }): Promise<LoginResponse> {
    try {
      const response = await axios.post<LoginResponse>(`${API_URL}/login/login/`, credentials);
      if (response.data.access) {
        localStorage.setItem('token', response.data.access);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async register(data: {
    email: string;
    password: string;
    nickname: string;
    verificationCode: string;
  }): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await axios.post(
      `${API_URL}/login/register-with-verification/`,
      {
        email: data.email,
        password: data.password,
        username: data.nickname, // 将nickname映射为username
        code: data.verificationCode
      }
    );
    
    if (response.data.access) {
      localStorage.setItem('token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  }

  async googleLogin(code: string): Promise<AuthResponse> {
    try {
      // 清除可能存在的旧数据
      this.logout();
      
      console.log('Sending Google login request with code:', code);
      
      const redirectUri = process.env.REACT_APP_GOOGLE_OAUTH2_REDIRECT_URI || 
                         `${window.location.origin}/auth/google/callback`;
      
      // 添加重试逻辑
      const maxRetries = 3;
      let retryCount = 0;
      let lastError;

      while (retryCount < maxRetries) {
        try {
          const response: AxiosResponse<AuthResponse> = await axios.post(
            `${API_URL}/login/google/`, 
            { 
              code,
              redirect_uri: redirectUri
            },
            {
              headers: {
                'Content-Type': 'application/json',
              },
              withCredentials: true  // 确保发送 cookies
            }
          );
          
          if (response.data.access) {
            // 设置 Google 登录标记（cookie 有效期 30 天）
            const expirationDate = new Date();
            expirationDate.setDate(expirationDate.getDate() + 30);
            document.cookie = `google_auth=true; expires=${expirationDate.toUTCString()}; path=/`;

            // 使用默认头像
            if (response.data.user) {
              response.data.user.avatar_url = DEFAULT_AVATAR;
            }

            // 按顺序保存数据
            localStorage.setItem('user', JSON.stringify(response.data.user));
            localStorage.setItem('refresh_token', response.data.refresh);
            localStorage.setItem('token', response.data.access);
            
            return response.data;
          }
        } catch (error) {
          lastError = error;
          retryCount++;
          if (retryCount < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
            continue;
          }
        }
      }
      
      throw lastError;
    } catch (error: any) {
      console.error('Google login error details:', {
        error,
        response: error.response?.data,
        status: error.response?.status,
        message: error.message
      });

      // 确保清除任何可能存在的旧数据
      this.logout();

      if (error.message === 'Network Error') {
        throw new Error('Network connection error, please check your connection');
      }

      if (error.response?.data?.error === 'invalid_grant') {
        throw new Error('Login session expired, please login again');
      }

      if (error.response?.data?.error) {
        const errorMessage = error.response.data.details 
          ? `${error.response.data.error}: ${error.response.data.details}`
          : error.response.data.error;
        throw new Error(errorMessage);
      }

      throw new Error('Google login failed, please try again');
    }
  }

  logout(): void {
    // 清除所有认证相关数据
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('refresh_token');
    
    // 重置搜索状态
    resetSearchStatus();
    
    // 触发登出事件，通知其他组件
    window.dispatchEvent(new Event('auth-logout'));
  }

  getCurrentUser() {
    const userStr = localStorage.getItem('user');
    if (userStr) return JSON.parse(userStr);
    return null;
  }

  getToken() {
    return localStorage.getItem('token');
  }

  async refreshToken(): Promise<string | null> {
    try {
      const refresh = localStorage.getItem('refresh_token');
      if (!refresh) {
        this.logout(); // 如果没有 refresh token，直接登出
        // 自动刷新页面
        window.location.reload();
        return null;
      }

      const response: AxiosResponse<{ access: string }> = await axios.post(`${API_URL}/login/token/refresh/`, {
        refresh,
      });

      const { access } = response.data;
      if (access) {
        localStorage.setItem('token', access);
        return access;
      }
      
      this.logout(); // 如果没有收到新的 access token，登出用户
      // 自动刷新页面
      window.location.reload();
      return null;
      
    } catch (error: any) {
      console.error('Token 刷新失败:', error);
      
      // 处理特定错误
      if (error.response?.status === 401 || error.response?.status === 500) {
        console.log('Token 刷新失败，执行登出操作');
        this.logout(); // 在认证错误或服务器错误时登出
        // 自动刷新页面
        window.location.reload();
      }
      
      return null;
    }
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  async sendVerificationCode(email: string): Promise<void> {
    try {
      console.log('发送验证码到邮箱:', email);
      await axios.post(`${API_URL}/login/send-verification-code/`, { email });
    } catch (error: any) {
      console.error('发送验证码失败:', error);
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('发送验证码失败，请稍后重试');
    }
  }

  async verifyCode(email: string, code: string, action: string = 'verify'): Promise<void> {
    try {
      console.log('验证码验证:', { email, code, action });
      // 注意：这里我们不应该先调用 verify-code
      // 而是应该在注册时一并验证
      if (action === 'register') {
        // 注册时不需要单独验证，在 register-with-verification 时会验证
        return;
      }
      
      // 其他情况（如重置密码）才需要单独验证
      await axios.post(`${API_URL}/login/verify-code/`, { 
        email, 
        code,
        action 
      });
    } catch (error: any) {
      console.error('验证码验证失败:', error);
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('验证码验证失败');
    }
  }

  async resetPassword(data: ResetPasswordData): Promise<void> {
    try {
      console.log('调用重置密码API:', {
        email: data.email,
        code: data.verificationCode,
        new_password: data.newPassword
      });
      
      const response = await axios.post(`${API_URL}/login/reset-password/`, {
        email: data.email,
        code: data.verificationCode,
        new_password: data.newPassword
      });
      
      console.log('密码重置成功, 响应:', response.data);
    } catch (error: any) {
      console.error('重置密码API错误:', error);
      
      if (error.response) {
        console.error('错误响应数据:', error.response.data);
        console.error('错误状态码:', error.response.status);
      }
      
      if (error.response && error.response.data) {
        const errorMessage = error.response.data.error || error.response.data.detail || '重置密码失败';
        throw new Error(errorMessage);
      }
      
      throw error;
    }
  }

  async registerWithVerification(data: RegisterData): Promise<void> {
    // Test environment: verify code check
    const storedCode = verificationCodes[data.email];
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (!storedCode || storedCode !== data.verificationCode) {
      throw new Error('Invalid or expired verification code');
    }

    // Check if email is already registered
    if (TEST_USERS.some(user => user.email === data.email)) {
      throw new Error('Email is already registered');
    }

    // Add new user
    const newUser = {
      email: data.email,
      password: data.password,
      id: (TEST_USERS.length + 1).toString(),
      name: data.nickname,
      verificationCode: data.verificationCode
    };

    TEST_USERS.push(newUser);
  }

  async checkGoogleAuth(): Promise<GoogleAuthResponse> {
    try {
      // 检查是否有必要的 token
      const token = localStorage.getItem('token');
      const refreshToken = localStorage.getItem('refresh_token');
      
      if (!token || !refreshToken) {
        return { success: false };
      }

      // 设置请求头
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      const response = await axios.get<GoogleAuthResponse>(
        `${API_URL}/login/check-google-auth/`,
        { headers }
      );

      if (response.data.access) {
        // 更新 token
        localStorage.setItem('token', response.data.access);
        if (response.data.refresh) {
          localStorage.setItem('refresh_token', response.data.refresh);
        }
        if (response.data.user) {
          localStorage.setItem('user', JSON.stringify(response.data.user));
        }
      }

      return response.data;
    } catch (error) {
      // 如果检查失败，清除所有认证信息
      this.logout();
      return { success: false };
    }
  }
}

export { getAvatarUrl };
export default AuthService.getInstance(); 