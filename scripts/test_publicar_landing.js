// ════════════════════════════════════════════════════════════════════════════
// Prueba de MONTAJE del botón "🚀 Subir a Inventario y Publicar en Landing" (9-dic-2026).
// Monta MacroPro en jsdom (Babel 7.23.2, preset react, igual que producción) con Supabase y la
// función de la Landing (captacion-publicar) simulados, abre la captación y recorre:
//   bloqueado (falta precio) → listo → revisión (A/B/C) → editar nombre → publicar → "Listo para vender".
// Datos genéricos. Uso:
//   npm install --no-save jsdom @babel/standalone@7.23.2 react@18.3.1 react-dom@18.3.1
//   node scripts/test_publicar_landing.js
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const MP = path.resolve(__dirname, '..');
const req = (m) => require(path.join(MP, 'node_modules', m));
const { JSDOM } = req('jsdom');
const Babel = req('@babel/standalone');

const html = fs.readFileSync(path.join(MP, 'index.html'), 'utf8');
const m = html.match(/<script type="text\/babel"[^>]*>([\s\S]*?)<\/script>/);
const code = Babel.transform(m[1], { presets: [['react', { runtime: 'classic' }]], sourceType: 'script', filename: 'app.jsx' }).code;

const CAP_ID = 'capta-prueba-0001';
const DOC = (tipo, n) => ({ tipo, nombre: tipo, estatus: 'aprobado', url: 'https://ejemplo.test/' + n });
const fixtures = {
  captaciones: [{ id: CAP_ID, pipeline: 'Nueva opción', propietario: 'Propietario Prueba', contacto: 'Propietario Prueba', ciudad: 'Pueblo Ejemplo', zona: 'Lomas Prueba',
    superficie: 10000, precio_m2: 5000, comision: '5%', asesor_responsable_gg: 'Asesor Prueba', fecha_creacion: '2026-12-01T10:00:00Z', eliminado: false, liga_token: 'tok-prueba',
    documentos_urls: [DOC('Certificado de Uso de Suelo', 'c.pdf'), { tipo: 'Plano del terreno', nombre: 'Plano', url: 'https://ejemplo.test/p.pdf' }, DOC('Fotos del terreno', 'f1.jpg'), DOC('Fotos del terreno', 'f2.jpg'), DOC('Ubicación (KMZ)', 'u.kmz')] }],
};
const PROP = {
  lote: { id: 'cr_042', nombre_terreno: 'Lomas Prueba', superficie_m2: 10000, uso: 'Habitacional Horizontal', uso_suelo: 'H2-U', cos: 0.6, cus: 1.2, viv_max: 19, ciudad: 'Municipio Ejemplo', fortaleza: 'Terreno de 10,000 m².' },
  meta: { fotos_urls: ['https://ejemplo.test/f1.jpg', 'https://ejemplo.test/f2.jpg'], portada_url: 'https://ejemplo.test/f1.jpg', plano_url: 'https://ejemplo.test/p.pdf', kmz_url: 'https://ejemplo.test/u.kmz' },
  auditoria: [
    { clave: 'superficie', titulo: 'Superficie', etq: 'A', nivel: 'ok', texto: 'capturada 10,000 m² · KMZ 9,990 m² (difieren 0.1%)' },
    { clave: 'cabida', titulo: 'Área máx. construible', etq: 'B', nivel: 'ok', texto: '12,000 m² (superficie × CUS)' },
    { clave: 'servicios', titulo: 'Servicios', etq: 'A', nivel: 'aviso', texto: 'falta factibilidad de agua' },
  ],
  notas: [],
};

