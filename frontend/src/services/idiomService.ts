import axios from './axiosConfig.ts';
import { getAuthToken } from './authService.ts';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const DEBUG = process.env.NODE_ENV === 'development';

export interface IdiomCharacter {
  char: string;
  pinyin: string;
  meaning: string;
}

export interface StoryContent {
  id: string;
  content: string;
}

export interface MoralContent {
  id: string;
  content: string;
}

export interface UsageContent {
  id: string;  // 格式为 "usage-1", "usage-2" 等
  content: string;
  example: string;
}

export interface SectionComment {
  literal: string;
  story: string;
  moral: string;
}

export interface IdiomDetail {
  task_id?: string;
  word?: string;
  characters?: {
    char: string;
    pinyin: string;
    meaning: string;
  }[];
  story?: {
    id: string;
    content: string;
  }[];
  moral?: {
    id: string;
    content: string;
  }[];
  usage?: UsageContent[];  // 每次返回3条随机的usage数据
  comments?: {
    literal: string;
    story: string;
    moral: string;
  };
  error?: string;
  remaining_searches?: number;  // 添加剩余搜索次数
  has_subscription?: boolean;   // 添加是否有订阅标志
  cancelled?: boolean;
}

export interface RandomTip {
  word: string;
  literal: string;
}

export interface ExistsCheckResult {
  exists: boolean;
  is_first_search: boolean;
}

export interface GenerationProgress {
  status: 'in_progress' | 'completed' | 'failed' | 'timeout' | 'cancelled';
  progress: number;
  error?: string;
  message?: string;
}

// 添加新的接口
export interface RecordViewResponse {
  status: string;
  remaining_searches: number;
  has_subscription: boolean;
}

interface DailyIdiomData {
  word: string;
  pinyin: string;
  explanation: string;
  english_explanation?: string;
  characters?: IdiomCharacter[];
  story?: StoryContent[];
  moral?: MoralContent[];
  usage?: UsageContent[];
  comments?: SectionComment;
}

// 模拟数据1：守株待兔
const mockData1: IdiomDetail = {
  word: '守株待兔',
  characters: [
    {
      char: "守",
      pinyin: "shǒu",
      meaning: "guard, keep watch",
    },
    {
      char: "株",
      pinyin: "zhū",
      meaning: "tree stump or a piece of wood",
    },
    {
      char: "待",
      pinyin: "dài",
      meaning: "to wait for",
    },
    {
      char: "兔",
      pinyin: "tù",
      meaning: "rabbit",
    },
  ],
  story: [
    {
      id: "story-content-1",
      content: "According to the tale, there was a farmer in the state of Song (宋国) who one day saw a rabbit running through his field. The rabbit accidentally crashed into a tree stump, broke its neck, and died. The farmer was thrilled with his unexpected good fortune. Believing that he could obtain more rabbits the same way, he abandoned his farming work and sat by the stump, waiting for another rabbit to come along and meet the same fate.",
    }
  ],
  moral: [
    {
      id: "moral-point-1",
      content: "Relying on luck or hoping for easy success without effort is foolish",
    },
    {
      id: "moral-point-2",
      content: "Represent someone who passively waits for success rather than taking initiative",
    }
  ],
  usage: [
    {
      id: "usage-point-1",
      content: "Describing inaction due to reliance on past success",
      example: "Don't always think you can wait for success to come to you（=守株待兔）：success requires proactive effort and creativity.",
    },
    {
      id: "usage-point-2",
      content: "Criticizing a lack of initiative",
      example: "If you just wait for opportunities without taking action, you are behaving like someone waiting by a stump for a rabbit（=守株待兔）reativity.",
    },
    {
      id: "usage-point-3",
      content: "Warning against outdated strategies",
      example: "The market changes rapidly; if a business continues using old methods, it's akin to waiting by a stump for a rabbit（= 守株待兔）.",
    }
  ],
  comments: {
    literal: "to guard the tree stump and wait for a rabbit",
    story: "farmer is not a clever guy",
    moral: "Don't be the farmer"
  }
};

