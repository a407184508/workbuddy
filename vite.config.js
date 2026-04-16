import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  base: '/workbuddy/',
  plugins: [vue()],
  server: {
    proxy: {
      // 搜狗微信搜索代理
      '/api/sogou': {
        target: 'https://weixin.sogou.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/sogou/, ''),
      },
    },
  },
})
