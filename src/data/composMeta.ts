/**
 * Composiciones meta, pickrate de agentes y partidos profesionales por mapa (VLR.gg Tier 1/2).
 * Generado automáticamente con `npm run compos:vlr`.
 */
export interface PartidoMetaVlr {
  equipo: string
  rival: string
  marcador: string
  gano: boolean
  fecha: string
  parche: string
  torneo: string
  url: string
}

export interface PresetCompoMeta {
  nombre: string
  agentes: string[]
  /** % de aparición sobre las composiciones analizadas en ese mapa. */
  uso: number | null
  veces: number
  totalMapa: number
  /** % de victorias en la muestra. */
  winrate: number | null
  fuente: 'VLR.gg Tier 1/2'
  partidos: PartidoMetaVlr[]
}

export interface PickrateAgenteMapa {
  agente: string
  veces: number
  /** % de aparición sobre las composiciones jugadas en ese mapa. */
  uso: number
}

export const META_ACTUALIZADO = '2026-12-23'
export const META_PARTIDAS_ANALIZADAS = 128
export const META_TORNEOS: string[] = [
  "SEN City Classic 2026",
  "Valorant Champions 2026",
  "VCT 2026 Americas Stage 2",
  "VCT 2026 Pacific Stage 2",
  "VCT 2026 EMEA Stage 2",
  "VCT 2026 China Stage 2"
]

