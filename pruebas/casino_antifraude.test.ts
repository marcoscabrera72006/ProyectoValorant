import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CONFIG_TORRE,
  calcularRecompensaPartida,
  clavesCobroPartida,
  generarMapaTorre,
  generarTableroMinas,
  multiplicadorDados,
  multiplicadorMinas,
  multiplicadorTorre,
  opcionesHiLo,
  partidaElegibleRecompensa,
  partidaYaCobrada,
  probabilidadDados,
  rtpTeoricoPlinko,
  type DificultadTorre,
  type FilasPlinko,
  type RiesgoPlinko,
} from '../src/lib/casino'

test('borrar y re-importar la misma partida con un UUID nuevo no permite volver a cobrarla', () => {
  const original = {
    id: 'uuid-original-1',
    riot_match_id: 'EU-MATCH-998877',
    fecha: '2026-12-26',
    mapa_id: 'haven-id',
    rival: 'Ranked (Dúo)',
    tipo: 'Ranked',
    favor: 13,
    contra: 9,
  }
  const stat = { kills: 22, deaths: 14, assists: 7, agente: 'Sova', acs: 260, adr: 165, hs_pct: 28, fk: 3, kast: 78 }
  const desglose = calcularRecompensaPartida(original, stat, true)
  const cobradas = new Set(desglose.clavesCobro)

  // Al borrar la partida y re-importarla, recibe un nuevo UUID local pero conserva riot_match_id y estadísticas
  const reimportada = { ...original, id: 'uuid-nuevo-2' }
  const clavesNuevas = clavesCobroPartida(reimportada, { k: 22, d: 14, a: 7, agente: 'Sova' })
  assert.equal(partidaYaCobrada(clavesNuevas, cobradas), true)

  // Incluso si alguien la metiera a mano sin riot_match_id con los mismos datos, la huella la bloquea
  const manualDuplicada = { ...original, id: 'uuid-manual-3', riot_match_id: null }
  const clavesManual = clavesCobroPartida(manualDuplicada, { k: 22, d: 14, a: 7, agente: 'Sova' })
  assert.equal(partidaYaCobrada(clavesManual, cobradas), true)
})

test('solo las partidas oficiales importadas de Riot (y no Deathmatch/Amistoso) dan Melocoins', () => {
  assert.equal(partidaElegibleRecompensa({ riot_match_id: 'abc-123', tipo: 'Ranked' }), true)
  assert.equal(partidaElegibleRecompensa({ riot_match_id: 'abc-123', tipo: 'Scrim' }), true)
  assert.equal(partidaElegibleRecompensa({ riot_match_id: 'abc-123', tipo: 'Amistoso' }), false)
  assert.equal(partidaElegibleRecompensa({ riot_match_id: null, tipo: 'Ranked' }), false)
  assert.equal(partidaElegibleRecompensa({ riot_match_id: '   ', tipo: 'Ranked' }), false)
})

test('Minas 5x5: coloca exactamente N minas y sus multiplicadores mantienen RTP equilibrado (~97 %)', () => {
  for (const n of [1, 3, 5, 10, 24]) {
    const t = generarTableroMinas(n)
    assert.equal(t.length, 25)
    assert.equal(t.filter(Boolean).length, n)
  }
  // Con 5 minas (20 seguras de 25 -> prob = 0.8), 1 acierto paga floor(0.97 / 0.8 * 100) / 100 = 1.21x (RTP <= 97 %)
  const m1 = multiplicadorMinas(5, 1)
  assert.equal(m1, 1.21)
  assert.ok(m1 * (20 / 25) <= 0.971)
  assert.ok(multiplicadorMinas(5, 4) > multiplicadorMinas(5, 3))
})

test('Plinko: las 9 combinaciones de filas y riesgo tienen RTP equilibrado entre 95 % y 97.5 %', () => {
  const filas: FilasPlinko[] = [8, 12, 16]
  const riesgos: RiesgoPlinko[] = ['bajo', 'medio', 'alto']
  for (const f of filas) {
    for (const r of riesgos) {
      const rtp = rtpTeoricoPlinko(f, r)
      assert.ok(rtp >= 0.95 && rtp <= 0.976, `Plinko ${f} ${r} fuera de rango RTP: ${rtp}`)
    }
  }
})

test('Torre, Dados y Hi-Lo mantienen RTP equilibrado (~97 %) sin huecos de economía', () => {
  // Torre: todas las dificultades respetan RTP <= 97 %
  for (const dif of ['facil', 'media', 'dificil', 'extrema'] as DificultadTorre[]) {
    const mapa = generarMapaTorre(dif)
    assert.equal(mapa.length, 9)
    const { columnas, trampas } = CONFIG_TORRE[dif]
    assert.ok(mapa.every((fila) => fila.length === columnas && fila.filter(Boolean).length === trampas))
    const prob1 = (columnas - trampas) / columnas
    const m1 = multiplicadorTorre(dif, 1)
    assert.ok(m1 * prob1 <= 0.971 && m1 * prob1 >= 0.95)
  }

  // Dados Over/Under: RTP <= 97 % en todo el espectro 2%..96%
  for (const u of [5, 25, 50, 75, 95]) {
    const pOver = probabilidadDados(u, 'over')
    const mOver = multiplicadorDados(pOver)
    assert.ok((pOver / 100) * mOver <= 0.971 && (pOver / 100) * mOver >= 0.95)
  }

  // Hi-Lo: ni el As ni el Rey dan opción gratuita al 100 %
  const asOps = opcionesHiLo({ palo: '♠', valor: 'A' })
  const reyOps = opcionesHiLo({ palo: '♥', valor: 'K' })
  assert.ok(asOps.alta.prob < 0.95 && asOps.alta.prob * asOps.alta.mult <= 0.971)
  assert.ok(reyOps.baja.prob < 0.95 && reyOps.baja.prob * reyOps.baja.mult <= 0.971)
})
