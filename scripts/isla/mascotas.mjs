// Empaqueta las mascotas articuladas de Pet Float: recorta el aire, guarda tramos y solo las posturas que usa el sitio.
//   node scripts/isla/mascotas.mjs <pet-float>/engine/src/main/assets/pets3d/room public/isla/mascotas gato_naranja perro_corgi …
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const POSES = ['pie', 'paso', 'sentado', 'echado', 'dormido', 'lame', 'estira', 'agacha', 'salta', 'cae', 'vuela', 'pie>sentado', 'sentado>echado', 'echado>dormido', 'sentado>lame', 'pie>agacha', 'pie>estira']
const caja = (s, w, d) => {
  let x0 = w, x1 = 0, y0 = d, y1 = 0, z1 = 0
  s.forEach((f, z) => f.forEach((r, y) => { for (let x = 0; x < w; x++) if ((r[x] ?? '0') !== '0') { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); z1 = z + 1 } }))
  return [x0, x1, y0, y1, z1]
}
// Un tramo = material (base 36) seguido de su largo en base 36 en mayúsculas si es más de uno.
export const tramos = (s, w, d) => {
  const [x0, x1, y0, y1, z1] = caja(s, w, d)
  let out = '', last = '', n = 0
  const cierra = () => { if (n) out += last + (n > 1 ? n.toString(36).toUpperCase() + '.' : '.') }
  for (let z = 0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = s[z][y]?.[x] ?? '0'; if (c === last) n++; else { cierra(); last = c; n = 1 } }
  cierra()
  return [x0, x1, y0, y1, z1, out]
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [src, dst, ...ids] = process.argv.slice(2)
  mkdirSync(dst, { recursive: true })
  let total = 0
  for (const id of ids) {
    const p = JSON.parse(readFileSync(`${src}/${id}.json`))
    const poses = {}
    for (const k of POSES) if (p.body.poses[k]) poses[k] = p.body.poses[k].map((f) => ({ b: tramos(f.slices, p.body.w, p.body.d), h: f.head, n: f.nod }))
    const heads = Object.fromEntries(Object.entries(p.head.nods).map(([k, s]) => [k, tramos(s, p.head.w, p.head.d)]))
    const out = JSON.stringify({ id, vuela: !!p.flies, nada: !!p.swims, tieso: !!p.stiff, palette: p.palette, order: p.paletteOrder, w: p.body.w, d: p.body.d, poses, cabeza: { px: p.head.px, py: p.head.py, pz: p.head.pz, w: p.head.w, d: p.head.d, nods: heads } })
    writeFileSync(`${dst}/${id}.json`, out); total += out.length
  }
  console.log(ids.length, 'mascotas', (total / 1024) | 0, 'KB en total')
}
