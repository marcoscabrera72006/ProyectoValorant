import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeftRight,
  ArrowUpDown,
  Bomb,
  Building2,
  CircleDot,
  Coins,
  Crown,
  Dices,
  Flame,
  FolderKanban,
  Gift,
  Infinity as InfinityIcon,
  Layers,
  PackageOpen,
  Percent,
  RotateCcw,
  Sparkles,
  Swords,
  TrendingUp,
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
import { RankingCasino } from '../components/casino/RankingCasino'
import { SobreCartas } from '../components/casino/SobreCartas'
import { TradeoCartas } from '../components/casino/TradeoCartas'
import { Cabecera } from '../components/ui'
import { CARTAS_CASINO, ORDEN_RAREZAS, type CartaColeccionable, type TipoSobre } from '../data/cartasCasino'
import {
  BONUS_DIARIO_CASINO,
  calcularRecompensaPartida,
  cargarEstadoCasino,
  cargarOfertasTradeo,
  clavesCobroPartida,
  guardarEstadoCasino,
  guardarOfertasTradeo,
  partidaElegibleRecompensa,
  partidaYaCobrada,
  RESCATE_BANCARROTA_CASINO,
  type DesgloseRecompensaPartida,
  type EstadoCasinoJugador,
  type OfertaTradeo,
} from '../lib/casino'
import { useStore } from '../lib/store'
import {
  backend,
  casinoCargarPerfilesRemoto,
  casinoCargarTradeosRemoto,
  casinoGuardarPerfilRemoto,
  casinoGuardarTradeoRemoto,
  type FilaCasinoPerfil,
  type FilaCasinoTradeo,
} from '../lib/supabase'
import { hoy, lunesDe } from '../lib/util'
import { claveValorant, useValorantMedia } from '../lib/valorantApi'

type PestanaCasino =
  | 'sobres'
  | 'duelo'
  | 'tradeo'
  | 'ruleta'
  | 'coinflip'
  | 'crash'
  | 'slots'
  | 'blackjack'
  | 'minas'
  | 'plinko'
  | 'torre'
  | 'dados'
  | 'hilo'
  | 'ganar'
  | 'ranking'
  | 'coleccion'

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

