import React, { useState } from 'react';
import authService from '../services/authService.ts';

declare global {
  interface Window {
    google: any;
  }
}

const Login: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 6; // 修改为6个字符
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    // 移除特殊字符，只允许基本的字母、数字和常用符号
    const sanitizedValue = value.replace(/[^\w\s@.-]/gi, '');
    
    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));

    // 清除对应字段的错误
    setErrors(prev => ({
      ...prev,
      [name]: ''
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    
    // 验证邮箱
    if (!validateEmail(formData.email)) {
      setErrors(prev => ({
        ...prev,
        email: 'Please enter a valid email address'
      }));
      return;
    }

    // 验证密码
    if (!validatePassword(formData.password)) {
      setErrors(prev => ({
        ...prev,
        password: 'Password must be at least 6 characters'
      }));
      return;
    }

    try {
      setLoading(true);
      console.log("发送登录请求数据:", {
        email: formData.email,
        password: formData.password
      });
      await authService.login({
        email: formData.email,
        password: formData.password
      });
      // 修改这里：登录成功后跳转到 /app
      window.location.href = '/app';
    } catch (error) {
      setLoginError('Incorrect email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
    console.log('Client ID:', clientId);
    
    // 检查是否存在 google_auth cookie
    const hasGoogleAuth = document.cookie.includes('google_auth=true');
    
    // 如果已经有授权记录，先尝试静默登录
    if (hasGoogleAuth) {
      try {
        const result = await authService.checkGoogleAuth();
        if (result.success) {
          // 这里也修改 Google 登录成功后的跳转
          window.location.href = '/app';
          return;
        }
      } catch (error) {
        console.log('静默登录失败，将尝试使用 prompt=none');
      }
    }
    
    // 构建授权URL
    const redirectUri = encodeURIComponent(`${window.location.origin}/auth/google/callback`);
    const scope = encodeURIComponent('email profile openid');
    const responseType = 'code';
    const accessType = 'offline';
    
    // 如果有授权记录，使用 none，否则使用 consent
    const prompt = hasGoogleAuth ? 'none' : 'consent';
    
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=${responseType}&scope=${scope}&access_type=${accessType}&prompt=${prompt}`;
    
    console.log('Redirect URL:', decodeURIComponent(redirectUri));
    console.log('Full Auth URL:', googleAuthUrl);
    
    window.location.href = googleAuthUrl;
  };

  const handleForgotPassword = () => {
    window.location.href = '/forgot-password';
  };

  const handleRegister = () => {
    window.location.href = '/register';
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-dark-grey-900 mb-2">Login</h3>
            <p className="text-grey-700">Please enter your email and password</p>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex items-center justify-center w-full py-3 sm:py-4 text-sm font-medium transition duration-300 rounded-xl text-grey-900 bg-grey-300 hover:bg-grey-400 focus:ring-4 focus:ring-grey-300"
            disabled={loading}
          >
            <img className="h-5 mr-2" src="https://raw.githubusercontent.com/Loopple/loopple-public-assets/main/motion-tailwind/img/logos/logo-google.png" alt="" />
            {loading ? 'Processing...' : 'Login with Google'}
          </button>

          <div className="flex items-center my-6">
            <hr className="flex-1 border-b border-solid border-grey-500" />
            <p className="px-4 text-sm text-grey-600">or</p>
            <hr className="flex-1 border-b border-solid border-grey-500" />
          </div>

          {loginError && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-xl text-sm">
              {loginError}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-grey-900 mb-1">Email*</label>
              <input 
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                className={`w-full px-4 py-3 text-sm rounded-xl border ${errors.email ? 'border-red-500' : 'border-grey-300'} focus:outline-none focus:ring-2 focus:ring-purple-blue-500 focus:border-transparent bg-grey-200 text-dark-grey-900`}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-500">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-grey-900 mb-1">Password*</label>
              <div className="relative">
                <input 
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Enter your password"
                  className={`w-full px-4 py-3 text-sm rounded-xl border ${errors.password ? 'border-red-500' : 'border-grey-300'} focus:outline-none focus:ring-2 focus:ring-purple-blue-500 focus:border-transparent bg-grey-200 text-dark-grey-900`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-500">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center">
                <input 
                  type="checkbox" 
                  id="rememberMe"
                  name="rememberMe"
                  className="sr-only peer" 
                />
                <div className="w-5 h-5 border-2 rounded-sm border-grey-500 peer-checked:bg-purple-blue-500 peer-checked:border-0 relative">
                  <img 
                    className="absolute inset-0 m-auto peer-checked:opacity-100 opacity-0" 
                    src="https://raw.githubusercontent.com/Loopple/loopple-public-assets/main/motion-tailwind/img/icons/check.png" 
                    alt="tick" 
                  />
                </div>
                <span className="ml-2 text-sm text-grey-900">Remember me</span>
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-sm text-purple-blue-500 hover:text-purple-blue-600"
              >
                Forgot Password?
              </button>
            </div>

            <div className="flex items-center justify-between mt-4">
              <button
                type="submit"
                className="w-full py-3 text-sm font-semibold text-white transition duration-300 rounded-xl bg-purple-blue-500 hover:bg-purple-blue-600 focus:outline-none focus:ring-4 focus:ring-purple-blue-100"
              >
                Login
              </button>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleRegister}
                className="w-full py-3 text-sm font-semibold text-white transition duration-300 rounded-xl bg-green-500 hover:bg-green-600 focus:outline-none focus:ring-4 focus:ring-green-100"
              >
                Register New Account
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login; 