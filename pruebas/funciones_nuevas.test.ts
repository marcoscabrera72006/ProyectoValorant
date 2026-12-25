import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ejemplo } from '../src/data/ejemplo.ts'
import { analizarPartidasCoach } from '../src/lib/analiticaEquipo.ts'
import { calcularPoseLince, deformarRutasLince, POSE_NEUTRA_LINCE } from '../src/lib/animacionLince.ts'
import { generarMisionSemanal } from '../src/lib/misionSemanal.ts'
import { compararPorRango } from '../src/lib/rangos.ts'
import { analizarRivalDesdePartidas } from '../src/lib/scoutingRival.ts'
import { calcularRatingVlr, calcularTablaVlr, statsMarcadorVlr } from '../src/lib/statsVlr.ts'
import { prepararDatosTarjeta } from '../src/lib/tarjetaPartido.ts'
import { exportarResumenVodDiscord, formatearMarcaVod, parsearMarcaVod } from '../src/lib/vodReview.ts'
import type { Comentario, Partida, PartidaImportable, Perfil } from '../src/types.ts'

describe('scoutingRival', () => {
  it('detecta carry rival, mapas peligrosos y mapas sin jugar de la rotación', () => {
    const partidas: PartidaImportable[] = [
      {
        match_id: 'm1',
        fecha: '2026-12-20',
        mapa: 'Ascent',
        modo: 'Competitive',
        favor: 13,
        contra: 7,
        ot: false,
        rondas: 20,
        jugadores: [
          { riot_id: 'Carry#EUW', agente: 'Jett', mismo_equipo: true, k: 26, d: 12, a: 4, fk: 5, acs: 310, hs_pct: 34, adr: 195 },
          { riot_id: 'Support#EUW', agente: 'Omen', mismo_equipo: true, k: 14, d: 13, a: 11, fk: 1, acs: 190, hs_pct: 22, adr: 125 },
        ],
      },
      {
        match_id: 'm2',
        fecha: '2026-12-21',
        mapa: 'Ascent',
        modo: 'Competitive',
        favor: 13,
        contra: 9,
        ot: false,
        rondas: 22,
        jugadores: [
          { riot_id: 'Carry#EUW', agente: 'Jett', mismo_equipo: true, k: 24, d: 14, a: 3, fk: 4, acs: 290, hs_pct: 30, adr: 185 },
          { riot_id: 'Support#EUW', agente: 'Omen', mismo_equipo: true, k: 12, d: 14, a: 10, fk: 0, acs: 175, hs_pct: 20, adr: 120 },
        ],
      },
    ]

    const inf = analizarRivalDesdePartidas('Carry#EUW', partidas, ['Ascent', 'Lotus', 'Haven'])
    assert.equal(inf.carry?.nombre, 'Carry')
    assert.equal(inf.carry?.acsMedio, 300)
    assert.equal(inf.consejosMapa.ascent?.tipo, 'ban')
    assert.equal(inf.consejosMapa.lotus?.tipo, 'pick')
    assert.deepEqual(inf.mapasSinJugarRotacion, ['Lotus', 'Haven'])
  })
})

describe('sinergias y abridores en analiticaEquipo', () => {
  it('calcula winrate de parejas de agentes en 5v5 y ranking de abridores FK', () => {
    const db = ejemplo(true)
    const basePartida = (id: string, favor: number, contra: number): Partida => ({
      id,
      fecha: '2026-12-24',
      tipo: 'Scrim',
      mapa_id: db.mapas[0].id,
      rival: 'Rival',
      favor,
      contra,
      ot: false,
      notas: '',
      creado: '2026-12-24T20:00:00Z',
      resumen: {
        rondas: favor + contra,
        jugadores: [
          { riot_id: 'A#1', agente: 'Jett', mismo_equipo: true, k: 20, d: 12, a: 3, fk: 4, acs: 260, hs_pct: 25, adr: 170 },
          { riot_id: 'B#1', agente: 'Omen', mismo_equipo: true, k: 15, d: 12, a: 8, fk: 1, acs: 210, hs_pct: 22, adr: 140 },
        ],
      },
    })

    const res = analizarPartidasCoach(db, [
      basePartida('s1', 13, 8),
      basePartida('s2', 13, 10),
      basePartida('s3', 13, 9),
    ])
    const combo = res.sinergiasAgentes.find((s) => s.agenteA === 'Jett' && s.agenteB === 'Omen')
    assert.ok(combo)
    assert.equal(combo.winrate, 100)
    assert.equal(combo.partidas, 3)
    assert.ok(res.hallazgos.some((h) => h.titulo.includes('Jett + Omen')))
  })
})

