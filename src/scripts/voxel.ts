/* Vóxeles de Pet Float en la web. Lee los modelos de public/isla (los empaqueta
   scripts/isla) y pinta mascotas articuladas en un canvas 2D con las mismas
   reglas que la app: tres tonos según la luz de la pantalla, una línea donde una
   parte tapa a otra y contorno de un píxel. */

/** x0, x1, y0, y1, alto y los tramos: material en base 36, largo en mayúsculas y un punto. */
export type Tramos = [number, number, number, number, number, string]

/** Un volumen recortado a lo que ocupa. Cuatro bytes por vóxel: material y normal (127 = 0). */
export interface Volumen {
  cells: Uint8Array
  w: number
  d: number
  h: number
  x0: number
  y0: number
  px: number
  py: number
}

export interface DatosMascota {
  id: string
  vuela: boolean
  nada: boolean
  tieso: boolean
  palette: Record<string, string>
  order: string[]
  w: number
  d: number
  poses: Record<string, { b: Tramos; h: [number, number]; n: number }[]>
  cabeza: { px: number; py: number; pz: number; w: number; d: number; nods: Record<string, Tramos> }
}

const digito = (c: number) => (c < 58 ? c - 48 : c - 87)

export function volumen(t: Tramos, px: number, py: number): Volumen {
  const [x0, x1, y0, y1, h, s] = t
  const w = Math.max(0, x1 - x0)
  const d = Math.max(0, y1 - y0)
  const mats = new Uint8Array(w * d * h)
  for (let i = 0, at = 0; i < s.length; ) {
    const m = digito(s.charCodeAt(i++))
    const fin = s.indexOf('.', i)
    const n = fin > i ? parseInt(s.slice(i, fin), 36) : 1
    if (m) mats.fill(m, at, at + n)
    at += n
    i = fin + 1
  }
  const cells = new Uint8Array(mats.length * 4)
  const lleno = (x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < w && y < d && z < h && mats[(z * d + y) * w + x] !== 0
  for (let z = 0, i = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++, i++) {
    if (!mats[i]) continue
    cells[i * 4] = mats[i]
    // Rodeado por todas partes no se ve nunca: sin normal
    if (lleno(x - 1, y, z) && lleno(x + 1, y, z) && lleno(x, y - 1, z) && lleno(x, y + 1, z) && lleno(x, y, z - 1) && lleno(x, y, z + 1)) continue
    let nx = 0, ny = 0, nz = 0
    for (let k = Math.max(0, z - 2); k <= Math.min(h - 1, z + 2); k++) for (let j = Math.max(0, y - 2); j <= Math.min(d - 1, y + 2); j++) for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) {
      if (mats[(k * d + j) * w + a]) { nx -= a - x; ny -= j - y; nz -= k - z }
    }
    const l = Math.hypot(nx, ny, nz) || 1
    cells[i * 4 + 1] = 127 + Math.round((nx / l) * 127)
    cells[i * 4 + 2] = 127 + Math.round((ny / l) * 127)
    cells[i * 4 + 3] = 127 + Math.round((nz / l) * 127)
  }
  return { cells, w, d, h, x0, y0, px, py }
}

const rgb = (hex: string) => parseInt(hex.slice(1), 16)

/** Luz, base, sombra y línea de cada material; `fijo` si no cambia (ojos, brillos). */
export interface Tonos { colores: number[][]; fijo: boolean[]; partes: number[]; contorno: number }
export function tonos(palette: Record<string, string>, order: string[], cerrados = false): Tonos {
  const nombres = order.map((o) => o.split('@')[1] ?? '')
  const lista = [...new Set(nombres)].sort()
  const colores: number[][] = [], fijo: boolean[] = []
  for (const o of order) {
    const c = o.split('@')[0]
    if (`${c}:0` in palette) { colores.push(['1', '0', '-1', '-2'].map((t) => rgb(palette[`${c}:${t}`]))); fijo.push(false); continue }
    let v = rgb(palette[c])
    if (cerrados && palette.parpado && palette.cierre) {
      if (c.endsWith('Cierre')) v = rgb(palette.cierre)
      else if (c === 'ojo' || c === 'iris' || c === 'brillo') v = rgb(palette.parpado)
    }
    colores.push([v, v, v, v]); fijo.push(true)
  }
  return { colores, fijo, partes: nombres.map((n) => lista.indexOf(n)), contorno: rgb(palette.outline ?? '#241a20') }
}

export const LADO = 92
export const PISO = 62

const enCache = new Map<string, Promise<Mascota>>()
export const mascota = (id: string): Promise<Mascota> => {
  let p = enCache.get(id)
  if (!p) {
    p = fetch(`/isla/mascotas/${id}.json`).then((r) => { if (!r.ok) throw new Error(`mascota ${id}: ${r.status}`); return r.json() }).then((d: DatosMascota) => new Mascota(d))
    p.catch(() => enCache.delete(id))
    enCache.set(id, p)
  }
  return p
}

/** Una mascota lista para pintarse en cualquier postura y desde cualquier lado. */
export class Mascota {
  readonly id: string
  readonly abiertos: Tonos
  readonly cerrados: Tonos
  private cuerpos = new Map<string, Volumen>()
  private cabezas = new Map<number, Volumen>()

