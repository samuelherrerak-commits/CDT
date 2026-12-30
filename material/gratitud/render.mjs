// Convierte los HTML generados por construir.py en PNG (1080 de ancho) y PDF (A4) con Chromium.
let chromium
try { ({ chromium } = await import('playwright')) } catch { ({ chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs')) }
import { readFileSync } from 'node:fs'
const trabajos = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const b = await chromium.launch()
for (const t of trabajos) {
  const page = await b.newPage({ viewport: { width: 1080, height: 1080 }, deviceScaleFactor: 1 })
  await page.goto(t.html); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200)
  if (t.tipo === 'png') await page.screenshot({ path: t.out, fullPage: true })
  else await page.pdf({ path: t.out, format: 'A4', printBackground: true, preferCSSPageSize: true })
  await page.close(); console.log('listo', t.out.split('/').slice(-2).join('/'))
}
await b.close()
