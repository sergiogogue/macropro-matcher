# Changelog — MacroPro

> ⚠ **Versión a unificar (R-11):** el badge de la UI muestra **v5.2** y hay
> referencias internas a **v8.5**. Falta decidir el número canónico y mostrarlo
> desde una sola fuente. **No se cambió el número** para no arriesgar; pendiente
> de decisión.

## 2026-12-28 (4) · Un solo camino para publicar (macropro-v188)
- Administrador → "✅ Aprobar · Revisión de Dirección": ya no promete que "la Landing la publicará"; para publicar se usa
  🚀 Publicar en Landing en la ficha (único camino; la Landing retiró "⬆ Publicar captaciones").
- SQL en la Landing: `correccion_floresta_maestros_2026-12-28.sql` (cr_042 "Floresta Altas"; "maestros" sin aprobación).

## 2026-12-28 (3) · La Liga Mágica del expediente ya no vence (macropro-v187)
- La liga /expediente/<token> no vence mientras la captación exista (SQL en la Landing:
  `liga_expediente_sin_vencimiento_2026-12-28.sql`). Antes vencía a los 15 días y las 35 estaban vencidas.
- "♻ Regenerar Liga": textos sin "15 días"; avisa que la liga actual no vence y que regenerar solo es para una liga mal enviada.

## 2026-12-28 (2) · Liga de EasyBroker como requisito en la ficha de captación (macropro-v186)
- Ficha → lista de documentos: "⬜/✅ 🏷 Liga de EasyBroker · requisito para publicar", con campo y Guardar
  (componente `CapEasyBrokerReq`; se guarda APARTE en `captaciones.liga_easybroker`, nunca en el upsert general).
  Solo acepta ligas https de easybroker.com. La exige la regla única de la Landing (🚀, 📦, "Aprobar y publicar") y al
  publicar aparece en la ficha técnica del terreno como "Ver en EasyBroker".
- Expediente Legal: mismas palabras que la lista (✓ Aceptar / ✕ Rechazar · ⏳ Por aceptar).
- Prueba: `scripts/test_publicar_landing.js` 55/55. Requiere el SQL `captacion_liga_easybroker_2026-12-28.sql` (Landing).

## 2026-12-28 · Captación: nombre al publicar, aceptar documentos y candado de inventario (macropro-v185)
- 🚀 Subir a Inventario y Publicar: al tocarlo PREGUNTA "¿Con qué nombre se publica este terreno?" (obligatorio). La revisión
  lo trae como pregunta destacada; "Publicar" no se habilita sin nombre y dice «como …». El recuadro verde muestra el registro:
  publicado como «nombre» · por quién · cuándo. "Volver a revisar" vuelve a preguntar el nombre.
- Documentos de la ficha y "Otros archivos": chip ✓ Aceptado / ⏳ Por aceptar / ✕ Rechazado con botones ✓ Aceptar y ✕ Rechazar,
  y contador "Por aceptar: N de M". Una sola función (`estatusDocCaptacion`, RPC `captacion_doc_estatus`) que también usa el
  Expediente Legal. Al aceptar, el bloque 🚀 vuelve a revisar qué falta.
- 📦 Pasar a inventario (ficha y tarjeta del tablero) y "Aprobar y publicar" (Administrador): no pasan si la regla de la Landing
  (`faltantesPublicar`) marca faltantes, p. ej. documentos sin aceptar. Si no se puede verificar, tampoco pasan.