function q(table) {
  const res = { data: fixtures[table] || [], error: null };
  const p = new Proxy(function () {}, { get(_, k) {
    if (k === 'then') return (ok, ko) => Promise.resolve(res).then(ok, ko);
    if (k === 'single' || k === 'maybeSingle') return () => Promise.resolve({ data: (res.data || [])[0] || null, error: null });
    if (k === 'insert' || k === 'update' || k === 'upsert') return (arg) => { writes.push([table, k, arg]); return p; };
    return () => p;
  } });
  return p;
}
const writes = []; const rpcs = [];
const sb = {
  from: (t) => q(t),
  rpc: (fn, params) => {
    rpcs.push([fn, params]);
    if (fn === 'captacion_doc_estatus') {
      const c = fixtures.captaciones.find((x) => x.id === params.p_cap);
      c.documentos_urls = c.documentos_urls.map((d) => ((d.url || d.path) === params.p_llave ? { ...d, estatus: params.p_estatus } : d));
      return Promise.resolve({ data: c.documentos_urls, error: null });
    }
    return Promise.resolve({ data: null, error: null });
  },
  auth: {
    getSession: () => Promise.resolve({ data: { session: { access_token: 'tk', user: { email: 'direccion@ejemplo.mx', id: 'u1' } } } }),
    getUser: () => Promise.resolve({ data: { user: { email: 'direccion@ejemplo.mx' } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: () => Promise.resolve({}),
  },
  storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: { signedUrl: 'https://signed/x' } }), upload: () => Promise.resolve({ error: null }), getPublicUrl: () => ({ data: { publicUrl: 'https://pub/x' } }), remove: () => Promise.resolve({}) }) },
  channel: () => ({ on() { return this; }, subscribe() { return this; } }),
  removeChannel: () => {},
};

// Estado simulado de la función de la Landing.
const L = { faltan: [], puede: true, pub: null, llamadas: [] };
const respuestaLanding = (body) => {
  L.llamadas.push(body);
  if (body.accion === 'estado') return { ok: true, faltan: L.faltan, puede: L.puede, nombreSugerido: (L.pub && L.pub.propuesta && L.pub.propuesta.lote.nombre_terreno) || 'Lomas Prueba', precio: { precio_m2: 5000, precio_total: 50000000 }, publicada: L.pub && L.pub.estado === 'publicado' ? { loteId: 'cr_042', url: 'https://macrolotes.grupoguia.mx/f/corretaje/cr_042' } : null, pub: L.pub };
  if (body.accion === 'preparar') { if (!body.nombre) return { error: 'Escribe con qué nombre se publica el terreno.' }; L.pub = { estado: 'listo', propuesta: { ...PROP, lote: { ...PROP.lote, nombre_terreno: body.nombre } }, actualizado_at: '2026-12-09T10:00:00Z' }; return { ok: true, estado: 'preparando' }; }
  if (body.accion === 'publicar') { L.pub = { ...L.pub, estado: 'publicado', publicado_por: 'direccion@ejemplo.mx', publicado_at: '2026-12-28T16:42:00Z', propuesta: { ...L.pub.propuesta, lote: { ...L.pub.propuesta.lote, nombre_terreno: body.ajustes.nombre }, registro: { nombre: body.ajustes.nombre, por: 'direccion@ejemplo.mx', at: '2026-12-28T16:42:00Z' } } }; return { ok: true, loteId: 'cr_042', url: 'https://macrolotes.grupoguia.mx/f/corretaje/cr_042', nombre: body.ajustes.nombre, precioOk: true, etapaOk: true, lote: { id: 'cr_042', nombre: body.ajustes.nombre, superficie_m2: 10000, uso: 'Habitacional Horizontal', ciudad: 'Municipio Ejemplo', precio_m2: 5000, precio_total: 50000000 } }; }
  return { error: 'acción' };
};

