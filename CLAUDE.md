# CLAUDE.md

Guía para Claude Code al trabajar en este repositorio. Léela completa antes de editar.

# 🛑 REGLA MAESTRA OBLIGATORIA — IMPLEMENTACIÓN TRANSVERSAL DE MEJORAS
(Dirección, 16-dic-2026. Permanente y obligatoria. Forma parte de los criterios de aceptación de TODO trabajo. Copia idéntica en `macropro-matcher/CLAUDE.md`, `grupoguiamacrolotes-landing/CLAUDE.md` y `docs/master/MASTER_CONTEXT.md`: si cambias una, cambia las tres.)

**PRINCIPIO RECTOR: UNA MEJORA LOCAL DEBE CONVERTIRSE EN UNA MEJORA GLOBAL DEL ECOSISTEMA, SIEMPRE QUE SEA APLICABLE.**

Cualquier mejora, corrección, optimización, actualización o nueva funcionalidad se aplica obligatoriamente en todo el ecosistema donde resulte funcionalmente aplicable, **sin que Dirección tenga que pedirlo de nuevo**.

### 1. Antes de implementar
- Identificar todos los sistemas, módulos, componentes, páginas, desarrollos, dashboards, procesos y dependencias que puedan verse afectados o beneficiados.
- Analizar el impacto transversal. Identificar funcionalidades equivalentes que deban actualizarse.
- Verificar que la implementación sea compatible con la arquitectura existente.

### 2. Implementación integral
- No hacer mejoras aisladas cuando deban aplicarse al resto del ecosistema.
- Centralizar componentes, funciones, reglas de negocio y estándares siempre que sea técnicamente viable.
- Evitar duplicidades, inconsistencias, versiones paralelas y soluciones temporales.
- Mantener homologados diseño, experiencia de usuario, lógica operativa, indicadores, seguridad y calidad de datos.
- Conservar las particularidades, estrategias, configuraciones y necesidades específicas de cada desarrollo, departamento o módulo. **Homologar el sistema no significa homogenizar la estrategia ni la información particular de cada unidad de negocio.**

### 3. Validación obligatoria (nada está terminado hasta comprobar que)
- Se identificaron todos los componentes afectados y se implementó en todos los lugares correspondientes.
- Se hicieron pruebas funcionales y de regresión, y no se afectaron funcionalidades existentes.
- No hay inconsistencias entre módulos.
- Se actualizó la documentación correspondiente.
- Se verificó en el entorno desplegado, cuando corresponda.

### 4. Reporte de cumplimiento (al terminar cada implementación; también va en la descripción del PR)
1. Mejora realizada.
2. Sistemas y módulos identificados.
3. Sistemas y módulos actualizados.
4. Pruebas realizadas y resultados.
5. Excepciones y justificación técnica.
6. Pendientes, riesgos o bloqueos.
7. Porcentaje real de implementación transversal.

**No declarar 100 % sin evidencia verificable. No inventar resultados ni dar por ejecutado lo que solo se planeó.** Si una limitación técnica, de acceso, seguridad o compatibilidad impide aplicar una mejora, informarlo expresamente y presentar una solución. No omitir en silencio ningún componente.

### 5. Mapa del ecosistema para el análisis de impacto
Mapa detallado de flujos: `docs/conocimiento-macrolotes/05-Conexiones-entre-plataformas.md` (en ambos repos).

| Sistema | Dónde vive | Revisar cuando cambies… |
|---|---|---|
| **MacroPro** (CRM interno) | repo `macropro-matcher`: `index.html` (app completa), `captar.html`, `service-worker.js` | captaciones, inventario, clientes, cartas oferta, compartir, sincronización |
| **Landing** (sitio y zonas privadas) | repo `grupoguiamacrolotes-landing`: `src/` (React/Vite), `netlify/functions/`, `netlify/lib/` | fichas, inventario público, portales, correos/WhatsApp, permisos |
| **GG-IA** (asistente y bot de WhatsApp) | Landing: `/asistente`, `guia-agente`, webhook de WhatsApp | datos de lotes/clientes que consulta, tonos y reglas de envío |
| **Intelligence** | Landing: `public/intelligence.html` | indicadores, valuador, reportes |
| **Supabase** (base única compartida) | tablas, vistas `v_landing_*`, triggers, RPC | cualquier dato: un cambio de esquema afecta a las 4 apps |
| **MacroCotizador** (única fuente de precios) | RPC `admin_set_precio_lote` + candado `lotes_bloquea_precio` | cualquier precio: nadie más escribe precios |

