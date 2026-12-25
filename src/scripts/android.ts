/* La isla de Atic para Android, de demostración. El permiso solo cambia el color de la sala. */
import { calma, cota } from './resorte'

const isla = document.getElementById('isla-android')
const sala = document.getElementById('atic-android')
if (isla && sala) {
  const botones = [...document.querySelectorAll<HTMLButtonElement>('#demos [data-demo]')]
  const uno = <T extends HTMLElement>(q: string) => isla.querySelector<T>(q)!
  const pide = uno('.pide'), color = uno('[data-color]'), par = uno('.par'), toca = uno<HTMLButtonElement>('[data-toca]'), dicta = uno('[data-dicta]')
  const titular = sala.querySelector<HTMLElement>('[data-titular]')!, titulares: Record<string, string> = JSON.parse(isla.dataset.titulares!)
  const quiere = pide.textContent!, versos = [...isla.querySelectorAll<HTMLElement>('.versos span')]
  const tonos = [['#ffc2dd', '#4d1032'], ['#c4f06d', '#26390a'], ['#ffd257', '#46320a'], ['#d6c8ff', '#1b1040']]
  let k = 0, espera = 0, reloj = 0, siempre = false

  const pinta = () => {
    const [dia, noche] = tonos[k]
    sala.style.setProperty('--pintada', dia); sala.style.setProperty('--pintada-noche', noche)
    sala.dataset.pintada = ''
    k = (k + 1) % tonos.length
  }

  // ── Música: el tiempo corre y la letra lo sigue ──────────────────────────
  const DURA = 177, POR_VERSO = 4
  let seg = 73, verso = 1
  const min = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const canta = () => {
    uno('[data-va]').textContent = min(seg); uno('[data-falta]').textContent = '-' + min(DURA - seg)
    uno('.avance > span').style.setProperty('--va', `${(seg / DURA) * 100}%`)
    versos.forEach((v, i) => v.classList.toggle('va', i === verso))
    uno('.versos').style.setProperty('--verso', String(cota(verso, 0, versos.length - 1)))
  }
  const avanza = () => { if (isla.classList.contains('parada')) return; seg = (seg + 1) % DURA; if (seg % POR_VERSO === 0) verso = (verso + 1) % versos.length; canta() }

  const pon = (e: string) => {
    clearTimeout(espera); clearInterval(reloj)
    // Un papel nuevo se vuelve a imprimir desde el principio
    if (isla.dataset.estado === e && (e === 'boleta' || e === 'fortuna')) { isla.dataset.estado = 'reposo'; void isla.offsetWidth }
    isla.dataset.estado = e
    if (titulares[e]) titular.textContent = titulares[e]
    botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.demo === e)))
    if (e === 'permiso') {
      pide.textContent = quiere; color.textContent = tonos[k][0]; delete par.dataset.lista
      if (siempre) espera = window.setTimeout(() => contesta('siempre'), 900)
    }
    if (e === 'musica') { canta(); reloj = window.setInterval(avanza, 1000) }
    if (e === 'hablar' && !calma()) {
      const palabras = isla.dataset.dictado!.split(' ')
      let n = 0
      dicta.textContent = ''
      reloj = window.setInterval(() => { dicta.textContent = palabras.slice(0, ++n).join(' '); if (n >= palabras.length) clearInterval(reloj) }, 420)
    }
  }
  const contesta = (que: string) => {
    if (que === 'siempre') siempre = true
    if (que !== 'no') pinta()
    pide.textContent = (que === 'no' ? isla.dataset.negado : que === 'siempre' ? isla.dataset.solo : isla.dataset.hecho)!
    par.dataset.lista = ''
    espera = window.setTimeout(() => (siempre ? pon('reposo') : pon('permiso')), 2600)
  }

  botones.forEach((b) => b.addEventListener('click', () => pon(b.dataset.demo!)))
  isla.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button')
    if (!b) return
    if (b.dataset.permiso && !('lista' in par.dataset)) contesta(b.dataset.permiso)
    if (b.dataset.ir) { pon(b.dataset.ir); if (b.dataset.ir === 'reposo') botones[botones.length - 1].focus({ preventScroll: true }) }
    if (b.dataset.verso) { verso = (verso + Number(b.dataset.verso) + versos.length) % versos.length; canta() }
    if ('letra' in b.dataset) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))
    if (b.dataset.tecla) {
      const si = b.getAttribute('aria-pressed') !== 'true'
      b.setAttribute('aria-pressed', String(si))
      if (b.dataset.tecla === 'linterna') sala.classList.toggle('linterna', si)
    }
  })
  toca.addEventListener('click', () => {
    const parada = isla.classList.toggle('parada')
    toca.setAttribute('aria-label', (parada ? isla.dataset.play : isla.dataset.pausa)!)
  })
  canta()
}
