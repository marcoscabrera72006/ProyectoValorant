import { useState } from 'react'
import { MAPA_METRICAS, METRICAS_OBJETIVO } from '../lib/objetivos'
import { useStore } from '../lib/store'
import { uid } from '../lib/util'
import type { AmbitoObjetivo, DireccionMetrica, MetricaObjetivo, ModoObjetivo, Objetivo } from '../types'
import { Campo, Elegir, Formulario, Modal, Pestanas } from './ui'

export type BorradorObjetivo = Partial<
  Pick<Objetivo, 'perfil_id' | 'ambito' | 'modo' | 'metrica' | 'titulo' | 'unidad' | 'direccion' | 'valor_meta' | 'partidas_meta' | 'notas'>
>

export function FormObjetivo({
  objetivo,
  borrador,
  cerrar,
}: {
  objetivo?: Objetivo
  borrador?: BorradorObjetivo
  cerrar: () => void
}) {
  const { db, yo, crear, editar, avisar } = useStore()
  const base = objetivo ?? borrador

  const [perfilId, setPerfilId] = useState(base?.perfil_id ?? yo!.id)
  const [ambito, setAmbito] = useState<AmbitoObjetivo>(base?.ambito ?? 'Ranked')
  const [modo, setModo] = useState<ModoObjetivo>(base?.modo ?? 'partidas')
  const [metrica, setMetrica] = useState<MetricaObjetivo>(base?.metrica ?? 'hs')
  const [titulo, setTitulo] = useState(base?.titulo ?? MAPA_METRICAS[base?.metrica ?? 'hs'].nombre)
  const [unidad, setUnidad] = useState(base?.unidad ?? MAPA_METRICAS[base?.metrica ?? 'hs'].unidad)
  const [direccion, setDireccion] = useState<DireccionMetrica>(base?.direccion ?? MAPA_METRICAS[base?.metrica ?? 'hs'].direccion)
  const [valorMeta, setValorMeta] = useState(base?.valor_meta != null ? String(base.valor_meta) : '')
  const [partidasMeta, setPartidasMeta] = useState(String(base?.partidas_meta ?? 5))

  const perfilDestino = db.perfiles.find((p) => p.id === perfilId) ?? yo!
  const defMetrica = MAPA_METRICAS[metrica]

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

  return (
    <Modal titulo={objetivo ? 'Editar objetivo' : 'Objetivo personalizado'} cerrar={cerrar}>
      <Formulario
        cerrar={cerrar}
        boton={objetivo ? 'Guardar' : 'Añadir a la ficha'}
        guardar={async () => {
          const t = titulo.trim()
          const v = Number(valorMeta)
          const p = Math.round(Number(partidasMeta))
          if (!t) { avisar('Ponle un título.', true); return false }
          if (!valorMeta.trim() || !Number.isFinite(v)) { avisar('Escribe una meta numérica.', true); return false }
          if (!Number.isFinite(p) || p < 1 || p > 50) { avisar('El número de partidas va entre 1 y 50.', true); return false }

          const datos = {
            perfil_id: perfilId,
            propuesto_por: objetivo ? objetivo.propuesto_por : perfilId === yo!.id ? null : yo!.id,
            ambito,
            modo,
            metrica,
            titulo: t,
            unidad: unidad.trim(),
            direccion,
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
          if (ok) avisar(objetivo ? 'Objetivo actualizado' : 'Añadido a la ficha')
          return ok
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nombre="Para quién" ayuda={perfilId !== yo!.id ? `Saldrá propuesto por ${yo!.nombre}` : undefined}>
            <Elegir
              valor={perfilId}
              cambiar={setPerfilId}
              opciones={db.perfiles.map((p) => ({ v: p.id, t: p.id === yo!.id ? `${p.nombre} (yo)` : p.nombre }))}
            />
          </Campo>

          <Campo nombre="Dónde cuenta">
            <Pestanas nombre="Ámbito" valor={ambito} cambiar={setAmbito} opciones={['Ranked', 'Scrim', 'Ambos'] as const} />
          </Campo>
        </div>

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

          <Campo nombre="Número de partidas">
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
      </Formulario>
    </Modal>
  )
}