**Piezas únicas (usar estas, no copiarlas):** ficha técnica → `FichaTecnicaUniversal.jsx` + `src/lib/fichaPrint.js` (Landing); alta de lotes → `netlify/lib/lote-alta.mjs` (Landing); precios → `admin_set_precio_lote`; id de lote → minúscula (`loteKey` en MacroPro, `siguienteClaveCR` en la Landing); botones de compartir → `ShareButtons` (MacroPro); envíos automáticos → solo funciones de la Landing.

---

## Qué es MacroPro

CRM inmobiliario de Grupo Guía para macrolotes/desarrollos. Es un **motor de matching**
(Cliente→Lotes y Lote→Clientes) con CRM, dashboard ejecutivo, metas, mapas, búsqueda,
exportación a PDF/PPTX/iCal y sincronización con Supabase. Está construido como PWA instalable.

- **Versión actual:** v8.5.
- **Deploy:** GitHub Pages, repo `sergiogogue/macropro-matcher`, rama `main`.
- **Fuente de la verdad:** `https://raw.githubusercontent.com/sergiogogue/macropro-matcher/main/index.html`
  Bajar con `curl` / `git pull` antes de editar; nunca usar copias viejas.

## Arquitectura

- **Toda la app vive en un solo `index.html`** (~12,790 líneas). No hay build step para la app:
  React 18 + ReactDOM + **Babel standalone** transpilan el JSX en el navegador.
- Librerías por CDN: jsPDF (+ autotable), PDF.js, Leaflet, XLSX (SheetJS), pptxgenjs,
  cliente Supabase v2 (con fallback entre varios CDNs).
- `service-worker.js` para funcionamiento offline (PWA) + `manifest.json`.
- El componente raíz es `MacroProMatcher()`.

## Convenciones del proyecto (IMPORTANTE)

- **El cliente Supabase se llama `sb`** en el código, NO `supabase`.
- **localStorage keys principales:** `macropro_inventory_v1`, `macropro_clients_v1`,
  `macropro_crm_v1` (hay más con prefijo `macropro_`).
- Idioma de UI, comentarios y mensajes: **español**.

## Supabase (verificado 2026-06-03)

- Proyecto: **macropro** (`xugrrabebphdelgwqnwc`), org "Grupo Guia", plan **Free**, región us-east-1.
- **Tablas (esquema public):** `asesores`, `clientes`, `cotizaciones`, `crm_lotes`, `desarrollos`,
  `lotes`, `mapeo_desarrolladores`, `metas`, `plantillas_wa`, `politicas`, `politicas_descuentos`,
  `politicas_planes`, `politicas_v1_legacy`, `politicas_versiones`, `solicitudes_asesor`.
  Backups: `_backup_desarrollos_*`, `_backup_lotes_20260505`, `lotes_backup_*`.
- **⚠ Seguridad:** varias tablas están UNRESTRICTED (RLS desactivado). El endurecimiento de
  RLS es parte del Sprint 6 — ver `SPRINT6_LOGIN_SYNC.md`.

## Decisión de producto

- Son **3 usuarios de confianza**. **TODOS ven y editan TODO.** No hay permisos por territorio.
  El RLS solo distingue "logueado = acceso; sin login = nada". El campo `asesor` de los registros
  es un dato de negocio, NO un control de acceso.

## Reglas de edición y validación

1. **Una fase a la vez.** Subir a producción, validar varios días, y solo entonces la siguiente.
2. **Respaldo antes de tocar nada:** backup del `index.html` + `git tag` + export JSON desde la app.
3. **Probar contra Supabase real ANTES de tocar producción** (usuario de prueba, RLS, lectura/escritura).
4. **No declarar nada "listo" sin probar el flujo real.**
5. **Validar siempre con harness jsdom, no solo con Babel.** Babel puede pasar y el runtime crashear
   por scope de hooks. La app debe montar sin crash.