// 模拟数据2：画蛇添足
const mockData2: IdiomDetail = {
  word: '画蛇添足',
  characters: [
    {
      char: "画",
      pinyin: "huà",
      meaning: "to draw, to paint",
    },
    {
      char: "蛇",
      pinyin: "shé",
      meaning: "snake",
    },
    {
      char: "添",
      pinyin: "tiān",
      meaning: "to add, to append",
    },
    {
      char: "足",
      pinyin: "zú",
      meaning: "foot, feet",
    },
  ],
  story: [
    {
      id: "story-content-1",
      content: "During the Spring and Autumn Period, there was a competition where people had to draw snakes. The first person to finish would win a prize of wine. One contestant finished first, but seeing that others were still drawing, he decided to add feet to his snake. While he was adding the feet, another person finished their snake and claimed the prize. Someone commented, 'Don't you know that snakes don't have feet? By adding feet, you've made it not a snake anymore!'",
    }
  ],
  moral: [
    {
      id: "moral-point-1",
      content: "Doing unnecessary things can ruin the original work",
    },
    {
      id: "moral-point-2",
      content: "Sometimes less is more - adding superfluous elements can detract from the essence",
    }
  ],
  usage: [
    {
      id: "usage-point-1",
      content: "Describing unnecessary additions to something complete",
      example: "The essay was perfect as it was, but adding those extra paragraphs was just 画蛇添足 (drawing legs on a snake) - it made the writing less focused.",
    },
    {
      id: "usage-point-2",
      content: "Warning against overcomplicating things",
      example: "The simple design was elegant, adding more features would be 画蛇添足 (like drawing legs on a snake) and might confuse users.",
    },
    {
      id: "usage-point-3",
      content: "Criticizing redundant actions",
      example: "The explanation was already clear, any further clarification would be 画蛇添足 (drawing legs on a snake) - unnecessary and potentially confusing.",
    }
  ],
  comments: {
    literal: "drawing legs on a snake",
    story: "greed and unnecessary actions lead to failure",
    moral: "keep things simple and appropriate"
  }
};

// 每日一词模拟数据池
const dailyIdiomPool: IdiomDetail[] = [mockData1, mockData2];

// 存储当前进行中的请求
let currentRequest: { [key: string]: AbortController } = {};

// 添加重试函数
const retryWithDelay = async <T>(
  fn: () => Promise<T>,
  retries: number = 3,
  delay: number = 1000
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 1) throw error;
    await new Promise(resolve => setTimeout(resolve, delay));
    return retryWithDelay(fn, retries - 1, delay);
  }
};

// 获取每日成语
export const getDailyIdiom = async (): Promise<IdiomDetail> => {
  const fetchDaily = async () => {
    try {
      const response = await axios.get<IdiomDetail>(`${API_BASE_URL}/idioms/daily/`);
      if (!response.data) {
        throw new Error('No data returned');
      }
      return response.data;
    } catch (error: any) {
      if (error?.response?.status === 404) {
        // If 404 error, try to create new daily idiom
        const createResponse = await axios.post<{data: IdiomDetail}>(`${API_BASE_URL}/idioms/create_daily_idiom/`);
        if (createResponse.data && createResponse.data.data) {
          return createResponse.data.data;
        }
      }
      throw error; // Throw other types of errors
    }
  };

  try {
    // Use retry mechanism to call API
    return await retryWithDelay(fetchDaily);
  } catch (error: any) {
    console.error('Failed to get daily idiom:', error);
    
    // If all retries failed, return mock data
    const today = new Date().toISOString().split('T')[0];
    const seed = today.split('-').reduce((acc, num) => acc + parseInt(num), 0);
    const index = seed % dailyIdiomPool.length;
    return dailyIdiomPool[index];
  }
};

// 获取上一次展示的每日成语时间
export const getLastDailyIdiomTime = (): string | null => {
  return localStorage.getItem('lastDailyIdiomTime');
};

// 设置上一次展示的每日成语时间
export const setLastDailyIdiomTime = (time: string) => {
  localStorage.setItem('lastDailyIdiomTime', time);
};

// 检查是否需要更新每日成语
export const shouldUpdateDailyIdiom = (): boolean => {
  const lastTime = getLastDailyIdiomTime();
  if (!lastTime) return true;
  
  const today = new Date().toISOString().split('T')[0];
  const lastDate = new Date(lastTime).toISOString().split('T')[0];
  
  return today !== lastDate;
};

