import { useState } from 'react'
import { esObjetivoCasilla, MAPA_METRICAS, METRICAS_OBJETIVO, UNIDAD_CASILLA } from '../lib/objetivos'
import { useStore } from '../lib/store'
import { uid } from '../lib/util'
import type { AmbitoObjetivo, DireccionMetrica, MetricaObjetivo, ModoObjetivo, Objetivo } from '../types'
import { Campo, Elegir, Formulario, Modal, Pestanas } from './ui'

export type BorradorObjetivo = Partial<
  Pick<Objetivo, 'perfil_id' | 'ambito' | 'modo' | 'metrica' | 'titulo' | 'unidad' | 'direccion' | 'valor_meta' | 'partidas_meta' | 'notas'>
>

type TipoCasilla = 'numero' | 'check'

export function FormObjetivo({
  objetivo,
  borrador,
  proponiendo = false,
  cerrar,
}: {
  objetivo?: Objetivo
  borrador?: BorradorObjetivo
  proponiendo?: boolean
  cerrar: () => void
}) {
  const { db, yo, crear, editar, avisar } = useStore()
  const base = objetivo ?? borrador

  const esCheckInicial = base?.unidad ? esObjetivoCasilla({ unidad: base.unidad }) : false
  const [tipo, setTipo] = useState<TipoCasilla>(esCheckInicial ? 'check' : 'numero')
  const [perfilId, setPerfilId] = useState(base?.perfil_id ?? yo!.id)
  const [ambito, setAmbito] = useState<AmbitoObjetivo>(base?.ambito ?? 'Ranked')
  const [modo, setModo] = useState<ModoObjetivo>(base?.modo ?? 'partidas')
  const [metrica, setMetrica] = useState<MetricaObjetivo>(base?.metrica ?? 'hs')
  const [titulo, setTitulo] = useState(base?.titulo ?? (esCheckInicial ? '' : MAPA_METRICAS[base?.metrica ?? 'hs'].nombre))
  const [unidad, setUnidad] = useState(base?.unidad ?? MAPA_METRICAS[base?.metrica ?? 'hs'].unidad)
  const [direccion, setDireccion] = useState<DireccionMetrica>(base?.direccion ?? MAPA_METRICAS[base?.metrica ?? 'hs'].direccion)
  const [valorMeta, setValorMeta] = useState(base?.valor_meta != null ? String(base.valor_meta) : '')
  const [partidasMeta, setPartidasMeta] = useState(String(base?.partidas_meta ?? 5))

  const perfilDestino = db.perfiles.find((p) => p.id === perfilId) ?? yo!
  const defMetrica = MAPA_METRICAS[metrica]

  const cambiarTipo = (nuevo: TipoCasilla) => {
    setTipo(nuevo)
    if (nuevo === 'check') {
      if (titulo === defMetrica.nombre) setTitulo('')
    } else if (!titulo.trim()) {
      setTitulo(defMetrica.nombre)
    }
  }

  const cambiarMetrica = (nueva: MetricaObjetivo) => {
    const def = MAPA_METRICAS[nueva]
    const prevDef = MAPA_METRICAS[metrica]
    setMetrica(nueva)
    if (!titulo.trim() || titulo === prevDef.nombre) {
      setTitulo(nueva === 'personalizada' ? '' : def.nombre)
    }
    setUnidad(def.unidad)
    setDireccion(def.direccion)
  }

  const tituloModal = objetivo
    ? 'Editar fila de objetivo'
    : proponiendo
      ? 'Proponer objetivo a un compi'
      : 'Nueva fila de objetivo'
  const textoBoton = objetivo ? 'Guardar' : proponiendo ? 'Proponer objetivo' : 'Añadir a la ficha'

  return (
    <Modal titulo={tituloModal} cerrar={cerrar}>
      <Formulario
        cerrar={cerrar}
        boton={textoBoton}
        guardar={async () => {
          const t = titulo.trim()
          const p = Math.round(Number(partidasMeta))
          if (!t) { avisar('Ponle un título.', true); return false }
          if (!Number.isFinite(p) || p < 1 || p > 50) { avisar('El número de casillas va entre 1 y 50.', true); return false }

          const esCheck = tipo === 'check'
          const v = esCheck ? 1 : Number(valorMeta)
          if (!esCheck && (!valorMeta.trim() || !Number.isFinite(v))) {
            avisar('Escribe una meta numérica.', true)
            return false
          }

          const datos = {
            perfil_id: perfilId,
            propuesto_por: objetivo ? objetivo.propuesto_por : perfilId === yo!.id ? null : yo!.id,
            ambito,
            modo: esCheck ? ('partidas' as const) : modo,
            metrica: esCheck ? ('personalizada' as const) : metrica,
            titulo: t,
            unidad: esCheck ? UNIDAD_CASILLA : unidad.trim(),
            direccion: esCheck ? ('mayor' as const) : direccion,
            valor_meta: v,
            partidas_meta: p,
            rango_ref: perfilDestino.rango ?? null,
            notas: objetivo?.notas ?? borrador?.notas ?? '',
          }

          const ok = objetivo
            ? await editar('objetivos', objetivo.id, datos)
            : await crear('objetivos', {
                id: uid(),
                estado: 'Activo',
                creado: new Date().toISOString(),
                ...datos,
              })
          if (ok) {
            avisar(
              objetivo
                ? 'Objetivo actualizado'
                : perfilId !== yo!.id
                  ? `Objetivo propuesto a ${perfilDestino.nombre}`
                  : 'Añadido a tu ficha',
            )
          }
          return ok
        }}
      >
        <Campo nombre="Formato de la fila">
          <Pestanas
            nombre="Tipo de casillas"
            valor={tipo}
            cambiar={cambiarTipo}
            opciones={[
              { v: 'check', t: 'Casillas Sí / No' },
              { v: 'numero', t: 'Dato numérico' },
            ]}
          />
        </Campo>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Para quién" ayuda={perfilId !== yo!.id ? `Le saldrá en su ficha como propuesto por ${yo!.nombre}` : undefined}>
            <Elegir
              valor={perfilId}
              cambiar={setPerfilId}
              opciones={(proponiendo ? db.perfiles.filter((p) => p.id !== yo!.id) : db.perfiles).map((p) => ({
                v: p.id,
                t: p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre,
              }))}
            />
          </Campo>

          <Campo nombre="Dónde cuenta">
            <Pestanas nombre="Ámbito" valor={ambito} cambiar={setAmbito} opciones={['Ranked', 'Scrim', 'Ambos'] as const} />
          </Campo>
        </div>

        {tipo === 'check' ? (
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <Campo nombre="Objetivo a cumplir en partida">
              <input
                className="campo"
                required
                maxLength={90}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej.: Cantar flashes antes de entrar, no tiltearme…"
              />
            </Campo>

            <Campo nombre="Casillas">
              <input type="number" min={1} max={50} required className="campo" value={partidasMeta} onChange={(e) => setPartidasMeta(e.target.value)} />
            </Campo>
          </div>
        ) : (
          <>
            <Campo nombre="Qué quieres medir" ayuda={`Dato de: ${defMetrica.fuente}`}>
              <Elegir
                valor={metrica}
                cambiar={cambiarMetrica}
                opciones={METRICAS_OBJETIVO.map((m) => ({ v: m.id, t: `${m.corto} — ${m.nombre}` }))}
              />
            </Campo>

            <div className="grid gap-4 sm:grid-cols-2">
              <Campo nombre="Título">
                <input className="campo" required maxLength={90} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Subir Headshot" />
              </Campo>

              <Campo nombre={`Meta (${direccion === 'mayor' ? 'mín. ≥' : 'máx. ≤'})`}>
                <input type="number" step="any" required className="campo" value={valorMeta} onChange={(e) => setValorMeta(e.target.value)} placeholder={defMetrica.ejemplo} />
              </Campo>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Campo nombre="Cómo se completa">
                <Elegir
                  valor={modo}
                  cambiar={setModo}
                  opciones={[
                    { v: 'partidas', t: 'Cumplir en X partidas' },
                    { v: 'media', t: 'Mantener media en X partidas' },
                  ]}
                />
              </Campo>

              <Campo nombre="Casillas (partidas)">
                <input type="number" min={1} max={50} required className="campo" value={partidasMeta} onChange={(e) => setPartidasMeta(e.target.value)} />
              </Campo>
            </div>

            {metrica === 'personalizada' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo nombre="Unidad (opcional)">
                  <input className="campo" value={unidad} onChange={(e) => setUnidad(e.target.value)} placeholder="%, flashes, rondas…" />
                </Campo>
                <Campo nombre="Qué es mejor">
                  <Elegir
                    valor={direccion}
                    cambiar={setDireccion}
                    opciones={[
                      { v: 'mayor', t: 'Más alto es mejor (≥)' },
                      { v: 'menor', t: 'Más bajo es mejor (≤)' },
                    ]}
                  />
                </Campo>
              </div>
            )}
          </>
        )}
      </Formulario>
    </Modal>
  )
}
