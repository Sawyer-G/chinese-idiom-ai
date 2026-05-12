import axios from './axiosConfig.ts';
import { getIdiomDetail, type IdiomDetail } from './idiomService.ts';
import { getAuthToken } from './authService.ts';  // 导入获取token的函数
import AuthService from './authService.ts';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// 搜索状态管理
export interface SearchStatus {
  isSearching: boolean;
  lastSearchTime: number | null;
  lastSearchQuery: string;
  error?: string;
}

// 搜索结果项的类型
export interface IdiomSearchItem {
  word: string;
  pinyin: string;
  explanation: string;  // 解释
  example?: string;     // 例句
  source?: string;      // 出处
  similar?: string[];   // 相似成语
  opposite?: string[];  // 反义成语
  categories?: string[]; // 分类标签
  first_searched_at?: string | null;  // 首次搜索时间
  search_count?: number;  // 搜索次数
  task_id?: string;      // 添加 task_id 字段
  relevance?: string;   // 添加相关性说明字段
}

// 记录查看响应的类型
export interface RecordViewResponse {
  status: string;
  remaining_searches: number;
  has_subscription: boolean;
}

// 搜索响应的类型
export interface SearchResponse {
  data: Array<IdiomSearchItem>;
  total: number;
  page: number;
  pageSize: number;
  exact_match_count: number;
  is_first_search: boolean;
  is_english_query: boolean; // 添加是否为英文查询的标志
  remaining_searches: number;
  has_subscription: boolean;
}

// 搜索状态初始化
let searchStatus: SearchStatus = {
  isSearching: false,
  lastSearchTime: null,
  lastSearchQuery: ''
};

export const getSearchStatus = () => searchStatus;

// 获取搜索结果的完整信息
export const getSearchResultDetail = async (searchResult: IdiomSearchItem): Promise<IdiomDetail> => {
  try {
    console.log('Fetching idiom details:', searchResult);
    
    if (!searchResult.task_id) {
      console.error('No task_id found in search result:', searchResult);
      return {
        error: '无法获取成语详情，请重试 / Unable to retrieve idiom details. Please try again.',
        word: searchResult.word
      };
    }

    const token = getAuthToken();
    if (!token) {
      return {
        error: '请先登录后查看完整成语详情 / Please log in to view complete idiom details',
        word: searchResult.word
      };
    }

    // 使用idiomService中的getIdiomDetail函数
    const detail = await getIdiomDetail(searchResult.word, searchResult.task_id);
    
    // 如果响应中包含remaining_searches信息，触发事件
    if (detail.remaining_searches !== undefined) {
      const event = new CustomEvent('searchCountUpdate', {
        detail: {
          remainingSearches: detail.remaining_searches,
          hasSubscription: detail.has_subscription
        }
      });
      window.dispatchEvent(event);
    }

    return detail;

  } catch (error) {
    console.error('Failed to fetch idiom details:', error);
    if (error.response?.status === 403) {
      return {
        error: '今日免费使用次数已达上限，请订阅后继续 / You have reached your daily free usage limit. Please subscribe to continue exploring Chinese idioms.',
        word: searchResult.word
      };
    }
    return {
      error: error instanceof Error ? error.message : 'Failed to retrieve idiom details. Please try again later.',
      word: searchResult.word
    };
  }
};

// 取消搜索任务
export const cancelSearch = async (taskId: string) => {
  if (!taskId) {
    console.error('Cancel search failed: empty taskId');
    throw new Error('Unable to cancel search: missing task identifier');
  }

  console.log('Cancelling search task, taskId:', taskId);
  
  try {
    // 检查taskId格式
    if (!taskId.startsWith('search_')) {
      console.warn('Using cancelSearch to cancel non-search task, should use cancelGenerationTask function');
    }
    
    const response = await axios.post(`${API_BASE_URL}/search/${taskId}/cancel`);
    console.log('Cancel search response:', response.data);
    searchStatus.isSearching = false;
    searchStatus.error = 'Search cancelled';
    return;
  } catch (error) {
    if (error instanceof Error && error.message === 'SEARCH_CANCELLED') {
      throw error;
    }
    console.error('Failed to cancel search:', error);
    // 提供更详细的错误信息
    if (error && typeof error === 'object') {
      const axiosError = error as any;
      if (axiosError.response) {
        console.error('Server error:', axiosError.response.status, axiosError.response.data);
      } else if (axiosError.request) {
        console.error('Network error: No response received from server');
      } else if (axiosError.message) {
        console.error('Request error:', axiosError.message);
      }
    }
    throw new Error('无法取消搜索，请重试 / Unable to cancel search. Please try again.');
  }
};

