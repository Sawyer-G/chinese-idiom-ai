import React, { useState, useRef, useEffect } from "react";
import { LogOut, User, LogIn, ShoppingCart, Mail, HelpCircle, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";
import authService from "../services/authService.ts";
import subscriptionService from "../services/subscriptionService.ts";

interface UserState {
  isAuthenticated: boolean;
  user: {
    name?: string;
    email: string;
    avatar_url?: string;
    display_name?: string;
    is_premium?: boolean;
  } | null;
}

export default function UserMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [userState, setUserState] = useState<UserState>({
    isAuthenticated: false,
    user: null
  });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // 检查用户登录和订阅状态
    const checkAuthStatus = async () => {
      const isAuthenticated = authService.isAuthenticated();
      if (isAuthenticated) {
        try {
          // 获取最新的订阅状态但不保存结果，因为我们已经通过 userData 获取了 is_premium 状态
          await subscriptionService.getCurrentSubscription();
          const userData = authService.getCurrentUser();
          
          setUserState({
            isAuthenticated: true,
            user: {
              email: userData.email,
              name: userData.username,
              avatar_url: userData.avatar_url,
              display_name: userData.display_name,
              is_premium: userData.is_premium
            }
          });
        } catch (error) {
          console.error('Failed to fetch subscription status:', error);
        }
      }
    };

    checkAuthStatus();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogin = () => {
    setIsOpen(false);
    navigate('/login');
  };

  const handleSubscription = () => {
    setIsOpen(false);
    navigate('/subscription');
  };

  const handleSupport = () => {
    setIsOpen(false);
    navigate('/support');
  };

  const handleLogout = () => {
    authService.logout();
    setUserState({
      isAuthenticated: false,
      user: null
    });
    setIsOpen(false);
    navigate('/');
  };

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      <div className={`
        absolute right-0 top-0
        bg-white rounded-2xl
        shadow-lg
        transition-all duration-300 ease-in-out
        ${isOpen ? 'w-48' : 'w-10 h-10'}
        overflow-hidden
      `}>
        {/* Expanded content container */}
        <div className={`
          w-full pt-2 pb-3 pl-3 pr-14
          transition-all duration-300
          ${isOpen ? 'opacity-100 max-h-[500px]' : 'opacity-0 max-h-0'}
        `}>
          {/* User info */}
          <div className="mb-3">
            {userState.isAuthenticated && userState.user ? (
              <>
                <p className="text-sm font-medium text-gray-900">
                  {userState.user.display_name || userState.user.name || 'User'}
                </p>
                <p className="text-xs text-gray-500">{userState.user.email}</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-gray-900">Guest</p>
                <p className="text-xs text-gray-500">Not logged in</p>
              </>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100 -mx-3 mb-2"></div>

          {/* Menu options */}
          <div className="space-y-1">
            {userState.isAuthenticated ? (
              <>
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/');
                  }}
                >
                  <Home className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Home</span>
                </button>
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={handleSubscription}
                >
                  <ShoppingCart className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Subscribe</span>
                </button>
                {userState.user?.is_premium && (
                  <button
                    className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                    onClick={handleSupport}
                  >
                    <Mail className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                    <span>Support</span>
                  </button>
                )}
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Logout</span>
                </button>
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/policy');
                  }}
                >
                  <HelpCircle className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Legal Policies</span>
                </button>
              </>
            ) : (
              <>
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/');
                  }}
                >
                  <Home className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Home</span>
                </button>
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={handleSubscription}
                >
                  <ShoppingCart className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Subscribe</span>
                </button>
                <button
                  className="flex items-center py-2 text-sm text-gray-700 hover:text-[#2973B2] transition-colors w-full group"
                  onClick={handleLogin}
                >
                  <LogIn className="w-4 h-4 mr-2 group-hover:text-[#2973B2]" />
                  <span>Login</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Avatar button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="absolute top-0 right-0 flex items-center justify-center w-10 h-10 rounded-full bg-[#2973B2] text-white hover:bg-[#48A6A7] transition-colors duration-200 z-10 overflow-hidden"
        >
          {userState.isAuthenticated && userState.user ? (
            <User className="w-5 h-5" />
          ) : (
            <User className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
} 