## Lecciones del proyecto (no repetir errores)

- **Hooks (`useState`/`useEffect`) van en el cuerpo del componente (depth=1)**, nunca dentro de
  funciones helper. El scope incorrecto de hooks crashea en runtime aunque Babel compile.
- **No usar `location.reload()`** tras login/carga: causó loop infinito en iOS PWA.
- **Upsert con cuidado de NULLs:** un upsert con `email`/`clave_unica` en NULL causó duplicación
  masiva (744 clientes, 432 lotes). Validar claves únicas no nulas antes de subir.
- **Sincronización por registro, no por base completa:** upsert por `id`/`clave_unica`
  (last-write-wins por registro), nunca reemplazar toda la tabla — eso permite que un usuario
  pise a otro.
- **ID canónico de lotes = MINÚSCULA.** `loteKey()` (≈línea 187) hace `.toLowerCase()`, así que la
  app siempre escribe ids en minúscula (`cn-001`, `ku-001`). El `id` de Postgres es sensible a
  mayúsculas → `CN-001` ≠ `cn-001` causó duplicación. **No cambiar el case sin migrar todas las
  referencias** (`crm_lotes.lote_id`, etc. apuntan a minúscula).
- **`bajarDeSupabase` (≈línea 1767) HOY solo baja el CRM (`crm_lotes`), NO lotes ni clientes.** Por
  eso un equipo nuevo no se llena solo: hay que importar el Excel (lotes) y/o JSON (clientes/CRM).
  Esto lo resuelve la Fase 2.
- **AuthGate / hooks:** en el scope global del `<script type="text/babel">` solo están
  `useState, useRef, useCallback` (≈línea 126). **`useEffect` NO está** → usar `React.useEffect`.
- **Incidente de datos resuelto 2026-06-03:** la tabla `lotes` tenía 334 filas (duplicados
  mayúscula/minúscula + numeración KU vieja sin cero + un off-by-one en Kulkana). Se reparó contra
  `Inventario_Macrolotes_8.6.xlsx` (147 lotes reales: CN13, CS13, GEN5, KU30, LR1, ML85). Snapshot:
  `lotes_backup_merge_20260603`. Fuente de verdad de lotes = ese Excel; mayúscula KU = autoritativa.
- **La subida (`Migrar a nube`) es un footgun:** subir con ids en MAYÚSCULA re-duplica los lotes
  (incidente repetido 2026-06-04, 147→294). Mitigado con un **índice único** en la base:
  `CREATE UNIQUE INDEX lotes_id_norm_uniq ON lotes (lower(regexp_replace(btrim(id),'\s+','_','g')))`.
  La subida SIEMPRE debe minimizar el id (`loteKey`). Idealmente blindar/deshabilitar esos botones.
- **`MP_READONLY_SHARED = true`**: MacroPro no escribe en tablas compartidas (la Landing es la dueña).
  Excepciones acotadas, pedidas por Dirección: (1) ficha del cliente → `mpUpsertClienteNube`
  (busca por vínculo/correo/teléfono/clave+nombre y luego UPDATE solo con campos con dato, o INSERT;
  nunca upsert ciego), (2) wizard de Cartas oferta → INSERT de cliente nuevo, (3) 🔍 Requerimientos →
  baja lógica (`activo=false`) de compradores de prueba.
- **Arranque rápido (v5.96, 2026-11-16):** el script usa `<script type="text/babel" data-presets="react">`.
  Sin el preset `env`, Babel solo convierte JSX: la carga bajó de ~88 s a ~4 s (medido en Chromium con
  Babel 7.23.2). **No volver a agregar `env`.** Consecuencia: el código corre como JS moderno, así que un
  `const`/`let` usado antes de su declaración **truena** (TDZ) en vez de dar `undefined`. Ejemplo real:
  la lista de dependencias de un `useEffect` usaba `clients` 8 líneas antes de su `useState`. Declarar
  siempre el estado ANTES de usarlo (incluido en arreglos de dependencias). En el harness jsdom usar
  `presets:['react']` y la MISMA versión de Babel que producción (7.23.2).
