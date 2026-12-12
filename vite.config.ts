import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // 新版本发布后自动接管并刷新，保证装成应用后不会一直跑旧代码
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.png',
        'icons/apple-touch-icon.png',
        'textures/stardust.png',
      ],
      manifest: {
        id: '/',
        name: 'EARTH724 · 地球新闻',
        short_name: 'EARTH724',
        description: 'One Globe. Infinite News. 地点 · 时间 · 事件 = 新闻',
        lang: 'zh-CN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        orientation: 'any',
        background_color: '#000000',
        theme_color: '#000000',
        categories: ['news', 'education'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
        // maplibre 的 chunk 体积较大，放宽预缓存体积上限
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // 卫星底图与地名瓦片：先给缓存，后台更新，离线时仍能看到已浏览过的区域
            urlPattern: /^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'arcgis-tiles',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Supabase 数据：优先联网，断网时回退到上次的数据
            urlPattern: /^https:\/\/ubiiazlklbqyszdazdzf\.supabase\.co\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-api',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 7, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      // 开发模式下不注册 Service Worker，避免缓存干扰调试
      devOptions: { enabled: false },
    }),
  ],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'maplibre': ['maplibre-gl'],
          'supabase': ['@supabase/supabase-js'],
        }
      }
    }
  }
})
