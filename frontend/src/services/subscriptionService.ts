import { initializePaddle, Paddle } from '@paddle/paddle-js';
import axios from 'axios';

// 订阅记录类型定义
export interface SubscriptionRecord {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'expired' | 'cancelled';
  amount: string;
}

// 账单周期类型定义
export type BillingCycle = {
  startDate: string;
  endDate: string;
  nextBillingDate: string;
  remainingDays: number;
  percentRemaining: number;
};

// 订阅详情类型定义
export interface SubscriptionDetails {
  id: string;
  currentPlan: 'free' | 'one_time' | 'recurring';
  autoRenew: boolean;
  status: 'active' | 'expired' | 'cancelled';
}

// 价格接口类型定义
export interface Price {
  id: string;
  unitPrice: number;
  billingPeriod: 'month' | 'year';
  description: string;
}

interface SubscriptionResponse {
  subscription: SubscriptionDetails;
  user: {
    id: string;
    email: string;
    username: string;
    is_verified: boolean;
    avatar_url?: string;
    display_name?: string;
    is_premium: boolean;
  };
}

// 测试数据
// let currentSubscription: SubscriptionDetails | null = {
//   id: '1',
//   currentPlan: 'free',
//   autoRenew: false,
//   status: 'active'
// };

// const subscriptionHistory: SubscriptionRecord[] = [
//   {
//     id: '1',
//     type: 'One-time Payment',
//     startDate: '2024-01-01',
//     endDate: '2024-02-01',
//     status: 'expired',
//     amount: '$12.9'
//   },
//   {
//     id: '2',
//     type: 'Recurring Subscription',
//     startDate: '2024-02-01',
//     endDate: '2024-03-01',
//     status: 'active',
//     amount: '$9.9'
//   }
// ];

class SubscriptionService {
  private static instance: SubscriptionService;
  private paddle: Paddle | null = null;

  private constructor() {
    this.initializePaddle();
  }

  private async initializePaddle() {
    try {
      const paddle = await initializePaddle({
        // environment: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox',
        environment: process.env.NODE_ENV === 'production' ? 'production' : 'production',
        token: process.env.REACT_APP_PADDLE_CLIENT_TOKEN || '',
      });
      
      if (paddle) {
        this.paddle = paddle;
      }
    } catch (error) {
      console.error('Failed to initialize Paddle:', error);
    }
  }

  static getInstance(): SubscriptionService {
    if (!SubscriptionService.instance) {
      SubscriptionService.instance = new SubscriptionService();
    }
    return SubscriptionService.instance;
  }

  // 获取当前用户的订阅详情
  async getCurrentSubscription(): Promise<SubscriptionDetails> {
    try {
      const response = await axios.get<SubscriptionResponse>(`${process.env.REACT_APP_API_URL}/subscription/current/`, {
        headers: this.getAuthHeaders()
      });
      
      if (response.data.user) {
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        const updatedUser = { ...currentUser, ...response.data.user };
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
      
      return response.data.subscription;
    } catch (error) {
      console.error('Error fetching current subscription:', error);
      throw error;
    }
  }

  // 获取当前账单周期信息
  async getCurrentBillingCycle(): Promise<BillingCycle | null> {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL}/subscription/billing-cycle`, {
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) throw new Error('Failed to fetch billing cycle');
      return await response.json();
    } catch (error) {
      console.error('Error fetching billing cycle:', error);
      return null;
    }
  }

  // 获取订阅历史记录
  async getSubscriptionHistory(): Promise<SubscriptionRecord[]> {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL}/subscription/history`, {
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) throw new Error('Failed to fetch subscription history');
      return await response.json();
    } catch (error) {
      console.error('Error fetching subscription history:', error);
      return [];
    }
  }

  // 创建新订阅
  async createSubscription(plan: 'one_time' | 'recurring'): Promise<SubscriptionDetails> {
    if (!this.paddle) {
      throw new Error('Paddle is not initialized');
    }

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const priceId = plan === 'one_time' 
        ? process.env.REACT_APP_PADDLE_PRICE_ONE_TIME
        : process.env.REACT_APP_PADDLE_PRICE_RECURRING;

      if (!priceId) {
        throw new Error('Price ID not found');
      }

      // Open Paddle checkout
      this.paddle.Checkout.open({
        items: [{
          priceId,
          quantity: 1
        }],
        customData: {
          userId: user.id || '',
          plan
        },
        settings: {
          successUrl: `${window.location.origin}/subscription/success`,
          displayMode: 'overlay',
          theme: 'light',
          locale: 'en',
          frameTarget: 'checkout-container',
          frameStyle: 'width: 100%; min-height: 600px; border: none; border-radius: 8px;'
        }
      });

      return {
        id: '',
        currentPlan: plan,
        autoRenew: plan === 'recurring',
        status: 'active'
      };
    } catch (error) {
      console.error('Error creating subscription:', error);
      throw error;
    }
  }

  // 取消订阅
  async cancelSubscription(): Promise<void> {
    if (!this.paddle) {
      throw new Error('Paddle is not initialized');
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL}/subscription/cancel/`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to cancel subscription');
      }
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      throw error;
    }
  }

  // 更新自动续费设置
  async updateAutoRenew(autoRenew: boolean): Promise<void> {
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/subscription/auto-renew`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ autoRenew }),
      });

      if (!response.ok) {
        throw new Error('Failed to update auto-renew setting');
      }
    } catch (error) {
      console.error('Error updating auto-renew:', error);
      throw error;
    }
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }
}

export default SubscriptionService.getInstance(); 