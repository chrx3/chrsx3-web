/* Las formas de gpui-m3 (src/shapes.rs): radio según el ángulo, muestreado siempre
   con los mismos puntos, así una se convierte en otra interpolando punto a punto. */
import { calma, LENTO, Muelle, NORMAL, RAPIDO, resuelve, type Resorte } from './resorte'

const boton = document.getElementById('forma'), camino = document.getElementById('forma-camino')
if (boton && camino) {
  const N = 360, TAU = Math.PI * 2
  const poligono = (t: number, lados: number, r: number, giro: number) => { const a = TAU / lados, l = ((((t - giro) % a) + a) % a) - a / 2; return (Math.cos(Math.PI / lados) / Math.cos(l)) * (1 - r) + r }
  const formas: ((t: number) => number)[] = [
    (t) => 1 + 0.065 * Math.cos(9 * t), // cookie9
    (t) => 1 + 0.2 * Math.cos(4 * t + Math.PI / 4), // clover4
    (t) => poligono(t, 5, 0.28, -Math.PI / 2), // pentagon
    (t) => 1 + 0.13 * Math.cos(8 * t), // clover8
    (t) => poligono(t, 4, 0.22, 0), // gem
    (t) => 1 + 0.13 * Math.cos(8 * t) ** 3, // sunny
    (t) => poligono(t, 3, 0.3, -Math.PI / 2), // triangle
    (t) => 1 + 0.11 * Math.cos(4 * t), // cookie4
    () => 1, // circle
    (t) => 1 + 0.1 * Math.cos(10 * t) ** 3, // softBurst
    (t) => 1 + 0.085 * Math.cos(6 * t), // cookie6
  ]
  const puntos = formas.map((f) => Array.from({ length: N }, (_, i) => f((i / N) * TAU)))
  const tipos: Record<string, Resorte> = { rapido: RAPIDO, normal: NORMAL, lento: LENTO }
  let tipo = 'normal', cual = 0, de = puntos[0], raf = 0, antes = 0
  const paso = new Muelle(1, 1, NORMAL), giro = new Muelle(0, 0, NORMAL), tam = new Muelle(1, 1, RAPIDO)
  let ahora = [...puntos[0]]
  const pinta = () => {
    let d = ''
    for (let i = 0; i < N; i++) {
      const r = (ahora[i] = de[i] + (puntos[cual][i] - de[i]) * paso.valor) * 1.08 * tam.valor, a = (i / N) * TAU + giro.valor
      d += `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(4)} ${(r * Math.sin(a)).toFixed(4)}`
    }
    camino.setAttribute('d', d + 'Z')
  }
  const cuadro = (t: number) => {
    const dt = Math.min(0.04, (t - antes) / 1000); antes = t
    const sigue = [paso, giro, tam].map((m) => m.avanza(dt)).some(Boolean)
    pinta()
    raf = sigue ? requestAnimationFrame(cuadro) : 0
  }
  const anda = () => { if (calma()) { for (const m of [paso, giro, tam]) m.salta(m.meta); pinta() } else if (!raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro) } }
  const cambia = () => { de = [...ahora]; cual = (cual + 1) % puntos.length; paso.salta(0); paso.meta = 1; paso.tipo = giro.tipo = tipos[tipo]; giro.meta += TAU / 6; anda() }
  boton.addEventListener('click', cambia)
  boton.addEventListener('pointerdown', () => { tam.meta = 0.88; anda() })
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) boton.addEventListener(e, () => { tam.meta = 1; anda() })
  pinta()

  // La curva del resorte elegido, de 0 a 650 ms
  const taller = document.getElementById('taller')!, curva = document.getElementById('curva')!, dice = document.getElementById('curva-dice')!
  const traza = () => {
    const r = tipos[tipo]
    let d = ''
    for (let i = 0; i <= 80; i++) d += `${i ? 'L' : 'M'}${i * 4} ${(90 - (1 - resuelve(r, 1, 0, (i / 80) * 0.65)[0]) * 68).toFixed(1)}`
    curva.setAttribute('d', d)
    dice.textContent = taller.dataset.curva!.replace('{k}', String(r.k)).replace('{z}', r.z.toLocaleString(document.documentElement.lang))
  }
  const resortes = [...taller.querySelectorAll<HTMLButtonElement>('[data-resorte]')]
  resortes.forEach((b) => b.addEventListener('click', () => { tipo = b.dataset.resorte!; resortes.forEach((o) => o.setAttribute('aria-pressed', String(o === b))); traza(); cambia() }))
  traza()

  const semillas = [...taller.querySelectorAll<HTMLButtonElement>('[data-semilla]')], sala = document.getElementById('gpui-m3')!
  const siembra = (b: HTMLButtonElement, foco = false) => {
    semillas.forEach((o) => { o.setAttribute('aria-checked', String(o === b)); o.tabIndex = o === b ? 0 : -1 })
    sala.style.setProperty('--semilla', b.dataset.semilla!)
    if (foco) b.focus()
  }
  semillas.forEach((b, i) => {
    b.addEventListener('click', () => siembra(b))
    b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); siembra(semillas[(i + d + semillas.length) % semillas.length], true) } })
  })
}
