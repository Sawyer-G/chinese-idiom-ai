"use client"

import React, { useCallback, useImperativeHandle, forwardRef, useEffect, useState, useRef } from 'react'
import ReactFlow, { 
  Background, 
  MarkerType, 
  type Node, 
  type Edge, 
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  Position,
  getBezierPath,
  EdgeProps
} from "reactflow"
import { MainTitleNode, SectionTitleNode, ContentNode, CommentNode, ExampleNode } from "./custom-nodes.tsx"
import "reactflow/dist/style.css"
import "../styles/index.css"
import { IdiomDetail } from '../services/idiomService'
import { motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cancelSearch } from '../services/searchService.ts'
import { cancelGenerationTask } from '../services/idiomService.ts'
import LoadingOverlay from './LoadingOverlay.tsx'

// 添加调试模式开关和调试样式
const DEBUG_MODE = false; // 设置为true开启调试模式

// 调试信息组件
const DebugInfo = ({ data, style = {} }: { data: any, style?: React.CSSProperties }) => {
  if (!DEBUG_MODE) return null;
  
  // 计算story和moral section之间的间距
  const storyTitleNode = data?.sectionTitles?.find(t => t.id === 'story-title');
  const moralTitleNode = data?.sectionTitles?.find(t => t.id === 'moral-title');
  const storyToMoralDistance = moralTitleNode && storyTitleNode ? 
    moralTitleNode.posY - storyTitleNode.posY : 'N/A';
  
  // 创建一个简化版的数据对象，只包含我们关心的关键信息
  const simplifiedData = {
    storyNode: data?.storyNodes?.[0] || "未找到story节点",
    storyNodeHeight: data?.storyNodeDetails?.[0]?.layoutHeight || "未设置",
    moralNodes: data?.moralNodes?.length || 0,
    sectionTitles: {
      story: storyTitleNode?.posY || "未找到",
      moral: moralTitleNode?.posY || "未找到",
    },
    distances: {
      storyToMoral: storyToMoralDistance,
    },
    spacing: data?.sectionsSpacing?.find(s => s.currentSection === 'story')
  };
  
  return (
    <div 
      style={{
        position: 'fixed',
        bottom: '10px',
        right: '10px',
        background: 'rgba(0,0,0,0.8)',
        color: 'white',
        padding: '10px',
        borderRadius: '5px',
        zIndex: 9999,
        maxHeight: '80vh',
        overflowY: 'auto',
        maxWidth: '500px',
        fontSize: '12px',
        fontFamily: 'monospace',
        ...style
      }}
    >
      <div className="mb-2 pb-2 border-b border-gray-600">
        <h3 className="text-white font-bold">间距调试</h3>
        <p className="text-green-300">Story → Moral 标题间距: {storyToMoralDistance}px</p>
        <p className="text-yellow-300">Story节点高度(布局): {simplifiedData.storyNodeHeight}px</p>
        <p className="text-blue-300">Story后间距系数: {simplifiedData.spacing?.spacing}</p>
      </div>
      <pre>{JSON.stringify(simplifiedData, null, 2)}</pre>
    </div>
  );
};

// 调试日志函数
const debugLog = (message: string, data?: any) => {
  if (!DEBUG_MODE) return;
  console.log(`%c[DEBUG] ${message}`, 'background: #222; color: #bada55', data || '');
};

// 调试边框函数 - 给节点添加边框以便观察
const debugBorder = (node: Node) => {
  if (!DEBUG_MODE) return {};

  // 根据节点类型和是否隐藏设置不同的边框
  let borderColor = 'rgba(0, 0, 255, 0.5)'; // 默认蓝色
  
  if (node.hidden) {
    borderColor = 'rgba(255, 0, 0, 0.5)'; // 隐藏节点红色边框
  } else if (node.id.startsWith('story-content')) {
    borderColor = 'rgba(0, 255, 0, 0.5)'; // story内容节点绿色边框
  } else if (node.id.startsWith('moral-point')) {
    borderColor = 'rgba(255, 165, 0, 0.5)'; // moral内容节点橙色边框
  }
  
  return {
    border: `2px dashed ${borderColor}`,
    boxSizing: 'border-box' as const,
  };
};

const nodeTypes = {
  mainTitle: MainTitleNode,
  sectionTitle: SectionTitleNode,
  content: ContentNode,
  comment: CommentNode,
  example: ExampleNode,
}

// 创建自定义贝塞尔边缘组件
const CustomBezierEdge: React.FC<EdgeProps> = (props) => {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
    animated,
  } = props;

  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <path
      id={id}
      style={style}
      className={animated ? 'react-flow__edge-path animated' : 'react-flow__edge-path'}
      d={edgePath}
      markerEnd={markerEnd}
    />
  );
};

// 使用自定义边缘组件更新边缘类型定义
const edgeTypes = {
  bezier: CustomBezierEdge
};

// 修改布局相关常量
const HORIZONTAL_SPACING = 400;  // 水平间距
const COMMENT_OFFSET = 700;  // 评论节点偏移
const TITLE_INDENT = 30;  // 标题缩进
const SECTION_SPACING = 60;  // 修改：增加section之间的间距
const NODE_SPACING = 30;  // 修改：增加节点内部间距
// 添加story节点布局高度常量
const STORY_NODE_LAYOUT_HEIGHT = 200; // 与CSS中max-height相同

// 添加字符数据结构
const idiomCharacters = [
  {
    char: "不",
    pinyin: "bù",
    meaning: "not"
  },
  {
    char: "亦",
    pinyin: "yì",
    meaning: "also"
  },
  {
    char: "乐",
    pinyin: "lè",
    meaning: "happy"
  },
  {
    char: "乎",
    pinyin: "hū",
    meaning: "interrogative particle"
  }
];

