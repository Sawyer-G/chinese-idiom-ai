import axios from 'axios';
import authService from './authService.ts';

// Configure base URL from environment variable
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';
axios.defaults.baseURL = API_URL;

// 配置axios拦截器
axios.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    // 处理401错误（未授权）
    if (error.response && error.response.status === 401) {
      console.log('收到401错误，尝试刷新Token');
      
      try {
        // 尝试刷新Token
        const newToken = await authService.refreshToken();
        
        if (newToken) {
          // 如果成功获取新Token，重试原请求
          const originalRequest = error.config;
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
          return axios(originalRequest);
        } else {
          // 如果刷新Token失败，自动刷新页面（refreshToken方法中已处理）
          console.log('Token刷新失败，页面将自动刷新');
          return Promise.reject(error);
        }
      } catch (refreshError) {
        console.error('刷新Token时出错:', refreshError);
        // 刷新页面
        window.location.reload();
        return Promise.reject(error);
      }
    }
    
    // 处理500错误（服务器错误）
    if (error.response && error.response.status === 500) {
      console.error('服务器错误:', error);
      
      // 检查是否是Token刷新请求
      if (error.config.url.includes('/login/token/refresh/')) {
        console.log('Token刷新失败（500错误），执行登出操作');
        authService.logout();
        // 刷新页面
        window.location.reload();
      }
    }
    
    return Promise.reject(error);
  }
);

export default axios; 