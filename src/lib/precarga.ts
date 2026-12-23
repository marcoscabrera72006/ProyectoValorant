/**
 * Importadores dinámicos centralizados para las rutas secundarias.
 * Permite hacer code-splitting en el arranque y precargar en segundo plano
 * o al pasar el ratón por el menú para que cambiar de pestaña sea instantáneo.
 */

export const cargadores = {
  '/equipo/:id': () => import('../pages/Perfil'),
  '/diario': () => import('../pages/Diario'),
  '/entrenamiento': () => import('../pages/Entrenamiento'),
  '/mapas/:id': () => import('../pages/MapaDetalle'),
  '/calendario': () => import('../pages/Calendario'),
  '/vods': () => import('../pages/Vods'),
  '/partidas': () => import('../pages/Partidas'),
  '/mirillas': () => import('../pages/Mirillas'),
  '/sorteo': () => import('../pages/Sorteo'),
} as const

type RutaCargable = keyof typeof cargadores

const iniciados = new Set<RutaCargable>()

export function precargarRuta(ruta: string) {
  if (!(ruta in cargadores)) return
  const clave = ruta as RutaCargable
  if (iniciados.has(clave)) return
  iniciados.add(clave)
  void cargadores[clave]().catch(() => { iniciados.delete(clave) })
}

/** Precarga el resto de pestañas cuando el navegador está libre tras el arranque. */
export function precargarEnSegundoPlano(): () => void {
  const lanzar = () => {
    for (const clave of Object.keys(cargadores) as RutaCargable[]) {
      precargarRuta(clave)
    }
  }
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
    cancelIdleCallback?: (id: number) => void
  }
  if (win.requestIdleCallback) {
    const id = win.requestIdleCallback(lanzar, { timeout: 1500 })
    return () => win.cancelIdleCallback?.(id)
  }
  const t = window.setTimeout(lanzar, 600)
  return () => window.clearTimeout(t)
}
