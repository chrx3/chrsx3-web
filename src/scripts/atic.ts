/* Sala de Atic: el cursor que cruza entre dos equipos y las pestañas de la pill. */
import { calma, Muelle } from './resorte'

const zona = document.getElementById('equipos')
if (zona) {
  const cursor = zona.querySelector<HTMLElement>('.cursor')!, cartel = cursor.querySelector('b')!
  const cosas = [...zona.querySelectorAll<HTMLButtonElement>('[data-cosa]')], pega = zona.querySelector<HTMLButtonElement>('[data-pega]')!, globos = zona.querySelector<HTMLElement>('.globos')!
  const equipos = [...zona.querySelectorAll<HTMLElement>('[data-equipo]')]
  const nombres = new Map(equipos.map((e) => [e, e.querySelector('[data-estado]')!.textContent ?? '']))
  const x = new Muelle(0, 0, { k: 120, z: 1 }), y = new Muelle(0, 0, { k: 120, z: 1 })
  let copiada: string | null = null, mia = false, visible = false, raf = 0, antes = 0, turno = 0, espera = 0

  const en = (e: Element, fx = 0.5, fy = 0.5) => { const a = zona.getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: r.left - a.left + r.width * fx, y: r.top - a.top + r.height * fy } }
  const marca = () => {
    const a = zona.getBoundingClientRect()
    const e = equipos.find((q) => { const r = q.getBoundingClientRect(); return a.left + x.valor >= r.left && a.left + x.valor <= r.right && a.top + y.valor >= r.top && a.top + y.valor <= r.bottom })
    if (!e || e.classList.contains('activa')) return
    equipos.forEach((q) => { q.classList.toggle('activa', q === e); q.querySelector('[data-estado]')!.textContent = q === e ? zona.dataset.aqui! : nombres.get(q)! })
    zona.classList.toggle('en-pc', e.dataset.equipo === 'pc')
  }
  const cuadro = (t: number) => {
    const dt = Math.min(0.05, (t - antes) / 1000); antes = t
    const sigue = [x.avanza(dt), y.avanza(dt)].some(Boolean)
    cursor.style.transform = `translate(${x.valor}px, ${y.valor}px)`
    marca()
    raf = sigue || mia ? requestAnimationFrame(cuadro) : 0
  }
  const anda = () => { if (!raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro) } }
  const copia = (b: HTMLButtonElement) => {
    copiada = b.dataset.cosa!
    cosas.forEach((c) => c.classList.toggle('copiada', c === b))
    cartel.textContent = zona.dataset.copiado!
  }
  const suelta = () => {
    if (!copiada) return
    const p = document.createElement('p')
    if (copiada.startsWith('#')) { const i = document.createElement('i'); i.style.background = copiada; p.append(i) }
    p.append(copiada)
    globos.append(p)
    while (globos.children.length > 3) globos.firstElementChild!.remove()
    copiada = null; cartel.textContent = ''
    cosas.forEach((c) => c.classList.remove('copiada'))
  }
  cosas.forEach((b) => b.addEventListener('click', () => { mio(); copia(b) }))
  pega.addEventListener('click', () => { mio(); suelta() })

  // Mientras nadie lo toca, se muestra solo; al primer gesto manda quien visita
  const mio = () => { mia = true; clearTimeout(espera) }
  const libre = () => { mia = false; zona.classList.remove('mia'); clearTimeout(espera); espera = window.setTimeout(demo, 4000) }
  const pasos: (() => number)[] = [
    () => { const p = en(cosas[turno % cosas.length], 0.3, 0.6); x.meta = p.x; y.meta = p.y; return 1300 },
    () => { copia(cosas[turno % cosas.length]); return 900 },
    () => { const p = en(pega, 0.35, 0.55); x.meta = p.x; y.meta = p.y; return 1700 },
    () => { suelta(); turno++; return 2200 },
  ]
  let paso = 0
  const demo = () => {
    if (mia || !visible || calma()) return
    zona.classList.add('viva')
    const t = pasos[paso++ % pasos.length]()
    anda()
    espera = window.setTimeout(demo, t)
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const rapido = { k: 1600, z: 1 }
    zona.addEventListener('pointermove', (e) => {
      if (!mia) { mio(); paso = 0 }
      zona.classList.add('viva', 'mia')
      x.tipo = y.tipo = rapido
      const a = zona.getBoundingClientRect()
      x.meta = e.clientX - a.left; y.meta = e.clientY - a.top
      anda()
    })
    zona.addEventListener('pointerleave', () => { x.tipo = y.tipo = { k: 120, z: 1 }; libre() })
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    clearTimeout(espera)
    if (visible && !mia) { if (!x.valor) { const p = en(equipos[0], 0.7, 0.8); x.salta(p.x); y.salta(p.y) } espera = window.setTimeout(demo, 500) }
  }, { threshold: 0.4 }).observe(zona)
}

// ── Pestañas de la pill ────────────────────────────────────────────────────
const pastilla = document.getElementById('pastilla')
if (pastilla) {
  const tabs = [...pastilla.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const elige = (b: HTMLButtonElement, foco = false) => {
    tabs.forEach((t) => {
      const si = t === b, panel = document.getElementById(t.getAttribute('aria-controls')!)!
      t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1
      panel.classList.toggle('elegido', si)
      const v = panel.querySelector('video')
      if (v) si && !calma() ? v.play().catch(() => {}) : v.pause()
    })
    const tira = b.parentElement!
    tira.scrollTo({ left: b.offsetLeft - tira.offsetLeft - (tira.clientWidth - b.offsetWidth) / 2, behavior: calma() ? 'instant' : 'smooth' })
    if (foco) b.focus({ preventScroll: true })
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => elige(b))
    b.addEventListener('keydown', (e) => {
      const a = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
      if (a !== undefined) { e.preventDefault(); elige(tabs[(a + tabs.length) % tabs.length], true) }
    })
  })
}
