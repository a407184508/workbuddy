import { marked } from 'marked'

// marked 配置：gfm + 换行支持
marked.use({ gfm: true, breaks: true })

/**
 * 解析 Markdown → HTML，并对图片和链接注入样式
 * 采用后处理方式，避免自定义渲染器与 marked 版本的兼容性问题
 */
export function parseMarkdown(md) {
  const raw = marked.parse(md || '')
  // 后处理：给所有 img 添加响应式样式
  const withImgStyle = raw.replace(
    /<img\s+([^>]*?)>/gi,
    (match, attrs) => {
      // 如果已有 style 属性，追加；否则加 style
      if (/\bstyle="/.test(attrs)) {
        return match.replace(/style="([^"]*)"/, 'style="$1;max-width:100%;display:block;margin:12px auto;border-radius:4px;"')
      }
      return `<img ${attrs} style="max-width:100%;display:block;margin:12px auto;border-radius:4px;" />`
    }
  )
  // 后处理：给所有 a 添加链接样式（不要加 /> 自闭合，会破坏 </a>）
  const withLinkStyle = withImgStyle.replace(
    /<a\s+([^>]+)>/gi,
    (match, attrs) => {
      // 去掉已有的 style 属性中的 color/underline，避免重复
      const cleanAttrs = attrs.replace(/\s*style="[^"]*"/, '')
      return `<a ${cleanAttrs} style="color:var(--link-color, #007bff);text-decoration:none;border-bottom:1px solid var(--link-color, #007bff);">`
    }
  )
  return withLinkStyle
}
