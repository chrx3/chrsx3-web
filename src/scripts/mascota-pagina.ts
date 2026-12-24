/* La mascota suelta en la página: camina sobre las letras y los bordes marcados con
   data-piso, salta de uno a otro, mira el cursor y se puede tomar y lanzar.
     data-piso="letras"  cada letra es un escalón a su propia altura
     data-piso           el borde de arriba del elemento */
import { LADO, PISO, Pintor, type Mascota } from './voxel'
import { calma, cota } from './resorte'

interface Tramo { x0: number; x1: number; y: number; letra?: HTMLElement }
interface Salto { x0: number; y0: number; vx: number; vy: number; t: number; T: number; x1: number; y1: number; e0: number; e1: number; luego?: () => void }
type Estado = 'fuera' | 'quieta' | 'anda' | 'toma-impulso' | 'salta' | 'cae' | 'tomada'

const G = 2600
const azar = (a: number, b: number) => a + Math.random() * (b - a)
const medidor = document.createElement('canvas').getContext('2d')!

/** Las letras de un elemento con la altura real de cada una, en coordenadas de la página. */
export function letras(el: HTMLElement): Tramo[] {
  const cs = getComputedStyle(el), out: Tramo[] = [], r = document.createRange()
  medidor.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  const paseo = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let n = paseo.nextNode(); n; n = paseo.nextNode()) {
    const t = n.textContent ?? ''
    for (let i = 0; i < t.length; i++) {
      if (!t[i].trim()) continue
      r.setStart(n, i); r.setEnd(n, i + 1)
      const c = r.getBoundingClientRect(), m = medidor.measureText(t[i])
      if (!c.width) continue
      const base = c.top + (c.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
      const p = n.parentElement
      out.push({ x0: c.left + scrollX, x1: c.right + scrollX, y: base - m.actualBoundingBoxAscent + scrollY, letra: p?.classList.contains('letra') ? p : undefined })
    }
  }
  return out
}

export class MascotaPagina {
  estado: Estado = 'fuera'
  m: Mascota | null = null
  x = 0
  y = 0
  escala = 2
  private caja: HTMLElement
  private lienzo: HTMLCanvasElement
  private g: CanvasRenderingContext2D
  private pintor = new Pintor()
  private piso: HTMLElement | null = null
  private pisos = new Map<HTMLElement, Tramo[]>()
  private giro = 170
  private quiere = 170
  private mira = 0
  private pose = 'pie'
  private cuadro = 0
  private reloj = 0
  private transicion: string | null = null
  private meta: number | null = null
  private salto: Salto | null = null
  private vx = 0
  private vy = 0
  private hasta = 0
  private lejos = 0
  private ultimo = ''
  private raf = 0
  private t = 0
  private cursor = { x: -1e4, y: -1e4, t: 0 }
  private agarre: { dx: number; dy: number; x: number; y: number; t: number; movido: boolean; huella: { x: number; y: number; t: number }[] } | null = null
  private quieto = calma()

