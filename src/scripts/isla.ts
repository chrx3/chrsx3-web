/* La isla de Pet Float en WebGL2: carga lo que exporta scripts/isla y la dibuja en
   dos capas, una para lo quieto (se rehace al girar) y otra para las mascotas. */
import { CUADRO, SUELO, CAJA, MODELO, MATA, BRIZNA, FINAL } from './isla-gl'
import { mascota, tonos, volumen, type Mascota, type Tonos, type Tramos, type Volumen } from './voxel'

export type Estacion = 'primavera' | 'verano' | 'otono' | 'invierno'
export type Luz = 'dia' | 'noche'

interface Mapa {
  things: { id: string; x: number; y: number; z: number; turn: number; floats: boolean; place: string | null }[]
  columns: number; rows: number; halfA: number; halfB: number; camino: string[]
}
interface Colores { water: number[]; bank: number[]; rim: number; crest: number; open: number; tuftColors: number[]; paletas: Record<string, Record<string, string>> }
interface Temporada { modelos: Record<string, { w: number; d: number; order: string[]; b: Tramos }>; matas: number[]; luz: Record<Luz, Colores> }
interface Modelo { vol: Volumen; tex: WebGLTexture; order: string[] }

const MAR = {
  dia: { tonos: [0xa9e4e2, 0x8cd5df, 0x76c6da, 0x69bad4], espuma: 0xe6fafd, contorno: 0x2b2440 },
  noche: { tonos: [0x31497a, 0x263a66, 0x1e2d55, 0x182348], espuma: 0x7f95c4, contorno: 0x0b0d1f },
}
/** Lo que baja la isla antes de salir del mar. */
export const HUNDIDA = -52
const PASO = 0.17
const rad = (g: number) => (g * Math.PI) / 180
const alAzar = (a: number, b: number) => a + Math.random() * (b - a)
const vec = (c: number) => [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]

/** Una mascota suelta por la isla. `a` y `v` son el plano de la isla vista de frente. */
export interface Vecina {
  id: string; m: Mascota; a: number; v: number; z: number; rumbo: number
  pose: string; cuadro: number; mira: number; dormida: boolean; fuera: boolean
  plan: { x: number; y: number } | null; hasta: number; cola: string[]; reloj: number; escala: number
}

export class Isla {
  giro = 0
  pitch = 0.55
  alza = 0
  centro = { x: 0, y: 0 }
  ancho = 1
  alto = 1
  vecinas: Vecina[] = []
  estacion: Estacion = 'verano'
  luz: Luz = 'dia'
  private gl: WebGL2RenderingContext
  private prog: Record<'suelo' | 'modelo' | 'mata' | 'final', { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }>
  private capas: { fb: WebGLFramebuffer; tex: WebGLTexture[]; z: WebGLRenderbuffer }[] = []
  private cuadro!: WebGLVertexArrayObject
  private matas!: { vao: WebGLVertexArrayObject; sitio: WebGLBuffer; color: WebGLBuffer; n: number }
  private letras: WebGLTexture
  private mapa!: Mapa
  private fijo!: { altura: WebGLTexture; filo: WebGLTexture }
  private piel!: { suelo: WebGLTexture; muro: WebGLTexture; orilla: WebGLTexture; datos: Colores; paletas: Map<string, WebGLTexture> }
  private pieles = new Map<string, Promise<Isla['piel']>>()
  private temporadas = new Map<string, Promise<Temporada>>()
  private modelos = new Map<string, Modelo>()
  private temporada!: Temporada
  private suave = new WeakMap<Volumen, WebGLTexture>()
  private paletas = new WeakMap<Tonos, WebGLTexture>()
  private rejilla: string[] = []
  private quieta = false
  private tic = -1
  private turno = 0
  private ultima: Promise<void> = Promise.resolve()
  private t = 0