// 模拟搜索函数
const mockSearch = (): SearchResponse => {
  return {
    data: [],
    total: 0,
    page: 1,
    pageSize: 10,
    exact_match_count: 0,
    is_first_search: true,
    is_english_query: false,
    remaining_searches: 5,
    has_subscription: false
  };
};

// 存储当前进行中的搜索请求
let currentSearchRequest: AbortController | null = null;

// 搜索函数
export const searchIdioms = async (
  query: string, 
  page: number = 1, 
  pageSize: number = 10, 
  type: 'all' | 'word' | 'pinyin' | 'explanation' = 'all'
): Promise<SearchResponse> => {
  try {
    // 更新搜索状态
    searchStatus = {
      isSearching: true,
      lastSearchTime: Date.now(),
      lastSearchQuery: query
    };

    // 如果后端API还未准备好，使用模拟数据
    if (!API_BASE_URL.startsWith('http')) {
      return mockSearch();
    }

    // 如果有正在进行的请求，先取消它
    if (currentSearchRequest) {
      currentSearchRequest.abort();
    }

    // 创建新的 AbortController
    const controller = new AbortController();
    currentSearchRequest = controller;

    // 获取认证token
    let token = getAuthToken();
    if (!token) {
      // 尝试刷新 token
      token = await AuthService.refreshToken();
      if (!token) {
        searchStatus.isSearching = false;
        searchStatus.error = 'Your session has expired. Please log in again.';
        AuthService.logout(); // 登出用户
        throw new Error('Your session has expired. Please log in again.');
      }
    }

    // 调用搜索API
    const response = await axios.post<SearchResponse>(`${API_BASE_URL}/search/`, {
      query,
      page,
      pageSize,
      type
    }, {
      timeout: 90000,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('搜索API响应:', response.data);

    // 清除超时计时器
    if (currentSearchRequest === controller) {
      currentSearchRequest = null;
    }

    // 更新搜索状态
    searchStatus.isSearching = false;
    searchStatus.error = undefined;

    // 在处理响应数据时添加四字成语过滤
    if (response.status === 200 && response.data) {
      if (response.data.data && Array.isArray(response.data.data)) {
        console.log('原始搜索结果数据:', response.data.data);
        
        // 如果是英文查询，不进行四字成语过滤
        if (response.data.is_english_query) {
          return response.data;
        }
        
        // 添加四字成语过滤函数
        const isFourCharacterIdiom = (item: IdiomSearchItem) => {
          // 使用正则表达式匹配四个中文字符
          const chineseCharRegex = /^[\u4e00-\u9fa5]{4}$/;
          return chineseCharRegex.test(item.word);
        };
        
        // 过滤出四字成语
        const exactMatches = response.data.data
          .filter(item => item.word === query && isFourCharacterIdiom(item));
        const suggestedMatches = response.data.data
          .filter(item => item.word !== query && isFourCharacterIdiom(item));
        
        // 处理精确匹配结果
        const processedExactMatches = exactMatches.map(item => {
          const processedItem = { ...item };
          if (!processedItem.task_id) {
            console.error('精确匹配结果缺少task_id:', processedItem);
            return null;
          }
          return processedItem;
        }).filter(item => item !== null);
        
        // 处理联想结果
        const processedSuggestedMatches = suggestedMatches.map(item => {
          return { ...item };
        });
        
        // 合并结果
        const processedData = [...processedExactMatches, ...processedSuggestedMatches];
        
        if (processedData.length === 0) {
          throw new Error('No four-character idioms found matching your query');
        }
        
        const result = {
          ...response.data,
          data: processedData,
          total: processedData.length // 更新总数为过滤后的数量
        };
        console.log('最终返回的搜索结果:', result);
        return result;
      }
      return response.data;
    } else {
      throw new Error('搜索失败，请稍后重试');
    }
  } catch (error: any) {
    // 更新搜索状态为失败
    searchStatus.isSearching = false;

    // 处理token过期情况
    if (error.response?.status === 401) {
      try {
        const newToken = await AuthService.refreshToken();
        if (newToken) {
          // 如果成功刷新了token，重试搜索
          return searchIdioms(query, page, pageSize, type);
        } else {
          searchStatus.error = 'Your session has expired. Please log in again.';
          AuthService.logout(); // 登出用户
          throw new Error('Your session has expired. Please log in again.');
        }
      } catch (refreshError) {
        searchStatus.error = 'Your session has expired. Please log in again.';
        AuthService.logout(); // 登出用户
        throw new Error('Your session has expired. Please log in again.');
      }
    }

    // 处理请求取消或超时
    if (error instanceof DOMException && error.name === 'AbortError') {
      searchStatus.error = 'Search was cancelled or timed out. Please try again.';
      throw new Error('Search was cancelled or timed out. Please try again.');
    }

    if (error instanceof Error) {
      if (error.message === 'SEARCH_CANCELLED') {
        searchStatus.error = 'Search cancelled';
        throw error;
      }
    }
    
    // 处理HTTP错误
    if (error.response) {
      if (error.response.status === 403) {
        searchStatus.error = 'A valid subscription is required to use the search feature';
        throw new Error('403: A valid subscription is required to use the search feature');
      } else if (error.response.status === 503) {
        const errorMessage = error.response.data.error || 'Service temporarily unavailable. Please try again later.';
        searchStatus.error = errorMessage;
        throw new Error(errorMessage);
      }
    }
    
    // 添加对服务器内部错误的特殊处理
    if (error.response && error.response.status === 500) {
        searchStatus.error = '服务器暂时不可用，请稍后再试。';
        console.error('服务器内部错误:', error);
        throw new Error('服务器暂时不可用，请稍后再试。');
    }
    
    // 添加网络错误处理
    if (error.message === 'Network Error' || !error.response) {
        searchStatus.error = '无法连接到服务器，请检查您的网络连接或稍后再试。';
        console.error('网络错误:', error);
        throw new Error('无法连接到服务器，请检查您的网络连接或稍后再试。');
    }
    
    console.error('Error searching for idioms:', error);
    searchStatus.error = 'Search failed. Please try again later.';
    throw new Error('Search failed. Please try again later.');
  } finally {
    // 确保清理请求记录
    if (currentSearchRequest) {
      currentSearchRequest = null;
    }
  }
};

// 添加重置搜索状态的函数
export const resetSearchStatus = () => {
  searchStatus = {
    isSearching: false,
    lastSearchTime: null,
    lastSearchQuery: ''
  };
  if (currentSearchRequest) {
    currentSearchRequest.abort();
    currentSearchRequest = null;
  }
};

// 修改 recordIdiomView 函数中的错误处理
export const recordIdiomView = async (word: string, taskId: string): Promise<RecordViewResponse> => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Please log in to continue.');
    }

    const response = await axios.post<RecordViewResponse>(
      `${API_BASE_URL}/search/record-view/`,
      { word },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-Task-ID': taskId
        }
      }
    );

    return response.data;
  } catch (error: any) {
    if (error?.response) {
      if (error.response.status === 403) {
        throw new Error('You have reached your daily free usage limit. Please subscribe to continue learning Chinese idioms.');
      } else if (error.response.status === 401) {
        throw new Error('Please log in to continue exploring Chinese idioms.');
      } else if (error.response.status === 400) {
        throw new Error('Invalid request. Please try again with a valid Chinese idiom.');
      }
    }
    throw new Error('Unable to record your activity. Please try again later.');
  }
}; 