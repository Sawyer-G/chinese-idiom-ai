import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import subscriptionService from '../services/subscriptionService.ts';
import authService from '../services/authService.ts';
import type { SubscriptionRecord, BillingCycle, SubscriptionDetails } from '../services/subscriptionService.ts';

export default function Subscription() {
  const navigate = useNavigate();
  const [subscriptionHistory, setSubscriptionHistory] = useState<SubscriptionRecord[]>([]);
  const [currentBillingCycle, setCurrentBillingCycle] = useState<BillingCycle | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<SubscriptionDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // 检查用户是否已登录
    if (!authService.isAuthenticated()) {
      navigate('/login', { state: { from: '/subscription' } });
      return;
    }

    const fetchSubscriptionData = async () => {
      try {
        setLoading(true);
        const [history, cycle, subscription] = await Promise.all([
          subscriptionService.getSubscriptionHistory(),
          subscriptionService.getCurrentBillingCycle(),
          subscriptionService.getCurrentSubscription()
        ]);
        
        setSubscriptionHistory(history);
        setCurrentBillingCycle(cycle);
        setCurrentSubscription(subscription);
        setError(null);
      } catch (err) {
        setError('获取订阅信息失败，请稍后重试 / Failed to fetch subscription information. Please try again later.');
        console.error('Failed to fetch subscription:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSubscriptionData();
  }, [navigate]);

  const handleSubscribe = async (plan: 'one_time' | 'recurring') => {
    try {
      // 检查用户是否已登录
      if (!authService.isAuthenticated()) {
        navigate('/login', { state: { from: '/subscription' } });
        return;
      }

      setLoading(true);
      await subscriptionService.createSubscription(plan);
      setError(null);
    } catch (err) {
      setError('订阅失败，请稍后重试 / Subscription failed. Please try again later.');
      console.error('Subscription failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    try {
      setLoading(true);
      await subscriptionService.cancelSubscription();
      // 刷新订阅状态
      const [subscription, history, cycle] = await Promise.all([
        subscriptionService.getCurrentSubscription(),
        subscriptionService.getSubscriptionHistory(),
        subscriptionService.getCurrentBillingCycle()
      ]);
      setCurrentSubscription(subscription);
      setSubscriptionHistory(history);
      setCurrentBillingCycle(cycle);
      setError(null);
    } catch (err) {
      setError('取消订阅失败，请稍后重试 / Failed to cancel subscription. Please try again later.');
      console.error('Failed to cancel subscription:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Top Navigation Bar */}
      <div className="h-16 border-b border-gray-100">
        <div className="mx-auto max-w-7xl h-full px-6 lg:px-8">
          <div className="flex items-center justify-between h-full">
            <div className="text-xl font-bold text-[#2973B2]">
              Chinese Idiom Learning System
            </div>
            <button
              onClick={() => navigate('/app')}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#2973B2] rounded-full hover:bg-[#48A6A7] transition-colors"
            >
              Get Started
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        <div className="mx-auto sm:text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Subscription Plans
          </h2>
          <p className="mt-4 text-base leading-7 text-gray-600 text-center max-w-4xl mx-auto">
            Discover Chinese idioms through our AI-powered learning platform. Featuring interactive mind maps, smart bilingual search, and daily cultural content. Perfect for language learners and culture enthusiasts alike. 
            <span className="block mt-2">
              Explore idioms with detailed AI analysis, character breakdowns, and contemporary usage examples - all enhanced with visual learning tools and personalized progress tracking.
            </span>
          </p>
        </div>

        {/* Subscription Cards */}
        <div className="mx-auto mb-12 grid max-w-2xl grid-cols-1 gap-6 lg:mx-0 lg:max-w-none lg:grid-cols-3">
          {/* Free Plan Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <div>
              <div className="flex items-center justify-between gap-x-4">
                <h3 className="text-xl font-bold tracking-tight text-gray-900">Registered</h3>
                <p className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold leading-5 text-gray-600">
                  Limited Features
                </p>
              </div>
              <p className="mt-4 text-sm leading-6 text-gray-600">
                Start your Chinese idiom learning journey with basic features
              </p>
              <ul className="mt-6 space-y-2 text-sm leading-6 text-gray-600">
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  Daily idiom mind map
                </li>
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  5 times idiom search
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <p className="flex items-baseline gap-x-1">
                <span className="text-4xl font-bold tracking-tight text-gray-900">$0</span>
                <span className="text-sm font-semibold leading-6 text-gray-600">/forever</span>
              </p>
              <button
                className={`mt-6 block w-full rounded-md px-3 py-2 text-center text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  currentSubscription?.currentPlan === 'free' 
                    ? 'bg-green-100 text-green-800 ring-1 ring-green-600'
                    : 'bg-gray-50 text-gray-400'
                }`}
                disabled={true}
              >
                {currentSubscription?.currentPlan === 'free' ? 'Current Plan' : 'Basic Plan'}
              </button>
            </div>
          </div>

          {/* One-time Plan Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-white p-6 ring-1 ring-gray-200">
            <div>
              <div className="flex items-center justify-between gap-x-4">
                <h3 className="text-xl font-bold tracking-tight text-gray-900">One-time</h3>
                <p className="rounded-full bg-[#48A6A7] px-2.5 py-1 text-xs font-semibold leading-5 text-white">
                  Flexible
                </p>
              </div>
              <p className="mt-4 text-sm leading-6 text-gray-600">
                One-time payment, 30-day access. Perfect for short-term learning
              </p>
              <ul className="mt-6 space-y-2 text-sm leading-6 text-gray-600">
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  All registered features
                </li>
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  Unlimited idiom lookups
                </li>
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  AI based idiom analysis
                </li>
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  Email support
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <p className="flex items-baseline gap-x-1">
                <span className="text-4xl font-bold tracking-tight text-gray-900">$12.9</span>
                <span className="text-sm font-semibold leading-6 text-gray-600">/month</span>
              </p>
              <button 
                className={`mt-6 block w-full rounded-md px-3 py-2 text-center text-sm font-semibold shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  currentSubscription?.currentPlan === 'one_time'
                    ? 'bg-green-100 text-green-800 ring-1 ring-green-600'
                    : currentSubscription?.currentPlan === 'recurring'
                    ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                    : 'bg-[#48A6A7] text-white hover:bg-[#3A8A8B] transition-colors'
                }`}
                onClick={() => handleSubscribe('one_time')}
                disabled={loading || currentSubscription?.currentPlan === 'one_time' || currentSubscription?.currentPlan === 'recurring'}
              >
                {loading ? 'Processing...' : 
                  currentSubscription?.currentPlan === 'one_time' ? 'Current Plan' :
                  currentSubscription?.currentPlan === 'recurring' ? '✓ Already on a better plan' :
                  'Subscribe Now'}
              </button>
            </div>
          </div>

          {/* Recurring Plan Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-white p-6 ring-1 ring-gray-200 ring-2 ring-[#2973B2]">
            <div>
              <div className="flex items-center justify-between gap-x-4">
                <h3 className="text-xl font-bold tracking-tight text-gray-900">Recurring</h3>
                <p className="rounded-full bg-[#2973B2] px-2.5 py-1 text-xs font-semibold leading-5 text-white">
                  Best Value
                </p>
              </div>
              <p className="mt-4 text-sm leading-6 text-gray-600">
                Monthly auto-renewal with discounted price
              </p>
              <ul className="mt-6 space-y-2 text-sm leading-6 text-gray-600">
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  All one-time plan features
                </li>
                <li className="flex gap-x-3">
                  <svg className="h-5 w-4 flex-none text-[#2973B2]" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                  Save $3/month
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <p className="flex items-baseline gap-x-1">
                <span className="text-4xl font-bold tracking-tight text-gray-900">$9.9</span>
                <span className="text-sm font-semibold leading-6 text-gray-600">/month</span>
              </p>
              <button 
                className={`mt-6 block w-full rounded-md px-3 py-2 text-center text-sm font-semibold shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  currentSubscription?.currentPlan === 'recurring'
                    ? 'bg-green-100 text-green-800 ring-1 ring-green-600'
                    : 'bg-[#2973B2] text-white hover:bg-[#1E5C8F] transition-colors'
                }`}
                onClick={() => handleSubscribe('recurring')}
                disabled={loading || currentSubscription?.currentPlan === 'recurring'}
              >
                {loading ? 'Processing...' : 
                  currentSubscription?.currentPlan === 'recurring' ? 'Current Plan' : 
                  currentSubscription?.currentPlan === 'one_time' ? 'Upgrade to Yearly' :
                  'Subscribe Now'}
              </button>
            </div>
          </div>
        </div>

        {/* Checkout Container */}
        <div id="checkout-container" className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" style={{ display: 'none' }}>
          <div className="bg-white rounded-lg p-4 w-full max-w-2xl mx-4">
            <div className="relative">
              <button 
                onClick={() => {
                  const container = document.getElementById('checkout-container');
                  if (container) container.style.display = 'none';
                }}
                className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Current Billing Cycle */}
        <div className="mx-auto mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold leading-6 text-gray-900 mb-4">Current Billing Period</h3>
            {error && (
              <div className="text-red-500 mb-4">{error}</div>
            )}
            {currentBillingCycle && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Period Start</span>
                  <span className="mt-1 text-base font-medium text-gray-900">{currentBillingCycle.startDate}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Period End</span>
                  <span className="mt-1 text-base font-medium text-gray-900">{currentBillingCycle.endDate}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Next Billing Date</span>
                  <span className="mt-1 text-base font-medium text-gray-900">{currentBillingCycle.nextBillingDate}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-gray-500">Days Remaining</span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-base font-medium text-gray-900">{currentBillingCycle.remainingDays} days</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-[#2973B2] h-2 rounded-full" 
                        style={{ width: `${currentBillingCycle?.percentRemaining || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {currentSubscription && currentSubscription.currentPlan !== 'free' && (
              <div className="mt-6 flex items-center justify-end">
                <button
                  onClick={handleCancelSubscription}
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
                  disabled={loading}
                >
                  {loading ? (
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <svg className="-ml-0.5 mr-1.5 h-4 w-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                  )}
                  {loading ? 'Processing...' : 'Cancel Subscription'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Subscription History */}
        <div className="mx-auto">
          <h3 className="text-lg font-semibold leading-6 text-gray-900 mb-4">Subscription History</h3>
          <div className="overflow-hidden rounded-xl border border-gray-200">
            <div className="max-h-[400px] overflow-y-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Plan Type
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Start Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      End Date
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {subscriptionHistory.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {record.type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.startDate}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.endDate}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                          record.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {record.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}