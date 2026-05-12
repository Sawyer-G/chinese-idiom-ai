import React, { useState } from 'react';
import authService from '../services/authService.ts';

const ForgotPassword: React.FC = () => {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [formData, setFormData] = useState({
    email: '',
    verificationCode: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({
    email: '',
    verificationCode: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [loading, setLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [countdown, setCountdown] = useState(0);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 6;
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
    } catch (error) {
      setResetError('验证码发送失败，请稍后重试 / Failed to send verification code, please try again later');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (!validateEmail(formData.email)) {
      setErrors(prev => ({
        ...prev,
        email: '请输入有效邮箱地址 / Please enter a valid email address'
      }));
      return;
    }

    if (!formData.verificationCode) {
      setErrors(prev => ({
        ...prev,
        verificationCode: '请输入验证码 / Please enter verification code'
      }));
      return;
    }

    try {
      setLoading(true);
      await authService.verifyCode(formData.email, formData.verificationCode);
      setStep('reset');
    } catch (error) {
      setResetError('验证码无效或已过期 / Invalid or expired verification code');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (!validatePassword(formData.newPassword)) {
      setErrors(prev => ({
        ...prev,
        newPassword: '密码至少 6 位 / Password must be at least 6 characters'
      }));
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setErrors(prev => ({
        ...prev,
        confirmPassword: '两次密码不一致 / Passwords do not match'
      }));
      return;
    }

    try {
      setLoading(true);
      await authService.verifyCode(formData.email, formData.verificationCode, 'reset_password');
      
      await authService.resetPassword({
        email: formData.email,
        verificationCode: formData.verificationCode,
        newPassword: formData.newPassword
      });
      
      window.location.href = '/login';
    } catch (error: any) {
      console.error('重置密码错误:', error);
      setResetError(error.message || '重置密码失败，请稍后重试 / Failed to reset password, please try again later');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <form onSubmit={step === 'email' ? handleVerifyEmail : handleResetPassword} className="bg-white rounded-3xl shadow-lg p-8">
          <div className="text-center mb-8">
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-dark-grey-900 mb-2">Forgot Password</h3>
            <p className="text-grey-700">{step === 'email' ? 'Verify your email' : 'Reset your password'}</p>
          </div>

          {resetError && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-xl text-sm">
              {resetError}
            </div>
          )}

          <div className="space-y-5">
            {step === 'email' ? (
              <>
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
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-grey-900 mb-1">New Password*</label>
                  <div className="relative">
                    <input 
                      id="newPassword"
                      name="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      placeholder="Enter new password"
                      className={`w-full px-4 py-3 text-sm rounded-xl border ${errors.newPassword ? 'border-red-500' : 'border-grey-300'} focus:outline-none focus:ring-2 focus:ring-purple-blue-500 focus:border-transparent bg-grey-200 text-dark-grey-900`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                    >
                      {showNewPassword ? (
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
                  {errors.newPassword && (
                    <p className="mt-1 text-sm text-red-500">{errors.newPassword}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-grey-900 mb-1">Confirm New Password*</label>
                  <div className="relative">
                    <input 
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      placeholder="Confirm new password"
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
              </>
            )}

            <button 
              type="submit"
              disabled={loading}
              className={`w-full py-3 text-sm font-semibold text-white transition duration-300 rounded-xl ${loading ? 'bg-purple-blue-300 cursor-not-allowed' : 'bg-purple-blue-500 hover:bg-purple-blue-600'} focus:outline-none focus:ring-4 focus:ring-purple-blue-100`}
            >
              {loading ? 'Processing...' : (step === 'email' ? 'Verify Email' : 'Reset Password')}
            </button>

            <p className="text-center text-sm text-grey-900">
              Remember your password?{' '}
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

export default ForgotPassword; 