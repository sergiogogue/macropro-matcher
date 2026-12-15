#!/usr/bin/env node
/*
 * Prueba de Accesos · navegador Desarrollador → Desarrollo → persona y FICHA de 4 pestañas (Dirección 15-dic-2026). Monta ViewAccesos en jsdom con un Supabase
 * simulado y hace los clics reales. Solo local/CI. Uso: node scripts/test_accesos_ficha.js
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

// ── Supabase simulado (dos escenarios: con y sin supabase/accesos_ficha_v1.sql) ──
const log = []; let fetchLog = [];
const base = () => [
  { id: 'r-cs', correo: 'lvega@tya.com.mx', nombre: 'Lalo Vega', empresa: 'TYA', telefono: null, desarrollo_id: 'cs', desarrollo: 'Capital Sur', estado: 'activo', convenio_firmado: true, registrado: true, puede_publicar: true },
  { id: 'r-ku', correo: 'lvega@tya.com.mx', nombre: 'Lalo Vega', empresa: 'TYA', telefono: null, desarrollo_id: 'ku', desarrollo: 'Kulkana', estado: 'activo', convenio_firmado: true, registrado: true, puede_publicar: true },
  { id: 'r-fp', correo: 'fperez@tya.com.mx', nombre: 'Fernando Perez', empresa: 'TYA', telefono: '3311112222', desarrollo_id: 'cs', desarrollo: 'Capital Sur', estado: 'activo', convenio_firmado: true, registrado: true, puede_publicar: true },
];
let SQL = true, rows = base().map((r) => ({ ...r, puesto: null, notas: null }));
const cat = [{ id: 'cs', nombre: 'Capital Sur', desarrollador: 'TYA' }, { id: 'ku', nombre: 'Kulkana', desarrollador: 'TYA' }, { id: 'vi', nombre: 'Valle Imperial', desarrollador: 'GIG' }];
const q = (data) => { const p = Promise.resolve({ data, error: null }); const o = new Proxy(p, { get: (t, k) => (k === 'then' || k === 'catch' || k === 'finally') ? t[k].bind(t) : () => o }); return o; };
window.sb = {
  auth: { getUser: async () => ({ data: { user: { email: 'admin@ejemplo.mx' } } }), getSession: async () => ({ data: { session: { access_token: 'x' } } }) },
  from: () => ({ select: () => q([]), upsert: () => Promise.resolve({ error: null }) }),
  rpc: async (n, a) => {
    log.push({ rpc: n, a });
    if (n === 'landing_es_admin') return { data: true, error: null };
    if (n === 'landing_desarrolladores_admin') return { data: rows, error: null };
    if (n === 'landing_desarrollos_cat') return { data: cat, error: null };
    if (n === 'landing_invitaciones_admin') return { data: [], error: null };
    if (n === 'landing_desarrollador_ficha_guardar') { if (!SQL) return { data: null, error: { message: 'Could not find the function public.landing_desarrollador_ficha_guardar(p) in the schema cache' } };
      rows = rows.map((r) => r.correo === a.p.correo ? { ...r, ...a.p } : r); return { data: { ok: true, filas: 2 }, error: null }; }
    if (n === 'landing_desarrollador_guardar') { rows = rows.map((r) => r.id === a.p.id ? { ...r, nombre: a.p.nombre, telefono: a.p.telefono } : r); return { data: { ok: true }, error: null }; }
    if (n === 'landing_invitacion_crear') { a.p.desarrollo_ids.forEach((id) => { if (!rows.some((r) => r.correo === a.p.correo && r.desarrollo_id === id)) rows = [...rows, { id: 'r-' + a.p.correo[0] + id, correo: a.p.correo, nombre: a.p.nombre, empresa: 'TYA', desarrollo_id: id, desarrollo: cat.find((c) => c.id === id).nombre, estado: 'pendiente', convenio_firmado: false, registrado: true, puesto: null, notas: null }]; }); return { data: { token: 't' }, error: null }; }
    if (n === 'landing_desarrollador_estado') { rows = rows.map((r) => r.id === a.p_id ? { ...r, estado: a.p_estado } : r); return { data: null, error: null }; }
    if (n === 'landing_desarrollador_convenio') { rows = rows.map((r) => r.id === a.p_id ? { ...r, convenio_firmado: a.p_firmado } : r); return { data: null, error: null }; }
    return { data: null, error: null };
  },
};
global.fetch = window.fetch = async (url, o) => { const b = JSON.parse(o.body); fetchLog.push({ url, b });
  if (b.accion === 'cambiar_correo') { rows = rows.map((r) => r.correo === b.correo ? { ...r, correo: b.correo_nuevo } : r); return { ok: true, status: 200, json: async () => ({ ok: true, correo: b.correo_nuevo, login: true }) }; }
  return { ok: false, status: 404, json: async () => ({}) }; };
const out = Babel.transform(code, { presets: [['react', { runtime: 'classic' }]], filename: 'app.jsx' }).code;
eval(out);
let fallos = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fallos++; };
const espera = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => window.document.querySelector(s);
const clic = (el) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
const escribe = (el, v) => { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set; set.call(el, v); el.dispatchEvent(new window.Event('input', { bubbles: true })); el.dispatchEvent(new window.Event('change', { bubbles: true })); };
const toasts = [];
async function montar() { const root = window.document.getElementById('root'); window.ReactDOM.unmountComponentAtNode(root); realRender(React.createElement(ViewAccesos, { onToast: (t) => toasts.push(t) }), root); await espera(200); }
(async () => {
  try {
  try { localStorage.clear(); } catch (e) {}
  await montar();
  // Navegación
  ok(!!$('[data-acc-dev="TYA"]') && !!$('[data-acc-dev="GIG"]'), 'Columna 1: desarrolladores del catálogo (TYA y GIG aunque GIG no tenga a nadie)');
  ok($('[data-acc-dev="GIG"]').textContent.includes('0 pers.'), 'GIG marca 0 personas');
  clic($('[data-acc-dev="GIG"]')); await espera();
  ok(!!$('[data-acc-desarrollo="Valle Imperial"]') && $('[data-acc-col-personas]').textContent.includes('Nadie tiene acceso a Valle Imperial'), 'GIG → Valle Imperial: "Nadie tiene acceso" con botón para dar acceso');
  clic($('[data-acc-dev="TYA"]')); await espera(); clic($('[data-acc-desarrollo="Capital Sur"]')); await espera();
  ok(!!$('[data-acc-persona="lvega@tya.com.mx"]') && !!$('[data-acc-persona="fperez@tya.com.mx"]'), 'TYA → Capital Sur: sus 2 personas');
  clic($('[data-acc-desarrollo="Kulkana"]')); await espera();
  ok(!!$('[data-acc-persona="lvega@tya.com.mx"]') && !$('[data-acc-persona="fperez@tya.com.mx"]'), 'TYA → Kulkana: solo quien entra a Kulkana');
  // Dar acceso a Kulkana a alguien de TYA que ya existe
  clic($('[data-acc-dar-acceso]')); await espera();
  ok(!!$('[data-acc-agregar-existente="fperez@tya.com.mx"]') && !$('[data-acc-agregar-existente="lvega@tya.com.mx"]'), '"＋ Dar acceso" ofrece a la gente de TYA que aún no entra a Kulkana');
  log.length = 0; clic($('[data-acc-agregar-existente="fperez@tya.com.mx"]')); await espera(300);
  ok(log.some((x) => x.rpc === 'landing_invitacion_crear' && x.a.p.correo === 'fperez@tya.com.mx' && x.a.p.desarrollo_ids.join() === 'ku'), 'Le da Kulkana a Fernando (solo el nuevo) y activa por ser persona activa');
  ok(log.some((x) => x.rpc === 'landing_desarrollador_estado' && x.a.p_estado === 'activo'), 'Queda activo en Kulkana');
  // Quitar de Kulkana (suspende solo esa fila)
  await espera(100); log.length = 0; clic($('[data-acc-quitar-de="fperez@tya.com.mx"]')); await espera(300);
  ok(log.some((x) => x.rpc === 'landing_desarrollador_estado' && x.a.p_estado === 'suspendido') && !log.some((x) => /estado_correo/.test(x.rpc)), '"Quitar de Kulkana" suspende solo Kulkana (no a toda la persona)');
  // Ficha · Datos con SQL
  clic($('[data-acc-desarrollo="Capital Sur"]')); await espera();
  clic($('[data-acc-nombre="lvega@tya.com.mx"]')); await espera();
  ok(!!$('[data-acc-ficha-datos]') && !$('[data-acc-falta-sql]') && !$('[data-acc-f="puesto"]').disabled, 'Ficha · Datos: con el SQL, puesto y notas se pueden editar');
  escribe($('[data-acc-f="telefono"]'), '123'); await espera(); log.length = 0; clic($('[data-acc-guardar-ficha]')); await espera(200);
  ok(!log.some((x) => x.rpc === 'landing_desarrollador_ficha_guardar') && toasts.some((t) => /10 dígitos/.test(t)), 'Teléfono inválido: no guarda y avisa');
  escribe($('[data-acc-f="telefono"]'), '33 1234 5678'); escribe($('[data-acc-f="puesto"]'), 'comercial'); escribe($('[data-acc-f="notas"]'), 'Decide con Dirección'); await espera();
  log.length = 0; clic($('[data-acc-guardar-ficha]')); await espera(300);
  const g = log.find((x) => x.rpc === 'landing_desarrollador_ficha_guardar');
  ok(!!g && g.a.p.telefono === '33 1234 5678' && g.a.p.puesto === 'comercial' && g.a.p.notas === 'Decide con Dirección' && g.a.p.correo === 'lvega@tya.com.mx', 'Guarda teléfono, puesto y notas de la persona (todas sus filas) en un solo llamado');
  ok(!$('[data-acc-persona="lvega@tya.com.mx"] [data-acc-falta-tel]'), 'Ya no marca "falta teléfono"');
  // Cambiar correo
  clic($('[data-acc-cambiar-correo]')); await espera(); escribe($('[data-acc-f="correo_nuevo"]'), 'Lalo.Vega@tya.com.mx'); await espera();
  fetchLog = []; clic($('[data-acc-guardar-correo]')); await espera(300);
  ok(fetchLog.some((f) => /portal-acceso-admin/.test(f.url) && f.b.accion === 'cambiar_correo' && f.b.correo === 'lvega@tya.com.mx' && f.b.correo_nuevo === 'lalo.vega@tya.com.mx'), 'Cambiar correo va a la función segura del servidor');
  ok(!!$('[data-acc-ficha="lalo.vega@tya.com.mx"]'), 'La ficha sigue abierta con el correo nuevo');
  // Pestañas Acceso y Actividad
  clic($('[data-acc-tab="acceso"]')); await espera();
  ok(!!$('[data-acc-clave="lalo.vega@tya.com.mx"]') && !!$('[data-acc-suspender="lalo.vega@tya.com.mx"]') && !!$('[data-acc-eliminar="lalo.vega@tya.com.mx"]'), 'Acceso: contraseña, suspender y quitar');
  clic($('[data-acc-tab="actividad"]')); await espera();
  ok(!!$('[data-acc-ficha-actividad]'), 'Actividad: historial');
  clic($('[data-acc-ficha-cerrar]')); await espera();
  ok(!$('[data-acc-ficha]'), '✕ cierra la ficha');
  // Sin el SQL: aviso y guardado fila por fila
  SQL = false; rows = base(); await montar(); clic($('[data-acc-dev="TYA"]')); await espera(); clic($('[data-acc-desarrollo="Capital Sur"]')); await espera();
  clic($('[data-acc-nombre="lvega@tya.com.mx"]')); await espera();
  ok(!!$('[data-acc-falta-sql]') && $('[data-acc-f="puesto"]').disabled && $('[data-acc-f="notas"]').disabled, 'Sin el SQL: avisa y bloquea puesto/notas (no se pierde lo que escribas)');
  escribe($('[data-acc-f="telefono"]'), '3399998888'); await espera(); log.length = 0; clic($('[data-acc-guardar-ficha]')); await espera(300);
  const filas = log.filter((x) => x.rpc === 'landing_desarrollador_guardar');
  ok(filas.length === 2 && filas.every((x) => x.a.p.telefono === '3399998888'), 'Sin el SQL guarda el teléfono en sus 2 filas con la función que ya existe');
  window.ReactDOM.unmountComponentAtNode(window.document.getElementById('root'));
} catch (e) { console.error('❌ Error en la prueba:', e); fallos++; }
  console.log(fallos ? `\n❌ ${fallos} prueba(s) fallaron.` : '\n✅ TODAS EN VERDE');
  process.exit(fallos ? 1 : 0);
})();
