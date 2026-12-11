#!/usr/bin/env node
/*
 * Prueba de Accesos (Dirección 30-nov): "👁 Qué ve" por desarrollo (escribe rc_secciones_vis, el mismo dato de
 * Intelligence) y "✏️ Desarrollos" por persona (agrega/activa/suspende). Monta ViewAccesos en jsdom con un Supabase
 * simulado y hace los clics reales. Solo local/CI. Uso: node scripts/test_accesos_que_ve.js
 */
const fs = require('fs'), path = require('path'), Babel = require('@babel/standalone'), { JSDOM } = require('jsdom');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.match(/<script type="text\/babel"[^>]*>([\s\S]*?)<\/script>/)[1];
const dom = new JSDOM('<!DOCTYPE html><html><body><div id="root"></div><div id="t"></div></body></html>', { url: 'https://sergiogogue.github.io/macropro-matcher/', pretendToBeVisual: true });
const { window } = dom;
Object.defineProperty(global, 'navigator', { value: window.navigator, configurable: true }); Object.assign(global, { window, document: window.document, location: window.location, localStorage: window.localStorage, HTMLElement: window.HTMLElement, getComputedStyle: window.getComputedStyle });
window.scrollTo = () => {}; window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
window.confirm = () => true; global.fetch = () => Promise.reject(new Error('no-net'));
window.React = require('react'); window.ReactDOM = require('react-dom'); global.React = window.React;
const { useState, useEffect, useRef, useCallback, useMemo } = React; Object.assign(global, { useState, useEffect, useRef, useCallback, useMemo });
const realRender = window.ReactDOM.render; window.ReactDOM.render = () => {}; global.ReactDOM = window.ReactDOM;

