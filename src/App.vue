<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { themeList } from './themes/index.js'
import { parseMarkdown } from './utils/markdown.js'
import { countWords, downloadFile, fileToBase64 } from './utils/helpers.js'
import NavPage from './components/NavPage.vue'
import XhsPage from './components/XhsPage.vue'

// ─── 当前页面路由 ──────────────────────────────────────
// 'nav' | 'wechat' | 'xhs-text' | 'xhs-mixed'
const currentPage = ref('nav')


// ─── 深色模式（跟随系统）──────────────────────────────────────
const isDark = ref(false)
function detectDark() {
  isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
}
onMounted(() => {
  detectDark()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', detectDark)
})
onUnmounted(() => {
  window.matchMedia('(prefers-color-scheme: dark)').removeEventListener('change', detectDark)
})

// ─── 常量 ───────────────────────────────────────────
const DEFAULT_CONTENT = `# 🎉 欢迎使用钱钱爆款公众号排版

> 这是一个专为微信公众号内容创作而设计的排版工具，**简洁好用**，让你的文章更吸引人！

## ✨ 主要特性

- **实时预览**：左侧编辑，右侧实时显示效果
- **多种主题**：读书笔记、极简黑白、科技蓝等多种风格
- **一键复制**：生成的内容可直接粘贴到微信公众号编辑器
- **本地图片**：支持上传本地图片，自动转为 base64

## 📝 Markdown 语法示例

### 文本样式

这是**粗体文本**，这是*斜体文本*，这是~~删除线文本~~。

### 引用块

> 读一本好书，就是在和高尚的人谈话。
>
> —— 歌德

### 无序列表

- 第一项：基础功能
- 第二项：高级功能
  - 子项目1：实时预览
  - 子项目2：主题切换
- 第三项：扩展功能

### 有序列表

1. 打开工具
2. 输入 Markdown 内容
3. 选择喜欢的主题
4. 一键复制到公众号

### 表格

| 功能 | 描述 | 状态 |
:| --- | --- | --- |
| 实时预览 | 边写边看效果 | ✅ |
| 主题切换 | 多种样式选择 | ✅ |
| 一键复制 | 快速导出带样式内容 | ✅ |
| 图片上传 | 本地图片转 base64 | ✅ |

---

💡 **小贴士**：使用快捷键 \`Ctrl+Enter\` 快速复制，\`Ctrl+K\` 清空内容。

开始你的创作之旅吧！🚀
`

// ─── 本地存储 + 历史版本 ───────────────────────────────────────
const STORAGE_KEY = 'qianqian-md-content'

function loadContent() {
  return localStorage.getItem(STORAGE_KEY) || DEFAULT_CONTENT
}
function saveContent(text) {
  localStorage.setItem(STORAGE_KEY, text)
}

// 历史版本
const historyStack = ref([])
const historyIndex = ref(-1)
const maxHistory = 50

function pushHistory(text) {
  if (historyIndex.value < historyStack.value.length - 1) {
    historyStack.value = historyStack.value.slice(0, historyIndex.value + 1)
  }
  if (historyStack.value[historyStack.value.length - 1] !== text) {
    historyStack.value.push(text)
    if (historyStack.value.length > maxHistory) {
      historyStack.value.shift()
    }
    historyIndex.value = historyStack.value.length - 1
  }
}

function handleUndo() {
  if (historyIndex.value > 0) {
    historyIndex.value--
    markdownText.value = historyStack.value[historyIndex.value]
  }
}

function handleRedo() {
  if (historyIndex.value < historyStack.value.length - 1) {
    historyIndex.value++
    markdownText.value = historyStack.value[historyIndex.value]
  }
}

// ─── 状态 ───────────────────────────────────────────
const currentThemeId = ref('readingNote')
const markdownText = ref(loadContent())
pushHistory(markdownText.value)

watch(markdownText, (newVal) => {
  saveContent(newVal)
  pushHistory(newVal)
})

watch(currentThemeId, (newVal) => {
  localStorage.setItem(STORAGE_KEY + '-theme', newVal)
})

onMounted(() => {
  const savedTheme = localStorage.getItem(STORAGE_KEY + '-theme')
  if (savedTheme) currentThemeId.value = savedTheme
})

// ─── 快捷工具栏函数 ───────────────────────────────────────
/** 插入成对符号（加粗、斜体等）*/
async function insertFormat(before, after) {
  const textarea = textareaRef.value
  if (!textarea) return
  const start = textarea.selectionStart
  const end = textarea.selectionEnd
  const selected = markdownText.value.substring(start, end)
  const newText = before + (selected || '文字') + after
  markdownText.value = markdownText.value.substring(0, start) + newText + markdownText.value.substring(end)
  await nextTick()
  textarea.setSelectionRange(start + before.length, start + before.length + (selected || '文字').length)
  textarea.focus()
}

