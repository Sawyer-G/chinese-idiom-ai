#!/bin/bash

# 等待MongoDB启动
echo "Waiting for MongoDB to start..."
sleep 10

# 收集静态文件
echo "Collecting static files..."
python chengyu/manage.py collectstatic --noinput

# 检查并同步成语数据
echo "Checking and syncing idioms data..."
python -c "
from pymongo import MongoClient
import os
import json
from pathlib import Path
import glob
import sys

# 连接数据库
client = MongoClient(
    host=os.environ.get('MONGODB_HOST', 'mongodb'),
    port=int(os.environ.get('MONGODB_PORT', 27017)),
    username=os.environ.get('MONGODB_USERNAME', ''),
    password=os.environ.get('MONGODB_PASSWORD', ''),
    authSource=os.environ.get('MONGODB_AUTH_SOURCE', 'admin')
)
db = client[os.environ.get('MONGODB_DATABASE', 'chengyu_db')]
idioms_collection = db['idioms']

# 检查数据量
idioms_count = idioms_collection.count_documents({})
print(f'当前成语数据库中有 {idioms_count} 条记录')

# 如果数据量小于1000，执行同步
if idioms_count < 1000:
    print('数据量不足，开始同步数据...')
    
    # 查找可能的数据文件路径
    possible_paths = [
        '/app/data/idioms.json',
        '/app/chengyu/data/idioms.json',
        '/app/chengyu/chengyu/data/idioms.json',
        '/app/backend/data/idioms.json'
    ]
    
    # 打印当前目录结构以帮助调试
    print('查找数据文件...')
    print('当前目录结构:')
    os.system('find /app -name \"*.json\" | grep -i idiom')
    
    # 尝试所有可能的路径
    data_file = None
    for path in possible_paths:
        if os.path.exists(path):
            data_file = path
            print(f'找到数据文件: {path}')
            break
    
    if not data_file:
        # 如果找不到预定义路径，尝试搜索整个应用目录
        json_files = glob.glob('/app/**/*idiom*.json', recursive=True)
        if json_files:
            data_file = json_files[0]
            print(f'通过搜索找到数据文件: {data_file}')
    
    if data_file:
        try:
            with open(data_file, 'r', encoding='utf-8') as f:
                idioms_data = json.load(f)
            
            # 清空现有数据
            idioms_collection.delete_many({})
            
            # 插入新数据前进行字段验证和转换
            valid_idioms = []
            for item in idioms_data:
                if isinstance(item, dict) and 'word' in item and 'pinyin' in item and 'explanation' in item:
                    # 创建符合模型结构的文档
                    valid_idiom = {
                        'word': item['word'],
                        'pinyin': item['pinyin'],
                        'explanation': item['explanation']
                    }
                    
                    # 处理可选字段
                    if 'english_explanation' in item:
                        valid_idiom['english_explanation'] = item['english_explanation']
                    
                    # 处理例句字段
                    if 'example' in item:
                        if isinstance(item['example'], dict) and 'text' in item['example']:
                            valid_idiom['example'] = item['example']['text']
                        elif isinstance(item['example'], str):
                            valid_idiom['example'] = item['example']
                    
                    # 处理出处字段
                    if 'source' in item:
                        if isinstance(item['source'], dict) and 'text' in item['source']:
                            valid_idiom['source'] = item['source']['text']
                        elif isinstance(item['source'], str):
                            valid_idiom['source'] = item['source']
                    
                    # 处理列表字段
                    for field in ['similar', 'opposite', 'categories']:
                        if field in item and isinstance(item[field], list):
                            valid_idiom[field] = item[field]
                    
                    # 移除不符合模型的字段
                    for field in ['abbr', 'usage', 'story']:
                        if field in valid_idiom:
                            del valid_idiom[field]
                    
                    valid_idioms.append(valid_idiom)
            
            # 插入有效数据
            if valid_idioms:
                idioms_collection.insert_many(valid_idioms)
                print(f'成功同步 {len(valid_idioms)} 条成语数据')
            else:
                print('没有找到有效的成语数据')
        except Exception as e:
            print(f'读取或处理数据文件时出错: {e}')
    else:
        print('找不到成语数据文件，请检查路径')
        # 打印当前工作目录和Python路径
        print(f'当前工作目录: {os.getcwd()}')
        print(f'Python路径: {sys.path}')
else:
    print('数据库中成语数量充足，无需同步')
"

# 等待Redis启动
echo "Waiting for Redis to start..."
retry_count=0
max_retries=30
until nc -z ${REDIS_HOST:-redis} ${REDIS_PORT:-6379}; do
  retry_count=$((retry_count+1))
  if [ $retry_count -ge $max_retries ]; then
    echo "Redis is still unavailable after $max_retries attempts - continuing anyway"
    break
  fi
  echo "Redis is unavailable - sleeping"
  sleep 2
done
echo "Redis is up - continuing"

# 启动应用
echo "Starting application..."
exec "$@" 