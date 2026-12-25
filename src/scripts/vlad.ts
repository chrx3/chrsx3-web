/* La isla de Vlad: guarda en memoria lo que se copia en la página, busca, filtra y se despega
   del notch como una gota. Acá está lo que contiene y cómo se mueve; el vidrio, en vidrio-gl.ts. */
import { calma, cota, Muelle, type Resorte } from './resorte'
import { sopla, type Caja, type Cuadro, type Vidrio } from './vidrio-gl'

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const escena = el('vlad-escena'), isla = el('vlad-isla')
if (escena && isla) {
  const lista = el('vlad-cosas'), mac = el('vlad-mac'), macTitulo = el('vlad-mac-titulo'), hoy = el('vlad-hoy'), nada = el('vlad-nada'), busca = el<HTMLInputElement>('vlad-busca')
  const filtros = el('vlad-filtros'), abre = el('vlad-abre'), despega = el('vlad-despega'), captura = el('vlad-captura'), lienzo = el<HTMLCanvasElement>('vlad-lienzo'), titulo = el('h-vlad')
  const botones = [...filtros.querySelectorAll<HTMLButtonElement>('button')], sala = escena.closest<HTMLElement>('.sala')!, aviso = el('aviso'), d = escena.dataset
  const idioma = document.documentElement.lang
  const hora = (cuando: number) => new Date(cuando).toLocaleTimeString(idioma, { hour: '2-digit', minute: '2-digit', hour12: false })
  const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const mezcla = (a: number, b: number, k: number) => a + (b - a) * k

  // ── Lo que contiene ──────────────────────────────────────────────────────
  let filtro = 'todo'
  const cartas = () => [...lista.children] as HTMLElement[]
  const di = (texto: string) => { if (aviso) { aviso.textContent = ''; requestAnimationFrame(() => (aviso.textContent = texto)) } }
  const filtra = () => {
    const q = plano(busca.value.trim()), quieto = calma()
    const antes = new Map(cartas().filter((c) => !c.hidden).map((c) => [c, [c.offsetLeft, c.offsetTop]]))
    let hay = 0, enMac = 0
    for (const c of cartas()) { c.hidden = filtro === 'mac' || (filtro !== 'todo' && c.dataset.tipo !== filtro) || !plano(`${c.dataset.texto} ${c.dataset.app}`).includes(q); if (!c.hidden) hay++ }
    const conMac = filtro === 'mac' || (filtro === 'todo' && q.length > 1)
    for (const c of mac.children as Iterable<HTMLElement>) { c.hidden = !conMac || !plano(c.dataset.texto!).includes(q); if (!c.hidden) enMac++ }
    hoy.hidden = !hay; mac.hidden = macTitulo.hidden = !enMac; nada.hidden = hay + enMac > 0
    if (quieto) return
    // Filtrar mueve las tarjetas, no las cambia
    for (const c of cartas()) {
      if (c.hidden) continue
      const a = antes.get(c), x = c.offsetLeft, y = c.offsetTop
      if (!a) c.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2, 1, .3, 1)' })
      else if (a[0] !== x || a[1] !== y) c.animate([{ transform: `translate(${a[0] - x}px, ${a[1] - y}px)` }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.2, 1.15, .35, 1)' })
    }
  }
  busca.addEventListener('input', () => { isla.querySelector('.lista')!.scrollTop = 0; filtra() })

  const guarda = (texto: string, imagen?: string) => {
    const vieja = !imagen && cartas().find((c) => c.dataset.texto === texto)
    if (vieja) vieja.remove()
    const li = (el<HTMLTemplateElement>('vlad-molde').content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement
    const b = li.querySelector('button')!, pie = b.querySelector('small')!, pon = (que: string, t = '') => { const e = document.createElement(que); e.textContent = t; pie.before(e); return e }
    li.dataset.texto = texto; li.dataset.app = d.aqui; li.dataset.tipo = 'textos'
    if (imagen) { li.dataset.tipo = 'imagenes'; b.classList.add('foto'); const i = pon('img') as HTMLImageElement; i.src = imagen; i.alt = texto; i.draggable = false }
    else if (/^#[\da-f]{6}$/i.test(texto)) { const i = pon('i'); i.className = 'color'; i.style.background = texto; pon('code', texto) }
    else if (/^https?:\/\/\S+$/.test(texto) && URL.canParse(texto)) { const u = new URL(texto); li.dataset.tipo = 'enlaces'; pon('b', u.host.replace(/^www\./, '')); pon('span', u.pathname === '/' ? '' : u.pathname) }
    else pon(/[{};]|^(brew|git|cd|npm) /m.test(texto) ? 'code' : 'span', texto)
    pie.querySelector('span')!.textContent = d.aqui!
    li.dataset.cuando = String(Date.now()); pie.querySelector('time')!.textContent = hora(Date.now())
    lista.prepend(li)
    if (lista.children.length > 21) lista.lastElementChild!.remove()
    isla.querySelector('.lista')!.scrollTop = 0
    filtra()
    if (abierta && !calma()) { alto.vel += 0.9; ancho.vel += 0.5 }
    despierta()
  }
  addEventListener('copiado', (e) => guarda((e as CustomEvent<string>).detail.slice(0, 600)))
  for (const c of cartas()) { c.dataset.cuando = String(Date.now() - Number(c.dataset.hace) * 6e4); c.querySelector('time')!.textContent = hora(Number(c.dataset.cuando)) }

  // Tocar una tarjeta la vuelve a copiar, y lo dice en su lugar: nada se mueve bajo el puntero
  lista.addEventListener('click', async (e) => {
    const b = (e.target as Element).closest('button'), li = b?.parentElement
    if (!b || !li) return
    let bien = true
    try {
      const img = b.querySelector('img')
      if (img) {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d')!.drawImage(img, 0, 0)
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? ok(x) : no()), 'image/png')) })])
      } else await navigator.clipboard.writeText(li.dataset.texto!)
    } catch { bien = false }
    const t = b.querySelector('time')!
    t.textContent = bien ? d.copiado! : d.fallo!; b.classList.toggle('hecha', bien); di(t.textContent)
    setTimeout(() => { t.textContent = hora(Number(li.dataset.cuando)); b.classList.remove('hecha') }, 1500)
  })

  // ── Medidas ──────────────────────────────────────────────────────────────
  const NOTCH = [184, 32], CERRADA = [186, 98], HOMBRO = 46
  let W = 0, H = 0, w = 0, h = 0, bw = 0, bh = 0, vidrio: Vidrio | null = null, escala = 1
  const colorDe = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => Number(v) / 255)
  const pintaTextos = () => {
    if (!vidrio) return
    // El título, en el mismo lugar que el h2
    const o = escena.getBoundingClientRect(), cs = getComputedStyle(titulo), tramo = document.createRange(); tramo.selectNodeContents(titulo)
    const r = tramo.getBoundingClientRect(), aire = 40, k = Math.min(escala, 3800 / (r.width + 2 * aire))
    const c = document.createElement('canvas'); c.width = Math.ceil((r.width + 2 * aire) * k); c.height = Math.ceil((r.height + 2 * aire) * k)
    let g = c.getContext('2d')!
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'
    g.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`
    const m = g.measureText('H')
    g.fillText(titulo.textContent!, aire * k, (aire + r.height / 2) * k + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2)
    vidrio.ponTitulo(c, [r.left - o.left - aire, r.top - o.top - aire, c.width / k, c.height / k])
    // Los nombres de los filtros, para que la lente los agrande al pasar
    const f = document.createElement('canvas'); f.width = Math.round(bw * escala); f.height = Math.round(bh * escala)
    g = f.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, f.width, f.height); g.fillStyle = '#fff'
    const fs = getComputedStyle(botones[0]); g.font = `${fs.fontWeight} ${parseFloat(fs.fontSize) * escala}px ${fs.fontFamily}`; g.textAlign = 'center'
    const n = g.measureText('x'), base = (bh / 2) * escala + (n.fontBoundingBoxAscent - n.fontBoundingBoxDescent) / 2
    for (const b of botones) g.fillText(b.textContent!, (b.offsetLeft + b.offsetWidth / 2) * escala, base)
    vidrio.ponRotulos(f)
  }
  let recorte = 1
  const mide = () => {
    W = escena.clientWidth; H = escena.clientHeight; w = isla.offsetWidth; h = isla.offsetHeight; bw = filtros.offsetWidth; bh = filtros.offsetHeight
    if (vidrio) {
      escala = Math.min(devicePixelRatio || 1, 2, Math.sqrt(6.6e6 / (W * H))) * recorte
      vidrio.talla(W, H, escala); pintaTextos()
      const cs = getComputedStyle(sala); vidrio.colores(colorDe(cs.backgroundColor), colorDe(cs.color))
    }
    const b = botones.find((o) => o.dataset.filtro === filtro)!
    izq.salta(b.offsetLeft); der.salta(b.offsetLeft + b.offsetWidth)
    lleva(x.meta, y.meta)
  }

  // ── Cómo se mueve ────────────────────────────────────────────────────────
  const ROMPE = 156, FIRME: Resorte = { k: 900, z: 0.8 }, GOTA: Resorte = { k: 230, z: 0.62 }
  const x = new Muelle(0), y = new Muelle(0), ancho = new Muelle(0), alto = new Muelle(0), barra = new Muelle(0, 0, { k: 190, z: 0.68 }), pegada = new Muelle(1, 1, { k: 210, z: 0.85 }), cuello = new Muelle(0, 0, { k: 160, z: 1 })
  const izq = new Muelle(0), der = new Muelle(0), alza = new Muelle(0), luz = new Muelle(0, 0, { k: 60, z: 1 }), ritmo = new Muelle(1, 1, { k: 3, z: 1 })
  const todos = [x, y, ancho, alto, barra, pegada, cuello, izq, der, alza, luz]
  let abierta = false, suelta = false, visible = false, raf = 0, antes = 0, tiempo = 40, hasta = 0, cuadro = 0, espera = 0, puntero = [0, 0]
  let toma: { x: number; y: number; x0: number; y0: number } | null = null

  const arma = (): Cuadro => {
    const cx = W / 2 + x.valor, arriba = y.valor - HOMBRO * pegada.valor, abajo = y.valor + mezcla(CERRADA[1], h, alto.valor)
    const medio = mezcla(CERRADA[0], w, ancho.valor) / 2, b = cota(barra.valor, 0, 1.2)
    const by = mezcla(abajo - 26, y.valor + h + 12 + bh / 2, barra.valor), panel: Caja = [cx, (arriba + abajo) / 2, medio, (abajo - arriba) / 2]
    const l = izq.valor, r = Math.max(der.valor, l + 12)
    return {
      t: tiempo, noche: document.documentElement.dataset.theme === 'dark' ? 1 : 0,
      panel, radio: mezcla(16, 34, cota(alto.valor, 0, 1)), barra: [cx, by, (bw / 2) * b, (bh / 2) * Math.min(1, b * 1.15)],
      muesca: [W / 2, NOTCH[1] / 2 - 10, NOTCH[0] / 2, NOTCH[1] / 2 + 10], pegada: cota(pegada.valor, 0, 1), cuello: Math.max(0, cuello.valor),
      pastilla: [cx + ((l + r) / 2 - bw / 2) * b, by, ((r - l) / 2) * b, (bh / 2 - 4) * Math.min(1, b * 1.15)], alza: cota(alza.valor, 0, 1.1), luz: [puntero[0], puntero[1], cota(luz.valor, 0, 1)], vidrio: 1,
    }
  }
  const pinta = (conTinta: boolean) => {
    const a = alto.valor, dentro = cota((a - 0.7) / 0.26, 0, 1), mueve = `translate(${x.valor.toFixed(2)}px, ${y.valor.toFixed(2)}px)`
    isla.style.transform = filtros.style.transform = mueve
    isla.style.opacity = String(vidrio ? dentro : cota(a * 6, 0, 1)); isla.style.visibility = a > 0.04 ? '' : 'hidden'
    const mx = Math.max(0, (w - mezcla(CERRADA[0], w, ancho.valor)) / 2), my = Math.max(0, h - mezcla(CERRADA[1], h, a))
    isla.style.clipPath = mx > 0.5 || my > 0.5 ? `inset(0 ${mx.toFixed(1)}px ${my.toFixed(1)}px round 0 0 24px 24px)` : ''
    const fb = cota((barra.valor - 0.55) / 0.4, 0, 1); filtros.style.opacity = String(fb); filtros.style.visibility = fb ? '' : 'hidden'
    filtros.style.setProperty('--px', `${izq.valor.toFixed(1)}px`); filtros.style.setProperty('--pw', `${(der.valor - izq.valor).toFixed(1)}px`)
    abre.style.opacity = String(cota(1 - a * 7, 0, 1))
    vidrio?.pinta(arma(), conTinta)
  }
  const paso = (t: number) => {
    const real = (t - antes) / 1000, dt = Math.min(0.04, real); antes = t
    ritmo.meta = t < hasta || toma ? 1 : 0; ritmo.avanza(dt)
    let sigue = false
    for (const m of todos) if (m.avanza(dt)) sigue = true
    const viva = ritmo.valor > 0.02
    tiempo += dt * ritmo.valor
    cuadro++
    // La tinta va a la mitad de los cuadros; si solo se mueve ella, el resto también
    if (sigue || toma || cuadro % 2 === 0) pinta(viva && cuadro % 2 === 0)
    mideCuadros(real)
    raf = visible && !document.hidden && (sigue || toma || viva) ? requestAnimationFrame(paso) : 0
  }
  // Si el equipo no alcanza, se dibuja con menos píxeles
  let lentos = 0, contados = 0
  const mideCuadros = (s: number) => {
    if (!vidrio || s > 0.2) return
    contados++; if (s > 0.024) lentos++
    if (contados < 45) return
    if (lentos > 28 && recorte > 0.5) { recorte *= 0.75; const [a, b] = [izq.valor, der.valor], [c, e] = [izq.meta, der.meta]; mide(); izq.valor = a; der.valor = b; izq.meta = c; der.meta = e }
    lentos = contados = 0
  }
  const despierta = (mas = 7000) => {
    hasta = Math.max(hasta, performance.now() + mas)
    if (calma()) { for (const m of todos) m.salta(m.meta); ritmo.salta(0); if (W) pinta(true) }
    else if (!raf && visible && W) { antes = performance.now(); raf = requestAnimationFrame(paso) }
  }

  const lleva = (a: number, b: number) => {
    const m = Math.max(0, (W - w) / 2 - 10)
    x.meta = cota(a, -m, m); y.meta = cota(b, 0, Math.max(0, H - h - bh - 30))
    despierta()
  }
  const pon = (si: boolean) => {
    suelta = si; escena.classList.toggle('suelto', si)
    pegada.meta = si ? 0 : 1; cuello.meta = si ? 0 : 74
    const n = (si ? d.pega : d.suelta)!; despega.setAttribute('aria-label', n); despega.title = n
  }
  const abrir = (si: boolean, foco = false) => {
    abierta = si; isla.inert = filtros.inert = !si; abre.hidden = si; abre.setAttribute('aria-expanded', String(si))
    clearTimeout(espera)
    if (si) {
      ancho.tipo = { k: 210, z: 0.72 }; alto.tipo = { k: 150, z: 0.7 }
      ancho.meta = alto.meta = 1; cuello.meta = 74
      espera = window.setTimeout(() => { barra.meta = 1; despierta() }, calma() ? 0 : 330)
      if (foco) busca.focus({ preventScroll: true })
    } else {
      ancho.tipo = { k: 260, z: 0.9 }; alto.tipo = { k: 330, z: 0.9 }
      barra.meta = 0; ancho.meta = alto.meta = 0; x.tipo = y.tipo = { k: 260, z: 0.85 }
      pon(false); lleva(0, 0)
      if (foco) abre.focus({ preventScroll: true })
    }
    despierta()
  }
  abre.addEventListener('click', () => abrir(true, true))
  el('vlad-cierra').addEventListener('click', () => abrir(false, true))
  isla.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (busca.value) { busca.value = ''; filtra() } else abrir(false, true) })
  const suelto = () => [innerWidth < 900 ? 0 : -W * 0.12, innerWidth < 900 ? 58 : 84]
  despega.addEventListener('click', () => { x.tipo = y.tipo = GOTA; pon(!suelta); const [a, b] = suelta ? suelto() : [0, 0]; lleva(a, b) })

  // Se toma de la barra de arriba. Pegada opone resistencia, hasta que se corta
  isla.querySelector<HTMLElement>('.asa')!.addEventListener('pointerdown', (e) => {
    if (e.button || (e.target as Element).closest('button, label')) return
    toma = { x: e.clientX, y: e.clientY, x0: x.valor, y0: y.valor }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    x.tipo = y.tipo = FIRME; despierta()
  })
  isla.addEventListener('pointermove', (e) => {
    if (!toma) return
    let a = toma.x0 + e.clientX - toma.x, b = toma.y0 + e.clientY - toma.y
    if (!suelta) { if (Math.hypot(a * 0.5, Math.max(0, b)) > ROMPE) pon(true); else { a *= 0.4; b *= 0.5 } }
    lleva(a, b)
  })
  const deja = () => { if (!toma) return; toma = null; x.tipo = y.tipo = GOTA; if (!suelta || Math.hypot(x.meta, y.meta) < 48) { pon(false); lleva(0, 0) } }
  isla.addEventListener('pointerup', deja); isla.addEventListener('pointercancel', deja)
  escena.addEventListener('pointermove', (e) => { const r = escena.getBoundingClientRect(); puntero = [e.clientX - r.left, e.clientY - r.top]; if (e.pointerType === 'mouse') luz.meta = 1; despierta(4000) })
  escena.addEventListener('pointerleave', () => { luz.meta = 0; despierta(1500) })

  // ── La lente de los filtros ──────────────────────────────────────────────
  let guia: { x: number; mueve: boolean; en: HTMLButtonElement } | null = null
  const apunta = (b: HTMLButtonElement) => {
    const va = b.offsetLeft + b.offsetWidth / 2 > (izq.valor + der.valor) / 2, corre: Resorte = { k: 520, z: 0.78 }, sigue: Resorte = { k: 230, z: 0.8 }
    izq.tipo = va ? sigue : corre; der.tipo = va ? corre : sigue
    izq.meta = b.offsetLeft; der.meta = b.offsetLeft + b.offsetWidth
    alza.tipo = { k: 420, z: 0.75 }; alza.meta = 1; clearTimeout(baja)
    if (!guia) baja = window.setTimeout(() => { alza.tipo = { k: 190, z: 0.7 }; alza.meta = 0; despierta() }, calma() ? 0 : 300)
    if (calma()) alza.meta = 0
    despierta()
  }
  let baja = 0
  const elige = (b: HTMLButtonElement) => {
    apunta(b)
    if (filtro === b.dataset.filtro) return
    filtro = b.dataset.filtro!
    botones.forEach((o) => o.setAttribute('aria-pressed', String(o === b)))
    isla.querySelector('.lista')!.scrollTop = 0; filtra()
  }
  const bajo = (px: number) => botones.find((b) => px < b.offsetLeft + b.offsetWidth) ?? botones[botones.length - 1]
  const enBarra = (e: PointerEvent) => e.clientX - filtros.getBoundingClientRect().left
  filtros.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('button'); if (b && e.detail === 0) elige(b) })
  filtros.addEventListener('pointerdown', (e) => { if (e.button) return; const px = enBarra(e); guia = { x: px, mueve: false, en: bajo(px) }; filtros.setPointerCapture(e.pointerId); apunta(guia.en) })
  filtros.addEventListener('pointermove', (e) => {
    if (!guia) return
    const px = enBarra(e)
    if (Math.abs(px - guia.x) > 3) guia.mueve = true
    if (!guia.mueve) return
    guia.en = bajo(px)
    const m = guia.en.offsetWidth / 2, c = cota(px, 4 + m, bw - 4 - m)
    izq.tipo = der.tipo = FIRME; izq.meta = c - m; der.meta = c + m; despierta()
  })
  const solto = (e: PointerEvent) => { if (!guia) return; const b = e.type === 'pointerup' ? guia.en : botones.find((o) => o.dataset.filtro === filtro)!; guia = null; elige(b) }
  filtros.addEventListener('pointerup', solto); filtros.addEventListener('pointercancel', solto)

  // Una foto del fondo, sin la isla, que se guarda en la isla
  captura.addEventListener('click', () => {
    if (!vidrio) return
    vidrio.pinta({ ...arma(), vidrio: 0 }, false)
    const c = document.createElement('canvas'), alto2 = Math.min(H, W * 0.62); c.width = 720; c.height = Math.round((720 * alto2) / W)
    c.getContext('2d')!.drawImage(lienzo, 0, (H - alto2) * escala, W * escala, alto2 * escala, 0, 0, c.width, c.height)
    vidrio.pinta(arma(), false)
    guarda(d.foto!, c.toDataURL('image/jpeg', 0.86)); di(d.foto!)
  })

  // ── Vida ─────────────────────────────────────────────────────────────────
  const enciende = async () => {
    const v = await sopla(lienzo).catch(() => null)
    if (!v) return
    await document.fonts.load(`860 40px ${getComputedStyle(titulo).fontFamily}`, 'Vlad').catch(() => 0)
    vidrio = v; mide(); pinta(true)
    escena.classList.add('gl'); captura.hidden = false
    lienzo.addEventListener('webglcontextlost', () => { vidrio = null; escena.classList.remove('gl'); captura.hidden = true })
    despierta()
  }
  const listo = new Promise<void>((ok) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); enciende().then(ok) } }, { rootMargin: '1600px' }).observe(escena))
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) despierta() }).observe(escena)
  if (calma()) abrir(true)
  else {
    isla.inert = filtros.inert = true; abre.hidden = false
    // Se abre sola la primera vez que se ve, con el vidrio ya listo si no tarda
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); Promise.race([listo, new Promise((r) => setTimeout(r, 900))]).then(() => { if (!abierta) abrir(true) }) } }, { rootMargin: '0px 0px -38% 0px' }).observe(escena)
  }
  mide(); pinta(false)
  let cola = 0
  new ResizeObserver(() => { cancelAnimationFrame(cola); cola = requestAnimationFrame(() => { if (escena.clientWidth !== W || escena.clientHeight !== H || filtros.offsetWidth !== bw) { mide(); if (suelta) lleva(x.meta, y.meta); pinta(true) } }) }).observe(escena)
  addEventListener('themechange', () => { if (vidrio) pinta(true) })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) despierta() })
}
