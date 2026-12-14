// Usuarios, roles y permisos (Administrador · Operativo · Lector).
// Se guardan en "usuarios.json" en la carpeta de la app en SharePoint (en demostración, en este equipo).
// Aprobar/rechazar y seleccionar transportistas exige además estar en la lista de autorizados del flujo de Power Automate:
// el flujo rechaza las acciones de cualquier otra persona, así que la app tampoco las ofrece.
import { state, esc, $, $$, toast, modal, AUTORIZADOS } from './core.js?v=__V__';
import * as G from './graph.js?v=__V__';

const ARCH = 'usuarios.json';
const DEMO_KEY = 'pst_usuarios_demo';

export const ROLES = {
  admin: { t: 'Administrador', d: 'Todo: aprueba, asigna, programa y gestiona usuarios y ajustes.' },
  operativo: { t: 'Operativo', d: 'Aprueba, asigna transportistas y programa órdenes. Sin usuarios ni ajustes.' },
  lector: { t: 'Lector', d: 'Solo consulta y exporta. No aprueba ni asigna.' },
};
// [clave, texto, grupo, requiere estar autorizado en el flujo]
export const PERMISOS = [
  ['bandeja', 'Bandeja de solicitudes', 'Módulos que puede ver'],
  ['panel', 'Panel de programación', 'Módulos que puede ver'],
  ['dashboard', 'Dashboard', 'Módulos que puede ver'],
  ['reportes', 'Reportes', 'Módulos que puede ver'],
  ['aprobar', 'Aprobar y rechazar solicitudes', 'Acciones', true],
  ['asignar', 'Seleccionar transportistas (Orden de Servicio)', 'Acciones', true],
  ['programar', 'Programar órdenes a mano y colores del Panel', 'Acciones'],
  ['exportar', 'Exportar y compartir (Excel, PPT, PDF, HTML)', 'Acciones'],
  ['ajustes', 'Ajustes de conexión (SharePoint / Excel)', 'Administración'],
  ['usuarios', 'Gestionar usuarios y permisos', 'Administración'],
];
const TODOS = Object.fromEntries(PERMISOS.map(([k]) => [k, true]));
export const PREDETERMINADOS = {
  admin: { ...TODOS },
  operativo: { ...TODOS, ajustes: false, usuarios: false },
  lector: { ...TODOS, aprobar: false, asignar: false, programar: false, ajustes: false, usuarios: false },
};
const FLUJO = new Set(PERMISOS.filter((p) => p[3]).map((p) => p[0]));
export const enFlujo = (email) => AUTORIZADOS.some((a) => a.email === String(email || '').toLowerCase());

/** Lista inicial mientras nadie haya guardado usuarios: los autorizados del flujo (Enrique administrador, el resto operativo). */
function inicial() {
  return {
    version: 1, noRegistrados: 'lector',
    usuarios: AUTORIZADOS.map((a, i) => ({ email: a.email, nombre: a.nombre, rol: i === 0 ? 'admin' : 'operativo', activo: true, permisos: { ...PREDETERMINADOS[i === 0 ? 'admin' : 'operativo'] } })),
  };
}
const normal = (doc) => {
  const d = doc && Array.isArray(doc.usuarios) ? doc : inicial();
  return { version: 1, noRegistrados: d.noRegistrados === 'bloqueado' ? 'bloqueado' : 'lector',
    usuarios: d.usuarios.map((u) => ({ ...u, email: String(u.email).toLowerCase(), rol: ROLES[u.rol] ? u.rol : 'lector', activo: u.activo !== false, permisos: permisosDe(u) })) };
};
/** Permisos efectivos de un registro: los elegidos, completados con los del rol; un lector nunca aprueba ni asigna. */
function permisosDe(u) {
  const p = { ...PREDETERMINADOS[u.rol] || PREDETERMINADOS.lector, ...(u.permisos || {}) };
  if (u.rol === 'lector') FLUJO.forEach((k) => { p[k] = false; });
  if (u.rol === 'admin') p.usuarios = true; // un administrador siempre puede gestionar usuarios (evita quedarse sin acceso)
  return p;
}

