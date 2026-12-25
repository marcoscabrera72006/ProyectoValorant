import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AGENTES, ROLES } from '../src/data/juego.ts'
import {
  calcularCoberturaRoles,
  detectarAlertasCobertura,
  recomendarQuintetosMapa,
} from '../src/lib/coberturaEquipo.ts'
import type { Agente, Composicion, Mapa, Perfil } from '../src/types.ts'

const CATALOGO: Agente[] = ROLES.flatMap((rol) =>
  AGENTES[rol].map((nombre) => ({ id: `ag-${nombre}`, nombre, rol })),
)

function crearPerfil(
  id: string,
  nombre: string,
  rol_principal: Perfil['rol_principal'],
  agentes_tiers: Perfil['agentes_tiers'],
): Perfil {
  return {
    id,
    nombre,
    riot_id: `${nombre}#EM`,
    rol_principal,
    rol_secundario: 'Flex',
    rango: 'Diamante 2',
    rr: 50,
    pico_rango: 'Ascendente 1',
    agentes: Object.keys(agentes_tiers ?? {}),
    agentes_tiers,
    agente_main: null,
    foto_url: null,
    tarjeta_id: null,
    dpi: 800,
    sensibilidad: 0.3,
    notas: '',
    creado: '2026-12-01T00:00:00Z',
  }
}

const PLANTILLA: Perfil[] = [
  crearPerfil('p1', 'Melo', 'Duelista', { Jett: 'dominado', Raze: 'solido' }),
  crearPerfil('p2', 'Burgui', 'Iniciador', { Sova: 'dominado', Fade: 'solido', 'KAY/O': 'aprendiendo' }),
  crearPerfil('p3', 'Karti', 'Controlador', { Omen: 'dominado', Viper: 'solido' }),
  crearPerfil('p4', 'Lince', 'Centinela', { Killjoy: 'dominado', Cypher: 'solido' }),
  crearPerfil('p5', 'Gadi', 'Flex', { 'KAY/O': 'dominado', Breach: 'solido', Omen: 'solido' }),
]

const ASCENT: Mapa = {
  id: 'm-ascent',
  nombre: 'Ascent',
  en_rotacion: true,
  descripcion: 'Mapa clásico de medio',
  notas: '',
  creado: '2026-12-01T00:00:00Z',
}

describe('calcularCoberturaRoles', () => {
  it('agrupa agentes cubiertos y jugadores fuertes en los 4 roles tácticos', () => {
    const res = calcularCoberturaRoles(PLANTILLA, CATALOGO)
    assert.equal(res.length, 4)
    const control = res.find((r) => r.rol === 'Controlador')!
    assert.equal(control.jugadoresFuertes.length, 2) // Karti y Gadi tienen Omen dom/solido
    const omen = control.agentesCubiertos.find((a) => a.agente === 'Omen')!
    assert.equal(omen.fuertes, 2)
    assert.equal(omen.jugadores[0].tier, 'dominado')
  })
})

describe('detectarAlertasCobertura', () => {
  it('avisa cuando un rol o un agente recurrente en composiciones depende de un solo jugador', () => {
    const lotus: Mapa = { ...ASCENT, id: 'm-lotus', nombre: 'Lotus' }
    const compos: Composicion[] = [
      {
        id: 'c1',
        mapa_id: ASCENT.id,
        nombre: 'Estándar Ascent',
        notas: '',
        creado: '2026-12-01',
        huecos: [
          { agente: 'Jett', perfil_id: 'p1' },
          { agente: 'Sova', perfil_id: 'p2' },
          { agente: 'KAY/O', perfil_id: 'p5' },
          { agente: 'Omen', perfil_id: 'p3' },
          { agente: 'Killjoy', perfil_id: 'p4' },
        ],
      },
      {
        id: 'c2',
        mapa_id: lotus.id,
        nombre: 'Estándar Lotus',
        notas: '',
        creado: '2026-12-02',
        huecos: [
          { agente: 'Raze', perfil_id: 'p1' },
          { agente: 'Fade', perfil_id: 'p2' },
          { agente: 'Viper', perfil_id: 'p3' },
          { agente: 'Omen', perfil_id: 'p5' },
          { agente: 'Killjoy', perfil_id: 'p4' },
        ],
      },
    ]

    const alertas = detectarAlertasCobertura({
      perfiles: PLANTILLA,
      agentes: CATALOGO,
      mapas: [ASCENT, lotus],
      composiciones: compos,
    })

    // Killjoy se usa en 2 mapas y solo Lince la tiene en Dominado/Sólido
    assert.ok(alertas.some((a) => a.id === 'ag-unico-Killjoy'))
    // Centinela solo tiene 1 jugador fuerte en toda la plantilla de 5
    assert.ok(alertas.some((a) => a.id === 'rol-unico-Centinela'))
  })
})

describe('recomendarQuintetosMapa', () => {
  it('asigna el quinteto activo maximizando el índice de confort y priorizando el pool dominado', () => {
    const compoPropia: Composicion = {
      id: 'c-ascent',
      mapa_id: ASCENT.id,
      nombre: 'Ascent Principal',
      notas: '',
      creado: '2026-12-01',
      huecos: [
        { agente: 'Jett', perfil_id: null },
        { agente: 'Sova', perfil_id: null },
        { agente: 'KAY/O', perfil_id: null },
        { agente: 'Omen', perfil_id: null },
        { agente: 'Killjoy', perfil_id: null },
      ],
    }

    const recs = recomendarQuintetosMapa({
      mapa: ASCENT,
      quinteto: PLANTILLA,
      catalogo: CATALOGO,
      composEquipo: [compoPropia],
    })

    assert.ok(recs.length >= 1)
    assert.equal(recs[0].nombre, 'Ascent Principal')
    assert.equal(recs[0].confort, 100) // Los 5 tienen exactamente esos 5 agentes en 'dominado'
    assert.equal(recs[0].dominados, 5)
  })
})
