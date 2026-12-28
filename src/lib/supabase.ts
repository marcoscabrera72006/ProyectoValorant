import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Backend, DB, EstadoPin, ModoImportacion, PartidaImportable, RangoCompetitivo, Resultado, Tabla } from '../types'
import { backendLocal } from './local'
import type { CambioCasino, FilaCasinoPerfil, RespuestaCambio } from './sincroCasino'

/**
 * ÚNICO punto de contacto con Supabase. El resto de la web usa `backend` sin saber qué hay detrás.
 *   - Con VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en .env  -> Supabase, sincronizado para todo el equipo.
 *   - Sin ellas                                              -> localStorage con datos de ejemplo.
 */
const URL_SUPABASE = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const CLAVE_PUBLICA = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
/** Edge Function que consulta el rango y/o partidas en HenrikDev. La clave vive solo en Supabase. */
const FUNCION_RANGO = (import.meta.env.VITE_FUNCION_RANGO ?? '').trim()
const FUNCION_PARTIDAS = (import.meta.env.VITE_FUNCION_PARTIDAS ?? FUNCION_RANGO).trim()

/** Aviso si el .env está a medias, para no caer en modo local sin que nadie se entere. */
export const errorConfig: string | null =
  !URL_SUPABASE !== !CLAVE_PUBLICA
    ? 'Falta una de las dos claves de Supabase. Revisa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.'
    : URL_SUPABASE && !/^https?:\/\/[^/]+\/?$/.test(URL_SUPABASE)
      ? 'VITE_SUPABASE_URL no parece correcta. Tiene que ser como https://tuproyecto.supabase.co'
      : CLAVE_PUBLICA.startsWith('sb_secret_')
        ? 'Has pegado la clave SECRETA de Supabase. Quítala de aquí, cámbiala en Supabase y usa la "Publishable key".'
        : null

function mensaje(e: { message: string; code?: string }): string {
  if (/anonymous sign-ins are disabled/i.test(e.message))
    return 'Falta activar "Allow anonymous sign-ins" en Supabase (Authentication > Sign In / Providers).'
  if (/failed to fetch|network|load failed/i.test(e.message)) return 'No hay conexión con la base de datos. Revisa tu internet.'
  if (e.code === 'PGRST202' || e.code === 'PGRST204' || faltaTabla(e.code))
    return 'Faltan tablas o columnas en Supabase. Ejecuta supabase/schema.sql en el SQL Editor.'
  if (e.code === '23505') return 'Ya existe uno igual.'
  if (e.code === '42501') return 'No tienes permiso para hacer eso. Prueba a salir y volver a entrar.'
  if (/rate limit/i.test(e.message)) return 'Demasiadas entradas seguidas desde esta conexión. Espera un rato.'
  return e.message
}
function comprueba<T>(r: { data: T; error: { message: string; code?: string } | null }): T {
  if (r.error) throw new Error(mensaje(r.error))
  return r.data
}

const faltaTabla = (codigo?: string) => codigo === 'PGRST205' || codigo === '42P01'

// Tablas añadidas con la web ya en marcha. Si aún no se ha ejecutado su SQL, solo se queda
// sin datos su sección: sin esto, no cargaría ninguna página.
const PUEDEN_FALTAR: ReadonlySet<Tabla> = new Set<Tabla>([
  'puntuaciones_aim', 'dias_aim', 'rutinas_hechas', 'aim_semana', 'semanas_aim', 'premios_aim',
  'rutinas_equipo', 'sesiones_rutina', 'objetivos', 'registros_objetivo', 'manual_equipo', 'mirillas_activas',
  'sesiones_aim', 'sesiones_3d', 'dias_bots',
])

