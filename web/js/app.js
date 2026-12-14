// Arranque, inicio de sesión, navegación y marco de la aplicación.
import { state, esc, $, $$, toast, modal, destruirGraficos } from './core.js?v=__V__';
import * as G from './graph.js?v=__V__';
import { cargar } from './datos.js?v=__V__';
import { mostrarIntro } from './intro.js?v=__V__';
import * as V from './views.js?v=__V__';
import { panel } from './panel.js?v=__V__';
import { perfil, puede, usuariosVista } from './usuarios.js?v=__V__';

const RUTAS = { bandeja: V.bandeja, panel, solicitud: V.detalle, asignar: V.asignarVista, dashboard: V.dashboard, reportes: V.reportes, ajustes: V.ajustes, usuarios: usuariosVista };
// Ventanas que exigen un permiso (Ajustes siempre se ve: sesión, tema, instalar)
const PERMISO_RUTA = { bandeja: 'bandeja', solicitud: 'bandeja', asignar: 'asignar', panel: 'panel', dashboard: 'dashboard', reportes: 'reportes', usuarios: 'usuarios' };
const MENU = [['bandeja', '📥', 'Bandeja'], ['panel', '🗓️', 'Panel'], ['dashboard', '📊', 'Dashboard'], ['reportes', '📑', 'Reportes'], ['usuarios', '👥', 'Usuarios'], ['ajustes', '⚙️', 'Ajustes']];
const menuVisible = () => MENU.filter(([r]) => !PERMISO_RUTA[r] || puede(PERMISO_RUTA[r]));
// Barra inferior del teléfono: Usuarios se abre desde Ajustes para no apretar los botones
const menuInferior = () => menuVisible().filter(([r]) => r !== 'usuarios');
const root = () => $('#app');
const VERSION_APP = '__V__';
window.__VERSION_APP = VERSION_APP;
const temaBtns = () => { const t = document.documentElement.dataset.tema === 'claro' ? 'claro' : 'oscuro';
  return `<div class="tema" role="group" aria-label="Tema"><button data-tema="oscuro" class="${t === 'oscuro' ? 'on' : ''}" title="Modo oscuro">🌙<span class="tt"> Oscuro</span></button><button data-tema="claro" class="${t === 'claro' ? 'on' : ''}" title="Modo claro">☀️<span class="tt"> Claro</span></button></div>`; };
export function ponerTema(t) {
  document.documentElement.dataset.tema = t;
  try { localStorage.setItem('pst_tema', t); } catch { /* sin storage */ }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'claro' ? '#eef2f8' : '#050b18');
  $$('.tema button').forEach((b) => b.classList.toggle('on', b.dataset.tema === t));
  if ($('#vista')) navegar(); // redibuja los gráficos con los colores del tema
}
document.addEventListener('click', (e) => { const b = e.target.closest('.tema button'); if (b) ponerTema(b.dataset.tema); });
// Los campos de fecha y hora abren su calendario / reloj con un clic en cualquier parte del campo
document.addEventListener('click', (e) => { const i = e.target.closest?.('input[type=date],input[type=time]'); if (i && i.showPicker) { try { i.showPicker(); } catch { /* */ } } });

/* Aviso de nueva versión (igual que en las otras apps): compara la versión publicada con la cargada. */
let posponerVersion = 0;
async function revisarVersion() {
  if (VERSION_APP.startsWith('__')) return; // copia local sin versionar
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const { version } = await r.json();
    if (version && version !== VERSION_APP && !document.getElementById('aviso-version') && Date.now() > posponerVersion) {
      const d = document.createElement('div');
      document.getElementById('aviso-instalar')?.remove();
      d.id = 'aviso-version'; d.className = 'aviso-version'; d.setAttribute('role', 'status');
      d.innerHTML = '<span>✨ Hay una nueva versión de la aplicación.</span><button class="btn">Actualizar</button><button class="x" aria-label="Cerrar">×</button>';
      document.body.appendChild(d);
      d.querySelector('.btn').onclick = async () => {
        try { const regs = await navigator.serviceWorker?.getRegistrations?.(); await Promise.all((regs || []).map((g) => g.update())); } catch { /* */ }
        location.reload();
      };
      // Si se cierra con ×, vuelve a aparecer en 10 minutos para no olvidar actualizar
      d.querySelector('.x').onclick = () => { d.remove(); posponerVersion = Date.now() + 10 * 6e4; };
    }
  } catch { /* sin conexión */ }
}
// Se revisa cada minuto (version.json pesa unos bytes), al volver a la app y al enfocar la ventana (app instalada en Windows)
setInterval(() => { if (!document.hidden) revisarVersion(); }, 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) revisarVersion(); });
window.addEventListener('focus', revisarVersion);
window.addEventListener('online', revisarVersion);

