import React, { useEffect, useState, useRef } from 'react';
import authService from '../services/authService.ts';
import LoadingOverlay from './LoadingOverlay.tsx';

const GoogleCallback: React.FC = () => {
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const isProcessing = useRef<boolean>(false);

  useEffect(() => {
    const handleCallback = async () => {
      // Prevent duplicate processing
      if (isProcessing.current) {
        console.log('Already processing, skipping duplicate request');
        return;
      }

      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      
      if (!code) {
        console.error('No authorization code found in URL');
        setError('未收到授权码 / No authorization code received');
        setLoading(false);
        return;
      }
      
      try {
        isProcessing.current = true;
        console.log('Starting Google login process...');
        console.log('Authorization code:', code.substring(0, 10) + '...');
        
        const result = await authService.googleLogin(code);
        console.log('Google login successful:', {
          userId: result.user.id,
          email: result.user.email,
          isVerified: result.user.is_verified
        });

        // Ensure data is saved successfully
        const savedToken = localStorage.getItem('token');
        const savedUser = localStorage.getItem('user');
        
        if (!savedToken || !savedUser) {
          throw new Error('Failed to save login data');
        }

        // Use window.location.href for redirect
        window.location.href = '/';
      } catch (error: any) {
        console.error('Google login failed:', {
          message: error.message,
          response: error.response?.data,
          status: error.response?.status
        });
        
        let errorMessage = '登录失败，请重试 / Login failed, please try again';
        if (error.response?.data?.error === 'invalid_grant') {
          errorMessage = '登录会话已过期，请重新登录 / Login session expired, please login again';
        } else if (error.response?.data?.error && error.response?.data?.details) {
          errorMessage = `${error.response.data.error}: ${error.response.data.details}`;
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        setError(errorMessage);
      } finally {
        setLoading(false);
        isProcessing.current = false;
      }
    };

    handleCallback();
  }, []); // Empty dependency array to ensure it runs only once

  const handleRetry = () => {
    // Clear all states and storage
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    // Redirect to login page
    window.location.href = '/login';
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-red-100 text-red-700 p-4 rounded-lg max-w-lg">
          <p className="font-bold text-lg mb-2">登录错误 / Login Error</p>
          <p className="whitespace-pre-wrap break-words">{error}</p>
          <div className="flex space-x-4 mt-4">
            <button
              onClick={handleRetry}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              返回登录页 / Return to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      {loading && (
        <LoadingOverlay 
          onCancel={handleRetry}
          taskId={null}
          message="正在处理 Google 登录... / Processing Google login..."
        />
      )}
    </div>
  );
};

export default GoogleCallback; 