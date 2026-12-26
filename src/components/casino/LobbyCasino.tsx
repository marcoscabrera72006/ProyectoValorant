import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Bomb,
  Building2,
  CircleDot,
  Coins,
  Crown,
  Dices,
  FolderKanban,
  Gift,
  Layers,
  PackageOpen,
  Percent,
  Search,
  Sparkles,
  Swords,
  TrendingUp,
} from 'lucide-react'
import { useArmasValorant, useValorantMedia } from '../../lib/valorantApi'

export type IdSalaCasino =
  | 'lobby'
  | 'slots'
  | 'blackjack'
  | 'ruleta'
  | 'minas'
  | 'plinko'
  | 'torre'
  | 'dados'
  | 'hilo'
  | 'crash'
  | 'coinflip'
  | 'sobres'
  | 'coleccion'
  | 'duelo'
  | 'tradeo'
  | 'ganar'
  | 'ranking'

export type CategoriaSala = 'juegos' | 'cartas' | 'club'

export interface InfoSalaCasino {
  id: Exclude<IdSalaCasino, 'lobby'>
  titulo: string
  subtitulo: string
  etiqueta: string
  categoria: CategoriaSala
  resumen: string
  pasos: [string, string, string]
  agenteFondo?: string
  mapaFondo?: string
  armaIcono?: string
  acento: string
  destacado?: 'NUEVO' | 'POPULAR' | 'VIP'
  icono: ReactNode
}

