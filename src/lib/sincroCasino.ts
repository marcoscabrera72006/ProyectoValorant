import type { EstadoCasinoJugador } from './casino'

/**
 * Lógica pura para guardar el Casino sin pisar lo que cambie en otro sitio (otra pestaña, el móvil, un rival o
 * la propia base de datos). Nunca se manda «mi saldo es X»: se manda «súmame o réstame esto» y la función SQL
 * `casino_aplicar_cambio` lo aplica sobre el saldo que haya en ese momento.
 * `aplicarCambio` hace aquí la misma cuenta que esa función: se cambian en los dos sitios.
 */

/** Mil billones de MC. Por encima, los números de JavaScript ya no son exactos. */
export const TOPE_CASINO = 1_000_000_000_000_000

export interface FilaCasinoPerfil {
  perfil_id: string
  saldo: number
  ultimo_bonus_dia: string | null
  ultimo_rescate_dia: string | null
  cartas: Record<string, number>
  carta_destacada_id: string | null
  sobres_abiertos: number
  ganancia_neta: number
  partidas_cobradas: string[]
  bonus_entreno_semana: string | null
  /** Sube en 1 con cada cambio de la fila: sirve para descartar lecturas que llegan tarde. */
  revision: number
}

type CamposFijos = Pick<
  FilaCasinoPerfil,
  'ultimo_bonus_dia' | 'ultimo_rescate_dia' | 'bonus_entreno_semana' | 'carta_destacada_id'
>

export interface CambioCasino {
  /** Identifica el cambio para que un reintento no lo aplique dos veces. */
  id: string
  saldo: number
  ganancia_neta: number
  sobres_abiertos: number
  cartas: Record<string, number>
  partidas_cobradas: string[]
  fijar: Partial<CamposFijos>
}

export type RespuestaCambio = { fila: FilaCasinoPerfil } | { fallo: 'sin_conexion' | 'rechazado' }

export function desdeFilaRemota(f: FilaCasinoPerfil): EstadoCasinoJugador {
  return {
    saldo: f.saldo,
    ultimoBonusDia: f.ultimo_bonus_dia,
    ultimoRescateDia: f.ultimo_rescate_dia ?? null,
    cartas: f.cartas ?? {},
    cartaDestacadaId: f.carta_destacada_id,
    sobresAbiertos: f.sobres_abiertos,
    gananciaNeta: f.ganancia_neta,
    partidasCobradas: f.partidas_cobradas ?? [],
    bonusEntrenoSemana: f.bonus_entreno_semana,
  }
}

const generarIdCambio = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `cambio-${Date.now()}-${Math.floor(Math.random() * 1e9)}`

export function crearCambio(datos: Partial<Omit<CambioCasino, 'id'>>): CambioCasino {
  return {
    saldo: 0,
    ganancia_neta: 0,
    sobres_abiertos: 0,
    cartas: {},
    partidas_cobradas: [],
    fijar: {},
    ...datos,
    id: generarIdCambio(),
  }
}

/** Lo que hay que sumar, restar o fijar para pasar de un estado al otro. `null` si no cambia nada. */
export function calcularCambio(antes: EstadoCasinoJugador, despues: EstadoCasinoJugador): CambioCasino | null {
  const cartas: Record<string, number> = {}
  for (const id of new Set([...Object.keys(antes.cartas), ...Object.keys(despues.cartas)])) {
    const diferencia = (despues.cartas[id] ?? 0) - (antes.cartas[id] ?? 0)
    if (diferencia !== 0) cartas[id] = diferencia
  }
  const yaCobradas = new Set(antes.partidasCobradas)
  const fijar: Partial<CamposFijos> = {}
  if (antes.ultimoBonusDia !== despues.ultimoBonusDia) fijar.ultimo_bonus_dia = despues.ultimoBonusDia
  if (antes.ultimoRescateDia !== despues.ultimoRescateDia) fijar.ultimo_rescate_dia = despues.ultimoRescateDia
  if (antes.bonusEntrenoSemana !== despues.bonusEntrenoSemana) fijar.bonus_entreno_semana = despues.bonusEntrenoSemana
  if (antes.cartaDestacadaId !== despues.cartaDestacadaId) fijar.carta_destacada_id = despues.cartaDestacadaId

  const cambio = crearCambio({
    saldo: despues.saldo - antes.saldo,
    ganancia_neta: despues.gananciaNeta - antes.gananciaNeta,
    sobres_abiertos: despues.sobresAbiertos - antes.sobresAbiertos,
    cartas,
    partidas_cobradas: despues.partidasCobradas.filter((c) => !yaCobradas.has(c)),
    fijar,
  })
  const hayCambios =
    cambio.saldo !== 0 ||
    cambio.ganancia_neta !== 0 ||
    cambio.sobres_abiertos !== 0 ||
    Object.keys(cartas).length > 0 ||
    cambio.partidas_cobradas.length > 0 ||
    Object.keys(fijar).length > 0
  return hayCambios ? cambio : null
}

function sumarInventarios(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const suma = { ...a }
  for (const [id, cantidad] of Object.entries(b)) suma[id] = (suma[id] ?? 0) + cantidad
  return suma
}

