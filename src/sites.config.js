/**
 * 导航页网站配置文件
 * 修改这里来添加/删除/调整网站和分组
 *
 * 每个网站字段：
 *   name    - 显示名称
 *   url     - 链接地址
 *   icon    - emoji 图标（可替换为图片 URL）
 *   desc    - 简短描述（可选）
 *   color   - 卡片强调色（可选，十六进制）
 */

export const siteGroups = [
  {
    group: '✍️ 内容创作',
    sites: [
      { name: '微信公众号', url: 'https://mp.weixin.qq.com', icon: '💬', desc: '公众号后台管理', color: '#07C160' },
      { name: '小红书创作', url: 'https://creator.xiaohongshu.com', icon: '📕', desc: '小红书创作者中心', color: '#FF2442' },
      { name: '秀米排版', url: 'https://xiumi.us', icon: '🎨', desc: '公众号图文排版', color: '#f59e0b' },
      { name: 'I排版', url: 'https://ipaiban.com', icon: '📐', desc: '公众号排版工具', color: '#6366f1' },
      { name: '135编辑器', url: 'https://www.135editor.com', icon: '✒️', desc: '专业公众号编辑', color: '#3b82f6' },
    ],
  },
  {
    group: '🤖 AI 工具',
    sites: [
      { name: 'ChatGPT', url: 'https://chat.openai.com', icon: '🧠', desc: 'OpenAI 对话', color: '#10a37f' },
      { name: 'Claude', url: 'https://claude.ai', icon: '✨', desc: 'Anthropic AI', color: '#cc785c' },
      { name: 'Kimi', url: 'https://kimi.moonshot.cn', icon: '🌙', desc: '月之暗面', color: '#5b6ee1' },
      { name: '豆包', url: 'https://www.doubao.com', icon: '🫘', desc: '字节跳动 AI', color: '#3d7fff' },
      { name: 'DeepSeek', url: 'https://chat.deepseek.com', icon: '🔍', desc: 'DeepSeek 对话', color: '#1440c4' },
      { name: '通义千问', url: 'https://tongyi.aliyun.com', icon: '🔮', desc: '阿里云 AI', color: '#FF6A00' },
      { name: 'MidJourney', url: 'https://www.midjourney.com', icon: '🖼️', desc: 'AI 绘图', color: '#000000' },
      { name: '即梦 AI', url: 'https://jimeng.jianying.com', icon: '🎬', desc: '字节 AI 视频/图片', color: '#ff3a5c' },
    ],
  },
  {
    group: '📊 数据与选题',
    sites: [
      { name: '微信指数', url: 'https://index.weixin.qq.com', icon: '📈', desc: '微信热词趋势', color: '#07C160' },
      { name: '百度指数', url: 'https://index.baidu.com', icon: '🔎', desc: '搜索热度分析', color: '#2932e1' },
      { name: '微博热搜', url: 'https://s.weibo.com/top/summary', icon: '🔥', desc: '实时热搜榜', color: '#e6162d' },
      { name: '今日头条热榜', url: 'https://www.toutiao.com', icon: '📰', desc: '头条热门内容', color: '#e12027' },
      { name: '小红书热搜', url: 'https://www.xiaohongshu.com/explore', icon: '🌸', desc: '小红书发现页', color: '#FF2442' },
      { name: '抖音热榜', url: 'https://www.douyin.com', icon: '🎵', desc: '抖音热门', color: '#161823' },
    ],
  },
  {
    group: '💰 金融财经',
    sites: [
      { name: '东方财富', url: 'https://www.eastmoney.com', icon: '📉', desc: '股票行情资讯', color: '#d4380d' },
      { name: '同花顺', url: 'https://www.10jqka.com.cn', icon: '📊', desc: '炒股必备工具', color: '#e74c3c' },
      { name: '雪球', url: 'https://xueqiu.com', icon: '❄️', desc: '投资社区', color: '#1b9ef7' },
      { name: '财联社', url: 'https://www.cls.cn', icon: '📡', desc: '实时财经电报', color: '#d4380d' },
      { name: '36氪', url: 'https://36kr.com', icon: '🚀', desc: '创投科技资讯', color: '#1a1a1a' },
    ],
  },
  {
    group: '🛠️ 效率工具',
    sites: [
      { name: 'Notion', url: 'https://www.notion.so', icon: '📓', desc: '笔记与协作', color: '#000000' },
      { name: 'Airtable', url: 'https://airtable.com', icon: '🗃️', desc: '可视化数据库', color: '#fcb400' },
      { name: '飞书', url: 'https://www.feishu.cn', icon: '🦅', desc: '企业协作平台', color: '#3370ff' },
      { name: 'ProcessOn', url: 'https://www.processon.com', icon: '🗺️', desc: '流程图思维导图', color: '#3d8af7' },
      { name: '即时设计', url: 'https://js.design', icon: '🎭', desc: '在线设计工具', color: '#7b61ff' },
    ],
  },
  {
    group: '📚 学习资源',
    sites: [
      { name: 'B站', url: 'https://www.bilibili.com', icon: '📺', desc: '视频学习平台', color: '#00a1d6' },
      { name: '得到', url: 'https://www.dedao.cn', icon: '💡', desc: '知识付费平台', color: '#f3a51e' },
      { name: '知乎', url: 'https://www.zhihu.com', icon: '🤔', desc: '问答知识社区', color: '#056de8' },
      { name: '少数派', url: 'https://sspai.com', icon: '🏔️', desc: '数字生活指南', color: '#d71a1b' },
    ],
  },
]
