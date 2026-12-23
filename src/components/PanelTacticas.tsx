import { useState } from 'react'
import { ArrowRight, BookOpen, Check, ChevronDown, Pencil, Plus } from 'lucide-react'
import { ESTADOS_TACTICA, ROLES, TIPOS_TACTICA } from '../data/juego'
import { codigosIgl, estadoDeTactica, pilaresMapa } from '../lib/stratbook'
import { useStore } from '../lib/store'
import { uid } from '../lib/util'
import type { EstadoTactica, Lado, Mapa, Rol, Tactica, TipoTactica } from '../types'
import { Borrar, Campo, Elegir, Formulario, ICONO_ROL, Modal, Pestanas, cuentaNombres } from './ui'

const ESTILO_ESTADO: Record<EstadoTactica, string> = {
  Activa: 'bg-verde/15 text-verde',
  'En pruebas': 'bg-ambar/15 text-ambar',
  Teoría: 'bg-alza text-gris',
  Archivada: 'bg-fondo text-gris/70',
}

function FormTactica({ mapa, inicial, cerrar }: { mapa: Mapa; inicial: Partial<Tactica>; cerrar: () => void }) {
  const { crear, editar, avisar } = useStore()
  const [t, setT] = useState({
    lado: 'Ataque' as Lado,
    tipo: 'Default' as TipoTactica,
    estado: (inicial.estado ?? 'Activa') as EstadoTactica,
    codigo_igl: inicial.codigo_igl ?? '',
    titulo: inicial.titulo ?? '',
    condicion: inicial.condicion ?? '',
    descripcion: inicial.descripcion ?? '',
    claves: inicial.claves ?? '',
    por_rol: { ...(inicial.por_rol ?? {}) } as Partial<Record<Rol, string>>,
    ...inicial,
  })
  const [verRoles, setVerRoles] = useState(() =>
    Object.values(inicial.por_rol ?? {}).some((v) => Boolean(v?.trim())),
  )

  const esReaccion = t.tipo === 'Reacción'

  return (
    <Modal titulo={inicial.id ? 'Editar táctica' : `Nueva táctica en ${mapa.nombre}`} cerrar={cerrar} grande>
      <Formulario
        cerrar={cerrar}
        boton="Guardar táctica"
        guardar={async () => {
          const porRolLimpio: Partial<Record<Rol, string>> = {}
          for (const r of ROLES) {
            const val = t.por_rol?.[r]?.trim()
            if (val) porRolLimpio[r] = val
          }
          const datos = {
            lado: t.lado,
            tipo: t.tipo,
            estado: t.estado,
            codigo_igl: t.codigo_igl.trim(),
            titulo: t.titulo.trim(),
            condicion: esReaccion ? t.condicion.trim() : '',
            descripcion: t.descripcion.trim(),
            claves: t.claves.trim(),
            por_rol: porRolLimpio,
          }
          const ok = inicial.id
            ? await editar('tacticas', inicial.id, datos)
            : await crear('tacticas', { id: uid(), mapa_id: mapa.id, creado: new Date().toISOString(), ...datos })
          if (ok) avisar('Táctica guardada')
          return ok
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo nombre="Lado">
            <Elegir valor={t.lado} opciones={['Ataque', 'Defensa'] as const} cambiar={(lado) => setT({ ...t, lado })} />
          </Campo>
          <Campo nombre="Tipo">
            <Elegir valor={t.tipo} opciones={TIPOS_TACTICA} cambiar={(tipo) => setT({ ...t, tipo })} />
          </Campo>
          <Campo nombre="Estado">
            <Elegir valor={t.estado} opciones={ESTADOS_TACTICA} cambiar={(estado) => setT({ ...t, estado })} />
          </Campo>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_13rem]">
          <Campo nombre="Título">
            <input
              className="campo"
              required
              value={t.titulo}
              onChange={(e) => setT({ ...t, titulo: e.target.value })}
              placeholder={esReaccion ? 'Si fuman A Main al segundo 5…' : t.tipo === 'Micro-combo' ? 'Flash Omen + Dash Jett en C' : 'Execute a A con doble humo'}
            />
          </Campo>
          <Campo nombre="Código IGL (opcional)" ayuda="1–2 sílabas para cantar rápido">
            <input
              className="campo"
              maxLength={24}
              value={t.codigo_igl}
              onChange={(e) => setT({ ...t, codigo_igl: e.target.value })}
              placeholder="Ej.: Rojo, Lento, Split"
            />
          </Campo>
        </div>

        {esReaccion && (
          <Campo nombre="SI pasa esto… (lectura)">
            <input
              className="campo"
              value={t.condicion}
              onChange={(e) => setT({ ...t, condicion: e.target.value })}
              placeholder="Ej.: El enemigo pushea Mid o gasta 2 utilidades en A"
            />
          </Campo>
        )}

        <Campo nombre={esReaccion ? 'ENTONCES hacemos…' : 'Cómo se juega'}>
          <textarea
            className="campo min-h-24!"
            value={t.descripcion}
            onChange={(e) => setT({ ...t, descripcion: e.target.value })}
            placeholder={esReaccion ? 'Cortamos ruido y ejecutamos B rápido sin gastar humos…' : 'Plan paso a paso o micro-combo…'}
          />
        </Campo>

        {/* Bloque opcional: 1 línea por rol para lectura en 30 segundos */}
        <div className="border border-linea bg-fondo/60 p-3.5">
          <button
            type="button"
            onClick={() => setVerRoles((v) => !v)}
            aria-expanded={verRoles}
            className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium"
          >
            <span>Resumen rápido: 1 línea por rol (opcional)</span>
            <ChevronDown size={15} className={`text-gris transition-transform ${verRoles ? 'rotate-180' : ''}`} aria-hidden />
          </button>

          {verRoles && (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {ROLES.map((r) => {
                const I = ICONO_ROL[r]
                return (
                  <label key={r} className="grid gap-1 text-xs text-gris">
                    <span className="inline-flex items-center gap-1.5 font-medium text-hueso">
                      <I size={13} aria-hidden />{r}
                    </span>
                    <input
                      className="campo py-1.5! text-sm!"
                      value={t.por_rol?.[r] ?? ''}
                      onChange={(e) => setT({ ...t, por_rol: { ...t.por_rol, [r]: e.target.value } })}
                      placeholder={`Trabajo del ${r.toLowerCase()}…`}
                    />
                  </label>
                )
              })}
            </div>
          )}
        </div>

        <Campo nombre="Notas clave" ayuda="Una por línea">
          <textarea className="campo" value={t.claves} onChange={(e) => setT({ ...t, claves: e.target.value })} />
        </Campo>
      </Formulario>
    </Modal>
  )
}

export function PanelTacticas({ mapa }: { mapa: Mapa }) {
  const { db, yo, crear, borrar } = useStore()
  const [lado, setLado] = useState<Lado>('Ataque')
  const [filtroEstado, setFiltroEstado] = useState<'vigentes' | EstadoTactica | 'todas'>('vigentes')
  const [verGlosario, setVerGlosario] = useState(false)
  const [form, setForm] = useState<Partial<Tactica> | null>(null)

  const delMapa = db.tacticas.filter((t) => t.mapa_id === mapa.id)
  const pilares = pilaresMapa(delMapa)
  const codigos = codigosIgl(delMapa)

  const lista = delMapa.filter((t) => {
    if (t.lado !== lado) return false
    const est = estadoDeTactica(t)
    if (filtroEstado === 'vigentes') return est !== 'Archivada'
    if (filtroEstado === 'todas') return true
    return est === filtroEstado
  })

  return (
    <div className="grid gap-6">
      {/* 4 Pilares mínimos del mapa */}
      <section className="carta grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl">4 pilares de {mapa.nombre}</h2>
          <span className="text-xs text-gris">
            {pilares.filter((p) => p.cubierto).length}/4 cubiertos con tácticas activas
          </span>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {pilares.map((p) => (
            <li
              key={p.id}
              className={`flex items-center justify-between gap-2 border-l-4 bg-fondo px-3 py-2 ${
                p.cubierto ? 'border-verde' : 'border-linea'
              }`}
              title={p.ayuda}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{p.nombre}</p>
                <p className="truncate text-[11px] text-gris">{p.cubierto ? `${p.activas} ${p.activas === 1 ? 'activa' : 'activas'}` : 'Pendiente'}</p>
              </div>
              {p.cubierto && <Check size={16} className="shrink-0 text-verde" aria-hidden />}
            </li>
          ))}
        </ul>

        {codigos.length > 0 && (
          <div className="border-t border-linea pt-3">
            <button
              type="button"
              onClick={() => setVerGlosario((v) => !v)}
              aria-expanded={verGlosario}
              className="flex w-full items-center justify-between gap-2 text-left text-sm text-hueso"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <BookOpen size={15} className="text-ambar" aria-hidden />
                Glosario de códigos IGL ({codigos.length})
              </span>
              <ChevronDown size={15} className={`text-gris transition-transform ${verGlosario ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {verGlosario && (
              <dl className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                {codigos.map((c) => (
                  <div key={c.id} className="flex items-baseline gap-2 bg-fondo px-3 py-2 text-sm">
                    <dt className="shrink-0 font-semibold text-ambar">«{c.codigo_igl}»</dt>
                    <dd className="min-w-0 truncate text-gris">
                      {c.titulo} <span className="text-xs">({c.lado} · {c.tipo})</span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </section>

      {/* Barra de filtros + añadir */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Pestanas nombre="Lado" valor={lado} opciones={['Ataque', 'Defensa'] as const} cambiar={setLado} />
          <select
            className="campo w-auto!"
            aria-label="Filtrar por estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value as typeof filtroEstado)}
          >
            <option value="vigentes">Activas, pruebas y teoría</option>
            {ESTADOS_TACTICA.map((est) => (
              <option key={est} value={est}>Solo: {est}</option>
            ))}
            <option value="todas">Todas (incl. archivadas)</option>
          </select>
        </div>
        <button className="btn-rojo" onClick={() => setForm({ lado })}><Plus size={17} />Añadir táctica</button>
      </div>

      {/* Capas tácticas */}
      {TIPOS_TACTICA.map((tipo) => {
        const deTipo = lista.filter((t) => t.tipo === tipo).sort((a, b) => a.creado.localeCompare(b.creado))
        return (
          <section key={tipo} className="grid gap-3 md:grid-cols-[8.5rem_1fr]">
            <h2 className="pt-1 text-3xl">{tipo}</h2>
            <div className="grid gap-3">
              {!deTipo.length && (
                <button
                  className="flex min-h-12 items-center gap-2 border border-dashed border-linea px-4 text-left text-sm text-gris hover:text-hueso"
                  onClick={() => setForm({ lado, tipo })}
                >
                  <Plus size={16} aria-hidden />Añadir {tipo} de {lado.toLowerCase()}
                </button>
              )}
              {deTipo.map((t) => {
                const saben = db.dominadas.filter((d) => d.tactica_id === t.id)
                const mia = saben.find((d) => d.perfil_id === yo!.id)
                const est = estadoDeTactica(t)
                const roles = ROLES.filter((r) => Boolean(t.por_rol?.[r]?.trim()))

                return (
                  <article key={t.id} className="carta grid gap-3">
                    <header className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 text-xs font-semibold ${ESTILO_ESTADO[est]}`}>{est}</span>
                          {t.codigo_igl?.trim() && (
                            <span className="ficha text-xs font-semibold text-ambar">IGL: «{t.codigo_igl}»</span>
                          )}
                        </div>
                        <h3 className="text-2xl break-words">{t.titulo}</h3>
                      </div>
                      <div className="-mt-1 -mr-2 flex shrink-0">
                        <button className="btn-icono" aria-label={`Editar ${t.titulo}`} onClick={() => setForm(t)}><Pencil size={17} /></button>
                        <Borrar que={t.titulo} alBorrar={() => borrar('tacticas', t.id)} />
                      </div>
                    </header>

                    {/* Formato SI -> ENTONCES para tipo Reacción */}
                    {t.tipo === 'Reacción' && t.condicion?.trim() ? (
                      <div className="grid gap-2 border-l-4 border-ambar bg-fondo p-3 text-sm">
                        <p><b className="text-ambar">SI:</b> {t.condicion}</p>
                        {t.descripcion && (
                          <p className="flex items-start gap-1.5">
                            <ArrowRight size={15} className="mt-0.5 shrink-0 text-verde" aria-hidden />
                            <span><b className="text-verde">ENTONCES:</b> {t.descripcion}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      t.descripcion && <p className="max-w-[75ch] whitespace-pre-wrap">{t.descripcion}</p>
                    )}

                    {/* Formato escaneable: 1 línea por rol */}
                    {roles.length > 0 && (
                      <dl className="grid gap-1.5 bg-fondo p-3 text-sm sm:grid-cols-2">
                        {roles.map((r) => {
                          const I = ICONO_ROL[r]
                          return (
                            <div key={r} className="flex items-start gap-2">
                              <dt className="inline-flex shrink-0 items-center gap-1 font-semibold text-gris">
                                <I size={13} aria-hidden />{r}:
                              </dt>
                              <dd className="min-w-0 text-hueso">{t.por_rol![r]}</dd>
                            </div>
                          )
                        })}
                      </dl>
                    )}

                    {t.claves && (
                      <ul className="list-disc pl-5 text-sm marker:text-rojo">
                        {t.claves.split('\n').filter((l) => l.trim()).map((l, i) => <li key={i}>{l}</li>)}
                      </ul>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        aria-pressed={!!mia}
                        className={`btn ${mia ? 'bg-verde text-fondo' : 'bg-alza hover:bg-linea'}`}
                        onClick={() => mia ? borrar('dominadas', mia.id) : crear('dominadas', { id: uid(), tactica_id: t.id, perfil_id: yo!.id })}
                      >
                        <Check size={16} aria-hidden />{mia ? 'Dominado' : 'Marcar como aprendido'}
                      </button>
                      <span className="text-sm text-gris" title={cuentaNombres(saben.map((d) => d.perfil_id), db.perfiles)}>
                        La dominan {saben.length} de {db.perfiles.length}
                      </span>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}
      {form && <FormTactica mapa={mapa} inicial={form} cerrar={() => setForm(null)} />}
    </div>
  )
}