// ── Supabase simulado ──
const log = [];
let rows = [
  { id: 'r-cs', correo: 'lvega@tya.com.mx', nombre: 'Lalo Vega', empresa: 'TYA', desarrollo_id: 'cs', desarrollo: 'Capital Sur', estado: 'activo', convenio_firmado: true, registrado: true },
  { id: 'r-gv', correo: 'lvega@tya.com.mx', nombre: 'Lalo Vega', empresa: 'TYA', desarrollo_id: 'gv', desarrollo: 'GRANVALLE', estado: 'activo', convenio_firmado: true, registrado: true },
  { id: 'r-ku', correo: 'lvega@tya.com.mx', nombre: 'Lalo Vega', empresa: 'TYA', desarrollo_id: 'ku', desarrollo: 'Kulkana', estado: 'activo', convenio_firmado: true, registrado: true },
  { id: 'r-ps', correo: 'lvega@tya.com.mx', nombre: 'Lalo Vega', empresa: 'TYA', desarrollo_id: 'ps', desarrollo: 'Punto Sur', estado: 'suspendido', convenio_firmado: true, registrado: true },
];
const cat = [{ id: 'cs', nombre: 'Capital Sur', desarrollador: 'TYA' }, { id: 'gv', nombre: 'GRANVALLE', desarrollador: 'TYA' }, { id: 'ku', nombre: 'Kulkana', desarrollador: 'TYA' }, { id: 'ps', nombre: 'Punto Sur', desarrollador: 'TYA' }, { id: 'al', nombre: 'Alva', desarrollador: 'TYA' }];
let rcVis = [{ desarrollo: 'Granvalle', seccion: 's-inv', desarrollador: true }, { desarrollo: 'Kulkana', seccion: 's-result', desarrollador: true }];
const q = (data) => { const p = Promise.resolve({ data, error: null }); const o = new Proxy(p, { get: (t, k) => (k === 'then' || k === 'catch' || k === 'finally') ? t[k].bind(t) : () => o }); return o; };
window.sb = {
  auth: { getUser: async () => ({ data: { user: { email: 'sergio@grupoguia.mx' } } }), getSession: async () => ({ data: { session: { access_token: 'x' } } }) },
  from: (t) => ({
    select: () => q(t === 'rc_secciones_vis' ? rcVis : []),
    upsert: (filas, opt) => { log.push({ upsert: t, filas, opt }); return Promise.resolve({ error: null }); },
  }),
  rpc: async (n, a) => {
    log.push({ rpc: n, a });
    if (n === 'landing_es_admin') return { data: true, error: null };
    if (n === 'landing_desarrolladores_admin') return { data: rows, error: null };
    if (n === 'landing_desarrollos_cat') return { data: cat, error: null };
    if (n === 'landing_invitaciones_admin') return { data: [], error: null };
    if (n === 'landing_invitacion_crear') { a.p.desarrollo_ids.forEach((id) => { if (!rows.some((r) => r.desarrollo_id === id)) rows = [...rows, { id: 'r-' + id, correo: a.p.correo, nombre: 'Lalo Vega', empresa: 'TYA', desarrollo_id: id, desarrollo: cat.find((c) => c.id === id).nombre, estado: 'pendiente', convenio_firmado: false, registrado: true }]; }); return { data: { token: 't' }, error: null }; }
    if (n === 'landing_desarrollador_estado') { rows = rows.map((r) => r.id === a.p_id ? { ...r, estado: a.p_estado } : r); return { data: null, error: null }; }
    if (n === 'landing_desarrollador_convenio') { rows = rows.map((r) => r.id === a.p_id ? { ...r, convenio_firmado: a.p_firmado } : r); return { data: null, error: null }; }
    return { data: null, error: null };
  },
};
const out = Babel.transform(code, { presets: [['react', { runtime: 'classic' }]], filename: 'app.jsx' }).code;
eval(out);
let fallos = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fallos++; };
const espera = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => window.document.querySelector(s);
const clic = (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const toasts = [];
(async () => {
  try {
    realRender(React.createElement(ViewAccesos, { onToast: (t) => toasts.push(t) }), window.document.getElementById('root'));
  } catch (e) { console.error('❌ CRASH al montar Accesos:', e); process.exit(1); }
  try {
  await espera(200);
  ok(!$('[data-acc-que-ve]') && !!$('[data-acc-ve-intel]'), 'Sin panel Qué ve: las secciones se deciden en Intelligence (solo se muestra el resumen)');
  ok(!!$('[data-acc-cambiar-des="lvega@tya.com.mx"]') && !!$('[data-acc-nombre="lvega@tya.com.mx"]'), 'Junto a sus desarrollos hay "✏️ Cambiar" y el nombre también abre el selector');
  clic($('[data-acc-nombre="lvega@tya.com.mx"]')); await espera();
  ok(!!$('[data-acc-guardar-des]'), 'Clic en el nombre abre "Desarrollos que ve"');
  ok(!!$('[data-acc-des-modal] [data-acc-guardar-des]') && !!$('[data-acc-des-cerrar]'), 'Se abre una VENTANA completa con Guardar y ✕ Cerrar a la vista');
  ok($('[data-acc-des-modal]').textContent.includes('lvega@tya.com.mx') && $('[data-acc-des-modal]').textContent.includes('De TYA'), 'La ventana dice de quién es y agrupa los desarrollos de su empresa');
  if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, '<!doctype html><meta charset=utf-8><body style="margin:0;font-family:Montserrat,Arial,sans-serif;background:#eef2f6;min-height:100vh">' + $('[data-acc-des-modal]').outerHTML + '</body>');
  clic($('[data-acc-des-cerrar]')); await espera();
  ok(!$('[data-acc-des-modal]'), '✕ cierra la ventana');
  clic($('[data-acc-nombre="lvega@tya.com.mx"]')); await espera();
  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' })); await espera();
  ok(!$('[data-acc-des-modal]'), 'Esc cierra la ventana');
  clic($('[data-acc-nombre="lvega@tya.com.mx"]')); await espera();
  clic([...window.document.querySelectorAll('[data-acc-des-modal] button')].find((b) => b.textContent === 'Cancelar')); await espera();
  ok(!$('[data-acc-des-modal]'), 'Cancelar cierra la ventana');
  // 📨 Mandar acceso (ventana completa)
  clic($('[data-acc-mandar="lvega@tya.com.mx"]')); await espera();
  const M = $('[data-acc-carta-modal="lvega@tya.com.mx"]');
  ok(!!M, 'Mandar liga abre una VENTANA completa');
  ok(M && ['Capital Sur', 'GRANVALLE', 'Kulkana'].every((d) => M.textContent.includes(d)) && !/Punto Sur/.test(M.querySelector('div').textContent.split('Lo que verá')[0] || ''), 'Desarrollos que ve = los activos (sin el suspendido)');
  const ve = $('[data-acc-carta-ve]').textContent;
  ok(/✓ Metas y ventas/.test(ve) && /✓ Inventario/.test(ve) && /✕ FODA|✓ FODA/.test(ve), 'Lo que verá sale de Intelligence (palomitas y tachas)');
  ok(/Prospectos desde: Visita/.test(M.textContent), 'Muestra "Prospectos desde: Visita"');
  ok(/<b>Intelligence<\/b>/.test($('[data-acc-carta-prev]').innerHTML) && $('[data-acc-carta-prev] ul'), 'Vista previa con negritas y viñetas');
  if (process.env.DUMP2) fs.writeFileSync(process.env.DUMP2, '<!doctype html><meta charset=utf-8><body style="margin:0;font-family:Arial,sans-serif;background:#eef2f6;min-height:100vh">' + $('[data-acc-carta-modal]').outerHTML + '</body>');
  clic($('[data-acc-carta-tab="edit"]')); await espera();
  ok(!!$('[data-acc-carta-texto]'), 'Pestaña Editar texto muestra el texto');
  ok(/wa\.me\/\?text=/.test($('[data-acc-carta-wa]').href) && /^mailto:lvega/.test($('[data-acc-carta-mail]').getAttribute('href')), 'WhatsApp y correo llevan el mensaje y su dirección');
  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' })); await espera();
  ok(!$('[data-acc-carta-modal]'), 'Esc cierra la ventana');
  clic($('[data-acc-mandar="lvega@tya.com.mx"]')); await espera(); clic($('[data-acc-carta-cerrar]')); await espera();
  ok(!$('[data-acc-carta-modal]'), '✕ cierra la ventana');
  // ✏️ Desarrollos de Lalo: agregar Alva, quitar Kulkana, volver a dar Punto Sur
  const ed = $('[data-acc-cambiar-des="lvega@tya.com.mx"]'); ok(!!ed, 'Hay botón "✏️ Cambiar" por persona'); clic(ed); await espera();
  ok(!!$('[data-acc-des-modal] [data-acc-guardar-des]'), 'Se abre la ventana de desarrollos (sin botones de contraseña ni liga)');
  const chip = (nom) => [...window.document.querySelectorAll('[data-acc-des-modal] button')].find((b) => b.textContent.replace('✓ ', '').startsWith(nom) && b.textContent.includes('· TYA'));
  ok(chip('Kulkana').textContent.startsWith('✓') && !chip('Punto Sur').textContent.startsWith('✓'), 'Marcados: los activos; Punto Sur (suspendido) desmarcado');
  clic(chip('Alva')); await espera(); clic(chip('Kulkana')); await espera(); clic(chip('Punto Sur')); await espera();
  log.length = 0; clic($('[data-acc-guardar-des]')); await espera(300);
  const rp = log.filter((x) => x.rpc).map((x) => x.rpc + (x.a && x.a.p_id ? '(' + x.a.p_id + ':' + (x.a.p_estado || x.a.p_firmado) + ')' : x.a && x.a.p ? '(' + x.a.p.desarrollo_ids.join() + ')' : ''));
  ok(rp.includes('landing_invitacion_crear(al)'), 'Agrega Alva (solo el nuevo) con landing_invitacion_crear');
  ok(rp.includes('landing_desarrollador_convenio(r-al:true)') && rp.includes('landing_desarrollador_estado(r-al:activo)'), 'Alva queda con convenio y activo (la persona ya estaba activa)');
  ok(rp.includes('landing_desarrollador_estado(r-ps:activo)'), 'Punto Sur se reactiva');
  ok(rp.includes('landing_desarrollador_estado(r-ku:suspendido)'), 'Kulkana se suspende (no se borra)');
  ok(!rp.some((x) => /estado_correo|portal-acceso/.test(x)), 'No toca la contraseña ni el estado de toda la persona');
  ok(toasts.some((x) => /actualizados/.test(x)), 'Aviso de guardado');
  ok(!$('[data-acc-des-modal]'), 'Al guardar, la ventana se cierra');
  console.log('\nRPC: ' + rp.join(' · '));
} catch (e) { console.error('❌ Error en la prueba:', e); fallos++; }
  console.log(fallos ? `\n❌ ${fallos} prueba(s) fallaron.` : '\n✅ TODAS EN VERDE');
  process.exit(fallos ? 1 : 0);
})();