  constructor(readonly datos: DatosMascota) {
    this.id = datos.id
    this.abiertos = tonos(datos.palette, datos.order)
    this.cerrados = tonos(datos.palette, datos.order, true)
  }
  pose(p: string) { return this.datos.poses[p] ? p : 'pie' }
  cuadros(p: string) { return this.datos.poses[this.pose(p)].length }
  cuerpo(p: string, i: number) {
    const k = `${p}/${i}`
    let v = this.cuerpos.get(k)
    if (!v) this.cuerpos.set(k, (v = volumen(this.datos.poses[p][i].b, this.datos.w / 2, this.datos.d / 2)))
    return v
  }
  cabeza(n: number) {
    let v = this.cabezas.get(n)
    if (!v) this.cabezas.set(n, (v = volumen(this.datos.cabeza.nods[n], this.datos.cabeza.px, this.datos.cabeza.py)))
    return v
  }
}

/** Pinta en un cuadro de LADO × LADO. Cada píxel busca, de arriba abajo, el primer vóxel lleno. */
export class Pintor {
  readonly imagen = new ImageData(LADO, LADO)
  private px = new Uint32Array(this.imagen.data.buffer)
  private mat = new Uint8Array(LADO * LADO)
  private cerca = new Float32Array(LADO * LADO)
  private tono = new Uint8Array(LADO * LADO)

  /** @param giro 90 mira a la derecha, 180 de frente, 270 a la izquierda. @param mira grados que gira la cabeza aparte. */
  pinta(m: Mascota, pose: string, cuadro: number, giro: number, mira = 0, dormida = false, pitch = 0.36) {
    const p = m.pose(pose)
    const marcos = m.datos.poses[p]
    const i = ((cuadro % marcos.length) + marcos.length) % marcos.length
    const j = marcos[i]
    this.mat.fill(0)
    this.cerca.fill(-1e9)
    this.agrega(m.cuerpo(p, i), giro, pitch, 0, 0, 0)
    const a = (giro * Math.PI) / 180
    this.agrega(m.cabeza(j.n), giro + mira, pitch, -j.h[0] * Math.sin(a), j.h[0] * Math.cos(a), j.h[1] - m.datos.cabeza.pz)
    this.acaba(dormida ? m.cerrados : m.abiertos)
    return this.imagen
  }

  private agrega(f: Volumen, giro: number, pitch: number, u0: number, v0: number, sube: number) {
    const a = (giro * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), n = LADO
    const paso = 1 / pitch
    // Muy a ras, cada capa avanza más de dos vóxeles y lo delgado se saltaría: se va a medias capas
    const medio = paso > 2 ? 2 : 1
    const cx = f.x0 + f.w / 2 - f.px, cy = f.y0 + f.d / 2 - f.py
    const mx = n / 2 + u0 + cx * c - cy * s, my = PISO - sube + (v0 + cx * s + cy * c) * pitch
    const rx = (f.w / 2) * Math.abs(c) + (f.d / 2) * Math.abs(s) + 2, ry = ((f.w / 2) * Math.abs(s) + (f.d / 2) * Math.abs(c)) * pitch + 2
    const x0 = Math.max(0, Math.floor(mx - rx)), x1 = Math.min(n, Math.ceil(mx + rx))
    const y0 = Math.max(0, Math.floor(my - ry - f.h)), y1 = Math.min(n, Math.ceil(my + ry))
    const sx = (s * paso) / medio, sy = (c * paso) / medio, capa = f.w * f.d
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const p = y * n + x
      const u = x + 0.5 - n / 2 - u0, vb = (y + 0.5 - PISO + sube) * paso - v0
      const ax = u * c + vb * s + f.px - f.x0, ay = -u * s + vb * c + f.py - f.y0
      for (let k = f.h * medio - 1; k >= 0; k--) {
        const vx = Math.floor(ax + k * sx), vy = Math.floor(ay + k * sy)
        if (vx < 0 || vy < 0 || vx >= f.w || vy >= f.d) continue
        const q = ((k / medio | 0) * capa + vy * f.w + vx) * 4
        if (!f.cells[q]) continue
        const z = k / medio, lejos = (v0 + vb + z * paso) * paso + sube + z
        if (lejos <= this.cerca[p]) break
        this.cerca[p] = lejos
        this.mat[p] = f.cells[q]
        const nx = f.cells[q + 1] - 127, ny = f.cells[q + 2] - 127, nz = f.cells[q + 3] - 127
        const luz = (-0.42 * (nx * c - ny * s) + 0.3 * (nx * s + ny * c) + 0.86 * nz) / 127
        this.tono[p] = luz > 0.66 ? 0 : luz < 0.02 ? 2 : 1
        break
      }
    }
  }

  private acaba(t: Tonos) {
    const n = LADO, { mat, cerca, px } = this
    const pon = (p: number, c: number) => { px[p] = 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16) }
    const brillo = (c: number) => 3 * (c >> 16) + 6 * ((c >> 8) & 255) + (c & 255)
    px.fill(0)
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const p = y * n + x, m = mat[p]
      if (!m) { if (mat[p - 1] || mat[p + 1] || mat[p - n] || mat[p + n]) pon(p, t.contorno); continue }
      if (t.fijo[m - 1]) { pon(p, t.colores[m - 1][0]); continue }
      let linea = -1
      for (const q of [p - 1, p + 1, p - n, p + n]) {
        const o = mat[q]
        if (!o) continue
        const delante = cerca[q] - cerca[p], a = t.partes[m - 1], b = t.partes[o - 1]
        if (!(a === b ? delante > 9 : delante > 0.6 || (delante > -0.6 && b > a))) continue
        for (const k of [m, o]) if (!t.fijo[k - 1]) { const c = t.colores[k - 1][3]; if (linea < 0 || brillo(c) < brillo(linea)) linea = c }
      }
      pon(p, linea >= 0 ? linea : t.colores[m - 1][this.tono[p]])
    }
  }
}