// 添加故事内容数据结构
const storyContents = [
  {
    id: "story-content-1",
    content: "The idiom '不亦乐乎' (bù yì lè hū) originates from the Confucian classics, specifically 'The Analects of Confucius.' In Book 1, Chapter 1, Confucius discusses the concept of learning and the joy it brings. He states, 'Isn't it a joy to have friends come from afar?' This phrase emphasizes the pleasure derived from learning and sharing knowledge with others. Confucius believed that the pursuit of wisdom and the camaraderie that comes from intellectual exchange are among life's greatest joys. This sentiment reflects a deep appreciation for the process of learning and the bonds formed through mutual understanding and growth."
  }
];

// 添加寓意内容数据结构
const moralContents = [
  {
    id: "moral-point-1",
    content: "Appreciate the joy of learning and intellectual growth."
  },
  {
    id: "moral-point-2",
    content: "Value friendship and the sharing of knowledge."
  }
];

// 添加使用方法数据结构
const usageContents = [
  {
    id: "usage-point-1",
    content: "Expressing joy during a party",
    example: "eg: Everyone was dancing and laughing, having a wonderful time (=不亦乐乎): the atmosphere was truly delightful."
  },
  {
    id: "usage-point-2",
    content: "Describing a busy but satisfying day",
    example: "eg: After a long day at work, helping colleagues and finishing tasks, he felt fulfilled and happy (=不亦乐乎)."
  },
  {
    id: "usage-point-3",
    content: "Indicating enjoyment in learning",
    example: "eg: Studying new skills and making progress every day, she found great pleasure in her studies (=不亦乐乎): learning was truly enjoyable."
  }
];

const initialNodes: Node[] = [
  {
    id: "main",
    type: "mainTitle",
    data: { content: "不亦乐乎" },
    position: { x: 0, y: 0 },
    sourcePosition: Position.Right,
  },
  // Literal Meaning section
  {
    id: "literal-title",
    type: "sectionTitle",
    data: { content: "Literal meaning" },
    position: { x: 0, y: 0 },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  },
  // 使用循环生成字符节点
  ...idiomCharacters.map((char, index) => ({
    id: `literal-char-${index}`,
    type: "content",
    data: {
      content: (
        <div className="flex items-center gap-4">
          <span className="text-xl">{char.char}</span>
          <span className="text-xl">{char.pinyin}</span>
          <span className="text-xl text-gray-600">— {char.meaning}</span>
        </div>
      ),
    },
    position: { x: 0, y: 0 },
    targetPosition: Position.Left,
    sourcePosition: Position.Right,
  })),
  {
    id: "literal-comment",
    type: "comment",
    data: { content: "Isn't it also happy?" },
    position: { x: 0, y: 0 },
    targetPosition: Position.Left,
  },
  // Story Behind section
  {
    id: "story-title",
    type: "sectionTitle",
    data: { content: "Story behind" },
    position: { x: 0, y: 0 },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  },
  // 故事内容节点 - 默认隐藏
  {
    id: "story-content-1",
    type: "content",
    data: { content: storyContents[0].content },
    position: { x: 0, y: 0 },
    hidden: true  // 默认隐藏
  },
  {
    id: "story-comment",
    type: "comment",
    data: { content: "Reflects Confucius's teachings on learning and friendship." },
    position: { x: 0, y: 0 },
    targetPosition: Position.Left,
  },
  // Moral section
  {
    id: "moral-title",
    type: "sectionTitle",
    data: { content: "Moral" },
    position: { x: 0, y: 0 },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  },
  // 寓意内容节点 - 默认隐藏
  {
    id: "moral-point-1",
    type: "content",
    data: { content: moralContents[0].content },
    position: { x: 0, y: 0 },
    hidden: true  // 默认隐藏
  },
  {
    id: "moral-point-2",
    type: "content",
    data: { content: moralContents[1].content },
    position: { x: 0, y: 0 },
    hidden: true  // 默认隐藏
  },
  {
    id: "moral-comment",
    type: "comment",
    data: { content: "Relevant in fostering lifelong learning and meaningful connections." },
    position: { x: 0, y: 0 },
    targetPosition: Position.Left,
  },
  // How to Use section
  {
    id: "usage-title",
    type: "sectionTitle",
    data: { content: "How to use" },
    position: { x: 0, y: 0 },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
  },
  // 使用循环生成usage content节点
  ...usageContents.map((point) => ({
    id: point.id,
    type: "content",
    data: {
      content: (
        <div className="text-xl">
          {point.content}
        </div>
      ),
    },
    position: { x: 0, y: 0 },
    targetPosition: Position.Left,
    sourcePosition: Position.Right,
  })),
  // 使用循环生成usage example节点
  ...usageContents.map((point) => ({
    id: `${point.id}-example`,
    type: "example",
    data: {
      content: (
        <div className="text-xl">
          {point.example}
        </div>
      ),
    },
    position: { x: 0, y: 0 },
    targetPosition: Position.Left,
  })),
]

