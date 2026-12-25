// Supabase Edge Function: henrikdev-valorant
// Sirve tanto para actualizar rangos (`accion: 'rango'` o sin acción) como para
// importar partidas completas (`accion: 'partidas'`) usando una única clave HENRIKDEV_API_KEY.
//
// Despliegue:
//   supabase secrets set HENRIKDEV_API_KEY=tu_clave_de_henrikdev
//   supabase functions deploy henrikdev-valorant --no-verify-jwt

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const LIGAS_ES: Record<string, string> = {
  Iron: 'Hierro',
  Bronze: 'Bronce',
  Silver: 'Plata',
  Gold: 'Oro',
  Platinum: 'Platino',
  Diamond: 'Diamante',
  Ascendant: 'Ascendente',
  Immortal: 'Inmortal',
  Radiant: 'Radiante',
}

function traducirRango(ingles?: string | null): string | null {
  if (!ingles) return null
  const limpio = ingles.trim()
  if (/unrated|unranked/i.test(limpio)) return null
  if (limpio === 'Radiant') return 'Radiante'
  const [liga, div] = limpio.split(/\s+/)
  const es = LIGAS_ES[liga]
  return es && /^[123]$/.test(div ?? '') ? `${es} ${div}` : null
}

function partirRiotId(riotId: string): { nombre: string; tag: string } | null {
  const idx = riotId.lastIndexOf('#')
  if (idx <= 0 || idx === riotId.length - 1) return null
  const nombre = riotId.slice(0, idx).trim()
  const tag = riotId.slice(idx + 1).trim()
  return nombre && tag ? { nombre, tag } : null
}

function tipoPartidaDeQueue(queueId: string, queueName: string): 'Ranked' | 'Scrim' | 'Torneo' | 'Amistoso' {
  const q = `${queueId} ${queueName}`.toLowerCase()
  if (q.includes('competitive')) return 'Ranked'
  if (q.includes('premier')) return 'Torneo'
  if (q.includes('custom')) return 'Scrim'
  return 'Amistoso'
}

const json = (datos: unknown, status = 200) =>
  new Response(JSON.stringify(datos), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })

