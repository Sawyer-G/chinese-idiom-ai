import React, { type FC } from "react"
import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, Loader2 } from "lucide-react"
import { searchIdioms, type IdiomSearchItem } from "../services/searchService.ts"
import { type IdiomDetail } from "../services/idiomService.ts"
import authService from "../services/authService.ts"
import { useNavigate } from "react-router-dom"

export interface SearchBoxProps {
  onSearch: (value: string) => void;
  onIdiomSelect: (idiom: IdiomSearchItem) => void;
  onIdiomDetailUpdate: (detail: IdiomDetail) => void;
  placeholder: string;
  isGenerating: boolean;
  disabled?: boolean;
}

// 从localStorage获取搜索历史
const getStoredHistory = (): string[] => {
  const stored = localStorage.getItem('searchHistory');
  return stored ? JSON.parse(stored) : [];
};

// 保存搜索历史到localStorage
const saveHistory = (history: string[]) => {
  localStorage.setItem('searchHistory', JSON.stringify(history));
};

// 加载动画组件
const LoadingSpinner = () => (
  <motion.div 
    className="flex flex-col items-center justify-center py-8"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2 }}
  >
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      className="mb-4"
    >
      <Loader2 className="w-8 h-8 text-blue-500" />
    </motion.div>
    <motion.p
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="text-gray-500 text-sm"
    >
      Searching for matching Chinese idioms...
    </motion.p>
  </motion.div>
);

// 定义后端返回的搜索结果项的类型
// interface SearchResultItem {
//   word: string;
//   pinyin: string;
//   explanation: string;
//   example?: string;
// }

