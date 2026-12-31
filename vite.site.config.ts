import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { csp } from './vite.csp.ts'
import { CYBER_API_URL } from './site/links.ts'

// The game's own files that the site's 3D scenes and the presentation (site/slides) ask for under <base>/assets/: served
// in development and copied into the build, so the site needs no second copy in the repository.
const GAME = 'public/assets/'
const FILES = ['models/rig.glb', 'models/fight.glb', ...readdirSync(`${GAME}audio`).filter((f) => /^(sfx-.*|amb-crowd|music-(title|duel|cyber|arena))\.mp3$/.test(f)).map((f) => `audio/${f}`)]
const MANIFEST = JSON.stringify(FILES.filter((f) => f.startsWith('audio/')).map((f) => f.slice(6)))
const gameFiles: Plugin = {
  name: 'game-files',
  configureServer(server) {
    server.middlewares.use('/eduventure-team/assets', (req, res, next) => {
      const file = req.url!.split('?')[0].slice(1)
      if (file === 'audio/manifest.json') return void res.end(MANIFEST)
      if (!FILES.includes(file)) return next()
      res.setHeader('Content-Type', file.endsWith('.glb') ? 'model/gltf-binary' : 'audio/mpeg')
      res.end(readFileSync(GAME + file))
    })
  },
  generateBundle() {
    for (const f of FILES) this.emitFile({ type: 'asset', fileName: `assets/${f}`, source: readFileSync(GAME + f) })
    this.emitFile({ type: 'asset', fileName: 'assets/audio/manifest.json', source: MANIFEST })
  },
}

// The website at https://syedfaris04.github.io/eduventure-team/ (the game lives beside it in play/) and the presentation
// in slides/. npm run build:site
export default defineConfig({
  root: 'site',
  base: '/eduventure-team/',
  cacheDir: '../node_modules/.vite-site', // its own cache: the game's dev server rewrites the shared one while both run
  plugins: [react(), tailwindcss(), gameFiles, csp([], [CYBER_API_URL])],
  build: { outDir: '../dist-site', emptyOutDir: true, rollupOptions: { input: ['site/index.html', 'site/slides/index.html'] } },
  server: { port: 5175 },
})
