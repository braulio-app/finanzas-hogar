import { interpretarBoleta } from '../app/src/boletaReconocimiento'
import { verificarArchivoBoleta } from '../app/src/archivoBoleta'
import type { Captura } from './lectura'
export const fotosDisponibles = true
type Lector = {
  recognize: (foto: HTMLCanvasElement) => Promise<{ data: { text: string } }>
  terminate: () => Promise<unknown>
}
type Motor = {
  createWorker: (lang: string, mode: number, opciones: Record<string, unknown>) => Promise<Lector>
}
const base = '/lector/'
let inicio: Promise<Motor> | undefined
function cargar() {
  if (!inicio)
    inicio = new Promise<Motor>((ok, error) => {
      const script = document.createElement('script')
      script.src = base + 'tesseract.min.js'
      script.onload = () => ok((window as Window & { Tesseract?: Motor }).Tesseract!)
      script.onerror = () => {
        inicio = undefined
        script.remove()
        error()
      }
      document.head.append(script)
    })
  return inicio
}
export function capturar({ tipo, resultado, fallo, cancelar }: Captura) {
  let vivo = true
  let worker: Lector | undefined
  let plazo: number | undefined
  const entrada = document.createElement('input')
  entrada.type = 'file'
  entrada.accept = 'image/*'
  if (tipo === 'camara') entrada.setAttribute('capture', 'environment')
  entrada.style.display = 'none'
  document.body.append(entrada)
  function cerrar() {
    vivo = false
    window.clearTimeout(plazo)
    entrada.remove()
    entrada.onchange = null
    entrada.oncancel = null
    if (worker) {
      void worker.terminate().catch(() => {})
      worker = undefined
    }
  }
  function error(s = 'No se pudo leer. Prueba otra foto o ingresa el gasto a mano.') {
    if (vivo) {
      cerrar()
      fallo(s)
    }
  }
  entrada.oncancel = () => {
    cerrar()
    cancelar()
  }
  entrada.onchange = async () => {
    const archivo = entrada.files?.[0]
    if (!archivo) {
      cerrar()
      cancelar()
      return
    }
    plazo = window.setTimeout(() => error(), 45000)
    try {
      const v = await verificarArchivoBoleta(archivo)
      if (!v.ok || !['jpeg', 'png', 'webp'].includes(v.formato!))
        return error('Usa una foto JPG, PNG o WebP de hasta 30 MB.')
      if (!vivo) return
      const imagen = await createImageBitmap(archivo)
      const canvas = document.createElement('canvas')
      try {
        if (!vivo) return
        const escala = Math.min(1, 2200 / Math.max(imagen.width, imagen.height))
        canvas.width = Math.max(1, Math.round(imagen.width * escala))
        canvas.height = Math.max(1, Math.round(imagen.height * escala))
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height)
      } finally {
        imagen.close()
      }
      const motor = await cargar()
      if (!vivo) return
      worker = await motor.createWorker('spa', 1, {
        workerPath: base + 'worker.min.js',
        workerBlobURL: false,
        corePath: base + 'tesseract-core-lstm.wasm.js',
        langPath: location.origin + base.slice(0, -1),
        cacheMethod: 'none',
        gzip: false,
        errorHandler: () => error(),
      })
      if (!vivo) {
        cerrar()
        return
      }
      const { data } = await worker.recognize(canvas)
      if (!vivo) return
      const lectura = interpretarBoleta({ texto: data.text.slice(0, 24000) })
      if (!lectura.total && !lectura.comercio && !lectura.fecha) return error()
      cerrar()
      resultado({
        total: lectura.total,
        fecha: lectura.fecha,
        comercio: lectura.comercio.slice(0, 32),
        categoria: lectura.categoria === 'Luz' ? 'Servicios' : lectura.categoria,
      })
    } catch {
      error()
    }
  }
  entrada.click()
  return cerrar
}
