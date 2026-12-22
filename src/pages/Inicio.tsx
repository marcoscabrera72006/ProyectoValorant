import { Link } from 'react-router-dom'
import { RSVPBotones } from '../components/RSVP'
import { Logo } from '../components/Logo'
import { MapaCadiz } from '../components/MapaCadiz'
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
      <section className="relative">
        <MapaCadiz className="pointer-events-none mx-auto w-full max-w-md lg:absolute lg:-top-6 lg:right-0 lg:w-[58%] lg:max-w-none" />
        <div className="relative grid gap-6 lg:min-h-[25rem] lg:content-between">
          <div className="-mt-6 flex items-end gap-4 lg:mt-0">
            <h1 className="text-[clamp(3.75rem,10vw,8rem)] leading-[.78] [text-shadow:0_0_24px_var(--color-fondo)]">Er Melo<br />de Cadiz</h1>
            <span className="mb-2 hidden sm:block"><Logo alto={56} /></span>
          </div>
          {prox ? (
            <div className="grid max-w-xl gap-4 border-l-4 border-rojo bg-carta p-5">
              <div>
                <p className="text-gris">{fechaLarga(prox.fecha)} a las {prox.hora}{nombreMapa(prox.mapa_id) && `, en ${nombreMapa(prox.mapa_id)}`}</p>
                <h2 className="mt-1 text-4xl"><Link to="/calendario" className="hover:underline">{prox.titulo}</Link></h2>
                {prox.foco && <p className="mt-1">{prox.foco}</p>}
              </div>
              <RSVPBotones evento={prox} />
            </div>
          ) : (
            <div className="max-w-xl bg-carta">
              <Vacio accion={<Link to="/calendario" className="btn-rojo">Ir al calendario</Link>}>No hay nada en la agenda. Mirad cuándo coincidís cinco y montad un scrim.</Vacio>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-3xl">Últimos resultados</h2><Link to="/partidas" className="text-sm text-gris underline underline-offset-4 hover:text-hueso">Ver todas</Link></div>
          {ultimas.length ? (
            <ul className="divide-y divide-linea">
              {ultimas.map((p) => (
                <li key={p.id} className="flex items-center gap-4 py-3">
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
            <Link to={`/mapas/${mejor.mapa.id}`} className="group relative flex items-end justify-between gap-4 overflow-hidden bg-carta p-5 hover:bg-alza/40">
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
            {entradas.map((e) => (
              <article key={e.id} className="border-t-2 border-linea pt-4">
                <p className="text-sm text-gris">{db.perfiles.find((p) => p.id === e.perfil_id)?.nombre}, {fechaCorta(e.fecha)} <span title={ANIMOS[e.animo - 1].texto}>{ANIMOS[e.animo - 1].emoji}</span></p>
                <h3 className="mt-1 text-2xl">{e.titulo}</h3>
                <p className="mt-1 line-clamp-4 text-hueso/85">{e.texto}</p>
              </article>
            ))}
          </div>
        ) : <Vacio accion={<Link to="/diario" className="btn-gris">Escribir en el diario</Link>}>Todavía no hay entradas públicas.</Vacio>}
      </section>
    </div>
  )
}
