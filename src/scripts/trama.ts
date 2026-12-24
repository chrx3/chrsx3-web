/* Una figura 3D en trama: por cada celda se lanza un rayo a una función de distancia
   y la luz decide el tamaño del punto. De día la tinta pinta la sombra; de noche, la luz. */
import { calma, cota } from './resorte'

const lienzo = document.getElementById('trama') as HTMLCanvasElement | null
const g = lienzo?.getContext('2d')
if (lienzo && g) {
  const sala = lienzo.closest<HTMLElement>('section')!, quieto = calma()
  let w = 0, h = 0, dpr = 1, celda = 12, figura = 'toro', ay = 0.6, ax = -0.75, vy = 0.35, vx = 0.12, toma: { x: number; y: number } | null = null, visible = false, raf = 0, antes = 0, tinta = '#1c27cf', noche = false, crece = 1

  const formas: Record<string, (x: number, y: number, z: number) => number> = {
    toro: (x, y, z) => Math.hypot(Math.hypot(x, z) - 0.92, y) - 0.4,
    esfera: (x, y, z) => { const r = Math.hypot(x, y, z); return (r - 1.15 - 0.055 * Math.sin(7 * x) * Math.sin(7 * y) * Math.sin(7 * z)) * 0.8 },
    cubo: (x, y, z) => { const a = Math.abs(x) - 0.66, b = Math.abs(y) - 0.66, c = Math.abs(z) - 0.66; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - 0.18 },
    gota: (x, y, z) => { const k = cota((y + 0.35) / 1.75, 0, 1), r = 0.88 * (1 - k) ** 0.75; return (Math.hypot(x, y - (-0.35 + 1.75 * k), z) - Math.max(r, 0.02)) * 0.62 },
  }
  const mide = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = sala.clientWidth; h = sala.clientHeight; lienzo.width = w * dpr; lienzo.height = h * dpr; pinta() }
  const color = () => { const cs = getComputedStyle(sala); tinta = cs.getPropertyValue('--tinta').trim(); noche = document.documentElement.dataset.theme === 'dark'; if (w) pinta() }

  const pinta = () => {
    const movil = w < 900, cx = movil ? w * 0.5 : w * 0.7, cy = movil ? h * 0.37 : h * 0.45, R = (movil ? Math.min(w * 0.35, 230) : Math.min(w * 0.21, h * 0.33)) * crece
    const cyw = Math.cos(ay), syw = Math.sin(ay), cxw = Math.cos(ax), sxw = Math.sin(ax), f = formas[figura]
    // Cámara y luz pasan al espacio de la figura: rota el rayo, no la figura
    const gira = (x: number, y: number, z: number): [number, number, number] => { const y1 = y * cxw + z * sxw, z1 = -y * sxw + z * cxw; return [x * cyw - z1 * syw, y1, x * syw + z1 * cyw] }
    const D = gira(0, 0, -1), L = gira(-0.52, 0.62, 0.59)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, h)
    g.fillStyle = tinta
    g.beginPath()
    const p = celda, max = p * 0.555, x0 = Math.max(0, cx - R * 1.75), x1 = Math.min(w, cx + R * 1.75), y0 = Math.max(0, cy - R * 1.75), y1 = Math.min(h, cy + R * 1.75)
    let fila = 0
    for (let y = y0 - (y0 % p) + p / 2; y < y1; y += p * 0.866, fila++) for (let x = x0 - (x0 % p) + (fila & 1 ? p : p / 2); x < x1; x += p) {
      const o = gira((x - cx) / R, -(y - cy) / R, 3)
      let t = 1.2, d = 1
      for (let i = 0; i < 56 && t < 4.8; i++) { d = f(o[0] + D[0] * t, o[1] + D[1] * t, o[2] + D[2] * t); if (d < 0.004) break; t += d }
      if (d > 0.015) continue
      const X = o[0] + D[0] * t, Y = o[1] + D[1] * t, Z = o[2] + D[2] * t, e = 0.012
      let a = f(X + e, Y, Z) - d, b = f(X, Y + e, Z) - d, c = f(X, Y, Z + e) - d
      const l = Math.hypot(a, b, c) || 1
      a /= l; b /= l; c /= l
      const luz = (0.5 + 0.5 * (a * L[0] + b * L[1] + c * L[2])) ** 1.7, borde = 1 + (a * D[0] + b * D[1] + c * D[2])
      const claro = cota(0.02 + luz + (noche ? 0.16 : -0.22) * borde ** 3, 0, 1)
      const r = max * Math.sqrt(noche ? claro : 1 - claro * 0.96)
      if (r < 0.5) continue
      g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832)
    }
    g.fill()
  }
  const paso = (t: number) => {
    const dt = Math.min(0.05, (t - antes) / 1000); antes = t
    raf = visible ? requestAnimationFrame(paso) : 0
    if (!toma) { ay += vy * dt; ax += vx * dt; const k = 1 - Math.exp(-1.2 * dt); vy += ((quieto ? 0 : 0.35) - vy) * k; vx += ((quieto ? 0 : (-0.95 + 0.25 * Math.sin(t / 2600) - ax) * 0.8) - vx) * k }
    if (crece < 1) crece = Math.min(1, crece + (1 - crece) * (1 - Math.exp(-9 * dt)) + 0.001)
    if (!toma && quieto && Math.abs(vy) + Math.abs(vx) < 0.01 && crece === 1) return
    pinta()
  }
  lienzo.addEventListener('pointerdown', (e) => { toma = { x: e.clientX, y: e.clientY }; lienzo.setPointerCapture(e.pointerId) })
  lienzo.addEventListener('pointermove', (e) => { if (!toma) return; const dx = (e.clientX - toma.x) * 0.009, dy = (e.clientY - toma.y) * 0.009; ay += dx; ax += dy; vy = cota(dx * 40, -6, 6); vx = cota(dy * 40, -6, 6); toma = { x: e.clientX, y: e.clientY } })
  const suelta = () => { toma = null }
  lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta)
  const botones = [...sala.querySelectorAll<HTMLButtonElement>('[data-figura]')]
  botones.forEach((b) => b.addEventListener('click', () => { figura = b.dataset.figura!; botones.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); if (quieto) pinta(); else crece = 0.55 }))
  document.getElementById('trama-punto')!.addEventListener('input', (e) => { celda = Number((e.target as HTMLInputElement).value); pinta() })
  window.addEventListener('themechange', color)
  color()
  new ResizeObserver(mide).observe(sala)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { antes = performance.now(); raf = requestAnimationFrame(paso) } }).observe(sala)
}
