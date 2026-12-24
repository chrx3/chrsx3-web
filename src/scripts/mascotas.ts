/* Sala de Pet Float: la fila de mascotas y la mesa giratoria. */
import { PISO, Pintor, mascota, type Mascota } from './voxel'
import { calma, cota } from './resorte'

/* La mesa recorta el cuadro de la mascota a lo que ocupa y le pone debajo un disco de pasto que gira con ella */
const ANCHO = 64, ALTO = 64, IZQ = 14, ARRIBA = 13, RADIO = 28, CANTO = 5, PLANO = 0.36
const PASTO = [0x79c05a, 0x6cb24f, 0x8bcf69], FLOR = [0xfff4d6, 0xf26d8f], TIERRA = [0x58913d, 0x9a6338, 0x7d4d2b]
const azar = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
function disco(im: ImageData, giro: number) {
  const px = new Uint32Array(im.data.buffer), a = (giro * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), cy = PISO - ARRIBA
  px.fill(0)
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const u = x + 0.5 - ANCHO / 2
    for (let k = 0; k <= CANTO; k++) {
      const v = (y + 0.5 - k - cy) / PLANO, r = Math.hypot(u, v)
      if (r > RADIO) continue
      let t: number
      if (k) t = TIERRA[k === 1 ? 0 : k < 4 ? 1 : 2]
      else {
        const gx = Math.floor((u * c + v * s) / 3), gy = Math.floor((-u * s + v * c) / 3), h = azar(gx, gy)
        t = h > 0.95 && r > 13 ? FLOR[h > 0.975 ? 0 : 1] : PASTO[h > 0.62 ? 2 : h > 0.34 ? 0 : 1]
        if (Math.hypot(u, v * 0.9) < 9.5) t = 0x4f8f3c
      }
      px[y * ANCHO + x] = 0xff000000 | ((t & 255) << 16) | (t & 0xff00) | (t >> 16)
      break
    }
  }
}

const fila = document.getElementById('pet-fila'), mesa = document.getElementById('pet-mesa') as HTMLCanvasElement | null
if (fila && mesa) {
  const botones = [...fila.querySelectorAll<HTMLButtonElement>('[data-pet]')], nombre = document.getElementById('pet-nombre')!
  const pintor = new Pintor(), g = mesa.getContext('2d')!, listas = new Map<string, Mascota>(), quieto = calma()
  let elegida = botones[0].dataset.pet!, giro = 150, vel = quieto ? 0 : 22, tomada: { x: number; giro: number } | null = null, visible = false, raf = 0, antes = 0, reloj = 0, cuadro = 0, pose = 'pie', hasta = 0, t = 0, ultimo = ''
  const suelo = new ImageData(ANCHO, ALTO), aparte = document.createElement('canvas'), ga = aparte.getContext('2d')!
  const miras = botones.map(() => 170)

  const mini = (i: number) => {
    const m = listas.get(botones[i].dataset.pet!)
    if (m) botones[i].querySelector('canvas')!.getContext('2d')!.putImageData(pintor.pinta(m, 'pie', 0, 180, miras[i] - 180), 0, 0)
  }
  const elige = (b: HTMLButtonElement, foco = false) => {
    botones.forEach((o) => { o.setAttribute('aria-checked', String(o === b)); o.tabIndex = o === b ? 0 : -1 })
    elegida = b.dataset.pet!
    nombre.textContent = b.title; mesa.setAttribute('aria-label', b.title)
    pose = 'estira'; cuadro = 0; hasta = t + 1.5; ultimo = ''
    if (!raf) pinta()
    if (foco) b.focus({ preventScroll: true })
  }
  const pinta = () => {
    const m = listas.get(elegida)
    if (!m) return
    const k = `${elegida}${pose}${cuadro % m.cuadros(pose)}${Math.round(giro / 4)}`
    if (k === ultimo) return
    ultimo = k
    const v = Math.round(giro / 4) * 4, im = pintor.pinta(m, pose, cuadro, v)
    aparte.width = im.width; aparte.height = im.height; ga.putImageData(im, 0, 0)
    disco(suelo, v); g.putImageData(suelo, 0, 0); g.drawImage(aparte, -IZQ, -ARRIBA)
  }
  const paso = (a: number) => {
    raf = visible ? requestAnimationFrame(paso) : 0
    const dt = Math.min(0.05, (a - antes) / 1000); antes = a; t += dt; reloj += dt
    if (!tomada) { giro += vel * dt; if (!quieto) vel += (22 - vel) * (1 - Math.exp(-1.6 * dt)); else vel *= Math.exp(-4 * dt) }
    if (reloj > 0.13) { reloj = 0; if (!quieto) cuadro++ }
    if (t > hasta && !quieto) { pose = pose === 'pie' ? 'paso' : pose === 'paso' ? 'sentado' : 'pie'; cuadro = 0; hasta = t + (pose === 'paso' ? 4 : 2.6) }
    pinta()
  }

  mesa.addEventListener('pointerdown', (e) => { tomada = { x: e.clientX, giro }; vel = 0; mesa.setPointerCapture(e.pointerId) })
  mesa.addEventListener('pointermove', (e) => { if (!tomada) return; const n = tomada.giro - (e.clientX - tomada.x) * 0.7; vel = cota((n - giro) * 60, -700, 700); giro = n })
  const suelta = () => { tomada = null }
  mesa.addEventListener('pointerup', suelta); mesa.addEventListener('pointercancel', suelta)
  botones.forEach((b, i) => {
    b.addEventListener('click', () => elige(b))
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); elige(botones[(i + d + botones.length) % botones.length], true) } })
  })
  // Toda la fila sigue el cursor con la cabeza
  fila.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    botones.forEach((b, i) => { const r = b.getBoundingClientRect(), q = 180 - Math.round(cota((e.clientX - r.left - r.width / 2) / 260, -1, 1) * 7) * 9; if (q !== miras[i]) { miras[i] = q; mini(i) } })
  })
  document.getElementById('pet-suelta')!.addEventListener('click', () => {
    const r = mesa.getBoundingClientRect()
    window.dispatchEvent(new CustomEvent('suelta', { detail: { id: elegida, desde: { x: r.left + r.width / 2, y: r.top + (r.height * (PISO - ARRIBA)) / ALTO, escala: r.width / ANCHO } } }))
  })

  const trae = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    trae.disconnect()
    botones.forEach((b, i) => mascota(b.dataset.pet!).then((m) => { listas.set(m.id, m); mini(i); if (m.id === elegida) pinta() }).catch(() => (b.hidden = true)))
  }, { rootMargin: '900px 0px' })
  trae.observe(fila)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { antes = performance.now(); raf = requestAnimationFrame(paso) } }).observe(mesa)
}
