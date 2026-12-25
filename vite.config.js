import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readdirSync } from 'node:fs'

// writes offline.json: every file a visitor's device saves so the site works without internet (src/lib/offline.js)
function offlineList() {
  const files = (dir) => readdirSync(`public/${dir}`, { withFileTypes: true }).filter((f) => f.isFile()).map((f) => `/${dir ? `${dir}/` : ''}${f.name}`)
  const folders = (dir) => readdirSync(`public/${dir}`, { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name)
  // every film of a design, in the wide (d) or tall (m) set. Phones play every second frame and the last one.
  const film = (dir, set) => folders(dir).flatMap((name) => {
    if (name !== set) return name === 'd' || name === 'm' ? [] : film(`${dir}/${name}`, set)
    const all = files(`${dir}/${name}`).sort()
    return set === 'd' ? all : all.filter((f, i) => i === all.length - 1 || Number(f.match(/f(\d+)\.webp$/)[1]) % 2)
  })
  return {
    name: 'offline-list',
    apply: 'build',
    generateBundle(_, bundle) {
      const designs = folders('').filter((d) => folders(d).includes('frames'))
      const list = {
        // the admin needs the internet anyway
        assets: Object.keys(bundle).filter((f) => f.startsWith('assets/') && !/\/(Admin|Analytics|Pip|Sky|Templates)-/.test(f)).map((f) => `/${f}`),
        files: ['', 'icons', 'door', ...designs].flatMap(files).filter((f) => /\.(webp|png|svg|ico)$|manifest\.json$/.test(f)),
        frames: Object.fromEntries(designs.map((d) => [d, { d: film(`${d}/frames`, 'd'), m: film(`${d}/frames`, 'm') }])),
      }
      this.emitFile({ type: 'asset', fileName: 'offline.json', source: JSON.stringify(list) })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineList()],
})