// Estas tablas crecen con cada partida y se vuelven a pedir en cada cambio. Para el ranking basta la mejor
// marca de cada jugador, y para las gráficas sus últimas sesiones, así que se leen de una vista y no se
// gasta el tráfico gratuito.
const VISTAS: Partial<Record<Tabla, string>> = { puntuaciones_aim: 'mejores_aim', sesiones_aim: 'sesiones_aim_recientes', sesiones_3d: 'sesiones_3d_recientes' }

function crearBackend(sb: SupabaseClient): Backend {
  const clips = sb.storage.from('clips')
  // Con la misma dirección, el navegador aprovecha lo ya descargado y se gasta menos tráfico.
  const direcciones = new Map<string, string>()
  const pendientes = new Set<Tabla>()
  return {
    modo: 'supabase',
    pendientes,

    async entrar(nombre, clave) {
      const { data } = await sb.auth.getSession()
      if (!data.session) {
        const r = await sb.auth.signInAnonymously()
        if (r.error) throw new Error(mensaje(r.error))
      }
      return comprueba(await sb.rpc('entrar_equipo', { p_clave: clave, p_nombre: nombre })) as Resultado
    },
    async reanudar() {
      const { data } = await sb.auth.getSession()
      if (!data.session) return false
      const r = await sb.rpc('soy_miembro')
      // Si el usuario ya no existe en Supabase, la sesión guardada no sirve.
      if (r.error && (r.status === 401 || r.status === 403)) {
        await sb.auth.signOut({ scope: 'local' })
        return false
      }
      return comprueba(r) as boolean
    },
    async salir() { await sb.auth.signOut({ scope: 'local' }) },

    async cargar<T extends Tabla>(tabla: T) {
      const PAGINA = 1000 // máximo de filas por petición en Supabase
      const todo: unknown[] = []
      for (let i = 0; ; i += PAGINA) {
        const r = await sb.from(VISTAS[tabla] ?? tabla).select('*').order('id').range(i, i + PAGINA - 1)
        if (PUEDEN_FALTAR.has(tabla) && faltaTabla(r.error?.code)) {
          pendientes.add(tabla)
          return [] as unknown as DB[T]
        }
        const filas = comprueba(r) as unknown[]
        pendientes.delete(tabla)
        todo.push(...filas)
        if (filas.length < PAGINA) return todo as unknown as DB[T]
      }
    },
    async insertar(tabla, filas) {
      const r = await sb.from(tabla).insert(filas as never)
      // Fallback automático si aún no se ha aplicado una columna opcional JSONB reciente en Supabase.
      if (r.error?.code === 'PGRST204' && tabla === 'partidas' && /resumen/i.test(r.error.message)) {
        const sinResumen = (filas as unknown as Record<string, unknown>[]).map(({ resumen: _r, ...resto }) => resto)
        comprueba(await sb.from(tabla).insert(sinResumen as never))
        return
      }
      if (r.error?.code === 'PGRST204' && tabla === 'perfiles' && /agentes_tiers/i.test(r.error.message)) {
        const sinTiers = (filas as unknown as Record<string, unknown>[]).map(({ agentes_tiers: _t, ...resto }) => resto)
        comprueba(await sb.from(tabla).insert(sinTiers as never))
        return
      }
      comprueba(r)
    },
    async actualizar(tabla, id, cambios) {
      let res = await sb.from(tabla).update(cambios as never).eq('id', id).select('id')
      if (res.error?.code === 'PGRST204' && tabla === 'perfiles' && /agentes_tiers/i.test(res.error.message)) {
        const { agentes_tiers: _t, ...sinTiers } = cambios as Record<string, unknown>
        res = await sb.from(tabla).update(sinTiers as never).eq('id', id).select('id')
      }
      const r = comprueba(res) as unknown[]
      if (!r.length) throw new Error('Alguien lo ha borrado mientras lo editabas.')
    },
    async guardar(tabla, fila, unicas) {
      // El id lo decide la base de datos: si ya existe la fila, conserva el suyo.
      const { id: _id, ...resto } = fila as unknown as Record<string, unknown>
      comprueba(await sb.from(tabla).upsert(resto as never, { onConflict: unicas.join(',') }))
    },
    async borrar(tabla, id) {
      if (tabla === 'vods') {
        // Primero el vídeo: si algo falla, la fila sigue ahí y se puede volver a intentar.
        const fila = comprueba(await sb.from('vods').select('archivo').eq('id', id).maybeSingle())
        if (fila?.archivo) await this.borrarClip(fila.archivo as string)
      }
      comprueba(await sb.from(tabla).delete().eq('id', id))
    },

    async subirClip(nombre, video, progreso) {
      const permiso = await clips.createSignedUploadUrl(nombre)
      if (permiso.error && /row-level security/i.test(permiso.error.message))
        throw new Error('No queda sitio para más clips. Borra alguno antiguo y prueba otra vez.')
      const { signedUrl } = comprueba(permiso)!
      const cuerpo = new FormData()
      cuerpo.append('cacheControl', '31536000')
      cuerpo.append('', video)
      // Con XMLHttpRequest porque la librería de Supabase no informa del progreso.
      await new Promise<void>((ok, mal) => {
        const x = new XMLHttpRequest()
        x.open('PUT', signedUrl)
        x.upload.onprogress = (e) => progreso(e.loaded / e.total)
        x.onload = () => (x.status < 300 ? ok() : mal(new Error(`Supabase no ha aceptado el vídeo (error ${x.status}).`)))
        x.onerror = () => mal(new Error('Se ha cortado la subida. Revisa tu internet y dale a reintentar.'))
        x.send(cuerpo)
      })
    },
    async verClip(nombre, otra) {
      const guardada = direcciones.get(nombre)
      if (guardada && !otra) return guardada
      const { signedUrl } = comprueba(await clips.createSignedUrl(nombre, 24 * 3600))!
      direcciones.set(nombre, signedUrl)
      return signedUrl
    },
    async borrarClip(nombre) { comprueba(await clips.remove([nombre])) },

    async pinEstado(perfilId) { return comprueba(await sb.rpc('pin_estado', { p_perfil: perfilId })) as EstadoPin },
    async pinUsar(perfilId, pin) {
      return comprueba(await sb.rpc('pin_usar', { p_perfil: perfilId, p_pin: pin })) as Resultado
    },
    async pinCambiar(perfilId, pin) {
      return comprueba(await sb.rpc('pin_cambiar', { p_perfil: perfilId, p_pin: pin })) as Resultado
    },

    async cerrarSemanasAim() {
      if (pendientes.has('semanas_aim')) return 0
      return comprueba(await sb.rpc('cerrar_semanas_aim')) as number
    },

    refrescarRango: FUNCION_RANGO ? async (riotId) => {
      const { data, error } = await sb.functions.invoke<RangoCompetitivo>(FUNCION_RANGO, { body: { accion: 'rango', riot_id: riotId } })
      if (error || !data) throw new Error('No se ha podido consultar el rango. Prueba más tarde o ponlo a mano.')
      return data
    } : null,

    importarPartidas: FUNCION_PARTIDAS ? async (riotId, modo: ModoImportacion = 'all') => {
      const { data, error } = await sb.functions.invoke<{ partidas: PartidaImportable[]; error?: string }>(FUNCION_PARTIDAS, {
        body: { accion: 'partidas', riot_id: riotId, modo, limite: 10 },
      })
      if (error || !data?.partidas) {
        throw new Error(data?.error || 'No se han podido traer las partidas de Valorant. Revisa el Riot ID o prueba en un minuto.')
      }
      return data.partidas
    } : null,

    suscribir(alCambiar) {
      let conectado = false
      let primerSub = true
      const canal = sb
        .channel('cambios-equipo')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'cambios' }, (p) =>
          alCambiar((p.new as { tabla: Tabla }).tabla))
        .subscribe((estado) => {
          conectado = estado === 'SUBSCRIBED'
          if (conectado) {
            if (primerSub) { primerSub = false; return }
            alCambiar(null) // recupera lo que pasó mientras no había conexión
          }
        })
      // Red de seguridad: al volver a la pestaña (si el tiempo real está caído) y cada minuto sin conexión.
      const alVolver = () => { if (document.visibilityState === 'visible' && !conectado) alCambiar(null) }
      document.addEventListener('visibilitychange', alVolver)
      const reloj = setInterval(() => { if (!conectado) alVolver() }, 60_000)
      return () => {
        clearInterval(reloj)
        document.removeEventListener('visibilitychange', alVolver)
        void sb.removeChannel(canal)
      }
    },
  }
}

