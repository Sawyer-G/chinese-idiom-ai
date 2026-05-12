import React, { useState, useEffect, useRef } from "react"
import { Handle, Position, useStore } from "reactflow"
import { ClipboardCopy, Check } from 'lucide-react'

interface NodeProps {
  data: {
    content: string | React.ReactNode
  }
  isConnectable: boolean
  id: string
}

// 辅助函数：提取React元素的文本内容
const extractTextContent = (content: React.ReactNode): string => {
  if (content === null || content === undefined) {
    return '';
  }
  
  if (typeof content === 'string') {
    return content;
  }
  
  if (Array.isArray(content)) {
    return content.map(extractTextContent).join(' ');
  }
  
  if (React.isValidElement(content)) {
    const { children } = content.props as { children?: React.ReactNode };
    return extractTextContent(children || '');
  }
  
  return String(content);
};

// 复制按钮组件
const CopyButton = ({ content }: { content: React.ReactNode }) => {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation(); // 防止事件冒泡
    
    const text = extractTextContent(content);
    
    navigator.clipboard.writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(err => {
        console.error('复制失败: ', err);
      });
  };
  
  return (
    <button 
      className="copy-button bg-white/70 rounded-full 
                 text-gray-600 hover:text-gray-900 
                 hover:bg-white/90 focus:outline-none"
      onClick={handleCopy}
      title="复制内容"
    >
      {copied ? (
        <div className="flex items-center gap-1">
          <Check size={20} className="text-green-600" />
          <span className="text-sm text-green-600 mr-1">Copied</span>
        </div>
      ) : (
        <ClipboardCopy size={20} />
      )}
    </button>
  );
};

// 添加一个自定义 Hook 来检查 handle 是否有连接，以判断是否显示handle上的链接点
const useHandleConnections = (nodeId: string) => {
  return useStore((store) => {
    const edges = store.edges || []
    return {
      hasSourceRight: edges.some(e => e.source === nodeId && (!e.sourceHandle || e.sourceHandle === 'source-right')),
      hasSourceBottom: edges.some(e => e.source === nodeId && e.sourceHandle === 'source-bottom'),
      hasTargetLeft: edges.some(e => e.target === nodeId && (!e.targetHandle || e.targetHandle === 'target-left')),
      hasTargetTop: edges.some(e => e.target === nodeId && e.targetHandle === 'target-top'),
    }
  })
}

export function MainTitleNode({ data, isConnectable, id }: NodeProps) {
  const { hasSourceRight } = useHandleConnections(id)
  return (
    <div className="group relative px-8 py-4 bg-[#2973B2] rounded-lg text-white text-3xl font-bold shadow-lg">
      {hasSourceRight && <Handle type="source" position={Position.Right} isConnectable={isConnectable} />}
      {data.content}
      <CopyButton content={data.content} />
    </div>
  )
}

export function SectionTitleNode({ data, isConnectable, id }: NodeProps) {
  const { hasSourceRight, hasSourceBottom, hasTargetLeft, hasTargetTop } = useHandleConnections(id)
  return (
    <div className="group relative inline-flex items-center bg-[#48A6A7] text-white px-6 py-3 text-xl font-semibold rounded-lg shadow-md">
      {hasTargetLeft && <Handle type="target" position={Position.Left} style={{ top: '50%' }} isConnectable={isConnectable} />}
      {hasSourceRight && <Handle type="source" position={Position.Right} id="source-right" style={{ top: '50%' }} isConnectable={isConnectable} />}    
      {hasSourceBottom && <Handle id="source-bottom" type="source" position={Position.Bottom} style={{ left: '50%' }} isConnectable={isConnectable} />}
      {hasTargetTop && <Handle id="target-top" type="target" position={Position.Top} style={{ left: '50%' }} isConnectable={isConnectable} />}
      {data.content}
      <CopyButton content={data.content} />
    </div>
  )
}