const SearchBox: FC<SearchBoxProps> = ({ 
  onSearch, 
  onIdiomSelect,
  placeholder = 'Search for Chinese idioms or enter English keywords...',
  onIdiomDetailUpdate,
  isGenerating = false,
  disabled = false
}) => {
  const [searchValue, setSearchValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>(getStoredHistory);
  const [results, setResults] = useState<IdiomSearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remainingSearches, setRemainingSearches] = useState<number | null>(null);
  const [hasSubscription, setHasSubscription] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const isAuthenticated = authService.isAuthenticated();

  // 监听搜索历史变化，保存到localStorage
  useEffect(() => {
    saveHistory(searchHistory);
  }, [searchHistory]);

  // 添加清理效果
  useEffect(() => {
    return () => {
      setError(null);
      setResults([]);
      setIsLoading(false);
    };
  }, []);

  // 修改动画变体配置，控制搜索框位置
  const containerVariants = {
    hidden: { 
      y: 0,
      opacity: 0.9 
    },
    visible: { 
      y: isFocused ? '-60vh' : 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 30,
        mass: 0.8
      }
    }
  };

  const contentVariants = {
    hidden: { 
      opacity: 0,
      height: 0
    },
    visible: { 
      opacity: 1,
      height: 'auto',
      transition: { 
        duration: 0.3,
        ease: "easeOut"
      }
    }
  };

  const resultItemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: {
        duration: 0.2,
        ease: "easeOut"
      }
    }
  };

  const historyItemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { 
      opacity: 1, 
      x: 0,
      transition: {
        duration: 0.2,
        ease: "easeOut"
      }
    }
  };

  const resultsContainerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: {
        duration: 0.2,
        when: "beforeChildren",
        staggerChildren: 0.1
      }
    },
    exit: {
      opacity: 0,
      transition: {
        duration: 0.2
      }
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
        setResults([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSearch = async (value: string) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (value.trim()) {
      setSearchValue(value);
      setIsLoading(true);
      setError(null);
      setResults([]);
      
      try {
        const response = await searchIdioms(value);
        if (response.data && response.data.length > 0) {
          setResults(response.data);
          setRemainingSearches(response.remaining_searches);
          setHasSubscription(response.has_subscription);
          setSearchHistory((prev) => {
            const newHistory = [value, ...prev.filter(item => item !== value)];
            return newHistory.slice(0, 10);
          });
        } else {
          setResults([]);
          setError('未找到匹配成语 / No matching idioms found');
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('403')) {
          if (remainingSearches === 0) {
            setError('今日免费搜索次数已用完，请订阅后继续 / Daily free search limit reached. Subscribe for unlimited searches.');
          } else {
            setError('需要有效订阅才能使用搜索功能 / Valid subscription required to use search feature.');
          }
          navigate('/subscription');
          return;
        }
        if (err instanceof Error && err.message === 'SEARCH_CANCELLED') {
          setResults([]);
          setError(null);
          setIsLoading(false);
          return;
        }
        setError(err instanceof Error ? err.message : '搜索失败，请稍后重试 / Search failed, please try again later');
        setResults([]);
      } finally {
        setIsLoading(false);
      }
      
      if (results.length > 0) {
        onSearch(value);
      }
    }
  };

  const handleHistoryClick = (item: string) => {
    setSearchValue(item);
    handleSearch(item);
  };

  const handleClearHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSearchHistory([]);
  };

  const handleIdiomSelect = async (idiom: IdiomSearchItem) => {
    try {
      if (isLoading) return;

      if (idiom.word) {
        setSearchValue(idiom.word);
        onIdiomSelect(idiom);
        setIsFocused(false);
        setResults([]);
        setError(null);
        
        // 更新搜索历史
        setSearchHistory((prev) => {
          const newHistory = [idiom.word || '', ...prev.filter(item => item !== idiom.word)].filter(Boolean);
          return newHistory.slice(0, 10);
        });
      }
    } catch (error) {
      console.error('Failed to handle idiom selection:', error);
      setError(error instanceof Error ? error.message : '处理成语选择失败 / Failed to handle idiom selection');
    } finally {
      setIsLoading(false);
    }
  };

  // 渲染搜索次数提示
  const renderSearchLimitInfo = () => {
    if (!isAuthenticated) return null;
    
    if (hasSubscription) {
      return (
        <div className="text-sm text-gray-500 px-4 py-2 bg-gray-50">
          <span className="text-green-600">✓</span> Unlimited searches with premium membership
        </div>
      );
    }
    
    if (remainingSearches !== null) {
      return (
        <div className="text-sm px-4 py-2 bg-gray-50">
          <span className="text-gray-600">
            Remaining searches today: {remainingSearches}/5
          </span>
          <button
            onClick={() => navigate('/subscription')}
            className="ml-2 text-blue-600 hover:text-blue-800 underline"
          >
            Upgrade for unlimited searches
          </button>
        </div>
      );
    }
    
    return null;
  };

  return (
    <>
      <AnimatePresence>
        {isFocused && (
          <motion.div
            className="search-backdrop fixed inset-0 bg-black/5 backdrop-blur-[2px] z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>
      
      <div className="fixed inset-x-0 bottom-0 flex flex-col items-center justify-end p-4 sm:p-6 z-50">
        <motion.div
          ref={searchContainerRef}
          className={`w-full max-w-3xl ${
            isFocused ? 'bg-white/95 shadow-lg' : 'bg-white/40'
          } backdrop-blur-sm rounded-lg transition-colors duration-300 ${
            isGenerating ? 'opacity-50 pointer-events-none' : ''
          }`}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {renderSearchLimitInfo()}
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              className={`w-full bg-transparent py-4 pl-12 pr-4 text-gray-900 placeholder-gray-500 outline-none rounded-lg ${
                !isAuthenticated || isGenerating ? 'cursor-not-allowed' : ''
              }`}
              placeholder={
                isGenerating 
                  ? 'Generating idiom details...' 
                  : isAuthenticated 
                    ? placeholder 
                    : 'Login to search...'
              }
              value={searchValue}
              onChange={(e) => !isGenerating && isAuthenticated && setSearchValue(e.target.value)}
              onFocus={(e) => {
                if (!isAuthenticated) {
                  e.target.blur();
                  navigate('/login');
                  return;
                }
                if (!isGenerating) {
                  setIsFocused(true);
                  setIsLoading(false);
                  setError(null);
                  setResults([]);
                }
              }}
              onKeyDown={(e) => {
                if (!isAuthenticated || isGenerating) return;
                if (e.key === 'Enter') {
                  handleSearch(searchValue);
                } else if (e.key === 'Escape') {
                  setIsFocused(false);
                  setResults([]);
                }
              }}
              disabled={isGenerating}
            />
            <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 ${
              isGenerating ? 'text-gray-400' : 'text-gray-400'
            }`} />
          </div>

          {isFocused && isAuthenticated && (
            <motion.div
              variants={contentVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="relative"
            >
              <div className="absolute w-full top-0">
                <div className="max-h-[60vh] overflow-y-auto">
                  {searchHistory.length > 0 && !results.length && !isLoading && !error && (
                    <div className="p-4 border-t border-gray-200 bg-white/95">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="text-sm font-semibold text-gray-500">Recent Searches</h3>
                        <button
                          onClick={handleClearHistory}
                          className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          Clear History
                        </button>
                      </div>
                      <div className="max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                        <ul className="space-y-1">
                          {searchHistory.map((item, index) => (
                            <motion.li
                              key={index}
                              variants={historyItemVariants}
                              initial="hidden"
                              animate="visible"
                              className="py-2 px-4 hover:bg-gray-100 rounded-md cursor-pointer transition-colors duration-150 flex items-center gap-2"
                              onClick={() => handleHistoryClick(item)}
                            >
                              <Search className="text-gray-400" />
                              <span className="text-gray-700">{item}</span>
                            </motion.li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="p-4 border-t border-gray-200 bg-white/95">
                      <div className="text-center text-red-500">{error}</div>
                    </div>
                  )}

                  <AnimatePresence mode="wait">
                    {isLoading ? (
                      <motion.div
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="border-t border-gray-200 bg-white/95"
                      >
                        <LoadingSpinner />
                      </motion.div>
                    ) : results.length > 0 ? (
                      <motion.div
                        key="results"
                        variants={resultsContainerVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="p-4 border-t border-gray-200 bg-white/95"
                      >
                        <div className="mb-3 text-sm text-gray-500">
                          {results.some(item => item.relevance) ? (
                            <span>Showing {results.length} Chinese idiom{results.length > 1 ? 's' : ''} related to your English query</span>
                          ) : (
                            <span>Showing {results.length} Chinese idiom{results.length > 1 ? 's' : ''}</span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {results.map((item) => (
                            <motion.div
                              key={item.word}
                              variants={resultItemVariants}
                              onClick={() => handleIdiomSelect(item)}
                              className="bg-white rounded-lg shadow-md p-4 cursor-pointer hover:shadow-lg transition-shadow duration-200 hover:bg-gray-50"
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="text-2xl font-bold">{item.word}</h3>
                                <span className="text-sm text-gray-500"></span>
                              </div>
                              <p className="text-gray-600 italic mb-2">{item.pinyin}</p>
                              <p className="text-gray-700">{item.explanation}</p>
                              {item.relevance && (
                                <div className="mt-2 text-sm">
                                  <span className="text-blue-600 font-medium">Relevance: </span>
                                  <span className="text-gray-600">{item.relevance}</span>
                                </div>
                              )}
                              {item.example && (
                                <div className="mt-2 text-sm">
                                  <span className="text-gray-600 font-medium">Example: </span>
                                  <span className="text-gray-500">{item.example}</span>
                                </div>
                              )}
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </>
  );
};

export default SearchBox; 