async function montar() {
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://sergiogogue.github.io/macropro-matcher/' });
  const w = dom.window; const errs = [];
  w.console.error = (...a) => { const s = a.map(String).join(' '); if (!/Warning: |act\(|ReactDOM.render is no longer/.test(s)) errs.push(s); };
  w.console.warn = () => {};
  w.addEventListener('error', (e) => errs.push('window.error: ' + ((e.error && e.error.stack) || e.message)));
  w.localStorage.setItem('macropro_view_v1', JSON.stringify('captacion'));
  w.sb = sb; w.supabase = { createClient: () => sb };
  w.alert = () => {}; w.confirm = () => true; w.open = () => null; w.scrollTo = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  w.fetch = async (url, o = {}) => {
    const u = String(url);
    if (u === 'https://macrolotes.grupoguia.mx/.netlify/functions/captacion-publicar') {
      const j = respuestaLanding(JSON.parse(o.body || '{}'));
      return { ok: !j.error, status: j.error ? 400 : 200, json: async () => j };
    }
    return { ok: false, status: 404, json: async () => ({}), text: async () => '' };
  };
  w.eval(fs.readFileSync(path.join(MP, 'node_modules/react/umd/react.development.js'), 'utf8'));
  w.eval(fs.readFileSync(path.join(MP, 'node_modules/react-dom/umd/react-dom.development.js'), 'utf8'));
  try { w.eval(code); } catch (e) { errs.push('eval: ' + (e.stack || e.message)); }
  await new Promise((r) => setTimeout(r, 2500));
  return { w, errs, D: w.document, text: () => w.document.body.textContent };
}
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const clic = (w, el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
async function abrirCaptacion(a) {
  const el = [...a.D.querySelectorAll('div,tr')].reverse().find((x) => /Lomas Prueba/.test(x.textContent) && x.onclick !== undefined && x.children.length && x.textContent.length < 600);
  // React no expone onclick; hacemos clic en el contenedor más chico que mencione la zona.
  const cand = [...a.D.querySelectorAll('div,tr,span,b,strong')].filter((x) => /Lomas Prueba/.test(x.textContent)).sort((x, y) => x.textContent.length - y.textContent.length)[0];
  clic(a.w, cand || el); await esperar(1500);
}

(async () => {
  let fallos = 0;
  const check = (c, msg) => { console.log((c ? '  ✅ ' : '  ❌ ') + msg); if (!c) fallos++; };

  console.log('▶ Bloqueado: falta el precio');
  L.faltan = ['Precio (por m² o total)']; L.pub = null;
  let a = await montar(); await abrirCaptacion(a);
  let blk = a.D.querySelector('[data-publicar-landing]');
  check(!!blk, 'el bloque 🚀 aparece en el modal de la captación');
  check(blk && blk.getAttribute('data-publicar-estado') === 'bloqueado' && /🔒 Subir a Inventario y Publicar en Landing/.test(blk.textContent) && /Falta: Precio/.test(blk.textContent), 'sale 🔒 bloqueado con "Falta: Precio"');
  check(/📦 Pasar a inventario/.test(a.text()) && /⚡ Cruzar con clientes/.test(a.text()), 'los botones de siempre siguen ahí');
  { const ped = a.w.document.querySelector('[data-ficha-pedir] [data-share-destacado]'); const et = ped && ped.firstElementChild;
    check(!!ped && /1\.5px solid/.test(ped.getAttribute('style') || '') && /Pedir al propietario los documentos/i.test(ped.textContent), '"Pedir al propietario los documentos…" va en un RECUADRO');
    check(!!et && et.style.fontSize === '14px', 'su letrero es grande (14px, antes 11px)');
    check(!!ped && ped.querySelectorAll('button[aria-label]').length === 3, 'conserva sus 3 botones (WhatsApp · Copiar liga · Correo)');
    check(a.w.document.querySelectorAll('[data-share-destacado]').length === 1, 'solo ese bloque cambia (los demás compartir siguen igual)'); }
  console.log('▶ Aceptar cada documento');
  { const filas = [...a.D.querySelectorAll('[data-doc-estatus]')];
    check(filas.length === 5, 'cada documento de la lista trae su estatus (' + filas.length + ')');
    const pend = filas.filter((x) => x.getAttribute('data-doc-estatus') === 'pendiente');
    check(pend.length === 1 && /Por aceptar/i.test(pend[0].textContent) && pend[0].querySelector('[data-doc-aceptar]') && pend[0].querySelector('[data-doc-rechazar]'), 'el plano sin aceptar dice "⏳ Por aceptar" con ✓ Aceptar y ✕ Rechazar');
    check(filas.filter((x) => x.getAttribute('data-doc-estatus') === 'aprobado').every((x) => /Aceptado/i.test(x.textContent) && !x.querySelector('[data-doc-aceptar]')), 'los aceptados dicen "✓ Aceptado" sin botón');
    const cont = a.D.querySelector('[data-docs-por-aceptar]');
    check(cont && cont.getAttribute('data-docs-por-aceptar') === '1' && /Por aceptar: 1 de 5/.test(cont.textContent), 'contador "⏳ Por aceptar: 1 de 5"');
    const nEstado = L.llamadas.filter((x) => x.accion === 'estado').length;
    clic(a.w, pend[0].querySelector('[data-doc-aceptar]')); await esperar(900);
    const call = rpcs.find((x) => x[0] === 'captacion_doc_estatus');
    check(call && call[1].p_cap === CAP_ID && call[1].p_llave === 'https://ejemplo.test/p.pdf' && call[1].p_estatus === 'aprobado', 'Aceptar usa captacion_doc_estatus (la misma función del Expediente Legal)');
    check(a.D.querySelectorAll('[data-doc-estatus="pendiente"]').length === 0 && /Documentos aceptados \(5\)/.test(a.text()), 'queda aceptado y el contador dice "✓ Documentos aceptados (5)"');
    check(L.llamadas.filter((x) => x.accion === 'estado').length > nEstado, 'el bloque 🚀 vuelve a revisar qué falta al aceptar'); }

  console.log('▶ 🏷 Liga de EasyBroker (requisito)');
  { const req = a.D.querySelector('[data-req-easybroker]');
    check(req && req.getAttribute('data-req-easybroker') === 'falta' && /Liga de EasyBroker/.test(req.textContent) && /requisito para publicar/.test(req.textContent), 'la ficha muestra "⬜ 🏷 Liga de EasyBroker · requisito para publicar"');
    const setV = Object.getOwnPropertyDescriptor(a.w.HTMLInputElement.prototype, 'value').set;
    const inpEB = req.querySelector('[data-easybroker-input]');
    setV.call(inpEB, 'https://otro.com/x'); inpEB.dispatchEvent(new a.w.Event('input', { bubbles: true })); await esperar(200);
    check(a.D.querySelector('[data-easybroker-guardar]').disabled && /easybroker\.com/.test(a.D.querySelector('[data-req-easybroker]').textContent), 'una liga que no es de easybroker.com no se deja guardar');
    const nE = L.llamadas.filter((x) => x.accion === 'estado').length; const wAntes = writes.length;
    const inp2 = a.D.querySelector('[data-easybroker-input]');
    setV.call(inp2, 'https://www.easybroker.com/listings/terreno-prueba'); inp2.dispatchEvent(new a.w.Event('input', { bubbles: true })); await esperar(200);
    clic(a.w, a.D.querySelector('[data-easybroker-guardar]')); await esperar(900);
    const w = writes.slice(wAntes).find((x) => x[0] === 'captaciones' && x[1] === 'update');
    check(w && w[2].liga_easybroker === 'https://www.easybroker.com/listings/terreno-prueba' && Object.keys(w[2]).sort().join() === 'liga_easybroker,updated_at', 'se guarda APARTE (solo liga_easybroker, sin el upsert general)');
    const req2 = a.D.querySelector('[data-req-easybroker]');
    check(req2 && req2.getAttribute('data-req-easybroker') === 'ok' && [...req2.querySelectorAll('a')].some((x) => x.getAttribute('href') === 'https://www.easybroker.com/listings/terreno-prueba'), 'queda ✅ con "Abrir ↗" a la liga');
    check(L.llamadas.filter((x) => x.accion === 'estado').length > nE, 'el bloque 🚀 vuelve a revisar qué falta'); }

  console.log('▶ 📦 Pasar a inventario con faltantes');
  { const invAntes = a.w.localStorage.getItem('macropro_inventory_v1') || '[]';
    const bInv = [...a.D.querySelectorAll('button')].find((x) => /📦 Pasar a inventario/.test(x.textContent));
    clic(a.w, bInv); await esperar(900);
    check(/No se puede pasar a inventario\. Falta: Precio/.test(a.text()), 'NO pasa: avisa "🔒 No se puede pasar a inventario. Falta: Precio…"');
    check((a.w.localStorage.getItem('macropro_inventory_v1') || '[]') === invAntes, 'el inventario no cambia');
    check(!!a.D.querySelector('[data-publicar-landing]'), 'el modal sigue abierto'); }
  check(a.errs.length === 0, 'sin errores' + (a.errs.length ? ': ' + a.errs.slice(0, 2).join(' | ') : ''));

  console.log('▶ Sin permiso (no es Dirección)');
  L.faltan = []; L.puede = false;
  a = await montar(); await abrirCaptacion(a);
  blk = a.D.querySelector('[data-publicar-landing]');
  check(blk && blk.getAttribute('data-publicar-estado') === 'sin-permiso' && /Solo Dirección/.test(blk.textContent), 'expediente completo pero no Dirección → lo dice, sin botón');
  console.log('▶ 📦 Pasar a inventario con todo completo');
  { const bInv = [...a.D.querySelectorAll('button')].find((x) => /📦 Pasar a inventario/.test(x.textContent));
    clic(a.w, bInv); await esperar(900);
    const inv = JSON.parse(a.w.localStorage.getItem('macropro_inventory_v1') || '[]');
    check(inv.some((l) => l.origenCaptacion === CAP_ID), 'sí pasa a inventario cuando la regla no marca faltantes');
    check(!a.D.querySelector('[data-publicar-landing]'), 'y cierra el modal'); }

  console.log('▶ Flujo completo: revisar → editar → publicar');
  L.puede = true; L.llamadas = [];
  a = await montar(); await abrirCaptacion(a);
  const setter = Object.getOwnPropertyDescriptor(a.w.HTMLInputElement.prototype, 'value').set;
  const escribe = async (el, v) => { setter.call(el, v); el.dispatchEvent(new a.w.Event('input', { bubbles: true })); await esperar(200); };
  const bIni = a.D.querySelector('[data-publicar-iniciar]');
  check(!!bIni && /🚀 Subir a Inventario y Publicar en Landing/.test(bIni.textContent), 'botón activo "🚀 Subir a Inventario y Publicar en Landing"');
  clic(a.w, bIni); await esperar(400);
  blk = a.D.querySelector('[data-publicar-landing]');
  check(blk && blk.getAttribute('data-publicar-estado') === 'nombre' && /¿Con qué nombre se publica este terreno\?/.test(blk.textContent), 'al tocar 🚀 PREGUNTA "¿Con qué nombre se publica este terreno?"');
  check(!L.llamadas.some((x) => x.accion === 'preparar'), 'todavía no manda nada a revisar');
  let nomInp = blk.querySelector('input[data-publicar-nombre]');
  check(nomInp && nomInp.value === 'Lomas Prueba', 'propone el nombre de la captación');
  await escribe(nomInp, '   ');
  check(a.D.querySelector('[data-publicar-preparar]').disabled, 'sin nombre no deja continuar');
  await escribe(a.D.querySelector('input[data-publicar-nombre]'), 'Lomas del Ejemplo');
  clic(a.w, a.D.querySelector('[data-publicar-preparar]')); await esperar(1200);
  check(L.llamadas.some((x) => x.accion === 'preparar' && x.capId === CAP_ID && x.nombre === 'Lomas del Ejemplo'), 'pide a la Landing preparar la revisión de ESTA captación CON el nombre escrito');
  blk = a.D.querySelector('[data-publicar-landing]');
  check(blk && blk.getAttribute('data-publicar-estado') === 'revision', 'muestra la revisión');
  check(/A · Datos tomados/.test(blk.textContent) && /H2-U/.test(blk.textContent) && /2 fotos/.test(blk.textContent), 'A · datos tomados (clave, fotos)');
  const aud = [...blk.querySelectorAll('[data-aud]')];
  check(aud.length === 3 && /Superficie/.test(aud[0].textContent) && aud[1].textContent.includes('B'), 'B · auditoría con etiquetas A/B');
  check(!!blk.querySelector('[data-publicar-json]') && /cr_042/.test(blk.textContent), 'C · JSON del lote con clave provisional');
  check(/\$5,000\/m²/.test(blk.textContent) && /MacroCotizador/.test(blk.textContent), 'precio visible y aclara que lo registra el MacroCotizador');
  const inp = blk.querySelector('input[data-aj="nombre"]');
  check(inp && inp.value === 'Lomas del Ejemplo', 'la revisión trae el nombre que se escribió, como pregunta obligatoria');
  await escribe(inp, '');
  check(a.D.querySelector('[data-publicar-confirmar]').disabled, 'sin nombre no deja publicar');
  await escribe(blk.querySelector('input[data-aj="nombre"]'), 'Lomas Bonitas');
  check(/Publicar en Landing como «Lomas Bonitas»/.test(a.D.querySelector('[data-publicar-confirmar]').textContent), 'el botón dice con qué nombre se publica');
  const fotos = blk.querySelectorAll('img');
  clic(a.w, fotos[1]); await esperar(200);
  const escriturasAntes = writes.filter((w) => w[0] === 'captaciones').length;
  clic(a.w, a.D.querySelector('[data-publicar-confirmar]')); await esperar(1500);
  const pubCall = L.llamadas.find((x) => x.accion === 'publicar');
  check(pubCall && pubCall.ajustes.nombre === 'Lomas Bonitas' && pubCall.ajustes.portada_url === 'https://ejemplo.test/f2.jpg' && pubCall.ajustes.clave === 'H2-U', 'publica con los ajustes (nombre y portada elegida)');
  blk = a.D.querySelector('[data-publicar-landing]');
  check(blk && blk.getAttribute('data-publicar-estado') === 'publicado' && /Lomas Bonitas publicado en Landing\. Listo para vender\./.test(blk.textContent), 'F · "✅ Lomas Bonitas publicado en Landing. Listo para vender."');
  const ver = [...blk.querySelectorAll('a')].find((x) => /Ver ficha/.test(x.textContent));
  check(ver && ver.getAttribute('href') === 'https://macrolotes.grupoguia.mx/f/corretaje/cr_042', 'liga "Ver ficha" a /f/corretaje/cr_042');
  { const reg = blk.querySelector('[data-publicar-registro]');
    check(reg && /publicado como «Lomas Bonitas»/.test(reg.textContent) && /direccion@ejemplo\.mx/.test(reg.textContent) && /2026/.test(reg.textContent), 'queda el registro: publicado como «Lomas Bonitas» · por quién · cuándo'); }
  check(!!blk.querySelector('button[aria-label="Copiar liga"]') && /Compartir ficha/.test(blk.textContent), 'trae los botones de compartir (ShareButtons)');
  const caps = JSON.parse(a.w.localStorage.getItem('macropro_captaciones_v1') || a.w.localStorage.getItem(Object.keys(a.w.localStorage).find((k) => /captac/i.test(k))) || '[]');
  const c0 = (caps || []).find((c) => c.id === CAP_ID);
  check(c0 && c0.publicadaLoteId === 'cr_042' && c0.loteInventarioId === 'cr_042' && c0.pipeline === 'En inventario', 'la captación local queda publicada (cr_042 · En inventario)');
  const inv = JSON.parse(a.w.localStorage.getItem('macropro_inventory_v1') || '[]');
  check(Array.isArray(inv) && inv.some((l) => l.id === 'cr_042' && l.nombre === 'Lomas Bonitas' && l.precio_m2 === 5000), 'el lote entra al inventario local de MacroPro (cr_042)');
  check(writes.filter((w) => w[0] === 'captaciones').length === escriturasAntes, 'al publicar NO re-sube la fila completa de la captación (no pisa la nube)');
  check(/Este terreno ya está publicado en el Inventario/.test(a.text()), 'el modal ya dice "ya está publicado"');
  check(a.errs.length === 0, 'sin errores en todo el flujo' + (a.errs.length ? ': ' + a.errs.slice(0, 2).join(' | ') : ''));

  console.log('▶ Ya publicado (al volver a abrir)');
  a = await montar(); await abrirCaptacion(a);
  blk = a.D.querySelector('[data-publicar-landing]');
  check(blk && blk.getAttribute('data-publicar-estado') === 'publicado' && !!blk.querySelector('[data-publicar-actualizar]'), 'muestra publicado + "Volver a revisar y actualizar la ficha"');
  check(/publicado como «Lomas Bonitas»/.test((blk.querySelector('[data-publicar-registro]') || {}).textContent || ''), 'el registro se ve al volver a abrir');
  clic(a.w, blk.querySelector('[data-publicar-actualizar]')); await esperar(400);
  blk = a.D.querySelector('[data-publicar-landing]');
  check(blk && blk.getAttribute('data-publicar-estado') === 'nombre' && blk.querySelector('input[data-publicar-nombre]').value === 'Lomas Bonitas', 'al actualizar vuelve a preguntar el nombre (propone el publicado)');
  check(a.errs.length === 0, 'sin errores' + (a.errs.length ? ': ' + a.errs.slice(0, 2).join(' | ') : ''));

  console.log(fallos ? `\n❌ ${fallos} verificación(es) fallaron` : '\n✅ TODO OK');
  process.exit(fallos ? 1 : 0);
})();
