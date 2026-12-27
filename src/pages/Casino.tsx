import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Gift,
  HelpCircle,
  Infinity as InfinityIcon,
  RotateCcw,
  Star,
  Trophy,
} from 'lucide-react'
import { ColeccionCartas } from '../components/casino/ColeccionCartas'
import { DueloCartas } from '../components/casino/DueloCartas'
import { JuegoBlackjack } from '../components/casino/JuegoBlackjack'
import { JuegoCoinflip } from '../components/casino/JuegoCoinflip'
import { JuegoCrash } from '../components/casino/JuegoCrash'
import { JuegoDados } from '../components/casino/JuegoDados'
import { JuegoHiLo } from '../components/casino/JuegoHiLo'
import { JuegoMinas } from '../components/casino/JuegoMinas'
import { JuegoPlinko } from '../components/casino/JuegoPlinko'
import { JuegoRuleta } from '../components/casino/JuegoRuleta'
import { JuegoSlots } from '../components/casino/JuegoSlots'
import { JuegoTorre } from '../components/casino/JuegoTorre'
import { CATALOGO_SALAS_CASINO, type IdSalaCasino } from '../components/casino/LobbyCasino'
import {
  cargarFavoritosCasino,
  cargarPreferenciasA11y,
  guardarFavoritosCasino,
  guardarPreferenciasA11y,
  NavegadorSalasCasino,
  type PreferenciasA11yCasino,
} from '../components/casino/NavegadorSalasCasino'
import { RankingCasino } from '../components/casino/RankingCasino'
import { SobreCartas } from '../components/casino/SobreCartas'
import { TradeoCartas } from '../components/casino/TradeoCartas'
import { Cabecera } from '../components/ui'
import { CARTAS_CASINO, ORDEN_RAREZAS, SOBRES_CASINO, type CartaColeccionable, type TipoSobre } from '../data/cartasCasino'
import {
  BONUS_DIARIO_CASINO,
  calcularRecompensaPartida,
  calcularValorCartas,
  cargarEstadoCasino,
  cargarOfertasTradeo,
  cargarSalasPvpLocal,
  clavesCobroPartida,
  generarBoteRival,
  generarHashSalaPvp,
  guardarEstadoCasino,
  guardarOfertasTradeo,
  guardarSalasPvpLocal,
  partidaElegibleRecompensa,
  partidaYaCobrada,
  RESCATE_BANCARROTA_CASINO,
  resolverCoinflip,
  sortearCartaSobre,
  type DesgloseRecompensaPartida,
  type EstadoCasinoJugador,
  type LadoMoneda,
  type OfertaTradeo,
  type ResultadoSalaPvp,
  type SalaPvpCasino,
} from '../lib/casino'
import { useStore } from '../lib/store'
import {
  backend,
  casinoCargarPerfilRemoto,
  casinoCargarPerfilesRemoto,
  casinoCargarSalasPvpRemoto,
  casinoCargarTradeosRemoto,
  casinoCrearSalaPvpRemoto,
  casinoGuardarPerfilRemoto,
  casinoGuardarTradeoRemoto,
  casinoResolverSalaPvpAtomico,
  casinoSuscribirSalasPvp,
  type FilaCasinoPerfil,
  type FilaCasinoSalaPvp,
  type FilaCasinoTradeo,
} from '../lib/supabase'
import { hoy, lunesDe } from '../lib/util'
import { claveValorant, useValorantMedia } from '../lib/valorantApi'

function aFilaRemota(perfilId: string, est: EstadoCasinoJugador): FilaCasinoPerfil {
  return {
    perfil_id: perfilId,
    saldo: est.saldo,
    ultimo_bonus_dia: est.ultimoBonusDia,
    ultimo_rescate_dia: est.ultimoRescateDia,
    cartas: est.cartas,
    carta_destacada_id: est.cartaDestacadaId,
    sobres_abiertos: est.sobresAbiertos,
    ganancia_neta: est.gananciaNeta,
    partidas_cobradas: est.partidasCobradas,
    bonus_entreno_semana: est.bonusEntrenoSemana,
  }
}

