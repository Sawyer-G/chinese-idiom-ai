import axios from './axiosConfig.ts';
import { getAuthToken } from './authService.ts';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

interface ContactFormData {
  subject: string;
  message: string;
  email?: string;
}

class SupportService {
  private static instance: SupportService;

  private constructor() {}

  static getInstance(): SupportService {
    if (!SupportService.instance) {
      SupportService.instance = new SupportService();
    }
    return SupportService.instance;
  }

  async sendContactForm(data: ContactFormData): Promise<any> {
    const token = getAuthToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await axios.post(`${API_URL}/support/contact/`, data, { headers });
      return response.data;
    } catch (error) {
      console.error('Error sending contact form:', error);
      throw error;
    }
  }

  async getFAQs(): Promise<any> {
    try {
      const response = await axios.get(`${API_URL}/support/faqs/`);
      return response.data;
    } catch (error) {
      console.error('Error fetching FAQs:', error);
      throw error;
    }
  }
}

export default SupportService.getInstance(); 