// 分离记录查看次数的函数
export const recordIdiomView = async (word: string, taskId: string): Promise<RecordViewResponse> => {
  const token = getAuthToken();
  if (!token) {
    throw new Error('请先登录');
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
};

// 获取成语详细信息
export const getIdiomDetail = async (word: string, taskId?: string): Promise<IdiomDetail> => {
  try {
    // If there is an ongoing request for the same idiom, cancel it
    if (currentRequest[word]) {
      currentRequest[word].abort();
    }

    // Create new AbortController
    const controller = new AbortController();
    currentRequest[word] = controller;

    // Set timeout to 90 seconds
    const timeoutId = setTimeout(() => {
      controller.abort();
      delete currentRequest[word];
    }, 90000);

    const token = getAuthToken();
    if (!token) {
      return {
        error: '请先登录 / Please log in first',
        word: word,
        task_id: taskId  // 确保返回传入的taskId
      };
    }

    const config = {
      timeout: 90000,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    // 构建URL，如果有taskId则添加到查询参数中
    let url = `${API_BASE_URL}/idioms/${encodeURIComponent(word)}/`;
    if (taskId) {
      url += `?task_id=${encodeURIComponent(taskId)}`;
      console.log(`使用已有的task_id请求成语详情: ${taskId}`);
    }

    // 获取成语详情
    const response = await axios.get<IdiomDetail>(url, config);

    // Clear timeout timer
    clearTimeout(timeoutId);

    // Clear request after completion
    delete currentRequest[word];
    
    if (!response.data) {
      throw new Error('No data returned');
    }

    // 检查是否是取消状态
    if (response.data.cancelled) {
      console.log(`任务已被用户取消: ${word}`);
      return {
        word: word,
        task_id: taskId,
        cancelled: true,
        error: '任务已被用户取消 / Task was cancelled by user'
      };
    }

    // 确保返回数据中包含task_id，即使后端没有返回
    const responseData = { ...response.data };
    if (taskId && !responseData.task_id) {
      console.log(`后端响应中没有task_id，添加传入的task_id: ${taskId}`);
      responseData.task_id = taskId;
    }
    
    return responseData;
  } catch (error: any) {
    // 处理请求取消或超时
    if (error instanceof DOMException && error.name === 'AbortError') {
      return {
        error: '请求已取消或超时，请重试 / Request cancelled or timed out, please retry',
        word: word,
        task_id: taskId  // 确保返回传入的taskId
      };
    }

    console.error('获取成语详情失败:', error);
    
    if (error.response) {
      if (error.response.status === 503) {
        const errorData = error.response.data;
        
        // 检查是否是用户取消导致的错误
        if (errorData.cancelled || 
            (errorData.error && (
              errorData.error.includes('任务已被用户取消') || 
              errorData.error.includes('已取消') || 
              errorData.error.includes('cancelled')
            ))
        ) {
          console.log(`任务已被用户取消: ${word}`);
          return {
            word: word,
            task_id: taskId,
            cancelled: true,
            error: '任务已被用户取消 / Task was cancelled by user'
          };
        }
        
        return {
          error: errorData.error || '服务暂时不可用，请稍后重试 / Service temporarily unavailable, please retry later',
          word: word,
          task_id: taskId,
          ...(errorData.basic_info || {})
        };
      } else if (error.response.status === 403) {
        return {
          error: 'You have reached your daily free usage limit. Please subscribe to continue.',
          word: word,
          task_id: taskId
        };
      } else if (error.response.status === 401) {
        return {
          error: 'Please log in to continue.',
          word: word,
          task_id: taskId
        };
      }
    }
    
    // 处理网络错误
    if (error.message.includes('Network Error')) {
      return {
        error: 'Network connection error. Please check your internet connection.',
        word: word,
        task_id: taskId
      };
    }
    
    return {
      error: 'Failed to get idiom details. Please try again later.',
      word: word,
      task_id: taskId  // 确保返回传入的taskId
    };
  } finally {
    // Ensure request record is cleaned up
    delete currentRequest[word];
  }
};

// 获取相关成语
export const getRelatedIdioms = async (word: string): Promise<string[]> => {
  try {
    const response = await axios.get<string[]>(`${API_BASE_URL}/idioms/${encodeURIComponent(word)}/related`);
    return response.data;
  } catch (error) {
    console.error('获取相关成语失败:', error);
    // 返回模拟数据
    return ['固步自封', '墨守成规', '坐享其成', '安于现状'];
  }
};

// 获取成语分类信息
export const getIdiomCategories = async (word: string): Promise<string[]> => {
  try {
    const response = await axios.get<string[]>(`${API_BASE_URL}/idioms/${encodeURIComponent(word)}/categories`);
    return response.data;
  } catch (error) {
    console.error('获取成语分类失败:', error);
    // 返回模拟数据
    return ['寓言故事', '生活经验', '处世哲学'];
  }
};

/**
 * 获取随机成语提示
 */
export const getRandomTip = async (): Promise<RandomTip> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/random-tip/`);
    return response.data as RandomTip;
  } catch (error) {
    console.error('获取随机提示失败:', error);
    throw error;
  }
};

/**
 * 检查成语是否已存在分析
 * @param word 成语
 */
export const checkIdiomExists = async (word: string): Promise<ExistsCheckResult> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/idioms/check-exists/${encodeURIComponent(word)}/`);
    return response.data as ExistsCheckResult;
  } catch (error) {
    console.error('检查成语是否存在失败:', error);
    throw error;
  }
};