export const COMPOS_META: Record<string, PresetCompoMeta[]> = {
  "Abyss": [
    {
      "nombre": "Meta #1 (Abyss)",
      "agentes": [
        "Harbor",
        "Omen",
        "Sova",
        "Waylay",
        "Yoru"
      ],
      "uso": 14,
      "veces": 8,
      "totalMapa": 56,
      "winrate": 88,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "LOUD",
          "rival": "FNATIC",
          "marcador": "13-11",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803552/fnatic-vs-loud-sen-city-classic-2026-d2"
        },
        {
          "equipo": "LOUD",
          "rival": "Sentinels",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-12-18",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803550/sentinels-vs-loud-sen-city-classic-2026-d1"
        },
        {
          "equipo": "T1",
          "rival": "G2 Esports",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-10-11",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754741/g2-esports-vs-t1-valorant-champions-2026-lr2"
        },
        {
          "equipo": "JD Gaming",
          "rival": "T1",
          "marcador": "13-3",
          "gano": true,
          "fecha": "2026-10-02",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753447/t1-vs-jd-gaming-valorant-champions-2026-elim-a"
        },
        {
          "equipo": "LOUD",
          "rival": "NRG",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-09-05",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734314/nrg-vs-loud-vct-2026-americas-stage-2-lbf"
        },
        {
          "equipo": "LOUD",
          "rival": "G2 Esports",
          "marcador": "13-3",
          "gano": true,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734313/g2-esports-vs-loud-vct-2026-americas-stage-2-lr3"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Abyss)",
      "agentes": [
        "Astra",
        "Harbor",
        "Neon",
        "Sova",
        "Waylay"
      ],
      "uso": 13,
      "veces": 7,
      "totalMapa": 56,
      "winrate": 57,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "G2 Esports",
          "rival": "T1",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-10-11",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754741/g2-esports-vs-t1-valorant-champions-2026-lr2"
        },
        {
          "equipo": "G2 Esports",
          "rival": "Team Vitality",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-10-10",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754734/g2-esports-vs-team-vitality-valorant-champions-2026-ubsf"
        },
        {
          "equipo": "G2 Esports",
          "rival": "100 Thieves",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-10-08",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754730/100-thieves-vs-g2-esports-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "G2 Esports",
          "rival": "Team Liquid",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-10-03",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753458/g2-esports-vs-team-liquid-valorant-champions-2026-decider-c"
        },
        {
          "equipo": "G2 Esports",
          "rival": "LOUD",
          "marcador": "3-13",
          "gano": false,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734313/g2-esports-vs-loud-vct-2026-americas-stage-2-lr3"
        },
        {
          "equipo": "G2 Esports",
          "rival": "LEVIATÁN",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-30",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734311/leviat-n-vs-g2-esports-vct-2026-americas-stage-2-lr2"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Abyss)",
      "agentes": [
        "Cypher",
        "Omen",
        "Sova",
        "Waylay",
        "Yoru"
      ],
      "uso": 11,
      "veces": 6,
      "totalMapa": 56,
      "winrate": 33,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Nongshim RedForce",
          "rival": "Global Esports",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742481/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-gf"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "Global Esports",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742480/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-ubf"
        },
        {
          "equipo": "KIWOOM DRX",
          "rival": "T1",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-28",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742483/kiwoom-drx-vs-t1-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "KIWOOM DRX",
          "rival": "Global Esports",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-08-26",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742477/global-esports-vs-kiwoom-drx-vct-2026-pacific-stage-2-ur1"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "Paper Rex",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-08-26",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742476/paper-rex-vs-nongshim-redforce-vct-2026-pacific-stage-2-ur1"
        },
        {
          "equipo": "BBL Esports",
          "rival": "Fire Flux Esports",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731406/bbl-esports-vs-fire-flux-esports-vct-2026-emea-stage-2-lr2"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Abyss)",
      "agentes": [
        "Astra",
        "Omen",
        "Sova",
        "Waylay",
        "Yoru"
      ],
      "uso": 5,
      "veces": 3,
      "totalMapa": 56,
      "winrate": 67,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Global Esports",
          "rival": "Nongshim RedForce",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742481/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-gf"
        },
        {
          "equipo": "Global Esports",
          "rival": "Nongshim RedForce",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742480/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-ubf"
        },
        {
          "equipo": "Global Esports",
          "rival": "KIWOOM DRX",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-26",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742477/global-esports-vs-kiwoom-drx-vct-2026-pacific-stage-2-ur1"
        }
      ]
    }
  ],
  "Bind": [
    {
      "nombre": "Meta #1 (Bind)",
      "agentes": [
        "Fade",
        "Harbor",
        "Neon",
        "Phoenix",
        "Viper"
      ],
      "uso": 50,
      "veces": 2,
      "totalMapa": 4,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Sentinels",
          "rival": "FNATIC",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803553/sentinels-vs-fnatic-sen-city-classic-2026-d2"
        },
        {
          "equipo": "Sentinels",
          "rival": "LOUD",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-12-18",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803550/sentinels-vs-loud-sen-city-classic-2026-d1"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Bind)",
      "agentes": [
        "Brimstone",
        "Chamber",
        "Skye",
        "Viper",
        "Waylay"
      ],
      "uso": 50,
      "veces": 2,
      "totalMapa": 4,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "FNATIC",
          "rival": "Sentinels",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803553/sentinels-vs-fnatic-sen-city-classic-2026-d2"
        },
        {
          "equipo": "LOUD",
          "rival": "Sentinels",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-12-18",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803550/sentinels-vs-loud-sen-city-classic-2026-d1"
        }
      ]
    }
  ],
  "Corrode": [
    {
      "nombre": "Meta #1 (Corrode)",
      "agentes": [
        "Chamber",
        "Fade",
        "Neon",
        "Omen",
        "Sage"
      ],
      "uso": 38,
      "veces": 3,
      "totalMapa": 8,
      "winrate": 67,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "100 Thieves",
          "rival": "FNATIC",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803557/100-thieves-vs-fnatic-sen-city-classic-2026-gf"
        },
        {
          "equipo": "LOUD",
          "rival": "FNATIC",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803552/fnatic-vs-loud-sen-city-classic-2026-d2"
        },
        {
          "equipo": "100 Thieves",
          "rival": "FNATIC",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803551/fnatic-vs-100-thieves-sen-city-classic-2026-d1"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Corrode)",
      "agentes": [
        "Chamber",
        "Fade",
        "Neon",
        "Omen",
        "Viper"
      ],
      "uso": 38,
      "veces": 3,
      "totalMapa": 8,
      "winrate": 67,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "FNATIC",
          "rival": "100 Thieves",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803557/100-thieves-vs-fnatic-sen-city-classic-2026-gf"
        },
        {
          "equipo": "FNATIC",
          "rival": "Sentinels",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803556/sentinels-vs-fnatic-sen-city-classic-2026-sf"
        },
        {
          "equipo": "FNATIC",
          "rival": "LOUD",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803552/fnatic-vs-loud-sen-city-classic-2026-d2"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Corrode)",
      "agentes": [
        "Chamber",
        "Fade",
        "Neon",
        "Omen",
        "Phoenix"
      ],
      "uso": 13,
      "veces": 1,
      "totalMapa": 8,
      "winrate": 0,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Sentinels",
          "rival": "FNATIC",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803556/sentinels-vs-fnatic-sen-city-classic-2026-sf"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Corrode)",
      "agentes": [
        "Fade",
        "Omen",
        "Phoenix",
        "Viper",
        "Waylay"
      ],
      "uso": 13,
      "veces": 1,
      "totalMapa": 8,
      "winrate": 0,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "FNATIC",
          "rival": "100 Thieves",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803551/fnatic-vs-100-thieves-sen-city-classic-2026-d1"
        }
      ]
    }
  ],
  "Haven": [
    {
      "nombre": "Meta #1 (Haven)",
      "agentes": [
        "Cypher",
        "Neon",
        "Omen",
        "Phoenix",
        "Sova"
      ],
      "uso": 23,
      "veces": 21,
      "totalMapa": 92,
      "winrate": 52,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Sentinels",
          "rival": "100 Thieves",
          "marcador": "1-13",
          "gano": false,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803555/sentinels-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "100 Thieves",
          "rival": "Sentinels",
          "marcador": "13-1",
          "gano": true,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803555/sentinels-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "Sentinels",
          "rival": "FNATIC",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803553/sentinels-vs-fnatic-sen-city-classic-2026-d2"
        },
        {
          "equipo": "Sentinels",
          "rival": "LOUD",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-12-18",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803550/sentinels-vs-loud-sen-city-classic-2026-d1"
        },
        {
          "equipo": "100 Thieves",
          "rival": "NRG",
          "marcador": "13-4",
          "gano": true,
          "fecha": "2026-10-11",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754740/nrg-vs-100-thieves-valorant-champions-2026-lr2"
        },
        {
          "equipo": "Karmine Corp",
          "rival": "Nongshim RedForce",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-10-03",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753463/karmine-corp-vs-nongshim-redforce-valorant-champions-2026-decider-d"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Haven)",
      "agentes": [
        "Chamber",
        "Neon",
        "Omen",
        "Phoenix",
        "Sova"
      ],
      "uso": 13,
      "veces": 12,
      "totalMapa": 92,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "LOUD",
          "rival": "FNATIC",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803552/fnatic-vs-loud-sen-city-classic-2026-d2"
        },
        {
          "equipo": "LOUD",
          "rival": "Sentinels",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-12-18",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803550/sentinels-vs-loud-sen-city-classic-2026-d1"
        },
        {
          "equipo": "NRG",
          "rival": "100 Thieves",
          "marcador": "4-13",
          "gano": false,
          "fecha": "2026-10-11",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754740/nrg-vs-100-thieves-valorant-champions-2026-lr2"
        },
        {
          "equipo": "NRG",
          "rival": "LOUD",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-10-10",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754735/nrg-vs-loud-valorant-champions-2026-ubsf"
        },
        {
          "equipo": "LOUD",
          "rival": "100 Thieves",
          "marcador": "12-14",
          "gano": false,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734308/100-thieves-vs-loud-vct-2026-americas-stage-2-gf"
        },
        {
          "equipo": "NRG",
          "rival": "LOUD",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-09-05",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734314/nrg-vs-loud-vct-2026-americas-stage-2-lbf"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Haven)",
      "agentes": [
        "Cypher",
        "Neon",
        "Omen",
        "Sova",
        "Yoru"
      ],
      "uso": 7,
      "veces": 6,
      "totalMapa": 92,
      "winrate": 67,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "T1",
          "rival": "Global Esports",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-09-05",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742487/global-esports-vs-t1-vct-2026-pacific-stage-2-lbf"
        },
        {
          "equipo": "T1",
          "rival": "VARREL",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742486/varrel-vs-t1-vct-2026-pacific-stage-2-lr3"
        },
        {
          "equipo": "T1",
          "rival": "DetonatioN FocusMe",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-08-23",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730552/t1-vs-detonation-focusme-vct-2026-pacific-stage-2-lr3"
        },
        {
          "equipo": "T1",
          "rival": "Nongshim RedForce",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730544/t1-vs-nongshim-redforce-vct-2026-pacific-stage-2-ubsf"
        },
        {
          "equipo": "KIWOOM DRX",
          "rival": "Sharper Esports",
          "marcador": "13-2",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730543/kiwoom-drx-vs-sharper-esports-vct-2026-pacific-stage-2-ubsf"
        },
        {
          "equipo": "ZETA DIVISION",
          "rival": "Xipto Esports",
          "marcador": "13-11",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730548/zeta-division-vs-xipto-esports-vct-2026-pacific-stage-2-lr1"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Haven)",
      "agentes": [
        "Killjoy",
        "Neon",
        "Omen",
        "Sova",
        "Yoru"
      ],
      "uso": 7,
      "veces": 6,
      "totalMapa": 92,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Nongshim RedForce",
          "rival": "Team Vitality",
          "marcador": "12-14",
          "gano": false,
          "fecha": "2026-10-08",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754731/team-vitality-vs-nongshim-redforce-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "Karmine Corp",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-10-03",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753463/karmine-corp-vs-nongshim-redforce-valorant-champions-2026-decider-d"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "Global Esports",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742481/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-gf"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "Global Esports",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742480/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-ubf"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "T1",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730544/t1-vs-nongshim-redforce-vct-2026-pacific-stage-2-ubsf"
        },
        {
          "equipo": "Sharper Esports",
          "rival": "KIWOOM DRX",
          "marcador": "2-13",
          "gano": false,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730543/kiwoom-drx-vs-sharper-esports-vct-2026-pacific-stage-2-ubsf"
        }
      ]
    }
  ],
  "Lotus": [
    {
      "nombre": "Meta #1 (Lotus)",
      "agentes": [
        "Chamber",
        "Fade",
        "Neon",
        "Omen",
        "Viper"
      ],
      "uso": 21,
      "veces": 23,
      "totalMapa": 110,
      "winrate": 65,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "100 Thieves",
          "rival": "FNATIC",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803557/100-thieves-vs-fnatic-sen-city-classic-2026-gf"
        },
        {
          "equipo": "LOUD",
          "rival": "100 Thieves",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803554/loud-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "100 Thieves",
          "rival": "LOUD",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803554/loud-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "LOUD",
          "rival": "Team Vitality",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-10-16",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754736/team-vitality-vs-loud-valorant-champions-2026-ubf"
        },
        {
          "equipo": "T1",
          "rival": "G2 Esports",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-10-11",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754741/g2-esports-vs-t1-valorant-champions-2026-lr2"
        },
        {
          "equipo": "T1",
          "rival": "Paper Rex",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-10-09",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754739/t1-vs-paper-rex-valorant-champions-2026-lr1"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Lotus)",
      "agentes": [
        "Fade",
        "Omen",
        "Raze",
        "Viper",
        "Vyse"
      ],
      "uso": 15,
      "veces": 17,
      "totalMapa": 110,
      "winrate": 47,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "NRG",
          "rival": "T1",
          "marcador": "13-11",
          "gano": true,
          "fecha": "2026-10-07",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754732/nrg-vs-t1-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "NRG",
          "rival": "LOUD",
          "marcador": "3-13",
          "gano": false,
          "fecha": "2026-09-05",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734314/nrg-vs-loud-vct-2026-americas-stage-2-lbf"
        },
        {
          "equipo": "VARREL",
          "rival": "T1",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-09-04",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742486/varrel-vs-t1-vct-2026-pacific-stage-2-lr3"
        },
        {
          "equipo": "MIBR",
          "rival": "LOUD",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-08-30",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734312/loud-vs-mibr-vct-2026-americas-stage-2-lr2"
        },
        {
          "equipo": "MIBR",
          "rival": "Evil Geniuses",
          "marcador": "16-18",
          "gano": false,
          "fecha": "2026-08-29",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734310/mibr-vs-evil-geniuses-vct-2026-americas-stage-2-lr1"
        },
        {
          "equipo": "VARREL",
          "rival": "Paper Rex",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-08-29",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742484/varrel-vs-paper-rex-vct-2026-pacific-stage-2-lr2"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Lotus)",
      "agentes": [
        "Cypher",
        "Fade",
        "Neon",
        "Omen",
        "Raze"
      ],
      "uso": 7,
      "veces": 8,
      "totalMapa": 110,
      "winrate": 38,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "QT DIG∞",
          "rival": "DetonatioN FocusMe",
          "marcador": "14-12",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730547/detonation-focusme-vs-qt-dig-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "Joblife",
          "rival": "Fire Flux Esports",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-08-16",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729682/fire-flux-esports-vs-joblife-vct-2026-emea-stage-2-lr3"
        },
        {
          "equipo": "Eternal Fire",
          "rival": "Eintracht Frankfurt",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-08-16",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729681/eternal-fire-vs-eintracht-frankfurt-vct-2026-emea-stage-2-lr3"
        },
        {
          "equipo": "Eternal Fire",
          "rival": "FUT Esports",
          "marcador": "13-15",
          "gano": false,
          "fecha": "2026-08-15",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729672/fut-esports-vs-eternal-fire-vct-2026-emea-stage-2-ubsf"
        },
        {
          "equipo": "All Gamers",
          "rival": "Xi Lai Gaming",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-08-15",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724640/xi-lai-gaming-vs-all-gamers-vct-2026-china-stage-2-ubqf"
        },
        {
          "equipo": "Joblife",
          "rival": "FNATIC",
          "marcador": "13-11",
          "gano": true,
          "fecha": "2026-08-14",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729680/joblife-vs-fnatic-vct-2026-emea-stage-2-lr2"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Lotus)",
      "agentes": [
        "Neon",
        "Omen",
        "Raze",
        "Skye",
        "Vyse"
      ],
      "uso": 5,
      "veces": 6,
      "totalMapa": 110,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Nongshim RedForce",
          "rival": "Global Esports",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742481/nongshim-redforce-vs-global-esports-vct-2026-pacific-stage-2-gf"
        },
        {
          "equipo": "Enterprise Esports",
          "rival": "Team Liquid",
          "marcador": "4-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731404/enterprise-esports-vs-team-liquid-vct-2026-emea-stage-2-lr2"
        },
        {
          "equipo": "Enterprise Esports",
          "rival": "Karmine Corp",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-08-21",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731399/karmine-corp-vs-enterprise-esports-vct-2026-emea-stage-2-ubsf"
        },
        {
          "equipo": "Enterprise Esports",
          "rival": "Team Vitality",
          "marcador": "13-4",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731397/team-vitality-vs-enterprise-esports-vct-2026-emea-stage-2-ur1"
        },
        {
          "equipo": "Enterprise Esports",
          "rival": "Fire Flux Esports",
          "marcador": "15-13",
          "gano": true,
          "fecha": "2026-08-15",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729673/fire-flux-esports-vs-enterprise-esports-vct-2026-emea-stage-2-ubsf"
        },
        {
          "equipo": "Enterprise Esports",
          "rival": "Gentle Mates",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-08-09",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729671/gentle-mates-vs-enterprise-esports-vct-2026-emea-stage-2-ubqf"
        }
      ]
    }
  ],
  "Summit": [
    {
      "nombre": "Meta #1 (Summit)",
      "agentes": [
        "Chamber",
        "Fade",
        "Neon",
        "Omen",
        "Sage"
      ],
      "uso": 15,
      "veces": 14,
      "totalMapa": 94,
      "winrate": 64,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Sentinels",
          "rival": "100 Thieves",
          "marcador": "4-13",
          "gano": false,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803555/sentinels-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "LOUD",
          "rival": "100 Thieves",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803554/loud-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "Sentinels",
          "rival": "FNATIC",
          "marcador": "14-12",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803553/sentinels-vs-fnatic-sen-city-classic-2026-d2"
        },
        {
          "equipo": "FNATIC",
          "rival": "Sentinels",
          "marcador": "12-14",
          "gano": false,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803553/sentinels-vs-fnatic-sen-city-classic-2026-d2"
        },
        {
          "equipo": "LOUD",
          "rival": "Team Vitality",
          "marcador": "13-11",
          "gano": true,
          "fecha": "2026-10-18",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754737/loud-vs-team-vitality-valorant-champions-2026-gf"
        },
        {
          "equipo": "LOUD",
          "rival": "Team Vitality",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-10-16",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754736/team-vitality-vs-loud-valorant-champions-2026-ubf"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Summit)",
      "agentes": [
        "Chamber",
        "Fade",
        "Harbor",
        "Neon",
        "Sage"
      ],
      "uso": 10,
      "veces": 9,
      "totalMapa": 94,
      "winrate": 67,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "100 Thieves",
          "rival": "Sentinels",
          "marcador": "13-4",
          "gano": true,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803555/sentinels-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "100 Thieves",
          "rival": "LOUD",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-12-19",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803554/loud-vs-100-thieves-sen-city-classic-2026-d2"
        },
        {
          "equipo": "100 Thieves",
          "rival": "Team Vitality",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-10-17",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754743/team-vitality-vs-100-thieves-valorant-champions-2026-lbf"
        },
        {
          "equipo": "100 Thieves",
          "rival": "G2 Esports",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-10-16",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754742/100-thieves-vs-g2-esports-valorant-champions-2026-lr3"
        },
        {
          "equipo": "100 Thieves",
          "rival": "Nongshim RedForce",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-10-09",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754738/100-thieves-vs-nongshim-redforce-valorant-champions-2026-lr1"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "100 Thieves",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-10-09",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754738/100-thieves-vs-nongshim-redforce-valorant-champions-2026-lr1"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Summit)",
      "agentes": [
        "Cypher",
        "Fade",
        "Omen",
        "Phoenix",
        "Waylay"
      ],
      "uso": 5,
      "veces": 5,
      "totalMapa": 94,
      "winrate": 100,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "TYLOO",
          "rival": "Team Liquid",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-10-01",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753457/tyloo-vs-team-liquid-valorant-champions-2026-elim-c"
        },
        {
          "equipo": "TYLOO",
          "rival": "JD Gaming",
          "marcador": "13-2",
          "gano": true,
          "fecha": "2026-08-23",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724645/jd-gaming-vs-tyloo-vct-2026-china-stage-2-gf"
        },
        {
          "equipo": "TYLOO",
          "rival": "Bilibili Gaming",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724651/bilibili-gaming-vs-tyloo-vct-2026-china-stage-2-lbf"
        },
        {
          "equipo": "TYLOO",
          "rival": "Nova Esports",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724650/nova-esports-vs-tyloo-vct-2026-china-stage-2-lr3"
        },
        {
          "equipo": "TYLOO",
          "rival": "JD Gaming",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-19",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724642/tyloo-vs-jd-gaming-vct-2026-china-stage-2-ubsf"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Summit)",
      "agentes": [
        "Cypher",
        "Fade",
        "Neon",
        "Omen",
        "Raze"
      ],
      "uso": 5,
      "veces": 5,
      "totalMapa": 94,
      "winrate": 40,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "JD Gaming",
          "rival": "TYLOO",
          "marcador": "2-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724645/jd-gaming-vs-tyloo-vct-2026-china-stage-2-gf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "TYLOO",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-08-19",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724642/tyloo-vs-jd-gaming-vct-2026-china-stage-2-ubsf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "Nova Esports",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-14",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724639/nova-esports-vs-jd-gaming-vct-2026-china-stage-2-ubqf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "EDward Gaming",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-11",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724631/jdg-esports-vs-edward-gaming-vct-2026-china-stage-2-lr3"
        },
        {
          "equipo": "JD Gaming",
          "rival": "All Gamers",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-08-10",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724629/all-gamers-vs-jdg-esports-vct-2026-china-stage-2-ubsf"
        }
      ]
    }
  ],
  "Sunset": [
    {
      "nombre": "Meta #1 (Sunset)",
      "agentes": [
        "Chamber",
        "Neon",
        "Omen",
        "Sage",
        "Sova"
      ],
      "uso": 10,
      "veces": 9,
      "totalMapa": 88,
      "winrate": 67,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "LOUD",
          "rival": "Team Vitality",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-10-18",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754737/loud-vs-team-vitality-valorant-champions-2026-gf"
        },
        {
          "equipo": "LOUD",
          "rival": "NRG",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-10-10",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754735/nrg-vs-loud-valorant-champions-2026-ubsf"
        },
        {
          "equipo": "LOUD",
          "rival": "Paper Rex",
          "marcador": "15-13",
          "gano": true,
          "fecha": "2026-10-07",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754733/paper-rex-vs-loud-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "LOUD",
          "rival": "Global Esports",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-10-04",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753453/loud-vs-global-esports-valorant-champions-2026-decider-b"
        },
        {
          "equipo": "LOUD",
          "rival": "100 Thieves",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734308/100-thieves-vs-loud-vct-2026-americas-stage-2-gf"
        },
        {
          "equipo": "LOUD",
          "rival": "NRG",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-09-05",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734314/nrg-vs-loud-vct-2026-americas-stage-2-lbf"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Sunset)",
      "agentes": [
        "Cypher",
        "Neon",
        "Omen",
        "Phoenix",
        "Sova"
      ],
      "uso": 10,
      "veces": 9,
      "totalMapa": 88,
      "winrate": 11,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "MIBR",
          "rival": "LOUD",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-08-30",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734312/loud-vs-mibr-vct-2026-americas-stage-2-lr2"
        },
        {
          "equipo": "MIBR",
          "rival": "Evil Geniuses",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-29",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734310/mibr-vs-evil-geniuses-vct-2026-americas-stage-2-lr1"
        },
        {
          "equipo": "MIBR",
          "rival": "ENVY",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729750/mibr-vs-envy-vct-2026-americas-stage-2-ubsf"
        },
        {
          "equipo": "Titan Esports Club",
          "rival": "Nova Esports",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-08-16",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724646/titan-esports-club-vs-nova-esports-vct-2026-china-stage-2-lr1"
        },
        {
          "equipo": "Titan Esports Club",
          "rival": "TYLOO",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-08-14",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724638/tyloo-vs-titan-esports-club-vct-2026-china-stage-2-ubqf"
        },
        {
          "equipo": "GIANTX",
          "rival": "FNATIC",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-08-13",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729677/giantx-vs-fnatic-vct-2026-emea-stage-2-lr1"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Sunset)",
      "agentes": [
        "Chamber",
        "Fade",
        "Neon",
        "Omen",
        "Sage"
      ],
      "uso": 8,
      "veces": 7,
      "totalMapa": 88,
      "winrate": 71,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "T1",
          "rival": "FUT Esports",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-10-04",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753448/fut-esports-vs-t1-valorant-champions-2026-decider-a"
        },
        {
          "equipo": "VARREL",
          "rival": "Paper Rex",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-29",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742484/varrel-vs-paper-rex-vct-2026-pacific-stage-2-lr2"
        },
        {
          "equipo": "Gen.G",
          "rival": "Nongshim RedForce",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-08-27",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742478/gen-g-vs-nongshim-redforce-vct-2026-pacific-stage-2-ubsf"
        },
        {
          "equipo": "TYLOO",
          "rival": "Bilibili Gaming",
          "marcador": "14-12",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724651/bilibili-gaming-vs-tyloo-vct-2026-china-stage-2-lbf"
        },
        {
          "equipo": "TYLOO",
          "rival": "All Gamers",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724649/tyloo-vs-all-gamers-vct-2026-china-stage-2-lr2"
        },
        {
          "equipo": "TYLOO",
          "rival": "Titan Esports Club",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-08-14",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724638/tyloo-vs-titan-esports-club-vct-2026-china-stage-2-ubqf"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Sunset)",
      "agentes": [
        "Cypher",
        "KAY/O",
        "Neon",
        "Omen",
        "Sova"
      ],
      "uso": 8,
      "veces": 7,
      "totalMapa": 88,
      "winrate": 43,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "EDward Gaming",
          "rival": "Global Esports",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-10-02",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753452/global-esports-vs-edward-gaming-valorant-champions-2026-elim-b"
        },
        {
          "equipo": "All Gamers",
          "rival": "TYLOO",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-08-20",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724649/tyloo-vs-all-gamers-vct-2026-china-stage-2-lr2"
        },
        {
          "equipo": "M80",
          "rival": "G2 Esports",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-19",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729753/g2-esports-vs-m80-vct-2026-americas-stage-2-lr1"
        },
        {
          "equipo": "All Gamers",
          "rival": "Xi Lai Gaming",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-08-15",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724640/xi-lai-gaming-vs-all-gamers-vct-2026-china-stage-2-ubqf"
        },
        {
          "equipo": "All Gamers",
          "rival": "Titan Esports Club",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-12",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724633/all-gamers-vs-titan-esports-club-vct-2026-china-stage-2-ubf"
        },
        {
          "equipo": "All Gamers",
          "rival": "JD Gaming",
          "marcador": "14-12",
          "gano": true,
          "fecha": "2026-08-10",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724629/all-gamers-vs-jdg-esports-vct-2026-china-stage-2-ubsf"
        }
      ]
    }
  ],
  "Ascent": [
    {
      "nombre": "Meta #1 (Ascent)",
      "agentes": [
        "Cypher",
        "Jett",
        "Omen",
        "Phoenix",
        "Sova"
      ],
      "uso": 24,
      "veces": 21,
      "totalMapa": 88,
      "winrate": 48,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "100 Thieves",
          "rival": "Team Vitality",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-10-17",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754743/team-vitality-vs-100-thieves-valorant-champions-2026-lbf"
        },
        {
          "equipo": "100 Thieves",
          "rival": "G2 Esports",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-10-16",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754742/100-thieves-vs-g2-esports-valorant-champions-2026-lr3"
        },
        {
          "equipo": "100 Thieves",
          "rival": "Nongshim RedForce",
          "marcador": "13-1",
          "gano": true,
          "fecha": "2026-10-09",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754738/100-thieves-vs-nongshim-redforce-valorant-champions-2026-lr1"
        },
        {
          "equipo": "100 Thieves",
          "rival": "G2 Esports",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-10-08",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754730/100-thieves-vs-g2-esports-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "FUT Esports",
          "rival": "T1",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-10-04",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753448/fut-esports-vs-t1-valorant-champions-2026-decider-a"
        },
        {
          "equipo": "100 Thieves",
          "rival": "LOUD",
          "marcador": "14-12",
          "gano": true,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734308/100-thieves-vs-loud-vct-2026-americas-stage-2-gf"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Ascent)",
      "agentes": [
        "Cypher",
        "Neon",
        "Omen",
        "Phoenix",
        "Sova"
      ],
      "uso": 9,
      "veces": 8,
      "totalMapa": 88,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Karmine Corp",
          "rival": "Team Liquid",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-08-30",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731401/karmine-corp-vs-team-liquid-vct-2026-emea-stage-2-gf"
        },
        {
          "equipo": "ONSIDE GAMING",
          "rival": "Paper Rex",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-08-28",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/742482/paper-rex-vs-onside-gaming-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "ONSIDE GAMING",
          "rival": "Sharper Esports",
          "marcador": "2-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730551/sharper-esports-vs-onside-gaming-vct-2026-pacific-stage-2-lr3"
        },
        {
          "equipo": "Sentinels",
          "rival": "KRÜ Esports",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-22",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729757/sentinels-vs-kr-esports-vct-2026-americas-stage-2-lr2"
        },
        {
          "equipo": "ONSIDE GAMING",
          "rival": "Team Secret",
          "marcador": "13-11",
          "gano": true,
          "fecha": "2026-08-19",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730545/team-secret-vs-onside-gaming-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "FUT Esports",
          "rival": "Eternal Fire",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-15",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729672/fut-esports-vs-eternal-fire-vct-2026-emea-stage-2-ubsf"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Ascent)",
      "agentes": [
        "Cypher",
        "Jett",
        "KAY/O",
        "Omen",
        "Sova"
      ],
      "uso": 9,
      "veces": 8,
      "totalMapa": 88,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Fluxo W7M",
          "rival": "KRÜ Esports",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729755/kr-esports-vs-fluxo-w7m-vct-2026-americas-stage-2-lr1"
        },
        {
          "equipo": "Trace Esports",
          "rival": "All Gamers",
          "marcador": "9-13",
          "gano": false,
          "fecha": "2026-08-16",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724647/all-gamers-vs-trace-esports-vct-2026-china-stage-2-lr1"
        },
        {
          "equipo": "Joblife",
          "rival": "PCIFIC Esports",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-08-13",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729676/joblife-vs-pcific-esports-vct-2026-emea-stage-2-lr1"
        },
        {
          "equipo": "Trace Esports",
          "rival": "Dragon Ranger Gaming",
          "marcador": "13-4",
          "gano": true,
          "fecha": "2026-08-11",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724632/dragon-ranger-gaming-vs-trace-esports-vct-2026-china-stage-2-lr3"
        },
        {
          "equipo": "Trace Esports",
          "rival": "FunPlus Phoenix",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-08-09",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724628/trace-esports-vs-funplus-phoenix-vct-2026-china-stage-2-lr2"
        },
        {
          "equipo": "EDward Gaming",
          "rival": "Wolves Esports",
          "marcador": "11-13",
          "gano": false,
          "fecha": "2026-08-09",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724627/edward-gaming-vs-wolves-esports-vct-2026-china-stage-2-lr2"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Ascent)",
      "agentes": [
        "Cypher",
        "Jett",
        "Neon",
        "Omen",
        "Sova"
      ],
      "uso": 8,
      "veces": 7,
      "totalMapa": 88,
      "winrate": 57,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "DetonatioN FocusMe",
          "rival": "T1",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730552/t1-vs-detonation-focusme-vct-2026-pacific-stage-2-lr3"
        },
        {
          "equipo": "DetonatioN FocusMe",
          "rival": "ZETA DIVISION",
          "marcador": "13-4",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730550/detonation-focusme-vs-zeta-division-vct-2026-pacific-stage-2-lr2"
        },
        {
          "equipo": "MIBR",
          "rival": "ENVY",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729750/mibr-vs-envy-vct-2026-americas-stage-2-ubsf"
        },
        {
          "equipo": "DetonatioN FocusMe",
          "rival": "QT DIG∞",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730547/detonation-focusme-vs-qt-dig-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "Dragon Ranger Gaming",
          "rival": "Trace Esports",
          "marcador": "4-13",
          "gano": false,
          "fecha": "2026-08-11",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724632/dragon-ranger-gaming-vs-trace-esports-vct-2026-china-stage-2-lr3"
        },
        {
          "equipo": "Dragon Ranger Gaming",
          "rival": "Titan Esports Club",
          "marcador": "13-1",
          "gano": true,
          "fecha": "2026-08-10",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724630/titan-esports-club-vs-dragon-ranger-gaming-vct-2026-china-stage-2-ubsf"
        }
      ]
    }
  ],
  "Breeze": [
    {
      "nombre": "Meta #1 (Breeze)",
      "agentes": [
        "Cypher",
        "Harbor",
        "Neon",
        "Phoenix",
        "Sova"
      ],
      "uso": 19,
      "veces": 6,
      "totalMapa": 32,
      "winrate": 50,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "FURIA",
          "rival": "Evil Geniuses",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729751/furia-vs-evil-geniuses-vct-2026-americas-stage-2-ubsf"
        },
        {
          "equipo": "DetonatioN FocusMe",
          "rival": "QT DIG∞",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730547/detonation-focusme-vs-qt-dig-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "QT DIG∞",
          "rival": "DetonatioN FocusMe",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730547/detonation-focusme-vs-qt-dig-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "M80",
          "rival": "G2 Esports",
          "marcador": "12-14",
          "gano": false,
          "fecha": "2026-08-19",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729753/g2-esports-vs-m80-vct-2026-americas-stage-2-lr1"
        },
        {
          "equipo": "FURIA",
          "rival": "G2 Esports",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-08-16",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729748/g2-esports-vs-furia-vct-2026-americas-stage-2-ubqf"
        },
        {
          "equipo": "FNATIC",
          "rival": "Joblife",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-08-14",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/729680/joblife-vs-fnatic-vct-2026-emea-stage-2-lr2"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Breeze)",
      "agentes": [
        "Harbor",
        "Jett",
        "Neon",
        "Sova",
        "Viper"
      ],
      "uso": 13,
      "veces": 4,
      "totalMapa": 32,
      "winrate": 75,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "JD Gaming",
          "rival": "TYLOO",
          "marcador": "10-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724645/jd-gaming-vs-tyloo-vct-2026-china-stage-2-gf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "TYLOO",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-08-19",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724642/tyloo-vs-jd-gaming-vct-2026-china-stage-2-ubsf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "EDward Gaming",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-08-11",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724631/jdg-esports-vs-edward-gaming-vct-2026-china-stage-2-lr3"
        },
        {
          "equipo": "FunPlus Phoenix",
          "rival": "KeepBest Gaming",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-08",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724626/keepbest-gaming-vs-funplus-phoenix-vct-2026-china-stage-2-lr1"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Breeze)",
      "agentes": [
        "Jett",
        "Omen",
        "Phoenix",
        "Sova",
        "Viper"
      ],
      "uso": 9,
      "veces": 3,
      "totalMapa": 32,
      "winrate": 0,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Xi Lai Gaming",
          "rival": "Nova Esports",
          "marcador": "3-13",
          "gano": false,
          "fecha": "2026-08-20",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724648/xi-lai-gaming-vs-nova-esports-vct-2026-china-stage-2-lr2"
        },
        {
          "equipo": "Evil Geniuses",
          "rival": "Cloud9",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-08-16",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729749/evil-geniuses-vs-cloud9-vct-2026-americas-stage-2-ubqf"
        },
        {
          "equipo": "EDward Gaming",
          "rival": "JD Gaming",
          "marcador": "6-13",
          "gano": false,
          "fecha": "2026-08-11",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724631/jdg-esports-vs-edward-gaming-vct-2026-china-stage-2-lr3"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Breeze)",
      "agentes": [
        "Chamber",
        "Harbor",
        "Neon",
        "Sova",
        "Viper"
      ],
      "uso": 6,
      "veces": 2,
      "totalMapa": 32,
      "winrate": 100,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "G2 Esports",
          "rival": "BESTIA",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729756/bestia-vs-g2-esports-vct-2026-americas-stage-2-lr2"
        },
        {
          "equipo": "G2 Esports",
          "rival": "M80",
          "marcador": "14-12",
          "gano": true,
          "fecha": "2026-08-19",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729753/g2-esports-vs-m80-vct-2026-americas-stage-2-lr1"
        }
      ]
    }
  ],
  "Fracture": [],
  "Icebox": [],
  "Pearl": [
    {
      "nombre": "Meta #1 (Pearl)",
      "agentes": [
        "Astra",
        "Cypher",
        "Fade",
        "Neon",
        "Phoenix"
      ],
      "uso": 50,
      "veces": 1,
      "totalMapa": 2,
      "winrate": 100,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "FNATIC",
          "rival": "Sentinels",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803556/sentinels-vs-fnatic-sen-city-classic-2026-sf"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Pearl)",
      "agentes": [
        "Astra",
        "Chamber",
        "Neon",
        "Sage",
        "Sova"
      ],
      "uso": 50,
      "veces": 1,
      "totalMapa": 2,
      "winrate": 0,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Sentinels",
          "rival": "FNATIC",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-12-20",
          "parche": "Patch 13.11",
          "torneo": "SEN City Classic 2026",
          "url": "https://www.vlr.gg/803556/sentinels-vs-fnatic-sen-city-classic-2026-sf"
        }
      ]
    }
  ],
  "Split": [
    {
      "nombre": "Meta #1 (Split)",
      "agentes": [
        "Fade",
        "Neon",
        "Omen",
        "Phoenix",
        "Viper"
      ],
      "uso": 14,
      "veces": 12,
      "totalMapa": 84,
      "winrate": 33,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "100 Thieves",
          "rival": "LOUD",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-09-06",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734308/100-thieves-vs-loud-vct-2026-americas-stage-2-gf"
        },
        {
          "equipo": "LEVIATÁN",
          "rival": "G2 Esports",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-30",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/734311/leviat-n-vs-g2-esports-vct-2026-americas-stage-2-lr2"
        },
        {
          "equipo": "DetonatioN FocusMe",
          "rival": "ZETA DIVISION",
          "marcador": "13-3",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730550/detonation-focusme-vs-zeta-division-vct-2026-pacific-stage-2-lr2"
        },
        {
          "equipo": "Team Vitality",
          "rival": "Fire Flux Esports",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-22",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731403/team-vitality-vs-fire-flux-esports-vct-2026-emea-stage-2-lr1"
        },
        {
          "equipo": "ENVY",
          "rival": "MIBR",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729750/mibr-vs-envy-vct-2026-americas-stage-2-ubsf"
        },
        {
          "equipo": "Sentinels",
          "rival": "2Game Esports",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729754/sentinels-vs-2game-esports-vct-2026-americas-stage-2-lr1"
        }
      ]
    },
    {
      "nombre": "Meta #2 (Split)",
      "agentes": [
        "Jett",
        "Omen",
        "Raze",
        "Skye",
        "Viper"
      ],
      "uso": 12,
      "veces": 10,
      "totalMapa": 84,
      "winrate": 70,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "TYLOO",
          "rival": "Team Liquid",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-10-01",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753457/tyloo-vs-team-liquid-valorant-champions-2026-elim-c"
        },
        {
          "equipo": "Team Liquid",
          "rival": "FUT Esports",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-08-29",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731408/fut-esports-vs-team-liquid-vct-2026-emea-stage-2-lbf"
        },
        {
          "equipo": "TYLOO",
          "rival": "JD Gaming",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-08-23",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724645/jd-gaming-vs-tyloo-vct-2026-china-stage-2-gf"
        },
        {
          "equipo": "Team Liquid",
          "rival": "Eintracht Frankfurt",
          "marcador": "13-1",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "Patch 13.04",
          "torneo": "VCT 2026 EMEA Stage 2",
          "url": "https://www.vlr.gg/731402/team-liquid-vs-eintracht-frankfurt-vct-2026-emea-stage-2-lr1"
        },
        {
          "equipo": "TYLOO",
          "rival": "Bilibili Gaming",
          "marcador": "17-15",
          "gano": true,
          "fecha": "2026-08-22",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724651/bilibili-gaming-vs-tyloo-vct-2026-china-stage-2-lbf"
        },
        {
          "equipo": "MIBR",
          "rival": "ENVY",
          "marcador": "13-5",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Americas Stage 2",
          "url": "https://www.vlr.gg/729750/mibr-vs-envy-vct-2026-americas-stage-2-ubsf"
        }
      ]
    },
    {
      "nombre": "Meta #3 (Split)",
      "agentes": [
        "Fade",
        "Neon",
        "Omen",
        "Viper",
        "Yoru"
      ],
      "uso": 12,
      "veces": 10,
      "totalMapa": 84,
      "winrate": 60,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "Team Vitality",
          "rival": "100 Thieves",
          "marcador": "5-13",
          "gano": false,
          "fecha": "2026-10-17",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754743/team-vitality-vs-100-thieves-valorant-champions-2026-lbf"
        },
        {
          "equipo": "Team Vitality",
          "rival": "G2 Esports",
          "marcador": "13-4",
          "gano": true,
          "fecha": "2026-10-10",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754734/g2-esports-vs-team-vitality-valorant-champions-2026-ubsf"
        },
        {
          "equipo": "Team Vitality",
          "rival": "Nongshim RedForce",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-10-08",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754731/team-vitality-vs-nongshim-redforce-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "Nongshim RedForce",
          "rival": "Team Vitality",
          "marcador": "8-13",
          "gano": false,
          "fecha": "2026-10-08",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754731/team-vitality-vs-nongshim-redforce-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "LOUD",
          "rival": "Paper Rex",
          "marcador": "13-9",
          "gano": true,
          "fecha": "2026-10-07",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/754733/paper-rex-vs-loud-valorant-champions-2026-ubqf"
        },
        {
          "equipo": "LOUD",
          "rival": "Global Esports",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-10-04",
          "parche": "Patch 13.05",
          "torneo": "Valorant Champions 2026",
          "url": "https://www.vlr.gg/753453/loud-vs-global-esports-valorant-champions-2026-decider-b"
        }
      ]
    },
    {
      "nombre": "Meta #4 (Split)",
      "agentes": [
        "Neon",
        "Omen",
        "Skye",
        "Viper",
        "Waylay"
      ],
      "uso": 10,
      "veces": 8,
      "totalMapa": 84,
      "winrate": 75,
      "fuente": "VLR.gg Tier 1/2",
      "partidos": [
        {
          "equipo": "JD Gaming",
          "rival": "TYLOO",
          "marcador": "7-13",
          "gano": false,
          "fecha": "2026-08-23",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724645/jd-gaming-vs-tyloo-vct-2026-china-stage-2-gf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "Bilibili Gaming",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-08-21",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724644/jd-gaming-vs-bilibili-gaming-vct-2026-china-stage-2-ubf"
        },
        {
          "equipo": "Xi Lai Gaming",
          "rival": "Nova Esports",
          "marcador": "13-6",
          "gano": true,
          "fecha": "2026-08-20",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724648/xi-lai-gaming-vs-nova-esports-vct-2026-china-stage-2-lr2"
        },
        {
          "equipo": "ONSIDE GAMING",
          "rival": "Team Secret",
          "marcador": "13-10",
          "gano": true,
          "fecha": "2026-08-19",
          "parche": "Patch 13.02",
          "torneo": "VCT 2026 Pacific Stage 2",
          "url": "https://www.vlr.gg/730545/team-secret-vs-onside-gaming-vct-2026-pacific-stage-2-lr1"
        },
        {
          "equipo": "Xi Lai Gaming",
          "rival": "Bilibili Gaming",
          "marcador": "13-8",
          "gano": true,
          "fecha": "2026-08-19",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724643/xi-lai-gaming-vs-bilibili-gaming-vct-2026-china-stage-2-ubsf"
        },
        {
          "equipo": "JD Gaming",
          "rival": "Nova Esports",
          "marcador": "13-7",
          "gano": true,
          "fecha": "2026-08-14",
          "parche": "",
          "torneo": "VCT 2026 China Stage 2",
          "url": "https://www.vlr.gg/724639/nova-esports-vs-jd-gaming-vct-2026-china-stage-2-ubqf"
        }
      ]
    }
  ]
}

