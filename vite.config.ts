import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const ASSET_EXTENSIONS = new Set(['.webp', '.png', '.jpg', '.jpeg'])

function scanPublicAssets(publicDir: string): string[] {
  const assetsRoot = path.join(publicDir, 'assets')
  if (!fs.existsSync(assetsRoot)) return []

  const results: string[] = []
  const walk = (dir: string) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (ASSET_EXTENSIONS.has(ext)) {
          const rel = path.relative(publicDir, fullPath).replace(/\\/g, '/')
          results.push(rel)
        }
      }
    }
  }
  walk(assetsRoot)
  results.sort()
  return results
}

function publicAssetsManifestPlugin(): Plugin {
  const virtualId = 'virtual:public-assets'
  const resolvedId = '\0' + virtualId
  let publicDir = path.resolve(__dirname, 'public')

  return {
    name: 'public-assets-manifest',
    configResolved(config) {
      publicDir = config.publicDir
    },
    resolveId(id) {
      if (id === virtualId) return resolvedId
      return null
    },
    load(id) {
      if (id !== resolvedId) return null
      const assets = scanPublicAssets(publicDir)
      return `export const existingAssets = ${JSON.stringify(assets)};\nexport const existingAssetSet = new Set(existingAssets);\n`
    },
    configureServer(server) {
      const assetsDir = path.join(publicDir, 'assets')
      if (fs.existsSync(assetsDir)) {
        server.watcher.add(assetsDir)
      }
      const invalidate = (filePath: string) => {
        if (filePath.includes(path.sep + 'public' + path.sep + 'assets')) {
          const mod = server.moduleGraph.getModuleById(resolvedId)
          if (mod) {
            server.moduleGraph.invalidateModule(mod)
            server.ws.send({ type: 'full-reload' })
          }
        }
      }
      server.watcher.on('add', invalidate)
      server.watcher.on('unlink', invalidate)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), publicAssetsManifestPlugin()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
          motion: ['gsap', 'lenis'],
        },
      },
    },
  },
})
