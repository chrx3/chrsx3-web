/* La portada: la isla sale del mar, la espuma rompe contra el titular y la mascota
   salta de una a otro. Al llegar a Contacto, la misma isla aparece por detrás. */
import { HUNDIDA, Isla, type Estacion, type Luz, type Vecina } from './isla'
import { MascotaPagina } from './mascota-pagina'
import { calma, cota, LENTO, Muelle, NORMAL } from './resorte'

const raiz = document.documentElement
const inicio = document.querySelector<HTMLElement>('[data-portada]')!
const contacto = document.querySelector<HTMLElement>('[data-orilla]')
const lienzo = inicio.querySelector<HTMLCanvasElement>('canvas')!
const mandos = inicio.querySelector<HTMLElement>('[data-mandos]')!
const botonMascota = mandos.querySelector<HTMLButtonElement>('[data-mascota]')!
const botonEstacion = mandos.querySelector<HTMLButtonElement>('[data-estacion]')!
const ORDEN: Estacion[] = ['primavera', 'verano', 'otono', 'invierno']

/** La estación que hay ahora en Santiago. */
function deHoy(): Estacion {
  const p = new Intl.DateTimeFormat('en', { timeZone: 'America/Santiago', month: 'numeric', day: 'numeric' }).formatToParts(new Date())
  const d = Number(p.find((x) => x.type === 'month')?.value) * 100 + Number(p.find((x) => x.type === 'day')?.value)
  return d >= 1221 || d < 321 ? 'verano' : d < 621 ? 'otono' : d < 923 ? 'invierno' : 'primavera'
}
const luzDe = (): Luz => (raiz.dataset.theme === 'dark' ? 'noche' : 'dia')

let isla: Isla | null = null
let pagina: MascotaPagina | null = null
let fuera: Vecina | null = null // la que anda por la página
let escena: HTMLElement = inicio
let dpr = 1, esc = 2, extra = 0
const giro = new Muelle(0, 0, LENTO), pitch = new Muelle(0.55, 0.55, NORMAL), alza = new Muelle(0, 0, { k: 26, z: 0.72 })
let estacion = deHoy()

const alCambiar = () => {
  const suelta = pagina?.estado !== 'fuera' && !!pagina
  botonMascota.querySelector('span')!.textContent = (suelta ? botonMascota.dataset.guardar : botonMascota.dataset.soltar) ?? ''
}