export const PICKRATES_META: Record<string, PickrateAgenteMapa[]> = {
  "Abyss": [
    {
      "agente": "Sova",
      "veces": 56,
      "uso": 100
    },
    {
      "agente": "Harbor",
      "veces": 36,
      "uso": 64
    },
    {
      "agente": "Waylay",
      "veces": 34,
      "uso": 61
    },
    {
      "agente": "Yoru",
      "veces": 29,
      "uso": 52
    },
    {
      "agente": "Astra",
      "veces": 27,
      "uso": 48
    },
    {
      "agente": "Omen",
      "veces": 27,
      "uso": 48
    },
    {
      "agente": "Jett",
      "veces": 18,
      "uso": 32
    },
    {
      "agente": "Neon",
      "veces": 12,
      "uso": 21
    },
    {
      "agente": "Phoenix",
      "veces": 11,
      "uso": 20
    },
    {
      "agente": "Cypher",
      "veces": 9,
      "uso": 16
    }
  ],
  "Bind": [
    {
      "agente": "Viper",
      "veces": 4,
      "uso": 100
    },
    {
      "agente": "Brimstone",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Chamber",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Fade",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Harbor",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Neon",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Phoenix",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Skye",
      "veces": 2,
      "uso": 50
    },
    {
      "agente": "Waylay",
      "veces": 2,
      "uso": 50
    }
  ],
  "Corrode": [
    {
      "agente": "Fade",
      "veces": 8,
      "uso": 100
    },
    {
      "agente": "Omen",
      "veces": 8,
      "uso": 100
    },
    {
      "agente": "Chamber",
      "veces": 7,
      "uso": 88
    },
    {
      "agente": "Neon",
      "veces": 7,
      "uso": 88
    },
    {
      "agente": "Viper",
      "veces": 4,
      "uso": 50
    },
    {
      "agente": "Sage",
      "veces": 3,
      "uso": 38
    },
    {
      "agente": "Phoenix",
      "veces": 2,
      "uso": 25
    },
    {
      "agente": "Waylay",
      "veces": 1,
      "uso": 13
    }
  ],
  "Haven": [
    {
      "agente": "Sova",
      "veces": 85,
      "uso": 92
    },
    {
      "agente": "Neon",
      "veces": 79,
      "uso": 86
    },
    {
      "agente": "Omen",
      "veces": 78,
      "uso": 85
    },
    {
      "agente": "Phoenix",
      "veces": 47,
      "uso": 51
    },
    {
      "agente": "Cypher",
      "veces": 46,
      "uso": 50
    },
    {
      "agente": "Chamber",
      "veces": 28,
      "uso": 30
    },
    {
      "agente": "Yoru",
      "veces": 20,
      "uso": 22
    },
    {
      "agente": "Killjoy",
      "veces": 15,
      "uso": 16
    },
    {
      "agente": "Astra",
      "veces": 14,
      "uso": 15
    },
    {
      "agente": "Jett",
      "veces": 11,
      "uso": 12
    }
  ],
  "Lotus": [
    {
      "agente": "Omen",
      "veces": 107,
      "uso": 97
    },
    {
      "agente": "Fade",
      "veces": 87,
      "uso": 79
    },
    {
      "agente": "Raze",
      "veces": 69,
      "uso": 63
    },
    {
      "agente": "Viper",
      "veces": 61,
      "uso": 55
    },
    {
      "agente": "Neon",
      "veces": 53,
      "uso": 48
    },
    {
      "agente": "Vyse",
      "veces": 41,
      "uso": 37
    },
    {
      "agente": "Chamber",
      "veces": 39,
      "uso": 35
    },
    {
      "agente": "Cypher",
      "veces": 28,
      "uso": 25
    },
    {
      "agente": "Skye",
      "veces": 23,
      "uso": 21
    },
    {
      "agente": "Waylay",
      "veces": 19,
      "uso": 17
    }
  ],
  "Summit": [
    {
      "agente": "Fade",
      "veces": 75,
      "uso": 80
    },
    {
      "agente": "Neon",
      "veces": 70,
      "uso": 74
    },
    {
      "agente": "Omen",
      "veces": 50,
      "uso": 53
    },
    {
      "agente": "Cypher",
      "veces": 39,
      "uso": 41
    },
    {
      "agente": "Chamber",
      "veces": 36,
      "uso": 38
    },
    {
      "agente": "Sage",
      "veces": 28,
      "uso": 30
    },
    {
      "agente": "Harbor",
      "veces": 22,
      "uso": 23
    },
    {
      "agente": "Phoenix",
      "veces": 22,
      "uso": 23
    },
    {
      "agente": "Waylay",
      "veces": 20,
      "uso": 21
    },
    {
      "agente": "Yoru",
      "veces": 18,
      "uso": 19
    }
  ],
  "Sunset": [
    {
      "agente": "Omen",
      "veces": 87,
      "uso": 99
    },
    {
      "agente": "Neon",
      "veces": 76,
      "uso": 86
    },
    {
      "agente": "Cypher",
      "veces": 53,
      "uso": 60
    },
    {
      "agente": "Sova",
      "veces": 49,
      "uso": 56
    },
    {
      "agente": "Fade",
      "veces": 35,
      "uso": 40
    },
    {
      "agente": "Chamber",
      "veces": 34,
      "uso": 39
    },
    {
      "agente": "Sage",
      "veces": 27,
      "uso": 31
    },
    {
      "agente": "Phoenix",
      "veces": 17,
      "uso": 19
    },
    {
      "agente": "Yoru",
      "veces": 17,
      "uso": 19
    },
    {
      "agente": "KAY/O",
      "veces": 15,
      "uso": 17
    }
  ],
  "Ascent": [
    {
      "agente": "Sova",
      "veces": 88,
      "uso": 100
    },
    {
      "agente": "Omen",
      "veces": 87,
      "uso": 99
    },
    {
      "agente": "Cypher",
      "veces": 59,
      "uso": 67
    },
    {
      "agente": "Jett",
      "veces": 44,
      "uso": 50
    },
    {
      "agente": "Neon",
      "veces": 39,
      "uso": 44
    },
    {
      "agente": "Phoenix",
      "veces": 37,
      "uso": 42
    },
    {
      "agente": "Chamber",
      "veces": 24,
      "uso": 27
    },
    {
      "agente": "Yoru",
      "veces": 19,
      "uso": 22
    },
    {
      "agente": "Sage",
      "veces": 12,
      "uso": 14
    },
    {
      "agente": "KAY/O",
      "veces": 10,
      "uso": 11
    }
  ],
  "Breeze": [
    {
      "agente": "Sova",
      "veces": 32,
      "uso": 100
    },
    {
      "agente": "Neon",
      "veces": 27,
      "uso": 84
    },
    {
      "agente": "Harbor",
      "veces": 25,
      "uso": 78
    },
    {
      "agente": "Viper",
      "veces": 22,
      "uso": 69
    },
    {
      "agente": "Cypher",
      "veces": 13,
      "uso": 41
    },
    {
      "agente": "Jett",
      "veces": 12,
      "uso": 38
    },
    {
      "agente": "Phoenix",
      "veces": 12,
      "uso": 38
    },
    {
      "agente": "Omen",
      "veces": 5,
      "uso": 16
    },
    {
      "agente": "Chamber",
      "veces": 3,
      "uso": 9
    },
    {
      "agente": "KAY/O",
      "veces": 3,
      "uso": 9
    }
  ],
  "Fracture": [],
  "Icebox": [],
  "Pearl": [
    {
      "agente": "Astra",
      "veces": 2,
      "uso": 100
    },
    {
      "agente": "Neon",
      "veces": 2,
      "uso": 100
    },
    {
      "agente": "Chamber",
      "veces": 1,
      "uso": 50
    },
    {
      "agente": "Cypher",
      "veces": 1,
      "uso": 50
    },
    {
      "agente": "Fade",
      "veces": 1,
      "uso": 50
    },
    {
      "agente": "Phoenix",
      "veces": 1,
      "uso": 50
    },
    {
      "agente": "Sage",
      "veces": 1,
      "uso": 50
    },
    {
      "agente": "Sova",
      "veces": 1,
      "uso": 50
    }
  ],
  "Split": [
    {
      "agente": "Viper",
      "veces": 77,
      "uso": 92
    },
    {
      "agente": "Omen",
      "veces": 75,
      "uso": 89
    },
    {
      "agente": "Neon",
      "veces": 54,
      "uso": 64
    },
    {
      "agente": "Fade",
      "veces": 50,
      "uso": 60
    },
    {
      "agente": "Raze",
      "veces": 34,
      "uso": 40
    },
    {
      "agente": "Skye",
      "veces": 34,
      "uso": 40
    },
    {
      "agente": "Yoru",
      "veces": 25,
      "uso": 30
    },
    {
      "agente": "Waylay",
      "veces": 19,
      "uso": 23
    },
    {
      "agente": "Astra",
      "veces": 12,
      "uso": 14
    },
    {
      "agente": "Phoenix",
      "veces": 12,
      "uso": 14
    }
  ]
}