const initialEdges: Edge[] = [
  // Main title to first section title
  {
    id: "main-to-literal",
    source: "main",
    target: "literal-title",
    type: "bezier",
    animated: true,
    className: "dotted",  // 使用虚线
    markerEnd: { type: MarkerType.Arrow },
  },
  // 连接字符节点到literal-title的边可以使用点线
  ...idiomCharacters.map((_, index) => ({
    id: `literal-title-to-char-${index}`,
    source: "literal-title",
    target: `literal-char-${index}`,
    type: "bezier",
    className: "dotted",  // 使用点线
    markerEnd: { type: MarkerType.Arrow },
  })),
  // 连接每个字符到comment
  ...idiomCharacters.map((_, index) => ({
    id: `literal-char-${index}-to-comment`,
    source: `literal-char-${index}`,
    target: "literal-comment",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  })),
  {
    id: "main-to-story",
    source: "main",
    target: "story-title",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "main-to-moral",
    source: "main",
    target: "moral-title",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "main-to-usage",
    source: "main",
    target: "usage-title",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  
  // Connections between section titles
  {
    id: "literal-to-story",
    source: "literal-title",
    target: "story-title",
    type: "bezier",
    sourceHandle:"source-bottom",
    targetHandle:"target-top",
    animated: true,
    label: "represent",
    className: "edge-label dashed",
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "story-to-moral",
    source: "story-title",
    target: "moral-title",
    type: "bezier",
    sourceHandle:"source-bottom",
    targetHandle:"target-top",
    animated: true,
    label: "represent",
    className: "edge-label dashed",
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "moral-to-usage",
    source: "moral-title",
    target: "usage-title",
    type: "bezier",
    sourceHandle:"source-bottom",
    targetHandle:"target-top",
    animated: true,
    label: "use the moral",
    className: "edge-label dashed",
    markerEnd: { type: MarkerType.Arrow },
  },

  // connections between literal comment and story behind content(conclusion)
  {
    id: "literal-comment-to-story-content",
    source: "literal-comment",
    target: "story-content-1",
    type: "bezier",
    sourceHandle: "source-bottom",
    targetHandle: "target-top",
    animated: true,
    label: "conclusion",
    className: "edge-label dashed",
    markerEnd: { type: MarkerType.Arrow },
  },

  // connections between story behind comment and moral comment(meaning)
  {
    id: "story-comment-to-moral-comment",
    source: "story-comment",
    target: "moral-comment",
    type: "bezier",
    sourceHandle: "source-bottom",
    targetHandle: "target-top",
    animated: true,
    label: "meaning",
    className: "edge-label dashed",
    markerEnd: { type: MarkerType.Arrow },
  },

  // Section titles to content
  {
    id: "literal-title-to-content",
    source: "literal-title",
    target: "literal-content",
    type: "bezier",
    sourceHandle: "source-right",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "story-title-to-content",
    source: "story-title",
    target: "story-content-1",
    type: "bezier",
    sourceHandle: "source-right",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "moral-title-to-content",
    source: "moral-title",
    target: "moral-content",
    type: "bezier",
    sourceHandle: "source-right",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "usage-title-to-content",
    source: "usage-title",
    target: "usage-content",
    type: "bezier",
    sourceHandle: "source-right",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "literal-content-to-comment",
    source: "literal-content",
    target: "literal-comment",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "story-content-to-comment",
    source: "story-content-1",
    target: "story-comment",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "moral-content-to-comment",
    source: "moral-content",
    target: "moral-comment",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  {
    id: "usage-content-to-example",
    source: "usage-content",
    target: "usage-example",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  },
  // 连接moral标题到内容节点
  ...moralContents.map((point) => ({
    id: `moral-title-to-${point.id}`,
    source: "moral-title",
    target: point.id,
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  })),
  
  // 连接moral内容到comment
  ...moralContents.map((point) => ({
    id: `${point.id}-to-comment`,
    source: point.id,
    target: "moral-comment",
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  })),
  
  // 连接usage标题到content节点
  ...usageContents.map((point) => ({
    id: `usage-title-to-${point.id}`,
    source: "usage-title",
    target: point.id,
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  })),
  
  // 连接每个usage content到对应的example
  ...usageContents.map((point) => ({
    id: `${point.id}-to-example`,
    source: point.id,
    target: `${point.id}-example`,
    type: "bezier",
    animated: true,
    markerEnd: { type: MarkerType.Arrow },
  })),
]

interface ErrorOverlayProps {
  onBack: () => void;
  errorMessage: string;
}

const ErrorOverlay: React.FC<ErrorOverlayProps> = ({ onBack, errorMessage }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex items-center justify-center bg-[#F2EFE7]/30 backdrop-blur-sm z-50"
    >
      <div className="bg-white/95 p-8 rounded-xl shadow-xl flex flex-col items-center backdrop-blur-md">
        <div className="w-16 h-16 mb-6 flex items-center justify-center">
          <X className="w-12 h-12 text-red-500" />
        </div>
        <p className="text-gray-700 text-lg mb-4 font-medium text-center">{errorMessage || '抱歉，未能找到相关成语信息'}</p>
        <p className="text-gray-500 text-sm mb-6">Please try searching for other idioms</p>
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-2.5 bg-[#F2EFE7] hover:bg-[#E5E2DA] 
                     text-gray-700 rounded-lg transition-all duration-200 transform hover:scale-105
                     shadow-md hover:shadow-lg active:scale-95"
        >
          <span className="font-medium">Back</span>
        </button>
      </div>
    </motion.div>
  );
};

interface IdiomMindmapProps {
  initialIdiom?: IdiomDetail;
  isLoading?: boolean;
  onCancelSearch?: () => void;
  isFirstSearch?: boolean;
  searchInfo?: {
    word: string;
    pinyin?: string;
    explanation?: string;
  };
  isAuthenticated?: boolean;
  taskId?: string | null;
  onInit?: () => void;
}

const IdiomMindmap = forwardRef<{ updateIdiom: (idiom: IdiomDetail) => void }, IdiomMindmapProps>(
  ({ initialIdiom, isLoading, onCancelSearch, isFirstSearch, searchInfo, isAuthenticated, taskId, onInit }, ref) => {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, , onEdgesChange] = useEdgesState(initialEdges);
    const [isLayoutReady, setIsLayoutReady] = React.useState(false);
    const [currentTaskId, setCurrentTaskId] = React.useState<string | null>(null);
    const [localError, setLocalError] = React.useState<string | null>(null);
    const [isFlowInitialized, setIsFlowInitialized] = useState(false);
    const flowInstance = useRef<any>(null);
    const [debugState, setDebugState] = useState<any>({});

    // 修改layoutNodes的useCallback声明
    const layoutNodes = useCallback(() => {
      // 将calculateSectionCenterY移到内部
      const calculateSectionCenterY = (
        contentNodes: Node[],
        exampleNodes: Node[],
        sectionPrefix: string,
        contentStartY: number,
        lastNodeBottom: number
      ) => {
        if (contentNodes.length === 0) {
          if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
            debugLog(`${sectionPrefix} 无内容节点, 使用contentStartY:`, contentStartY);
          }
          return contentStartY;
        }

        if (contentNodes.length === 1) {
          const contentNode = contentNodes[0];
          const topBoundary = contentNode.position.y;
          const bottomBoundary = topBoundary + getEstimatedHeight(contentNode);
          const centerY = topBoundary + (bottomBoundary - topBoundary) / 2;
          
          if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
            debugLog(`${sectionPrefix} 单节点中心计算:`, {
              nodeId: contentNode.id,
              topBoundary, 
              bottomBoundary,
              centerY
            });
          }
          
          return centerY;
        }

        if (sectionPrefix === 'usage' && exampleNodes.length > 0) {
          const firstExampleNode = exampleNodes[0];
          const lastExampleNode = exampleNodes[exampleNodes.length - 1];
          const topBoundary = firstExampleNode.position.y;
          const bottomBoundary = lastExampleNode.position.y + getEstimatedHeight(lastExampleNode);
          const centerY = topBoundary + (bottomBoundary - topBoundary) / 2;
          
          if (DEBUG_MODE && sectionPrefix === 'usage') {
            debugLog(`${sectionPrefix} 使用section中心计算:`, {
              firstExampleNodeId: firstExampleNode.id,
              lastExampleNodeId: lastExampleNode.id,
              topBoundary, 
              bottomBoundary,
              centerY
            });
          }
          
          return centerY;
        }

        const firstNode = contentNodes[0];
        const lastNode = contentNodes[contentNodes.length - 1];
        const topBoundary = firstNode.position.y;
        const bottomBoundary = lastNode.position.y + getEstimatedHeight(lastNode);
        const centerY = topBoundary + (bottomBoundary - topBoundary) / 2;
        
        if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
          debugLog(`${sectionPrefix} 多节点中心计算:`, {
            firstNodeId: firstNode.id,
            lastNodeId: lastNode.id,
            topBoundary, 
            bottomBoundary,
            centerY
          });
        }
        
        return centerY;
      };

      setNodes((nds) => {
        const mainNode = nds.find(n => n.type === 'mainTitle');
        const titleNodes = nds.filter(n => n.type === 'sectionTitle');
        const contentNodes = nds.filter(n => n.type === 'content');
        const commentNodes = nds.filter(n => n.type === 'comment');
        const exampleNodes = nds.filter(n => n.type === 'example');
        
        // 调试日志 - 记录节点状态
        if (DEBUG_MODE) {
          debugLog('所有节点数量', nds.length);
          debugLog('内容节点数量', contentNodes.length);
          
          // 记录隐藏节点信息
          const hiddenNodes = nds.filter(n => n.hidden);
          debugLog('隐藏节点数量', hiddenNodes.length);
          debugLog('隐藏节点IDs', hiddenNodes.map(n => n.id));
          
          // 记录story和moral节点信息
          const storyNodes = contentNodes.filter(n => n.id.startsWith('story-content'));
          const moralNodes = contentNodes.filter(n => n.id.startsWith('moral-point'));
          
          debugLog('Story节点', storyNodes.map(n => ({ 
            id: n.id, 
            hidden: n.hidden,
            hasContent: !!n.data.content 
          })));
          
          debugLog('Moral节点', moralNodes.map(n => ({ 
            id: n.id, 
            hidden: n.hidden,
            hasContent: !!n.data.content 
          })));
        }
        
        const newNodes = [...nds];
        let currentY = 100;  // 初始Y值

        // 首先计算每个section的内容节点总高度
        const sectionHeights = titleNodes.map(titleNode => {
          const sectionPrefix = titleNode.id.split('-')[0];
          const sectionContentNodes = contentNodes.filter(n => 
            n.id.startsWith(sectionPrefix) && !n.hidden // 添加hidden检查
          );
          let totalHeight = 0;
          
          // 计算内容节点总高度
          sectionContentNodes.forEach((contentNode, index) => {
            // 只有当节点有实际内容时才计算高度
            if (contentNode.data.content) {
              totalHeight += getEstimatedHeight(contentNode);
              // 除了最后一个节点，都需要加上间距
              if (index < sectionContentNodes.length - 1) {
                totalHeight += NODE_SPACING;
              }
            }
          });
          
          // 调试 - 记录每个section的高度计算
          if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
            debugLog(`${sectionPrefix} section 高度:`, {
              sectionPrefix,
              totalHeight,
              contentNodesCount: sectionContentNodes.length,
              contentNodesIds: sectionContentNodes.map(n => n.id),
            });
          }
          
          return totalHeight;
        });

        // 计算所有section的总高度（包括间距）
        const totalSectionsHeight = sectionHeights.reduce((acc, height) => acc + height, 0) 
          + (titleNodes.length - 1) * SECTION_SPACING;

        // 重新计算起始Y位置，使整体垂直居中
        currentY = (window.innerHeight - totalSectionsHeight) / 2;
        if (currentY < 100) currentY = 100; // 确保最小上边距

        // 调试 - 记录section高度和起始位置
        if (DEBUG_MODE) {
          debugLog('Section高度:', {
            sectionHeights,
            totalSectionsHeight,
            startingY: currentY
          });
        }

        // 修改section布局部分
        const sectionLayouts = titleNodes.map((titleNode, sectionIndex) => {
          const sectionPrefix = titleNode.id.split('-')[0];
          const sectionContentNodes = contentNodes.filter(n => 
            n.id.startsWith(sectionPrefix) && 
            !n.hidden && 
            n.data.content
          );
          const sectionCommentNode = commentNodes.find(n => n.id.startsWith(sectionPrefix));
          const sectionExampleNodes = exampleNodes.filter(n => n.id.startsWith(sectionPrefix));
          
          // 调试 - 记录section节点状态
          if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
            debugLog(`${sectionPrefix} section节点:`, {
              titleNode: titleNode.id,
              contentNodesCount: sectionContentNodes.length,
              contentNodes: sectionContentNodes.map(n => ({ 
                id: n.id, 
                hidden: n.hidden,
                height: getEstimatedHeight(n)
              })),
              currentY
            });
          }
          
          let contentStartY = currentY;
          let lastNodeBottom = contentStartY;

          // 特殊处理usage section
          if (sectionPrefix === 'usage') {
            // 1. 先布局example节点，从moral section的底部开始
            const moralSectionBottom = currentY;
            
            // 先计算所有example节点的总高度和最大高度
            const exampleHeights = sectionExampleNodes.map(node => getEstimatedHeight(node));
            const maxExampleHeight = Math.max(...exampleHeights);
            
            // 使用固定间距布局example节点
            sectionExampleNodes.forEach((exampleNode, index) => {
              exampleNode.position = {
                x: HORIZONTAL_SPACING * 2 + COMMENT_OFFSET,
                y: moralSectionBottom + index * (maxExampleHeight + NODE_SPACING)
              };
              // 更新lastNodeBottom以便后续使用
              lastNodeBottom = Math.max(lastNodeBottom, exampleNode.position.y + exampleHeights[index]);
            });

            // 2. 根据example节点的位置布局content节点
            sectionContentNodes.forEach((contentNode, index) => {
              const exampleNode = sectionExampleNodes[index];
              if (exampleNode) {
                contentNode.position = {
                  x: HORIZONTAL_SPACING * 2,
                  y: exampleNode.position.y // content节点与对应的example节点对齐
                };
              }
            });
          } else {
            // 修改：改进节点位置计算，防止重叠
            sectionContentNodes.forEach((contentNode, index) => {
              const height = getEstimatedHeight(contentNode);
              
              // 为story和moral section添加特殊处理
              const isStoryOrMoral = sectionPrefix === 'story' || sectionPrefix === 'moral';
              const spacing = isStoryOrMoral ? NODE_SPACING * 1.2 : NODE_SPACING;
              
              contentNode.position = {
                x: HORIZONTAL_SPACING * 2,
                y: lastNodeBottom + (index === 0 ? 0 : spacing)
              };
              
              // 调试 - 记录节点位置计算
              if (DEBUG_MODE && isStoryOrMoral) {
                debugLog(`${sectionPrefix} 节点位置 ${contentNode.id}:`, {
                  nodeId: contentNode.id,
                  y: contentNode.position.y,
                  height,
                  lastNodeBottom,
                  spacing,
                  newBottom: contentNode.position.y + height
                });
              }
              
              // 确保lastNodeBottom比实际高度多一点，防止重叠
              lastNodeBottom = contentNode.position.y + height + 10;
            });
          }

          // 计算section的中心点
          const sectionCenterY = calculateSectionCenterY(
            sectionContentNodes,
            sectionExampleNodes,
            sectionPrefix,
            contentStartY,
            lastNodeBottom
          );

          // 调试 - 记录section中心点计算
          if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
            debugLog(`${sectionPrefix} 中心点:`, {
              sectionPrefix,
              contentStartY,
              lastNodeBottom,
              centerY: sectionCenterY
            });
          }

          // 设置标题节点位置
          const titleNodeHeight = getEstimatedHeight(titleNode);
          titleNode.position = {
            x: HORIZONTAL_SPACING,
            y: sectionCenterY - titleNodeHeight / 2
          };

          // 设置comment节点位置
          if (sectionCommentNode) {
            const commentNodeHeight = getEstimatedHeight(sectionCommentNode);
            sectionCommentNode.position = {
              x: HORIZONTAL_SPACING * 2 + COMMENT_OFFSET,
              y: sectionCenterY - commentNodeHeight / 2
            };
          }

          // 更新currentY，为下一个section准备
          // 修改：根据section类型调整间距
          const sectionSpacing = sectionPrefix === 'story' 
            ? SECTION_SPACING * 0.7  // 增加story section后的间距
            : (sectionPrefix === 'moral' 
               ? SECTION_SPACING * 0.5  // 增加moral section的间距
               : SECTION_SPACING);
          
          // 调试 - 记录section间距和下一个section的起始位置
          if (DEBUG_MODE && (sectionPrefix === 'story' || sectionPrefix === 'moral')) {
            debugLog(`${sectionPrefix} section间距:`, {
              sectionPrefix,
              lastNodeBottom,
              sectionSpacing,
              nextSectionY: lastNodeBottom + sectionSpacing
            });
          }
          
          currentY = lastNodeBottom + sectionSpacing;

          return {
            prefix: sectionPrefix,
            centerY: sectionCenterY,
            totalHeight: lastNodeBottom - contentStartY
          };
        });

        // 更新调试状态 - 使用nds而不是nodes
        if (DEBUG_MODE) {
          setDebugState({
            sectionLayouts: sectionLayouts.map(layout => ({
              prefix: layout.prefix,
              centerY: layout.centerY,
              totalHeight: layout.totalHeight
            })),
            sectionsSpacing: titleNodes.map((node, i) => {
              if (i === titleNodes.length - 1) return null;
              const currentPrefix = node.id.split('-')[0];
              const nextPrefix = titleNodes[i+1].id.split('-')[0];
              let spacing = SECTION_SPACING;
              
              if (currentPrefix === 'story') {
                spacing = SECTION_SPACING * 0.3;
              } else if (currentPrefix === 'moral') {
                spacing = SECTION_SPACING * 0.5;
              }
              
              return {
                currentSection: currentPrefix,
                nextSection: nextPrefix,
                spacing,
                adjustedSpacing: currentPrefix === 'story' || currentPrefix === 'moral'
              };
            }).filter(Boolean),
            storyNodeDetails: nds.filter(n => n.id.startsWith('story-content')).map(n => ({  // 使用nds替代nodes
              id: n.id,
              hidden: n.hidden,
              posY: n.position.y,
              layoutHeight: STORY_NODE_LAYOUT_HEIGHT,
              hasContent: !!n.data.content
            }))
          });
        }

        // 设置主标题节点位置
        if (mainNode && sectionLayouts.length > 0) {
          const firstSectionY = sectionLayouts[0].centerY;
          const lastSectionY = sectionLayouts[sectionLayouts.length - 1].centerY;
          mainNode.position = {
            x: TITLE_INDENT,
            y: (firstSectionY + lastSectionY) / 2
          };
        }

        return newNodes;
      });
    }, [setNodes]);

    // 重置布局状态
    const resetLayout = useCallback(() => {
      setIsLayoutReady(false);
      setIsFlowInitialized(false);
    }, []);

    // 初始化布局
    const initializeLayout = useCallback(async () => {
      if (!flowInstance.current) return;
      
      try {
        await new Promise(resolve => requestAnimationFrame(resolve));
        layoutNodes();
        await new Promise(resolve => setTimeout(resolve, 300));
        setIsLayoutReady(true);
        
        // 确保视图适配
        flowInstance.current?.fitView({
          padding: 0.3,
          duration: 800
        });
      } catch (error) {
        console.error('Layout initialization failed:', error);
        setIsLayoutReady(true);
      }
    }, [layoutNodes]);

    // 更新成语数据的函数
    const updateIdiomData = useCallback((idiomDetail: IdiomDetail) => {
      setNodes((nds) => {
        const newNodes = [...nds];
        
        // 更新主标题
        const mainNode = newNodes.find(n => n.id === 'main');
        if (mainNode) {
          mainNode.data = { content: idiomDetail.word };
        }

        // 更新字符节点
        if (idiomDetail.characters) {
          idiomDetail.characters.forEach((char, index) => {
            const charNode = newNodes.find(n => n.id === `literal-char-${index}`);
            if (charNode) {
              charNode.data = {
                content: (
                  <div className="flex items-center gap-4">
                    <span className="text-xl">{char.char}</span>
                    <span className="text-xl">{char.pinyin}</span>
                    <span className="text-xl text-gray-600">— {char.meaning}</span>
                  </div>
                ),
              };
            }
          });
        }

        // 更新故事内容
        if (idiomDetail.story) {
          // 先将所有story节点设置为hidden
          newNodes.forEach(node => {
            if (node.id.startsWith('story-content-')) {
              node.hidden = true;
            }
          });
          
          // 只更新实际有内容的节点
          idiomDetail.story.forEach((story, index) => {
            const storyNode = newNodes.find(n => n.id === `story-content-${index + 1}`);
            if (storyNode) {
              storyNode.data = {
                content: (
                  <div className="text-xl">
                    {story.content}
                  </div>
                ),
              };
              storyNode.hidden = false; // 显示有内容的节点
            }
          });
        }

        // 更新寓意内容
        if (idiomDetail.moral) {
          // 先将所有moral节点设置为hidden
          newNodes.forEach(node => {
            if (node.id.startsWith('moral-point-')) {
              node.hidden = true;
            }
          });
          
          // 只更新实际有内容的节点
          idiomDetail.moral.forEach((moral, index) => {
            const moralNode = newNodes.find(n => n.id === `moral-point-${index + 1}`);
            if (moralNode) {
              moralNode.data = {
                content: (
                  <div className="text-xl">
                    {moral.content}
                  </div>
                ),
              };
              moralNode.hidden = false; // 显示有内容的节点
            }
          });
        }

        // 更新使用方法和示例
        if (idiomDetail.usage) {
          idiomDetail.usage.forEach((usage, index) => {
            // 更新usage content节点
            const usageNode = newNodes.find(n => n.id === `usage-point-${index + 1}`);
            if (usageNode) {
              usageNode.data = {
                content: (
                  <div className="text-xl">
                    {usage.content}
                  </div>
                ),
              };
              // 确保节点可见
              usageNode.hidden = false;
            }

            // 更新对应的example节点
            const exampleNode = newNodes.find(n => n.id === `usage-point-${index + 1}-example`);
            if (exampleNode) {
              exampleNode.data = {
                content: (
                  <div className="text-xl">
                    {usage.example}
                  </div>
                ),
              };
              // 确保节点可见
              exampleNode.hidden = false;
            }
          });

          // 隐藏未使用的usage节点
          for (let i = idiomDetail.usage.length + 1; i <= 3; i++) {
            const unusedUsageId = `usage-point-${i}`;
            const unusedExampleId = `${unusedUsageId}-example`;
            
            const unusedUsageNode = newNodes.find(n => n.id === unusedUsageId);
            const unusedExampleNode = newNodes.find(n => n.id === unusedExampleId);
            
            if (unusedUsageNode) {
              unusedUsageNode.hidden = true;
            }
            if (unusedExampleNode) {
              unusedExampleNode.hidden = true;
            }
          }
        }

        // 更新评论
        if (idiomDetail.comments) {
          const literalComment = newNodes.find(n => n.id === 'literal-comment');
          if (literalComment) {
            literalComment.data = { content: idiomDetail.comments.literal };
          }

          const storyComment = newNodes.find(n => n.id === 'story-comment');
          if (storyComment) {
            storyComment.data = { content: idiomDetail.comments.story };
          }

          const moralComment = newNodes.find(n => n.id === 'moral-comment');
          if (moralComment) {
            moralComment.data = { content: idiomDetail.comments.moral };
          }
        }

        return newNodes;
      });
    }, [setNodes]);

    // 暴露更新方法给父组件
    useImperativeHandle(ref, () => ({
      updateIdiom: updateIdiomData
    }), [updateIdiomData]);

    // 监听节点变化
    useEffect(() => {
      if (isFlowInitialized && nodes.length > 0) {
        initializeLayout();
      }
    }, [nodes.length, isFlowInitialized, initializeLayout]);

    // 组件卸载时清理
    useEffect(() => {
      return () => {
        flowInstance.current = null;
        resetLayout();
      };
    }, [resetLayout]);

    // 处理 initialIdiom 变化
    useEffect(() => {
      if (initialIdiom) {
        // 更新节点数据
        updateIdiomData(initialIdiom);
        
        // 重新初始化布局
        if (flowInstance.current) {
          requestAnimationFrame(() => {
            layoutNodes();
            setIsLayoutReady(true);
            flowInstance.current?.fitView({
              padding: 0.3,
              duration: 800
            });
          });
        }
      }
    }, [initialIdiom, updateIdiomData, layoutNodes]);

    // 使用useEffect来处理initialIdiom和错误状态
    useEffect(() => {
      if (initialIdiom) {
        // 检查initialIdiom.task_id是否存在且不为undefined
        if (initialIdiom.task_id) {
          // 减少日志输出
          if (process.env.NODE_ENV === 'development') {
            console.log('从initialIdiom中更新currentTaskId:', initialIdiom.task_id);
          }
          setCurrentTaskId(initialIdiom.task_id);
        } else {
          // 减少日志输出
          if (process.env.NODE_ENV === 'development') {
            console.log('initialIdiom中的task_id不存在或为undefined');
          }
          // 注意：移除对currentTaskId的依赖，只有在每次initialIdiom确实变化时才执行
          // 不再检查currentTaskId是否存在，避免循环依赖
        }
        
        // 清除之前的错误，除非initialIdiom中包含新的错误信息
        if (!initialIdiom.error) {
          setLocalError(null);
        }
      }
      
      // 如果initialIdiom中包含错误信息
      if (initialIdiom?.error) {
        setLocalError(initialIdiom.error);
      }
    }, [initialIdiom]); // 移除currentTaskId依赖

    // 监听props中的taskId变化
    useEffect(() => {
      // 不要在每次render时都输出日志
      if (process.env.NODE_ENV === 'development' && taskId !== undefined) {
        console.log('props taskId变化:', taskId);
      }
      
      // 如果props中的taskId存在且与当前不同，更新currentTaskId
      if (taskId && taskId !== currentTaskId) {
        if (process.env.NODE_ENV === 'development') {
          console.log('从props中更新currentTaskId:', taskId);
        }
        setCurrentTaskId(taskId);
      } else if (taskId === null && currentTaskId) {
        // 如果props中的taskId为null，而currentTaskId不为null，清除currentTaskId
        if (process.env.NODE_ENV === 'development') {
          console.log('props中的taskId为null，清除currentTaskId');
        }
        setCurrentTaskId(null);
      }
    }, [taskId, currentTaskId]); // 保留这两个依赖，因为我们需要比较它们

    // 取消加载的处理函数
    const handleCancel = async () => {
      console.log('IdiomMindmap取消按钮被点击，当前taskId:', currentTaskId, '，props taskId:', taskId, '，initialIdiom:', initialIdiom);
      
      // 优先使用currentTaskId，如果没有则使用props中的taskId，最后尝试从initialIdiom中获取
      let effectiveTaskId = currentTaskId || taskId;
      
      // 如果还是没有taskId，尝试从initialIdiom中获取
      if (!effectiveTaskId && initialIdiom?.task_id) {
        effectiveTaskId = initialIdiom.task_id;
        console.log('从initialIdiom中获取到taskId:', effectiveTaskId);
      }
      
      if (effectiveTaskId) {
        try {
          console.log('准备取消任务:', effectiveTaskId);
          // 根据任务ID的格式选择正确的取消函数
          if (effectiveTaskId.startsWith('search_')) {
            console.log('使用cancelSearch取消任务');
            await cancelSearch(effectiveTaskId);
          } else {
            console.log('使用cancelGenerationTask取消任务');
            await cancelGenerationTask(effectiveTaskId);
          }
          console.log('取消任务成功');
          setCurrentTaskId(null);
          setLocalError(null); // 清除可能存在的错误信息
          if (onCancelSearch) {
            console.log('调用父组件的onCancelSearch函数');
            onCancelSearch();
          }
        } catch (error) {
          console.error('取消搜索失败:', error);
          // 移除设置错误信息的代码，即使取消失败也不显示错误
          setCurrentTaskId(null); // 确保清除currentTaskId
          if (onCancelSearch) {
            console.log('取消失败，仍调用父组件的onCancelSearch函数');
            onCancelSearch();
          }
        }
      } else {
        console.log('没有有效的taskId，直接调用onCancelSearch');
        setCurrentTaskId(null); // 确保清除currentTaskId
        if (onCancelSearch) {
          onCancelSearch();
        }
      }
    };

    // 处理错误返回
    const handleErrorBack = () => {
      setLocalError(null);
      if (onCancelSearch) {
        onCancelSearch();
      }
    };

    // 根据节点类型和内容估算高度 - 添加调试代码
    const getEstimatedHeight = (node: Node) => {
      const content = node.data.content;
      const LINE_HEIGHT = 24; // 每行文字高度
      const CHARS_PER_LINE = 45; // 每行字符数
      const PADDING = 16; // 基础内边距
      const SECTION_TITLE_HEIGHT = 40; // section标题固定高度

      // 为story节点使用固定的布局高度
      if (node.id.startsWith('story-content')) {
        // 调试日志 - 记录story节点高度调整
        if (DEBUG_MODE) {
          debugLog(`调整story节点高度 ${node.id}:`, {
            id: node.id,
            layoutHeight: STORY_NODE_LAYOUT_HEIGHT,
          });
        }
        
        return STORY_NODE_LAYOUT_HEIGHT;
      }

      // 辅助函数：计算文本内容的行数
      const calculateLines = (text: string) => {
        // 对于较长的文本，考虑自然段落的换行
        const paragraphs = text.split('. ');
        return paragraphs.reduce((total, paragraph) => {
          return total + Math.ceil(paragraph.length / CHARS_PER_LINE);
        }, 0);
      };

      // 辅助函数：计算实际高度（基于行数）
      const calculateActualHeight = (lines: number, isTitle = false) => {
        if (isTitle) {
          return SECTION_TITLE_HEIGHT; // 标题节点使用固定高度
        }
        return PADDING * 2 + lines * LINE_HEIGHT;
      };

      // 处理不同类型的节点
      if (node.type === 'sectionTitle' || node.type === 'mainTitle') {
        return SECTION_TITLE_HEIGHT;
      }

      if (typeof content === 'string') {
        const lines = calculateLines(content);
        return calculateActualHeight(lines);
      }

      // 对于React元素，分析其文本内容
      if (React.isValidElement(content)) {
        const element = content as React.ReactElement<{ children: React.ReactNode }>;
        const textContent = element.props.children;
        
        if (typeof textContent === 'string') {
          const lines = calculateLines(textContent);
          return calculateActualHeight(lines);
        }
        
        // 对于包含多个子元素的节点
        if (Array.isArray(textContent)) {
          // literal-char节点固定为单行
          if (node.id.startsWith('literal-char')) {
            return calculateActualHeight(1);
          }
          
          // 计算所有文本内容的总长度
          const totalText = textContent
            .map(child => {
              if (typeof child === 'string') return child;
              if (React.isValidElement(child)) {
                const childElement = child as React.ReactElement<{ children: React.ReactNode }>;
                return typeof childElement.props.children === 'string' ? childElement.props.children : '';
              }
              return '';
            })
            .join(' ');
          
          const lines = calculateLines(totalText);
          return calculateActualHeight(lines);
        }
      }

      const result = calculateActualHeight(1); // 这里假设默认返回一行的高度
      
      // 调试日志 - 记录关键节点的高度
      if (DEBUG_MODE && (
        node.id.startsWith('story-content') || 
        node.id.startsWith('moral-point')
      )) {
        debugLog(`节点高度 ${node.id}:`, {
          id: node.id,
          type: node.type,
          height: result,
          hidden: node.hidden
        });
      }
      
      return result;
    };

    return (
      <div className="relative w-full h-full">
        <div className="absolute inset-0">
          <ReactFlow
            nodes={nodes.map(node => ({
              ...node,
              style: DEBUG_MODE ? {
                ...node.style,
                ...debugBorder(node)
              } : node.style
            }))}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView={true}
            fitViewOptions={{
              padding: 0.3,
              minZoom: 0.4,
              maxZoom: 1.2,
              duration: 800
            }}
            className={`custom-background ${
              !isLayoutReady || !isFlowInitialized || isLoading ? 'opacity-0' : 'opacity-100'
            }`}
            minZoom={0.5}
            maxZoom={2}
            defaultViewport={{ 
              x: 200, 
              y: -30, 
              zoom: 0.5
            }}
            onInit={(instance) => {
              flowInstance.current = instance;
              setIsFlowInitialized(true);
              if (onInit) {
                onInit();
              }
              // 确保视图适配
              setTimeout(() => {
                instance.fitView({
                  padding: 0.3,
                  duration: 800
                });
              }, 100);
            }}
            preventScrolling={false}
            zoomOnScroll={true}
            zoomOnPinch={true}
            panOnScroll={false}
            panOnDrag={true}
            selectionOnDrag={false}
            selectNodesOnDrag={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background 
              variant={BackgroundVariant.Dots} 
              color="#F2EFE7" 
              style={{ backgroundColor: '#ffffff' }} 
            />
          </ReactFlow>
        </div>
        
        {/* 调试信息显示 */}
        {DEBUG_MODE && (
          <DebugInfo 
            data={{
              storyNodes: nodes.filter(n => n.id.startsWith('story-content')).map(n => ({
                id: n.id,
                hidden: n.hidden,
                posY: n.position.y,
                hasContent: !!n.data.content
              })),
              moralNodes: nodes.filter(n => n.id.startsWith('moral-point')).map(n => ({
                id: n.id,
                hidden: n.hidden,
                posY: n.position.y,
                hasContent: !!n.data.content
              })),
              sectionTitles: nodes.filter(n => n.type === 'sectionTitle').map(n => ({
                id: n.id,
                posY: n.position.y
              })),
              ...debugState
            }}
          />
        )}

        {/* Loading Overlay */}
        {isLoading && (
          <LoadingOverlay
            onCancel={handleCancel}
            isFirstSearch={isFirstSearch}
            searchWord={searchInfo?.word}
            taskId={(currentTaskId || taskId) ?? null}
            searchInfo={searchInfo}
            error={localError}
          />
        )}

        {/* 添加 ErrorOverlay 的条件渲染 */}
        {localError && (
          <ErrorOverlay
            onBack={handleErrorBack}
            errorMessage={localError}
          />
        )}
        
        {/* 添加调试控制按钮 */}
        {DEBUG_MODE && (
          <div style={{
            position: 'fixed',
            top: '10px',
            right: '10px',
            zIndex: 9999,
            display: 'flex',
            gap: '5px'
          }}>
            <button
              onClick={() => layoutNodes()}
              style={{
                padding: '5px 10px',
                background: '#2a9d8f',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              重布局
            </button>
          </div>
        )}
      </div>
    );
  }
);

IdiomMindmap.displayName = 'IdiomMindmap';

export default IdiomMindmap;

