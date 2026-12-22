import type { Perfil } from '../types'

export const uid = (): string =>
  crypto.randomUUID?.() ??
  // En http://192.168.x.x (probar desde el móvil) randomUUID no existe.
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16))

/** "José " y "jose" son la misma persona. */
export const normaliza = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// Fechas: siempre en hora local, como 'AAAA-MM-DD'.
export const aISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const hoy = () => aISO(new Date())
export const deISO = (s: string) => new Date(`${s}T12:00:00`)
export const sumaDias = (iso: string, n: number) => {
  const d = deISO(iso)
  d.setDate(d.getDate() + n)
  return aISO(d)
}
export const lunesDe = (iso: string) => sumaDias(iso, -((deISO(iso).getDay() + 6) % 7))

export const fechaCorta = (iso: string) =>
  deISO(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
export const fechaLarga = (iso: string) => {
  const dif = Math.round((deISO(iso).getTime() - deISO(hoy()).getTime()) / 864e5)
  if (dif === 0) return 'Hoy'
  if (dif === 1) return 'Mañana'
  if (dif === -1) return 'Ayer'
  const t = deISO(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return t[0].toUpperCase() + t.slice(1)
}

export const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
/** '12:34' -> 754, '1:02:03' -> 3723. null si no es un tiempo válido. */
export const aSegundos = (t: string): number | null => {
  if (!/^\d{1,3}(:[0-5]\d){1,2}$/.test(t.trim())) return null
  return t.trim().split(':').reduce((n, p) => n * 60 + Number(p), 0)
}

export const media = (ns: number[]) => (ns.length ? ns.reduce((a, b) => a + b, 0) / ns.length : null)
export const num = (n: number, dec = 1) =>
  n.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec })

export const buscaPerfil = (ps: Perfil[], nombre: string) => ps.find((p) => normaliza(p.nombre) === normaliza(nombre))

export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    // Navegadores sin permiso de portapapeles (o páginas sin https).
    const t = document.createElement('textarea')
    t.value = texto
    t.style.position = 'fixed'
    t.style.opacity = '0'
    document.body.append(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}

export interface Video { sitio: string; embed: string | null; salta: boolean }
/** Reconoce el enlace y, si el sitio deja, da la dirección para verlo dentro de la web. */
export function video(url: string, segundo = 0): Video {
  let u: URL
  try { u = new URL(url) } catch { return { sitio: 'Enlace', embed: null, salta: false } }
  const host = u.hostname.replace(/^(www|m)\./, '')
  const partes = u.pathname.split('/').filter(Boolean)
  const aqui = location.hostname
  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    const id = host === 'youtu.be' ? partes[0]
      : u.searchParams.get('v') ?? (['shorts', 'live', 'embed'].includes(partes[0]) ? partes[1] : null)
    return {
      sitio: 'YouTube', salta: !!id,
      embed: id && /^[\w-]{6,}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}?rel=0${segundo ? `&start=${segundo}&autoplay=1` : ''}` : null,
    }
  }
  if (host.endsWith('twitch.tv') && aqui) {
    const clip = host === 'clips.twitch.tv' ? partes[0] : partes[1] === 'clip' ? partes[2] : null
    if (clip) return { sitio: 'Twitch', salta: false, embed: `https://clips.twitch.tv/embed?clip=${encodeURIComponent(clip)}&parent=${aqui}` }
    if (partes[0] === 'videos' && partes[1])
      return {
        sitio: 'Twitch', salta: true,
        embed: `https://player.twitch.tv/?video=${encodeURIComponent(partes[1])}&parent=${aqui}&autoplay=${!!segundo}&time=${segundo}s`,
      }
  }
  if (host === 'streamable.com' && partes[0])
    return { sitio: 'Streamable', salta: false, embed: `https://streamable.com/e/${encodeURIComponent(partes.at(-1)!)}` }
  const sitio = host.includes('medal.tv') ? 'Medal' : host.endsWith('twitch.tv') ? 'Twitch' : host
  return { sitio, embed: null, salta: false }
}
export const urlValida = (s: string) => {
  try { return ['http:', 'https:'].includes(new URL(s).protocol) } catch { return false }
}
