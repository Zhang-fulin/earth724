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
      // manifest 交给 public/manifest.webmanifest 静态文件管理（见该文件）。
      // 不用插件生成，是因为插件会把它塞进 Service Worker 预缓存，
      // 改名后旧 SW 仍会返回旧名字，手机上要等很久才生效。
      manifest: false,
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