describe('vodReview', () => {
  it('formatea, parsea y exporta marcas con causa raíz y mención', () => {
    const raw = formatearMarcaVod('Esperar flash antes de salir', 'Spacing', 'Burgui')
    const comentario: Comentario = {
      id: 'c1',
      objeto_tipo: 'vod',
      objeto_id: 'v1',
      perfil_id: 'p1',
      texto: raw,
      segundo: 258,
      creado: '2026-12-24T20:00:00Z',
    }
    const marca = parsearMarcaVod(comentario)
    assert.equal(marca.causa, 'Spacing')
    assert.equal(marca.mencion, 'Burgui')
    assert.equal(marca.cuerpo, 'Esperar flash antes de salir')

    const md = exportarResumenVodDiscord('Retake B Ascent', [marca])
    assert.ok(md.includes('`04:18`'))
    assert.ok(md.includes('**[Spacing]**'))
    assert.ok(md.includes('@Burgui'))
  })
})

describe('misionSemanal', () => {
  it('detecta % HS bajo reciente y propone misión de Headshot + Microshot', () => {
    const db = ejemplo(true)
    const perfil: Perfil = {
      ...db.perfiles[0],
      id: 'perf-hs',
      riot_id: 'TestHS#EM',
    }
    const mk = (id: string, hs: number): Partida => ({
      id,
      fecha: '2026-12-24',
      tipo: 'Ranked',
      mapa_id: db.mapas[0].id,
      rival: 'Ranked',
      favor: 13,
      contra: 10,
      ot: false,
      notas: '',
      creado: '2026-12-24T20:00:00Z',
      resumen: {
        rondas: 23,
        jugadores: [
          { riot_id: 'TestHS#EM', perfil_id: 'perf-hs', agente: 'Jett', mismo_equipo: true, k: 18, d: 15, a: 4, fk: 2, acs: 215, hs_pct: hs, adr: 145 },
        ],
      },
    })
    db.partidas = [mk('p1', 15), mk('p2', 17), mk('p3', 16)]

    const mision = generarMisionSemanal(db, perfil)
    assert.equal(mision.id, 'mision-hs')
    assert.equal(mision.sugerencia.metrica, 'hs')
    assert.equal(mision.modoAimRecomendado, 'Microshot')
  })
})

describe('tarjetaPartido', () => {
  it('ordena el quinteto por ACS y marca exclusivamente al #1 como MVP', () => {
    const db = ejemplo(true)
    const partida: Partida = {
      id: 't1',
      fecha: '2026-12-24',
      tipo: 'Torneo',
      mapa_id: db.mapas[0].id,
      rival: 'Los Boquerones',
      favor: 13,
      contra: 9,
      ot: false,
      notas: '',
      creado: '2026-12-24T21:00:00Z',
      resumen: {
        rondas: 22,
        jugadores: [
          { riot_id: 'A#1', agente: 'Omen', mismo_equipo: true, k: 14, d: 13, a: 9, fk: 1, acs: 190, hs_pct: 20, adr: 130 },
          { riot_id: 'B#1', agente: 'Jett', mismo_equipo: true, k: 27, d: 11, a: 3, fk: 6, acs: 330, hs_pct: 31, adr: 210 },
          { riot_id: 'R#1', agente: 'Raze', mismo_equipo: false, k: 19, d: 18, a: 2, fk: 3, acs: 250, hs_pct: 25, adr: 160 },
        ],
      },
    }

    const datos = prepararDatosTarjeta(db, partida, [])
    assert.equal(datos.resultado, 'VICTORIA')
    assert.equal(datos.jugadores.length, 2)
    assert.equal(datos.jugadores[0].agente, 'Jett')
    assert.equal(datos.jugadores[0].esMvp, true)
    assert.equal(datos.jugadores[1].esMvp, false)
  })
})

