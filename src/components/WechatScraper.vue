<template>
  <div class="scraper-page">
    <div class="scraper-header">
      <h2>📰 公众号文章导出</h2>
      <p class="desc">批量提取文章标题和链接，导出为 JSON</p>
    </div>

    <!-- 方式一：直接粘贴 -->
    <div class="method-section">
      <h3>📋 方法一：直接粘贴（推荐）</h3>
      <ol>
        <li>打开公众号历史页面</li>
        <li>滚动加载全部文章</li>
        <li>按 <kbd>Ctrl + A</kbd> 全选，<kbd>Ctrl + C</kbd> 复制</li>
        <li>粘贴到下方框里</li>
      </ol>
      
      <textarea 
        v-model="pastedData" 
        placeholder="直接粘贴公众号页面的内容...
        
例如：
【夜读】人民日报2023年合集
人民日报
阅读原文
[夜读]愿你坏事清零，好运开启
12-27
...
或直接复制所有文章标题列表"
        rows="12"
      ></textarea>
      
      <div class="action-row">
        <button class="parse-btn" @click="parseData" :disabled="!pastedData.trim()">
          🔍 智能解析
        </button>
        <button class="clear-btn" @click="clearData" :disabled="!pastedData.trim()">
          🗑️ 清空
        </button>
      </div>
    </div>

    <!-- 方式二：链接列表 -->
    <div class="method-section">
      <h3>🔗 方法二：粘贴链接列表</h3>
      <p class="hint">直接复制文章链接，一行一个，格式不限</p>
      <textarea 
        v-model="linkData" 
        placeholder="粘贴文章链接，每行一个：

https://mp.weixin.qq.com/s/Xb9TL
https://mp.weixin.qq.com/s/Yb8KL
..."
        rows="6"
      ></textarea>
      <button class="parse-btn small" @click="parseLinks" :disabled="!linkData.trim()">
        从链接提取
      </button>
    </div>

    <!-- 解析结果 -->
    <div v-if="articles.length > 0" class="result-section">
      <div class="result-header">
        <h3>📊 解析结果 <span class="count">({{ articles.length }} 篇)</span></h3>
        <div class="action-btns">
          <button class="action-btn" @click="copyAsMarkdown">
            📝 Markdown
          </button>
          <button class="action-btn primary" @click="exportJson">
            💾 JSON
          </button>
        </div>
      </div>
      
      <div class="articles-list">
        <div v-for="(article, index) in articles" :key="index" class="article-item">
          <span class="article-index">{{ index + 1 }}</span>
          <span class="article-title" :title="article.title">{{ article.title || article.url }}</span>
          <a :href="article.url" target="_blank" class="article-link" v-if="article.url">🔗</a>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="showEmpty" class="empty-state">
      <p>😕 没有解析到文章链接</p>
      <p class="small">请确保复制的内容包含文章标题和链接</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const pastedData = ref('')
const linkData = ref('')
const articles = ref([])
const showEmpty = ref(false)

