// Empaqueta lo que vuelca VolcarIsla.kt para public/isla: imágenes sin pérdida y un JSON por estación.
//   node scripts/isla/isla.mjs <carpeta del volcado> public/isla      (usa cwebp y ffmpeg)
import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { tramos } from './mascotas.mjs'

const run = promisify(execFile)
const [src, dst] = process.argv.slice(2)
mkdirSync(dst, { recursive: true })
const NOMBRES = { spring: 'primavera', summer: 'verano', autumn: 'otono', winter: 'invierno' }
const leer = (f) => JSON.parse(readFileSync(join(src, f)))

const webp = async (ppm, out) => {
  const png = join(src, out + '.tmp.png')
  await run('ffmpeg', ['-v', 'error', '-y', '-i', join(src, ppm), png])
  await run('cwebp', ['-quiet', '-lossless', '-z', '7', '-exact', png, '-o', join(dst, out + '.webp')])
  rmSync(png)
}
const tareas = [['altura.ppm', 'altura'], ['filo.ppm', 'filo']]
const meta = leer('meta.json')
for (const [en, es] of Object.entries(NOMBRES)) {
  const datos = { modelos: {}, luz: {} }
  for (const luz of ['dia', 'noche']) {
    const d = leer(`datos-${en}-${luz}.json`)
    for (const [de, a] of [['suelo', 'suelo'], ['muro', 'muro'], ['orilla', 'orilla']]) tareas.push([`${de}-${en}-${luz}.ppm`, `${a}-${es}-${luz}`])
    const { models, tufts, ...colores } = d
    datos.matas = tufts
    datos.luz[luz] = { ...colores, paletas: Object.fromEntries(Object.entries(models).map(([id, m]) => [id, m.palette])) }
    for (const [id, m] of Object.entries(models)) datos.modelos[id] ??= { w: m.w, d: m.d, order: m.paletteOrder, b: tramos(m.slices, m.w, m.d) }
  }
  writeFileSync(join(dst, `${es}.json`), JSON.stringify(datos))
}
const camino = readFileSync(join(src, 'camino.txt'), 'utf8').trim().split('\n').map((f) => BigInt('0b1' + f).toString(36))
writeFileSync(join(dst, 'mapa.json'), JSON.stringify({ ...meta, camino }))
// De a cuatro, para no tomarse todo el equipo
await Promise.all(Array.from({ length: 4 }, async () => { for (let t; (t = tareas.shift()); ) await webp(...t) }))
