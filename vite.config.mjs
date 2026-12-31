import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { execFileSync } from 'node:child_process'
import { resolve, sep } from 'node:path'
export default defineConfig({
  root: 'site',
  base: './',
  server: { host: '127.0.0.1', port: 4174 },
  build: { outDir: '../preview', emptyOutDir: true },
  plugins: [
    react(),
    tailwind(),
    {
      name: 'logos-source',
      configureServer(server) {
        const dir = resolve('assets')
        server.watcher.add(dir)
        let timer
        server.watcher.on('all', (_, file) => {
          if (!resolve(file).startsWith(dir + sep)) return
          clearTimeout(timer)
          timer = setTimeout(() => {
            try {
              execFileSync(process.execPath, ['scripts/build.mjs'], {
                stdio: 'inherit',
              })
              server.ws.send({ type: 'full-reload' })
            } catch {
              server.config.logger.error('Check assets and metadata')
            }
          }, 200)
        })
      },
    },
  ],
})