- Ficha: "Pedir al propietario los documentos" en recuadro y con letrero grande (`ShareButtons destacado`, PR #244).
- Prueba: `scripts/test_publicar_landing.js` 50/50.

## 2026-12-16 · Regla Maestra: protocolos y plantilla de PR (solo documentación)
- `AUDITORIA_MACROPRO.md` y `COMO_ACTUALIZAR.md` apuntan a la Regla Maestra como criterio de aceptación; nueva
  `.github/pull_request_template.md` con el reporte de cumplimiento. Texto único de la regla: Landing (`CLAUDE.md` 🛑 y
  `docs/master/REGLA_TRANSVERSAL.md`). Sin cambios en `index.html`.

## 2026-12-16 · Regla transversal + retiro de copia vieja
- `CLAUDE.md`: la regla maestra (agregada en #240) apunta a su texto único y al mapa del ecosistema de la Landing (`docs/master/REGLA_TRANSVERSAL.md`).
- Primera aplicación: se retira `index (40).html`, copia de v6.17 subida por error el 15-dic (PR #238) que GitHub Pages publicaba y seguía pidiendo API key de Anthropic en el navegador. Nada la referenciaba.

## 2026-12-16 · v6.18 · 🔒 IA sin API key en el navegador
- Las 3 llamadas de IA (ranking de clientes/lotes, análisis de entorno DENUE y análisis de prospecto) ya NO van
  directo a `api.anthropic.com` con la llave guardada en el navegador: pasan por el proxy de la Landing
  `https://macrolotes.grupoguia.mx/api/ia-intelligence` (helper `mpIA`), que exige la sesión de Supabase
  @grupoguia.mx y guarda la llave en Netlify. Al abrir la app se borra `macropro_api_key` del localStorage.
- Se quitó el botón 🔑/⚠️ de la barra (la ventana de API key quedó sin acceso).
- Se eliminó `netlify/functions/claude.js`: era un proxy ABIERTO (sin login, CORS `*`, cualquier modelo) que nadie usaba.
- Validación: `scripts/validate.js` OK; `scripts/smoke_mount.js` da el mismo resultado antes y después (sus fallas
  son previas y no tocan la IA). Proxy en producción verificado: CORS para github.io = 204; sin sesión = 401.

## 2026-12-15 · v6.17 · 🔐 Accesos por Desarrollador → Desarrollo → personas
- Navegador de 3 columnas (desarrollador → desarrollo → personas); recuerda la última selección.
- Ficha completa de cada persona (panel derecho): **Datos** (nombre, teléfono, puesto, puede publicar, notas;
  correo con "Cambiar" vía la función `portal-acceso-admin` acción `cambiar_correo`), **Desarrollos**, **Acceso**
  (activar, contraseña, liga, ver como, VIP, suspender, quitar) y **Actividad**.
- Guarda con el RPC `landing_desarrollador_ficha_guardar` (Landing `supabase/accesos_ficha_v1.sql`); sin ese SQL
  muestra aviso y guarda por fila con `landing_desarrollador_guardar` (no permite borrar teléfono).
- "Quitar de este desarrollo" suspende solo ese desarrollo; "Dar acceso" a persona existente o nueva.
- Fix: guardar "Desarrollos que ve" con una búsqueda activa ya no pierde a la persona.
- Pruebas: `scripts/test_accesos_ficha.js` (nueva) y `scripts/test_accesos_que_ve.js` (actualizada).

## 2026-09 · Remediación (spec R-xx) y correcciones

### Seguridad / auditoría
- **R-06** Escaneo de secretos: repo limpio (árbol + historial). Sin API keys reales.
- **R-01** (listo para desplegar) Edge Function `anthropic-proxy` — saca la API key
  de Anthropic del navegador (token en secreto de servidor, exige JWT, CORS restringido).
- **R-03** (listo para aplicar) `sql/rls_audit.sql` — auditoría + endurecimiento RLS por partes.

### Robustez / anti-bugs
- **R-07/R-08** Guard `scripts/validate.js` + CI `.github/workflows/validate.yml`:
  falla si el JSX no compila o si una lista de etapas del pipeline omite una etapa
  de `PIPELINE_STAGES` (fuente única). Previene la clase de bug "etapa desaparecida".
- **R-10** `scripts/mount.js` en CI: verifica que la app monta sin crash.
- **R-09** Auto-sanación de filtros atorados en **Metas** y **Ejecutivo** (no dejan la vista vacía).
- Fix: mapa de orden usaba `"En negociacion"` sin acento (la etapa canónica es
  `"En negociación"`) — un deal en esa etapa se rankeaba mal. (Lo detectó el guard.)

### Limpieza
- **R-17** Eliminados archivos duplicados (`intelligence (8|9).html`).
- **R-16** `docs/ANEXOS_AUDITORIA.md` (A–F) con datos pre-llenados.

## 2026-08/09 · Funcionalidad
- **Pipeline de HubSpot** (solo lectura) desde `hubspot_deals_pendientes`, 7 columnas
  agrupadas, frescura visible, respeta filtros del CRM.
- **Documentos de captación**: subida desde la ficha de Opción y desde `captar.html`
  (checklist, estado "listo para analizar", depuración manual).
- **Bug "Cotización"**: prospectos en esa etapa desaparecían del Ejecutivo — corregido
  en todas las listas de etapas.
- **Control de Vendidos** en Ejecutivo (Con / Ocultar / Solo vendidos).
- **Metas**: persistencia en la nube, scorecard al mes, apartados del mes.