const clienteGlobal =
  URL_SUPABASE && CLAVE_PUBLICA && !errorConfig ? createClient(URL_SUPABASE, CLAVE_PUBLICA) : null

export const backend: Backend = clienteGlobal ? crearBackend(clienteGlobal) : backendLocal

export interface FilaCasinoTradeo {
  id: string
  de_perfil_id: string
  de_nombre: string
  para_perfil_id: string
  para_nombre: string
  ofrece_carta_id: string
  pide_carta_id: string
  estado: 'pendiente' | 'aceptada' | 'rechazada'
  creado: string
}

const COLUMNAS_CASINO =
  'perfil_id, saldo, ultimo_bonus_dia, ultimo_rescate_dia, cartas, carta_destacada_id, sobres_abiertos, ganancia_neta, partidas_cobradas, bonus_entreno_semana, revision'

/** Lee todos los perfiles del Casino desde Supabase (devuelve null si estamos en local o la tabla aún no existe). */
export async function casinoCargarPerfilesRemoto(): Promise<FilaCasinoPerfil[] | null> {
  if (!clienteGlobal) return null
  const { data, error } = await clienteGlobal.from('casino_perfiles').select(COLUMNAS_CASINO)
  if (error) return null
  return (data ?? []) as FilaCasinoPerfil[]
}