export default function Casino() {
  const { db, yo, avisar } = useStore()
  const { rangos } = useValorantMedia()
  const perfilId = yo?.id ?? 'invitado'
  const [tab, setTab] = useState<PestanaCasino>('slots')
  const [estado, setEstado] = useState<EstadoCasinoJugador>(() => cargarEstadoCasino(perfilId))
  const [estadosEquipo, setEstadosEquipo] = useState<Record<string, EstadoCasinoJugador>>({})
  const [ofertasTradeo, setOfertasTradeo] = useState<OfertaTradeo[]>(() => cargarOfertasTradeo())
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

  const gruposSalas: {
    grupo: string
    items: { id: PestanaCasino; etiqueta: string; icono: ReactNode; badge?: string; nuevo?: boolean }[]
  }[] = [
    {
      grupo: 'Salas de Juego',
      items: [
        { id: 'slots', etiqueta: 'Slots 5×3', icono: <Sparkles size={14} aria-hidden /> },
        { id: 'blackjack', etiqueta: 'Blackjack', icono: <Layers size={14} aria-hidden /> },
        { id: 'ruleta', etiqueta: 'Ruleta', icono: <CircleDot size={14} aria-hidden /> },
        { id: 'minas', etiqueta: 'Minas 5×5', icono: <Bomb size={14} aria-hidden /> },
        { id: 'plinko', etiqueta: 'Plinko', icono: <Dices size={14} aria-hidden /> },
        { id: 'torre', etiqueta: 'Torre', icono: <Building2 size={14} aria-hidden />, nuevo: true },
        { id: 'dados', etiqueta: 'Dados', icono: <Percent size={14} aria-hidden />, nuevo: true },
        { id: 'hilo', etiqueta: 'Hi-Lo', icono: <ArrowUpDown size={14} aria-hidden />, nuevo: true },
        { id: 'crash', etiqueta: 'Crash', icono: <TrendingUp size={14} aria-hidden /> },
        { id: 'coinflip', etiqueta: 'Coinflip', icono: <Coins size={14} aria-hidden /> },
      ],
    },
    {
      grupo: 'Cartas y Mercado',
      items: [
        { id: 'sobres', etiqueta: 'Sobres', icono: <PackageOpen size={14} aria-hidden /> },
        { id: 'coleccion', etiqueta: 'Colección', icono: <FolderKanban size={14} aria-hidden />, badge: `${misCartas.length}` },
        { id: 'duelo', etiqueta: 'Duelo Cartas', icono: <Swords size={14} aria-hidden /> },
        {
          id: 'tradeo',
          etiqueta: 'Forja y Tradeo',
          icono: <ArrowLeftRight size={14} aria-hidden />,
          ...(tradeosRecibidosPendientes > 0 ? { badge: `${tradeosRecibidosPendientes}` } : {}),
        },
      ],
    },
    {
      grupo: 'Banca y Club',
      items: [
        {
          id: 'ganar',
          etiqueta: 'Ganar MC',
          icono: <Gift size={14} aria-hidden />,
          ...(recompensasPendientes.length > 0 ? { badge: `${recompensasPendientes.length}` } : {}),
        },
        { id: 'ranking', etiqueta: 'Ranking VIP', icono: <Crown size={14} aria-hidden /> },
      ],
    },
  ]

  return (
    <div className="grid gap-6">
      <Cabecera
        titulo="Casino VIP Er Melo"
        texto="Salas sincronizadas del club con Melocoins (MC), cartas coleccionables de Valorant y juegos con retorno equilibrado."
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2.5 border-2 border-oro/65 bg-oro/12 px-4 py-2 shadow-[0_0_24px_rgba(242,193,78,0.15)]">
            {iconoMiRango ? (
              <img src={iconoMiRango} alt="" className="size-7 object-contain" />
            ) : (
              <Coins size={20} className="text-oro-brillo" aria-hidden />
            )}
            <div>
              <p className="text-[10px] font-semibold tracking-widest text-oro/85 uppercase">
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
            <button type="button" onClick={() => setTab('ganar')} className="btn border border-verde/70 bg-verde/15 text-verde hover:bg-verde/25">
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
        <div className="carta border-oro/25 p-3.5">
          <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Cartas únicas</p>
          <p className="mt-1 font-titulo text-3xl font-bold tabular-nums">
            {misCartas.length} <span className="text-base text-gris">/ {CARTAS_CASINO.length}</span>
          </p>
        </div>
        <div className="carta border-oro/25 p-3.5">
          <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Valor colección</p>
          <p className="mt-1 font-titulo text-3xl font-bold text-oro-brillo tabular-nums">
            {valorColeccion.toLocaleString('es-ES')} MC
          </p>
        </div>
        <div className="carta border-oro/25 p-3.5">
          <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Sobres abiertos</p>
          <p className="mt-1 font-titulo text-3xl font-bold tabular-nums">{estado.sobresAbiertos}</p>
        </div>
        <div className="carta border-oro/25 p-3.5">
          <p className="text-[11px] font-semibold tracking-wider text-gris uppercase">Balance juegos</p>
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
        <div className="flex flex-wrap items-center gap-2 border border-oro/25 bg-fondo/80 px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-1 font-bold tracking-wider text-oro-brillo uppercase">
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

      {/* Navegador VIP accesible agrupado por salas */}
      <nav
        aria-label="Salas del Casino Er Melo"
        className="grid gap-3 border border-oro/30 bg-[radial-gradient(ellipse_at_top,#1c1812_0%,#0f0f13_100%)] p-3.5 sm:p-4"
      >
        <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr_auto]">
          {gruposSalas.map((g) => (
            <div key={g.grupo} className="grid content-start gap-1.5">
              <span className="text-[10px] font-bold tracking-[0.2em] text-oro/75 uppercase">
                {g.grupo}
              </span>
              <div role="tablist" aria-label={g.grupo} className="flex flex-wrap gap-1.5">
                {g.items.map((item) => {
                  const activa = tab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={activa}
                      onClick={() => setTab(item.id)}
                      className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                        activa
                          ? 'border-oro-brillo bg-oro/22 text-oro-brillo shadow-[0_0_16px_rgba(246,209,106,0.22)]'
                          : 'border-linea/60 bg-fondo/80 text-hueso/80 hover:border-oro/45 hover:text-hueso'
                      }`}
                    >
                      {item.icono}
                      <span>{item.etiqueta}</span>
                      {item.nuevo && (
                        <span className="rounded-xs bg-oro-brillo px-1 py-px text-[9px] font-black text-fondo uppercase">
                          NUEVO
                        </span>
                      )}
                      {item.badge && (
                        <span
                          className={`rounded-full px-1.5 py-px text-[10px] font-extrabold tabular-nums ${
                            item.id === 'ganar' || item.id === 'tradeo'
                              ? 'bg-verde text-fondo'
                              : 'bg-alza text-oro-brillo'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {tab === 'sobres' && (
        <SobreCartas saldo={estado.saldo} onAbrirSobre={alAbrirSobre} onVenderCarta={alVenderCarta} />
      )}

      {tab === 'duelo' && (
        <DueloCartas inventario={estado.cartas} onResolverDuelo={alResolverDuelo} />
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
        <JuegoCoinflip saldo={estado.saldo} onResultado={(a, p) => alResultadoJuego(a, p, 'Coinflip')} />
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
          onIrSobres={() => setTab('sobres')}
          onDestacar={(cartaId) =>
            actualizar((prev) => ({
              ...prev,
              cartaDestacadaId: prev.cartaDestacadaId === cartaId ? null : cartaId,
            }))
          }
          onVender={alVenderCarta}
        />
      )}
    </div>
  )
}
