<template>
  <div class="nav-page">
    <!-- 顶部 Hero -->
    <header class="nav-hero">
      <h1 class="hero-title">🌟 我的创作工作台</h1>
      <p class="hero-sub">内容创作 · AI工具 · 数据选题 · 一站直达</p>
    </header>

    <!-- 自建工具卡片 -->
    <section class="tools-section">
      <h2 class="section-title">🛠 自建工具</h2>
      <div class="tools-grid">
        <button
          v-for="tool in tools"
          :key="tool.id"
          class="tool-card"
          :style="{ '--accent': tool.color }"
          @click="$emit('navigate', tool.id)"
        >
          <span class="tool-icon">{{ tool.icon }}</span>
          <div class="tool-info">
            <span class="tool-name">{{ tool.name }}</span>
            <span class="tool-desc">{{ tool.desc }}</span>
          </div>
          <span class="tool-arrow">→</span>
        </button>
      </div>
    </section>

    <!-- 搜索栏 -->
    <section class="search-section">
      <div class="search-box">
        <span class="search-icon">🔍</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索网站..."
          class="search-input"
        />
        <button v-if="searchQuery" class="search-clear" @click="searchQuery = ''">✕</button>
      </div>
    </section>

    <!-- 网站导航 -->
    <section class="sites-section" v-if="!searchQuery">
      <div v-for="group in siteGroups" :key="group.group" class="site-group">
        <h2 class="group-title">{{ group.group }}</h2>
        <div class="sites-grid">
          <a
            v-for="site in group.sites"
            :key="site.url"
            :href="site.url"
            target="_blank"
            class="site-card"
            :style="{ '--accent': site.color || '#6366f1' }"
          >
            <span class="site-icon">{{ site.icon }}</span>
            <div class="site-info">
              <span class="site-name">{{ site.name }}</span>
              <span class="site-desc">{{ site.desc }}</span>
            </div>
          </a>
        </div>
      </div>
    </section>

    <!-- 搜索结果 -->
    <section class="sites-section" v-else>
      <div class="site-group">
        <h2 class="group-title">搜索结果 ({{ searchResults.length }})</h2>
        <div class="sites-grid" v-if="searchResults.length">
          <a
            v-for="site in searchResults"
            :key="site.url"
            :href="site.url"
            target="_blank"
            class="site-card"
            :style="{ '--accent': site.color || '#6366f1' }"
          >
            <span class="site-icon">{{ site.icon }}</span>
            <div class="site-info">
              <span class="site-name">{{ site.name }}</span>
              <span class="site-desc">{{ site.desc }}</span>
            </div>
          </a>
        </div>
        <div v-else class="no-results">没有找到「{{ searchQuery }}」相关网站</div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { siteGroups } from '../sites.config.js'

defineEmits(['navigate'])

const searchQuery = ref('')

const tools = [
  { id: 'wechat', icon: '✍️', name: '公众号排版', desc: '微信公众号 Markdown 排版工具', color: '#07C160' },
  { id: 'xhs-text', icon: '📝', name: '小红书文字排版', desc: '文字自动美化 → 生成精美图片', color: '#FF2442' },
  { id: 'xhs-mixed', icon: '🖼️', name: '小红书图文混排', desc: '图片 + 文字组合，多卡片发布', color: '#FF6B35' },
]

const searchResults = computed(() => {
  if (!searchQuery.value.trim()) return []
  const q = searchQuery.value.toLowerCase()
  const all = siteGroups.flatMap(g => g.sites)
  return all.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.desc?.toLowerCase().includes(q)
  )
})
</script>

<style scoped>
.nav-page {
  min-height: 100%;
  background: #f5f5f7;
  padding: 32px 24px 48px;
  overflow-y: auto;
}

/* Hero */
.nav-hero {
  text-align: center;
  margin-bottom: 36px;
}
.hero-title {
  font-size: 28px;
  font-weight: 700;
  color: #1d1d1f;
  margin: 0 0 8px;
  letter-spacing: -0.5px;
}
.hero-sub {
  font-size: 15px;
  color: #86868b;
  margin: 0;
}

/* Section */
.section-title, .group-title {
  font-size: 13px;
  font-weight: 600;
  color: #86868b;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin: 0 0 12px;
}
.tools-section {
  max-width: 860px;
  margin: 0 auto 32px;
}
.sites-section {
  max-width: 860px;
  margin: 0 auto;
}
.site-group {
  margin-bottom: 32px;
}

/* 自建工具卡片 */
.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.tool-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  background: #fff;
  border: 1.5px solid transparent;
  border-radius: 14px;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s ease;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
}
.tool-card:hover {
  border-color: var(--accent);
  box-shadow: 0 4px 16px rgba(0,0,0,0.1);
  transform: translateY(-2px);
}
.tool-icon {
  font-size: 28px;
  width: 44px;
  height: 44px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.tool-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tool-name {
  font-size: 15px;
  font-weight: 600;
  color: #1d1d1f;
}
.tool-desc {
  font-size: 12px;
  color: #86868b;
}
.tool-arrow {
  font-size: 16px;
  color: var(--accent);
  font-weight: 600;
  opacity: 0.7;
}

/* 搜索 */
.search-section {
  max-width: 860px;
  margin: 0 auto 28px;
}
.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #fff;
  border: 1px solid #e5e5e7;
  border-radius: 12px;
  padding: 10px 16px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
  transition: box-shadow 0.2s;
}
.search-box:focus-within {
  box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.15);
  border-color: #007aff;
}
.search-icon { font-size: 15px; color: #86868b; }
.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 15px;
  color: #1d1d1f;
  background: transparent;
}
.search-input::placeholder { color: #aeaeb2; }
.search-clear {
  background: none;
  border: none;
  color: #aeaeb2;
  cursor: pointer;
  font-size: 13px;
  padding: 0 2px;
}
.search-clear:hover { color: #86868b; }

/* 网站卡片 */
.sites-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 10px;
}
.site-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: #fff;
  border: 1px solid #e5e5e7;
  border-radius: 12px;
  text-decoration: none;
  transition: all 0.18s ease;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.site-card:hover {
  border-color: var(--accent);
  box-shadow: 0 3px 12px rgba(0,0,0,0.09);
  transform: translateY(-1px);
}
.site-icon {
  font-size: 22px;
  width: 36px;
  height: 36px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.site-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: hidden;
}
.site-name {
  font-size: 13px;
  font-weight: 600;
  color: #1d1d1f;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.site-desc {
  font-size: 11px;
  color: #86868b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.no-results {
  padding: 40px;
  text-align: center;
  color: #86868b;
  font-size: 14px;
}
</style>