  constructor(readonly lienzo: HTMLCanvasElement) {
    const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
    if (!gl) throw new Error('sin WebGL2')
    this.gl = gl
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    const arma = (v: string, f: string) => {
      const p = gl.createProgram()!
      for (const [tipo, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
        const s = gl.createShader(tipo)!
        gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s)
      }
      ;['p', 'en', 'punta', 'brizna', 'hondo'].forEach((n, i) => gl.bindAttribLocation(p, i, n))
      gl.linkProgram(p)
      const donde = new Map<string, WebGLUniformLocation | null>()
      return { p, u: (n: string) => { if (!donde.has(n)) donde.set(n, gl.getUniformLocation(p, n)); return donde.get(n)! } }
    }
    this.prog = { suelo: arma(CUADRO, SUELO), modelo: arma(CAJA, MODELO), mata: arma(MATA, BRIZNA), final: arma(CUADRO, FINAL) }
    for (const x of Object.values(this.prog)) if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) {
      throw new Error('programa: ' + gl.getProgramInfoLog(x.p) + gl.getAttachedShaders(x.p)!.map((s) => gl.getShaderInfoLog(s)).join('\n'))
    }
    const caras = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, caras)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const vao = () => { const o = gl.createVertexArray()!; gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, caras); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return o }
    this.cuadro = vao()
    this.matas = { vao: vao(), sitio: gl.createBuffer()!, color: gl.createBuffer()!, n: 0 }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.matas.sitio)
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.matas.color)
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 3, gl.UNSIGNED_BYTE, true, 9, i * 3); gl.vertexAttribDivisor(2 + i, 1) }
    this.letras = this.textura()
    this.ponLetras(null)
  }

  // ── Carga ────────────────────────────────────────────────────────────────

  private textura(tipo: number = this.gl.TEXTURE_2D) {
    const gl = this.gl, t = gl.createTexture()!
    gl.bindTexture(tipo, t)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(tipo, k, gl.NEAREST)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) if (tipo === gl.TEXTURE_3D || k !== gl.TEXTURE_WRAP_R) gl.texParameteri(tipo, k, gl.CLAMP_TO_EDGE)
    return t
  }
  /** Los colores llevan códigos: hay que leerlos tal cual, sin perfil de color ni alfa. */
  private async imagen(url: string) {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`${url}: ${r.status}`)
    const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
    const gl = this.gl, t = this.textura()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b)
    b.close()
    return t
  }
  private paleta(t: Tonos) {
    let tex = this.paletas.get(t)
    if (tex) return tex
    const gl = this.gl, n = t.colores.length, d = new Uint8Array(n * 5 * 4)
    t.colores.forEach((fila, m) => {
      fila.forEach((c, i) => d.set([c >> 16, (c >> 8) & 255, c & 255, t.fijo[m] ? 255 : 0], (m * 5 + i) * 4))
      d.set([t.partes[m], 0, 0, 255], (m * 5 + 4) * 4)
    })
    tex = this.textura()
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 5, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d)
    this.paletas.set(t, tex)
    return tex
  }
  private volumen3d(v: Volumen) {
    let t = this.suave.get(v)
    if (t) return t
    const gl = this.gl
    t = this.textura(gl.TEXTURE_3D)
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8UI, v.w, v.d, v.h, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, v.cells)
    this.suave.set(v, t)
    return t
  }
  private datos(e: Estacion) {
    let p = this.temporadas.get(e)
    if (!p) this.temporadas.set(e, (p = fetch(`/isla/${e}.json`).then((r) => r.json())))
    return p
  }
  /** Trae el suelo y los colores de una estación y una hora. Se puede pedir antes de usarla. */
  prepara(e: Estacion, l: Luz) {
    const k = `${e}-${l}`
    let p = this.pieles.get(k)
    if (!p) {
      p = Promise.all([this.imagen(`/isla/suelo-${k}.webp`), this.imagen(`/isla/muro-${k}.webp`), this.imagen(`/isla/orilla-${k}.webp`), this.datos(e)]).then(([suelo, muro, orilla, d]) => ({
        suelo, muro, orilla, datos: d.luz[l],
        paletas: new Map(Object.entries(d.modelos).map(([id, m]) => [id, this.paleta(tonos(d.luz[l].paletas[id], m.order))])),
      }))
      p.catch(() => this.pieles.delete(k))
      this.pieles.set(k, p)
    }
    return p
  }
  viste(e: Estacion, l: Luz): Promise<void> {
    return (this.ultima = this.trae(e, l, ++this.turno))
  }
  private async trae(e: Estacion, l: Luz, turno: number): Promise<void> {
    const [piel, d] = await Promise.all([this.prepara(e, l), this.datos(e)])
    const gl = this.gl
    if (d !== this.temporada) {
      // De a poco, para no trabar la página; la isla cambia recién cuando está todo
      const nuevos: Isla['modelos'] = new Map()
      let desde = performance.now()
      for (const [id, m] of Object.entries(d.modelos)) {
        const vol = volumen(m.b, m.w / 2, m.d / 2)
        nuevos.set(id, { vol, tex: this.volumen3d(vol), order: m.order })
        if (performance.now() - desde > 12) { await new Promise((r) => setTimeout(r)); desde = performance.now() }
      }
      if (turno !== this.turno) return this.ultima // pidieron otra cosa mientras tanto
      this.modelos = nuevos
      this.temporada = d
      gl.bindBuffer(gl.ARRAY_BUFFER, this.matas.sitio)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d.matas), gl.STATIC_DRAW)
      this.matas.n = d.matas.length / 3
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.matas.color)
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(piel.datos.tuftColors.flatMap((c) => [c >> 16, (c >> 8) & 255, c & 255])), gl.STATIC_DRAW)
    this.piel = piel; this.estacion = e; this.luz = l
    this.toca()
  }
  async carga(e: Estacion, l: Luz) {
    const [mapa, altura, filo] = await Promise.all([fetch('/isla/mapa.json').then((r) => r.json() as Promise<Mapa>), this.imagen('/isla/altura.webp'), this.imagen('/isla/filo.webp'), this.prepara(e, l)])
    this.mapa = mapa
    this.fijo = { altura, filo }
    this.rejilla = mapa.camino.map((f) => { let n = 0n; for (const c of f) n = n * 36n + BigInt(parseInt(c, 36)); return n.toString(2).slice(1) })
    await this.viste(e, l)
  }

  // ── Tamaño y titular ─────────────────────────────────────────────────────

  mide(ancho: number, alto: number) {
    if (ancho === this.ancho && alto === this.alto && this.capas.length) return
    const gl = this.gl
    this.ancho = this.lienzo.width = ancho
    this.alto = this.lienzo.height = alto
    for (const c of this.capas) { gl.deleteFramebuffer(c.fb); c.tex.forEach((t) => gl.deleteTexture(t)); gl.deleteRenderbuffer(c.z) }
    this.capas = [0, 1].map(() => {
      const fb = gl.createFramebuffer()!, z = gl.createRenderbuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      const tex = [0, 1, 2].map((i) => { const t = this.textura(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, ancho, alto); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); return t })
      gl.bindRenderbuffer(gl.RENDERBUFFER, z)
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ancho, alto)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2])
      return { fb, tex, z }
    })
    this.toca()
  }
  /** Distancia de cada píxel al titular, de a sextos: el mar rompe también contra las letras. */
  ponLetras(d: Uint8Array | null, ancho = 1, alto = 1) {
    const gl = this.gl
    gl.bindTexture(gl.TEXTURE_2D, this.letras)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ancho, alto, 0, gl.RED, gl.UNSIGNED_BYTE, d ?? new Uint8Array([255]))
    this.tic = -1
  }
  toca() { this.quieta = false; this.tic = -1 }

  // ── Dibujo ───────────────────────────────────────────────────────────────

  private get sube() { const p = this.pitch; return Math.min(1, Math.sqrt((1 - p * p) / (1 - 0.55 * 0.55))) }
  /** Del plano de la isla a píxeles del lienzo. */
  aPantalla(a: number, v: number, z: number) {
    const c = Math.cos(rad(this.giro)), s = Math.sin(rad(this.giro))
    return { x: this.centro.x + a * c - v * s, y: this.centro.y + (a * s + v * c) * this.pitch - z * this.sube }
  }
  private usa(p: Isla['prog']['suelo']) {
    const gl = this.gl, g = rad(this.giro)
    gl.useProgram(p.p)
    gl.uniform2f(p.u('tam'), this.ancho, this.alto)
    gl.uniform2f(p.u('centro'), Math.round(this.centro.x), Math.round(this.centro.y))
    gl.uniform2f(p.u('giro'), Math.cos(g), Math.sin(g))
    gl.uniform1f(p.u('pitch'), this.pitch); gl.uniform1f(p.u('sube'), this.sube); gl.uniform1f(p.u('alza'), Math.round(this.alza))
    return p.u
  }
  private pon(u: WebGLUniformLocation | null, i: number, t: WebGLTexture, tipo: number = this.gl.TEXTURE_2D) {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(tipo, t); gl.uniform1i(u, i)
  }
  private dibuja(u: (n: string) => WebGLUniformLocation | null, vol: Volumen, pal: WebGLTexture, a: number, v: number, z: number, yaw: number, objeto: number) {
    const gl = this.gl, c = Math.cos(yaw), s = Math.sin(yaw), { pitch, sube } = this
    const cx = vol.x0 + vol.w / 2 - vol.px, cy = vol.y0 + vol.d / 2 - vol.py
    const mx = this.centro.x + a + cx * c - cy * s, my = this.centro.y + (v + cx * s + cy * c) * pitch - z * sube
    const rx = (vol.w / 2) * Math.abs(c) + (vol.d / 2) * Math.abs(s) + 2, ry = ((vol.w / 2) * Math.abs(s) + (vol.d / 2) * Math.abs(c)) * pitch + 2
    const m = [Math.floor(mx - rx), Math.floor(my - ry - vol.h * sube), Math.ceil(mx + rx), Math.ceil(my + ry)]
    if (m[2] < 0 || m[3] < 0 || m[0] > this.ancho || m[1] > this.alto) return
    gl.uniform4f(u('marco'), m[0], m[1], m[2], m[3])
    gl.uniform2f(u('rumbo'), c, s)
    gl.uniform2f(u('eje'), vol.px - vol.x0, vol.py - vol.y0)
    gl.uniform3f(u('lugar'), a, v, z)
    gl.uniform1f(u('objeto'), objeto)
    this.pon(u('volumen'), 0, this.volumen3d(vol), gl.TEXTURE_3D)
    this.pon(u('paleta'), 1, pal)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  private capa(i: number) {
    const gl = this.gl
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.capas[i].fb)
    gl.viewport(0, 0, this.ancho, this.alto)
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL)
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  }
  private haceQuieto() {
    const gl = this.gl, { piel, mapa } = this
    this.capa(0)
    let u = this.usa(this.prog.suelo)
    gl.uniform1f(u('medioA'), mapa.halfA); gl.uniform1f(u('medioB'), mapa.halfB)
    gl.uniform3fv(u('borde'), vec(piel.datos.rim)); gl.uniform3fv(u('cresta'), vec(piel.datos.crest))
    gl.uniform3fv(u('ribera'), piel.datos.bank.flatMap(vec))
    ;[['colores', piel.suelo], ['altura', this.fijo.altura], ['filo', this.fijo.filo], ['muro', piel.muro], ['orilla', piel.orilla]].forEach(([n, t], i) => this.pon(u(n as string), i, t as WebGLTexture))
    gl.bindVertexArray(this.cuadro)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    this.usa(this.prog.mata)
    gl.bindVertexArray(this.matas.vao)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.matas.n)
    gl.bindVertexArray(this.cuadro)
    u = this.usa(this.prog.modelo)
    const g = rad(this.giro), c = Math.cos(g), s = Math.sin(g), alza = Math.round(this.alza)
    mapa.things.forEach((t, i) => {
      const m = this.modelos.get(t.id)
      if (!m) return
      const [a, v] = this.plano(t.x, t.y)
      this.dibuja(u, m.vol, piel.paletas.get(t.id)!, a * c - v * s, a * s + v * c, t.z + (t.floats ? 0 : alza), rad(45 + t.turn * 90) + g, i + 1)
    })
  }
  private haceVivo() {
    this.capa(1)
    const u = this.usa(this.prog.modelo), g = rad(this.giro), c = Math.cos(g), s = Math.sin(g)
    this.vecinas.forEach((x, i) => {
      if (x.fuera) return
      const { m } = x, p = m.pose(x.pose), marcos = m.datos.poses[p], k = ((x.cuadro % marcos.length) + marcos.length) % marcos.length, j = marcos[k]
      const pal = this.paleta(x.dormida ? m.cerrados : m.abiertos), yaw = rad(x.rumbo) + g, z = x.z + Math.round(this.alza)
      const a = x.a * c - x.v * s, v = x.a * s + x.v * c
      this.dibuja(u, m.cuerpo(p, k), pal, a, v, z, yaw, 200 + i)
      this.dibuja(u, m.cabeza(j.n), pal, a - j.h[0] * Math.sin(yaw), v + j.h[0] * Math.cos(yaw), z + j.h[1] - m.datos.cabeza.pz, yaw + rad(x.mira), 200 + i)
    })
  }
  private haceFinal() {
    const gl = this.gl, mar = MAR[this.luz], u = this.usa(this.prog.final)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.ancho, this.alto)
    gl.disable(gl.DEPTH_TEST)
    ;['quieto', 'quietoL', 'quietoI', 'vivo', 'vivoL', 'vivoI'].forEach((n, i) => this.pon(u(n), i, this.capas[i < 3 ? 0 : 1].tex[i % 3]))
    this.pon(u('letras'), 6, this.letras)
    gl.uniform3fv(u('dulce'), this.piel.datos.water.flatMap(vec))
    gl.uniform3fv(u('mar'), mar.tonos.flatMap(vec))
    gl.uniform3fv(u('espuma'), vec(mar.espuma)); gl.uniform3fv(u('abierto'), vec(this.piel.datos.open)); gl.uniform3fv(u('contorno'), vec(mar.contorno))
    gl.uniform1f(u('t'), this.t); gl.uniform1f(u('noche'), this.luz === 'noche' ? 1 : 0)
    const sombras = new Float32Array(18)
    this.vecinas.slice(0, 6).forEach((x, i) => { if (x.fuera || this.alza < -1) return; const p = this.aPantalla(x.a, x.v, 0); sombras.set([p.x - Math.round(this.centro.x), p.y - Math.round(this.centro.y), 13], i * 3) })
    gl.uniform3fv(u('sombras'), sombras)
    gl.bindVertexArray(this.cuadro)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  /** Un cuadro. Solo dibuja si algo cambió: el agua va a seis por segundo, como en la app. */
  pinta(t: number, movida = false, calma = false) {
    this.t = calma ? 0 : t
    const tic = Math.floor(t / PASO)
    if (this.quieta && !movida && tic === this.tic) return false
    if (!this.quieta) { this.haceQuieto(); this.quieta = true }
    this.haceVivo()
    this.haceFinal()
    this.tic = tic
    return true
  }

  // ── Mascotas ─────────────────────────────────────────────────────────────

  plano(x: number, y: number): [number, number] { return [(x - y) * Math.SQRT1_2, (x + y - 640) * Math.SQRT1_2] }
  private mundo(a: number, v: number): [number, number] { return [320 + (a + v) * Math.SQRT1_2, 320 + (v - a) * Math.SQRT1_2] }
  private pisa(x: number, y: number) {
    for (const [i, j] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) if (this.rejilla[Math.floor((y + j) / 4)]?.[Math.floor((x + i) / 4)] !== '1') return false
    return true
  }
  private claro(x0: number, y0: number, x1: number, y1: number) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)
    for (let i = 0; i <= n; i++) if (!this.pisa(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false
    return true
  }
  async suelta(id: string, x: number, y: number) {
    const m = await mascota(id)
    for (let i = 0; i < 400 && !this.pisa(x, y); i++) { x += alAzar(-9, 9); y += alAzar(-9, 9) }
    const [a, v] = this.plano(x, y)
    const n: Vecina = { id, m, a, v, z: 0, rumbo: alAzar(120, 240), pose: 'pie', cuadro: 0, mira: 0, dormida: false, fuera: false, plan: null, hasta: this.t + alAzar(0.5, 3), cola: [], reloj: 0, escala: 1 }
    this.vecinas.push(n)
    this.tic = -1
    return n
  }
  /** Avanza a las mascotas. Devuelve si alguna cambió de cuadro. */
  vive(dt: number, t: number) {
    let movida = false
    for (const n of this.vecinas) {
      if (n.fuera) continue
      const antes = `${n.pose}${n.cuadro}${Math.round(n.a)}${Math.round(n.v)}${Math.round(n.rumbo / 6)}`
      if (n.cola.length) { // de una postura a otra, cuadro a cuadro
        n.reloj += dt
        if (n.reloj > 0.11) { n.reloj = 0; if (++n.cuadro >= n.m.cuadros(n.cola[0])) { n.cola.shift(); n.pose = n.cola[0] ?? n.pose; n.cuadro = 0; if (n.cola.length === 1) n.cola = [] } }
      } else if (n.plan) {
        const [x, y] = this.mundo(n.a, n.v), dx = n.plan.x - x, dy = n.plan.y - y, d = Math.hypot(dx, dy)
        const [ga, gv] = [(dx - dy) * Math.SQRT1_2, (dx + dy) * Math.SQRT1_2]
        const quiere = (Math.atan2(ga, -gv) * 180) / Math.PI, falta = ((quiere - n.rumbo + 540) % 360) - 180
        n.rumbo += Math.sign(falta) * Math.min(Math.abs(falta), 260 * dt)
        const v = 26 * dt * (Math.abs(falta) > 50 ? 0.15 : 1)
        if (d < 2) { n.plan = null; n.pose = 'pie'; n.cuadro = 0; n.hasta = t + alAzar(1.5, 5) }
        else { n.a += (ga / d) * v; n.v += (gv / d) * v; n.pose = 'paso'; n.reloj += dt; if (n.reloj > 0.12) { n.reloj = 0; n.cuadro++ } }
      } else if (t > n.hasta) {
        const [x, y] = this.mundo(n.a, n.v), de = n.pose
        n.dormida = false
        if (de === 'pie' && Math.random() < 0.4) { this.cambia(n, 'sentado'); n.hasta = t + alAzar(4, 9) }
        else if (de === 'sentado' && Math.random() < 0.4) { this.cambia(n, 'echado'); n.hasta = t + alAzar(5, 9) }
        else if (de === 'echado' && Math.random() < 0.5) { this.cambia(n, 'dormido'); n.dormida = true; n.hasta = t + alAzar(8, 16) }
        else for (let i = 0; i < 24; i++) {
          const g = alAzar(0, 6.28), r = alAzar(30, 150), a = x + Math.cos(g) * r, b = y + Math.sin(g) * r
          if (this.claro(x, y, a, b)) { n.plan = { x: a, y: b }; n.pose = 'paso'; n.cuadro = 0; break }
          if (i === 23) n.hasta = t + 2
        }
        movida = true
      }
      if (antes !== `${n.pose}${n.cuadro}${Math.round(n.a)}${Math.round(n.v)}${Math.round(n.rumbo / 6)}`) movida = true
    }
    return movida
  }
  private cambia(n: Vecina, a: string) {
    const paso = `${n.pose}>${a}`
    n.cuadro = 0; n.reloj = 0
    if (paso in n.m.datos.poses) { n.pose = paso; n.cola = [paso, a] } else n.pose = a
  }
  /** La mascota que está bajo un punto del lienzo. */
  bajo(x: number, y: number) {
    let mejor: Vecina | null = null, d = 24
    for (const n of this.vecinas) { if (n.fuera) continue; const p = this.aPantalla(n.a, n.v, 12), k = Math.hypot(p.x - x, p.y - y); if (k < d) { d = k; mejor = n } }
    return mejor
  }
}