function marco() {
  root().innerHTML = `
    <aside class="lateral"><div class="marca"><img src="img/icono-192.png" alt=""><div><b>Solicitudes TP</b><small>Pacífico Transportation</small></div><button type="button" class="cerrar-menu" data-menu-x aria-label="Cerrar menú">✕</button></div>
      <nav>${menuVisible().map(([r, i, t]) => `<a href="#/${r}" data-r="${r}"><span>${i}</span>${t}</a>`).join('')}</nav>
      <button class="btn sec actualizar" data-recargar title="Volver a leer el Excel"><span>⟳</span> Actualizar datos</button>
      ${instalada() ? '' : '<button class="btn sec actualizar b-instalar" title="Instalar como aplicación en este equipo"><span>📲</span> Instalar app</button>'}
      ${temaBtns()}
      <div class="usuario"><span class="av">${esc((state.user?.nombre || 'D')[0])}</span><div><b>${esc(state.user?.nombre || 'Demostración')}</b><small>${esc(state.user?.email || 'Datos de ejemplo')}</small><em class="u-rolm">${esc({ admin: 'Administrador', operativo: 'Operativo', lector: 'Lector' }[state.user?.rol] || '')}</em></div></div></aside>
    <header class="superior"><button class="btn ico menu-btn" data-menu aria-label="Abrir menú">☰</button><img src="img/icono-192.png" alt=""><b>Solicitudes TP</b>${temaBtns()}${instalada() ? '' : '<button class="btn ico b-instalar" title="Instalar app">📲</button>'}<button class="btn ico" data-recargar title="Actualizar">⟳</button></header>
    <main id="vista"></main>
    <div class="velo-menu" data-velo></div>
    <nav class="inferior" style="grid-template-columns:repeat(${menuInferior().length},1fr)">${menuInferior().map(([r, i, t]) => `<a href="#/${r}" data-r="${r}"><span>${i}</span>${t}</a>`).join('')}</nav>`;
  // Menú lateral (teléfono en horizontal): ☰ abre; ✕, toque en la zona oscura, deslizar a la izquierda, Esc o "Atrás" cierran
  $('[data-menu]').onclick = () => document.body.classList.toggle('menu-abierto');
  $('[data-menu-x]').onclick = cerrarMenu;
  $('[data-velo]').onclick = cerrarMenu;
  $$('.lateral a, .lateral [data-recargar]').forEach((a) => a.addEventListener('click', () => setTimeout(cerrarMenu, 120)));
  let x0 = null, y0 = null;
  const lat = $('.lateral');
  lat.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  lat.addEventListener('touchend', (e) => {
    const dx = x0 == null ? 0 : x0 - e.changedTouches[0].clientX, dy = y0 == null ? 0 : Math.abs(e.changedTouches[0].clientY - y0);
    if (dx > 50 && dx > dy) cerrarMenu(); x0 = y0 = null;
  }, { passive: true });
  $('[data-velo]').addEventListener('touchend', cerrarMenu, { passive: true });
  $$('[data-recargar]').forEach((b) => { b.onclick = async () => {
    b.classList.add('girando'); b.disabled = true;
    try { await recargar(); navegar(); } finally { b.classList.remove('girando'); b.disabled = false; }
  }; });
}

