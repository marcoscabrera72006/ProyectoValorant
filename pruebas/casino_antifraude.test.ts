import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  calcularRecompensaPartida,
  clavesCobroPartida,
  partidaElegibleRecompensa,
  partidaYaCobrada,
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