export const CATALOGO_SALAS_CASINO: readonly InfoSalaCasino[] = [
  {
    id: 'slots',
    titulo: 'Slots 5×3 · Lince',
    subtitulo: 'Tragaperras con Bono',
    etiqueta: 'Bono 8–12 Gratis',
    categoria: 'juegos',
    resumen: '5 líneas activas con comodín WILD y 3+ Linces Scatter que activan tiradas gratis con multiplicador.',
    pasos: [
      'Elige tu apuesta o activa Auto-Giro (10, 25, 50 o ∞).',
      'Junta 3 o más agentes iguales desde el primer rodillo en cualquiera de las 5 líneas.',
      'Con 3+ Linces Scatter entras al Bono Gratis con multiplicador creciente hasta x10.',
    ],
    agenteFondo: 'jett',
    armaIcono: 'vandal',
    acento: 'from-amber-500/22 via-amber-950/35 to-fondo',
    destacado: 'POPULAR',
    icono: <Sparkles size={16} aria-hidden />,
  },
  {
    id: 'blackjack',
    titulo: 'Blackjack VIP',
    subtitulo: 'Mesa Clásica 3:2',
    etiqueta: 'BJ paga 3 a 2',
    categoria: 'juegos',
    resumen: 'Suma 21 sin pasarte contra el crupier. Incluye Doblar apuesta y Dividir parejas (Split).',
    pasos: [
      'Elige una ficha y pulsa Repartir mano para recibir 2 cartas.',
      'Pide carta para acercarte a 21, Dobla con 2 cartas o Divide si tienes pareja.',
      'Plántate cuando quieras: el crupier voltea su carta oculta y pide hasta llegar a 17.',
    ],
    agenteFondo: 'chamber',
    acento: 'from-emerald-500/18 via-stone-900/50 to-fondo',
    destacado: 'VIP',
    icono: <Layers size={16} aria-hidden />,
  },
  {
    id: 'ruleta',
    titulo: 'Ruleta Europea',
    subtitulo: 'Tapete + Circuito',
    etiqueta: 'Pleno x36',
    categoria: 'juegos',
    resumen: 'Pinta fichas en plenos, caballos, cuadros o sectores de rueda europea con un solo cero.',
    pasos: [
      'Selecciona el valor de tu ficha y haz clic o arrastra por el tapete o el circuito ovalado.',
      'Usa clic derecho (o el botón Borrar ficha) para quitar fichas individuales, o Repetir anterior.',
      'Pulsa Girar ruleta arriba del todo (activa Turbo si quieres giros rápidos de 1,5 s).',
    ],
    mapaFondo: 'sunset',
    acento: 'from-rose-500/18 via-stone-900/50 to-fondo',
    destacado: 'POPULAR',
    icono: <CircleDot size={16} aria-hidden />,
  },
  {
    id: 'minas',
    titulo: 'Minas de Radianita',
    subtitulo: 'Tablero Táctico 5×5',
    etiqueta: 'RTP 97%',
    categoria: 'juegos',
    resumen: 'Destapa cristales y agentes sin pisar las Spikes ocultas. Retírate y cobra tras cualquier acierto.',
    pasos: [
      'Ajusta tu apuesta y cuántas Spikes esconder en el tablero (de 1 a 24).',
      'Haz clic en las losas (o usa Abrir al azar): cada acierto eleva el multiplicador.',
      'Pulsa COBRAR en cualquier momento antes de topar con una Spike.',
    ],
    agenteFondo: 'killjoy',
    armaIcono: 'operator',
    acento: 'from-teal-500/20 via-slate-900/55 to-fondo',
    destacado: 'NUEVO',
    icono: <Bomb size={16} aria-hidden />,
  },
  {
    id: 'plinko',
    titulo: 'Plinko Radianita',
    subtitulo: 'Pirámide Multi-Orbe',
    etiqueta: 'Hasta x420',
    categoria: 'juegos',
    resumen: 'Suelta varios orbes a la vez por 8, 12 o 16 filas de clavijas con 3 niveles de riesgo.',
    pasos: [
      'Elige el Riesgo (Bajo, Medio o Alto) y el número de Filas (8, 12 o 16).',
      'Pulsa Lanzar Orbe tantas veces seguidas como quieras o activa Auto-Lanzamiento.',
      'Cuanto más hacia los extremos aterrice el orbe, mayor es el multiplicador.',
    ],
    mapaFondo: 'lotus',
    acento: 'from-orange-500/20 via-stone-900/55 to-fondo',
    destacado: 'NUEVO',
    icono: <Dices size={16} aria-hidden />,
  },
  {
    id: 'torre',
    titulo: 'Torre Radianita',
    subtitulo: 'Escalada de 9 Pisos',
    etiqueta: 'Hasta x19.100',
    categoria: 'juegos',
    resumen: 'Elige la puerta segura planta a planta desde la base hasta el piso 9 en 4 dificultades.',
    pasos: [
      'Elige dificultad: Fácil (3/4 seguras), Media (2/3), Difícil (1/2) o Extrema (1/3).',
      'Sube piso a piso pulsando una puerta iluminada o el botón Elegir al azar.',
      'Asegura tu botín pulsando COBRAR en cualquier planta o llega hasta la cima.',
    ],
    mapaFondo: 'abyss',
    agenteFondo: 'cypher',
    acento: 'from-cyan-500/18 via-slate-900/55 to-fondo',
    destacado: 'NUEVO',
    icono: <Building2 size={16} aria-hidden />,
  },
  {
    id: 'dados',
    titulo: 'Dados Tácticos',
    subtitulo: 'Over / Under 0–100',
    etiqueta: 'x1.02 – x48.5',
    categoria: 'juegos',
    resumen: 'Ajusta la barra exactamente a la probabilidad que quieras y rueda por encima o por debajo.',
    pasos: [
      'Desliza la barra verde/roja o elige un preset rápido (75%, 50/50, x4 o Sniper x19).',
      'Pulsa la tarjeta central si quieres invertir entre Rodar Encima y Rodar Debajo.',
      'Tira una vez o activa Auto-Tirada para rachas rápidas.',
    ],
    armaIcono: 'phantom',
    agenteFondo: 'sova',
    acento: 'from-emerald-500/20 via-zinc-900/55 to-fondo',
    destacado: 'NUEVO',
    icono: <Percent size={16} aria-hidden />,
  },
  {
    id: 'hilo',
    titulo: 'Hi-Lo Encadenado',
    subtitulo: 'Carta Alta o Baja',
    etiqueta: '3 Saltos Skip',
    categoria: 'juegos',
    resumen: 'Adivina si la siguiente carta será mayor o menor, salta las difíciles y acumula multiplicador.',
    pasos: [
      'Mira la carta central (A vale 1, K vale 13) y revisa cuánto paga Mayor vs Menor.',
      'Si la carta es incómoda (como un 7), usa Saltar carta (hasta 3 veces por ronda).',
      'Encadena tantos aciertos como quieras y pulsa COBRAR para llevarte el bote.',
    ],
    agenteFondo: 'reyna',
    acento: 'from-fuchsia-500/20 via-zinc-900/55 to-fondo',
    destacado: 'NUEVO',
    icono: <ArrowUpDown size={16} aria-hidden />,
  },
  {
    id: 'crash',
    titulo: 'Crash · Radiante',
    subtitulo: 'Curva Exponencial',
    etiqueta: 'Hasta x50',
    categoria: 'juegos',
    resumen: 'Asciende desde Hierro hasta Radiante mientras sube la curva y salta antes de que explote.',
    pasos: [
      'Fija tu apuesta y, si quieres, un multiplicador de Auto-retiro (ej. 2.0x).',
      'Observa subir el multiplicador y tu escalón de rango oficial de Valorant.',
      'Pulsa RETIRAR (o la barra espaciadora) antes de que detone la curva.',
    ],
    agenteFondo: 'raze',
    acento: 'from-amber-400/20 via-zinc-900/55 to-fondo',
    icono: <TrendingUp size={16} aria-hidden />,
  },
  {
    id: 'coinflip',
    titulo: 'Coinflip 50/50',
    subtitulo: 'Lince Oro vs Obsidiana',
    etiqueta: 'Pago x2.00',
    categoria: 'juegos',
    resumen: 'Cara o cruz puro al 50 % con moneda metálica 3D de doble cara y racha de aciertos.',
    pasos: [
      'Elige tu facción: Lince Oro (Chamber) u Obsidiana (Omen).',
      'Selecciona tu ficha o usa ½, 2× o MAX.',
      'Lanza la moneda al aire para doblar tus Melocoins al instante.',
    ],
    agenteFondo: 'omen',
    armaIcono: 'sheriff',
    acento: 'from-indigo-500/20 via-zinc-900/55 to-fondo',
    icono: <Coins size={16} aria-hidden />,
  },
  {
    id: 'sobres',
    titulo: 'Sobres de Cartas',
    subtitulo: '3 Colecciones + Reliquias',
    etiqueta: '51 Cartas',
    categoria: 'cartas',
    resumen: 'Abre sobres de Agentes, Mapas y Tarjetas VCT estilo CS2 buscando las 3 Reliquias ★.',
    pasos: [
      'Elige entre las 3 colecciones (Agentes, Mapas o VCT Oficiales).',
      'Activa Turbo si quieres aperturas rápidas de 1,2 segundos.',
      'Guarda las cartas en tu inventario o vende al instante las repetidas por MC.',
    ],
    mapaFondo: 'haven',
    acento: 'from-oro/25 via-stone-900/55 to-fondo',
    destacado: 'POPULAR',
    icono: <PackageOpen size={16} aria-hidden />,
  },
  {
    id: 'coleccion',
    titulo: 'Colección del Club',
    subtitulo: 'Álbum e Inventarios',
    etiqueta: 'Ver equipo',
    categoria: 'cartas',
    resumen: 'Filtra tus cartas por colección o rareza, destaca tu favorita y explora las de tus compañeros.',
    pasos: [
      'Usa el selector superior para ver tu colección o la de cualquier compañero del equipo.',
      'Filtra por colección (Reliquias, Agentes, Mapas, VCT), rareza o activa Ver faltantes.',
      'Marca tu carta favorita con ★ Destacar o vende copias repetidas.',
    ],
    agenteFondo: 'clove',
    acento: 'from-purple-500/18 via-zinc-900/55 to-fondo',
    icono: <FolderKanban size={16} aria-hidden />,
  },
  {
    id: 'duelo',
    titulo: 'Duelo de Cartas',
    subtitulo: 'Coinflip y Guerra CS2',
    etiqueta: 'Apuesta cartas',
    categoria: 'cartas',
    resumen: 'Juégate tus cartas repetidas al 50/50 o en una Guerra de 3 rondas para ganar cartas nuevas.',
    pasos: [
      'Elige Coinflip (50/50) o Guerra de Cartas (3 rondas estilo Case Battle).',
      'Pulsa sobre tus cartas de abajo para añadirlas a Tu Bote (el rival iguala el valor).',
      'Lanza el duelo: si ganas, te quedas tus cartas más todo el bote del rival.',
    ],
    agenteFondo: 'iso',
    acento: 'from-rose-500/20 via-zinc-900/55 to-fondo',
    icono: <Swords size={16} aria-hidden />,
  },
  {
    id: 'tradeo',
    titulo: 'Forja y Tradeos',
    subtitulo: 'Trade-Up 3→1 y P2P',
    etiqueta: 'Cartas o MC',
    categoria: 'cartas',
    resumen: 'Funde 3 cartas iguales en 1 de rareza superior o intercambia cartas y monedas con el equipo.',
    pasos: [
      'En la Forja, elige una rareza de la que tengas 3+ copias y fúndelas en 1 superior garantizada.',
      'En Intercambio, elige un compañero, qué carta ofreces y si pides otra carta o Melocoins.',
      'El intercambio solo se ejecuta cuando tu compañero pulsa Aceptar.',
    ],
    agenteFondo: 'gekko',
    acento: 'from-amber-500/20 via-zinc-900/55 to-fondo',
    icono: <ArrowLeftRight size={16} aria-hidden />,
  },
  {
    id: 'ganar',
    titulo: 'Ganar Melocoins',
    subtitulo: 'Recompensas Valorant',
    etiqueta: 'Por partida',
    categoria: 'club',
    resumen: 'Cobra Melocoins por cada partida real importada según tu K/D, ACS, ADR, HS%, KAST y MVP.',
    pasos: [
      'Importa tus partidas oficiales de Valorant en la pestaña Partidas de la web.',
      'Entra aquí y pulsa Cobrar todas para recibir tus MC según tus estadísticas reales.',
      'Completa también Aim u Objetivos cada semana para reclamar +250 MC extra.',
    ],
    mapaFondo: 'bind',
    acento: 'from-emerald-500/22 via-zinc-900/55 to-fondo',
    icono: <Gift size={16} aria-hidden />,
  },
  {
    id: 'ranking',
    titulo: 'Ranking VIP',
    subtitulo: 'Patrimonio del Equipo',
    etiqueta: 'Saldo + Cartas',
    categoria: 'club',
    resumen: 'Clasificación en tiempo real de los miembros de Er Melo por liquidez, colección y Reliquias ★.',
    pasos: [
      'El patrimonio suma tu saldo actual de MC más el valor de todas tus cartas.',
      'Las Reliquias ★ desempatan y lucen en el podio dorado del club.',
      'Se sincroniza automáticamente con Supabase entre todos los jugadores.',
    ],
    agenteFondo: 'vyse',
    acento: 'from-oro/25 via-zinc-900/55 to-fondo',
    icono: <Crown size={16} aria-hidden />,
  },
]

