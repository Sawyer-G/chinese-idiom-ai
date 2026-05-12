from mongoengine import Document, StringField, ListField, DateTimeField, DictField, ReferenceField, IntField

class Idiom(Document):
    word = StringField(max_length=100, unique=True, required=True, help_text="成语")
    pinyin = StringField(max_length=100, required=True, help_text="拼音")
    explanation = StringField(required=True, help_text="解释")
    english_explanation = StringField(help_text="英文解释")
    example = StringField(help_text="例句")
    source = StringField(help_text="出处")
    similar = ListField(StringField(), default=list, help_text="相似成语")
    opposite = ListField(StringField(), default=list, help_text="反义成语")
    categories = ListField(StringField(), default=list, help_text="分类标签")
    first_searched_at = DateTimeField(help_text="首次被搜索的时间")
    search_count = IntField(default=0, help_text="搜索次数")
    task_id = StringField(help_text="任务ID", required=False)

    meta = {
        'collection': 'idioms',
        'ordering': ['word'],
        'indexes': [
            'word',
            'first_searched_at',
            'search_count',
            'task_id'
        ]
    }

    def __str__(self):
        return self.word

class IdiomAnalysis(Document):
    """存储AI生成的成语分析结果"""
    idiom = ReferenceField(Idiom, required=True, unique=True, help_text="关联的成语")
    characters = ListField(DictField(), help_text="字符分析")
    story = ListField(DictField(), help_text="故事内容")
    moral = ListField(DictField(), help_text="寓意内容")
    usage = ListField(DictField(), help_text="使用方法")
    comments = DictField(help_text="评论")
    created_at = DateTimeField(required=True, help_text="创建时间")
    updated_at = DateTimeField(required=True, help_text="更新时间")

    meta = {
        'collection': 'idiom_analyses',
        'ordering': ['-updated_at'],
        'indexes': [
            'idiom',
            'created_at',
            'updated_at'
        ]
    }

    def __str__(self):
        return f"Analysis of {self.idiom.word}"

class DailyIdiom(Document):
    """存储每日成语数据"""
    idiom_analysis = ReferenceField(IdiomAnalysis, required=True, help_text="关联的成语分析")
    date = DateTimeField(required=True, unique=True, help_text="展示日期")
    created_at = DateTimeField(required=True, help_text="创建时间")

    meta = {
        'collection': 'daily_idioms',
        'ordering': ['-date'],
        'indexes': [
            'date',
            'created_at',
            'idiom_analysis'
        ]
    }

    def __str__(self):
        return f"Daily idiom for {self.date.strftime('%Y-%m-%d')}" 