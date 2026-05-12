import os
import django
import sys
from dotenv import load_dotenv
import logging

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# 获取当前文件所在目录的路径
current_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(os.path.dirname(current_dir))
backend_root = os.path.dirname(project_root)

# 加载环境变量
env_path = os.path.join(backend_root, '.env')
load_dotenv(env_path)
print(f"加载环境变量文件: {env_path}")

# 设置Django环境
sys.path.insert(0, project_root)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'chengyu.settings')
django.setup()

# 修改为绝对导入
from apps.idioms.models import Idiom
from apps.idioms.views import IdiomViewSet

def test_idioms():
    """测试成语搜索和分析功能"""
    try:
        # 初始化 IdiomViewSet
        idiom_viewset = IdiomViewSet()
        
        print("\n=== Chinese Idiom Search System ===")
        print("1. Enter Chinese text to search for idioms directly")
        print("2. Enter English text to find related Chinese idioms")
        print("Enter 'quit' to exit")
        
        while True:
            user_input = input("\nPlease enter your search: ").strip()
            
            if user_input.lower() == 'quit':
                print("Thank you for using the system. Goodbye!")
                break
                
            try:
                # 构造请求数据
                request_data = {'query': user_input}
                
                # 调用 search 方法
                response = idiom_viewset.search(type('Request', (), {'data': request_data})())
                
                if response.status_code == 404:
                    print("No matching idioms found.")
                    continue
                    
                if response.status_code != 200:
                    print(f"Error: {response.data.get('error', 'Unknown error')}")
                    continue
                
                # 显示结果
                data = response.data
                print("\n=== Idiom Details ===")
                if not data.get('success'):
                    print(f"Error: {data.get('message', 'Unknown error')}")
                    continue
                
                idiom_data = data.get('data', {})
                print(f"Chinese: {idiom_data['word']}")
                print(f"Pinyin: {idiom_data['pinyin']}")
                print(f"Explanation: {idiom_data['explanation']}")
                
                if 'characters' in idiom_data:
                    print("\n[Character Analysis]")
                    for char in idiom_data['characters']:
                        print(f"{char['char']} ({char['pinyin']}) - {char['meaning']}")
                
                if 'story' in idiom_data:
                    print("\n[Origin Story]")
                    for story in idiom_data['story']:
                        print(story['content'])
                
                if 'moral' in idiom_data:
                    print("\n[Moral Lessons]")
                    for moral in idiom_data['moral']:
                        print(f"• {moral['content']}")
                
                if 'usage' in idiom_data:
                    print("\n[Usage Methods]")
                    for usage in idiom_data['usage']:
                        try:
                            content = usage.get('content', 'No content available')
                            example = usage.get('example', 'No example available')
                            print(f"• {content}")
                            print(f"  Example: {example}")
                        except Exception as e:
                            logger.warning(f"处理usage数据时出错: {str(e)}")
                            continue
                
                if 'comments' in idiom_data:
                    print("\n[Comments]")
                    try:
                        comments = idiom_data['comments']
                        print(f"Literal meaning: {comments.get('literal', 'No literal meaning available')}")
                        print(f"Story comment: {comments.get('story', 'No story comment available')}")
                        print(f"Moral implications: {comments.get('moral', 'No moral implications available')}")
                    except Exception as e:
                        logger.warning(f"处理comments数据时出错: {str(e)}")
                
            except Exception as e:
                logger.error(f"处理查询时出错: {str(e)}", exc_info=True)
                print(f"Error occurred: {str(e)}")
                
    except Exception as e:
        logger.error(f"测试过程中出错: {str(e)}", exc_info=True)
        print(f"Error: {str(e)}")

def clear_cache():
    """清除AI分析缓存的辅助函数"""
    try:
        idiom_viewset = IdiomViewSet()
        response = idiom_viewset.clear_cache(type('Request', (), {})())
        print(response.data.get('message', 'Cache cleared'))
    except Exception as e:
        print(f"Error clearing cache: {str(e)}")

if __name__ == '__main__':
    test_idioms() 