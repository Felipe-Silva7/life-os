import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'Life OS - Personal Operating System',
        short_name: 'Life OS',
        description: 'Sistema Integrado de Gestão Pessoal, Finanças, Treinos e Leituras',
        theme_color: '#09090b',
        background_color: '#09090b',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ],
        shortcuts: [
          {
            name: 'Widget Rápido (Creatina/Whey)',
            short_name: 'Widget',
            description: 'Marcar creatina, whey e hábitos em 1 clique',
            url: '/quick-check',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }]
          },
          {
            name: 'Registrar Finanças',
            short_name: 'Finanças',
            description: 'Adicionar despesa ou receita',
            url: '/finance',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }]
          },
          {
            name: 'Treino de Academia',
            short_name: 'Treinos',
            description: 'Iniciar sessão de treino',
            url: '/gym',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }]
          },
          {
            name: 'Biblioteca & Leitura',
            short_name: 'Leitura',
            description: 'Registrar páginas lidas',
            url: '/library',
            icons: [{ src: 'pwa-192x192.png', sizes: '192x192' }]
          }
        ]
      }
    })
  ],
})