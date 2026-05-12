import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService.ts';

const Support: React.FC = () => {
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    email: ''
  });
  const [errors, setErrors] = useState({
    subject: '',
    message: '',
    email: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // 检查用户是否已登录
    const checkAuth = () => {
      const isAuth = authService.isAuthenticated();
      setIsAuthenticated(isAuth);
      
      if (isAuth) {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          try {
            const userData = JSON.parse(userStr);
            setUserEmail(userData.email || '');
            setFormData(prev => ({
              ...prev,
              email: userData.email || ''
            }));
          } catch (error) {
            console.error('Failed to parse user data:', error);
          }
        }
      }
    };

    checkAuth();
  }, []);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    return emailRegex.test(email);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    setErrors(prev => ({
      ...prev,
      [name]: ''
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // 验证表单
    let hasError = false;
    const newErrors = { subject: '', message: '', email: '' };
    
    if (!formData.subject.trim()) {
      newErrors.subject = '请输入主题 / Please enter a subject';
      hasError = true;
    }
    
    if (!formData.message.trim()) {
      newErrors.message = '请输入消息内容 / Please enter your message';
      hasError = true;
    }
    
    if (!isAuthenticated) {
      if (!formData.email.trim()) {
        newErrors.email = '请输入邮箱地址 / Please enter your email address';
        hasError = true;
      } else if (!validateEmail(formData.email)) {
        newErrors.email = '请输入有效邮箱地址 / Please enter a valid email address';
        hasError = true;
      }
    }
    
    if (hasError) {
      setErrors(newErrors);
      return;
    }
    
    try {
      setLoading(true);
      
      // 调用支持服务发送邮件
      await fetch(`${process.env.REACT_APP_API_URL}/support/contact/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(isAuthenticated ? { 'Authorization': `Bearer ${localStorage.getItem('token')}` } : {})
        },
        body: JSON.stringify({
          subject: formData.subject,
          message: formData.message,
          email: isAuthenticated ? userEmail : formData.email
        })
      }).then(response => {
        if (!response.ok) {
          throw new Error('发送消息失败 / Failed to send message');
        }
        return response.json();
      });
      
      // 显示成功消息
      setSuccess(true);
      
      // 重置表单
      setFormData({
        subject: '',
        message: '',
        email: isAuthenticated ? userEmail : ''
      });
      
    } catch (err) {
      setError('发送消息失败，请稍后重试 / Failed to send your message. Please try again later.');
      console.error('Support form submission error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-md">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900">Contact Support</h2>
          <p className="mt-2 text-sm text-gray-600">
            We're here to help! Fill out the form below and we'll get back to you as soon as possible.
          </p>
        </div>
        
        {success ? (
          <div className="bg-green-50 p-4 rounded-md">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">Message sent successfully</h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>Thank you for contacting us. We'll get back to you as soon as possible.</p>
                </div>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-[#2973B2] hover:bg-[#48A6A7] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2973B2]"
                  >
                    Return to Home
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 p-4 rounded-md">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Error</h3>
                    <div className="mt-2 text-sm text-red-700">
                      <p>{error}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {!isAuthenticated && (
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email Address*</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`mt-1 block w-full px-3 py-2 border ${errors.email ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-[#2973B2] focus:border-[#2973B2]`}
                  placeholder="your@email.com"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                )}
              </div>
            )}
            
            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-gray-700">Subject*</label>
              <input
                id="subject"
                name="subject"
                type="text"
                value={formData.subject}
                onChange={handleInputChange}
                className={`mt-1 block w-full px-3 py-2 border ${errors.subject ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-[#2973B2] focus:border-[#2973B2]`}
                placeholder="What is your inquiry about?"
              />
              {errors.subject && (
                <p className="mt-1 text-sm text-red-600">{errors.subject}</p>
              )}
            </div>
            
            <div>
              <label htmlFor="message" className="block text-sm font-medium text-gray-700">Message*</label>
              <textarea
                id="message"
                name="message"
                rows={5}
                value={formData.message}
                onChange={handleInputChange}
                className={`mt-1 block w-full px-3 py-2 border ${errors.message ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm focus:outline-none focus:ring-[#2973B2] focus:border-[#2973B2]`}
                placeholder="Please describe your issue or question in detail..."
              />
              {errors.message && (
                <p className="mt-1 text-sm text-red-600">{errors.message}</p>
              )}
            </div>
            
            <div>
              <button
                type="submit"
                disabled={loading}
                className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#2973B2] hover:bg-[#48A6A7]'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2973B2]`}
              >
                {loading ? 'Sending...' : 'Send Message'}
              </button>
              
              <button
                type="button"
                onClick={() => navigate('/app')}
                className="w-full mt-3 flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2973B2]"
              >
                Back to Home
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default Support; 