/** Prefijo cuando el jugador elige el retrato de un agente como avatar. */
export const PREFIJO_AGENTE = 'agente:'
/** Prefijo cuando el jugador elige una Player Card oficial de Valorant (en formato cuadrado pequeño). */
export const PREFIJO_TARJETA = 'tarjeta:'

export function agenteDeAvatar(avatar?: string | null): string | null {
  if (!avatar || !avatar.startsWith(PREFIJO_AGENTE)) return null
  return avatar.slice(PREFIJO_AGENTE.length) || null
}

export function tarjetaDeAvatar(avatar?: string | null): string | null {
  if (!avatar || !avatar.startsWith(PREFIJO_TARJETA)) return null
  return avatar.slice(PREFIJO_TARJETA.length) || null
}

/**
 * Recorta al centro en cuadrado y comprime cualquier imagen local a 128×128 WebP (~8–15 KB)
 * para guardarla sin peso extra en `perfiles.avatar` (funciona en Supabase y en modo local).
 */
export async function procesarFotoAvatar(archivo: File): Promise<string> {
  if (!archivo.type.startsWith('image/')) {
    throw new Error('El archivo tiene que ser una imagen (PNG, JPG o WebP).')
  }
  const url = URL.createObjectURL(archivo)
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const el = new Image()
      el.onload = () => ok(el)
      el.onerror = () => mal(new Error('No se ha podido leer esa imagen.'))
      el.src = url
    })

    const lado = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height)
    const sx = Math.floor(((img.naturalWidth || img.width) - lado) / 2)
    const sy = Math.floor(((img.naturalHeight || img.height) - lado) / 2)

    const tam = 128
    const canvas = document.createElement('canvas')
    canvas.width = tam
    canvas.height = tam
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Tu navegador no permite procesar imágenes.')
    ctx.drawImage(img, sx, sy, lado, lado, 0, 0, tam, tam)

    let dataUrl = canvas.toDataURL('image/webp', 0.82)
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.84)
    }
    if (dataUrl.length > 100_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.65)
    }
    return dataUrl
  } finally {
    URL.revokeObjectURL(url)
  }
}
