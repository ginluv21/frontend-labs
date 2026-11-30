import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { handleOwl } from './server/owl.js'
import { handleSaved } from './server/saved.js'
import { handleBureau } from './server/bureau.js'
import { handleFactLab } from './server/fact-lab.js'
import { openLocalDatabase } from './server/local-db.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const lab9 = mode === 'lab9'
  const configureServer = async server => {
    let nestHandler
    if (lab9) {
      const entry = new URL('./server/nest/dist/app.js', import.meta.url).href
      const { createSavedApp } = await import(entry)
      const app = await createSavedApp({ file: env.BUREAU_DB_FILE || undefined, failWrites: env.LAB9_FAIL_WRITES === '1' })
      nestHandler = app.getHttpAdapter().getInstance()
      server.httpServer?.once('close', () => void app.close())
    }
    const db = openLocalDatabase(env.BUREAU_DB_FILE || undefined)
    if (db) server.httpServer?.once('close', () => db.close())
    server.middlewares.use(async (req, res, next) => {
      const path = new URL(req.url, 'http://localhost').pathname
      if (nestHandler && (path === '/api/saved' || path.startsWith('/api/saved/'))) {
        if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
          res.writeHead(403, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Запрос с другого сайта отклонён.' }))
          return
        }
        return nestHandler(req, res)
      }
      const bureau = path.startsWith('/api/bureau/')
      const facts = path === '/api/fact-lab' || path.startsWith('/api/fact-lab/')
      if (!bureau && !facts && !['/api/owl', '/api/saved'].includes(path)) return next()
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 12000) {
          res.writeHead(400, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Запрос слишком длинный.' }))
          return
        }
      }
      const request = new Request(`http://${req.headers.host}${req.url}`, {
        method: req.method, headers: req.headers,
        body: ['POST', 'PUT', 'PATCH'].includes(req.method) ? body : undefined,
      })
      const handler = facts ? handleFactLab : bureau ? handleBureau : path === '/api/owl' ? handleOwl : handleSaved
      const response = await handler(request, { ...env, DB: db })
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.end(await response.text())
    })
  }
  return {
    plugins: [react(), { name: 'owl-api', configureServer, configurePreviewServer: configureServer }],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/.data/**'] } },
  }
})