/** 插入行级符号（标题、列表等）*/
async function insertLine(prefix) {
  const textarea = textareaRef.value
  if (!textarea) return
  const start = textarea.selectionStart
  let lineStart = start
  while (lineStart > 0 && markdownText.value[lineStart - 1] !== '\n') {
    lineStart--
  }
  markdownText.value = markdownText.value.substring(0, lineStart) + prefix + markdownText.value.substring(lineStart)
  await nextTick()
  textarea.setSelectionRange(lineStart + prefix.length, lineStart + prefix.length)
  textarea.focus()
}

const showHtmlModal = ref(false)
const showFullscreen = ref(false)
const toast = ref({ show: false, msg: '', type: 'success' })
const imageInputRef = ref(null)
const previewRef = ref(null)
const textareaRef = ref(null)

// ─── 滚动同步 ────────────────────────────────────────
let isSyncingFromEditor = false
let isSyncingFromPreview = false

function onEditorScroll() {
  if (isSyncingFromPreview) return
  if (!textareaRef.value || !previewRef.value) return
  isSyncingFromEditor = true
  const editor = textareaRef.value
  const preview = previewRef.value
  const ratio = editor.scrollTop / (editor.scrollHeight - editor.clientHeight || 1)
  preview.scrollTop = ratio * (preview.scrollHeight - preview.clientHeight)
  requestAnimationFrame(() => { isSyncingFromEditor = false })
}

function onPreviewScroll() {
  if (isSyncingFromEditor) return
  if (!textareaRef.value || !previewRef.value) return
  isSyncingFromPreview = true
  const editor = textareaRef.value
  const preview = previewRef.value
  const ratio = preview.scrollTop / (preview.scrollHeight - preview.clientHeight || 1)
  editor.scrollTop = ratio * (editor.scrollHeight - editor.clientHeight)
  requestAnimationFrame(() => { isSyncingFromPreview = false })
}

// ─── 计算 ────────────────────────────────────────────
const currentTheme = computed(() => themeList.find(t => t.id === currentThemeId.value) || themeList[0])

const renderedHtml = computed(() => parseMarkdown(markdownText.value))

const wordCount = computed(() => countWords(markdownText.value))

// 主题CSS变量字符串（用于预览区 style 属性）
const themeStyleObj = computed(() => currentTheme.value.styles)

// 生成内联样式的完整 HTML（用于复制/导出）
const styledHtml = computed(() => {
  return buildStyledHtml(renderedHtml.value, currentTheme.value)
})

// ─── 方法 ────────────────────────────────────────────

