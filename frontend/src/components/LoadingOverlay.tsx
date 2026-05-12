import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, AlertCircle } from 'lucide-react';
import { getRandomTip, RandomTip, getGenerationProgress, cancelGenerationTask, cancelTaskByWord } from '../services/idiomService.ts';
import { cancelSearch } from '../services/searchService.ts';

interface LoadingOverlayProps {
  onCancel: () => void;
  message?: string;
  className?: string;
  isFirstSearch?: boolean;  // Whether it's the first search
  searchWord?: string;      // The idiom being searched
  taskId: string | null;
  error?: string | null;    // Error message
  searchInfo?: {            // Search information
    word: string;
    pinyin?: string;
    explanation?: string;
  };
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ 
  onCancel, 
  message = "Generating detailed idiom information...",
  className = "",
  isFirstSearch = false,
  searchWord = "",
  taskId,
  error: propError = null,
  searchInfo
}) => {
  const [currentTip, setCurrentTip] = useState<RandomTip | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(propError);
  const [progressMessage, setProgressMessage] = useState(message);
  const [internalTaskId, setInternalTaskId] = useState<string | null>(taskId);
  const [lastStatus, setLastStatus] = useState<string | null>(null);

  // Sync internal state when props update
  useEffect(() => {
    if (propError !== undefined) {
      setError(propError);
    }
  }, [propError]);

  // 同步taskId到内部状态
  useEffect(() => {
    console.log('LoadingOverlay接收到新的taskId:', taskId, '，类型:', typeof taskId);
    
    // 修复：检查taskId是否为有效字符串
    if (typeof taskId === 'string' && taskId.trim() !== '') {
      setInternalTaskId(taskId);
    } else {
      console.log('taskId无效或为空，设置internalTaskId为null');
      setInternalTaskId(null);
    }
  }, [taskId]);

  // Get generation progress
  useEffect(() => {
    if (!internalTaskId) {
      // 只在开发环境输出日志
      if (process.env.NODE_ENV === 'development') {
        console.log('没有task_id，不开始轮询');
      }
      return;
    }

    console.log('开始轮询进度，task_id:', internalTaskId);
    let isMounted = true;
    let progressInterval: NodeJS.Timeout;
    let retryCount = 0;
    const MAX_RETRIES = 3;
    let lastProgress = 0; // 记录上一次的进度值

    const POLLING_INTERVAL = 5000; // 5秒

    const updateProgress = async () => {
      try {
        // 添加时间戳防止缓存
        const timestamp = new Date().getTime();
        console.log(`请求进度更新，task_id: ${internalTaskId}, 时间戳: ${timestamp}`);
        
        const result = await getGenerationProgress(internalTaskId, timestamp);
        
        if (!isMounted) return;
        
        // 记录完整的响应
        console.log(`收到进度响应:`, JSON.stringify(result));
        
        // 重置重试计数
        retryCount = 0;
        
        // 记录进度值变化
        const newProgress = result.progress;
        
        // 确保进度值有效
        if (typeof newProgress === 'number' && !isNaN(newProgress)) {
          // 如果进度有变化或状态变化，更新UI
          if (newProgress !== lastProgress || result.status !== lastStatus) {
            console.log(`更新进度: ${lastProgress} -> ${newProgress}, 状态: ${result.status}`);
            setProgress(newProgress);
            lastProgress = newProgress;
            setLastStatus(result.status);
            
            // 根据进度更新消息
            if (newProgress <= 30) {
              setProgressMessage("Analyzing character meanings...");
            } else if (newProgress <= 60) {
              setProgressMessage("Generating story and implications...");
            } else if (newProgress <= 90) {
              setProgressMessage("Creating usage examples...");
            } else {
              setProgressMessage("Finalizing analysis...");
            }
          }
        } else {
          console.warn('收到无效的进度值:', newProgress);
        }
        
        // 如果生成失败，设置错误消息
        if (result.status === 'failed') {
          setError(result.error || '生成失败，请稍后重试 / Generation failed, please try again later');
          clearInterval(progressInterval);
          return;
        }

        // 如果生成超时，设置超时错误
        if (result.status === 'timeout') {
          setError('生成超时，请稍后重试 / Generation timed out, please try again later');
          clearInterval(progressInterval);
          return;
        }
        
        // 如果任务被取消，显示取消消息并停止轮询
        if (result.status === 'cancelled') {
          console.log('任务已被用户取消');
          // 不显示错误，直接关闭加载界面
          clearInterval(progressInterval);
          return;
        }
        
        // 如果生成完成，停止轮询
        if (result.status === 'completed') {
          console.log('生成完成，停止轮询');
          clearInterval(progressInterval);
          return;
        }
      } catch (error) {
        console.error('获取进度更新失败:', error);
        
        // 增加重试计数
        retryCount++;
        
        // 使用指数退避策略
        const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 30000); // 最多等待30秒
        
        console.log(`进度更新失败，将在${retryDelay/1000}秒后重试 (${retryCount}/${MAX_RETRIES})`);
        
        // 如果重试次数超过最大值，显示错误但继续轮询
        if (retryCount > MAX_RETRIES) {
          console.warn(`进度更新失败超过${MAX_RETRIES}次，但将继续轮询`);
          // 不设置错误，继续轮询
          retryCount = MAX_RETRIES; // 保持最大重试次数，避免无限增长
        }
        
        // 使用setTimeout代替立即重试
        setTimeout(updateProgress, retryDelay);
        return; // 退出当前执行
      }
    };

    // 立即执行一次
    updateProgress();

    // 设置轮询间隔
    progressInterval = setInterval(updateProgress, POLLING_INTERVAL);

    // 清理函数
    return () => {
      console.log('清理进度轮询');
      isMounted = false;
      clearInterval(progressInterval);
    };
  }, [internalTaskId, onCancel]);

  useEffect(() => {
    // If there's an error message, stop updating tips
    if (error) return;
    // Otherwise get random tip
    const fetchTip = async () => {
      try {
        const tip = await getRandomTip();
        // Only update tip if there's no error
        if (!error) {
          setCurrentTip(tip);
        }
      } catch (tipError) {
        console.error('Failed to get random tip:', tipError);
      }
    };

    fetchTip();
    const interval = setInterval(fetchTip, 8000);
    return () => clearInterval(interval);
  }, [searchInfo, error]);

  // Handle cancel button click
  const handleCancel = async () => {
    console.log('LoadingOverlay取消按钮被点击，当前taskId:', internalTaskId, '，props taskId:', taskId, '，props:', { message, isFirstSearch, searchWord });
    
    // 使用内部状态的taskId，如果为空则使用props中的taskId
    const effectiveTaskId = internalTaskId || taskId;
    
    let cancelSuccess = false;
    
    if (effectiveTaskId) {
      try {
        // 根据任务ID的格式或来源选择正确的取消函数
        // 如果taskId以"search_"开头，使用cancelSearch，否则使用cancelGenerationTask
        if (effectiveTaskId.startsWith('search_')) {
          console.log('使用cancelSearch取消任务:', effectiveTaskId);
          await cancelSearch(effectiveTaskId);
        } else {
          console.log('使用cancelGenerationTask取消任务:', effectiveTaskId);
          await cancelGenerationTask(effectiveTaskId);
        }
        console.log('取消任务成功:', effectiveTaskId);
        cancelSuccess = true;
      } catch (error) {
        console.error('通过ID取消任务失败:', error);
        // 如果通过ID取消失败，尝试通过成语名称取消
        if (searchWord) {
          console.log('通过ID取消失败，尝试通过成语名称取消:', searchWord);
          try {
            await cancelTaskByWord(searchWord);
            console.log('通过成语名称取消任务成功:', searchWord);
            cancelSuccess = true;
          } catch (wordError) {
            console.error('通过成语名称取消任务也失败:', wordError);
            setError('取消任务失败，请稍后重试 / Failed to cancel task, please try again later');
          }
        } else {
          setError('取消任务失败，请稍后重试 / Failed to cancel task, please try again later');
        }
      }
    } else if (searchWord) {
      // 如果没有taskId但有searchWord，尝试通过成语名称取消任务
      console.log('没有taskId，尝试通过成语名称取消任务:', searchWord);
      try {
        await cancelTaskByWord(searchWord);
        console.log('通过成语名称取消任务成功:', searchWord);
        cancelSuccess = true;
      } catch (error) {
        console.error('通过成语名称取消任务失败，详细错误:', error);
        if (error.response) {
          console.error('服务器响应:', error.response.status, error.response.data);
        }
        setError('取消任务失败，请稍后重试 / Failed to cancel task, please try again later');
      }
    } else {
      console.log('没有taskId和searchWord，无法取消任务，直接调用父组件的onCancel函数');
    }
    
    // 更新UI状态
    if (cancelSuccess) {
      console.log('取消成功，重置状态');
    } else {
      console.log('取消可能失败，但仍继续重置UI');
    }
    
    // Clean up state
    setError(null);
    setProgress(0);
    console.log('调用父组件的onCancel函数');
    onCancel();  // Call parent component's cancel handler
  };

  const getFirstSearchMessage = () => {
    if (!searchWord || !isFirstSearch) return null;
    return (
      <div className="text-center mb-4">
        <p className="text-xl font-bold text-emerald-600 mb-2">
          🎉 No way! You're the first to search for "{searchWord}"
        </p>
        <p className="text-gray-600">
          First-time generation may take longer. Please be patient while we create a unique idiom analysis experience for you!
        </p>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`absolute inset-0 flex items-center justify-center bg-[#F2EFE7]/30 backdrop-blur-sm z-50 ${className}`}
    >
      <div className="bg-white/95 p-8 rounded-xl shadow-xl flex flex-col items-center backdrop-blur-md max-w-lg w-full mx-4">
        {getFirstSearchMessage()}
        
        {/* Error message */}
        {error && (
          <div className="w-full mb-6 p-4 bg-red-50 rounded-lg border border-red-200">
            <div className="flex items-center gap-2 text-red-700 mb-2">
              <AlertCircle className="w-5 h-5" />
              <span className="font-semibold">Error</span>
            </div>
            <p className="text-red-600">{error}</p>
            <p className="text-sm text-red-500 mt-2">
              {error.includes('subscription') || error.includes('免费') ? 
                'Please subscribe to continue using our service' : 
                'Please try again later or try another idiom'
              }
            </p>
          </div>
        )}
        
        {/* Loading animation and progress bar */}
        {!error && (
          <>
            <img 
              src="/blocks-wave.svg" 
              alt="Loading" 
              className="w-16 h-16 mb-6"
              style={{ filter: 'hue-rotate(200deg) saturate(80%)' }}
            />
            
            <p className="text-gray-700 text-lg mb-4 font-medium">{progressMessage}</p>
            
            {/* Progress bar */}
            <div className="w-full bg-gray-200 rounded-full h-2.5 mb-6">
              <motion.div
                className="bg-emerald-600 h-2.5 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            
            {/* Progress percentage */}
            <p className="text-sm text-gray-500 mb-6">{Math.round(progress)}% complete</p>
          </>
        )}

        {/* Random tip - show regardless of error status */}
        {currentTip && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6 p-4 bg-emerald-50 rounded-lg w-full"
          >
            <p className="text-sm text-gray-600">💡 Fun Fact</p>
            <p className="font-medium text-emerald-800 mt-1">
              {currentTip.word}: {currentTip.literal}
            </p>
          </motion.div>
        )}

        <button
          onClick={handleCancel}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#F2EFE7] hover:bg-[#E5E2DA] 
                   text-gray-700 rounded-lg transition-all duration-200 transform hover:scale-105
                   shadow-md hover:shadow-lg active:scale-95"
        >
          <X className="w-5 h-5" />
          <span className="font-medium">Cancel Generation</span>
        </button>
      </div>
    </motion.div>
  );
};

export default LoadingOverlay; 