/** Crea la fila de quien entra al Casino por primera vez. Si ya existe, no la toca. */
export async function casinoCrearPerfilRemoto(fila: Omit<FilaCasinoPerfil, 'revision'>): Promise<void> {
  if (!clienteGlobal) return
  await clienteGlobal.from('casino_perfiles').upsert(fila, { onConflict: 'perfil_id', ignoreDuplicates: true })
}

/** Suma o resta un cambio sobre el saldo que haya en la base en ese momento. */
export async function casinoAplicarCambioRemoto(perfilId: string, cambio: CambioCasino): Promise<RespuestaCambio> {
  if (!clienteGlobal) return { fallo: 'rechazado' }
  const { data, error, status } = await clienteGlobal.rpc('casino_aplicar_cambio', { p_perfil_id: perfilId, p_cambio: cambio })
  if (!error) return { fila: data as FilaCasinoPerfil }
  // Sin conexión, sesión caducada, demasiadas peticiones o Supabase caído: el cambio sigue siendo bueno y se reintenta.
  const pasajero = status === 0 || status === 401 || status === 408 || status === 429 || status >= 500
  return { fallo: pasajero ? 'sin_conexion' : 'rechazado' }
}

/** Lee las ofertas de tradeo del Casino desde Supabase (null si local o tabla no creada). */
export async function casinoCargarTradeosRemoto(): Promise<FilaCasinoTradeo[] | null> {
  if (!clienteGlobal) return null
  const { data, error } = await clienteGlobal
    .from('casino_tradeos')
    .select('*')
    .order('creado', { ascending: false })
    .limit(40)
  if (error) return null
  return (data ?? []) as FilaCasinoTradeo[]
}

/** Guarda o actualiza una oferta de tradeo del Casino en Supabase. */
export async function casinoGuardarTradeoRemoto(fila: FilaCasinoTradeo): Promise<boolean> {
  if (!clienteGlobal) return false
  const { error } = await clienteGlobal.from('casino_tradeos').upsert(fila, { onConflict: 'id' })
  return !error
}

