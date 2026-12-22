/**
 * Clips subidos desde el ordenador: sacar los vídeos de lo que se arrastra y dejarlos listos para subir.
 *
 * Todo sale del plan gratuito de Supabase: 50 MB por archivo, 1 GB en total y 5 GB de descargas al mes.
 * Una grabación normal de 30 segundos pasa de 100 MB, así que se reduce en el propio navegador antes de subirla.
 */
export const SITIO_CLIPS = 900 * 1024 ** 2 // el mismo tope que privado.hay_sitio_clips() en schema.sql
const MAX_ARCHIVO = 50 * 1024 ** 2
const MAX_MINUTOS = 5
const LADO_CORTO = 720
const BITS_VIDEO = 3_500_000
const BITS_AUDIO = 160_000

export const enMB = (bytes: number) => `${Math.ceil(bytes / 1024 ** 2).toLocaleString('es-ES')} MB`
export const tituloDe = (archivo: File) => archivo.name.replace(/\.\w+$/, '').replace(/[_\s]+/g, ' ').trim() || 'Clip'

const ES_VIDEO = /\.(mp4|m4v|mov|mkv|webm|avi|wmv|flv|ts)$/i

/** Los vídeos de lo que se ha soltado, también dentro de carpetas. Los más nuevos, primero. */
export async function videosSoltados(datos: DataTransfer): Promise<{ videos: File[]; carpeta: boolean }> {
  // El navegador vacía `datos` en cuanto termina el evento: hay que leerlo antes del primer await.
  const entradas = [...datos.items].map((i) => i.webkitGetAsEntry()).filter((e) => e !== null)
  const videos: File[] = []
  const mirar = async (e: FileSystemEntry): Promise<void> => {
    if (e.isFile) {
      if (ES_VIDEO.test(e.name)) videos.push(await new Promise<File>((ok, mal) => (e as FileSystemFileEntry).file(ok, mal)))
      return
    }
    const lector = (e as FileSystemDirectoryEntry).createReader()
    for (;;) {
      // Las carpetas se leen por tandas: la última viene vacía.
      const hijos = await new Promise<FileSystemEntry[]>((ok, mal) => lector.readEntries(ok, mal))
      if (!hijos.length) return
      for (const h of hijos) await mirar(h)
    }
  }
  for (const e of entradas) await mirar(e)
  return { videos: videos.sort((a, b) => b.lastModified - a.lastModified), carpeta: entradas.some((e) => e.isDirectory) }
}

/** Devuelve el vídeo en MP4, a 720p como mucho y con un tamaño que quepa. Si ya es ligero, lo deja igual. */
export async function prepararClip(archivo: File, progreso: (parte: number) => void): Promise<Blob> {
  const { ALL_FORMATS, BlobSource, BufferTarget, Conversion, Input, Mp4OutputFormat, Output, Quality, getFirstEncodableVideoCodec } =
    await import('mediabunny').catch(() => { throw new Error('No se ha podido cargar el conversor de vídeo. Recarga la página y prueba otra vez.') })
  const input = new Input({ source: new BlobSource(archivo), formats: ALL_FORMATS })
  try {
    if (!(await input.canRead())) throw new Error('No puedo leer este vídeo. Prueba con un MP4, MOV, MKV o WebM.')
    const pista = await input.getPrimaryVideoTrack()
    if (!pista) throw new Error('Este archivo no tiene imagen, solo sonido.')
    const segundos = await input.computeDuration()
    if (segundos > MAX_MINUTOS * 60 + 5)
      throw new Error(`Dura más de ${MAX_MINUTOS} minutos. Recórtalo, o súbelo a YouTube como oculto y pega aquí el enlace.`)

    const bits = Math.floor(Math.min(BITS_VIDEO, (MAX_ARCHIVO * 0.85 * 8) / segundos - BITS_AUDIO))
    const compatible = (await pista.getCodec()) === 'avc' && (await input.getMimeType()).startsWith('video/mp4')
    const original = compatible && archivo.size <= MAX_ARCHIVO ? new Blob([archivo], { type: 'video/mp4' }) : null
    if (original && (archivo.size * 8) / segundos <= (bits + BITS_AUDIO) * 1.3) return original

    const [ancho, alto] = [await pista.getDisplayWidth(), await pista.getDisplayHeight()]
    const escala = Math.min(1, LADO_CORTO / Math.min(ancho, alto))
    const [width, height] = [ancho, alto].map((n) => Math.round((n * escala) / 2) * 2)
    // En clips largos, mejor menos imágenes y más nítidas. Hay que decirlo siempre: sin este dato,
    // el conversor cuenta con 30 por segundo y un clip a 60 sale con el doble de peso.
    const frameRate = Math.min(bits < 2_000_000 ? 30 : 60, Math.round((await pista.computePacketStats(200)).averagePacketRate) || 30)
    const quality = new Quality({ bitrate: bits })
    const codec = 'VideoEncoder' in window ? await getFirstEncodableVideoCodec(['avc', 'vp9'], { width, height, quality, frameRate }) : null

    const target = new BufferTarget()
    const conversion = codec && await Conversion.init({
      input,
      output: new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target }),
      tracks: 'primary', // algunos programas graban el micro en una segunda pista
      video: { width, height, fit: 'fill', codec, quality, forceTranscode: true, frameRate },
    })
    if (!conversion || !conversion.utilizedTracks.includes(pista)) {
      if (original) return original
      throw new Error('Este navegador no puede convertir este vídeo. Ábrelo con Chrome o Edge actualizado, o graba en H.264.')
    }
    conversion.onProgress = progreso
    try { await conversion.execute() } catch (causa) {
      if (original) return original
      throw new Error('No he podido convertir este vídeo. Prueba con Chrome o Edge, o expórtalo antes a MP4.', { cause: causa })
    }
    if (target.buffer!.byteLength > MAX_ARCHIVO) throw new Error('Sigue pesando demasiado. Recórtalo un poco y prueba otra vez.')
    return new Blob([target.buffer!], { type: 'video/mp4' })
  } finally {
    input.dispose()
  }
}