- **Arranque v5.97 (Fase 1 de rendimiento, 2026-11-16) — cómo carga la app ahora:**
  - Babel **ya no se carga al inicio**. El script al final del `<body>` ("ARRANQUE RÁPIDO") traduce el
    `<script type="text/babel">` una sola vez por versión y guarda el resultado en Cache Storage
    (`mp-app-compilado`); las siguientes aperturas lo ejecutan directo (~0.2 s contra ~3.8 s).
    Cualquier edición del código cambia la huella y se re-traduce sola. **Sigue editando el JSX igual.**
  - React en build de **producción** (`react*.production.min.js`): los warnings de desarrollo ya no salen.
  - **XLSX, pdf.js y PptxGenJS se cargan al usarlos** con `await mpLib("xlsx"|"pdfjs"|"pptx")` (devuelve
    `true` si quedó lista). Código nuevo que use `XLSX.`, `pdfjsLib` o `new PptxGenJS()` DEBE llamar a
    `mpLib` antes. jsPDF y Leaflet siguen cargándose al inicio.
  - El logo de Grupo Guía vive en una sola constante `MP_LOGO_GG_B64` (antes había 4 copias de 185 KB).
  - Service Worker v3: no intercepta Supabase/Netlify; librerías de CDN con versión = caché primero
    (`mp-cdn-v1`, sobrevive a actualizaciones); la app = red primero. Al activar solo borra caches viejos
    de la app (conserva `mp-cdn-v1` y `mp-app-compilado`).
- **Compartir (v5.99, 2026-11-16):** componente de nivel superior `ShareButtons` en `index.html`
  (`url, mensaje, asunto, telefono, email, chico, onToast, etiqueta, mostrarMensaje`): WhatsApp (wa.me),
  Copiar liga (copia SOLO la liga + aviso "¡Liga copiada!") y Correo (mailto). Reutilízalo; no hagas
  botones sueltos. Ligas por contexto (decisión de Dirección): **propietario/opcionador → `/expediente/<liga_token>`**
  (si aún no acepta, `/aceptar?c=<id>`); **comprador → `/mi-oferta/<token>`, SOLO en Cartas oferta**.
  El Journey público para directores vive en `journey.html` (sin datos de clientes).
- **`bajarDeSupabase` ahora FUSIONA, no reemplaza** el CRM (nunca borra lo local). La bajada de
  lotes/clientes completa es trabajo de la Fase 2 (ver `SPRINT6_LOGIN_SYNC.md`).

## Cómo se actualiza a los 3 usuarios

- **Código:** al subir versión a GitHub Pages, se recibe al refrescar (hard reload). En iPad/PWA
  puede tardar; abrir en Safari fuerza la última.
- **Datos:** sincronización automática tras las fases 2 y 3 del Sprint 6. Mientras tanto, protocolo
  manual: "bajar al abrir, subir al cerrar, uno sube a la vez".

## Trabajo en curso

Ver **`SPRINT6_LOGIN_SYNC.md`** — paquete de trabajo del Sprint 6 (login de 3 usuarios +
sincronización automática), a ejecutarse POR FASES.

## 🔐 Accesos (v6.17, 15-dic-2026)
- `ViewAccesos` = ÚNICO lugar para administrar quién entra al portal de su desarrollo (la Landing ya no tiene pantalla).
- Navegación Desarrollador → Desarrollo → personas; ficha por persona (Datos/Desarrollos/Acceso/Actividad).
- Una persona = varias filas de `usuario_desarrollos` (una por desarrollo). Datos de la persona se guardan en
  TODAS sus filas con `landing_desarrollador_ficha_guardar`; el correo solo cambia con `portal-acceso-admin`
  (`cambiar_correo`, mueve también el usuario de Auth). No tocar `rol` (lo leen los tableros).
- Pruebas: `node scripts/test_accesos_ficha.js` y `node scripts/test_accesos_que_ve.js`.