/** 构建带内联样式的 HTML（公众号兼容）*/
function buildStyledHtml(rawHtml, themeObj) {
  const theme = themeObj.styles
  const headingCenter = !!themeObj.headingCenter
  const fontFamily = theme['--base-font'] || 'sans-serif'
  const fontSize = theme['--base-size'] || '15px'
  const lineHeight = theme['--line-height'] || '1.8'
  const textColor = theme['--text-color'] || '#333'
  const headingColor = theme['--heading-color'] || '#333'
  const h1Size = theme['--heading1-size'] || '26px'
  const h2Size = theme['--heading2-size'] || '21px'
  const h3Size = theme['--heading3-size'] || '17px'
  const bqBg = theme['--blockquote-bg'] || '#f8f8f8'
  const bqBorder = theme['--blockquote-border'] || '#999'
  const bqColor = theme['--blockquote-color'] || '#555'
  const linkColor = theme['--link-color'] || '#007bff'
  const codeBg = theme['--code-bg'] || '#f4f4f4'
  const codeColor = theme['--code-color'] || '#333'
  const hrColor = theme['--hr-color'] || '#ddd'
  const tableHeaderBg = theme['--table-header-bg'] || '#f0f0f0'
  const tableBorder = theme['--table-border'] || '#ddd'
  const strongColor = theme['--strong-color'] || '#000'

  const parser = new DOMParser()
  const doc = parser.parseFromString(`<div id="root">${rawHtml}</div>`, 'text/html')
  const root = doc.getElementById('root')

  root.querySelectorAll('p').forEach(el => {
    el.style.cssText = `margin:0 0 14px;font-size:${fontSize};line-height:${lineHeight};color:${textColor};`
  })
  root.querySelectorAll('h1').forEach(el => {
    if (headingCenter) {
      el.style.cssText = `font-size:${h1Size};font-weight:bold;color:${headingColor};margin:20px 0 12px;text-align:center;letter-spacing:2px;`
    } else {
      el.style.cssText = `font-size:${h1Size};font-weight:bold;color:${headingColor};margin:20px 0 12px;padding-bottom:8px;border-bottom:2px solid ${headingColor};`
    }
  })
  root.querySelectorAll('h2').forEach(el => {
    if (headingCenter) {
      el.style.cssText = `font-size:${h2Size};font-weight:bold;color:${headingColor};margin:18px 0 10px;text-align:center;`
    } else {
      el.style.cssText = `font-size:${h2Size};font-weight:bold;color:${headingColor};margin:18px 0 10px;padding-left:10px;border-left:4px solid ${headingColor};`
    }
  })
  root.querySelectorAll('h3').forEach(el => {
    if (headingCenter) {
      el.style.cssText = `font-size:${h3Size};font-weight:bold;color:${headingColor};margin:14px 0 8px;text-align:center;`
    } else {
      el.style.cssText = `font-size:${h3Size};font-weight:bold;color:${headingColor};margin:14px 0 8px;`
    }
  })
  root.querySelectorAll('blockquote').forEach(el => {
    el.style.cssText = `margin:14px 0;padding:12px 16px;background:${bqBg};border-left:4px solid ${bqBorder};border-radius:0 6px 6px 0;color:${bqColor};font-style:italic;`
    el.querySelectorAll('p').forEach(p => { p.style.cssText = `margin:0;color:${bqColor};` })
  })
  root.querySelectorAll('strong').forEach(el => {
    el.style.cssText = `color:${strongColor};font-weight:bold;`
  })
  root.querySelectorAll('em').forEach(el => {
    el.style.cssText = `color:${theme['--em-color'] || textColor};font-style:italic;`
  })
  root.querySelectorAll('del').forEach(el => {
    el.style.cssText = `text-decoration:line-through;opacity:0.6;`
  })
  root.querySelectorAll('a').forEach(el => {
    el.style.cssText = `color:${linkColor};text-decoration:none;border-bottom:1px solid ${linkColor};`
  })
  root.querySelectorAll('code').forEach(el => {
    if (el.parentElement.tagName !== 'PRE') {
      el.style.cssText = `background:${codeBg};color:${codeColor};padding:2px 6px;border-radius:3px;font-size:13px;font-family:monospace;`
    }
  })
  root.querySelectorAll('pre').forEach(el => {
    el.style.cssText = `background:${codeBg};padding:14px 16px;border-radius:6px;overflow-x:auto;margin:14px 0;`
    const code = el.querySelector('code')
    if (code) code.style.cssText = `color:${codeColor};font-size:13px;font-family:monospace;line-height:1.6;`
  })
  root.querySelectorAll('hr').forEach(el => {
    el.style.cssText = `border:none;border-top:1px solid ${hrColor};margin:20px 0;`
  })
  root.querySelectorAll('ul').forEach(el => {
    el.style.cssText = `margin:8px 0 14px;padding-left:22px;`
  })
  root.querySelectorAll('ol').forEach(el => {
    el.style.cssText = `margin:8px 0 14px;padding-left:22px;`
  })
  root.querySelectorAll('li').forEach(el => {
    el.style.cssText = `margin:5px 0;font-size:${fontSize};line-height:${lineHeight};color:${textColor};`
    el.querySelectorAll('p').forEach(p => { p.style.margin = '0' })
  })
  root.querySelectorAll('table').forEach(el => {
    el.style.cssText = `width:100%;border-collapse:collapse;margin:14px 0;font-size:${fontSize};`
  })
  root.querySelectorAll('th').forEach(el => {
    el.style.cssText = `background:${tableHeaderBg};padding:8px 12px;border:1px solid ${tableBorder};font-weight:bold;text-align:left;color:${textColor};`
  })
  root.querySelectorAll('td').forEach(el => {
    el.style.cssText = `padding:8px 12px;border:1px solid ${tableBorder};color:${textColor};`
  })
  root.querySelectorAll('tr:nth-child(even) td').forEach(el => {
    el.style.background = bqBg
  })
  root.querySelectorAll('img').forEach(el => {
    el.style.cssText = `max-width:100%;display:block;margin:12px auto;border-radius:4px;`
  })

  return `<section style="font-family:${fontFamily};font-size:${fontSize};line-height:${lineHeight};color:${textColor};padding:20px;max-width:680px;margin:0 auto;word-break:break-word;">${root.innerHTML}</section>`
}

/** 显示 Toast 提示 */
function showToast(msg, type = 'success') {
  toast.value = { show: true, msg, type }
  setTimeout(() => { toast.value.show = false }, 2500)
}

/** 复制富文本（可直接粘贴到公众号）*/
async function handleCopyRich() {
  const html = styledHtml.value
  const blob = new Blob([html], { type: 'text/html' })
  try {
    const clipboardItem = new ClipboardItem({ 'text/html': blob })
    await navigator.clipboard.write([clipboardItem])
    showToast('✅ 已复制！直接粘贴到公众号编辑器即可')
  } catch (e) {
    if (previewRef.value) {
      const range = document.createRange()
      range.selectNodeContents(previewRef.value)
      const sel = window.getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
      document.execCommand('copy')
      sel.removeAllRanges()
      showToast('✅ 已复制！直接粘贴到公众号编辑器即可')
    } else {
      showToast('❌ 复制失败，请手动选中预览区复制', 'error')
    }
  }
}

/** 显示 HTML 代码弹窗 */
function handleShowHtml() {
  showHtmlModal.value = true
}