export interface FilaCasinoSalaPvp {
  id: string
  tipo: 'coinflip_mc' | 'duelo_coinflip' | 'duelo_guerra'
  creador_id: string
  creador_nombre: string
  creador_lado: 'oro' | 'negro'
  apuesta_mc: number
  creador_cartas: string[]
  rival_id: string | null
  rival_nombre: string | null
  rival_cartas: string[]
  estado: 'abierta' | 'jugando' | 'resuelta' | 'cancelada'
  lado_ganador: 'oro' | 'negro' | null
  ganador_id: string | null
  resultado_json: Record<string, unknown> | null
  creado: string
  resuelto_en: string | null
}

/** Carga las últimas salas PVP en directo (Coinflip y Duelo de Cartas). */
export async function casinoCargarSalasPvpRemoto(): Promise<FilaCasinoSalaPvp[] | null> {
  if (!clienteGlobal) return null
  const { data, error } = await clienteGlobal
    .from('casino_salas_pvp')
    .select('*')
    .order('creado', { ascending: false })
    .limit(40)
  if (error) return null
  return (data ?? []) as FilaCasinoSalaPvp[]
}

/** Crea una nueva sala PVP abierta en Supabase. */
export async function casinoCrearSalaPvpRemoto(fila: FilaCasinoSalaPvp): Promise<boolean> {
  if (!clienteGlobal) return false
  const { error } = await clienteGlobal.from('casino_salas_pvp').insert(fila)
  return !error
}

/** Actualiza una sala abierta de forma atómica (evita que dos rivales se unan o cancelen a la vez). */
export async function casinoResolverSalaPvpAtomico(
  id: string,
  cambios: Partial<FilaCasinoSalaPvp>,
): Promise<FilaCasinoSalaPvp | null> {
  if (!clienteGlobal) return null
  const { data, error } = await clienteGlobal
    .from('casino_salas_pvp')
    .update(cambios)
    .eq('id', id)
    .eq('estado', 'abierta')
    .select('*')
    .maybeSingle()
  if (error || !data) return null
  return data as FilaCasinoSalaPvp
}

/** Lee el Casino de un solo perfil. */
export async function casinoCargarPerfilRemoto(perfilId: string): Promise<FilaCasinoPerfil | null> {
  if (!clienteGlobal) return null
  const { data, error } = await clienteGlobal
    .from('casino_perfiles')
    .select(COLUMNAS_CASINO)
    .eq('perfil_id', perfilId)
    .maybeSingle()
  if (error || !data) return null
  return data as FilaCasinoPerfil
}

/** Se suscribe en tiempo real a cambios de `casino_salas_pvp`. Devuelve función para desuscribirse. */
export function casinoSuscribirSalasPvp(onCambio: () => void): () => void {
  if (!clienteGlobal) return () => {}
  const canal = clienteGlobal
    .channel('casino-salas-pvp')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'casino_salas_pvp' },
      () => onCambio(),
    )
    .subscribe()
  return () => {
    void clienteGlobal.removeChannel(canal)
  }
}

/** Avisa cada vez que cambia la fila del Casino de un perfil, con su revisión. Devuelve función para desuscribirse. */
export function casinoSuscribirPerfil(perfilId: string, onCambio: (revision: number) => void, onConectar: () => void): () => void {
  if (!clienteGlobal) return () => {}
  const canal = clienteGlobal
    .channel(`casino-perfil-${perfilId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'casino_perfiles', filter: `perfil_id=eq.${perfilId}` },
      (p) => onCambio((p.new as { revision: number }).revision),
    )
    .subscribe((estado) => {
      if (estado === 'SUBSCRIBED') onConectar() // recupera lo que cambió mientras no había conexión
    })
  return () => {
    void clienteGlobal.removeChannel(canal)
  }
}
