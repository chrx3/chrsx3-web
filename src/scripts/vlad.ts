/* La isla de Vlad: guarda en memoria lo que se copia en la página y se despega del notch como una gota. */
import { calma, cota, Muelle } from './resorte'

const isla = document.getElementById('vlad-isla'), escena = document.getElementById('vlad-escena')
if (isla && escena) {
  const lista = document.getElementById('vlad-cosas')!, vacio = document.getElementById('vlad-vacio')!, boton = document.getElementById('vlad-despega')!
  const cuello = escena.querySelector('path')!, muesca = escena.querySelector<HTMLElement>('.muesca')!
  const cosas: { texto: string; hora: string }[] = []
  const idioma = document.documentElement.lang

  const dibuja = () => {
    vacio.hidden = cosas.length > 0
    lista.replaceChildren(...cosas.map((c) => {
      const li = document.createElement('li'), b = document.createElement('button'), pie = document.createElement('small')
      b.type = 'button'; b.dataset.copia = c.texto; b.title = isla.dataset.otra!
      if (/^#[\da-f]{6}$/i.test(c.texto)) { const i = document.createElement('i'); i.style.background = c.texto; b.append(i) }
      const s = document.createElement('span')
      s.textContent = c.texto; pie.textContent = c.hora
      b.append(s, pie); li.append(b)
      return li
    }))
  }
  window.addEventListener('copiado', (e) => {
    const texto = (e as CustomEvent<string>).detail.slice(0, 600), i = cosas.findIndex((c) => c.texto === texto)
    if (i >= 0) cosas.splice(i, 1)
    cosas.unshift({ texto, hora: new Date().toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit' }) })
    cosas.length = Math.min(cosas.length, 12)
    dibuja()
  })

  // ── La gota ──────────────────────────────────────────────────────────────
  const ROMPE = 92
  const x = new Muelle(0), y = new Muelle(0)
  let suelto = false, raf = 0, antes = 0, toma: { x: number; y: number; x0: number; y0: number } | null = null
  const pon = (si: boolean) => { suelto = si; isla.classList.toggle('suelto', si); boton.textContent = (si ? isla.dataset.pega : isla.dataset.suelta)! }
  const pinta = () => {
    isla.style.transform = `translate(${x.valor.toFixed(1)}px, ${y.valor.toFixed(1)}px)`
    const d = Math.hypot(x.valor * 0.5, Math.max(0, y.valor)), k = 1 - d / ROMPE
    if (k <= 0 || d < 1) { cuello.setAttribute('d', ''); return }
    // Un cuello que se afina hasta cortarse
    const w = escena.clientWidth, a = muesca.offsetWidth / 2, arriba = muesca.offsetHeight - 8, b = Math.min(isla.offsetWidth / 2 - 30, a + 40), cx = w / 2, abajo = y.valor + 14, medio = (arriba + abajo) / 2, fino = a * k ** 1.4 * 0.9, mx = cx + x.valor / 2
    cuello.setAttribute('d', `M${cx - a} ${arriba - 16}V${arriba}C${mx - fino} ${arriba + 6} ${mx - fino} ${medio} ${mx - fino} ${medio}S${mx - fino} ${abajo - 6} ${cx + x.valor - b} ${abajo}H${cx + x.valor + b}C${mx + fino} ${abajo - 6} ${mx + fino} ${medio} ${mx + fino} ${medio}S${mx + fino} ${arriba + 6} ${cx + a} ${arriba}V${arriba - 16}Z`)
  }
  const paso = (t: number) => {
    const dt = Math.min(0.04, (t - antes) / 1000); antes = t
    const sigue = [x.avanza(dt), y.avanza(dt)].some(Boolean)
    pinta()
    raf = sigue || toma ? requestAnimationFrame(paso) : 0
  }
  const anda = () => { if (calma()) { x.salta(x.meta); y.salta(y.meta); pinta() } else if (!raf) { antes = performance.now(); raf = requestAnimationFrame(paso) } }
  const lleva = (a: number, b: number) => {
    const m = (escena.clientWidth - isla.offsetWidth) / 2
    x.meta = cota(a, -Math.max(0, m - 12), Math.max(0, m - 12)); y.meta = cota(b, 0, escena.clientHeight - isla.offsetHeight - 20)
    anda()
  }
  isla.querySelector<HTMLElement>('.asa')!.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('button')) return
    toma = { x: e.clientX, y: e.clientY, x0: x.valor, y0: y.valor }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    x.tipo = y.tipo = { k: 900, z: 0.8 }
  })
  isla.addEventListener('pointermove', (e) => {
    if (!toma) return
    let dx = toma.x0 + e.clientX - toma.x, dy = toma.y0 + e.clientY - toma.y
    const d = Math.hypot(dx * 0.5, Math.max(0, dy))
    if (!suelto) { if (d > ROMPE * 1.7) pon(true); else { dx *= 0.45; dy *= 0.5 } } // pegada, opone resistencia
    lleva(dx, dy)
  })
  const deja = () => { if (!toma) return; toma = null; x.tipo = y.tipo = { k: 260, z: 0.62 }; if (!suelto || Math.hypot(x.meta, y.meta) < 44) { pon(false); lleva(0, 0) } }
  isla.addEventListener('pointerup', deja); isla.addEventListener('pointercancel', deja)
  boton.addEventListener('click', () => { x.tipo = y.tipo = { k: 170, z: 0.6 }; pon(!suelto); suelto ? lleva(innerWidth < 900 ? 0 : -escena.clientWidth * 0.14, escena.clientHeight * 0.17) : lleva(0, 0) })
  addEventListener('resize', () => lleva(x.meta, y.meta))
}
