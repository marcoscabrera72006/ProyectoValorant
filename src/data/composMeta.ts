/**
 * Composiciones meta por mapa obtenidas de partidas profesionales en VLR.gg.
 * Generado automáticamente con `npm run compos:vlr`.
 */
export interface PresetCompoMeta {
  nombre: string
  agentes: string[]
  /** % de aparición sobre las composiciones analizadas en ese mapa (`null` si es referencia fuera de rotación). */
  uso: number | null
  veces: number
  /** % de victorias en la muestra (`null` si es referencia). */
  winrate: number | null
  fuente: 'VLR.gg' | 'Referencia VCT'
}

export const META_ACTUALIZADO = '2026-12-23'
export const META_PARTIDAS_ANALIZADAS = 0

export const COMPOS_META: Record<string, PresetCompoMeta[]> = {
  "Abyss": [
    {
      "nombre": "Omen + Astra doble humo",
      "agentes": [
        "Jett",
        "Sova",
        "Omen",
        "Astra",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble iniciador Breach",
      "agentes": [
        "Jett",
        "Sova",
        "Breach",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Yoru + Harbor",
      "agentes": [
        "Yoru",
        "Sova",
        "Omen",
        "Harbor",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Bind": [
    {
      "nombre": "Raze + Viper + Brimstone",
      "agentes": [
        "Raze",
        "Skye",
        "Brimstone",
        "Viper",
        "Gekko"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble controlador + Fade",
      "agentes": [
        "Raze",
        "Fade",
        "Brimstone",
        "Viper",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Tejo + Brimstone",
      "agentes": [
        "Raze",
        "Tejo",
        "Skye",
        "Brimstone",
        "Viper"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Corrode": [
    {
      "nombre": "Omen + Sova default",
      "agentes": [
        "Jett",
        "Sova",
        "KAY/O",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Neon + Breach agresiva",
      "agentes": [
        "Neon",
        "Breach",
        "Fade",
        "Omen",
        "Vyse"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble controlador Viper",
      "agentes": [
        "Raze",
        "Fade",
        "Omen",
        "Viper",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Haven": [
    {
      "nombre": "Clásica Breach + Sova",
      "agentes": [
        "Jett",
        "Sova",
        "Breach",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Neon + Breach",
      "agentes": [
        "Neon",
        "Sova",
        "Breach",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Iso + Sova",
      "agentes": [
        "Iso",
        "Sova",
        "Omen",
        "Cypher",
        "Yoru"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Lotus": [
    {
      "nombre": "Raze + Omen + Viper",
      "agentes": [
        "Raze",
        "Fade",
        "Omen",
        "Viper",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble iniciador",
      "agentes": [
        "Raze",
        "Fade",
        "Breach",
        "Omen",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Neon + Fade",
      "agentes": [
        "Neon",
        "Fade",
        "Omen",
        "Viper",
        "Vyse"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Summit": [
    {
      "nombre": "Doble iniciador muros",
      "agentes": [
        "Jett",
        "Sova",
        "Breach",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Raze + Fade control",
      "agentes": [
        "Raze",
        "Fade",
        "Gekko",
        "Omen",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Yoru + Viper",
      "agentes": [
        "Yoru",
        "Sova",
        "Omen",
        "Viper",
        "Vyse"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Sunset": [
    {
      "nombre": "Neon + Breach + Cypher",
      "agentes": [
        "Neon",
        "Sova",
        "Breach",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Raze + Gekko",
      "agentes": [
        "Raze",
        "Gekko",
        "Breach",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble iniciador Fade",
      "agentes": [
        "Raze",
        "Fade",
        "KAY/O",
        "Omen",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Ascent": [
    {
      "nombre": "Clásica Ascent",
      "agentes": [
        "Jett",
        "Sova",
        "KAY/O",
        "Omen",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble iniciador Deadlock",
      "agentes": [
        "Jett",
        "Sova",
        "KAY/O",
        "Omen",
        "Deadlock"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Yoru + Cypher",
      "agentes": [
        "Yoru",
        "Sova",
        "Omen",
        "Cypher",
        "Fade"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Breeze": [
    {
      "nombre": "Viper + Sova clásica",
      "agentes": [
        "Jett",
        "Sova",
        "KAY/O",
        "Viper",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Yoru + Viper",
      "agentes": [
        "Yoru",
        "Sova",
        "Viper",
        "Cypher",
        "Astra"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Fracture": [
    {
      "nombre": "Breach + Brimstone",
      "agentes": [
        "Raze",
        "Breach",
        "Tejo",
        "Brimstone",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Neon rápido",
      "agentes": [
        "Neon",
        "Breach",
        "Fade",
        "Brimstone",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Icebox": [
    {
      "nombre": "Viper + Killjoy clásica",
      "agentes": [
        "Jett",
        "Sova",
        "Gekko",
        "Viper",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble controlador",
      "agentes": [
        "Jett",
        "Sova",
        "Viper",
        "Harbor",
        "Killjoy"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Pearl": [
    {
      "nombre": "Astra + Vyse",
      "agentes": [
        "Jett",
        "Fade",
        "Astra",
        "Vyse",
        "KAY/O"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Yoru + Astra",
      "agentes": [
        "Yoru",
        "Sova",
        "Astra",
        "Killjoy",
        "Fade"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ],
  "Split": [
    {
      "nombre": "Raze + Omen + Viper",
      "agentes": [
        "Raze",
        "Skye",
        "Omen",
        "Viper",
        "Cypher"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    },
    {
      "nombre": "Doble duelista",
      "agentes": [
        "Raze",
        "Yoru",
        "Omen",
        "Viper",
        "Fade"
      ],
      "uso": null,
      "veces": 0,
      "winrate": null,
      "fuente": "Referencia VCT"
    }
  ]
}
