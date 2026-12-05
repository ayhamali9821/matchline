import { defineConfig } from 'vite'
import path from 'path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

const __dirname = path.dirname(fileURLToPath(import.meta.url))


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // /api goes to the backend in development (same origin, so the session cookie works).
  server: { proxy: { '/api': { target: process.env.VITE_API_TARGET ?? 'http://localhost:3000', changeOrigin: true } } },

  build: {
    sourcemap: false, // never ship source maps: the original files stay off the site
    chunkSizeWarningLimit: 400, // kB; a bigger file means something heavy slipped into it
    rollupOptions: {
      output: {
        // One file per role for its pages, and the heavy libraries apart, so each visitor
        // downloads only what their pages use and libraries stay cached between releases.
        manualChunks(id) {
          const p = id.split(path.sep).join('/')
          if (p.includes('/node_modules/')) {
            if (/\/node_modules\/(react|react-dom|react-router|scheduler)\//.test(p)) return 'react'
            if (/\/node_modules\/(recharts|d3-[^/]+|victory-vendor)\//.test(p)) return 'charts'
            if (/\/node_modules\/(motion|framer-motion|motion-dom|motion-utils)\//.test(p)) return 'motion'
            // Other libraries (Radix, icons, dates): one cached file shared by every page.
            return 'vendor'
          }
          // The admin login page stays out of the admin file: only a signed-in admin downloads that.
          if (p.endsWith('/pages/admin/AdminLogin.tsx')) return undefined
          if (/\/src\/app\/(pages\/admin|portals\/AdminPortal|components\/admin|api\/adminData)/.test(p)) return 'admin'
          if (/\/src\/app\/(pages\/student|portals\/StudentPortal|components\/student)\//.test(p) || p.includes('/portals/StudentPortal')) return 'student'
          if (/\/src\/app\/(pages\/company|portals\/CompanyPortal|components\/company)\//.test(p) || p.includes('/portals/CompanyPortal')) return 'company'
          // Everything else in the app (layout, shared components, data, API client) is shared.
          if (p.includes('/src/') && !/\/src\/app\/pages\/[^/]+\.tsx$/.test(p)) return 'app'
          return undefined
        },
      },
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