  constructor(caja: HTMLElement, private alCambiar: () => void) {
    this.caja = caja
    this.lienzo = caja.querySelector('canvas')!
    this.lienzo.width = this.lienzo.height = LADO
    this.g = this.lienzo.getContext('2d')!
    const b = caja.querySelector('button')!
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') this.cursor = { x: e.pageX, y: e.pageY, t: this.t } }, { passive: true })
    addEventListener('resize', () => { this.pisos.clear(); if (this.piso && this.estado !== 'fuera' && this.estado !== 'salta') this.acomoda() })
    document.fonts?.ready.then(() => this.pisos.clear())
    b.addEventListener('pointerdown', (e) => {
      if (this.estado === 'fuera' || this.estado === 'salta') return
      b.setPointerCapture(e.pointerId)
      this.agarre = { dx: this.x - e.pageX, dy: this.y - e.pageY, x: e.pageX, y: e.pageY, t: performance.now(), movido: false, huella: [] }
    })
    b.addEventListener('pointermove', (e) => {
      const a = this.agarre
      if (!a) return
      if (!a.movido && Math.hypot(e.pageX - a.x, e.pageY - a.y) < 6) return
      if (!a.movido) { a.movido = true; this.estado = 'tomada'; this.caja.classList.add('tomada'); this.pon('cae') }
      this.x = e.pageX + a.dx; this.y = e.pageY + a.dy
      a.huella.push({ x: e.clientX, y: e.clientY, t: performance.now() })
      if (a.huella.length > 6) a.huella.shift()
    })
    const suelta = () => {
      const a = this.agarre
      this.agarre = null
      this.caja.classList.remove('tomada')
      if (!a) return
      if (!a.movido) return this.caricia()
      const p = a.huella[0], q = a.huella[a.huella.length - 1], dt = p && q ? (q.t - p.t) / 1000 : 0
      this.vx = dt > 0.01 ? cota((q.x - p.x) / dt, -1500, 1500) : 0
      this.vy = dt > 0.01 ? cota((q.y - p.y) / dt, -1700, 1200) : 0
      this.estado = 'cae'
    }
    b.addEventListener('pointerup', suelta)
    b.addEventListener('pointercancel', suelta)
    b.addEventListener('click', (e) => { if (e.detail === 0) this.caricia() }) // con teclado
  }

  // ── Pisos ────────────────────────────────────────────────────────────────

  private tramos(el: HTMLElement) {
    let t = this.pisos.get(el)
    if (!t) {
      if (el.dataset.piso === 'letras') t = letras(el)
      else { const r = el.getBoundingClientRect(), m = 14; t = r.width ? [{ x0: r.left + scrollX + m, x1: r.right + scrollX - m, y: r.top + scrollY }] : [] }
      this.pisos.set(el, t)
    }
    return t
  }
  private limites(el: HTMLElement) { const t = this.tramos(el); return { x0: Math.min(...t.map((k) => k.x0)) + 10, x1: Math.max(...t.map((k) => k.x1)) - 10 } }
  /** Lo más alto que hay bajo las patas. */
  private altura(el: HTMLElement, x: number) {
    let y = Infinity, letra: HTMLElement | undefined
    const patas = el.dataset.piso === 'letras' ? 9 : 2
    for (const t of this.tramos(el)) if (t.x1 > x - patas && t.x0 < x + patas && t.y < y) { y = t.y; letra = t.letra }
    return Number.isFinite(y) ? { y, letra } : null
  }
  private aLaVista(margen = 70) {
    const arriba = scrollY + margen + 40 * this.escala, abajo = scrollY + innerHeight - 24
    return [...document.querySelectorAll<HTMLElement>('[data-piso]')].filter((el) => {
      const r = el.getBoundingClientRect()
      if (!r.width || r.top > innerHeight + 200 || r.bottom < -200) return false
      return this.tramos(el).some((t) => t.y > arriba && t.y < abajo && t.x1 > 20 && t.x0 < innerWidth - 20)
    })
  }
  private lugar(el: HTMLElement, cerca = this.x) {
    const arriba = scrollY + 70 + 40 * this.escala, abajo = scrollY + innerHeight - 24
    const t = this.tramos(el).filter((k) => k.y > arriba && k.y < abajo && k.x1 > 20 && k.x0 < innerWidth - 20)
    if (!t.length) return null
    const k = t.reduce((a, b) => (Math.abs((a.x0 + a.x1) / 2 - cerca) < Math.abs((b.x0 + b.x1) / 2 - cerca) ? a : b))
    const x = cota(cerca, Math.max(k.x0 + 4, 30), Math.max(Math.min(k.x1 - 4, innerWidth - 30), 31))
    return { x, y: this.altura(el, x)?.y ?? k.y }
  }
  private acomoda() { if (!this.piso) return; const p = this.lugar(this.piso); if (p) { this.x = p.x; this.y = p.y; this.meta = null } }

  // ── Entrar y salir ───────────────────────────────────────────────────────

