import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import subscriptionService from '../services/subscriptionService.ts';

export default function SubscriptionSuccess() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkSubscription = async () => {
      try {
        setLoading(true);
        // Get latest subscription info
        const subscription = await subscriptionService.getCurrentSubscription();
        console.log('Subscription info received:', subscription);
        
        // Relaxed condition check, consider success if subscription exists and is active
        if (!subscription || subscription.status !== 'active') {
          console.log('Subscription status check failed:', subscription);
          setError('订阅更新失败，请联系支持 / Subscription update failed, please contact support');
          return;
        }

        console.log('Subscription status check successful, preparing to redirect');
        // Auto redirect to subscription page after 3 seconds
        setTimeout(() => {
          navigate('/subscription');
        }, 3000);

      } catch (err) {
        console.error('Failed to check subscription:', err);
        setError('获取订阅信息失败，请刷新页面 / Failed to get subscription info, please refresh the page');
      } finally {
        setLoading(false);
      }
    };

    // Add delay to give backend time to process
    setTimeout(checkSubscription, 2000);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full space-y-8 text-center">
        {loading ? (
          <div className="space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2973B2] mx-auto"></div>
            <h2 className="text-xl font-semibold text-gray-900">
              Confirming your subscription status...
            </h2>
          </div>
        ) : error ? (
          <div className="space-y-4">
            <div className="text-red-600 text-xl">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900">
              {error}
            </h2>
            <button
              onClick={() => navigate('/subscription')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-[#2973B2] hover:bg-[#48A6A7] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#2973B2]"
            >
              Return to Subscription Page
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-green-600 text-xl">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-gray-900">
              Subscription Successful!
            </h2>
            <p className="text-gray-600">
              Redirecting to subscription page...
            </p>
          </div>
        )}
      </div>
    </div>
  );
} 