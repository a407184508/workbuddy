/**
 * 将本地图片文件转换为 base64
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve(e.target.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * 统计字数（中文按字计，英文按词计）
 */
export function countWords(text) {
  if (!text) return { chars: 0, words: 0 }
  const chars = text.replace(/\s/g, '').length
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  return { chars, words }
}

/**
 * 下载文件
 */
export function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * 复制富文本到剪贴板（带样式，可直接粘贴到公众号编辑器）
 */
export async function copyRichText(htmlContent, styleVars = {}) {
  try {
    // 构造完整带样式的HTML内容
    const styleString = Object.entries(styleVars)
      .map(([k, v]) => `${k}:${v}`)
      .join(';')

    const fullHtml = `<div style="${styleString}">${htmlContent}</div>`

    // 尝试使用 Clipboard API 写入富文本
    const blob = new Blob([fullHtml], { type: 'text/html' })
    const clipboardItem = new ClipboardItem({ 'text/html': blob })
    await navigator.clipboard.write([clipboardItem])
    return true
  } catch (e) {
    // 降级方案：使用 execCommand
    try {
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = htmlContent
      tempDiv.style.position = 'fixed'
      tempDiv.style.opacity = '0'
      tempDiv.style.pointerEvents = 'none'
      document.body.appendChild(tempDiv)

      const range = document.createRange()
      range.selectNode(tempDiv)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      document.execCommand('copy')
      selection.removeAllRanges()
      document.body.removeChild(tempDiv)
      return true
    } catch (e2) {
      return false
    }
  }
}
