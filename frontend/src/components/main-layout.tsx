import React, { useRef, useEffect, useState } from 'react';
import { IdiomDetail, getDailyIdiom, setLastDailyIdiomTime, recordIdiomView } from '../services/idiomService.ts';
import { IdiomSearchItem, getSearchResultDetail, searchIdioms } from '../services/searchService.ts';
import SearchBox from './SearchBox.tsx';
import UserMenu from './UserMenu.tsx';
import IdiomMindmap from './idiom-mindmap.tsx';
import { useNavigate } from 'react-router-dom';

export const MainLayout = () => {
  const [selectedIdiom, setSelectedIdiom] = useState<IdiomDetail | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFirstSearch, setIsFirstSearch] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [searchInfo, setSearchInfo] = useState<{
    word: string;
    pinyin?: string;
    explanation?: string;
  } | undefined>(undefined);
  const mindmapRef = useRef<{ updateIdiom: (idiom: IdiomDetail) => void }>(null);
  const navigate = useNavigate();
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null);

  // Check login status
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    setIsAuthenticated(!!token && !!user);
    
    if (token && user) {
      console.log('User logged in:', JSON.parse(user));
    } else {
      console.log('User not logged in');
    }
  }, []);

  // Load daily idiom
  useEffect(() => {
    const loadDailyIdiom = async () => {
      try {
        setIsLoading(true);
        const dailyIdiom = await getDailyIdiom();
        if (dailyIdiom) {
          mindmapRef.current?.updateIdiom(dailyIdiom);
          setSelectedIdiom(dailyIdiom);
          setLastDailyIdiomTime(new Date().toISOString());
        } else {
          console.error('Failed to get daily idiom: no data returned');
        }
      } catch (error) {
        console.error('Failed to load daily idiom:', error);
        if (error.response) {
          console.error('Error response:', {
            status: error.response.status,
            data: error.response.data
          });
        }
      } finally {
        setIsLoading(false);
      }
    };

    // Remove login check, let all users see daily idiom
    loadDailyIdiom();
  }, []); // Also remove isAuthenticated from dependencies

  const handleSearch = async (value: string) => {
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('Please login to use the search feature. Would you like to login now?');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }

    try {
      setIsLoading(true);
      setIsGenerating(true);
      setSearchInfo({
        word: value,
        pinyin: undefined,
        explanation: undefined
      });

      const searchResponse = await searchIdioms(value);
      if (searchResponse.data && searchResponse.data.length > 0) {
        // If we have results, select the first one
        await handleIdiomSelect(searchResponse.data[0]);
      }
    } catch (error) {
      console.error('Search failed:', error);
      setIsLoading(false);
      setIsGenerating(false);
      setSearchInfo(undefined);
    }
  };

  const handleIdiomSelect = async (idiom: IdiomSearchItem) => {
    if (!isAuthenticated) {
      const shouldLogin = window.confirm('Please login to use the search feature. Would you like to login now?');
      if (shouldLogin) {
        navigate('/login');
      }
      return;
    }
    
    console.log('开始处理成语选择，完整数据:', idiom);
    
    // 如果有task_id，立即更新状态
    if (idiom.task_id) {
      console.log('设置当前任务ID:', idiom.task_id);
      setCurrentTaskId(idiom.task_id);
    }
    
    // 如果没有task_id，尝试重新搜索获取
    if (!idiom.task_id) {
      console.log('成语数据中缺少task_id，尝试重新搜索:', idiom.word);
      try {
        const searchResponse = await searchIdioms(idiom.word);
        const matchedIdiom = searchResponse.data.find(item => item.word === idiom.word);
        if (matchedIdiom?.task_id) {
          console.log('重新获取到task_id:', matchedIdiom.task_id);
          idiom = matchedIdiom;
        } else {
          console.error('无法获取task_id，搜索失败');
          setIsLoading(false);
          setIsGenerating(false);
          setIsFirstSearch(false);
          setSearchInfo(undefined);
          return;
        }
      } catch (error) {
        console.error('重新搜索获取task_id失败:', error);
        setIsLoading(false);
        setIsGenerating(false);
        setIsFirstSearch(false);
        setSearchInfo(undefined);
        return;
      }
    }

    setIsLoading(true);
    setIsGenerating(true);
    setIsFirstSearch(!idiom.first_searched_at);
    setSearchInfo({
      word: idiom.word,
      pinyin: idiom.pinyin,
      explanation: idiom.explanation
    });
    
    try {
      console.log('开始获取成语详情，使用task_id:', idiom.task_id);
      const detail = await getSearchResultDetail(idiom);
      console.log('获取到成语详情:', detail);
      
      // 确保detail中有task_id
      if (!detail.task_id && idiom.task_id) {
        detail.task_id = idiom.task_id;
      }
      
      // 更新currentTaskId
      if (detail.task_id) {
        setCurrentTaskId(detail.task_id);
      }
      
      await handleIdiomDetailUpdate(detail);
    } catch (error) {
      console.error('获取成语详情失败:', error);
      setIsLoading(false);
      setIsGenerating(false);
      setIsFirstSearch(false);
      setSearchInfo(undefined);
      
      // 重置currentTaskId
      setCurrentTaskId(null);
    }
  };

  const handleIdiomDetailUpdate = async (detail: IdiomDetail) => {
    if (!isAuthenticated) {
      return;
    }
    
    console.log('收到成语详情更新:', detail);
    
    // 检查是否是用户取消
    if (detail.cancelled) {
      console.log(`任务已被用户取消: ${detail.word}`);
      // 不显示错误，直接重置状态
      setIsLoading(false);
      setIsGenerating(false);
      setIsFirstSearch(false);
      setSearchInfo(undefined);
      return;
    }
    
    if (detail.error) {
      // 检查错误是否与取消相关
      if (detail.error.includes('取消') || 
          detail.error.includes('cancel') || 
          detail.error.toLowerCase().includes('cancelled')) {
        console.log(`检测到取消相关错误: ${detail.error}`);
        setIsLoading(false);
        setIsGenerating(false);
        setIsFirstSearch(false);
        setSearchInfo(undefined);
        return;
      }
      
      console.error('成语详情包含错误:', detail.error);
      setIsLoading(false);
      setIsGenerating(false);
      setIsFirstSearch(false);
      setSearchInfo(undefined);
      return;
    }
    
    console.log('更新成语详情到UI...');
    
    // 确保更新task_id
    const updatedDetail: IdiomDetail = {
      ...detail,
      task_id: detail.task_id || currentTaskId || undefined
    };
    
    // 如果有task_id，更新currentTaskId
    if (updatedDetail.task_id) {
      setCurrentTaskId(updatedDetail.task_id);
    }
    
    console.log('更新后的成语详情(包含task_id):', updatedDetail);
    
    setSelectedIdiom(updatedDetail);
    mindmapRef.current?.updateIdiom(updatedDetail);
    
    // 等待画布更新完成后记录查看次数
    setTimeout(async () => {
      try {
        if (updatedDetail.word && updatedDetail.task_id) {
          const recordResponse = await recordIdiomView(updatedDetail.word, updatedDetail.task_id);
          // 更新剩余搜索次数和订阅状态
          if (recordResponse) {
            updatedDetail.remaining_searches = recordResponse.remaining_searches;
            updatedDetail.has_subscription = recordResponse.has_subscription;
            setSelectedIdiom({ ...updatedDetail });
          }
        }
      } catch (error) {
        console.error('记录查看次数失败:', error);
        if (error.response?.status === 403) {
          setSelectedIdiom({
            ...updatedDetail,
            error: 'Today\'s free usage limit has been reached, please subscribe to continue using'
          });
        }
      } finally {
        console.log('重置加载状态...');
        setIsLoading(false);
        setIsGenerating(false);
        setIsFirstSearch(false);
        setSearchInfo(undefined);
      }
    }, 500);
  };

  const handleCancelSearch = () => {
    if (!isAuthenticated) {
      return;
    }
    
    console.log('主布局取消搜索，当前selectedIdiom:', selectedIdiom);
    
    setIsLoading(false);
    setIsGenerating(false);
    setIsFirstSearch(false);
    setSearchInfo(undefined);
    
    // 确保清除selectedIdiom，但保留最后一次成功的成语数据
    if (selectedIdiom?.task_id) {
      console.log('清除当前任务ID:', selectedIdiom.task_id);
      // 使用undefined，确保类型一致性
      setSelectedIdiom(prev => {
        if (!prev) return undefined;
        
        const updated = {...prev, task_id: undefined};
        console.log('更新后的selectedIdiom:', updated);
        return updated;
      });
    } else {
      console.log('没有任务ID需要清除');
    }
    
    // 重置currentTaskId
    setCurrentTaskId(null);
  };

  // 添加重试机制获取任务状态
  const fetchTaskStatus = async (taskId: string, maxRetries = 5, retryDelay = 1000) => {
    let retries = 0;
    
    const tryFetch = async (): Promise<any> => {
      try {
        const response = await fetch(`/api/idioms/generation-progress/${taskId}/`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        // 如果找不到任务，但还有重试次数，则重试
        if (data.status === 'not_found' && retries < maxRetries) {
          retries++;
          console.log(`Task not found, retrying (${retries}/${maxRetries})...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
          return tryFetch();
        }
        
        return data;
      } catch (error) {
        if (retries < maxRetries) {
          retries++;
          console.log(`Error fetching task status, retrying (${retries}/${maxRetries})...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
          return tryFetch();
        }
        throw error;
      }
    };
    
    return tryFetch();
  };

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* User menu */}
      <div className="absolute top-4 right-4 z-50">
        <UserMenu />
      </div>

      {/* Mindmap container */}
      <div className="absolute inset-0">
        <IdiomMindmap 
          ref={mindmapRef}
          initialIdiom={selectedIdiom}
          isLoading={isLoading}
          onCancelSearch={handleCancelSearch}
          isFirstSearch={isFirstSearch}
          searchInfo={searchInfo}
          isAuthenticated={isAuthenticated}
          taskId={currentTaskId || selectedIdiom?.task_id || null}
        />
      </div>
      
      {/* Search box */}
      <SearchBox 
        onSearch={handleSearch} 
        onIdiomSelect={handleIdiomSelect}
        onIdiomDetailUpdate={handleIdiomDetailUpdate}
        placeholder={isAuthenticated ? 
          "Search in English or paste a Chinese chengyu for idioms..." : 
          "Please login to search and view idiom details"}
        isGenerating={isGenerating}
        disabled={!isAuthenticated}
      />
    </div>
  );
}; 