export function aplicarCambio(estado: EstadoCasinoJugador, cambio: CambioCasino): EstadoCasinoJugador {
  const { fijar } = cambio
  return {
    saldo: Math.min(TOPE_CASINO, Math.max(0, estado.saldo + cambio.saldo)),
    gananciaNeta: Math.min(TOPE_CASINO, Math.max(-TOPE_CASINO, estado.gananciaNeta + cambio.ganancia_neta)),
    sobresAbiertos: Math.max(0, estado.sobresAbiertos + cambio.sobres_abiertos),
    cartas: Object.fromEntries(
      Object.entries(sumarInventarios(estado.cartas, cambio.cartas)).filter(([, cantidad]) => cantidad > 0),
    ),
    partidasCobradas: Array.from(new Set([...estado.partidasCobradas, ...cambio.partidas_cobradas])),
    ultimoBonusDia: fijar.ultimo_bonus_dia !== undefined ? fijar.ultimo_bonus_dia : estado.ultimoBonusDia,
    ultimoRescateDia: fijar.ultimo_rescate_dia !== undefined ? fijar.ultimo_rescate_dia : estado.ultimoRescateDia,
    bonusEntrenoSemana: fijar.bonus_entreno_semana !== undefined ? fijar.bonus_entreno_semana : estado.bonusEntrenoSemana,
    cartaDestacadaId: fijar.carta_destacada_id !== undefined ? fijar.carta_destacada_id : estado.cartaDestacadaId,
  }
}

/** Los cobros van siempre solos: si la base ve que ya estaba cobrado, descarta el cambio entero. */
function esCobro(c: CambioCasino): boolean {
  return (
    c.partidas_cobradas.length > 0 ||
    'ultimo_bonus_dia' in c.fijar ||
    'ultimo_rescate_dia' in c.fijar ||
    'bonus_entreno_semana' in c.fijar
  )
}

function fusionarCambios(a: CambioCasino, b: CambioCasino): CambioCasino {
  return crearCambio({
    saldo: a.saldo + b.saldo,
    ganancia_neta: a.ganancia_neta + b.ganancia_neta,
    sobres_abiertos: a.sobres_abiertos + b.sobres_abiertos,
    cartas: sumarInventarios(a.cartas, b.cartas),
    fijar: { ...a.fijar, ...b.fijar },
  })
}

export interface ConexionCasino {
  aplicar(cambio: CambioCasino): Promise<RespuestaCambio>
  leer(): Promise<FilaCasinoPerfil | null>
  esperar(ms: number): Promise<void>
}

export interface OyenteCasino {
  alCambiar(estado: EstadoCasinoJugador): void
  alRechazar(): void
}

export type SincroCasino = ReturnType<typeof crearSincroCasino>

/**
 * Cola de cambios de un jugador. Los manda de uno en uno y, con cada respuesta, enseña el saldo real de la base
 * más lo que aún esté por mandar.
 */
export function crearSincroCasino(conexion: ConexionCasino) {
  let servidor: FilaCasinoPerfil | null = null
  let cola: CambioCasino[] = []
  let enviando = false
  let revisionAvisada = 0
  let oyente: OyenteCasino | null = null

  const emitir = () => {
    if (servidor) oyente?.alCambiar(cola.reduce(aplicarCambio, desdeFilaRemota(servidor)))
  }

  const recibir = (fila: FilaCasinoPerfil) => {
    if (servidor && fila.revision < servidor.revision) return
    servidor = fila
    // Con un cambio en vuelo no se sabe si esta fila ya lo incluye: lo aclara su respuesta.
    if (!enviando) emitir()
  }

  const refrescar = async () => {
    if (enviando) return
    const fila = await conexion.leer()
    if (fila) recibir(fila)
  }

  const vaciar = async () => {
    if (enviando) return
    enviando = true
    let fallos = 0
    while (cola.length > 0) {
      const respuesta = await conexion.aplicar(cola[0])
      if ('fallo' in respuesta && respuesta.fallo === 'sin_conexion') {
        fallos++
        await conexion.esperar(Math.min(30_000, 1000 * 2 ** (fallos - 1)))
        continue
      }
      fallos = 0
      if ('fila' in respuesta) {
        recibir(respuesta.fila)
      } else {
        const fila = await conexion.leer()
        if (fila) recibir(fila)
        oyente?.alRechazar()
      }
      cola = cola.slice(1)
      emitir()
    }
    enviando = false
    if (revisionAvisada > (servidor?.revision ?? 0)) await refrescar()
  }

  return {
    /** Una sola página escucha a la vez. Devuelve la función para dejar de escuchar; la cola se sigue vaciando. */
    escuchar(nuevo: OyenteCasino): () => void {
      oyente = nuevo
      return () => {
        if (oyente === nuevo) oyente = null
      }
    },

    encolar(cambio: CambioCasino): void {
      // El primero puede estar ya de camino, así que solo se juntan los que esperan detrás.
      const ultimo = cola.length > 1 ? cola[cola.length - 1] : null
      if (ultimo && !esCobro(ultimo) && !esCobro(cambio)) cola = [...cola.slice(0, -1), fusionarCambios(ultimo, cambio)]
      else cola = [...cola, cambio]
      void vaciar()
    },

    recibir,
    refrescar,

    /** Tiempo real: la fila ha llegado a esa revisión. Solo se vuelve a leer si el cambio no era nuestro. */
    async avisar(revision: number): Promise<void> {
      if (servidor && revision <= servidor.revision) return
      if (enviando) revisionAvisada = Math.max(revisionAvisada, revision)
      else await refrescar()
    },
  }
}
