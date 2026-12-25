import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Plus, Swords } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { FormMapa } from '../components/FormMapa'
import { BannerMapa, FotoAgente } from '../components/MediaValorant'
import { Cabecera, Interruptor, Pestanas } from '../components/ui'
import { useStore } from '../lib/store'
import { num } from '../lib/util'
import { resumenMapaCompetitivo, type ResumenMapa } from '../lib/veto'

const ModalVetoMapas = lazy(() =>
  import('../components/ModalVetoMapas').then((m) => ({ default: m.ModalVetoMapas })),
)

type OrdenMapas = 'nombre' | 'winrate' | 'nota' | 'jugadas'

export default function Mapas() {
  const { db, yo, editar } = useStore()
  const [params, setParams] = useSearchParams()
  const [nuevo, setNuevo] = useState(false)
  const [veto, setVeto] = useState(() => params.get('veto') === '1')
  const [orden, setOrden] = useState<OrdenMapas>('nombre')

  useEffect(() => {
    if (params.get('veto') === '1') {
      setVeto(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  const resumenes = useMemo(() => {
    const lista = db.mapas.map((m) => resumenMapaCompetitivo(db, m))
    const comparar = (a: ResumenMapa, b: ResumenMapa) => {
      if (orden === 'winrate') return (b.winrate ?? -1) - (a.winrate ?? -1) || b.jugadas - a.jugadas
      if (orden === 'nota') return (b.nota ?? -1) - (a.nota ?? -1) || b.votos - a.votos
      if (orden === 'jugadas') return b.jugadas - a.jugadas || (b.winrate ?? -1) - (a.winrate ?? -1)
      return a.mapa.nombre.localeCompare(b.mapa.nombre)
    }
    return lista.sort(comparar)
  }, [db, orden])

  const grupo = (titulo: string, lista: ResumenMapa[]) => (
    <section className="mb-10">
      <h2 className="mb-3 text-3xl">{titulo} <span className="text-gris">({lista.length})</span></h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((r) => {
          const m = r.mapa
          const mia = db.puntuaciones.find((v) => v.mapa_id === m.id && v.perfil_id === yo!.id)
          return (
            <li key={m.id} className="group flex flex-col overflow-hidden border border-linea/50 bg-carta transition-colors hover:border-linea">
              <Link to={`/mapas/${m.id}`} className="flex flex-1 flex-col hover:bg-alza/35">
                <BannerMapa nombre={m.nombre}>
                  <span className="pt-1 font-titulo text-4xl leading-none font-bold uppercase [text-shadow:0_2px_12px_var(--color-fondo)]">{m.nombre}</span>
                  <span className="text-right">
                    <span className={`block pt-1 font-titulo text-4xl leading-none font-bold tabular-nums [text-shadow:0_2px_12px_var(--color-fondo)] ${r.nota === null ? 'text-gris' : ''}`}>
                      {r.nota === null ? '–' : num(r.nota)}
                    </span>
                    <span className="text-xs text-gris">{r.nota === null ? 'sin votos' : mia ? `tuya: ${mia.nota}` : 'falta tu nota'}</span>
                  </span>
                </BannerMapa>
                <div className="grid flex-1 content-start gap-2.5 px-5 pt-3.5 pb-4">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs tabular-nums">
                    {r.winrate !== null ? (
                      <span className={`ficha py-0! font-semibold ${r.winrate >= 50 ? 'text-verde' : 'text-rojo'}`}>
                        {num(r.winrate, 0)}% WR · {r.ganadas}V/{r.jugadas - r.ganadas}D
                      </span>
                    ) : (
                      <span className="ficha py-0! text-gris">Sin partidas de equipo</span>
                    )}
                    <span className={`ficha py-0! ${r.pilaresCubiertos === 4 ? 'text-verde' : r.pilaresCubiertos > 0 ? 'text-ambar' : 'text-gris'}`}>
                      {r.pilaresCubiertos}/4 pilares
                    </span>
                  </div>

                  {r.agentesCompo.length > 0 && (
                    <div className="flex items-center gap-1.5" aria-label={`Composición principal de ${m.nombre}`}>
                      {r.agentesCompo.map((ag, i) => (
                        <FotoAgente key={`${ag}-${i}`} nombre={ag} tamano="xs" />
                      ))}
                      {r.compos > 1 && <span className="text-[11px] text-gris">+{r.compos - 1}</span>}
                    </div>
                  )}

                  <span className="line-clamp-2 text-sm text-gris">{m.descripcion}</span>
                  <span className="text-xs text-gris">
                    {r.compos === 1 ? '1 compo' : `${r.compos} compos`} · {r.tacticas === 1 ? '1 táctica' : `${r.tacticas} tácticas`}
                  </span>
                </div>
              </Link>
              <div className="flex items-center justify-between gap-2 border-t border-linea/60 px-5 py-1.5">
                <Interruptor activo={m.en_rotacion} cambiar={(en_rotacion) => void editar('mapas', m.id, { en_rotacion })}>
                  En rotación<span className="sr-only"> ({m.nombre})</span>
                </Interruptor>
                <Link
                  to={`/mapas/${m.id}?partido=1`}
                  className="text-xs font-semibold text-gris transition-colors hover:text-rojo"
                  title={`Abrir Modo Partido de ${m.nombre}`}
                >
                  Modo Partido →
                </Link>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <>
      <Cabecera titulo="Mapas" texto="Winrate real, preparación táctica, composiciones y asistente de veto para Premier y scrims.">
        <button type="button" className="btn-gris" onClick={() => setVeto(true)}>
          <Swords size={16} />Asistente de veto
        </button>
        <button className="btn-rojo" onClick={() => setNuevo(true)}><Plus size={17} />Añadir mapa</button>
      </Cabecera>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Pestanas
          nombre="Ordenar mapas"
          valor={orden}
          cambiar={setOrden}
          opciones={[
            { v: 'nombre', t: 'A–Z' },
            { v: 'winrate', t: 'Mejor winrate' },
            { v: 'nota', t: 'Mejor nota' },
            { v: 'jugadas', t: 'Más jugados' },
          ]}
        />
      </div>

      {grupo('En rotación competitiva', resumenes.filter((r) => r.mapa.en_rotacion))}
      {grupo('Fuera de rotación', resumenes.filter((r) => !r.mapa.en_rotacion))}
      {nuevo && <FormMapa cerrar={() => setNuevo(false)} />}
      {veto && (
        <Suspense fallback={null}>
          <ModalVetoMapas cerrar={() => setVeto(false)} />
        </Suspense>
      )}
    </>
  )
}