  /** Salta desde un punto de la ventana hasta un piso, creciendo de la escala de la isla a la de la página. */
  entra(m: Mascota, desde: { x: number; y: number; escala: number } | null, a: HTMLElement | null, escala: number, cercaDe?: number) {
    this.m = m; this.escala = escala
    this.caja.hidden = false
    const el = a ?? this.aLaVista()[0] ?? null
    const p = el && this.lugar(el, cercaDe ?? innerWidth / 2)
    this.piso = el
    if (this.quieto || !desde || !p) {
      if (p) { this.x = p.x; this.y = p.y; this.estado = 'quieta'; this.pon('sentado'); this.giro = this.quiere = 160; this.hasta = Infinity } else { this.estado = 'cae'; this.x = innerWidth / 2; this.y = scrollY - 40; this.vx = this.vy = 0 }
      if (!this.quieto && p) this.hasta = this.t + 3
    } else {
      this.x = desde.x + scrollX; this.y = desde.y + scrollY
      this.lanza(p.x, p.y, 150, desde.escala, escala)
    }
    this.alCambiar()
    this.arranca()
  }
  /** Vuelve a un punto de la ventana (su lugar en la isla) y avisa al llegar. */
  sale(hacia: { x: number; y: number; escala: number } | null, luego: () => void) {
    const fin = () => { this.estado = 'fuera'; this.caja.hidden = true; cancelAnimationFrame(this.raf); this.raf = 0; luego(); this.alCambiar() }
    if (this.quieto || !hacia || this.estado === 'fuera') return fin()
    this.lanza(hacia.x + scrollX, hacia.y + scrollY, 120, this.escala, hacia.escala, fin)
  }
  private lanza(x1: number, y1: number, alto: number, e0 = this.escala, e1 = this.escala, luego?: () => void) {
    const cima = Math.min(this.y, y1) - alto
    const vy = -Math.sqrt(2 * G * (this.y - cima)), T = -vy / G + Math.sqrt((2 * (y1 - cima)) / G)
    this.salto = { x0: this.x, y0: this.y, vx: (x1 - this.x) / T, vy, t: 0, T, x1, y1, e0, e1, luego }
    this.quiere = x1 > this.x ? 100 : 260
    this.estado = 'toma-impulso'; this.hasta = this.t + 0.16
    this.meta = null
    this.pon('agacha')
  }

  // ── Conducta ─────────────────────────────────────────────────────────────

