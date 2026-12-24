/* La isla de Atic para Android, de demostración. El permiso solo cambia el color de la sala. */
import { calma } from './resorte'

const isla = document.getElementById('isla-android')
const sala = document.getElementById('atic-android')
if (isla && sala) {
  const botones = [...document.querySelectorAll<HTMLButtonElement>('#demos [data-demo]')]
  const pide = isla.querySelector<HTMLElement>('.pide')!, color = isla.querySelector<HTMLElement>('[data-color]')!, quiere = pide.textContent!
  const par = isla.querySelector<HTMLElement>('.par')!, versos = [...isla.querySelectorAll('.letra-c span')], toca = isla.querySelector<HTMLButtonElement>('[data-toca]')!
  const tonos = [['#ffc2dd', '#4d1032'], ['#c4f06d', '#26390a'], ['#ffd257', '#46320a'], ['#d6c8ff', '#1b1040']]
  let k = 0, espera = 0, verso = 1, compas = 0

  const pon = (e: string) => {
    clearTimeout(espera)
    isla.dataset.estado = e
    botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.demo === e)))
    if (e === 'permiso') { pide.textContent = quiere; par.hidden = false; color.textContent = tonos[k][0] }
    clearInterval(compas)
    if (e === 'musica') { canta(); if (!calma()) compas = window.setInterval(canta, 2400) }
  }
  const canta = () => { if (isla.classList.contains('parada')) return; versos.forEach((v, i) => v.classList.toggle('va', i === verso)); verso = (verso + 1) % versos.length }
  // Una boleta nueva se vuelve a imprimir desde el principio
  botones.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.demo === 'boleta' && isla.dataset.estado === 'boleta') { isla.dataset.estado = ''; void isla.offsetWidth }
    pon(b.dataset.demo!)
  }))
  isla.querySelectorAll<HTMLButtonElement>('[data-permiso]').forEach((b) => b.addEventListener('click', () => {
    const si = b.dataset.permiso === 'si'
    if (si) {
      const [dia, noche] = tonos[k]
      sala.style.setProperty('--pintada', dia); sala.style.setProperty('--pintada-noche', noche)
      sala.dataset.pintada = ''
      k = (k + 1) % tonos.length
    }
    pide.textContent = (si ? isla.dataset.hecho : isla.dataset.negado)!
    par.hidden = true
    botones[0].focus({ preventScroll: true })
    espera = window.setTimeout(() => pon('permiso'), 2600)
  }))
  toca.addEventListener('click', () => {
    const parada = isla.classList.toggle('parada')
    toca.setAttribute('aria-label', (parada ? isla.dataset.play : isla.dataset.pausa)!)
  })
}