export function LobbyCasino({
  onEntrarSala,
  pendientesCobro,
  totalPendienteMc,
  tradeosPendientes,
  misCartasUnicas,
  totalCartasCatalogo,
}: {
  onEntrarSala: (id: Exclude<IdSalaCasino, 'lobby'>) => void
  pendientesCobro: number
  totalPendienteMc: number
  tradeosPendientes: number
  misCartasUnicas: number
  totalCartasCatalogo: number
}) {
  const { agentes, mapas } = useValorantMedia()
  const armas = useArmasValorant()
  const [filtroCat, setFiltroCat] = useState<'todas' | CategoriaSala>('todas')
  const [busqueda, setBusqueda] = useState('')

  const q = busqueda.trim().toLowerCase()

  const salasVisibles = useMemo(() => {
    return CATALOGO_SALAS_CASINO.filter((s) => {
      if (filtroCat !== 'todas' && s.categoria !== filtroCat) return false
      if (
        q &&
        !s.titulo.toLowerCase().includes(q) &&
        !s.subtitulo.toLowerCase().includes(q) &&
        !s.resumen.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [filtroCat, q])

  const categorias: { id: 'todas' | CategoriaSala; nombre: string; cuenta: number }[] = [
    { id: 'todas', nombre: 'Todas las salas', cuenta: CATALOGO_SALAS_CASINO.length },
    { id: 'juegos', nombre: 'Juegos de Azar', cuenta: CATALOGO_SALAS_CASINO.filter((s) => s.categoria === 'juegos').length },
    { id: 'cartas', nombre: 'Cartas y Mercado', cuenta: CATALOGO_SALAS_CASINO.filter((s) => s.categoria === 'cartas').length },
    { id: 'club', nombre: 'Banca y Ranking', cuenta: CATALOGO_SALAS_CASINO.filter((s) => s.categoria === 'club').length },
  ]

  return (
    <div className="grid gap-5">
      {/* Avisos accionables de 1 clic si el jugador tiene recompensas o tradeos esperando */}
      {(pendientesCobro > 0 || tradeosPendientes > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {pendientesCobro > 0 && (
            <button
              type="button"
              onClick={() => onEntrarSala('ganar')}
              className="flex items-center justify-between gap-3 border-2 border-verde/65 bg-verde/12 p-4 text-left transition-all hover:bg-verde/20 focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none"
            >
              <div>
                <p className="text-[11px] font-extrabold tracking-widest text-verde uppercase">
                  Recompensas listas para cobrar
                </p>
                <p className="mt-0.5 font-titulo text-2xl font-bold text-hueso">
                  Tienes {pendientesCobro} {pendientesCobro === 1 ? 'partida' : 'partidas'} (+
                  {totalPendienteMc.toLocaleString('es-ES')} MC)
                </p>
              </div>
              <ArrowRight size={20} className="shrink-0 text-verde" aria-hidden />
            </button>
          )}

          {tradeosPendientes > 0 && (
            <button
              type="button"
              onClick={() => onEntrarSala('tradeo')}
              className="flex items-center justify-between gap-3 border-2 border-oro-brillo bg-oro/15 p-4 text-left transition-all hover:bg-oro/25 focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none"
            >
              <div>
                <p className="text-[11px] font-extrabold tracking-widest text-oro-brillo uppercase">
                  Intercambio pendiente
                </p>
                <p className="mt-0.5 font-titulo text-2xl font-bold text-hueso">
                  Tienes {tradeosPendientes} {tradeosPendientes === 1 ? 'oferta recibida' : 'ofertas recibidas'}
                </p>
              </div>
              <ArrowRight size={20} className="shrink-0 text-oro-brillo" aria-hidden />
            </button>
          )}
        </div>
      )}

      {/* Barra de filtros por categoría + buscador accesible */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-oro/25 bg-fondo/75 p-3">
        <div role="tablist" aria-label="Filtrar salas por categoría" className="flex flex-wrap gap-1.5">
          {categorias.map((c) => {
            const activa = filtroCat === c.id
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => setFiltroCat(c.id)}
                className={`inline-flex min-h-9 items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none ${
                  activa
                    ? 'border-oro-brillo bg-oro/22 text-oro-brillo'
                    : 'border-linea/60 bg-alza/50 text-hueso/80 hover:border-oro/45 hover:text-hueso'
                }`}
              >
                <span>{c.nombre}</span>
                <span className="rounded-full bg-fondo/80 px-1.5 py-px text-[10px] text-oro-brillo tabular-nums">
                  {c.cuenta}
                </span>
              </button>
            )
          })}
        </div>

        <label className="relative flex min-w-56 flex-1 sm:max-w-xs items-center">
          <Search size={15} className="pointer-events-none absolute left-3 text-gris" aria-hidden />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar juego o sala…"
            aria-label="Buscar juego o sala del casino"
            className="campo py-1.5 pl-9 text-sm"
          />
        </label>
      </div>

      {/* Galería de Tarjetas Visuales de Sala */}
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {salasVisibles.length === 0 ? (
          <div className="col-span-full flex flex-wrap items-center justify-between gap-3 border border-linea/60 bg-fondo/70 p-5 text-sm text-gris">
            <span>No hay ninguna sala que coincida con tu búsqueda.</span>
            <button
              type="button"
              onClick={() => {
                setFiltroCat('todas')
                setBusqueda('')
              }}
              className="btn-gris btn-sm"
            >
              Ver todas las salas
            </button>
          </div>
        ) : (
          salasVisibles.map((sala) => {
          const imgMapa = sala.mapaFondo ? mapas[sala.mapaFondo]?.splash : null
          const imgAgente = sala.agenteFondo ? agentes[sala.agenteFondo]?.completo ?? agentes[sala.agenteFondo]?.retrato : null
          const imgArma = sala.armaIcono ? armas[sala.armaIcono] : null

          const badgeExtra =
            sala.id === 'ganar' && pendientesCobro > 0
              ? `${pendientesCobro} por cobrar`
              : sala.id === 'coleccion'
                ? `${misCartasUnicas}/${totalCartasCatalogo}`
                : sala.id === 'tradeo' && tradeosPendientes > 0
                  ? `${tradeosPendientes} oferta`
                  : sala.etiqueta

          return (
            <button
              key={sala.id}
              type="button"
              onClick={() => onEntrarSala(sala.id)}
              className={`group relative flex min-h-48 flex-col justify-between overflow-hidden border border-oro/35 bg-gradient-to-br ${sala.acento} p-4 text-left shadow-[0_14px_34px_rgba(0,0,0,0.55)] transition-all duration-200 hover:-translate-y-1 hover:border-oro-brillo hover:shadow-[0_18px_40px_rgba(242,193,78,0.18)] focus-visible:ring-2 focus-visible:ring-oro-brillo focus-visible:outline-none`}
            >
              {/* Fondo de mapa sutil */}
              {imgMapa && (
                <img
                  src={imgMapa}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute inset-0 size-full object-cover opacity-14 transition-transform duration-500 group-hover:scale-105 select-none"
                />
              )}

              {/* Arte de agente oficial a la derecha */}
              {imgAgente && (
                <img
                  src={imgAgente}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute -right-5 -bottom-6 h-44 object-contain opacity-24 transition-all duration-300 group-hover:scale-105 group-hover:opacity-38 select-none"
                />
              )}

              {/* Silueta de arma oficial si aplica */}
              {imgArma && !imgAgente && (
                <img
                  src={imgArma}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute right-2 bottom-10 h-12 object-contain opacity-25 select-none"
                />
              )}

              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080b] via-[#08080b]/55 to-transparent"
              />

              {/* Cabecera de la tarjeta */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 border border-oro/45 bg-fondo/85 px-2.5 py-1 text-xs font-bold text-oro-brillo">
                  {sala.icono}
                  <span className="text-[10px] tracking-wider uppercase">{sala.subtitulo}</span>
                </span>

                {sala.destacado ? (
                  <span
                    className={`rounded-xs px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase ${
                      sala.destacado === 'NUEVO'
                        ? 'bg-oro-brillo text-fondo'
                        : sala.destacado === 'VIP'
                          ? 'border border-oro-brillo bg-fondo/90 text-oro-brillo'
                          : 'bg-emerald-400 text-fondo'
                    }`}
                  >
                    {sala.destacado}
                  </span>
                ) : (
                  <span className="border border-linea/60 bg-fondo/80 px-2 py-0.5 font-mono text-[10px] font-bold text-hueso/85">
                    {badgeExtra}
                  </span>
                )}
              </div>

              {/* Cuerpo descriptivo */}
              <div className="relative z-10 mt-4 grid gap-1">
                <h3 className="font-titulo text-3xl leading-none font-bold tracking-wide text-hueso group-hover:text-oro-brillo transition-colors">
                  {sala.titulo}
                </h3>
                <p className="line-clamp-2 text-xs leading-relaxed text-hueso/75">
                  {sala.resumen}
                </p>
              </div>

              {/* Pie accionable */}
              <div className="relative z-10 mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                <span className="font-mono text-[11px] font-bold text-oro/90">{badgeExtra}</span>
                <span className="inline-flex items-center gap-1 font-bold text-oro-brillo transition-transform group-hover:translate-x-1">
                  Entrar
                  <ArrowRight size={13} aria-hidden />
                </span>
              </div>
            </button>
          )
        })
        )}
      </div>
    </div>
  )
}