function desdeFilaRemota(f: FilaCasinoPerfil): EstadoCasinoJugador {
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

function tradeoAFila(o: OfertaTradeo): FilaCasinoTradeo {
  return {
    id: o.id,
    de_perfil_id: o.dePerfilId,
    de_nombre: o.deNombre,
    para_perfil_id: o.paraPerfilId,
    para_nombre: o.paraNombre,
    ofrece_carta_id: o.ofreceCartaId,
    pide_carta_id: o.pideCartaId,
    estado: o.estado,
    creado: o.creado,
  }
}

function filaATradeo(f: FilaCasinoTradeo): OfertaTradeo {
  return {
    id: f.id,
    dePerfilId: f.de_perfil_id,
    deNombre: f.de_nombre,
    paraPerfilId: f.para_perfil_id,
    paraNombre: f.para_nombre,
    ofreceCartaId: f.ofrece_carta_id,
    pideCartaId: f.pide_carta_id,
    estado: f.estado,
    creado: f.creado,
  }
}

function salaPvpAFila(s: SalaPvpCasino): FilaCasinoSalaPvp {
  return {
    id: s.id,
    tipo: s.tipo,
    creador_id: s.creadorId,
    creador_nombre: s.creadorNombre,
    creador_lado: s.creadorLado,
    apuesta_mc: s.apuestaMc,
    creador_cartas: s.creadorCartas,
    rival_id: s.rivalId,
    rival_nombre: s.rivalNombre,
    rival_cartas: s.rivalCartas,
    estado: s.estado,
    lado_ganador: s.ladoGanador,
    ganador_id: s.ganadorId,
    resultado_json: s.resultado ? (s.resultado as unknown as Record<string, unknown>) : null,
    creado: s.creado,
    resuelto_en: s.resueltoEn,
  }
}

function filaASalaPvp(f: FilaCasinoSalaPvp): SalaPvpCasino {
  return {
    id: f.id,
    tipo: f.tipo,
    creadorId: f.creador_id,
    creadorNombre: f.creador_nombre,
    creadorLado: f.creador_lado,
    apuestaMc: f.apuesta_mc,
    creadorCartas: f.creador_cartas ?? [],
    rivalId: f.rival_id,
    rivalNombre: f.rival_nombre,
    rivalCartas: f.rival_cartas ?? [],
    estado: f.estado,
    ladoGanador: f.lado_ganador,
    ganadorId: f.ganador_id,
    resultado: f.resultado_json ? (f.resultado_json as unknown as ResultadoSalaPvp) : null,
    creado: f.creado,
    resueltoEn: f.resuelto_en,
  }
}

function sumarCartas(base: Record<string, number>, ids: readonly string[]): Record<string, number> {
  const siguientes = { ...base }
  for (const id of ids) siguientes[id] = (siguientes[id] ?? 0) + 1
  return siguientes
}

function restarCartas(base: Record<string, number>, ids: readonly string[]): Record<string, number> {
  const siguientes = { ...base }
  for (const id of ids) {
    const c = (siguientes[id] ?? 0) - 1
    if (c <= 0) delete siguientes[id]
    else siguientes[id] = c
  }
  return siguientes
}

function tieneTodasLasCartas(inv: Record<string, number>, ids: readonly string[]): boolean {
  const req: Record<string, number> = {}
  for (const id of ids) req[id] = (req[id] ?? 0) + 1
  return Object.entries(req).every(([id, cant]) => (inv[id] ?? 0) >= cant)
}

export default function Casino() {
  const { db, yo, avisar } = useStore()
  const { rangos } = useValorantMedia()
  const perfilId = yo?.id ?? 'invitado'
  const [tab, setTab] = useState<IdSalaCasino>(() => {
    try {
      const guardada = sessionStorage.getItem('melo_casino_tab_v1') as IdSalaCasino | null
      if ((guardada && CATALOGO_SALAS_CASINO.some((s) => s.id === guardada))) {
        return guardada
      }
    } catch {
      // Sin acceso a sessionStorage
    }
    return 'slots'
  })
  const [ayudaAbierta, setAyudaAbierta] = useState(false)
  const [favoritos, setFavoritos] = useState<Exclude<IdSalaCasino, 'lobby'>[]>(() => cargarFavoritosCasino())
  const [prefsA11y, setPrefsA11y] = useState<PreferenciasA11yCasino>(() => cargarPreferenciasA11y())
  const inputBusquedaRef = useRef<HTMLInputElement | null>(null)
  const [estado, setEstado] = useState<EstadoCasinoJugador>(() => cargarEstadoCasino(perfilId))
  const [estadosEquipo, setEstadosEquipo] = useState<Record<string, EstadoCasinoJugador>>({})
  const [ofertasTradeo, setOfertasTradeo] = useState<OfertaTradeo[]>(() => cargarOfertasTradeo())
  const [salasPvp, setSalasPvp] = useState<SalaPvpCasino[]>(() => cargarSalasPvpLocal())
  const [remotoListo, setRemotoListo] = useState(() => backend.modo === 'local')
  const [hitsSesion, setHitsSesion] = useState<{ id: number; juego: string; premio: number }[]>([])

  const registrarHit = (juego: string, premio: number) => {
    if (premio <= 0) return
    setHitsSesion((prev) => [{ id: Date.now() + Math.random(), juego, premio }, ...prev].slice(0, 8))
  }

  useEffect(() => {
    setEstado(cargarEstadoCasino(perfilId))
  }, [perfilId])

  // Sincronización con Supabase al entrar a /casino (si existen las tablas)
  useEffect(() => {
    let vivo = true
    void (async () => {
      const [filas, tradeos] = await Promise.all([
        casinoCargarPerfilesRemoto(),
        casinoCargarTradeosRemoto(),
      ])
      if (!vivo) return
      if (filas) {
        const mapa: Record<string, EstadoCasinoJugador> = {}
        for (const f of filas) mapa[f.perfil_id] = desdeFilaRemota(f)
        setEstadosEquipo(mapa)
        if (mapa[perfilId]) {
          const localActual = cargarEstadoCasino(perfilId)
          // Unión inmutable de partidas cobradas (remoto ∪ local) para que borrar caché o cambiar de PC nunca reabra cobros
          const cobradasUnidas = Array.from(
            new Set([...mapa[perfilId].partidasCobradas, ...localActual.partidasCobradas]),
          )
          const combinado: EstadoCasinoJugador = {
            ...mapa[perfilId],
            partidasCobradas: cobradasUnidas,
            ultimoRescateDia: mapa[perfilId].ultimoRescateDia ?? localActual.ultimoRescateDia,
            ultimoBonusDia: mapa[perfilId].ultimoBonusDia ?? localActual.ultimoBonusDia,
          }
          setEstado(combinado)
          guardarEstadoCasino(perfilId, combinado)
          if (cobradasUnidas.length > mapa[perfilId].partidasCobradas.length && yo) {
            void casinoGuardarPerfilRemoto(aFilaRemota(yo.id, combinado))
          }
        } else if (yo) {
          void casinoGuardarPerfilRemoto(aFilaRemota(yo.id, cargarEstadoCasino(yo.id)))
        }
      }
      setRemotoListo(true)
      if (tradeos) {
        const remotas = tradeos.map(filaATradeo)
        setOfertasTradeo((prev) => {
          const mapa = new Map<string, OfertaTradeo>()
          for (const o of prev) mapa.set(o.id, o)
          for (const o of remotas) mapa.set(o.id, o)
          const combinadas = Array.from(mapa.values()).sort((a, b) => b.creado.localeCompare(a.creado))
          guardarOfertasTradeo(combinadas)
          return combinadas
        })
      }
    })()
    return () => {
      vivo = false
    }
  }, [perfilId, yo])

  const actualizar = (fn: (prev: EstadoCasinoJugador) => EstadoCasinoJugador) => {
    setEstado((prev) => {
      const siguiente = fn(prev)
      guardarEstadoCasino(perfilId, siguiente)
      setEstadosEquipo((m) => ({ ...m, [perfilId]: siguiente }))
      if (yo) void casinoGuardarPerfilRemoto(aFilaRemota(yo.id, siguiente))
      return siguiente
    })
  }

  const hoyIso = hoy()
  const semanaActual = lunesDe(hoyIso)
  const esLocal = backend.modo === 'local'
  const claveRescateLocal = `er_melo_casino_rescate:${perfilId}`
  const rescateHoyLocal = (() => {
    try {
      return localStorage.getItem(claveRescateLocal) === hoyIso
    } catch {
      return false
    }
  })()
  const puedeBonus = estado.ultimoBonusDia !== hoyIso
  const puedeRescate = estado.saldo < 10 && estado.ultimoRescateDia !== hoyIso && !rescateHoyLocal

  // En modo local damos créditos prácticamente infinitos para probar todo sin frenos
  useEffect(() => {
    if (!esLocal) return
    setEstado((prev) => {
      if (prev.saldo >= 50000) return prev
      const siguiente = { ...prev, saldo: 999999 }
      guardarEstadoCasino(perfilId, siguiente)
      return siguiente
    })
  }, [esLocal, perfilId])

  const recargarLocalInfinito = () => {
    if (!esLocal) return
    actualizar((prev) => ({ ...prev, saldo: 999999 }))
    avisar('Banca local recargada a 999.999 MC.')
  }

  // Auto-blindaje retroactivo: añade claves inmutables (`riot:` y `huella:`) a las partidas ya cobradas
  // para que tampoco se puedan volver a cobrar si alguien las borra y las re-importa después.
  useEffect(() => {
    if (!yo || estado.partidasCobradas.length === 0) return
    const existentes = new Set(estado.partidasCobradas)
    const faltantes: string[] = []
    for (const p of db.partidas) {
      const miStat = db.partida_stats.find((s) => s.partida_id === p.id && s.perfil_id === yo.id)
      if (!miStat) continue
      const claves = clavesCobroPartida(p, miStat)
      if (!partidaYaCobrada(claves, existentes)) continue
      for (const c of claves) {
        if (!existentes.has(c)) {
          existentes.add(c)
          faltantes.push(c)
        }
      }
    }
    if (faltantes.length === 0) return
    actualizar((prev) => ({
      ...prev,
      partidasCobradas: Array.from(new Set([...prev.partidasCobradas, ...faltantes])),
    }))
  }, [db.partidas, db.partida_stats, estado.partidasCobradas, yo])

  // Partidas importadas verificadas de Riot pendientes de cobrar según rendimiento del jugador
  const recompensasPendientes = useMemo<DesgloseRecompensaPartida[]>(() => {
    if (!yo) return []
    const cobradas = new Set(estado.partidasCobradas)
    const lista: DesgloseRecompensaPartida[] = []
    for (const p of db.partidas) {
      if (!partidaElegibleRecompensa(p)) continue
      const statsPartida = db.partida_stats.filter((s) => s.partida_id === p.id)
      const miStat = statsPartida.find((s) => s.perfil_id === yo.id)
      if (!miStat) continue
      const claves = clavesCobroPartida(p, miStat)
      if (partidaYaCobrada(claves, cobradas)) continue

      const jugadoresResumen = p.resumen?.jugadores ?? []
      const miResumen = jugadoresResumen.find(
        (j) =>
          j.perfil_id === yo.id ||
          (yo.riot_id && j.riot_id.toLowerCase() === yo.riot_id.toLowerCase()),
      )
      const aliadosResumen = jugadoresResumen.filter((j) => Boolean(j.perfil_id))
      const maxAcs = aliadosResumen.length > 0 ? Math.max(...aliadosResumen.map((j) => j.acs ?? 0)) : 0
      const maxKills = Math.max(...statsPartida.map((s) => s.k))
      const esMvp =
        miResumen && maxAcs > 0
          ? aliadosResumen.length >= 2 && (miResumen.acs ?? 0) >= maxAcs
          : statsPartida.length >= 2 && miStat.k > 0 && miStat.k >= maxKills

      lista.push(
        calcularRecompensaPartida(
          p,
          {
            kills: miStat.k,
            deaths: miStat.d,
            assists: miStat.a,
            agente: miStat.agente,
            acs: miResumen?.acs ?? null,
            adr: miResumen?.adr ?? null,
            hs_pct: miResumen?.hs_pct ?? null,
            fk: miResumen?.fk ?? null,
            kast: miResumen?.kast ?? null,
          },
          esMvp,
        ),
      )
    }
    return lista.sort((a, b) => b.fecha.localeCompare(a.fecha))
  }, [db.partidas, db.partida_stats, estado.partidasCobradas, yo])

  const totalPendientePartidas = useMemo(
    () => recompensasPendientes.reduce((acc, r) => acc + r.total, 0),
    [recompensasPendientes],
  )

  const tieneActividadEntreno = useMemo(() => {
    if (!yo) return false
    const tieneAim = db.aim_semana.some((a) => a.perfil_id === yo.id && a.puntos > 0)
    const tieneObj = db.objetivos.some((o) => o.perfil_id === yo.id && o.estado === 'Completado')
    return tieneAim || tieneObj
  }, [db.aim_semana, db.objetivos, yo])

  const puedeBonusEntreno = tieneActividadEntreno && estado.bonusEntrenoSemana !== semanaActual

  const cobrarPartida = (item: DesgloseRecompensaPartida) => {
    if (!remotoListo) return
    actualizar((prev) => {
      const ya = new Set(prev.partidasCobradas)
      if (partidaYaCobrada(item.clavesCobro, ya)) return prev
      return {
        ...prev,
        saldo: prev.saldo + item.total,
        partidasCobradas: Array.from(new Set([...prev.partidasCobradas, ...item.clavesCobro])),
      }
    })
    avisar(`+${item.total} MC cobrados por tu rendimiento contra ${item.rival}.`)
  }

  const cobrarTodasPartidas = () => {
    if (!remotoListo || recompensasPendientes.length === 0) return
    const items = [...recompensasPendientes]
    actualizar((prev) => {
      const ya = new Set(prev.partidasCobradas)
      let suma = 0
      const nuevasClaves: string[] = []
      for (const r of items) {
        if (partidaYaCobrada(r.clavesCobro, ya)) continue
        suma += r.total
        for (const c of r.clavesCobro) {
          ya.add(c)
          nuevasClaves.push(c)
        }
      }
      if (suma === 0) return prev
      return {
        ...prev,
        saldo: prev.saldo + suma,
        partidasCobradas: Array.from(new Set([...prev.partidasCobradas, ...nuevasClaves])),
      }
    })
    avisar(`¡+${totalPendientePartidas.toLocaleString('es-ES')} MC cobrados de ${items.length} partidas!`)
  }

  const cobrarBonusEntreno = () => {
    if (!puedeBonusEntreno) return
    actualizar((prev) => ({
      ...prev,
      saldo: prev.saldo + 250,
      bonusEntrenoSemana: semanaActual,
    }))
    avisar('+250 MC por actividad de entrenamiento esta semana.')
  }

  const reclamarBonus = () => {
    if (!puedeBonus) return
    actualizar((prev) => ({
      ...prev,
      saldo: prev.saldo + BONUS_DIARIO_CASINO,
      ultimoBonusDia: hoyIso,
    }))
    avisar(`+${BONUS_DIARIO_CASINO} MC de bonus diario acreditados.`)
  }

  const rescatar = () => {
    if (!puedeRescate) return
    try {
      localStorage.setItem(claveRescateLocal, hoyIso)
    } catch {
      // ignora
    }
    actualizar((prev) => ({
      ...prev,
      saldo: prev.saldo + RESCATE_BANCARROTA_CASINO,
      ultimoRescateDia: hoyIso,
    }))
    avisar(`Rescate diario de bancarrota: +${RESCATE_BANCARROTA_CASINO} MC (máximo 1 al día).`)
  }

  const alAbrirSobre = (sobre: TipoSobre, carta: CartaColeccionable) => {
    actualizar((prev) => ({
      ...prev,
      saldo: Math.max(0, prev.saldo - sobre.precio),
      sobresAbiertos: prev.sobresAbiertos + 1,
      cartas: {
        ...prev.cartas,
        [carta.id]: (prev.cartas[carta.id] ?? 0) + 1,
      },
      cartaDestacadaId: prev.cartaDestacadaId ?? carta.id,
    }))
  }

  const alVenderCarta = (carta: CartaColeccionable) => {
    actualizar((prev) => {
      const cant = prev.cartas[carta.id] ?? 0
      if (cant <= 0) return prev
      const siguientesCartas = { ...prev.cartas }
      if (cant === 1) delete siguientesCartas[carta.id]
      else siguientesCartas[carta.id] = cant - 1
      return {
        ...prev,
        saldo: prev.saldo + carta.valorVenta,
        cartas: siguientesCartas,
        cartaDestacadaId:
          prev.cartaDestacadaId === carta.id && cant === 1 ? null : prev.cartaDestacadaId,
      }
    })
    avisar(`Carta vendida por +${carta.valorVenta} MC.`)
  }

  const alResultadoJuego = (apuesta: number, premio: number, nombreJuego = 'Mesa VIP') => {
    if (premio > apuesta) registrarHit(nombreJuego, premio)
    actualizar((prev) => ({
      ...prev,
      saldo: Math.max(0, prev.saldo - apuesta + premio),
      gananciaNeta: prev.gananciaNeta - apuesta + premio,
    }))
  }

  const alCobrarBlackjack = (monto: number) => {
    actualizar((prev) => ({
      ...prev,
      saldo: Math.max(0, prev.saldo - monto),
      gananciaNeta: prev.gananciaNeta - monto,
    }))
  }

  const alPremioBlackjack = (premio: number, nombreJuego = 'Mesa VIP') => {
    if (premio > 0) registrarHit(nombreJuego, premio)
    actualizar((prev) => ({
      ...prev,
      saldo: prev.saldo + premio,
      gananciaNeta: prev.gananciaNeta + premio,
    }))
  }

  const alResolverDuelo = (apostadas: string[], ganadas: string[]) => {
    actualizar((prev) => {
      const siguientes = { ...prev.cartas }
      for (const id of apostadas) {
        const c = (siguientes[id] ?? 0) - 1
        if (c <= 0) delete siguientes[id]
        else siguientes[id] = c
      }
      for (const id of ganadas) {
        siguientes[id] = (siguientes[id] ?? 0) + 1
      }
      return { ...prev, cartas: siguientes }
    })
  }

  const alContratoMejora = (entregadas: string[], recibida: CartaColeccionable) => {
    actualizar((prev) => {
      const siguientes = { ...prev.cartas }
      for (const id of entregadas) {
        const c = (siguientes[id] ?? 0) - 1
        if (c <= 0) delete siguientes[id]
        else siguientes[id] = c
      }
      siguientes[recibida.id] = (siguientes[recibida.id] ?? 0) + 1
      return { ...prev, cartas: siguientes }
    })
    avisar(`Contrato completado: conseguiste ${recibida.nombre}.`)
  }

  const alIntercambioAceptado = (oferta: OfertaTradeo) => {
    if (!yo || oferta.paraPerfilId !== yo.id) return
    const esPorMonedas = oferta.pideCartaId.startsWith('mc:')
    const precioMc = esPorMonedas ? Number(oferta.pideCartaId.slice(3)) : 0

    // 1. Actualiza el inventario/saldo del destinatario (yo)
    actualizar((prev) => {
      if (esPorMonedas) {
        if (prev.saldo < precioMc) return prev
        return {
          ...prev,
          saldo: prev.saldo - precioMc,
          cartas: {
            ...prev.cartas,
            [oferta.ofreceCartaId]: (prev.cartas[oferta.ofreceCartaId] ?? 0) + 1,
          },
        }
      }
      if ((prev.cartas[oferta.pideCartaId] ?? 0) <= 0) return prev
      const siguientes = { ...prev.cartas }
      const cant = (siguientes[oferta.pideCartaId] ?? 0) - 1
      if (cant <= 0) delete siguientes[oferta.pideCartaId]
      else siguientes[oferta.pideCartaId] = cant
      siguientes[oferta.ofreceCartaId] = (siguientes[oferta.ofreceCartaId] ?? 0) + 1
      return { ...prev, cartas: siguientes }
    })

    // 2. Actualiza también el inventario/saldo del remitente (local + Supabase)
    const estadoRemitente = estadosEquipo[oferta.dePerfilId] ?? cargarEstadoCasino(oferta.dePerfilId)
    const cartasRem = { ...estadoRemitente.cartas }
    const cantRem = (cartasRem[oferta.ofreceCartaId] ?? 0) - 1
    if (cantRem <= 0) delete cartasRem[oferta.ofreceCartaId]
    else cartasRem[oferta.ofreceCartaId] = cantRem
    if (!esPorMonedas) {
      cartasRem[oferta.pideCartaId] = (cartasRem[oferta.pideCartaId] ?? 0) + 1
    }
    const nuevoRemitente: EstadoCasinoJugador = {
      ...estadoRemitente,
      saldo: esPorMonedas ? estadoRemitente.saldo + precioMc : estadoRemitente.saldo,
      cartas: cartasRem,
    }
    guardarEstadoCasino(oferta.dePerfilId, nuevoRemitente)
    setEstadosEquipo((m) => ({ ...m, [oferta.dePerfilId]: nuevoRemitente }))
    void casinoGuardarPerfilRemoto(aFilaRemota(oferta.dePerfilId, nuevoRemitente))
    avisar(`Intercambio completado con ${oferta.deNombre}.`)
  }

  const misCartas = useMemo(() => {
    return CARTAS_CASINO.filter((c) => (estado.cartas[c.id] ?? 0) > 0).sort(
      (a, b) => ORDEN_RAREZAS.indexOf(a.rareza) - ORDEN_RAREZAS.indexOf(b.rareza),
    )
  }, [estado.cartas])

  const valorColeccion = useMemo(
    () => misCartas.reduce((acc, c) => acc + c.valorVenta * (estado.cartas[c.id] ?? 0), 0),
    [misCartas, estado.cartas],
  )

  const alGuardarOfertaTradeo = (oferta: OfertaTradeo) => {
    setOfertasTradeo((prev) => {
      const existe = prev.some((o) => o.id === oferta.id)
      const siguientes = existe ? prev.map((o) => (o.id === oferta.id ? oferta : o)) : [oferta, ...prev]
      guardarOfertasTradeo(siguientes)
      return siguientes
    })
    void casinoGuardarTradeoRemoto(tradeoAFila(oferta))
    if (oferta.estado === 'pendiente') {
      avisar(`Oferta de tradeo enviada a ${oferta.paraNombre}.`)
    }
  }

  const refrescarSalasPvp = useCallback(async () => {
    const filas = await casinoCargarSalasPvpRemoto()
    if (!filas) {
      setSalasPvp(cargarSalasPvpLocal())
      return
    }
    const remotas = filas.map(filaASalaPvp)
    setSalasPvp(remotas)
    guardarSalasPvpLocal(remotas)
  }, [])

  const refrescarMiPerfilRemoto = useCallback(async () => {
    if (!yo || backend.modo === 'local') return
    const fila = await casinoCargarPerfilRemoto(yo.id)
    if (!fila) return
    const remoto = desdeFilaRemota(fila)
    setEstado(remoto)
    guardarEstadoCasino(yo.id, remoto)
    setEstadosEquipo((m) => ({ ...m, [yo.id]: remoto }))
  }, [yo])

  // Sincronización en tiempo real de salas PVP (Realtime + respaldo de sondeo cada 4s en duelo/coinflip)
  useEffect(() => {
    void refrescarSalasPvp()
    if (backend.modo === 'local') return
    const unsub = casinoSuscribirSalasPvp(() => {
      void refrescarSalasPvp()
      void refrescarMiPerfilRemoto()
    })
    return () => unsub()
  }, [refrescarSalasPvp, refrescarMiPerfilRemoto])

  useEffect(() => {
    if (backend.modo === 'local') return
    if (tab !== 'coinflip' && tab !== 'duelo') return
    const id = window.setInterval(() => {
      void refrescarSalasPvp()
      void refrescarMiPerfilRemoto()
    }, 4000)
    return () => window.clearInterval(id)
  }, [tab, refrescarSalasPvp, refrescarMiPerfilRemoto])

  const guardarSalaLocal = (sala: SalaPvpCasino) => {
    setSalasPvp((prev) => {
      const existe = prev.some((s) => s.id === sala.id)
      const siguientes = existe ? prev.map((s) => (s.id === sala.id ? sala : s)) : [sala, ...prev]
      const ordenadas = siguientes.slice(0, 40)
      guardarSalasPvpLocal(ordenadas)
      return ordenadas
    })
  }

  const generarIdSala = () =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `pvp-${Date.now()}-${Math.floor(Math.random() * 1e6)}`

  const acreditarAlCreador = async (sala: SalaPvpCasino, premioMc: number, cartasPremio: string[]) => {
    if (sala.creadorId === perfilId) {
      actualizar((prev) => ({
        ...prev,
        saldo: prev.saldo + premioMc,
        cartas: cartasPremio.length > 0 ? sumarCartas(prev.cartas, cartasPremio) : prev.cartas,
        gananciaNeta: prev.gananciaNeta + premioMc,
      }))
      return
    }
    const remoto = backend.modo === 'local' ? null : await casinoCargarPerfilRemoto(sala.creadorId)
    const base = remoto ? desdeFilaRemota(remoto) : (estadosEquipo[sala.creadorId] ?? cargarEstadoCasino(sala.creadorId))
    const nuevo: EstadoCasinoJugador = {
      ...base,
      saldo: base.saldo + premioMc,
      cartas: cartasPremio.length > 0 ? sumarCartas(base.cartas, cartasPremio) : base.cartas,
      gananciaNeta: base.gananciaNeta + premioMc,
    }
    guardarEstadoCasino(sala.creadorId, nuevo)
    setEstadosEquipo((m) => ({ ...m, [sala.creadorId]: nuevo }))
    void casinoGuardarPerfilRemoto(aFilaRemota(sala.creadorId, nuevo))
  }

  // --- Coinflip CS en directo ---
  const crearSalaCoinflip = async (lado: LadoMoneda, apuesta: number) => {
    if (!yo || estado.saldo < apuesta) return
    const sala: SalaPvpCasino = {
      id: generarIdSala(),
      tipo: 'coinflip_mc',
      creadorId: yo.id,
      creadorNombre: yo.nombre,
      creadorLado: lado,
      apuestaMc: apuesta,
      creadorCartas: [],
      rivalId: null,
      rivalNombre: null,
      rivalCartas: [],
      estado: 'abierta',
      ladoGanador: null,
      ganadorId: null,
      resultado: null,
      creado: new Date().toISOString(),
      resueltoEn: null,
    }
    if (backend.modo !== 'local') {
      const ok = await casinoCrearSalaPvpRemoto(salaPvpAFila(sala))
      if (!ok) {
        avisar('No se pudo crear la sala PVP (comprueba que la tabla casino_salas_pvp exista en Supabase).')
        return
      }
    }
    actualizar((prev) => ({ ...prev, saldo: Math.max(0, prev.saldo - apuesta), gananciaNeta: prev.gananciaNeta - apuesta }))
    guardarSalaLocal(sala)
    avisar(`Sala de Coinflip publicada (${apuesta.toLocaleString('es-ES')} MC).`)
  }

  const unirseSalaCoinflip = async (sala: SalaPvpCasino): Promise<SalaPvpCasino | null> => {
    if (!yo || estado.saldo < sala.apuestaMc || sala.creadorId === yo.id) return null
    const ladoGanador: LadoMoneda = Math.random() < 0.5 ? 'oro' : 'negro'
    const ganaCreador = ladoGanador === sala.creadorLado
    const ganadorId = ganaCreador ? sala.creadorId : yo.id
    const resultado: ResultadoSalaPvp = { hash: generarHashSalaPvp(`${sala.id}:${ladoGanador}`) }
    const ahora = new Date().toISOString()

    let resuelta: SalaPvpCasino = {
      ...sala,
      rivalId: yo.id,
      rivalNombre: yo.nombre,
      estado: 'resuelta',
      ladoGanador,
      ganadorId,
      resultado,
      resueltoEn: ahora,
    }

    if (backend.modo !== 'local') {
      const fila = await casinoResolverSalaPvpAtomico(sala.id, {
        rival_id: yo.id,
        rival_nombre: yo.nombre,
        estado: 'resuelta',
        lado_ganador: ladoGanador,
        ganador_id: ganadorId,
        resultado_json: resultado as unknown as Record<string, unknown>,
        resuelto_en: ahora,
      })
      if (!fila) {
        avisar('Esa sala ya no está disponible.')
        void refrescarSalasPvp()
        return null
      }
      resuelta = filaASalaPvp(fila)
    }

    const bote = sala.apuestaMc * 2
    if (!ganaCreador) {
      registrarHit('Coinflip PVP', bote)
      actualizar((prev) => ({
        ...prev,
        saldo: prev.saldo - sala.apuestaMc + bote,
        gananciaNeta: prev.gananciaNeta - sala.apuestaMc + bote,
      }))
    } else {
      actualizar((prev) => ({
        ...prev,
        saldo: Math.max(0, prev.saldo - sala.apuestaMc),
        gananciaNeta: prev.gananciaNeta - sala.apuestaMc,
      }))
      await acreditarAlCreador(sala, bote, [])
    }
    guardarSalaLocal(resuelta)
    return resuelta
  }

  const llamarBotCoinflip = async (sala: SalaPvpCasino): Promise<SalaPvpCasino | null> => {
    if (!yo || sala.creadorId !== yo.id) return null
    const ladoGanador: LadoMoneda = Math.random() < 0.5 ? 'oro' : 'negro'
    const ganaCreador = ladoGanador === sala.creadorLado
    const ganadorId = ganaCreador ? yo.id : null
    const resultado: ResultadoSalaPvp = { hash: generarHashSalaPvp(`${sala.id}:bot:${ladoGanador}`), esBot: true }
    const ahora = new Date().toISOString()

    let resuelta: SalaPvpCasino = {
      ...sala,
      rivalId: null,
      rivalNombre: 'Bot de la Casa',
      estado: 'resuelta',
      ladoGanador,
      ganadorId,
      resultado,
      resueltoEn: ahora,
    }

    if (backend.modo !== 'local') {
      const fila = await casinoResolverSalaPvpAtomico(sala.id, {
        rival_id: null,
        rival_nombre: 'Bot de la Casa',
        estado: 'resuelta',
        lado_ganador: ladoGanador,
        ganador_id: ganadorId,
        resultado_json: resultado as unknown as Record<string, unknown>,
        resuelto_en: ahora,
      })
      if (!fila) {
        avisar('Un jugador ya entró a tu sala.')
        void refrescarSalasPvp()
        return null
      }
      resuelta = filaASalaPvp(fila)
    }

    if (ganaCreador) {
      const bote = sala.apuestaMc * 2
      registrarHit('Coinflip', bote)
      actualizar((prev) => ({ ...prev, saldo: prev.saldo + bote, gananciaNeta: prev.gananciaNeta + bote }))
    }
    guardarSalaLocal(resuelta)
    return resuelta
  }

  const cancelarSalaCoinflip = async (sala: SalaPvpCasino) => {
    if (!yo || sala.creadorId !== yo.id) return
    if (backend.modo !== 'local') {
      const fila = await casinoResolverSalaPvpAtomico(sala.id, { estado: 'cancelada' })
      if (!fila) {
        avisar('La sala ya fue aceptada o cancelada.')
        void refrescarSalasPvp()
        return
      }
    }
    actualizar((prev) => ({ ...prev, saldo: prev.saldo + sala.apuestaMc, gananciaNeta: prev.gananciaNeta + sala.apuestaMc }))
    guardarSalaLocal({ ...sala, estado: 'cancelada' })
    avisar('Sala cancelada. Monedas devueltas.')
  }

  const jugarCoinflipRapidoBot = (lado: LadoMoneda, apuesta: number): SalaPvpCasino | null => {
    if (!yo || estado.saldo < apuesta) return null
    const res = resolverCoinflip(apuesta, lado)
    const id = generarIdSala()
    const ahora = new Date().toISOString()
    const sala: SalaPvpCasino = {
      id,
      tipo: 'coinflip_mc',
      creadorId: yo.id,
      creadorNombre: yo.nombre,
      creadorLado: lado,
      apuestaMc: apuesta,
      creadorCartas: [],
      rivalId: null,
      rivalNombre: 'Bot de la Casa',
      rivalCartas: [],
      estado: 'resuelta',
      ladoGanador: res.resultado,
      ganadorId: res.gana ? yo.id : null,
      resultado: { hash: generarHashSalaPvp(`${id}:${res.resultado}`), esBot: true },
      creado: ahora,
      resueltoEn: ahora,
    }
    alResultadoJuego(apuesta, res.premio, 'Coinflip')
    guardarSalaLocal(sala)
    if (backend.modo !== 'local') void casinoCrearSalaPvpRemoto(salaPvpAFila(sala))
    return sala
  }

  // --- Duelo de Cartas en directo ---
  const crearSalaDuelo = async (modo: 'coinflip' | 'guerra', cartasIds: string[]) => {
    if (!yo || cartasIds.length === 0 || !tieneTodasLasCartas(estado.cartas, cartasIds)) return
    const sala: SalaPvpCasino = {
      id: generarIdSala(),
      tipo: modo === 'guerra' ? 'duelo_guerra' : 'duelo_coinflip',
      creadorId: yo.id,
      creadorNombre: yo.nombre,
      creadorLado: 'oro',
      apuestaMc: calcularValorCartas(cartasIds),
      creadorCartas: cartasIds,
      rivalId: null,
      rivalNombre: null,
      rivalCartas: [],
      estado: 'abierta',
      ladoGanador: null,
      ganadorId: null,
      resultado: null,
      creado: new Date().toISOString(),
      resueltoEn: null,
    }
    if (backend.modo !== 'local') {
      const ok = await casinoCrearSalaPvpRemoto(salaPvpAFila(sala))
      if (!ok) {
        avisar('No se pudo crear el duelo PVP (comprueba que la tabla casino_salas_pvp exista en Supabase).')
        return
      }
    }
    actualizar((prev) => ({ ...prev, cartas: restarCartas(prev.cartas, cartasIds) }))
    guardarSalaLocal(sala)
    avisar(`Duelo de cartas publicado (${sala.apuestaMc.toLocaleString('es-ES')} MC).`)
  }

  const calcularResultadoDuelo = (
    tipo: SalaPvpCasino['tipo'],
    salaId: string,
    creadorId: string,
    rivalId: string | null,
    esBot: boolean,
  ): { ladoGanador: LadoMoneda; ganadorId: string | null; resultado: ResultadoSalaPvp } => {
    if (tipo === 'duelo_guerra') {
      const rondas = Array.from({ length: 3 }, () => ({
        creadorCartaId: sortearCartaSobre(SOBRES_CASINO[0]).id,
        rivalCartaId: sortearCartaSobre(SOBRES_CASINO[0]).id,
      }))
      const totalCreador = rondas.reduce((a, r) => a + (CARTAS_CASINO.find((c) => c.id === r.creadorCartaId)?.valorVenta ?? 0), 0)
      const totalRival = rondas.reduce((a, r) => a + (CARTAS_CASINO.find((c) => c.id === r.rivalCartaId)?.valorVenta ?? 0), 0)
      const ganaCreador = totalCreador >= totalRival
      return {
        ladoGanador: ganaCreador ? 'oro' : 'negro',
        ganadorId: ganaCreador ? creadorId : rivalId,
        resultado: {
          hash: generarHashSalaPvp(`${salaId}:guerra:${totalCreador}:${totalRival}`),
          esBot,
          rondas,
          totalCreador,
          totalRival,
        },
      }
    }
    const ladoGanador: LadoMoneda = Math.random() < 0.5 ? 'oro' : 'negro'
    return {
      ladoGanador,
      ganadorId: ladoGanador === 'oro' ? creadorId : rivalId,
      resultado: { hash: generarHashSalaPvp(`${salaId}:cf:${ladoGanador}`), esBot },
    }
  }

  const unirseSalaDuelo = async (sala: SalaPvpCasino, cartasIds: string[]): Promise<SalaPvpCasino | null> => {
    if (!yo || sala.creadorId === yo.id || !tieneTodasLasCartas(estado.cartas, cartasIds)) return null
    const { ladoGanador, ganadorId, resultado } = calcularResultadoDuelo(sala.tipo, sala.id, sala.creadorId, yo.id, false)
    const ahora = new Date().toISOString()

    let resuelta: SalaPvpCasino = {
      ...sala,
      rivalId: yo.id,
      rivalNombre: yo.nombre,
      rivalCartas: cartasIds,
      estado: 'resuelta',
      ladoGanador,
      ganadorId,
      resultado,
      resueltoEn: ahora,
    }

    if (backend.modo !== 'local') {
      const fila = await casinoResolverSalaPvpAtomico(sala.id, {
        rival_id: yo.id,
        rival_nombre: yo.nombre,
        rival_cartas: cartasIds,
        estado: 'resuelta',
        lado_ganador: ladoGanador,
        ganador_id: ganadorId,
        resultado_json: resultado as unknown as Record<string, unknown>,
        resuelto_en: ahora,
      })
      if (!fila) {
        avisar('Ese duelo ya no está disponible.')
        void refrescarSalasPvp()
        return null
      }
      resuelta = filaASalaPvp(fila)
    }

    const todasCartas = [...sala.creadorCartas, ...cartasIds]
    if (ganadorId === yo.id) {
      actualizar((prev) => ({ ...prev, cartas: sumarCartas(restarCartas(prev.cartas, cartasIds), todasCartas) }))
    } else {
      actualizar((prev) => ({ ...prev, cartas: restarCartas(prev.cartas, cartasIds) }))
      await acreditarAlCreador(sala, 0, todasCartas)
    }
    guardarSalaLocal(resuelta)
    return resuelta
  }

  const llamarBotDuelo = async (sala: SalaPvpCasino): Promise<SalaPvpCasino | null> => {
    if (!yo || sala.creadorId !== yo.id) return null
    const boteRival = generarBoteRival(calcularValorCartas(sala.creadorCartas)).map((c) => c.id)
    const { ladoGanador, ganadorId, resultado } = calcularResultadoDuelo(sala.tipo, sala.id, yo.id, null, true)
    const ahora = new Date().toISOString()

    let resuelta: SalaPvpCasino = {
      ...sala,
      rivalId: null,
      rivalNombre: 'Bot de la Casa',
      rivalCartas: boteRival,
      estado: 'resuelta',
      ladoGanador,
      ganadorId,
      resultado,
      resueltoEn: ahora,
    }

    if (backend.modo !== 'local') {
      const fila = await casinoResolverSalaPvpAtomico(sala.id, {
        rival_id: null,
        rival_nombre: 'Bot de la Casa',
        rival_cartas: boteRival,
        estado: 'resuelta',
        lado_ganador: ladoGanador,
        ganador_id: ganadorId,
        resultado_json: resultado as unknown as Record<string, unknown>,
        resuelto_en: ahora,
      })
      if (!fila) {
        avisar('Un jugador ya entró a tu duelo.')
        void refrescarSalasPvp()
        return null
      }
      resuelta = filaASalaPvp(fila)
    }

    if (ganadorId === yo.id) {
      actualizar((prev) => ({ ...prev, cartas: sumarCartas(prev.cartas, [...sala.creadorCartas, ...boteRival]) }))
    }
    guardarSalaLocal(resuelta)
    return resuelta
  }

  const cancelarSalaDuelo = async (sala: SalaPvpCasino) => {
    if (!yo || sala.creadorId !== yo.id) return
    if (backend.modo !== 'local') {
      const fila = await casinoResolverSalaPvpAtomico(sala.id, { estado: 'cancelada' })
      if (!fila) {
        avisar('El duelo ya fue aceptado o cancelado.')
        void refrescarSalasPvp()
        return
      }
    }
    actualizar((prev) => ({ ...prev, cartas: sumarCartas(prev.cartas, sala.creadorCartas) }))
    guardarSalaLocal({ ...sala, estado: 'cancelada' })
    avisar('Duelo cancelado. Cartas devueltas a tu colección.')
  }

  const dueloRapidoBot = (modo: 'coinflip' | 'guerra', cartasIds: string[]): SalaPvpCasino | null => {
    if (!yo || cartasIds.length === 0 || !tieneTodasLasCartas(estado.cartas, cartasIds)) return null
    const id = generarIdSala()
    const tipo = modo === 'guerra' ? 'duelo_guerra' : 'duelo_coinflip'
    const boteRival = generarBoteRival(calcularValorCartas(cartasIds)).map((c) => c.id)
    const { ladoGanador, ganadorId, resultado } = calcularResultadoDuelo(tipo, id, yo.id, null, true)
    const ahora = new Date().toISOString()
    const sala: SalaPvpCasino = {
      id,
      tipo,
      creadorId: yo.id,
      creadorNombre: yo.nombre,
      creadorLado: 'oro',
      apuestaMc: calcularValorCartas(cartasIds),
      creadorCartas: cartasIds,
      rivalId: null,
      rivalNombre: 'Bot de la Casa',
      rivalCartas: boteRival,
      estado: 'resuelta',
      ladoGanador,
      ganadorId,
      resultado,
      creado: ahora,
      resueltoEn: ahora,
    }
    alResolverDuelo(cartasIds, ganadorId === yo.id ? [...cartasIds, ...boteRival] : [])
    guardarSalaLocal(sala)
    if (backend.modo !== 'local') void casinoCrearSalaPvpRemoto(salaPvpAFila(sala))
    return sala
  }

  const refrescarTradeos = async () => {
    const tradeos = await casinoCargarTradeosRemoto()
    if (!tradeos) {
      setOfertasTradeo(cargarOfertasTradeo())
      return
    }
    const remotas = tradeos.map(filaATradeo)
    setOfertasTradeo((prev) => {
      const mapa = new Map<string, OfertaTradeo>()
      for (const o of prev) mapa.set(o.id, o)
      for (const o of remotas) mapa.set(o.id, o)
      const combinadas = Array.from(mapa.values()).sort((a, b) => b.creado.localeCompare(a.creado))
      guardarOfertasTradeo(combinadas)
      return combinadas
    })
    avisar('Ofertas de tradeo actualizadas.')
  }

  const tradeosRecibidosPendientes = useMemo(
    () => (yo ? ofertasTradeo.filter((o) => o.estado === 'pendiente' && o.paraPerfilId === yo.id).length : 0),
    [ofertasTradeo, yo],
  )

  const iconoMiRango = yo?.rango ? rangos[claveValorant(yo.rango)] : undefined

  const salaActiva = useMemo(
    () => (tab === 'lobby' ? null : CATALOGO_SALAS_CASINO.find((s) => s.id === tab) ?? null),
    [tab],
  )

  const cambiarSala = useCallback((nueva: IdSalaCasino) => {
    setTab(nueva)
    setAyudaAbierta(false)
    try {
      sessionStorage.setItem('melo_casino_tab_v1', nueva)
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }, [])

  const alternarFavorito = (id: Exclude<IdSalaCasino, 'lobby'>) => {
    setFavoritos((prev) => {
      const siguientes = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      guardarFavoritosCasino(siguientes)
      return siguientes
    })
  }

  const actualizarA11y = (patch: Partial<PreferenciasA11yCasino>) => {
    setPrefsA11y((prev) => {
      const siguiente = { ...prev, ...patch }
      guardarPreferenciasA11y(siguiente)
      return siguiente
    })
  }

  const moverSalaRelativa = useCallback(
    (delta: -1 | 1) => {
      const idxActual = CATALOGO_SALAS_CASINO.findIndex((s) => s.id === tab)
      const base = idxActual === -1 ? 0 : idxActual
      const destino = CATALOGO_SALAS_CASINO[(base + delta + CATALOGO_SALAS_CASINO.length) % CATALOGO_SALAS_CASINO.length]
      cambiarSala(destino.id)
    },
    [tab, cambiarSala],
  )

  // Atajos de teclado accesibles dentro del Casino (/ buscar, H ayuda, Alt+←/→ cambiar sala)
  useEffect(() => {
    const alTeclaGlobal = (e: KeyboardEvent) => {
      const objetivo = e.target as HTMLElement | null
      const enCampo =
        objetivo instanceof HTMLInputElement ||
        objetivo instanceof HTMLTextAreaElement ||
        objetivo instanceof HTMLSelectElement ||
        objetivo?.isContentEditable
      if (enCampo) return

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        inputBusquedaRef.current?.focus()
        return
      }
      if ((e.key === 'h' || e.key === 'H' || e.key === '?') && !e.ctrlKey && !e.metaKey && !e.altKey && tab !== 'lobby') {
        e.preventDefault()
        setAyudaAbierta((v) => !v)
        return
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault()
        moverSalaRelativa(1)
        return
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault()
        moverSalaRelativa(-1)
      }
    }
    window.addEventListener('keydown', alTeclaGlobal)
    return () => window.removeEventListener('keydown', alTeclaGlobal)
  }, [tab, moverSalaRelativa])

  const clasesA11y = [
    prefsA11y.textoGrande ? 'casino-texto-grande' : '',
    prefsA11y.altoContraste ? 'casino-alto-contraste' : '',
    prefsA11y.sinMovimiento ? 'casino-sin-movimiento' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`grid gap-6 ${clasesA11y}`}>
      {/* Enlace invisible para saltar directamente al juego activo con teclado */}
      <a
        href="#zona-juego-casino"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:border-2 focus:border-oro-brillo focus:bg-fondo focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-oro-brillo"
      >
        Saltar al juego activo
      </a>

      {/* Anuncio para lectores de pantalla al cambiar de sala */}
      <span className="sr-only" aria-live="polite">
        {salaActiva ? `Sala activa: ${salaActiva.titulo}` : 'Vista Galería VIP del Casino'}
      </span>
      <Cabecera titulo="Casino Er Melo">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2.5 border border-oro/50 bg-carta px-4 py-2">
            {iconoMiRango ? (
              <img src={iconoMiRango} alt="" className="size-7 object-contain" />
            ) : (
              <Coins size={20} className="text-oro" aria-hidden />
            )}
            <div>
              <p className="text-xs font-medium text-gris">
                Banca {yo ? `· ${yo.nombre}` : ''}
              </p>
              <p className="font-titulo text-2xl leading-none font-bold text-oro-brillo tabular-nums" aria-live="polite">
                {estado.saldo.toLocaleString('es-ES')} MC
              </p>
            </div>
          </div>
          {esLocal && (
            <button type="button" onClick={recargarLocalInfinito} className="btn-gris" title="Recargar créditos infinitos en modo local">
              <InfinityIcon size={15} aria-hidden />999.999 MC (Local)
            </button>
          )}
          {puedeBonus && (
            <button type="button" onClick={reclamarBonus} className="btn-rojo">
              <Gift size={15} aria-hidden />+{BONUS_DIARIO_CASINO} MC diario
            </button>
          )}
          {recompensasPendientes.length > 0 && tab !== 'ganar' && (
            <button type="button" onClick={() => cambiarSala('ganar')} className="btn border border-verde/70 bg-verde/15 text-verde hover:bg-verde/25">
              <Trophy size={15} aria-hidden />
              +{totalPendientePartidas.toLocaleString('es-ES')} MC por cobrar
            </button>
          )}
          {puedeRescate && (
            <button type="button" onClick={rescatar} className="btn-gris">
              <RotateCcw size={15} aria-hidden />Rescate (+{RESCATE_BANCARROTA_CASINO} MC)
            </button>
          )}
        </div>
      </Cabecera>

      {/* Resumen rápido de patrimonio */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="carta p-4">
          <p className="text-xs font-medium text-gris">Cartas únicas</p>
          <p className="mt-1 font-titulo text-3xl font-bold tabular-nums">
            {misCartas.length} <span className="text-base text-gris">/ {CARTAS_CASINO.length}</span>
          </p>
        </div>
        <div className="carta p-4">
          <p className="text-xs font-medium text-gris">Valor colección</p>
          <p className="mt-1 font-titulo text-3xl font-bold text-oro-brillo tabular-nums">
            {valorColeccion.toLocaleString('es-ES')} MC
          </p>
        </div>
        <div className="carta p-4">
          <p className="text-xs font-medium text-gris">Sobres abiertos</p>
          <p className="mt-1 font-titulo text-3xl font-bold tabular-nums">{estado.sobresAbiertos}</p>
        </div>
        <div className="carta p-4">
          <p className="text-xs font-medium text-gris">Balance juegos</p>
          <p
            className={`mt-1 font-titulo text-3xl font-bold tabular-nums ${
              estado.gananciaNeta > 0 ? 'text-verde' : estado.gananciaNeta < 0 ? 'text-derrota' : 'text-hueso'
            }`}
          >
            {estado.gananciaNeta > 0 ? '+' : ''}
            {estado.gananciaNeta.toLocaleString('es-ES')} MC
          </p>
        </div>
      </div>

      {/* Cinta en vivo de últimos premios conseguidos en la sesión */}
      {hitsSesion.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border border-linea/70 bg-carta px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-1 font-medium text-oro">
            <Flame size={13} aria-hidden />
            Últimos cobros:
          </span>
          {hitsSesion.map((h) => (
            <span
              key={h.id}
              className="inline-flex items-center gap-1.5 border border-verde/45 bg-verde/10 px-2 py-0.5 font-mono text-[11px] font-bold text-verde tabular-nums"
            >
              <span className="text-hueso/85">{h.juego}</span>
              +{h.premio.toLocaleString('es-ES')} MC
            </span>
          ))}
        </div>
      )}

      {/* Navegador completo: todas las salas visibles en todo momento + Favoritos + Accesibilidad */}
      <NavegadorSalasCasino
        tab={tab}
        onCambiarSala={cambiarSala}
        favoritos={favoritos}
        recompensasPendientes={recompensasPendientes.length}
        tradeosPendientes={tradeosRecibidosPendientes}
        misCartasUnicas={misCartas.length}
        prefsA11y={prefsA11y}
        onCambiarA11y={actualizarA11y}
        inputBusquedaRef={inputBusquedaRef}
      />

      {/* Avisos directos de 1 clic si hay recompensas de partidas o tradeos esperando */}
      {tab !== 'lobby' &&
        ((recompensasPendientes.length > 0 && tab !== 'ganar') ||
          (tradeosRecibidosPendientes > 0 && tab !== 'tradeo')) && (
          <div role="status" className="grid gap-2.5 sm:grid-cols-2">
            {recompensasPendientes.length > 0 && tab !== 'ganar' && (
              <button
                type="button"
                onClick={() => cambiarSala('ganar')}
                className="flex items-center justify-between gap-3 border border-verde/65 bg-verde/12 px-4 py-2.5 text-left transition-colors hover:bg-verde/20 focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none"
              >
                <span className="text-xs font-bold text-hueso">
                  <span className="text-verde">●</span> Tienes {recompensasPendientes.length}{' '}
                  {recompensasPendientes.length === 1 ? 'partida' : 'partidas'} por cobrar (+
                  {totalPendientePartidas.toLocaleString('es-ES')} MC)
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-verde">
                  Cobrar <ArrowRight size={14} aria-hidden />
                </span>
              </button>
            )}

            {tradeosRecibidosPendientes > 0 && tab !== 'tradeo' && (
              <button
                type="button"
                onClick={() => cambiarSala('tradeo')}
                className="flex items-center justify-between gap-3 border border-oro-brillo/70 bg-oro/12 px-4 py-2.5 text-left transition-colors hover:bg-oro/22 focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none"
              >
                <span className="text-xs font-bold text-hueso">
                  <span className="text-oro-brillo">●</span> Tienes {tradeosRecibidosPendientes}{' '}
                  {tradeosRecibidosPendientes === 1 ? 'oferta de tradeo' : 'ofertas de tradeo'} pendiente
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-oro-brillo">
                  Revisar <ArrowRight size={14} aria-hidden />
                </span>
              </button>
            )}
          </div>
        )}

      {/* Cabecera contextual + Favorito + Anterior/Siguiente + Guía rápida dentro de cada sala activa */}
      {salaActiva && (
        <div className="grid gap-2.5 border border-oro/30 bg-carta/90 p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center border border-oro/45 bg-oro/12 text-oro-brillo">
                {salaActiva.icono}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-titulo text-2xl leading-none font-bold text-hueso">
                    {salaActiva.titulo}
                  </h2>
                  <span className="border border-oro/30 bg-oro/10 px-2 py-0.5 font-mono text-[10px] font-bold text-oro-brillo">
                    {salaActiva.etiqueta}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-gris">{salaActiva.resumen}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={favoritos.includes(salaActiva.id)}
                onClick={() => alternarFavorito(salaActiva.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 border px-2.5 py-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                  favoritos.includes(salaActiva.id)
                    ? 'border-oro-brillo bg-oro/22 text-oro-brillo'
                    : 'border-linea/70 bg-fondo/80 text-hueso/85 hover:border-oro/50 hover:text-hueso'
                }`}
                title={
                  favoritos.includes(salaActiva.id)
                    ? 'Quitar esta sala de tus favoritos'
                    : 'Fijar esta sala en tu barra de favoritos'
                }
              >
                <Star
                  size={14}
                  aria-hidden
                  className={favoritos.includes(salaActiva.id) ? 'fill-oro-brillo text-oro-brillo' : ''}
                />
                <span className="hidden sm:inline">
                  {favoritos.includes(salaActiva.id) ? 'Favorita' : 'Fijar'}
                </span>
              </button>

              <div className="inline-flex items-center border border-linea/70 bg-fondo/80" role="group" aria-label="Cambiar de sala">
                <button
                  type="button"
                  onClick={() => moverSalaRelativa(-1)}
                  aria-label="Sala anterior (Alt + Flecha izquierda)"
                  title="Sala anterior (Alt + ←)"
                  className="inline-flex min-h-9 items-center justify-center px-2 text-hueso/80 hover:bg-alza hover:text-oro-brillo focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none"
                >
                  <ChevronLeft size={15} aria-hidden />
                </button>
                <span aria-hidden className="h-4 w-px bg-linea/70" />
                <button
                  type="button"
                  onClick={() => moverSalaRelativa(1)}
                  aria-label="Sala siguiente (Alt + Flecha derecha)"
                  title="Sala siguiente (Alt + →)"
                  className="inline-flex min-h-9 items-center justify-center px-2 text-hueso/80 hover:bg-alza hover:text-oro-brillo focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none"
                >
                  <ChevronRight size={15} aria-hidden />
                </button>
              </div>

              <button
                type="button"
                aria-expanded={ayudaAbierta}
                aria-controls="guia-rapida-sala"
                onClick={() => setAyudaAbierta((v) => !v)}
                className={`inline-flex min-h-9 items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-colors focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                  ayudaAbierta
                    ? 'border-oro-brillo bg-oro/22 text-oro-brillo'
                    : 'border-linea/70 bg-fondo/80 text-hueso hover:border-oro/50'
                }`}
              >
                <HelpCircle size={14} className="text-oro-brillo" aria-hidden />
                <span>¿Cómo se juega?</span>
                <ChevronDown
                  size={14}
                  aria-hidden
                  className={`transition-transform ${ayudaAbierta ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          </div>

          {ayudaAbierta && (
            <div id="guia-rapida-sala" className="grid gap-2.5 border-t border-linea/50 pt-3">
              <ol className="grid gap-2 sm:grid-cols-3">
                {salaActiva.pasos.map((paso, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 border border-oro/20 bg-fondo/75 p-3 text-xs leading-relaxed text-hueso/90"
                  >
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-oro font-mono text-[11px] font-black text-fondo">
                      {idx + 1}
                    </span>
                    <span>{paso}</span>
                  </li>
                ))}
              </ol>
              <p className="text-[11px] text-gris">
                Atajos de teclado: <kbd className="border border-linea px-1 py-0.5 font-mono text-hueso">/</kbd> filtrar salas ·{' '}
                <kbd className="border border-linea px-1 py-0.5 font-mono text-hueso">H</kbd> abrir/cerrar esta ayuda ·{' '}
                <kbd className="border border-linea px-1 py-0.5 font-mono text-hueso">Alt + ←/→</kbd> cambiar de sala.
              </p>
            </div>
          )}
        </div>
      )}

      {tab !== 'lobby' && (
        <section
          key={tab}
          id="zona-juego-casino"
          role="tabpanel"
          aria-labelledby={`tab-sala-${tab}`}
          tabIndex={-1}
          className="vista-entrar focus:outline-none"
        >

      {tab === 'sobres' && (
        <SobreCartas saldo={estado.saldo} onAbrirSobre={alAbrirSobre} onVenderCarta={alVenderCarta} />
      )}

      {tab === 'duelo' && (
        <DueloCartas
          yoId={perfilId}
          inventario={estado.cartas}
          salas={salasPvp}
          onCrearSalaDuelo={crearSalaDuelo}
          onUnirseSalaDuelo={unirseSalaDuelo}
          onLlamarBotDuelo={llamarBotDuelo}
          onCancelarSalaDuelo={cancelarSalaDuelo}
          onDueloRapidoBot={dueloRapidoBot}
        />
      )}

      {tab === 'tradeo' && (
        <TradeoCartas
          yo={yo}
          perfiles={db.perfiles}
          inventario={estado.cartas}
          miSaldo={estado.saldo}
          ofertas={ofertasTradeo}
          onGuardarOferta={alGuardarOfertaTradeo}
          onRefrescar={() => void refrescarTradeos()}
          onContratoMejora={alContratoMejora}
          onIntercambioAceptado={alIntercambioAceptado}
        />
      )}

      {tab === 'ruleta' && (
        <JuegoRuleta saldo={estado.saldo} onResultado={(a, p) => alResultadoJuego(a, p, 'Ruleta')} />
      )}

      {tab === 'coinflip' && (
        <JuegoCoinflip
          saldo={estado.saldo}
          yoId={perfilId}
          yoNombre={yo?.nombre ?? 'Invitado'}
          salas={salasPvp}
          onCrearSala={crearSalaCoinflip}
          onUnirseSala={unirseSalaCoinflip}
          onLlamarBot={llamarBotCoinflip}
          onCancelarSala={cancelarSalaCoinflip}
          onJugarVsBot={jugarCoinflipRapidoBot}
        />
      )}

      {tab === 'crash' && (
        <JuegoCrash
          saldo={estado.saldo}
          onCobrarApuesta={alCobrarBlackjack}
          onPremio={(p) => alPremioBlackjack(p, 'Crash')}
        />
      )}

      {tab === 'slots' && (
        <JuegoSlots saldo={estado.saldo} onResultado={(a, p) => alResultadoJuego(a, p, 'Slots')} />
      )}

      {tab === 'minas' && (
        <JuegoMinas
          saldo={estado.saldo}
          onCobrarApuesta={alCobrarBlackjack}
          onPremio={(p) => alPremioBlackjack(p, 'Minas')}
        />
      )}

      {tab === 'plinko' && (
        <JuegoPlinko
          saldo={estado.saldo}
          onCobrarApuesta={alCobrarBlackjack}
          onPremio={(p) => alPremioBlackjack(p, 'Plinko')}
        />
      )}

      {tab === 'torre' && (
        <JuegoTorre
          saldo={estado.saldo}
          onCobrarApuesta={alCobrarBlackjack}
          onPremio={(p) => alPremioBlackjack(p, 'Torre')}
        />
      )}

      {tab === 'dados' && (
        <JuegoDados saldo={estado.saldo} onResultado={(a, p) => alResultadoJuego(a, p, 'Dados')} />
      )}

      {tab === 'hilo' && (
        <JuegoHiLo
          saldo={estado.saldo}
          onCobrarApuesta={alCobrarBlackjack}
          onPremio={(p) => alPremioBlackjack(p, 'Hi-Lo')}
        />
      )}

      {tab === 'ranking' && (
        <RankingCasino perfiles={db.perfiles} yoId={yo?.id} miEstado={estado} estadosEquipo={estadosEquipo} />
      )}

      {tab === 'blackjack' && (
        <JuegoBlackjack
          saldo={estado.saldo}
          onCobrarApuesta={alCobrarBlackjack}
          onPremio={(p) => alPremioBlackjack(p, 'Blackjack')}
        />
      )}

      {tab === 'ganar' && (
        <div className="grid gap-6">
          {/* Partidas importadas pendientes de cobrar */}
          <div className="carta grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-titulo text-2xl font-bold text-oro-brillo">
                  Recompensas por partidas importadas
                </h3>
                <p className="text-xs text-gris">
                  Cada partida que importas en el club genera Melocoins automáticamente según tu rendimiento.
                </p>
              </div>
              {recompensasPendientes.length > 0 && (
                <button type="button" disabled={!remotoListo} onClick={cobrarTodasPartidas} className="btn-rojo">
                  <Trophy size={15} aria-hidden />
                  Cobrar todas (+{totalPendientePartidas.toLocaleString('es-ES')} MC)
                </button>
              )}
            </div>

            {recompensasPendientes.length === 0 ? (
              <p className="border border-linea/50 bg-fondo/60 p-4 text-sm text-gris">
                No tienes partidas pendientes de cobrar. Importa nuevas partidas en <b>Partidas</b> y vuelve aquí para reclamar tus Melocoins.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {recompensasPendientes.map((item) => (
                  <div
                    key={item.partidaId}
                    className="flex flex-wrap items-center justify-between gap-3 border border-linea/60 bg-fondo/75 p-3.5"
                  >
                    <div className="grid gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-bold uppercase ${
                            item.ganada ? 'text-verde' : 'text-derrota'
                          }`}
                        >
                          {item.marcador}
                        </span>
                        <span className="font-semibold text-hueso">vs {item.rival}</span>
                        <span className="text-xs text-gris">{item.fecha}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {item.motivos.map((m, i) => (
                          <span key={i} className="border border-oro/30 bg-oro/8 px-2 py-0.5 text-[11px] text-oro-brillo">
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button type="button" disabled={!remotoListo} onClick={() => cobrarPartida(item)} className="btn-rojo btn-sm">
                      Cobrar +{item.total} MC
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bonus de entrenamiento y criterios */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="carta grid content-between gap-4">
              <div>
                <h3 className="font-titulo text-2xl font-bold">Bonus semanal de entrenamiento</h3>
                <p className="mt-1 text-xs text-gris">
                  Si registras puntuación en la semana de Aim o completas un objetivo personal, desbloqueas +250 MC extra cada semana.
                </p>
              </div>
              <button
                type="button"
                disabled={!puedeBonusEntreno}
                onClick={cobrarBonusEntreno}
                className="btn-rojo w-fit"
              >
                {puedeBonusEntreno
                  ? 'Reclamar +250 MC'
                  : estado.bonusEntrenoSemana === semanaActual
                    ? 'Ya cobrado esta semana'
                    : 'Juega Aim o cumple un objetivo'}
              </button>
            </div>

            <div className="carta grid gap-2 text-xs text-gris">
              <h3 className="font-titulo text-2xl font-bold text-hueso">Baremo por partida</h3>
              <ul className="grid gap-1">
                <li>• Base por jugar: <b className="text-hueso">+60 MC</b> · Victoria: <b className="text-verde">+110 MC</b> · En OT: <b className="text-oro-brillo">+45 MC</b></li>
                <li>• K/D ≥ 1.2: <b className="text-oro">+45 MC</b> · K/D ≥ 1.6: <b className="text-oro-brillo">+85 MC</b></li>
                <li>• 20+ Kills: <b className="text-oro">+40 MC</b> · 30+ Kills: <b className="text-oro-brillo">+80 MC</b> · ≥ 8 Asistencias: <b className="text-oro">+30 MC</b></li>
                <li>• ACS &gt; 150: <b className="text-oro">+1 MC por cada 4 pts</b> (máx. +80 MC)</li>
                <li>• ADR ≥ 150: <b className="text-oro">+35 MC</b> · ≥ 185: <b className="text-oro-brillo">+60 MC</b></li>
                <li>• Headshot ≥ 25%: <b className="text-oro">+35 MC</b> · ≥ 35%: <b className="text-oro-brillo">+60 MC</b></li>
                <li>• KAST ≥ 75%: <b className="text-oro">+40 MC</b> · ≥ 3 First Kills: <b className="text-oro">+35 MC</b> · MVP: <b className="text-oro-brillo">+85 MC</b></li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === 'coleccion' && (
        <ColeccionCartas
          yo={yo}
          perfiles={db.perfiles}
          miInventario={estado.cartas}
          miDestacadaId={estado.cartaDestacadaId}
          estadosEquipo={estadosEquipo}
          onIrSobres={() => cambiarSala('sobres')}
          onDestacar={(cartaId) =>
            actualizar((prev) => ({
              ...prev,
              cartaDestacadaId: prev.cartaDestacadaId === cartaId ? null : cartaId,
            }))
          }
          onVender={alVenderCarta}
        />
      )}
        </section>
      )}
    </div>
  )
}