// 方法一：智能解析粘贴内容
function parseData() {
  const text = pastedData.value.trim()
  if (!text) return
  
  articles.value = []
  const seen = new Set()
  
  // 正则匹配微信文章链接和标题
  const patterns = [
    // 标准格式: [标题](链接)
    /\[([^\]]+)\]\((https?:\/\/mp\.weixin\.qq\.com\/s\/[^)]+)\)/g,
    // 链接格式: 各种变体
    /(https?:\/\/mp\.weixin\.qq\.com\/s\/[a-zA-Z0-9_-]+)/g,
    // 标题 - 链接 格式
    /([^\n\r]*(?:阅读原文|文章|发布)[^\n\r]*)\n?(https?:\/\/mp\.weixin\.qq\.com\/s\/[a-zA-Z0-9_-]+)/gi,
  ]
  
  // 优先匹配带标题的链接
  let match
  while ((match = patterns[0].exec(text)) !== null) {
    const title = match[1].trim()
    const url = match[2].trim()
    if (!seen.has(url)) {
      seen.add(url)
      articles.value.push({ title, url })
    }
  }
  
  // 如果没有标题，只提取链接
  if (articles.value.length === 0) {
    while ((match = patterns[1].exec(text)) !== null) {
      const url = match[1].trim()
      if (!seen.has(url)) {
        seen.add(url)
        // 尝试从周围文本提取标题
        const start = Math.max(0, match.index - 100)
        const end = Math.min(text.length, match.index + match[0].length + 100)
        const context = text.slice(start, end)
        const titleMatch = context.match(/([^\n\r《》【】"''""'']{5,50})/g)
        const title = titleMatch ? titleMatch[titleMatch.length - 1].trim() : url
        articles.value.push({ title, url })
      }
    }
  }
  
  // 尝试从上下文获取标题
  if (articles.value.length > 0) {
    articles.value = articles.value.map((a, i) => {
      if (!a.title || a.title === a.url) {
        // 尝试从周围提取
        const lines = text.split(/[\n\r]+/)
        for (let j = 0; j < lines.length; j++) {
          if (lines[j].includes(a.url)) {
            const prevLine = lines[j - 1]?.trim()
            if (prevLine && prevLine.length > 5 && prevLine.length < 100 && !prevLine.includes('http')) {
              return { ...a, title: prevLine }
            }
          }
        }
      }
      return a
    })
  }
  
  showEmpty.value = articles.value.length === 0
}

// 方法二：直接从链接列表提取
function parseLinks() {
  const text = linkData.value.trim()
  if (!text) return
  
  const lines = text.split(/[\n\r]+/)
  const seen = new Set()
  
  articles.value = lines
    .map(line => {
      const urlMatch = line.match(/(https?:\/\/mp\.weixin\.qq\.com\/s\/[a-zA-Z0-9_-]+)/)
      if (urlMatch) {
        return { title: line.replace(urlMatch[0], '').trim() || '文章', url: urlMatch[1] }
      }
      // 如果整行就是链接
      if (line.includes('mp.weixin.qq.com/s/')) {
        return { title: '文章', url: line.trim() }
      }
      return null
    })
    .filter(item => item && item.url && !seen.has(item.url) && !seen.add(item.url))
  
  showEmpty.value = articles.value.length === 0
}

// 清空
function clearData() {
  pastedData.value = ''
  linkData.value = ''
  articles.value = []
  showEmpty.value = false
}

// 复制 Markdown
function copyAsMarkdown() {
  const md = articles.value.map((a, i) => `${i + 1}. [${a.title}](${a.url})`).join('\n')
  navigator.clipboard.writeText(md)
  alert(`✅ 已复制 ${articles.value.length} 篇文章`)
}

// 导出 JSON
function exportJson() {
  const data = {
    exportTime: new Date().toISOString(),
    articleCount: articles.value.length,
    articles: articles.value,
  }
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `公众号文章_${new Date().toISOString().slice(0,10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<style scoped>
.scraper-page {
  padding: 24px;
  max-width: 800px;
  margin: 0 auto;
}

.scraper-header {
  text-align: center;
  margin-bottom: 24px;
}

.scraper-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
}

.scraper-header .desc {
  color: #666;
  margin: 0;
}

.method-section {
  background: #f8f9fa;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
}

.method-section h3 {
  margin: 0 0 12px;
  font-size: 16px;
}

.method-section ol {
  margin: 0 0 12px;
  padding-left: 20px;
  line-height: 1.8;
  font-size: 14px;
}

.method-section kbd {
  background: #e9ecef;
  border: 1px solid #ced4da;
  border-radius: 4px;
  padding: 2px 6px;
  font-family: monospace;
  font-size: 12px;
}

.method-section textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 13px;
  resize: vertical;
  box-sizing: border-box;
  font-family: inherit;
}

.method-section textarea:focus {
  outline: none;
  border-color: #764ba2;
}

.hint {
  color: #666;
  font-size: 13px;
  margin: 0 0 12px;
}

.action-row {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.parse-btn, .clear-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.parse-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.parse-btn:hover:not(:disabled) { transform: translateY(-1px); }
.parse-btn.small { padding: 8px 16px; font-size: 13px; }
.parse-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.clear-btn {
  background: #f1f3f4;
  color: #666;
}

.clear-btn:hover:not(:disabled) { background: #e2e4e6; }
.clear-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.result-section {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 12px;
  padding: 20px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}

.result-header h3 { margin: 0; font-size: 16px; }
.result-header .count { color: #666; font-weight: normal; }

.action-btns { display: flex; gap: 10px; }

.action-btn {
  padding: 8px 16px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  background: #fff;
  color: #666;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover { border-color: #764ba2; color: #764ba2; }

.action-btn.primary {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  color: #fff;
  border: none;
}

.action-btn.primary:hover { transform: translateY(-1px); }

.articles-list { max-height: 400px; overflow-y: auto; }

.article-item {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
  gap: 10px;
}

.article-item:last-child { border-bottom: none; }

.article-index {
  width: 24px;
  height: 24px;
  background: #f0e8ff;
  color: #764ba2;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: bold;
  flex-shrink: 0;
}

.article-title {
  flex: 1;
  font-size: 14px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.article-link {
  color: #999;
  text-decoration: none;
  font-size: 12px;
}

.article-link:hover { color: #764ba2; }

.empty-state {
  text-align: center;
  padding: 40px;
  color: #999;
  background: #f8f9fa;
  border-radius: 12px;
}

.empty-state .small { font-size: 13px; margin-top: 8px; }
</style>