async function pedirHenrik(ruta: string, apiKey: string) {
  const r = await fetch(`https://api.henrikdev.xyz${ruta}`, {
    headers: { Authorization: apiKey, Accept: 'application/json' },
  })
  const cuerpo = await r.json().catch(() => ({}))
  if (!r.ok) {
    const detalle = cuerpo?.errors?.[0]?.message || cuerpo?.message || `Error ${r.status} de HenrikDev`
    throw new Error(r.status === 429 ? 'Límite temporal de HenrikDev alcanzado. Espera 1 minuto.' : detalle)
  }
  return cuerpo?.data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  const apiKey = Deno.env.get('HENRIKDEV_API_KEY')?.trim()
  if (!apiKey) return json({ error: 'Falta configurar HENRIKDEV_API_KEY en los secretos de Supabase.' }, 500)

  // Verifica que quien llama pertenece al equipo (`soy_miembro()`).
  const auth = req.headers.get('Authorization')
  const sbUrl = Deno.env.get('SUPABASE_URL') ?? ''
  const sbAnon = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  if (!auth || !sbUrl || !sbAnon) return json({ error: 'No autorizado' }, 401)

  const sb = createClient(sbUrl, sbAnon, { global: { headers: { Authorization: auth } } })
  const { data: esMiembro, error: errMiembro } = await sb.rpc('soy_miembro')
  if (errMiembro || !esMiembro) return json({ error: 'No autorizado' }, 403)

  try {
    const body = await req.json()
    const accion = body?.accion === 'partidas' ? 'partidas' : 'rango'
    const region = typeof body?.region === 'string' && body.region.trim() ? body.region.trim().toLowerCase() : 'eu'
    const riot = partirRiotId(String(body?.riot_id ?? ''))
    if (!riot) return json({ error: 'El Riot ID tiene que tener formato Nombre#TAG.' }, 400)

    const encNombre = encodeURIComponent(riot.nombre)
    const encTag = encodeURIComponent(riot.tag)

    // ── Acción 1: Rango competitivo (compatible con docs/API_RANGOS.md) ──
    if (accion === 'rango') {
      const data = await pedirHenrik(`/valorant/v3/mmr/${region}/pc/${encNombre}/${encTag}`, apiKey)
      return json({
        rango: traducirRango(data?.current?.tier?.name),
        rr: typeof data?.current?.rr === 'number' ? data.current.rr : null,
        rango_pico: traducirRango(data?.peak?.tier?.name),
      })
    }

    // ── Acción 2: Últimas partidas (Ranked, Scrim/Custom, Premier) ───────
    const limite = Math.min(10, Math.max(1, Number(body?.limite) || 5))
    const modo = typeof body?.modo === 'string' && body.modo !== 'all' ? `&mode=${encodeURIComponent(body.modo)}` : ''
    const matches = (await pedirHenrik(
      `/valorant/v4/matches/${region}/pc/${encNombre}/${encTag}?size=${limite}${modo}`,
      apiKey,
    )) as Record<string, unknown>[]

    const partidas = (matches ?? []).map((m) => {
      const meta = (m.metadata ?? {}) as Record<string, unknown>
      const players = (m.players ?? []) as Record<string, unknown>[]
      const teams = (m.teams ?? []) as Record<string, unknown>[]
      const kills = (m.kills ?? []) as Record<string, unknown>[]

      const queue = (meta.queue ?? {}) as Record<string, unknown>
      const mapObj = (meta.map ?? {}) as Record<string, unknown>
      const tipo = tipoPartidaDeQueue(String(queue.id ?? ''), String(queue.name ?? ''))
      const fecha = String(meta.started_at ?? new Date().toISOString()).slice(0, 10)
      const mapa = String(mapObj.name ?? '')

      // Identificar el equipo del jugador consultado para poner bien favor/contra.
      const yoJugador = players.find(
        (p) =>
          String(p.name ?? '').toLowerCase() === riot.nombre.toLowerCase() &&
          String(p.tag ?? '').toLowerCase() === riot.tag.toLowerCase(),
      )
      const miTeamId = String(yoJugador?.team_id ?? 'Blue')
      const miTeam = teams.find((t) => String(t.team_id) === miTeamId) as Record<string, unknown> | undefined
      const rivalTeam = teams.find((t) => String(t.team_id) !== miTeamId) as Record<string, unknown> | undefined
      const roundsMi = (miTeam?.rounds ?? {}) as Record<string, unknown>
      const roundsRival = (rivalTeam?.rounds ?? {}) as Record<string, unknown>

      const favor = Number(roundsMi.won ?? 0)
      const contra = Number(roundsRival.won ?? roundsMi.lost ?? 0)
      const rondas = Math.max(1, favor + contra)
      const ot = favor >= 12 && contra >= 12

      // First Kills, First Deaths y KAST % reales a partir del feed de kills por ronda.
      const fkPorPuuid = new Map<string, number>()
      const fdPorPuuid = new Map<string, number>()
      const killsPorRonda = new Map<number, { t: number; killer: string; victim: string; assists: string[] }[]>()

      for (const k of kills) {
        const rNum = Number(k.round)
        if (!Number.isFinite(rNum)) continue
        const killer = String(((k.killer ?? {}) as Record<string, unknown>).puuid ?? '')
        const victim = String(((k.victim ?? {}) as Record<string, unknown>).puuid ?? '')
        const t = Number(k.time_in_round_in_ms ?? 0)
        const rawAssists = Array.isArray(k.assistants) ? (k.assistants as Record<string, unknown>[]) : []
        const assists = rawAssists.map((x) => String(x.puuid ?? '')).filter(Boolean)
        const arr = killsPorRonda.get(rNum) ?? []
        arr.push({ t, killer, victim, assists })
        killsPorRonda.set(rNum, arr)
      }

      const kastRondasPorPuuid = new Map<string, number>()
      const todosPuuids = players.map((p) => String(p.puuid ?? '')).filter(Boolean)

      for (const lista of killsPorRonda.values()) {
        lista.sort((a, b) => a.t - b.t)
        const primera = lista[0]
        if (primera) {
          if (primera.killer) fkPorPuuid.set(primera.killer, (fkPorPuuid.get(primera.killer) ?? 0) + 1)
          if (primera.victim) fdPorPuuid.set(primera.victim, (fdPorPuuid.get(primera.victim) ?? 0) + 1)
        }

        const hizoKill = new Set<string>()
        const hizoAssist = new Set<string>()
        const murio = new Set<string>()
        const tradeado = new Set<string>()

        for (let i = 0; i < lista.length; i++) {
          const ev = lista[i]
          if (ev.killer) hizoKill.add(ev.killer)
          if (ev.victim) murio.add(ev.victim)
          for (const as of ev.assists) hizoAssist.add(as)
          // Traded: quien mató a `ev.victim` cae en los siguientes 5 segundos de la misma ronda.
          if (ev.victim && ev.killer) {
            for (let j = i + 1; j < lista.length; j++) {
              if (lista[j].t - ev.t > 5000) break
              if (lista[j].victim === ev.killer) {
                tradeado.add(ev.victim)
                break
              }
            }
          }
        }

        for (const puuid of todosPuuids) {
          if (hizoKill.has(puuid) || hizoAssist.has(puuid) || !murio.has(puuid) || tradeado.has(puuid)) {
            kastRondasPorPuuid.set(puuid, (kastRondasPorPuuid.get(puuid) ?? 0) + 1)
          }
        }
      }

      // Si hubo rondas sin ninguna baja (ej. tiempo agotado), cuentan como sobrevividas para todos.
      const rondasSinKills = Math.max(0, rondas - killsPorRonda.size)

      const jugadores = players.map((p) => {
        const st = (p.stats ?? {}) as Record<string, unknown>
        const ag = (p.agent ?? {}) as Record<string, unknown>
        const dmg = (st.damage ?? {}) as Record<string, unknown>
        const k = Number(st.kills ?? 0)
        const d = Number(st.deaths ?? 0)
        const a = Number(st.assists ?? 0)
        const head = Number(st.headshots ?? 0)
        const bodyShots = Number(st.bodyshots ?? 0)
        const leg = Number(st.legshots ?? 0)
        const totalTiros = head + bodyShots + leg
        const score = Number(st.score ?? 0)
        const dmgDealt = Number(dmg.dealt ?? 0)
        const puuid = String(p.puuid ?? '')
        const kastRondas = (kastRondasPorPuuid.get(puuid) ?? 0) + rondasSinKills

        return {
          riot_id: `${String(p.name ?? '')}#${String(p.tag ?? '')}`,
          agente: String(ag.name ?? ''),
          mismo_equipo: String(p.team_id ?? '') === miTeamId,
          k,
          d,
          a,
          hs_pct: totalTiros > 0 ? Math.round((head * 1000) / totalTiros) / 10 : null,
          adr: dmgDealt > 0 ? Math.round(dmgDealt / rondas) : null,
          acs: score > 0 ? Math.round(score / rondas) : null,
          fk: fkPorPuuid.get(puuid) ?? 0,
          fd: fdPorPuuid.get(puuid) ?? 0,
          kast: killsPorRonda.size > 0 ? Math.min(100, Math.round((kastRondas * 100) / rondas)) : null,
          dpr: Math.round((d / rondas) * 100) / 100,
          apr: Math.round((a / rondas) * 100) / 100,
        }
      })

      return {
        riot_match_id: String(meta.match_id ?? ''),
        fecha,
        mapa,
        tipo,
        favor,
        contra,
        ot,
        rondas,
        jugadores,
      }
    }).filter((p) => p.riot_match_id && p.mapa)

    return json({ partidas })
  } catch (e) {
    return json({ error: (e as Error).message || 'Error consultando HenrikDev' }, 502)
  }
})
