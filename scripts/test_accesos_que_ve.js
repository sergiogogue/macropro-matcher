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
let devMin = { _todos: 'visita' };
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
    if (n === 'app_config_get') return { data: devMin, error: null };
    if (n === 'dev_etapa_minima_set') { const k = a.p_desarrollo || '_todos'; devMin = { ...devMin }; if (a.p_etapa) devMin[k] = a.p_etapa; else delete devMin[k]; return { data: devMin, error: null }; }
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
  ok(!!$('[data-acc-que-ve]'), 'Hay botón "👁 Qué ve" en la tarjeta de TYA');
  clic($('[data-acc-que-ve]')); await espera();
  ok(!!$('[data-acc-ve-panel]'), 'Se abre el panel Qué ve');
  const t = (d, k) => $(`[data-acc-ve-toggle="${d}|${k}"]`);
  ok(t('GRANVALLE', 'inventario') && t('GRANVALLE', 'inventario').textContent === 'Sí', 'GRANVALLE · Inventario = Sí (lee "Granvalle" sin importar mayúsculas)');
  ok(t('GRANVALLE', 'foda') && t('GRANVALLE', 'foda').textContent === 'No', 'GRANVALLE · FODA = No');
  clic(t('GRANVALLE', 'foda')); await espera(120);
  const u1 = log.filter((x) => x.upsert === 'rc_secciones_vis').pop();
  ok(u1 && u1.filas.length === 1 && u1.filas[0].desarrollo === 'Granvalle' && u1.filas[0].seccion === 's-foda' && u1.filas[0].desarrollador === true && u1.opt.onConflict === 'desarrollo,seccion', 'Prender FODA escribe Granvalle/s-foda = true (mismo nombre que Intelligence, sin duplicar)');
  ok(t('GRANVALLE', 'foda').textContent === 'Sí', 'El interruptor se ve en Sí tras guardar');
  clic(t('Kulkana', 'capdo')); await espera(120);
  const u2 = log.filter((x) => x.upsert === 'rc_secciones_vis').pop();
  ok(u2.filas.length === 1 && u2.filas[0].seccion === 'rc-capdo' && u2.filas[0].desarrollador === true, 'Prender Plan CAP-DO escribe rc-capdo');
  clic(t('Kulkana', 'capdo')); await espera(120);
  const u3 = log.filter((x) => x.upsert === 'rc_secciones_vis').pop();
  ok(u3.filas.length === 2 && u3.filas.every((f) => f.desarrollador === false) && u3.filas.map((f) => f.seccion).sort().join() === 'rc-capdo,s-motor', 'Apagar Plan CAP-DO apaga sus 2 bloques (rc-capdo y s-motor)');
  // 🚦 Prospectos desde
  const sel = (d) => $(`[data-acc-min="${d}"]`);
  ok(sel('Kulkana') && sel('Kulkana').value === 'visita', 'Prospectos desde: Kulkana usa "Visita" (valor para todos)');
  const cambia = (el, v) => { const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set; setter.call(el, v); el.dispatchEvent(new window.Event('change', { bubbles: true })); };
  cambia(sel('Kulkana'), 'cita'); await espera(120);
  const m1 = log.filter((x) => x.rpc === 'dev_etapa_minima_set').pop();
  ok(m1 && m1.a.p_desarrollo === 'kulkana' && m1.a.p_etapa === 'cita', 'Cambiar Kulkana a "Cita" guarda la excepción del desarrollo');
  ok(sel('Kulkana').value === 'cita' && sel('Capital Sur').value === 'visita', 'Solo Kulkana cambia; los demás siguen en Visita');
  cambia($('[data-acc-min-todos]'), 'interesado'); await espera(120);
  const m2 = log.filter((x) => x.rpc === 'dev_etapa_minima_set').pop();
  ok(m2 && m2.a.p_desarrollo === null && m2.a.p_etapa === 'interesado' && sel('Capital Sur').value === 'interesado' && sel('Kulkana').value === 'cita', 'El valor "para todos" cambia a los que no tienen excepción');
  // ✏️ Desarrollos de Lalo: agregar Alva, quitar Kulkana, volver a dar Punto Sur
  const ed = $('[data-acc-editar-des="lvega@tya.com.mx"]'); ok(!!ed, 'Hay botón "✏️ Desarrollos" por persona'); clic(ed); await espera();
  ok(!!$('[data-acc-guardar-des]'), 'Se abre el editor de desarrollos (sin botones de contraseña ni liga)');
  const chip = (nom) => [...window.document.querySelectorAll('button')].find((b) => b.textContent.replace('✓ ', '').startsWith(nom) && b.textContent.includes('· TYA'));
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
  console.log('\nRPC: ' + rp.join(' · '));
} catch (e) { console.error('❌ Error en la prueba:', e); fallos++; }
  console.log(fallos ? `\n❌ ${fallos} prueba(s) fallaron.` : '\n✅ TODAS EN VERDE');
  process.exit(fallos ? 1 : 0);
})();