let doc = null, etag = null;
export async function leerUsuarios() {
  if (state.demo) { try { doc = normal(JSON.parse(localStorage.getItem(DEMO_KEY) || 'null')); } catch { doc = normal(null); } etag = null; return doc; }
  const r = await G.leerJSON(ARCH); doc = normal(r.data); etag = r.etag; return doc;
}
async function guardar(fn) {
  if (state.demo) { const d = normal(JSON.parse(JSON.stringify(doc))); fn(d); validar(d); localStorage.setItem(DEMO_KEY, JSON.stringify(d)); doc = normal(d); return; }
  for (let i = 0; i < 3; i++) {
    const r = await G.leerJSON(ARCH);
    const d = normal(r.data); fn(d); validar(d);
    try { etag = await G.guardarJSON(ARCH, { ...d, actualizado: new Date().toISOString(), por: state.user?.email || '' }, r.etag); doc = normal(d); return; }
    catch (e) { if (e.status !== 412) throw e; }
  }
  throw new Error('Otro administrador está editando los usuarios; intenta de nuevo.');
}
function validar(d) {
  if (!d.usuarios.some((u) => u.rol === 'admin' && u.activo)) throw new Error('Debe quedar al menos un administrador activo.');
}

/** Rol y permisos del usuario que inició sesión. Devuelve null si no tiene acceso. */
export async function perfil(yo) {
  if (state.demo) {
    await leerUsuarios();
    return { rol: 'admin', permisos: { ...TODOS }, registrado: true };
  }
  let d;
  try { d = await leerUsuarios(); } catch { d = normal(null); } // sin lectura: la lista inicial (los autorizados del flujo)
  const email = String(yo.email || '').toLowerCase();
  const u = d.usuarios.find((x) => x.email === email);
  if (u && !u.activo) return null;
  if (!u && d.noRegistrados === 'bloqueado') return null;
  const rol = u ? u.rol : 'lector';
  return { rol, permisos: u ? permisosDe(u) : { ...PREDETERMINADOS.lector }, registrado: !!u, nombre: u?.nombre };
}

/** ¿El usuario actual puede hacer esto? Aprobar/asignar: además debe estar autorizado en el flujo. */
export function puede(p) {
  const u = state.user;
  if (!u?.permisos?.[p]) return false;
  if (FLUJO.has(p)) return state.demo || (['admin', 'operativo'].includes(u.rol) && enFlujo(u.email));
  return true;
}

/* ================================ VISTA USUARIOS ================================ */
const vista = () => $('#vista');
const chipRol = (r) => `<span class="rol-p rol-${r}">${esc(ROLES[r]?.t || r)}</span>`;

export async function usuariosVista() {
  if (!puede('usuarios')) { vista().innerHTML = '<div class="vacio">No tienes permiso para gestionar usuarios.</div>'; return; }
  vista().innerHTML = '<div class="cargando-v"><i></i><span>Leyendo usuarios…</span></div>';
  try { await leerUsuarios(); } catch (e) { vista().innerHTML = `<div class="vacio">No se pudo leer la lista de usuarios: ${esc(e.message)}</div>`; return; }
  dibujar();
}

