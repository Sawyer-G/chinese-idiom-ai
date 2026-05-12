import React, { useState } from 'react';
import authService from '../services/authService.ts';

const Register: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    nickname: '',
    verificationCode: ''
  });

  const [errors, setErrors] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    nickname: '',
    verificationCode: ''
  });

  const [loading, setLoading] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 6;
  };

  const validateNickname = (nickname: string): boolean => {
    return nickname.length >= 2 && nickname.length <= 20;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const sanitizedValue = value.replace(/[^\w\s@.-]/gi, '');
    
    setFormData(prev => ({
      ...prev,
      [name]: sanitizedValue
    }));

    setErrors(prev => ({
      ...prev,
      [name]: ''
    }));
  };

  const handleSendVerificationCode = async () => {
    if (!validateEmail(formData.email)) {
      setErrors(prev => ({
        ...prev,
        email: 'Please enter a valid email address'
      }));
      return;
    }

    try {
      setLoading(true);
      await authService.sendVerificationCode(formData.email);
      setCountdown(60);
      
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      setRegisterError(error.message || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    
    // Validate all fields
    let hasError = false;
    const newErrors = { ...errors };

    if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
      hasError = true;
    }

    if (!validatePassword(formData.password)) {
      newErrors.password = 'Password must be at least 6 characters';
      hasError = true;
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
      hasError = true;
    }

    if (!validateNickname(formData.nickname)) {
      newErrors.nickname = 'Nickname must be between 2-20 characters';
      hasError = true;
    }

    if (!formData.verificationCode) {
      newErrors.verificationCode = 'Please enter verification code';
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);
      const response = await authService.register(formData);
      if (response.access) {
        window.location.href = '/app';
      }
    } catch (error: any) {
      setRegisterError(error.message || 'Registration failed, please check your information');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-dark-grey-900 mb-2">Register</h3>
            <p className="text-grey-700">Create your account</p>
          </div>

          {registerError && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-xl text-sm">
              {registerError}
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
              <label htmlFor="nickname" className="block text-sm font-medium text-grey-900 mb-1">Nickname*</label>
              <input 
                id="nickname"
                name="nickname"
                type="text"
                value={formData.nickname}
                onChange={handleInputChange}
                placeholder="Enter your nickname"
                className={`w-full px-4 py-3 text-sm rounded-xl border ${errors.nickname ? 'border-red-500' : 'border-grey-300'} focus:outline-none focus:ring-2 focus:ring-purple-blue-500 focus:border-transparent bg-grey-200 text-dark-grey-900`}
              />
              {errors.nickname && (
                <p className="mt-1 text-sm text-red-500">{errors.nickname}</p>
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

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-grey-900 mb-1">Confirm Password*</label>
              <div className="relative">
                <input 
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm your password"
                  className={`w-full px-4 py-3 text-sm rounded-xl border ${errors.confirmPassword ? 'border-red-500' : 'border-grey-300'} focus:outline-none focus:ring-2 focus:ring-purple-blue-500 focus:border-transparent bg-grey-200 text-dark-grey-900`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? (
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
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-500">{errors.confirmPassword}</p>
              )}
            </div>

            <div>
              <label htmlFor="verificationCode" className="block text-sm font-medium text-grey-900 mb-1">Verification Code*</label>
              <div className="flex space-x-2">
                <input 
                  id="verificationCode"
                  name="verificationCode"
                  type="text"
                  value={formData.verificationCode}
                  onChange={handleInputChange}
                  placeholder="Enter verification code"
                  className={`flex-1 px-4 py-3 text-sm rounded-xl border ${errors.verificationCode ? 'border-red-500' : 'border-grey-300'} focus:outline-none focus:ring-2 focus:ring-purple-blue-500 focus:border-transparent bg-grey-200 text-dark-grey-900`}
                />
                <button
                  type="button"
                  onClick={handleSendVerificationCode}
                  disabled={countdown > 0 || loading}
                  className={`px-4 py-3 text-sm font-semibold text-white rounded-xl ${countdown > 0 || loading ? 'bg-grey-400 cursor-not-allowed' : 'bg-purple-blue-500 hover:bg-purple-blue-600'} focus:outline-none focus:ring-4 focus:ring-purple-blue-100`}
                >
                  {countdown > 0 ? `Retry in ${countdown}s` : 'Get Code'}
                </button>
              </div>
              {errors.verificationCode && (
                <p className="mt-1 text-sm text-red-500">{errors.verificationCode}</p>
              )}
            </div>

            <button 
              type="submit"
              disabled={loading}
              className={`w-full py-3 text-sm font-semibold text-white transition duration-300 rounded-xl ${loading ? 'bg-purple-blue-300 cursor-not-allowed' : 'bg-purple-blue-500 hover:bg-purple-blue-600'} focus:outline-none focus:ring-4 focus:ring-purple-blue-100`}
            >
              {loading ? 'Registering...' : 'Register'}
            </button>

            <p className="text-center text-sm text-grey-900">
              Already have an account?{' '}
              <a href="/login" className="font-semibold text-grey-700 hover:text-grey-900">
                Login now
              </a>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register; 