export function ContentNode({ data, isConnectable, id }: NodeProps) {
  const { hasSourceRight, hasTargetLeft, hasTargetTop } = useHandleConnections(id)
  // 检测是否是story节点
  const isStoryNode = id.startsWith('story-content')
  
  // 添加状态跟踪内容是否可滚动
  const [hasOverflow, setHasOverflow] = useState(false);
  // 引用内容容器
  const contentRef = useRef<HTMLDivElement>(null);
  
  // 检测内容是否超出可视区域
  useEffect(() => {
    if (isStoryNode && contentRef.current) {
      const checkOverflow = () => {
        const hasScrollableContent = 
          contentRef.current && 
          contentRef.current.scrollHeight > contentRef.current.clientHeight;
        setHasOverflow(!!hasScrollableContent);
      };
      
      // 初始检查
      checkOverflow();
      
      // 当内容可能变化时重新检查
      const resizeObserver = new ResizeObserver(checkOverflow);
      resizeObserver.observe(contentRef.current);
      
      return () => {
        if (contentRef.current) {
          // eslint-disable-next-line 
          resizeObserver.unobserve(contentRef.current);
        }
      };
    }
  }, [isStoryNode, data.content]);
  
  // 添加滚动事件处理函数
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    // 阻止事件冒泡，防止ReactFlow捕获滚动事件
    e.stopPropagation();
  }
  
  return (
    <div className={`group relative flex items-center min-w-[400px] max-w-[600px] bg-[#9ACBD0] bg-opacity-80 border border-[#7BA7AC] px-6 py-4 rounded-lg shadow-sm ${
      isStoryNode ? 'story-node relative' : ''
    }`}>
      {hasTargetLeft && <Handle type="target" position={Position.Left} style={{ top: '50%' }} isConnectable={isConnectable} />}
      {hasSourceRight && <Handle type="source" position={Position.Right} style={{ top: '50%' }} isConnectable={isConnectable} />}
      {hasTargetTop && <Handle id="target-top" type="target" position={Position.Top} style={{ left: '80%' }} isConnectable={isConnectable} />}
      <div 
        ref={contentRef}
        className={`flex-1 text-xl text-gray-700 font-medium space-y-2 ${
          isStoryNode ? 'max-h-[200px] overflow-y-auto pr-2 story-content' : ''
        }`}
        onScroll={isStoryNode ? handleScroll : undefined}
        onClick={isStoryNode ? (e) => e.stopPropagation() : undefined}
      >
        {data.content}
      </div>
      
      <CopyButton content={data.content} />
      
      {/* 添加渐变遮罩和指示器，只检查是否为故事节点和是否有溢出内容 */}
      {isStoryNode && hasOverflow && (
        <>
          <div className="story-content-mask" />
          <div className="scroll-indicator">↓</div>
        </>
      )}
    </div>
  )
}

export function CommentNode({ data, isConnectable, id }: NodeProps) {
  const { hasSourceBottom, hasTargetLeft, hasTargetTop } = useHandleConnections(id)
  return (
    <div className="group relative flex items-center min-w-[300px] max-w-[500px] bg-[#F3F4F6] border-2 border-dashed border-gray-300 px-5 py-3 rounded-lg shadow-sm">
      {hasTargetLeft && <Handle type="target" position={Position.Left} style={{ top: '50%' }} isConnectable={isConnectable} />}
      {hasSourceBottom && <Handle id="source-bottom" type="source" position={Position.Bottom} style={{ left: '50%' }} isConnectable={isConnectable} />}
      {hasTargetTop && <Handle id="target-top" type="target" position={Position.Top} style={{ left: '50%' }} isConnectable={isConnectable} />}
      <div className="flex-1 text-xl text-gray-500 italic">{data.content}</div>
      <CopyButton content={data.content} />
    </div>
  )
}

export function ExampleNode({ data, isConnectable, id }: NodeProps) {
  const { hasSourceRight, hasTargetLeft } = useHandleConnections(id)
  return (
    <div className="group relative flex items-center min-w-[400px] max-w-[600px] bg-[#FFE4B5] bg-opacity-90 border border-[#DEB887] px-6 py-4 rounded-lg shadow-sm">
      {hasTargetLeft && <Handle type="target" position={Position.Left} style={{ top: '50%' }} isConnectable={isConnectable} />}
      {hasSourceRight && <Handle type="source" position={Position.Right} style={{ top: '50%' }} isConnectable={isConnectable} />}
      <div className="flex-1 text-xl text-gray-700 font-medium space-y-2">{data.content}</div>
      <CopyButton content={data.content} />
    </div>
  )
}