  private pon(p: string) {
    if (p === this.pose && !this.transicion) return
    const paso = `${this.pose}>${p}`
    this.cuadro = 0; this.reloj = 0
    if (this.m && paso in this.m.datos.poses) { this.transicion = p; this.pose = paso } else { this.transicion = null; this.pose = this.m?.datos.poses[p] ? p : 'pie' }
  }
  private get postura() { return this.transicion ?? this.pose }
  caricia() {
    if (this.estado !== 'quieta' && this.estado !== 'anda') return
    this.estado = 'quieta'; this.meta = null
    this.quiere = 176
    this.pon(this.postura === 'sentado' ? 'lame' : 'sentado')
    this.hasta = this.t + 2.6
    const c = document.createElement('canvas')
    c.className = 'corazon'; c.width = 9; c.height = 8
    const g = c.getContext('2d')!
    ;['.11...11.', '1221.1221', '122212221', '122222221', '.1222221.', '..12221..', '...121...', '....1....'].forEach((f, y) => [...f].forEach((k, x) => { if (k !== '.') { g.fillStyle = k === '1' ? '#4a0f1c' : '#ff5a6e'; g.fillRect(x, y, 1, 1) } }))
    c.style.left = `${this.x}px`; c.style.top = `${this.y - 44 * this.escala}px`
    this.caja.parentElement!.append(c)
    setTimeout(() => c.remove(), 1100)
  }
  private decide() {
    const el = this.piso
    if (!el) return
    const p = this.postura, k = Math.random()
    if (p === 'dormido' && k < 0.6) { this.hasta = this.t + azar(4, 8); return }
    if (p === 'echado' && k < 0.4) { this.pon('dormido'); this.hasta = this.t + azar(7, 13); return }
    if (p === 'sentado' && k < 0.3) { this.pon(k < 0.15 ? 'lame' : 'echado'); this.hasta = this.t + azar(3, 6); return }
    if (p === 'pie' && k < 0.28) { this.pon('sentado'); this.quiere = azar(145, 215); this.hasta = this.t + azar(3, 6); return }
    if (p === 'pie' && k < 0.36 && this.m?.datos.poses.estira) { this.pon('estira'); this.hasta = this.t + 1.6; return }
    if (k > 0.72) {
      const otros = this.aLaVista().filter((o) => o !== el).map((o) => ({ o, p: this.lugar(o) })).filter((o) => o.p && Math.abs(o.p.y - this.y) < 520)
      const a = otros[Math.floor(Math.random() * otros.length)]
      if (a?.p) { this.piso = a.o; this.lanza(a.p.x, a.p.y, azar(50, 90)); return }
    }
    const { x0, x1 } = this.limites(el), a = cota(this.x + azar(80, 320) * (Math.random() < 0.5 ? -1 : 1), Math.max(x0, 30), Math.min(x1, innerWidth - 30))
    if (Math.abs(a - this.x) > 24 && this.altura(el, a)) { this.meta = a; this.estado = 'anda'; this.pon('paso') } else this.hasta = this.t + 0.8
  }
  private aterriza(letra?: HTMLElement) {
    this.estado = 'quieta'; this.salto = null
    this.pose = this.m?.datos.poses.agacha ? 'agacha' : 'pie'; this.transicion = null; this.cuadro = 99
    this.hasta = this.t + 0.28
    letra?.animate([{ transform: 'none' }, { transform: 'scale(1.07, .8)', offset: 0.18 }, { transform: 'scale(.97, 1.06)', offset: 0.45 }, { transform: 'scale(1.01, .985)', offset: 0.7 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' })
  }

  private arranca() { if (!this.raf) { let antes = performance.now(); const f = (a: number) => { const dt = Math.min(0.04, (a - antes) / 1000); antes = a; this.raf = requestAnimationFrame(f); if (!document.hidden) this.paso(dt) }; this.raf = requestAnimationFrame(f) } }

  private paso(dt: number) {
    const { m } = this
    if (!m) return
    this.t += dt; this.reloj += dt
    let e = this.escala, vuelta = 0
    switch (this.estado) {
      case 'toma-impulso':
        e = this.salto!.e0
        if (this.t > this.hasta) { this.estado = 'salta'; this.pon('salta') }
        break
      case 'salta': {
        const s = this.salto!
        s.t += dt
        const k = Math.min(1, s.t / s.T)
        this.x = s.x0 + s.vx * s.T * k
        this.y = s.y0 + s.vy * s.T * k + (G / 2) * (s.T * k) ** 2
        e = s.e0 + (s.e1 - s.e0) * k
        if (s.t > -s.vy / G) this.pon('cae')
        if (k >= 1) {
          this.x = s.x1; this.y = s.y1
          if (s.luego) { this.salto = null; s.luego(); return }
          this.aterriza(this.piso ? this.altura(this.piso, this.x)?.letra : undefined)
        }
        break
      }
      case 'cae': {
        const antes = this.y
        this.vy = Math.min(this.vy + G * dt, 2200)
        this.x += this.vx * dt; this.y += this.vy * dt
        const borde = 20 * this.escala
        if (this.x < borde || this.x > innerWidth - borde) { this.x = cota(this.x, borde, innerWidth - borde); this.vx *= -0.5 }
        if (this.vy > 0) for (const el of this.aLaVista(-200)) {
          const h = this.altura(el, this.x)
          if (h && h.y >= antes - 2 && h.y <= this.y) { this.y = h.y; this.piso = el; this.aterriza(h.letra); break }
        }
        this.pon(this.vy < 0 ? 'salta' : 'cae')
        break
      }
      case 'tomada': {
        const a = this.agarre?.huella, p = a?.[0], q = a?.[a.length - 1]
        vuelta = p && q && performance.now() - q.t < 90 ? cota((q.x - p.x) * 0.35, -28, 28) : 0
        break
      }
      case 'anda': {
        const el = this.piso, d = (this.meta ?? this.x) - this.x
        this.quiere = d > 0 ? 90 : 270
        const lento = Math.abs(((this.quiere - this.giro + 540) % 360) - 180) > 60 ? 0.2 : 1
        this.x += Math.sign(d) * Math.min(Math.abs(d), 30 * this.escala * dt * lento)
        const h = el && this.altura(el, this.x)
        if (h) this.y += (h.y - this.y) * (1 - Math.exp(-16 * dt))
        if (Math.abs(d) < 1.5) { this.estado = 'quieta'; this.meta = null; this.pon('pie'); this.quiere = azar(140, 220); this.hasta = this.t + azar(1.2, 3.5) }
        break
      }
      case 'quieta': {
        const h = this.piso && this.altura(this.piso, this.x)
        if (h) this.y += (h.y - this.y) * (1 - Math.exp(-16 * dt))
        if (this.pose === 'agacha' && this.t > this.hasta - 0.02) { this.pon('pie'); this.hasta = this.t + azar(1.5, 3) } else if (this.t > this.hasta && !this.quieto) this.decide()
      }
    }
    // Si se quedó fuera de la vista, entra cayendo al piso más cercano que se vea
    if ((this.estado === 'quieta' || this.estado === 'anda') && (this.y < scrollY + 30 || this.y > scrollY + innerHeight + 30 * this.escala)) {
      this.lejos += dt
      if (this.lejos > 0.3) {
        const el = this.aLaVista(120)[0], p = el && this.lugar(el)
        if (el && p) {
          this.lejos = 0; this.piso = el; this.x = p.x
          if (this.quieto) this.y = p.y
          else { this.y = scrollY - 10; this.vx = 0; this.vy = 200; this.estado = 'cae'; this.pose = 'cae'; this.transicion = null }
        }
      }
    } else this.lejos = 0

    // Cuadros: caminar va parejo y las transiciones se detienen en el último
    const n = m.cuadros(this.pose)
    if (this.reloj > (this.pose === 'paso' ? 0.085 : this.transicion ? 0.09 : 0.24)) {
      this.reloj = 0; this.cuadro++
      if (this.transicion && this.cuadro >= n) { this.pose = m.datos.poses[this.transicion] ? this.transicion : 'pie'; this.transicion = null; this.cuadro = 0 }
    }
    const cuadro = this.pose === 'agacha' || this.pose === 'salta' || this.pose === 'cae' ? Math.min(this.cuadro, m.cuadros(this.pose) - 1) : this.cuadro

    const falta = ((this.quiere - this.giro + 540) % 360) - 180
    this.giro += Math.sign(falta) * Math.min(Math.abs(falta), 420 * dt)
    const dormida = this.pose === 'dormido'
    const cx = this.cursor.x - this.x, cy = this.cursor.y - (this.y - 26 * e), atenta = !dormida && this.estado === 'quieta' && this.t - this.cursor.t < 4 && Math.hypot(cx, cy) < 700
    const mira = atenta ? cota(180 - cota(cx / 260, -1, 1) * 75 - this.giro, -70, 70) : 0
    this.mira += (mira - this.mira) * (1 - Math.exp(-9 * dt))

    const g6 = Math.round(this.giro / 6) * 6, m6 = Math.round(this.mira / 6) * 6
    const huella = `${m.id}|${this.pose}|${cuadro % m.cuadros(this.pose)}|${g6}|${m6}|${dormida}`
    if (huella !== this.ultimo) { this.ultimo = huella; this.g.putImageData(this.pintor.pinta(m, this.pose, cuadro, g6, m6, dormida), 0, 0) }
    const lado = LADO * e
    this.caja.style.width = this.caja.style.height = `${lado}px`
    this.caja.style.transform = `translate3d(${(this.x - lado / 2).toFixed(1)}px, ${(this.y - (PISO + 3) * e).toFixed(1)}px, 0) rotate(${vuelta.toFixed(1)}deg)`
  }
}