let ultimaLista = '#/bandeja'; // última ventana que no es un detalle: a dónde vuelve "atrás"
function navegar() {
  const [ruta, qs] = (location.hash.replace(/^#\/?/, '') || 'bandeja').split('?');
  if (ruta !== 'solicitud' && ruta !== 'asignar') window.__ultimaLista = ultimaLista = location.hash || '#/bandeja';
  // Sin permiso para esa ventana: a la primera que sí pueda ver (o Ajustes)
  if (PERMISO_RUTA[ruta] && !puede(PERMISO_RUTA[ruta]) && ruta !== 'asignar') { const r = menuVisible()[0]?.[0] || 'ajustes'; if (r !== ruta) { location.replace(`#/${r}`); return; } }
  const fn = RUTAS[ruta] || V.bandeja;
  destruirGraficos();
  $$('[data-r]').forEach((a) => a.classList.toggle('on', a.dataset.r === (ruta === 'solicitud' || ruta === 'asignar' ? 'bandeja' : ruta)));
  const v = $('#vista'); v.classList.remove('entra'); void v.offsetWidth; v.classList.add('entra');
  try { fn(new URLSearchParams(qs || '')); } catch (e) { console.error(e); v.innerHTML = `<div class="vacio">Ocurrió un error: ${esc(e.message)}</div>`; }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function recargar(silencioso = false) {
  const firma = () => state.solicitudes.map((s) => `${s.id}:${s.estado}:${s.estadoReal || ''}:${s.transportistas.join(',')}`).join('|');
  const antes = new Set(state.solicitudes.map((s) => s.id)), f0 = firma();
  try {
    await cargar();
    const nuevas = antes.size ? state.solicitudes.filter((s) => !antes.has(s.id)) : [];
    if (nuevas.length) toast(nuevas.length === 1 ? `🆕 Nueva solicitud: N° Orden ${nuevas[0].orden} · ${nuevas[0].cliente}` : `🆕 ${nuevas.length} solicitudes nuevas`);
    else if (!silencioso) toast(state.demo ? 'Datos de demostración cargados' : 'Datos actualizados');
    return firma() !== f0;
  } catch (e) { if (!silencioso) toast(`No se pudieron leer los datos: ${e.message}`, true); return false; }
}
/* Actualización automática (datos reales): cada 20 s si se lee el espejo datos.json (liviano), cada 60 s si se
   lee el Excel completo; con la app visible y al volver a ella.
   Las solicitudes nuevas del Forms aparecen solas; sólo se redibuja la Bandeja o el Dashboard
   para no interrumpir a quien está aprobando o asignando. */
let ultimaCarga = 0;
async function autoActualizar() {
  const cada = state.fuente?.tipo === 'espejo' ? 18000 : 55000;
  if (state.demo || document.hidden || !$('#vista') || Date.now() - ultimaCarga < cada) return;
  ultimaCarga = Date.now();
  const cambio = await recargar(true);
  const ruta = (location.hash.replace(/^#\/?/, '') || 'bandeja').split('?')[0];
  const escribiendo = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && document.activeElement.value;
  if (cambio && ['bandeja', 'dashboard', 'panel', 'solicitud'].includes(ruta) && !document.querySelector('.modal-fondo') && !escribiendo) navegar();
}
setInterval(autoActualizar, 20000);
document.addEventListener('visibilitychange', autoActualizar);

function pantallaLogin(err = '') {
  root().innerHTML = `<div class="login"><div class="login-c">
    <img src="img/icono-192.png" alt=""><h1>Solicitudes de Transporte</h1><p>Aprobación de solicitudes y selección de transportistas</p>
    <button class="btn grande ms" data-login><svg viewBox="0 0 23 23" width="18" height="18"><path fill="#f35325" d="M1 1h10v10H1z"/><path fill="#81bc06" d="M12 1h10v10H12z"/><path fill="#05a6f0" d="M1 12h10v10H1z"/><path fill="#ffba08" d="M12 12h10v10H12z"/></svg>Ingresar con Microsoft 365</button>
    <button class="btn sec grande" data-demo>▶ Ver demostración</button>
    ${instalada() ? '' : '<button class="btn sec grande b-instalar">📲 Instalar la app en este dispositivo</button>'}
    ${err ? `<p class="err">${esc(err)}</p>` : ''}<small>Pacífico Transportation S.A.C. · Pacífico Despachos S.A.C.</small></div></div>`;
  $('[data-login]').onclick = async (e) => { e.target.disabled = true; try { await G.login(); await entrar(false); } catch (er) { pantallaLogin(er.message); } };
  $('[data-demo]').onclick = () => entrar(true);
}

async function entrar(demo) {
  state.demo = demo;
  localStorage.setItem('pst_modo', demo ? 'demo' : 'real');
  if (!demo) {
    const yo = await G.yo();
    yo.email = String(yo.email || '').toLowerCase();
    const p = await perfil(yo);
    if (!p) { sinAcceso(yo); return; }
    state.user = { ...yo, nombre: p.nombre || yo.nombre, rol: p.rol, permisos: p.permisos };
  } else { const p = await perfil({}); state.user = { nombre: 'Usuario demostración', email: '', rol: p.rol, permisos: p.permisos }; }
  document.body.classList.toggle('sin-exportar', !puede('exportar'));
  marco();
  $('#vista').innerHTML = '<div class="cargando-v"><i></i><span>Cargando solicitudes…</span></div>';
  await recargar();
  navegar();
}

function sinAcceso(yo) {
  root().innerHTML = `<div class="login"><div class="login-c"><img src="img/icono-192.png" alt=""><h1>Sin acceso</h1>
    <p>La cuenta <b>${esc(yo.email)}</b> no está habilitada en Solicitudes TP. Pide a un administrador que te agregue en <b>Usuarios</b>.</p>
    <button class="btn sec grande" data-salir>Cerrar sesión</button><small>Pacífico Transportation S.A.C. · Pacífico Despachos S.A.C.</small></div></div>`;
  $('[data-salir]').onclick = () => { G.logout(); location.reload(); };
}
// Un administrador cambió mis propios permisos: se vuelven a aplicar sin cerrar sesión
window.addEventListener('permisos-cambiaron', async () => {
  const p = await perfil(state.user);
  if (!p) { sinAcceso(state.user); return; }
  Object.assign(state.user, { rol: p.rol, permisos: p.permisos });
  document.body.classList.toggle('sin-exportar', !puede('exportar'));
  marco(); navegar();
});

window.addEventListener('hashchange', navegar);
// La confirmación de la aprobación/asignación (o su simulación en demostración) actualiza la pantalla abierta
window.addEventListener('datos-cambiaron', () => {
  const ruta = (location.hash.replace(/^#\/?/, '') || 'bandeja').split('?')[0];
  const escribiendo = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && document.activeElement.value;
  if (['bandeja', 'solicitud', 'panel', 'dashboard'].includes(ruta) && !document.querySelector('.modal-fondo') && !escribiendo) navegar();
});
function cerrarMenu() { document.body.classList.remove('menu-abierto'); }
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarMenu(); });

/* Botón "atrás" de Android (APK): lo llama MainActivity. Devuelve true si la app lo resolvió;
   false = estamos en la Bandeja sin nada abierto → Android minimiza la app. */
window.__atras = () => {
  if (document.body.classList.contains('menu-abierto')) { cerrarMenu(); return true; }
  const m = document.querySelector('.modal-fondo');
  if (m) { (m.querySelector('.x') || m).click(); return true; }
  if (document.getElementById('aviso-version')) { document.getElementById('aviso-version').remove(); return true; }
  const ruta = (location.hash.replace(/^#\/?/, '') || 'bandeja').split('?')[0];
  if (ruta === 'bandeja') return false;
  if (ruta === 'asignar') { const id = new URLSearchParams(location.hash.split('?')[1] || '').get('id'); location.hash = `#/solicitud?id=${id}`; return true; }
  if (ruta === 'solicitud') { location.hash = ultimaLista; return true; } // vuelve a la ventana de donde se abrió (Bandeja, Panel…)
  location.hash = '#/bandeja'; // Panel, Dashboard, Reportes, Ajustes → Bandeja
  return true;
};
window.addEventListener('ver-intro', () => mostrarIntro({ forzar: true }));
window.addEventListener('cambiar-modo', async () => {
  if (state.demo) { if (!G.haySesion()) { try { await G.login(); } catch (e) { toast(e.message, true); return; } } await entrar(false); }
  else await entrar(true);
});

/* ---------- App instalable (PWA en Windows / Android / iPhone) ---------- */
const APK = 'https://github.com/sinoheugarte/Pacifico-Solicitudes-TP/releases/download/android/SolicitudesTP.apk';
let avisoInstalar = window.__avisoInstalar || null;
function instalada() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || !!window.Capacitor?.isNativePlatform?.(); }
const esIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const esAndroid = () => /Android/i.test(navigator.userAgent);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); avisoInstalar = e; avisoInstalacion(); });
window.addEventListener('appinstalled', () => { avisoInstalar = null; $$('.b-instalar, #aviso-instalar').forEach((b) => b.remove()); toast('Aplicación instalada. Ábrela desde el ícono "Solicitudes TP".'); });
const ol = (l) => `<ol style="margin:0;padding-left:20px;display:grid;gap:8px">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
function instalar() {
  avisoInstalar = avisoInstalar || window.__avisoInstalar || null;
  if (avisoInstalar) { avisoInstalar.prompt(); avisoInstalar.userChoice.finally(() => { avisoInstalar = null; window.__avisoInstalar = null; }); return; }
  const ua = navigator.userAgent;
  modal({ titulo: 'Instalar la aplicación', cancelar: null, cuerpo: esIOS()
    ? ol(['Abre esta página en <b>Safari</b>.', 'Toca <b>Compartir</b> (el cuadro con la flecha hacia arriba).', 'Elige <b>"Agregar a inicio"</b> y confirma con <b>Agregar</b>.', 'Abre <b>Solicitudes TP</b> desde el ícono en tu pantalla de inicio.'])
    : esAndroid()
      ? `<p style="margin:0 0 10px"><a class="btn" href="${APK}" rel="noopener">⬇ Descargar la app de Android (APK)</a></p>${ol(['Abre el archivo descargado <b>SolicitudesTP.apk</b>.', 'Si lo pide, permite <b>"Instalar apps desconocidas"</b> para Chrome o Archivos.', 'Pulsa <b>Instalar</b> y abre <b>Solicitudes TP</b>.'])}<p class="sutil" style="margin:12px 0 0">Otra opción: menú <b>⋮</b> de Chrome → <b>"Instalar aplicación"</b>.</p>`
      : /Edg\//.test(ua)
        ? ol(['Haz clic en el menú <b>…</b> (arriba a la derecha de Edge).', 'Elige <b>Aplicaciones</b> → <b>"Instalar este sitio como una aplicación"</b>.', 'Confirma con <b>Instalar</b>. Quedará en el menú Inicio y podrás anclarla a la barra de tareas.']) + '<p class="sutil" style="margin:12px 0 0">También aparece un ícono de instalar ⊕ al final de la barra de direcciones.</p>'
        : /Chrome\//.test(ua)
          ? ol(['Haz clic en el ícono de instalar <b>⊕</b> al final de la barra de direcciones,', 'o en el menú <b>⋮</b> → <b>Transmitir, guardar y compartir</b> → <b>"Instalar página como aplicación"</b>.', 'Confirma con <b>Instalar</b>. Quedará en el menú Inicio y en el escritorio.'])
          : '<p style="margin:0">Para instalarla como aplicación en Windows abre esta página en <b>Microsoft Edge</b> o <b>Google Chrome</b> (Firefox no permite instalar aplicaciones web) y vuelve a pulsar <b>Instalar app</b>.</p>' });
}
/* Aviso flotante (como el de actualización): una vez por semana si la app no está instalada */
function avisoInstalacion() {
  if (instalada() || document.getElementById('aviso-instalar') || document.getElementById('aviso-version')) return;
  if (!avisoInstalar && !esAndroid()) return; // en PC solo cuando el navegador permite instalar
  try { if (Date.now() - +(localStorage.getItem('pst_aviso_inst') || 0) < 7 * 864e5) return; } catch { /* */ }
  const d = document.createElement('div');
  d.id = 'aviso-instalar'; d.className = 'aviso-version instalar'; d.setAttribute('role', 'status');
  d.innerHTML = `<span>📲 Instala <b>Solicitudes TP</b> como aplicación ${esAndroid() ? 'en tu celular' : 'en este equipo'}: se abre en su propia ventana y desde el menú Inicio.</span><button class="btn" data-inst>Instalar</button><button class="x" aria-label="Cerrar">×</button>`;
  document.body.appendChild(d);
  const cerrar = () => { try { localStorage.setItem('pst_aviso_inst', String(Date.now())); } catch { /* */ } d.remove(); };
  d.querySelector('[data-inst]').onclick = () => { cerrar(); instalar(); };
  d.querySelector('.x').onclick = cerrar;
}
document.addEventListener('click', (e) => { if (e.target.closest('.b-instalar')) instalar(); });
setTimeout(avisoInstalacion, 8000);

async function inicio() {
  if (G.esRetornoLogin()) { root().innerHTML = '<div class="login"><div class="login-c">Completando inicio de sesión…</div></div>'; return; }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  let redir = false;
  try { redir = await G.completarRedireccion(); } catch (e) { pantallaLogin(e.message); return; }
  await mostrarIntro();
  const modo = localStorage.getItem('pst_modo');
  if (redir || (G.haySesion() && modo !== 'demo')) { try { await entrar(false); return; } catch (e) { pantallaLogin(e.message); return; } }
  if (modo === 'demo') { await entrar(true); return; }
  pantallaLogin();
}
inicio();
revisarVersion();
