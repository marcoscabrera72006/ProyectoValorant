# Conectar una API de rangos (opcional)

Hoy el rango se escribe a mano en **Equipo**. La web ya sabe pedirlo a una API externa, pero **no hay ninguna conectada**: mientras `VITE_FUNCION_RANGO` esté vacía, el botón de actualizar no sale y nada falla.

## Cómo funciona

1. En la tarjeta, el botón de actualizar llama a `backend.refrescarRango(riotId)` (`src/lib/supabase.ts`).
2. Eso llama a una **Edge Function de Supabase**, que es quien habla con la API y guarda su clave.
3. La web guarda en el perfil lo que devuelve la función. Si algo falla, sale un aviso y el rango se queda como estaba.

> La clave de la API va **solo** en los secretos de la Edge Function. Todo lo que empieza por `VITE_` lo puede leer cualquiera que abra la web, y este repositorio es público.

## Qué tiene que hacer la función

Recibe `{ "riot_id": "Nombre#TAG" }` y responde:

```json
{ "rango": "Oro 2", "rr": 45, "rango_pico": "Platino 1" }
```

- Los rangos, escritos como en `RANGOS` (`src/data/juego.ts`). Sin clasificar es `null`.
- `rr` y `rango_pico` pueden ser `null`. Sin pico, se conserva el que ya tenía el jugador.
- Si no encuentra al jugador o la API falla, que responda con un error (4xx o 5xx), no con `rango: null`: eso le borraría el rango.
- Antes de consultar nada, que compruebe con `soy_miembro()` que quien llama ha entrado con la contraseña del equipo.
- Y que responda a las peticiones `OPTIONS` (CORS), porque la llama el navegador.

Para activarla: desplegar la función, poner su nombre en `VITE_FUNCION_RANGO` (en Vercel, **Environment Variables**) y volver a desplegar la web.

## Qué API usar (consultado en diciembre de 2026)

- **La oficial de Riot no sirve:** no tiene ninguna consulta del rango de un jugador y no admite claves personales ([documentación](https://developer.riotgames.com/docs/valorant)).
- **[HenrikDev](https://github.com/Henrik-3/unofficial-valorant-api)**, no oficial, sí lo da: `GET /valorant/v3/mmr/{región}/{plataforma}/{nombre}/{tag}`, con el rango en `data.current.tier`, los RR en `data.current.rr` y el pico en `data.peak.tier` ([documentación](https://docs.henrikdev.xyz/api-reference/valorant/get-mmr-by-name-v3)). Pide una clave, que se saca desde su Discord, y la básica admite 30 consultas por minuto. Los nombres vienen en inglés, así que la función tiene que traducirlos.
