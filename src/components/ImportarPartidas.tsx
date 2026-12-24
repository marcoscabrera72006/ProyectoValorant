import { useMemo, useState } from 'react'
import { Check, ChevronDown, Download, RefreshCw, Target, Users } from 'lucide-react'
import {
  buscarMapaId,
  clasificarPartida,
  emparejarEquipoEnPartida,
  etiquetaGrupo,
  objetivosRellenablesDePartida,
  yaEstaImportada,
} from '../lib/importarPartidas'
import { useStore } from '../lib/store'
import { backend } from '../lib/supabase'
import { fechaCorta, uid } from '../lib/util'
import type { ModoImportacion, PartidaImportable } from '../types'
import { MarcadorCompleto } from './MarcadorCompleto'
import { FotoAgente } from './MediaValorant'
import { Modal, Pestanas, Vacio } from './ui'

const MODOS: { v: ModoImportacion; t: string }[] = [
  { v: 'all', t: 'Todas' },
  { v: 'competitive', t: 'Ranked' },
  { v: 'custom', t: 'Scrim / Custom' },
  { v: 'premier', t: 'Premier' },
]

export function ModalImportarPartidas({ cerrar }: { cerrar: () => void }) {
  const { db, yo, crear, guardar, avisar } = useStore()
  const conRiot = useMemo(() => db.perfiles.filter((p) => p.riot_id.trim()), [db.perfiles])
  const defecto = conRiot.find((p) => p.id === yo!.id) ?? conRiot[0]

  const [perfilId, setPerfilId] = useState(defecto?.id ?? '')
  const [modo, setModo] = useState<ModoImportacion>('all')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultados, setResultados] = useState<PartidaImportable[] | null>(null)
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set())
  const [rivales, setRivales] = useState<Record<string, string>>({})
  const [rellenarObjetivos, setRellenarObjetivos] = useState(true)
  const [importando, setImportando] = useState(false)
  const [previewId, setPreviewId] = useState<string | null>(null)

  const perfilElegido = conRiot.find((p) => p.id === perfilId)

  const buscar = async () => {
    if (!backend.importarPartidas || !perfilElegido) return
    setCargando(true)
    setError(null)
    try {
      const lista = await backend.importarPartidas(perfilElegido.riot_id, modo)
      setResultados(lista)
      // Preselecciona automáticamente las partidas que aún no están guardadas.
      const nuevas = new Set(lista.filter((m) => !yaEstaImportada(db, m.riot_match_id)).map((m) => m.riot_match_id))
      setSeleccionadas(nuevas)
    } catch (e) {
      setError((e as Error).message)
    }
    setCargando(false)
  }

  const toggle = (matchId: string) => {
    setSeleccionadas((prev) => {
      const next = new Set(prev)
      if (next.has(matchId)) next.delete(matchId)
      else next.add(matchId)
      return next
    })
  }

  const importar = async () => {
    if (!resultados || !seleccionadas.size || importando) return
    setImportando(true)
    let guardadas = 0
    let casillasObj = 0

    for (const m of resultados) {
      if (!seleccionadas.has(m.riot_match_id) || yaEstaImportada(db, m.riot_match_id)) continue
      const partidaId = uid()
      const emparejados = emparejarEquipoEnPartida(m, db.perfiles)
      const grupo = etiquetaGrupo(m, emparejados.length)
      const rivalTexto =
        (rivales[m.riot_match_id] ?? '').trim() ||
        (m.tipo === 'Ranked' ? (grupo ? `Ranked (${grupo})` : 'Ranked') : m.tipo === 'Torneo' ? 'Premier' : 'Scrim')

      const okPartida = await crear('partidas', {
        id: partidaId,
        fecha: m.fecha,
        rival: rivalTexto,
        mapa_id: buscarMapaId(db, m.mapa),
        tipo: m.tipo,
        favor: m.favor,
        contra: m.contra,
        ot: m.ot,
        notas: 'Importada automáticamente desde Valorant',
        creado: new Date().toISOString(),
        riot_match_id: m.riot_match_id,
        resumen: { rondas: m.rondas, jugadores: m.jugadores },
      })
      if (!okPartida) continue
      guardadas++

      for (const { perfil, datos } of emparejados) {
        await guardar(
          'partida_stats',
          {
            id: uid(),
            partida_id: partidaId,
            perfil_id: perfil.id,
            agente: datos.agente || null,
            k: datos.k,
            d: datos.d,
            a: datos.a,
          },
          ['partida_id', 'perfil_id'],
        )
      }

      if (rellenarObjetivos) {
        const marcaUnica = `[${m.riot_match_id}]`
        const rellenables = objetivosRellenablesDePartida(db, m, emparejados)
        for (const r of rellenables) {
          const yaRegistrado = db.registros_objetivo.some(
            (reg) => reg.objetivo_id === r.objetivo.id && reg.nota.includes(marcaUnica),
          )
          if (yaRegistrado) continue
          const okObj = await crear('registros_objetivo', {
            id: uid(),
            objetivo_id: r.objetivo.id,
            perfil_id: r.perfil.id,
            fecha: m.fecha,
            ambito: r.ambito,
            valor: r.valor,
            nota: `${m.mapa} (${m.favor}-${m.contra}) ${marcaUnica}`,
            creado: new Date().toISOString(),
          })
          if (okObj) casillasObj++
        }
      }
    }

    setImportando(false)
    if (guardadas > 0) {
      avisar(
        casillasObj > 0
          ? `${guardadas} ${guardadas === 1 ? 'partida importada' : 'partidas importadas'} y ${casillasObj} casillas de Objetivos rellenadas`
          : `${guardadas} ${guardadas === 1 ? 'partida importada' : 'partidas importadas'}`,
      )
      cerrar()
    }
  }

  return (
    <Modal titulo="Importar partidas de Valorant" cerrar={cerrar} grande>
      <div className="grid gap-4">
        {backend.modo === 'local' && (
          <p className="border-l-4 border-ambar bg-fondo px-3.5 py-2.5 text-xs text-gris">
            Modo local: se cargarán partidas de demostración con vuestros Riot IDs para probar el volcado sin gastar cuota de la API.
          </p>
        )}

        {!conRiot.length ? (
          <Vacio>Ningún perfil tiene su Riot ID configurado todavía. Añadid vuestro Nombre#TAG en la pestaña Equipo.</Vacio>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3 bg-fondo p-3.5">
              <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-xs text-gris">
                  Consultar historial de
                  <select className="campo w-auto!" value={perfilId} onChange={(e) => setPerfilId(e.target.value)}>
                    {conRiot.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} ({p.riot_id})
                      </option>
                    ))}
                  </select>
                </label>

                <Pestanas nombre="Modo de partida" valor={modo} cambiar={setModo} opciones={MODOS} />
              </div>

              <button type="button" className="btn-rojo" disabled={cargando || !perfilElegido} onClick={() => void buscar()}>
                <RefreshCw size={15} className={cargando ? 'animate-spin' : ''} />
                {cargando ? 'Buscando…' : 'Buscar últimas partidas'}
              </button>
            </div>

            {error && <p className="border-l-4 border-rojo bg-fondo px-4 py-3 text-sm text-rojo">{error}</p>}

            {resultados && !resultados.length && (
              <Vacio>No han salido partidas recientes con ese filtro. Prueba con «Todas».</Vacio>
            )}

            {resultados && resultados.length > 0 && (
              <div className="grid gap-3">
                <ul className="grid gap-2">
                  {resultados.map((m) => {
                    const repetida = yaEstaImportada(db, m.riot_match_id)
                    const marcada = seleccionadas.has(m.riot_match_id)
                    const emparejados = emparejarEquipoEnPartida(m, db.perfiles)
                    const rellenables = objetivosRellenablesDePartida(db, m, emparejados)
                    const ambito = clasificarPartida(m, emparejados.length)
                    const grupo = etiquetaGrupo(m, emparejados.length)
                    const ganada = m.favor > m.contra
                    const viendoCompleta = previewId === m.riot_match_id

                    return (
                      <li
                        key={m.riot_match_id}
                        className={`grid gap-2.5 border-l-4 bg-fondo p-3.5 ${
                          repetida ? 'border-linea opacity-60' : marcada ? 'border-verde' : 'border-linea'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="flex min-w-0 cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              disabled={repetida}
                              checked={marcada}
                              onChange={() => toggle(m.riot_match_id)}
                              className="size-4 accent-rojo"
                            />
                            <span className={`font-titulo text-3xl leading-none font-semibold tabular-nums ${ganada ? 'text-verde' : 'text-rojo'}`}>
                              {m.favor}–{m.contra}
                            </span>
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-2 font-semibold">
                                <span>{m.mapa}</span>
                                <span className="ficha py-0! text-[11px]">{m.tipo}</span>
                                <span className={`ficha py-0! text-[11px] ${ambito === 'equipo' ? 'text-verde' : 'text-ambar'}`}>
                                  {ambito === 'equipo' ? `Equipo${grupo ? ` · ${grupo}` : ''}` : grupo ?? 'Solo / Dúo / Trío'}
                                </span>
                                {m.ot && <span className="ficha py-0! text-[11px]">OT</span>}
                                {repetida && (
                                  <span className="inline-flex items-center gap-1 text-xs text-verde">
                                    <Check size={12} />Ya guardada
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-gris">
                                {fechaCorta(m.fecha)} ·{' '}
                                <span className={emparejados.length >= 4 ? 'font-semibold text-verde' : ''}>
                                  {emparejados.length === 1
                                    ? '1 del equipo detectado'
                                    : `${emparejados.length} del equipo detectados`}
                                </span>
                                {m.jugadores.length > 0 && ` · ${m.jugadores.length} jugadores en marcador`}
                                {rellenables.length > 0 && (
                                  <span className="ml-2 inline-flex items-center gap-1 text-ambar">
                                    <Target size={11} aria-hidden />
                                    {rellenables.length} {rellenables.length === 1 ? 'objetivo' : 'objetivos'}
                                  </span>
                                )}
                              </p>
                            </div>
                          </label>

                          <div className="flex flex-wrap items-center gap-2">
                            {!repetida && (m.tipo === 'Scrim' || m.tipo === 'Torneo') && (
                              <input
                                className="campo w-44! py-1.5! text-xs!"
                                placeholder="Nombre del rival…"
                                value={rivales[m.riot_match_id] ?? ''}
                                onChange={(e) => setRivales((prev) => ({ ...prev, [m.riot_match_id]: e.target.value }))}
                                aria-label={`Nombre del rival en ${m.mapa}`}
                              />
                            )}
                            {m.jugadores.length > 0 && (
                              <button
                                type="button"
                                className="btn-gris btn-sm"
                                aria-expanded={viendoCompleta}
                                onClick={() => setPreviewId(viendoCompleta ? null : m.riot_match_id)}
                              >
                                <Users size={13} aria-hidden />
                                {viendoCompleta ? 'Ocultar' : 'Ver 5v5'}
                                <ChevronDown size={13} className={`transition-transform ${viendoCompleta ? 'rotate-180' : ''}`} />
                              </button>
                            )}
                          </div>
                        </div>

                        {emparejados.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pl-7">
                            {emparejados.map(({ perfil, datos }) => (
                              <span key={perfil.id} className="ficha gap-1.5 pl-1 text-xs">
                                <FotoAgente nombre={datos.agente} tamano="xs" />
                                <b className="font-semibold text-hueso">{perfil.nombre}</b>
                                <span className="tabular-nums text-gris">
                                  {datos.k}/{datos.d}/{datos.a}
                                  {datos.acs != null ? ` · ${datos.acs} ACS` : ''}
                                  {datos.hs_pct != null ? ` · ${datos.hs_pct}% HS` : ''}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}

                        {viendoCompleta && (
                          <div className="pt-1 pl-7">
                            <MarcadorCompleto jugadores={m.jugadores} favor={m.favor} contra={m.contra} rondas={m.rondas} />
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linea pt-3">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={rellenarObjetivos}
                      onChange={(e) => setRellenarObjetivos(e.target.checked)}
                      className="size-4 accent-rojo"
                    />
                    <span>Rellenar también casillas de Objetivos activos (% HS, ADR, ACS, Asist/ronda…)</span>
                  </label>

                  <button
                    type="button"
                    className="btn-rojo"
                    disabled={importando || !seleccionadas.size}
                    onClick={() => void importar()}
                  >
                    <Download size={16} />
                    {importando ? 'Importando…' : `Importar (${seleccionadas.size})`}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
