import { Link } from 'react-router-dom'
import { EscudoAnimado } from '../components/EscudoAnimado'
import { Wordmark } from '../components/Logo'
import { RSVPBotones } from '../components/RSVP'
import { Marcador } from '../components/Marcador'
import { FondoMapa } from '../components/MediaValorant'
import { Vacio } from '../components/ui'
import { ANIMOS } from '../data/juego'
import { mediasMapas, proximos } from '../lib/calculos'
import { useStore } from '../lib/store'
import { fechaCorta, fechaLarga, num } from '../lib/util'

export default function Inicio() {
  const { db } = useStore()
  const prox = proximos(db.eventos)[0]
  const nombreMapa = (id: string | null) => db.mapas.find((m) => m.id === id)?.nombre
  const ultimas = [...db.partidas].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado)).slice(0, 5)
  const mejor = mediasMapas(db)[0]
  const entradas = db.diario.filter((e) => e.publica).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado)).slice(0, 3)

  return (
    <div className="grid gap-10">
      <section className="grid items-center gap-8 border-b border-linea/60 pb-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-14">
        <div className="grid gap-6">
          <h1 className="hero-titulo">
            <span className="sr-only">El Melo</span>
            <Wordmark className="h-auto w-[min(100%,24rem)] sm:w-[min(100%,29rem)] lg:w-[min(100%,33rem)]" destacarM />
          </h1>
          {prox ? (
            <div className="hero-tarjeta grid gap-4 border border-linea/50 border-l-4 border-l-rojo bg-carta p-5">
              <div>
                <p className="text-sm text-gris">{fechaLarga(prox.fecha)} a las {prox.hora}{nombreMapa(prox.mapa_id) && `, en ${nombreMapa(prox.mapa_id)}`}</p>
                <h2 className="mt-1 text-4xl"><Link to="/calendario" className="hover:underline">{prox.titulo}</Link></h2>
                {prox.foco && <p className="mt-1 text-hueso/90">{prox.foco}</p>}
              </div>
              <RSVPBotones evento={prox} />
            </div>
          ) : (
            <div className="hero-tarjeta bg-carta">
              <Vacio accion={<Link to="/calendario" className="btn-rojo">Ir al calendario</Link>}>No hay nada en la agenda. Mirad cuándo coincidís cinco y montad un scrim.</Vacio>
            </div>
          )}
        </div>
        <EscudoAnimado className="pointer-events-none mx-auto w-44 sm:w-52 lg:mx-0 lg:w-72" />
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-3xl">Últimos resultados</h2><Link to="/partidas" className="text-sm text-gris underline underline-offset-4 hover:text-hueso">Ver todas</Link></div>
          {ultimas.length ? (
            <ul className="divide-y divide-linea/60">
              {ultimas.map((p) => (
                <li key={p.id} className="-mx-2 flex items-center gap-4 px-2 py-3 transition-colors hover:bg-carta/75">
                  <Marcador p={p} />
                  <div className="min-w-0"><p className="truncate font-semibold">{p.rival}</p><p className="text-sm text-gris">{[nombreMapa(p.mapa_id), p.tipo, fechaCorta(p.fecha)].filter(Boolean).join(', ')}</p></div>
                </li>
              ))}
            </ul>
          ) : <Vacio accion={<Link to="/partidas" className="btn-gris">Registrar una partida</Link>}>Aún no hay partidas apuntadas.</Vacio>}
        </section>

        <section>
          <h2 className="mb-3 text-3xl">El mapa que mejor llevamos</h2>
          {mejor ? (
            <Link to={`/mapas/${mejor.mapa.id}`} className="group relative flex items-end justify-between gap-4 overflow-hidden border border-linea/50 border-b-2 border-b-rojo/70 bg-carta p-5 transition-colors hover:border-b-rojo hover:bg-alza/40">
              <FondoMapa nombre={mejor.mapa.nombre} intenso />
              <span className="relative">
                <span className="block font-titulo text-6xl leading-[.8] font-semibold">{mejor.mapa.nombre}</span>
                <span className="mt-3 block text-sm text-gris">{mejor.votos === 1 ? '1 voto' : `${mejor.votos} votos`} del equipo</span>
              </span>
              <span className="relative font-titulo text-6xl leading-[.8] font-semibold text-rojo">{num(mejor.media)}</span>
            </Link>
          ) : <Vacio accion={<Link to="/mapas" className="btn-gris">Puntuar mapas</Link>}>Nadie ha puntuado mapas todavía.</Vacio>}
        </section>
      </div>

      <section>
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-3xl">Del diario del equipo</h2><Link to="/diario" className="text-sm text-gris underline underline-offset-4 hover:text-hueso">Ir al diario</Link></div>
        {entradas.length ? (
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-3">
            {entradas.map((e) => {
              const animo = ANIMOS[e.animo - 1] ?? ANIMOS[2]
              return (
                <article key={e.id} className="border-t-2 border-linea/70 pt-4 transition-colors hover:border-rojo/80">
                  <p className="text-sm text-gris">{db.perfiles.find((p) => p.id === e.perfil_id)?.nombre}, {fechaCorta(e.fecha)} <span title={animo.texto}>{animo.emoji}</span></p>
                  <h3 className="mt-1 text-2xl break-words">{e.titulo}</h3>
                  <p className="mt-1 line-clamp-4 text-hueso/85">{e.texto}</p>
                </article>
              )
            })}
          </div>
        ) : <Vacio accion={<Link to="/diario" className="btn-gris">Escribir en el diario</Link>}>Todavía no hay entradas públicas.</Vacio>}
      </section>
    </div>
  )
}
