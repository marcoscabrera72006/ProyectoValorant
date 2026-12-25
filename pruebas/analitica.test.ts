import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ejemplo } from '../src/data/ejemplo'
import { agentesPorTier, serializarAgentPool, tierDeAgente, tiersDePerfil } from '../src/lib/agentPool'
import { analizarPartidasCoach } from '../src/lib/analiticaEquipo'
import { compararJugadores } from '../src/lib/comparador'
import { sugerirJugadoresParaCompo } from '../src/lib/composMeta'
import { generarInformeSemanal, informeADiscord } from '../src/lib/resumenSemanal'
import { rankingVetoRotacion, resumenMapaCompetitivo } from '../src/lib/veto'

test('veto: ordena mapas en rotación y calcula índice sin NaN', () => {
  const db = ejemplo(true)
  const ranking = rankingVetoRotacion(db)
  assert.ok(ranking.length > 0)
  for (const r of ranking) {
    assert.equal(r.mapa.en_rotacion, true)
    if (r.indice !== null) {
      assert.ok(r.indice >= 0 && r.indice <= 100 && !Number.isNaN(r.indice))
    }
  }
  const vacia = ejemplo(false)
  const sinDatos = resumenMapaCompetitivo(vacia, vacia.mapas[0])
  assert.equal(sinDatos.indice, null)
  assert.equal(sinDatos.categoria, 'sin_datos')
})

test('comparador H2H: calcula química juntos y solape de Main Pool', () => {
  const db = ejemplo(true)
  const [a, b] = db.perfiles
  const comp = compararJugadores(db, a.id, b.id)
  assert.ok(comp)
  assert.equal(comp.a.perfil.id, a.id)
  assert.equal(comp.b.perfil.id, b.id)
  assert.ok(comp.juntas.winrate >= 0 && comp.juntas.winrate <= 100)
  assert.equal(compararJugadores(db, 'no-existe', b.id), null)
})

test('coach táctico: calcula rendimiento por agente y cierre bajo presión', () => {
  const db = ejemplo(true)
  const res = analizarPartidasCoach(db, db.partidas)
  assert.ok(res.agentes.length > 0)
  for (const ag of res.agentes) {
    assert.ok(ag.partidas > 0)
    assert.ok(ag.winrate >= 0 && ag.winrate <= 100 && !Number.isNaN(ag.winrate))
    assert.ok(!Number.isNaN(ag.kd))
  }
  const vacio = analizarPartidasCoach(db, [])
  assert.equal(vacio.agentes.length, 0)
  assert.equal(vacio.apretadas.jugadas, 0)
})

test('informe semanal: genera resumen y texto Markdown válido para Discord', () => {
  const db = ejemplo(true)
  const inf = generarInformeSemanal(db, 30)
  const md = informeADiscord(inf)
  assert.ok(md.includes('EL MELO (EM)'))
  assert.ok(md.length > 30)
})

test('agent pool por tiers: retrocompatible, ordena Dominado > Sólido > Aprendiendo y guía al auto-asignador', () => {
  const legacy = { agentes: ['Omen', 'Sova'], agentes_tiers: undefined }
  assert.deepEqual(tiersDePerfil(legacy), { Omen: 'dominado', Sova: 'dominado' })

  const mixto = serializarAgentPool({ Viper: 'aprendiendo', Omen: 'dominado', Astra: 'solido' })
  assert.deepEqual(mixto.agentes, ['Omen', 'Astra', 'Viper'])
  assert.equal(tierDeAgente(mixto, 'Omen'), 'dominado')
  assert.equal(tierDeAgente(mixto, 'Astra'), 'solido')
  assert.equal(tierDeAgente(mixto, 'Viper'), 'aprendiendo')
  assert.equal(tierDeAgente(mixto, 'Jett'), null)

  const grupos = agentesPorTier(mixto)
  assert.deepEqual(grupos.dominado, ['Omen'])
  assert.deepEqual(grupos.solido, ['Astra'])
  assert.deepEqual(grupos.aprendiendo, ['Viper'])

  const db = ejemplo(true)
  const pDom = { ...db.perfiles[0], id: 'p-dom', agentes: ['Omen'], agentes_tiers: { Omen: 'dominado' as const } }
  const pApr = { ...db.perfiles[1], id: 'p-apr', agentes: ['Omen'], agentes_tiers: { Omen: 'aprendiendo' as const } }
  const asignados = sugerirJugadoresParaCompo(['Omen'], db.agentes, [pApr, pDom])
  assert.equal(asignados[0].perfil_id, 'p-dom')
})

test('detector de tilt y fatiga: separa sesiones del día y detecta caída en 4ª+ partida', () => {
  const db = ejemplo(false)
  const base = { rival: 'Ranked', mapa_id: db.mapas[0].id, tipo: 'Ranked' as const, ot: false, notas: '' }
  const partidas = [
    // Día 1: ganan 1ª y 2ª, pierden 3ª y 4ª
    { ...base, id: 'd1-1', fecha: '2026-12-20', favor: 13, contra: 8, creado: '2026-12-20T18:00:00Z' },
    { ...base, id: 'd1-2', fecha: '2026-12-20', favor: 13, contra: 9, creado: '2026-12-20T19:00:00Z' },
    { ...base, id: 'd1-3', fecha: '2026-12-20', favor: 8, contra: 13, creado: '2026-12-20T20:00:00Z' },
    { ...base, id: 'd1-4', fecha: '2026-12-20', favor: 6, contra: 13, creado: '2026-12-20T21:00:00Z' },
    // Día 2: ganan 1ª y 2ª, pierden 3ª y 4ª
    { ...base, id: 'd2-1', fecha: '2026-12-21', favor: 13, contra: 7, creado: '2026-12-21T18:00:00Z' },
    { ...base, id: 'd2-2', fecha: '2026-12-21', favor: 13, contra: 10, creado: '2026-12-21T19:00:00Z' },
    { ...base, id: 'd2-3', fecha: '2026-12-21', favor: 7, contra: 13, creado: '2026-12-21T20:00:00Z' },
    { ...base, id: 'd2-4', fecha: '2026-12-21', favor: 5, contra: 13, creado: '2026-12-21T21:00:00Z' },
  ]
  const res = analizarPartidasCoach(db, partidas)
  assert.equal(res.tilt.haySesionesMultiples, true)
  assert.equal(res.tilt.bloques[0].winrate, 100) // 1ª–2ª: 4/4
  assert.equal(res.tilt.bloques[2].winrate, 0) // 4ª+: 0/2
  assert.ok(res.hallazgos.some((h) => h.titulo.includes('Fatiga')))
})