/** Distancia de cada píxel de arte a la letra más cercana: con eso el mar rompe contra el titular. */
function letrasAlMar(h: HTMLElement) {
  if (!isla) return
  const k = dpr / esc, o = lienzo.getBoundingClientRect(), W = isla.ancho, r = h.getBoundingClientRect()
  const H = Math.min(isla.alto, Math.ceil((r.bottom - o.top) * k) + 44)
  if (H < 4) return isla.ponLetras(null)
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d', { willReadFrequently: true })!, cs = getComputedStyle(h)
  g.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`
  const m = g.measureText('H')
  h.querySelectorAll<HTMLElement>('.letra').forEach((p) => {
    const q = p.getBoundingClientRect(), alto = (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / k
    g.fillText(p.textContent ?? '', (q.left - o.left) * k, (q.top - o.top + (q.height - alto) / 2) * k + m.fontBoundingBoxAscent)
  })
  const px = g.getImageData(0, 0, W, H).data, INF = 1e9, d = new Float32Array(W * H)
  for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3] > 110 ? 0 : INF
  // Distancia exacta en dos pasadas (Felzenszwalb y Huttenlocher)
  const n = Math.max(W, H), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1)
  const linea = (desde: number, salto: number, largo: number) => {
    let j = 0; v[0] = 0; z[0] = -INF; z[1] = INF
    for (let q = 0; q < largo; q++) f[q] = d[desde + q * salto]
    for (let q = 1; q < largo; q++) {
      let s = (f[q] + q * q - (f[v[j]] + v[j] * v[j])) / (2 * q - 2 * v[j])
      while (s <= z[j]) { j--; s = (f[q] + q * q - (f[v[j]] + v[j] * v[j])) / (2 * q - 2 * v[j]) }
      v[++j] = q; z[j] = s; z[j + 1] = INF
    }
    for (let q = 0, i = 0; q < largo; q++) { while (z[i + 1] < q) i++; d[desde + q * salto] = (q - v[i]) ** 2 + f[v[i]] }
  }
  for (let x = 0; x < W; x++) linea(x, W, H)
  for (let y = 0; y < H; y++) linea(y * W, 1, W)
  const out = new Uint8Array(W * H)
  for (let i = 0; i < out.length; i++) out[i] = Math.min(255, Math.sqrt(d[i]) * 6)
  isla.ponLetras(out, W, H)
}

/** Dónde va la isla según el espacio que deja el texto. */
function encuadra() {
  if (!isla) return
  dpr = window.devicePixelRatio || 1
  const w = escena.clientWidth, h = escena.clientHeight, movil = w < 760
  const f = movil ? w / 560 : Math.min(w / 960, h / 590)
  esc = Math.max(1, Math.round(f * dpr))
  while (!movil && esc > 1 && (752 * esc) / dpr > w * 0.86) esc-- // la isla mide 752 píxeles de arte y tiene que caber
  esc += extra
  const aw = Math.ceil((w * dpr) / esc), ah = Math.ceil((h * dpr) / esc)
  isla.mide(aw, ah)
  lienzo.style.width = `${(aw * esc) / dpr}px`; lienzo.style.height = `${(ah * esc) / dpr}px`
  const hueco = escena.querySelector<HTMLElement>('[data-hueco]')?.getBoundingClientRect(), o = escena.getBoundingClientRect()
  if (movil && hueco) isla.centro = { x: aw / 2, y: ((hueco.top - o.top + hueco.height * 0.53) * dpr) / esc }
  else isla.centro = { x: aw * (escena === inicio ? 0.555 : 0.6), y: ah * (escena === inicio ? 0.64 : 0.6) }
  isla.toca()
  letrasAlMar(escena.querySelector<HTMLElement>('[data-letras]')!)
}
const reposo = () => (escena.clientWidth < 760 ? -18 : -62) + (escena === inicio ? 0 : 180)

/** Lleva el lienzo de la portada a Contacto y de vuelta: una sola isla para las dos. */
function muda(a: HTMLElement) {
  if (a === escena || !isla) return
  escena = a
  a.prepend(lienzo)
  giro.salta(reposo())
  isla.giro = giro.valor
  encuadra()
}

const enVentana = (n: Vecina) => { const p = isla!.aPantalla(n.a, n.v, n.z), o = lienzo.getBoundingClientRect(), k = esc / dpr; return { x: o.left + p.x * k, y: o.top + p.y * k, escala: k } }
const escalaPagina = () => { const e = innerWidth < 760 ? 1.7 : innerWidth < 1200 ? 2 : 2.4; return Math.round(e * dpr) / dpr }

export function suelta(n = isla?.vecinas[0] ?? null, a?: HTMLElement | null) {
  if (!isla || !pagina || !n) return
  if (pagina.estado !== 'fuera') return
  fuera = n; n.fuera = true
  const p = enVentana(n), visible = p.y > 0 && p.y < innerHeight
  const h1 = inicio.querySelector<HTMLElement>('h1')!
  const punta = visible && escena === inicio ? h1.querySelector<HTMLElement>('[data-piso]:last-child') : null
  pagina.entra(n.m, visible ? p : null, a ?? punta, escalaPagina(), punta && !a ? punta.getBoundingClientRect().right : visible ? p.x : undefined)
}
function guarda(luego?: () => void) {
  if (!isla || !pagina || !fuera) return
  const n = fuera, p = enVentana(n), visible = p.y > 0 && p.y < innerHeight
  pagina.sale(visible ? p : null, () => { n.fuera = false; fuera = null; isla?.toca(); luego?.() })
}
const alterna = () => (pagina?.estado === 'fuera' ? suelta() : guarda())

/** Deja que el navegador pinte y atienda antes de seguir. */
const respiro = () => new Promise((r) => setTimeout(r))

async function empieza() {
  isla = new Isla(lienzo)
  if (contacto) contacto.classList.add('con-isla')
  await Promise.all([isla.carga(estacion, luzDe()), document.fonts.ready])
  await respiro()
  giro.salta(reposo()); alza.salta(0)
  encuadra()
  const suave = !calma()
  if (suave) { alza.valor = HUNDIDA; giro.valor = reposo() - 34 }
  isla.alza = alza.valor; isla.giro = giro.valor
  await respiro()
  isla.pinta(0)
  raiz.classList.add('hay-isla')
  pagina = new MascotaPagina(document.querySelector<HTMLElement>('.mascota')!, alCambiar)

  let visto = true, antes = performance.now(), lentos = 0, medidos = 0
  const io = new IntersectionObserver((es) => {
    for (const e of es) (e.target as HTMLElement).dataset.visto = e.isIntersecting ? 'si' : ''
    const a = inicio.dataset.visto === 'si', b = contacto?.dataset.visto === 'si'
    visto = a || !!b
    if (a) muda(inicio); else if (b) muda(contacto!)
  }, { rootMargin: '80px 0px' })
  io.observe(inicio)
  if (contacto) io.observe(contacto)
  let ancho = innerWidth, alto = inicio.clientHeight
  new ResizeObserver(() => { if (escena.clientWidth !== ancho || Math.abs(escena.clientHeight - alto) > 1) { ancho = escena.clientWidth; alto = escena.clientHeight; if (!arrastre) giro.meta = reposo(); encuadra() } }).observe(inicio)

  const cuadro = (ahora: number) => {
    requestAnimationFrame(cuadro)
    const dt = Math.min(0.05, (ahora - antes) / 1000), real = ahora - antes
    antes = ahora
    if (!visto || document.hidden || !isla) return
    const mueve = [giro, pitch, alza].map((m) => m.avanza(dt)).some(Boolean)
    if (mueve) {
      isla.giro = giro.valor; isla.pitch = cota(pitch.valor, 0.42, 0.75); isla.alza = Math.min(0, alza.valor); isla.toca()
      // Si el equipo no da abasto girando, píxeles más grandes: cuesta la mitad
      medidos++; if (real > 42) lentos++
      if (medidos === 40) { if (lentos > 26 && extra < 2) { extra++; encuadra() } medidos = lentos = 0 }
    }
    // Con movimiento reducido, el mar y las mascotas se quedan en su primer cuadro
    const q = calma()
    isla.pinta(ahora / 1000, isla.vive(q ? 0 : dt, q ? 0 : ahora / 1000), q)
  }
  requestAnimationFrame(cuadro)
  if (suave) { alza.meta = 0; giro.meta = reposo() }

  // El gato va primero: es el que salta al titular. El resto llega después.
  const gato = await isla.suelta('gato_naranja', 330, 350)
  gato.hasta = Infinity
  alCambiar()
  setTimeout(() => { if (scrollY < innerHeight * 0.6 && pagina?.estado === 'fuera') suelta(gato); gato.hasta = 0 }, suave ? 1500 : 0)
  for (const [id, x, y] of [['perro_corgi', 420, 390], ['capibara_mandarina', 250, 290], ['pudu_chileno', 470, 520], ['pinguino', 560, 440]] as const) await isla.suelta(id, x, y).catch(() => {})
  // La otra hora del día, para que el cambio de tema no espere
  const pide = () => isla?.prepara(estacion, luzDe() === 'dia' ? 'noche' : 'dia').catch(() => {})
  'requestIdleCallback' in window ? requestIdleCallback(pide, { timeout: 4000 }) : setTimeout(pide, 2500)
}

// ── Mandos ─────────────────────────────────────────────────────────────────

let arrastre: { x: number; y: number; giro: number; vx: number; t: number; movido: boolean } | null = null
lienzo.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX, y: e.clientY, giro: giro.valor, vx: 0, t: performance.now(), movido: false }; lienzo.setPointerCapture(e.pointerId) })
lienzo.addEventListener('pointermove', (e) => {
  if (!isla) return
  if (arrastre) {
    const dx = e.clientX - arrastre.x, t = performance.now()
    if (Math.abs(dx) > 5) arrastre.movido = true
    if (!arrastre.movido) return
    const g = arrastre.giro - dx * 0.32
    arrastre.vx = (g - giro.valor) / Math.max(0.008, (t - arrastre.t) / 1000); arrastre.t = t
    giro.meta = giro.valor = g; giro.vel = 0
    isla.giro = g; isla.toca()
  } else if (e.pointerType !== 'touch') {
    const r = lienzo.getBoundingClientRect(), k = dpr / esc
    lienzo.style.cursor = isla.bajo((e.clientX - r.left) * k, (e.clientY - r.top) * k) ? 'pointer' : ''
    if (!calma()) pitch.meta = 0.55 + ((e.clientY - r.top) / r.height - 0.5) * 0.12
  }
})
const suelto = (e: PointerEvent) => {
  const a = arrastre
  arrastre = null
  if (!a || !isla) return
  if (a.movido) { giro.meta = giro.valor + cota(a.vx, -500, 500) * (performance.now() - a.t < 80 ? 0.22 : 0); giro.vel = calma() ? 0 : cota(a.vx, -500, 500); return }
  if (e.type !== 'pointerup') return
  const r = lienzo.getBoundingClientRect(), k = dpr / esc, n = isla.bajo((e.clientX - r.left) * k, (e.clientY - r.top) * k)
  if (n) pagina?.estado === 'fuera' ? suelta(n) : guarda(() => suelta(n))
}
lienzo.addEventListener('pointerup', suelto)
lienzo.addEventListener('pointercancel', suelto)

const gira = (g: number) => { giro.meta = Math.round((giro.meta + g) / 5) * 5; if (calma()) { giro.salta(giro.meta); if (isla) isla.giro = giro.meta }; isla?.toca() }
async function cambiaEstacion() {
  estacion = ORDEN[(ORDEN.indexOf(estacion) + 1) % 4]
  rotula()
  await isla?.viste(estacion, luzDe()).catch(() => {})
}
const rotula = () => { botonEstacion.querySelector('span')!.textContent = botonEstacion.dataset[estacion] ?? '' }
rotula()
mandos.querySelector('[data-izquierda]')!.addEventListener('click', () => gira(-45))
mandos.querySelector('[data-derecha]')!.addEventListener('click', () => gira(45))
botonEstacion.addEventListener('click', cambiaEstacion)
botonMascota.addEventListener('click', alterna)
window.addEventListener('accion', (e) => {
  const a = (e as CustomEvent<string>).detail
  if (a === 'mascota') alterna()
  if (a === 'girar') gira(90)
  if (a === 'estacion') cambiaEstacion()
})
window.addEventListener('themechange', (e) => {
  if (isla) (e as CustomEvent<{ espera: Promise<unknown>[] }>).detail.espera.push(isla.viste(estacion, luzDe()).then(() => isla?.pinta(performance.now() / 1000, true)))
})
/* Otra sala pide soltar a una mascota que no está en la isla */
window.addEventListener('suelta', async (e) => {
  const { id, desde } = (e as CustomEvent<{ id: string; desde: { x: number; y: number; escala: number } }>).detail
  if (!isla || !pagina) return
  const { mascota } = await import('./voxel')
  const m = await mascota(id)
  const entra = () => { fuera = isla!.vecinas.find((n) => n.id === id) ?? null; if (fuera) fuera.fuera = true; pagina!.entra(m, desde, null, escalaPagina(), desde.x) }
  if (pagina.estado === 'fuera') entra()
  else if (fuera) guarda(entra)
  else pagina.sale(null, entra)
})

empieza().catch((e) => {
  /* Sin WebGL2 o sin red: queda la imagen fija, y la página sigue completa */
  console.warn('La isla no pudo dibujarse:', e)
  raiz.classList.add('sin-isla')
  mandos.hidden = true
})