/** 复制 HTML 代码 */
async function handleCopyHtml() {
  try {
    await navigator.clipboard.writeText(styledHtml.value)
    showToast('✅ HTML 代码已复制')
  } catch {
    showToast('❌ 复制失败', 'error')
  }
}

/** 导出 Markdown */
function handleExportMd() {
  downloadFile(markdownText.value, '文章.md', 'text/markdown')
  showToast('✅ Markdown 文件已下载')
}

/** 导出 HTML */
function handleExportHtml() {
  const fullPage = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>公众号文章</title>
</head>
<body style="margin:0;padding:20px;background:#f5f5f5;">
${styledHtml.value}
</body>
</html>`
  downloadFile(fullPage, '文章.html', 'text/html')
  showToast('✅ HTML 文件已下载')
}

/** 清空内容 */
function handleClear() {
  if (confirm('确定要清空所有内容吗？')) {
    markdownText.value = ''
    showToast('内容已清空')
  }
}

/** 触发图片上传按钮 */
function triggerImageUpload() {
  imageInputRef.value?.click()
}

/** 图片上传处理 */
async function handleImageUpload(e) {
  const files = e.target.files
  if (!files || files.length === 0) return
  let inserted = 0
  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      showToast(`⚠️ 跳过非图片文件：${file.name}`, 'error')
      continue
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast(`⚠️ 图片过大：${file.name}（需小于5MB）`, 'error')
      continue
    }
    try {
      const base64 = await fileToBase64(file)
      const imgMd = `\n![${file.name.replace(/\.[^.]+$/, '')}](${base64})\n`
      markdownText.value += imgMd
      inserted++
    } catch (err) {
      showToast(`❌ 插入失败：${file.name}`, 'error')
    }
  }
  e.target.value = ''
  if (inserted > 0) {
    showToast(`✅ 已插入 ${inserted} 张图片`)
  }
}

/** 粘贴图片处理（从剪贴板粘贴）*/
async function handlePaste(e) {
  const items = e.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      e.preventDefault()
      const file = item.getAsFile()
      if (!file) continue
      if (file.size > 5 * 1024 * 1024) {
        showToast('⚠️ 图片过大，需小于5MB', 'error')
        return
      }
      try {
        const base64 = await fileToBase64(file)
        const imgMd = `\n![粘贴的图片](${base64})\n`
        const textarea = textareaRef.value
        if (textarea) {
          const start = textarea.selectionStart
          const end = textarea.selectionEnd
          const before = markdownText.value.substring(0, start)
          const after = markdownText.value.substring(end)
          markdownText.value = before + imgMd + after
          await nextTick()
          const newPos = start + imgMd.length
          textarea.setSelectionRange(newPos, newPos)
          textarea.focus()
        } else {
          markdownText.value += imgMd
        }
        showToast('✅ 图片已粘贴')
      } catch (err) {
        showToast('❌ 粘贴图片失败', 'error')
      }
      return
    }
  }
}

/** 键盘快捷键 */
function handleKeydown(e) {
  if (e.ctrlKey || e.metaKey) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleCopyRich()
    } else if (e.key === 'k' || e.key === 'K') {
      e.preventDefault()
      handleClear()
    } else if (e.key === 'b' || e.key === 'B') {
      e.preventDefault()
      insertFormat('**', '**')
    } else if (e.key === 'i' || e.key === 'I') {
      e.preventDefault()
      insertFormat('*', '*')
    } else if (e.key === 'z' || e.key === 'Z') {
      e.preventDefault()
      handleUndo()
    } else if ((e.key === 'y' || e.key === 'Y') && !e.shiftKey) {
      e.preventDefault()
      handleRedo()
    }
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="app" :class="{ 'dark-mode': isDark }">
    <!-- ── 顶部导航 ── -->
    <header class="header">
      <div class="header-left">
        <!-- 主页按钮 -->
        <button class="logo-btn" @click="currentPage = 'nav'" :class="{ active: currentPage === 'nav' }">
          🌟 工作台
        </button>
        <!-- 页面导航 -->
        <nav class="page-tabs">
          <button
            class="page-tab"
            :class="{ active: currentPage === 'wechat' }"
            @click="currentPage = 'wechat'"
          >✍️ 公众号排版</button>
          <button
            class="page-tab"
            :class="{ active: currentPage === 'xhs-text' }"
            @click="currentPage = 'xhs-text'"
          >📝 小红书文字</button>
          <button
            class="page-tab"
            :class="{ active: currentPage === 'xhs-mixed' }"
            @click="currentPage = 'xhs-mixed'"
          >🖼️ 小红书图文</button>
        </nav>
      </div>

      <!-- 公众号排版工具栏（仅在 wechat 页显示）-->
      <div class="header-center" v-if="currentPage === 'wechat'">
        <div class="theme-tabs">
          <button
            v-for="t in themeList"
            :key="t.id"
            :class="['theme-tab', { active: currentThemeId === t.id }]"
            @click="currentThemeId = t.id"
          >{{ t.name }}</button>
        </div>
      </div>

      <div class="header-right" v-if="currentPage === 'wechat'">
        <button class="btn btn-primary" @click="handleCopyRich" title="Ctrl+Enter">
          📋 复制
        </button>
        <button class="btn btn-outline" @click="handleShowHtml" title="查看HTML">
          &lt;/&gt;
        </button>
        <div class="dropdown">
          <button class="btn btn-outline">⬇ 更多</button>
          <div class="dropdown-menu">
            <div class="dropdown-item" @click="handleExportMd">📄 导出 .md</div>
            <div class="dropdown-item" @click="handleExportHtml">🌐 导出 .html</div>
            <div class="dropdown-divider"></div>
            <div class="dropdown-item danger" @click="handleClear">🗑 清空</div>
          </div>
        </div>
      </div>
    </header>

    <!-- ── 公众号排版页 ── -->
    <template v-if="currentPage === 'wechat'">
      <!-- 快捷工具栏 -->
      <div class="toolbar">
        <button class="tool-btn" @click="insertFormat('**', '**')" title="加粗 (Ctrl+B)"><b>B</b></button>
        <button class="tool-btn" @click="insertFormat('*', '*')" title="斜体 (Ctrl+I)"><i>I</i></button>
        <button class="tool-btn" @click="insertFormat('~~', '~~')" title="删除线"><s>S</s></button>
        <span class="toolbar-divider"></span>
        <button class="tool-btn" @click="insertLine('# ')" title="标题">H</button>
        <button class="tool-btn" @click="insertLine('> ')" title="引用">❝</button>
        <button class="tool-btn" @click="insertLine('- ')" title="无序列表">•</button>
        <button class="tool-btn" @click="insertLine('1. ')" title="有序列表">1.</button>
        <span class="toolbar-divider"></span>
        <button class="tool-btn" @click="insertLine('[文字](链接)')" title="链接">🔗</button>
        <button class="tool-btn" @click="triggerImageUpload" title="插入图片">🖼</button>
        <button class="tool-btn" @click="insertLine('```\n\n```')" title="代码块"><code>&lt;/&gt;</code></button>
        <button class="tool-btn" @click="insertLine('---')" title="分割线">—</button>
        <span class="toolbar-divider"></span>
        <button class="tool-btn" @click="handleUndo" title="撤销 (Ctrl+Z)">↩</button>
        <button class="tool-btn" @click="handleRedo" title="重做 (Ctrl+Y)">↪</button>
      </div>

      <!-- 主体双栏 -->
      <main class="main">
        <!-- 左栏：编辑器 -->
        <section class="panel editor-panel">
          <div class="panel-header">
            <span>✏️ Markdown 编辑器</span>
            <div class="panel-actions">
              <button class="tool-btn" title="上传图片" @click="triggerImageUpload">🖼 插入图片</button>
              <input ref="imageInputRef" type="file" accept="image/*" multiple style="display:none" @change="handleImageUpload" />
            </div>
          </div>
          <textarea
            ref="textareaRef"
            v-model="markdownText"
            class="editor-textarea"
            placeholder="在这里输入 Markdown 内容..."
            spellcheck="false"
            @scroll="onEditorScroll"
            @paste="handlePaste"
          ></textarea>
          <div class="panel-footer">
            <span>{{ wordCount.chars }} 字 · {{ wordCount.words }} 字符</span>
            <span class="hint">Ctrl+Enter 复制 · Ctrl+K 清空</span>
          </div>
        </section>

        <!-- 右栏：预览 -->
        <section class="panel preview-panel">
          <div class="panel-header">
            <span>👀 预览效果</span>
            <button class="tool-btn" @click="showFullscreen = true">🔍 全屏预览</button>
          </div>
          <div
            ref="previewRef"
            class="preview-content"
            :class="{ 'heading-center': currentTheme.headingCenter }"
            :style="themeStyleObj"
            v-html="renderedHtml"
            @scroll="onPreviewScroll"
          ></div>
        </section>
      </main>

      <!-- 底部状态栏 -->
      <footer class="status-bar">
        <span>📝 {{ currentTheme.name }}</span>
        <span>✨ 支持一键复制到微信公众号编辑器</span>
      </footer>
    </template>

    <!-- ── 导航主页 ── -->
    <div v-else-if="currentPage === 'nav'" class="page-container">
      <NavPage @navigate="currentPage = $event" />
    </div>

    <!-- ── 小红书纯文字排版 ── -->
    <div v-else-if="currentPage === 'xhs-text'" class="page-container">
      <XhsPage initialTab="text" />
    </div>

    <!-- ── 小红书图文混排 ── -->
    <div v-else-if="currentPage === 'xhs-mixed'" class="page-container">
      <XhsPage initialTab="mixed" />
    </div>

    <!-- ── HTML 代码弹窗 ── -->
    <div v-if="showHtmlModal" class="modal-overlay" @click.self="showHtmlModal = false">
      <div class="modal">
        <div class="modal-header">
          <span>📄 HTML 代码</span>
          <button class="modal-close" @click="showHtmlModal = false">✕</button>
        </div>
        <div class="modal-body">
          <pre class="html-code">{{ styledHtml }}</pre>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" @click="handleCopyHtml">📋 复制 HTML 代码</button>
          <button class="btn btn-outline" @click="showHtmlModal = false">关闭</button>
        </div>
      </div>
    </div>

    <!-- ── 全屏预览弹窗 ── -->
    <div v-if="showFullscreen" class="modal-overlay fullscreen-overlay" @click.self="showFullscreen = false">
      <div class="fullscreen-modal">
        <div class="modal-header">
          <span>🔍 全屏预览 · {{ currentTheme.name }}</span>
          <button class="modal-close" @click="showFullscreen = false">✕</button>
        </div>
        <div class="fullscreen-body">
          <div
            class="preview-content fullscreen-preview"
            :class="{ 'heading-center': currentTheme.headingCenter }"
            :style="themeStyleObj"
            v-html="renderedHtml"
          ></div>
        </div>
      </div>
    </div>

    <!-- ── Toast 提示 ── -->
    <transition name="toast">
      <div v-if="toast.show" :class="['toast', toast.type]">{{ toast.msg }}</div>
    </transition>
  </div>
</template>

<style scoped>
/* ── 全局重置 & 变量 ── */
.app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f0f2f8;
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
  overflow: hidden;
}

/* ── 页面容器（导航页/小红书页）── */
.page-container {
  flex: 1;
  overflow-y: auto;
  background: #f5f5f7;
}

/* ── 顶部导航 ── */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  height: 52px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  flex-shrink: 0;
  gap: 12px;
  box-shadow: 0 2px 12px rgba(102,126,234,0.4);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 主页logo按钮 */
.logo-btn {
  padding: 6px 14px;
  border-radius: 20px;
  border: 1.5px solid rgba(255,255,255,0.6);
  background: transparent;
  color: rgba(255,255,255,0.9);
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  transition: all 0.2s;
}
.logo-btn:hover { background: rgba(255,255,255,0.2); }
.logo-btn.active { background: #fff; color: #764ba2; border-color: #fff; }

/* 页面标签 */
.page-tabs {
  display: flex;
  gap: 4px;
}
.page-tab {
  padding: 5px 12px;
  border-radius: 20px;
  border: 1.5px solid rgba(255,255,255,0.4);
  background: transparent;
  color: rgba(255,255,255,0.8);
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
  transition: all 0.2s;
}
.page-tab:hover { background: rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.6); }
.page-tab.active { background: rgba(255,255,255,0.25); color: #fff; border-color: rgba(255,255,255,0.8); font-weight: 600; }

.header-center { flex: 1; display: flex; justify-content: center; overflow-x: auto; scrollbar-width: none; }
.header-center::-webkit-scrollbar { display: none; }
.theme-tabs { display: flex; gap: 6px; }
.theme-tab {
  padding: 5px 12px;
  border-radius: 20px;
  border: 1.5px solid rgba(255,255,255,0.5);
  background: transparent;
  color: rgba(255,255,255,0.85);
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
  transition: all 0.2s;
}
.theme-tab:hover { background: rgba(255,255,255,0.2); }
.theme-tab.active { background: #fff; color: #764ba2; font-weight: 600; border-color: #fff; }
.header-right { display: flex; gap: 8px; flex-shrink: 0; }

/* ── 深色模式 ── */
.app.dark-mode { background: #1a1a2e; color: #e0e0e0; }
.app.dark-mode .header { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); box-shadow: 0 2px 12px rgba(0,0,0,0.4); }
.app.dark-mode .panel { background: #252542; box-shadow: 0 2px 12px rgba(0,0,0,0.3); }
.app.dark-mode .panel-header { background: #1e1e38; border-color: #333355; color: #c0c0d0; }
.app.dark-mode .panel-footer { background: #1e1e38; border-color: #333355; color: #888; }
.app.dark-mode .editor-textarea { background: #252542; color: #e0e0e0; }
.app.dark-mode .editor-textarea::placeholder { color: #666; }
.app.dark-mode .tool-btn { background: #333355; border-color: #444466; color: #c0c0d0; }
.app.dark-mode .tool-btn:hover { background: #4a4a6a; border-color: #666688; color: #fff; }
.app.dark-mode .status-bar { background: #1e1e38; border-color: #333355; color: #888; }
.app.dark-mode .modal { background: #252542; }
.app.dark-mode .modal-header { background: #1e1e38; border-color: #333355; color: #e0e0e0; }
.app.dark-mode .modal-body { background: #252542; }
.app.dark-mode .modal-footer { background: #1e1e38; border-color: #333355; }
.app.dark-mode .html-code { background: #1a1a2e; color: #e0e0e0; }
.app.dark-mode .fullscreen-modal { background: #1a1a2e; }
.app.dark-mode .fullscreen-body { background: #1a1a2e; }
.app.dark-mode .dropdown-menu { background: #252542; border: 1px solid #333355; }
.app.dark-mode .dropdown-item { color: #e0e0e0; }
.app.dark-mode .dropdown-item:hover { background: #333355; color: #fff; }
.app.dark-mode .dropdown-divider { background: #333355; }
.app.dark-mode .toolbar { background: #1e1e38; border-color: #333355; }
.app.dark-mode .toolbar-divider { background: #333355; }

/* ── 快捷工具栏 ── */
.toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  background: #fff;
  border-bottom: 1px solid #eee;
  flex-shrink: 0;
}
.toolbar-divider { width: 1px; height: 20px; background: #eee; margin: 0 6px; }

/* ── 按钮 ── */
.btn {
  padding: 6px 14px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s;
  white-space: nowrap;
}
.btn-primary { background: #fff; color: #764ba2; font-weight: 700; }
.btn-primary:hover { background: #f0e8ff; transform: translateY(-1px); }
.btn-outline { background: rgba(255,255,255,0.15); color: #fff; border: 1px solid rgba(255,255,255,0.5); }
.btn-outline:hover { background: rgba(255,255,255,0.25); }

/* ── 下拉菜单 ── */
.dropdown { position: relative; }
.dropdown-menu {
  display: none;
  position: absolute;
  top: 110%;
  right: 0;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
  min-width: 160px;
  z-index: 100;
  overflow: hidden;
}
.dropdown:hover .dropdown-menu { display: block; }
.dropdown-item {
  padding: 10px 16px;
  cursor: pointer;
  color: #333;
  font-size: 13px;
  transition: background 0.15s;
  display: flex;
  align-items: center;
  gap: 8px;
}
.dropdown-item:hover { background: #f5f0ff; color: #764ba2; }
.dropdown-divider { height: 1px; background: #eee; margin: 4px 0; }
.dropdown-item.danger:hover { background: #ffeaea; color: #e53935; }

/* ── 主体双栏 ── */
.main { display: flex; flex: 1; gap: 12px; padding: 12px; overflow: hidden; }
.panel {
  flex: 1;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-bottom: 1px solid #eee;
  font-weight: 600;
  color: #444;
  font-size: 14px;
  flex-shrink: 0;
}
.panel-footer {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 8px 16px;
  border-top: 1px solid #eee;
  font-size: 12px;
  color: #888;
  flex-shrink: 0;
}
.hint { margin-left: auto; color: #aaa; }
.tool-btn {
  padding: 4px 10px;
  border-radius: 5px;
  border: 1px solid #ddd;
  background: #fafafa;
  cursor: pointer;
  font-size: 12px;
  color: #555;
  transition: all 0.2s;
  line-height: 1.4;
}
.tool-btn:hover { background: #f0e8ff; border-color: #c4a4e8; color: #764ba2; }
.tool-btn code { font-family: monospace; font-size: 11px; background: none; padding: 0; }

/* ── 编辑器 ── */
.editor-textarea {
  flex: 1;
  border: none;
  outline: none;
  resize: none;
  padding: 16px;
  font-size: 14px;
  line-height: 1.8;
  color: #333;
  font-family: "PingFang SC", "Microsoft YaHei", "Courier New", monospace;
  background: #fff;
}
.editor-textarea::placeholder { color: #bbb; }

/* ── 预览区 ── */
.preview-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px 28px;
  background: var(--bg-color, #fff);
  font-family: var(--base-font, sans-serif);
  font-size: var(--base-size, 15px);
  line-height: var(--line-height, 1.9);
  color: var(--text-color, #333);
  word-break: break-word;
}
.preview-content :deep(h1) { font-size: var(--heading1-size, 26px); font-weight: 800; color: var(--heading-color); margin: 24px 0 14px; padding-bottom: 10px; border-bottom: 2px solid var(--heading-color); letter-spacing: 0.5px; line-height: 1.4; }
.preview-content :deep(h2) { font-size: var(--heading2-size, 21px); font-weight: 700; color: var(--heading-color); margin: 22px 0 12px; padding-left: 12px; border-left: 4px solid var(--heading-color); line-height: 1.4; }
.preview-content :deep(h3) { font-size: var(--heading3-size, 17px); font-weight: 700; color: var(--heading-color); margin: 18px 0 8px; line-height: 1.4; }
.preview-content :deep(h4), .preview-content :deep(h5), .preview-content :deep(h6) { font-weight: bold; color: var(--heading-color); margin: 12px 0 6px; }
.preview-content :deep(p) { margin: 0 0 14px; font-size: var(--base-size); line-height: var(--line-height); color: var(--text-color); }
.preview-content :deep(blockquote) { margin: 14px 0; padding: 12px 16px; background: var(--blockquote-bg); border-left: 4px solid var(--blockquote-border); border-radius: 0 6px 6px 0; color: var(--blockquote-color); font-style: italic; }
.preview-content :deep(blockquote p) { margin: 0; color: var(--blockquote-color); }
.preview-content :deep(strong) { color: var(--strong-color); font-weight: bold; }
.preview-content :deep(em) { color: var(--em-color); font-style: italic; }
.preview-content :deep(del) { text-decoration: line-through; opacity: 0.6; }
.preview-content :deep(a) { color: var(--link-color); text-decoration: none; border-bottom: 1px solid var(--link-color); }
.preview-content :deep(code) { background: var(--code-bg); color: var(--code-color); padding: 2px 6px; border-radius: 3px; font-size: 13px; font-family: monospace; }
.preview-content :deep(pre) { background: var(--code-bg); padding: 14px 16px; border-radius: 6px; overflow-x: auto; margin: 14px 0; }
.preview-content :deep(pre code) { background: none; padding: 0; color: var(--code-color); font-size: 13px; line-height: 1.6; }
.preview-content :deep(hr) { border: none; border-top: 1px solid var(--hr-color); margin: 20px 0; }
.preview-content :deep(ul), .preview-content :deep(ol) { margin: 8px 0 14px; padding-left: 22px; }
.preview-content :deep(li) { margin: 5px 0; color: var(--text-color); }
.preview-content :deep(li p) { margin: 0; }
.preview-content :deep(ul li::marker) { color: var(--li-marker-color); }
.preview-content :deep(ol li::marker) { color: var(--li-marker-color); }
.preview-content :deep(table) { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: var(--base-size); }
.preview-content :deep(th) { background: var(--table-header-bg); padding: 8px 12px; border: 1px solid var(--table-border); font-weight: bold; text-align: left; color: var(--text-color); }
.preview-content :deep(td) { padding: 8px 12px; border: 1px solid var(--table-border); color: var(--text-color); }
.preview-content :deep(tr:nth-child(even) td) { background: var(--blockquote-bg); }
.preview-content :deep(img) { max-width: 100%; display: block; margin: 12px auto; border-radius: 4px; }

/* ── 底部状态栏 ── */
.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 20px;
  background: #fff;
  border-top: 1px solid #eee;
  font-size: 12px;
  color: #888;
  flex-shrink: 0;
}

/* ── 弹窗通用 ── */
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 999; display: flex; align-items: center; justify-content: center; }
.modal { background: #fff; border-radius: 12px; width: 760px; max-width: 95vw; max-height: 80vh; display: flex; flex-direction: column; box-shadow: 0 10px 40px rgba(0,0,0,0.2); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; border-bottom: 1px solid #eee; font-weight: 600; font-size: 15px; }
.modal-close { background: none; border: none; cursor: pointer; font-size: 16px; color: #888; padding: 2px 6px; border-radius: 4px; }
.modal-close:hover { background: #f5f5f5; }
.modal-body { flex: 1; overflow-y: auto; padding: 16px 20px; }
.modal-footer { display: flex; gap: 10px; padding: 14px 20px; border-top: 1px solid #eee; justify-content: flex-end; }
.html-code { background: #f8f8f8; padding: 14px; border-radius: 6px; font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-all; color: #333; margin: 0; font-family: monospace; max-height: 50vh; overflow-y: auto; }

/* ── 全屏预览 ── */
.fullscreen-overlay { align-items: flex-start; }
.fullscreen-modal { background: #f0f2f8; width: 100%; height: 100%; display: flex; flex-direction: column; }
.fullscreen-body { flex: 1; overflow-y: auto; display: flex; justify-content: center; padding: 20px; }
.fullscreen-preview { max-width: 680px; width: 100%; background: var(--bg-color, #fff); padding: 30px; border-radius: 12px; box-shadow: 0 2px 20px rgba(0,0,0,0.1); height: fit-content; }

/* ── 标题居中样式 ── */
.heading-center :deep(h1) { text-align: center !important; border-bottom: none !important; padding-bottom: 0 !important; letter-spacing: 2px; padding: 8px 0 !important; border-top: 2px solid var(--heading-color) !important; border-bottom: 2px solid var(--heading-color) !important; }
.heading-center :deep(h2) { text-align: center !important; border-left: none !important; padding-left: 0 !important; position: relative; padding-bottom: 8px !important; }
.heading-center :deep(h2)::after { content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 40px; height: 3px; background: var(--heading-color); border-radius: 2px; }
.heading-center :deep(h3) { text-align: center !important; display: flex; align-items: center; justify-content: center; gap: 8px; }
.heading-center :deep(h3)::before, .heading-center :deep(h3)::after { content: '◆'; font-size: 8px; color: var(--heading-color); opacity: 0.6; }

/* ── Toast ── */
.toast { position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%); background: #333; color: #fff; padding: 10px 22px; border-radius: 24px; font-size: 14px; z-index: 9999; white-space: nowrap; box-shadow: 0 4px 16px rgba(0,0,0,0.2); }
.toast.error { background: #e53935; }
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(12px); }
</style>