describe('statsVlr', () => {
  it('calcula Rating VLR, KPR, APR, FK:FD, KAST y KMAX agregados por jugador', () => {
    const db = ejemplo(true)
    const p1 = db.perfiles[0]
    const partida: Partida = {
      id: 'vlr-1',
      fecha: '2026-12-25',
      tipo: 'Scrim',
      mapa_id: db.mapas[0].id,
      rival: 'VCT',
      favor: 13,
      contra: 9,
      ot: false,
      notas: '',
      creado: '2026-12-25T20:00:00Z',
      resumen: {
        rondas: 22,
        jugadores: [
          {
            riot_id: p1.riot_id,
            perfil_id: p1.id,
            agente: 'Jett',
            mismo_equipo: true,
            k: 26,
            d: 14,
            a: 5,
            hs_pct: 32,
            adr: 192,
            acs: 310,
            fk: 5,
            fd: 2,
            kast: 82,
            dpr: 0.64,
            apr: 0.23,
          },
        ],
      },
    }

    const rFila = statsMarcadorVlr(partida.resumen!.jugadores[0], 22)
    assert.equal(rFila.kdDiff, 12)
    assert.equal(rFila.fkDiff, 3)
    assert.ok(rFila.rating > 1.3)

    const tabla = calcularTablaVlr(db, [partida])
    const fila = tabla.find((x) => x.perfil.id === p1.id)!
    assert.equal(fila.kMax, 26)
    assert.equal(fila.fkFdRatio, 2.5)
    assert.equal(fila.kast, 82)
    assert.equal(fila.agentesTop[0]?.agente, 'Jett')
    assert.equal(fila.agentesTop[0]?.pct, 100)

    const rBase = calcularRatingVlr({ acs: 200, kpr: 0.72, apr: 0.25, dpr: 0.72, kast: 70, fk: 2, fd: 2, rondas: 22 })
    assert.ok(rBase >= 0.9 && rBase <= 1.1)
  })
})

describe('compararPorRango', () => {
  it('ordena de mayor a menor rango, desempata por RR y pico, y deja sin clasificar al final', () => {
    const lista = [
      { nombre: 'SinRango', rango: null, rr: null, rango_pico: 'Oro 1' as const },
      { nombre: 'Dia1Bajo', rango: 'Diamante 1' as const, rr: 20, rango_pico: 'Diamante 2' as const },
      { nombre: 'Inmo', rango: 'Inmortal 1' as const, rr: 45, rango_pico: 'Inmortal 2' as const },
      { nombre: 'Dia1Alto', rango: 'Diamante 1' as const, rr: 97, rango_pico: 'Diamante 3' as const },
      { nombre: 'SinNada', rango: null, rr: null, rango_pico: null },
    ]
    const ordenados = [...lista].sort(compararPorRango).map((p) => p.nombre)
    assert.deepEqual(ordenados, ['Inmo', 'Dia1Alto', 'Dia1Bajo', 'SinRango', 'SinNada'])
  })
})

describe('animacionLince (malla continua sin cortes)', () => {
  it('deforma las 11 rutas sin NaN desde la formación hasta el rugido y reposo vivo', () => {
    const neutras = deformarRutasLince(POSE_NEUTRA_LINCE)
    assert.equal(neutras.length, 11)
    for (const d of neutras) {
      assert.ok(d.startsWith('M') && d.endsWith('Z'))
      assert.ok(!d.includes('NaN'))
    }

    for (const t of [0, 0.35, 0.75, 1.26, 1.8, 3.2, 7.5]) {
      const pose = calcularPoseLince(t, t === 3.2 ? 0.42 : null, 0.4, -0.3)
      const rutas = deformarRutasLince(pose)
      assert.equal(rutas.length, 11)
      for (const d of rutas) {
        assert.ok(!d.includes('NaN'))
      }
    }
  })
})