/**
 * 获取成语分析生成进度
 * @param taskId 任务ID
 */
export const getGenerationProgress = async (taskId: string, timestamp?: number): Promise<GenerationProgress> => {
  try {
    // 添加时间戳参数防止缓存
    const timeParam = timestamp || new Date().getTime();
    
    // 编码taskId，确保特殊字符被正确处理
    const encodedTaskId = encodeURIComponent(taskId);
    
    // 构建URL时添加时间戳
    const url = `${API_BASE_URL}/idioms/generation-progress/${encodedTaskId}/?_t=${timeParam}`;
    
    if (process.env.NODE_ENV === 'development') {
      console.log('请求URL:', url);
    }
    
    const response = await axios.get<GenerationProgress>(url);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('生成进度响应:', response.data);
    }
    
    return response.data;
  } catch (error) {
    console.error('获取生成进度失败:', error);
    
    // 如果是网络错误或服务器错误，返回一个默认的进度信息
    if (axios.isAxiosError(error) && (!error.response || error.response.status >= 500)) {
      console.warn('服务器错误，返回默认进度信息');
      return {
        status: 'in_progress',
        progress: 0,
        message: '正在连接服务器...'
      };
    }
    
    throw error;
  }
};

/**
 * 取消成语分析生成任务
 * @param taskId 任务ID
 */
export const cancelGenerationTask = async (taskId: string): Promise<void> => {
  if (!taskId) {
    console.error('取消任务失败: taskId为空');
    throw new Error('取消任务失败: taskId为空');
  }

  console.log('开始取消生成任务，taskId:', taskId);
  
  try {
    // 检查taskId格式
    if (taskId.startsWith('search_')) {
      console.warn('使用cancelGenerationTask取消search任务，应该使用cancelSearch函数');
    }
    
    const response = await axios.post(`${API_BASE_URL}/idioms/cancel-task/${taskId}/`);
    console.log('取消生成任务响应:', response.data);
  } catch (error) {
    console.error('取消任务失败:', error);
    // 提供更详细的错误信息
    if (error && typeof error === 'object') {
      const axiosError = error as any;
      if (axiosError.response) {
        // 服务器返回了错误状态码
        console.error('服务器错误:', axiosError.response.status, axiosError.response.data);
      } else if (axiosError.request) {
        // 请求已发送但没有收到响应
        console.error('网络错误: 没有收到服务器响应');
      } else if (axiosError.message) {
        // 请求配置出错
        console.error('请求错误:', axiosError.message);
      }
    }
    throw error;
  }
};

/**
 * 通过成语名称取消任务
 * @param word 成语名称
 */
export const cancelTaskByWord = async (word: string): Promise<void> => {
  if (!word) {
    console.error('取消任务失败: 成语名称为空');
    throw new Error('取消任务失败: 成语名称为空');
  }

  console.log('开始通过成语名称取消任务，word:', word);
  
  try {
    // 修正API路径，确保与后端路由匹配
    const response = await axios.post(`${API_BASE_URL}/idioms/cancel-by-word/`, { word });
    console.log('通过成语名称取消任务响应:', response.data);
  } catch (error) {
    console.error('通过成语名称取消任务失败:', error);
    // 提供更详细的错误信息
    if (error && typeof error === 'object') {
      const axiosError = error as any;
      if (axiosError.response) {
        // 服务器返回了错误状态码
        console.error('服务器错误:', axiosError.response.status, axiosError.response.data);
      } else if (axiosError.request) {
        // 请求已发送但没有收到响应
        console.error('网络错误: 没有收到服务器响应');
      } else if (axiosError.message) {
        // 请求配置出错
        console.error('请求错误:', axiosError.message);
      }
    }
    throw error;
  }
}

export const getLandingPageDailyIdiom = async () => {
  try {
    const response = await axios.get<DailyIdiomData>(`${API_BASE_URL}/idioms/daily/`);
    const data = response.data;
    
    return {
      word: data.word,
      pinyin: data.pinyin,
      explanation: data.english_explanation || data.explanation,
      story: data.story?.[0]?.content || '',
      usage: data.usage?.[0] || { content: '', example: '' },
      literal_comment: data.comments?.literal || ''
    };
  } catch (error) {
    console.error('获取每日成语失败:', error);
    return {
      word: '一生一世',
      pinyin: 'yī shēng yī shì',
      explanation: 'A lifetime or "for one\'s entire life"',
      story: 'This idiom originates from ancient Chinese love stories...',
      usage: {
        content: 'Expressing eternal love',
        example: '我会一生一世爱你 (I will love you for my entire life)'
      },
      literal_comment: 'Literally means one life, one generation'
    };
  }
}; 