import { registerHooks } from 'node:module'

// En `src/` los import van sin extensión, como los entiende Vite. Node necesita que se la digan.
registerHooks({
  resolve(ruta, contexto, siguiente) {
    try { return siguiente(ruta, contexto) } catch (e) {
      if (e.code !== 'ERR_MODULE_NOT_FOUND' || !/^\.{1,2}\//.test(ruta)) throw e
      return siguiente(`${ruta}.ts`, contexto)
    }
  },
})