function dibujar() {
  const d = doc;
  const grupos = [...new Set(PERMISOS.map((p) => p[2]))];
  const resumen = (u) => {
    const p = permisosDe(u);
    return PERMISOS.filter(([k]) => p[k]).map(([k, t]) => `<i class="perm${FLUJO.has(k) ? ' fl' : ''}">${esc(t.replace(/ \(.*\)$/, ''))}</i>`).join('') || '<i class="perm no">Sin permisos</i>';
  };
  const aviso = (u) => (u.rol !== 'lector' && !enFlujo(u.email) && (permisosDe(u).aprobar || permisosDe(u).asignar)
    ? '<p class="u-aviso">⚠ No está en la lista de autorizados del flujo: no podrá aprobar ni asignar hasta que se agregue en Power Automate.</p>' : '');
  vista().innerHTML = `
    <section class="hero"><div><h1>Usuarios y permisos</h1><p>Quién entra a la app y qué puede hacer cada uno</p></div>
      <div class="hero-der"><button class="btn" data-nuevo>＋ Agregar usuario</button></div></section>
    <div class="roles-g">${Object.entries(ROLES).map(([k, r]) => `<div class="card rol-c">${chipRol(k)}<p>${esc(r.d)}</p></div>`).join('')}</div>
    <div class="card u-nr"><div><b>Personas que no están en la lista</b><span class="sutil">Cualquier cuenta de la organización que inicie sesión sin estar registrada aquí.</span></div>
      <select class="inp" data-nr><option value="lector" ${d.noRegistrados === 'lector' ? 'selected' : ''}>Entran como Lector (solo consulta)</option><option value="bloqueado" ${d.noRegistrados === 'bloqueado' ? 'selected' : ''}>No pueden entrar</option></select></div>
    <div class="u-lista">${d.usuarios.map((u) => `<div class="card u-c${u.activo ? '' : ' inactivo'}">
      <div class="u-cab"><span class="av">${esc((u.nombre || u.email)[0].toUpperCase())}</span><div class="u-n"><b>${esc(u.nombre || u.email)}</b><small>${esc(u.email)}</small></div>
        ${chipRol(u.rol)}${u.activo ? '' : '<span class="rol-p rol-off">Inactivo</span>'}</div>
      <div class="u-flujo">${enFlujo(u.email) ? '<span class="ok">✓ Autorizado en el flujo</span>' : '<span class="sutil">No está en el flujo de aprobación</span>'}</div>
      <div class="perms">${resumen(u)}</div>${aviso(u)}
      <div class="fila"><button class="btn sec" data-ed="${esc(u.email)}">✎ Editar permisos</button>${u.email !== state.user?.email ? `<button class="btn rojo" data-del="${esc(u.email)}">Eliminar</button>` : ''}</div></div>`).join('')}</div>
    <p class="sutil" style="margin-top:14px">Los roles controlan lo que la app muestra y permite. Aprobar y asignar los valida además el flujo de Power Automate
      (lista de autorizados: ${AUTORIZADOS.map((a) => esc(a.email.split('@')[0])).join(', ')}). Los datos se protegen con los permisos del sitio de SharePoint.</p>`;

  $('[data-nr]').onchange = async (e) => { try { await guardar((x) => { x.noRegistrados = e.target.value; }); toast('Guardado'); } catch (er) { toast(er.message, true); dibujar(); } };
  $('[data-nuevo]').onclick = () => editar(null);
  $$('[data-ed]').forEach((b) => { b.onclick = () => editar(doc.usuarios.find((u) => u.email === b.dataset.ed)); });
  $$('[data-del]').forEach((b) => { b.onclick = async () => {
    const u = doc.usuarios.find((x) => x.email === b.dataset.del);
    if (!(await modal({ titulo: '¿Eliminar usuario?', ok: 'Sí, eliminar', cuerpo: `<p><b>${esc(u.nombre)}</b> · ${esc(u.email)}</p><p class="sutil">${doc.noRegistrados === 'bloqueado' ? 'Ya no podrá entrar a la app.' : 'Si vuelve a entrar, lo hará como Lector.'}</p>` }))) return;
    try { await guardar((x) => { x.usuarios = x.usuarios.filter((y) => y.email !== u.email); }); toast('Usuario eliminado'); dibujar(); } catch (e) { toast(e.message, true); }
  }; });

  function editar(u) {
    const nuevo = !u;
    const base = u || { email: '', nombre: '', rol: 'operativo', activo: true, permisos: { ...PREDETERMINADOS.operativo } };
    const p0 = permisosDe(base);
    const cuerpo = `<div class="u-form">
      ${nuevo ? '<label>Correo de Microsoft 365<input class="inp" data-f="email" type="email" placeholder="nombre@pacificotransportation.com.pe"></label>' : `<p class="sutil" style="margin:0">${esc(base.email)}</p>`}
      <label>Nombre<input class="inp" data-f="nombre" value="${esc(base.nombre)}"></label>
      <div class="u-roles">${Object.entries(ROLES).map(([k, r]) => `<label class="u-rol"><input type="radio" name="rol" value="${k}" ${k === base.rol ? 'checked' : ''}><span><b>${r.t}</b><small>${esc(r.d)}</small></span></label>`).join('')}</div>
      ${grupos.map((g) => `<fieldset class="u-gr"><legend>${g}</legend>${PERMISOS.filter((p) => p[2] === g).map(([k, t, , fl]) => `<label class="u-ch"><input type="checkbox" data-p="${k}" ${p0[k] ? 'checked' : ''}><span>${esc(t)}${fl ? ' <em>(requiere estar autorizado en el flujo)</em>' : ''}</span></label>`).join('')}</fieldset>`).join('')}
      <div class="fila" style="margin:0"><button type="button" class="btn sec" data-pred>↺ Restablecer los del rol</button>
        ${nuevo || base.email === state.user?.email ? '' : `<label class="u-ch" style="margin:0"><input type="checkbox" data-f="activo" ${base.activo ? 'checked' : ''}><span>Usuario activo</span></label>`}</div>
      <p class="u-aviso" data-av hidden></p></div>`;
    modal({ titulo: nuevo ? 'Agregar usuario' : 'Editar permisos', cuerpo, ok: 'Guardar', ancho: true,
      alAbrir: (m) => {
        const rol = () => m.querySelector('[name=rol]:checked').value;
        const correo = () => (nuevo ? m.querySelector('[data-f=email]').value.trim().toLowerCase() : base.email);
        const ajustar = () => {
          const r = rol();
          FLUJO.forEach((k) => { const c = m.querySelector(`[data-p=${k}]`); c.disabled = r === 'lector'; if (r === 'lector') c.checked = false; });
          const cu = m.querySelector('[data-p=usuarios]'); cu.disabled = r === 'admin'; if (r === 'admin') cu.checked = true;
          const av = m.querySelector('[data-av]');
          const quiere = [...FLUJO].some((k) => m.querySelector(`[data-p=${k}]`).checked);
          av.hidden = !(r !== 'lector' && quiere && correo() && !enFlujo(correo()));
          av.textContent = '⚠ Este correo no está en la lista de autorizados del flujo de Power Automate: hasta que se agregue allí, no podrá aprobar ni asignar.';
        };
        const pred = () => { const p = PREDETERMINADOS[rol()]; $$('[data-p]', m).forEach((c) => { c.checked = !!p[c.dataset.p]; }); ajustar(); };
        $$('[name=rol]', m).forEach((r) => { r.onchange = pred; });
        m.querySelector('[data-pred]').onclick = pred;
        m.querySelector('[data-f=email]')?.addEventListener('input', ajustar);
        $$('[data-p]', m).forEach((c) => { c.onchange = ajustar; });
        ajustar();
      },
      onOk: async (m) => {
        const email = nuevo ? m.querySelector('[data-f=email]').value.trim().toLowerCase() : base.email;
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Escribe un correo válido');
        const reg = {
          email, nombre: m.querySelector('[data-f=nombre]').value.trim() || email.split('@')[0],
          rol: m.querySelector('[name=rol]:checked').value,
          activo: m.querySelector('[data-f=activo]') ? m.querySelector('[data-f=activo]').checked : true,
          permisos: Object.fromEntries($$('[data-p]', m).map((c) => [c.dataset.p, c.checked])),
        };
        if (email === state.user?.email && reg.rol !== 'admin' && state.user.rol === 'admin' && !state.demo
          && !(await modal({ titulo: '¿Quitarte el rol de administrador?', ok: 'Sí, cambiar', cuerpo: '<p>Ya no podrás gestionar usuarios.</p>' }))) return false;
        await guardar((x) => {
          const i = x.usuarios.findIndex((y) => y.email === email);
          if (nuevo && i >= 0) throw new Error('Ese correo ya está registrado');
          if (i >= 0) x.usuarios[i] = reg; else x.usuarios.push(reg);
        });
        return true;
      } }).then((ok) => {
      if (!ok) return;
      toast(nuevo ? 'Usuario agregado' : 'Permisos guardados');
      if (u?.email === state.user?.email && !state.demo) window.dispatchEvent(new CustomEvent('permisos-cambiaron'));
      dibujar();
    });
  }
}
