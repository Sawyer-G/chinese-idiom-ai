import * as React from "react"
import { useState, createContext, useContext } from "react"

// 创建 Context
const TabsContext = createContext<{
  value: string;
  onChange: (value: string) => void;
}>({ value: "", onChange: () => {} });

interface TabsProps {
  defaultValue: string
  className?: string
  children: React.ReactNode
}

export function Tabs({ defaultValue, className = "", children }: TabsProps) {
  const [value, setValue] = useState(defaultValue);

  return (
    <TabsContext.Provider value={{ value, onChange: setValue }}>
      <div className={className}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

interface TabsListProps {
  className?: string
  children: React.ReactNode
}

export function TabsList({ className = "", children }: TabsListProps) {
  return (
    <div className={className}>
      {children}
    </div>
  );
}

interface TabsTriggerProps {
  value: string
  children: React.ReactNode
  className?: string
}

export function TabsTrigger({ value, children, className = "" }: TabsTriggerProps) {
  const { value: selectedValue, onChange } = useContext(TabsContext);
  const isSelected = selectedValue === value;

  return (
    <button 
      onClick={() => onChange(value)}
      className={`px-4 py-2 text-sm font-medium transition-colors
        ${isSelected 
          ? 'text-[#2973B2] border-b-2 border-[#2973B2]' 
          : 'text-gray-600 hover:text-gray-900'
        } ${className}`}
    >
      {children}
    </button>
  );
}

interface TabsContentProps {
  value: string
  className?: string
  children: React.ReactNode
}

export function TabsContent({ value, className = "", children }: TabsContentProps) {
  const { value: selectedValue } = useContext(TabsContext);
  
  if (value !== selectedValue) {
    return null;
  }

  return (
    <div className={className}>
      {children}
    </div>
  );
} 