<template>
  <div class="xhs-page">
    <!-- 顶部标签切换 -->
    <div class="xhs-tabs">
      <button 
        :class="['tab-btn', { active: activeTab === 'text' }]" 
        @click="activeTab = 'text'"
      >
        📝 纯文字排版
      </button>
      <button 
        :class="['tab-btn', { active: activeTab === 'mixed' }]" 
        @click="activeTab = 'mixed'"
      >
        🖼️ 图文混排
      </button>
    </div>

    <!-- 纯文字排版 -->
    <div v-show="activeTab === 'text'" class="xhs-content">
      <div class="xhs-main">
        <!-- 左侧编辑区 -->
        <div class="edit-panel">
          <div class="panel-section">
            <h4>📝 文案内容</h4>
            <textarea 
              v-model="textContent" 
              placeholder="输入文案，每段用空行分隔..."
              class="text-input"
              rows="8"
            ></textarea>
            <button class="beautify-btn" @click="beautifyText">
              ✨ 自动美化
            </button>
          </div>

          <div class="panel-section">
            <h4>📐 尺寸</h4>
            <div class="size-grid">
              <button 
                v-for="size in sizes" 
                :key="size.id"
                :class="['size-btn', { active: selectedSize === size.id }]"
                @click="selectedSize = size.id"
              >
                {{ size.label }}
              </button>
            </div>
          </div>

          <div class="panel-section">
            <h4>🎨 背景</h4>
            <div class="bg-grid">
              <button 
                v-for="bg in backgrounds" 
                :key="bg.id"
                :class="['bg-btn', { active: selectedBg === bg.id }]"
                :style="{ background: bg.value }"
                @click="selectedBg = bg.id"
              ></button>
            </div>
          </div>

          <div class="panel-section">
            <h4>🔤 字体</h4>
            <div class="font-grid">
              <button 
                v-for="font in fonts" 
                :key="font.id"
                :class="['font-btn', { active: selectedFont === font.id }]"
                @click="selectedFont = font.id"
              >
                {{ font.label }}
              </button>
            </div>
          </div>

          <div class="panel-section">
            <h4>🎯 文字样式</h4>
            <div class="style-row">
              <label>字号</label>
              <select v-model="fontSize">
                <option value="16">16px</option>
                <option value="18">18px</option>
                <option value="20">20px</option>
                <option value="24">24px</option>
                <option value="28">28px</option>
                <option value="32">32px</option>
              </select>
            </div>
            <div class="style-row">
              <label>颜色</label>
              <div class="color-picker">
                <button 
                  v-for="color in textColors" 
                  :key="color"
                  :class="['color-btn', { active: textColor === color }]"
                  :style="{ background: color }"
                  @click="textColor = color"
                ></button>
              </div>
            </div>
          </div>

          <div class="action-row">
            <button class="action-btn generate" @click="generateTextCard">
              🎨 生成预览
            </button>
            <button class="action-btn download" @click="downloadTextCard">
              ⬇️ 下载图片
            </button>
          </div>
        </div>

        <!-- 右侧预览区 -->
        <div class="preview-panel">
          <h4>📱 预览</h4>
          <div class="preview-container" ref="textPreviewContainer">
            <div 
              class="preview-card"
              :style="getTextCardStyle()"
            >
              <div class="card-content" v-html="renderedText"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 图文混排 -->
    <div v-show="activeTab === 'mixed'" class="xhs-content">
      <div class="xhs-main">
        <!-- 左侧编辑区 -->
        <div class="edit-panel">
          <div class="panel-section">
            <h4>🖼️ 添加图片</h4>
            <div class="upload-area" @click="$refs.imageInput.click()">
              <input type="file" ref="imageInput" accept="image/*" @change="handleImageUpload" hidden>
              <div v-if="!uploadedImage" class="upload-placeholder">
                <span>点击上传图片</span>
              </div>
              <img v-else :src="uploadedImage" class="uploaded-preview">
            </div>
          </div>

          <div class="panel-section">
            <h4>💬 添加文字装饰</h4>
            <textarea 
              v-model="imageText" 
              placeholder="图片上的文字..."
              class="text-input"
              rows="3"
            ></textarea>
          </div>

          <div class="panel-section">
            <h4>📐 尺寸</h4>
            <div class="size-grid">
              <button 
                v-for="size in sizes" 
                :key="size.id"
                :class="['size-btn', { active: selectedSize === size.id }]"
                @click="selectedSize = size.id"
              >
                {{ size.label }}
              </button>
            </div>
          </div>

          <div class="panel-section">
            <h4>🎨 背景</h4>
            <div class="bg-grid">
              <button 
                v-for="bg in backgrounds" 
                :key="bg.id"
                :class="['bg-btn', { active: selectedBg === bg.id }]"
                :style="{ background: bg.value }"
                @click="selectedBg = bg.id"
              ></button>
            </div>
          </div>

          <div class="panel-section">
            <h4>✨ 装饰效果</h4>
            <div class="style-row">
              <label>边框</label>
              <input type="range" v-model="borderWidth" min="0" max="20" step="2">
              <span>{{ borderWidth }}px</span>
            </div>
            <div class="style-row">
              <label>圆角</label>
              <input type="range" v-model="borderRadius" min="0" max="30" step="2">
              <span>{{ borderRadius }}px</span>
            </div>
          </div>

          <div class="action-row">
            <button class="action-btn generate" @click="generateMixedCard">
              🎨 生成预览
            </button>
            <button class="action-btn download" @click="downloadMixedCard">
              ⬇️ 下载图片
            </button>
          </div>
        </div>

        <!-- 右侧预览区 -->
        <div class="preview-panel">
          <h4>📱 预览</h4>
          <div class="preview-container" ref="mixedPreviewContainer">
            <div 
              class="preview-card"
              :style="getMixedCardStyle()"
            >
              <img v-if="uploadedImage" :src="uploadedImage" class="card-image">
              <div v-if="imageText" class="card-overlay-text">{{ imageText }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import html2canvas from 'html2canvas'

const props = defineProps({
  initialTab: {
    type: String,
    default: 'text'
  }
})

// 标签切换
const activeTab = ref(props.initialTab)

// ============ 纯文字排版 ============
// 文案内容
const textContent = ref(`今天发现一个超棒的咖啡馆☕
环境氛围感十足 适合拍照打卡
强烈推荐给爱喝咖啡的你~`)

// 尺寸选项
const sizes = [
  { id: '3:4', label: '3:4', ratio: 3/4 },
  { id: '4:5', label: '4:5', ratio: 4/5 },
  { id: '1:1', label: '1:1', ratio: 1 },
]

const selectedSize = ref('3:4')

// 背景选项（渐变+纯色）
const backgrounds = [
  { id: 'pink1', value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { id: 'pink2', value: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { id: 'blue1', value: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { id: 'blue2', value: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { id: 'orange', value: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { id: 'purple', value: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)' },
  { id: 'sunset', value: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' },
  { id: 'mint', value: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' },
  { id: 'dark1', value: '#1a1a2e' },
  { id: 'dark2', value: '#16213e' },
  { id: 'cream', value: '#fef9ef' },
  { id: 'white', value: '#ffffff' },
]

const selectedBg = ref('pink1')

// 字体选项
const fonts = [
  { id: 'pingfang', label: '苹方', family: '"PingFang SC", sans-serif' },
  { id: 'heiti', label: '黑体', family: '"Microsoft YaHei", sans-serif' },
  { id: 'songti', label: '宋体', family: '"Songti SC", serif' },
  { id: 'kaiti', label: '楷体', family: '"Kaiti SC", serif' },
  { id: 'round', label: '圆润', family: '"Helvetica Neue", sans-serif' },
]

const selectedFont = ref('pingfang')
const fontSize = ref('24')
const textColors = ['#ffffff', '#333333', '#666666', '#ff6b9d', '#4a90e2', '#50c878']

const textColor = ref('#ffffff')

// emoji 映射
const emojiMap = {
  '咖啡': '☕', '美食': '🍜', '甜品': '🧁', '旅行': '✈️', '打卡': '📍',
  '拍照': '📷', '推荐': '👍', '种草': '🌿', '宝藏': '💎', '好物': '🛍️',
  '学习': '📚', '工作': '💼', '健身': '💪', '美妆': '💄', '穿搭': '👗',
  '心情': '💭', '开心': '😊', '治愈': '🌸', '技巧': '🔧', '干货': '📌',
  '生活': '✨', '日常': '📝', '分享': '🔗', '爱': '❤️', '家': '🏠',
}

// 自动美化
function beautifyText() {
  if (!textContent.value.trim()) return
  
  const lines = textContent.value.split('\n').filter(l => l.trim())
  const result = []
  
  lines.forEach((line, i) => {
    // 第一行作为标题
    if (i === 0) {
      result.push('✨ ' + line.trim())
      return
    }
    
    // 检测关键词加 emoji
    let decorated = line.trim()
    let added = false
    for (const [keyword, emoji] of Object.entries(emojiMap)) {
      if (line.includes(keyword) && !added) {
        decorated = emoji + ' ' + decorated
        added = true
        break
      }
    }
    
    // 普通行加箭头
    if (!added) {
      decorated = '▸ ' + decorated
    }
    
    result.push(decorated)
  })
  
  textContent.value = result.join('\n')
}

// 渲染文字（转 HTML）
const renderedText = computed(() => {
  if (!textContent.value) return ''
  return textContent.value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
})

// 获取卡片样式
function getTextCardStyle() {
  const size = sizes.find(s => s.id === selectedSize.value) || sizes[0]
  const bg = backgrounds.find(b => b.id === selectedBg.value) || backgrounds[0]
  const font = fonts.find(f => f.id === selectedFont.value) || fonts[0]
  
  return {
    background: bg.value,
    width: '300px',
    height: `${300 / size.ratio}px`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: font.family,
    fontSize: `${fontSize.value}px`,
    color: textColor.value,
    padding: '30px',
    boxSizing: 'border-box',
    textAlign: 'center',
    lineHeight: '1.6',
  }
}

// 生成预览
const textPreviewContainer = ref(null)
function generateTextCard() {
  // 预览会自动更新，只需确认有内容
}

// 下载文字卡片
async function downloadTextCard() {
  if (!textPreviewContainer.value) return
  
  const card = textPreviewContainer.value.querySelector('.preview-card')
  if (!card) return
  
  try {
    const canvas = await html2canvas(card, { useCORS: true, scale: 2 })
    const link = document.createElement('a')
    link.download = `小红书文字卡片_${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  } catch (e) {
    alert('下载失败，请重试')
  }
}

// ============ 图文混排 ============
const imageInput = ref(null)
const uploadedImage = ref('')
const imageText = ref('')
const borderWidth = ref(8)
const borderRadius = ref(12)
const mixedPreviewContainer = ref(null)

function handleImageUpload(e) {
  const file = e.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (ev) => {
    uploadedImage.value = ev.target.result
  }
  reader.readAsDataURL(file)
}

function getMixedCardStyle() {
  const size = sizes.find(s => s.id === selectedSize.value) || sizes[0]
  const bg = backgrounds.find(b => b.id === selectedBg.value) || backgrounds[0]
  
  return {
    background: bg.value,
    width: '300px',
    height: `${300 / size.ratio}px`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: `${borderWidth.value}px solid rgba(255,255,255,0.5)`,
    borderRadius: `${borderRadius.value}px`,
    overflow: 'hidden',
    position: 'relative',
  }
}

function generateMixedCard() {
  // 预览会自动更新
}

async function downloadMixedCard() {
  if (!mixedPreviewContainer.value) return
  
  const card = mixedPreviewContainer.value.querySelector('.preview-card')
  if (!card) return
  
  try {
    const canvas = await html2canvas(card, { useCORS: true, scale: 2 })
    const link = document.createElement('a')
    link.download = `小红书图文卡片_${Date.now()}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  } catch (e) {
    alert('下载失败，请重试')
  }
}
</script>

<style scoped>
.xhs-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #f8f9fa;
}

/* 标签切换 */
.xhs-tabs {
  display: flex;
  gap: 8px;
  padding: 16px 20px;
  background: #fff;
  border-bottom: 1px solid #eee;
}

.tab-btn {
  padding: 10px 24px;
  border: none;
  border-radius: 20px;
  background: #f0f0f0;
  color: #666;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.tab-btn:hover:not(.active) {
  background: #e8e8e8;
}

/* 主内容区 */
.xhs-content {
  flex: 1;
  overflow: hidden;
}

.xhs-main {
  display: flex;
  height: 100%;
  gap: 20px;
  padding: 20px;
}

/* 编辑面板 */
.edit-panel {
  width: 340px;
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  overflow-y: auto;
  flex-shrink: 0;
}

.panel-section {
  margin-bottom: 20px;
}

.panel-section h4 {
  margin: 0 0 10px 0;
  font-size: 13px;
  color: #666;
  font-weight: 500;
}

.text-input {
  width: 100%;
  padding: 12px;
  border: 1px solid #eee;
  border-radius: 10px;
  font-size: 14px;
  resize: vertical;
  box-sizing: border-box;
  font-family: inherit;
}

.text-input:focus {
  outline: none;
  border-color: #667eea;
}

/* 美化按钮 */
.beautify-btn {
  width: 100%;
  padding: 10px;
  margin-top: 10px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

/* 尺寸按钮 */
.size-grid {
  display: flex;
  gap: 8px;
}

.size-btn {
  flex: 1;
  padding: 8px;
  border: 2px solid #eee;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.size-btn.active {
  border-color: #667eea;
  background: #f0f4ff;
  color: #667eea;
}

/* 背景按钮 */
.bg-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}

.bg-btn {
  width: 100%;
  aspect-ratio: 1;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.bg-btn.active {
  border-color: #333;
  transform: scale(1.1);
}

/* 字体按钮 */
.font-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.font-btn {
  padding: 6px 12px;
  border: 1px solid #eee;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  cursor: pointer;
}

.font-btn.active {
  border-color: #667eea;
  background: #f0f4ff;
}

/* 样式选择 */
.style-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.style-row label {
  font-size: 13px;
  color: #666;
  width: 40px;
}

.style-row select {
  flex: 1;
  padding: 6px;
  border: 1px solid #eee;
  border-radius: 6px;
}

.color-picker {
  display: flex;
  gap: 6px;
  flex: 1;
}

.color-btn {
  width: 28px;
  height: 28px;
  border: 2px solid transparent;
  border-radius: 50%;
  cursor: pointer;
}

.color-btn.active {
  border-color: #333;
}

/* 操作按钮 */
.action-row {
  display: flex;
  gap: 10px;
  margin-top: 20px;
}

.action-btn {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn.generate {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.action-btn.download {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: #fff;
}

.action-btn:hover {
  transform: translateY(-2px);
}

/* 预览面板 */
.preview-panel {
  flex: 1;
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  overflow-y: auto;
}

.preview-panel h4 {
  margin: 0 0 15px 0;
  font-size: 13px;
  color: #666;
}

.preview-container {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 20px;
}

.preview-card {
  box-shadow: 0 10px 40px rgba(0,0,0,0.15);
  overflow: hidden;
}

.card-content {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-overlay-text {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.6);
  color: #fff;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  white-space: nowrap;
}

/* 上传区域 */
.upload-area {
  border: 2px dashed #ddd;
  border-radius: 12px;
  height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
}

.upload-area:hover {
  border-color: #667eea;
}

.upload-placeholder {
  color: #999;
  font-size: 14px;
}

.uploaded-preview {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
</style>
