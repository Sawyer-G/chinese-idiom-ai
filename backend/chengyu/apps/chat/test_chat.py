import os
import django
import sys
from dotenv import load_dotenv
from openai import OpenAI

# 获取当前文件所在目录的路径
current_dir = os.path.dirname(os.path.abspath(__file__))
project_root = os.path.dirname(os.path.dirname(current_dir))  # backend/chengyu
backend_root = os.path.dirname(project_root)  # backend/

# 加载环境变量（从backend目录的.env文件）
env_path = os.path.join(backend_root, '.env')
load_dotenv(env_path)
print(f"加载环境变量文件: {env_path}")

# 将Django项目根目录添加到Python路径
sys.path.insert(0, project_root)
print("项目根目录:", project_root)
print("Python路径:", sys.path)

# 设置Django设置模块
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'chengyu.settings')

# 创建apps目录的__init__.py文件（如果不存在）
apps_init = os.path.join(project_root, 'apps', '__init__.py')
if not os.path.exists(apps_init):
    open(apps_init, 'a').close()

django.setup()

from apps.chat.models import ChatMessage
from django.contrib.auth.models import User
from django.conf import settings

def chat_with_ai():
    # 从环境变量获取API配置
    api_key = os.getenv('DEEPSEEK_API_KEY')
    api_base = os.getenv('DEEPSEEK_BASE_URL')
    
    if not api_key or not api_base:
        print("错误: 请设置环境变量 DEEPSEEK_API_KEY 和 DEEPSEEK_BASE_URL")
        return
        
    # 配置API客户端
    client = OpenAI(
        api_key=api_key,
        base_url=api_base
    )
    
    print(f"API配置信息:")
    print(f"API Base URL: {api_base}")
    print(f"API Key 已配置: {bool(api_key)}")
    
    # 获取或创建测试用户
    user, created = User.objects.get_or_create(username='test_user')
    
    print("\n=== 欢迎使用成语AI对话系统 ===")
    print("输入 'quit' 退出对话")
    
    while True:
        # 获取用户输入
        user_input = input("\n请输入您的问题: ")
        
        if user_input.lower() == 'quit':
            print("感谢使用，再见！")
            break
            
        try:
            # 调用AI API
            response = client.chat.completions.create(
                model="deepseek-chat",
                messages=[
                    {"role": "user", "content": user_input}
                ]
            )
            
            # 获取AI响应
            ai_response = response.choices[0].message.content
            print("\nAI回答:", ai_response)
            
            # 保存对话记录
            ChatMessage.objects.create(
                user=user,
                message=user_input,
                response=ai_response
            )
            
        except Exception as e:
            print(f"\n发生错误: {str(e)}")
            print(f"错误类型: {type(e)}")  # 添加错误类型信息

if __name__ == '__main__':
    chat_with_ai() 