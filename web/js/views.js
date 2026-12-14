// Pantallas: Bandeja, Detalle y decisión, Asignar transportista, Dashboard, Reportes y Ajustes.
import { state, esc, $, $$, fecha, fechaHora, num, horasTxt, pill, toast, modal, grafico, destruirGraficos, PALETA, isoDia, AUTORIZADOS, BTN_EXP, tituloConExp } from './core.js?v=__V__';
import { puede as permiso } from './usuarios.js?v=__V__';
import { CAMPOS, metricas, decidir, asignar, enProceso } from './datos.js?v=__V__';
import * as X from './exportar.js?v=__V__';
import * as G from './graph.js?v=__V__';

const vista = () => $('#vista');
const buscarSol = (id) => state.solicitudes.find((s) => s.id === id);
const valor = (s, k) => {
  const v = s[k];
  if (['fechaSol', 'fechaServ', 'vSobre', 'vAlm'].includes(k)) return fecha(v);
  if (k === 'peso') return typeof v === 'number' ? num(v, 0) : v || '-';
  if (Array.isArray(v)) return v.length ? v.map((a) => a.nombre).join(' · ') : 'Sin archivos';
  return v === '' || v === null || v === undefined ? '-' : v;
};

/* ================================ BANDEJA ================================ */
// Rango de fechas de la Bandeja: vacío = todas las fechas (por defecto). Se mantiene al cambiar de pestaña.
let filtro = { tab: 'POR REVISAR', q: '', campo: 'fechaServ', de: '', a: '' };
const diaRel = (n) => { const h = new Date(); return isoDia(new Date(h.getFullYear(), h.getMonth(), h.getDate() + n)); };
// Fechas por las que se puede filtrar en cada pestaña de la Bandeja
const camposTab = () => {
  const c = [['fechaServ', 'servicio'], ['fechaSol', 'solicitud']];
  if (filtro.tab === 'APROBADA') c.push(['fechaDecision', 'aprobación']);
  if (filtro.tab === 'ENVIADO') c.push(['fechaDecision', 'aprobación'], ['fechaEnvio', 'asignación / envío']);
  if (filtro.tab === 'RECHAZADA') c.push(['fechaDecision', 'rechazo']);
  if (filtro.tab === 'TODAS') c.push(['fechaDecision', 'aprobación / rechazo'], ['fechaEnvio', 'asignación / envío']);
  return c;
};
// Atajos: la fecha de servicio mira hacia adelante; solicitud, aprobación y envío ya ocurrieron (miran hacia atrás)
const atajos = () => (filtro.campo === 'fechaServ'
  ? [['Hoy', 0, 0], ['Mañana', 1, 1], ['Próx. 7 días', 0, 6], ['Próx. 30 días', 0, 29]]
  : [['Hoy', 0, 0], ['Ayer', -1, -1], ['Últimos 7 días', -6, 0], ['Últimos 30 días', -29, 0]]);
const enRangoBandeja = (s) => {
  if (!filtro.de && !filtro.a) return true;
  const d = s[filtro.campo]; if (!d) return false;
  const k = isoDia(d);
  return (!filtro.de || k >= filtro.de) && (!filtro.a || k <= filtro.a);
};
export function bandeja(params) {
  if (params.get('tab')) filtro.tab = params.get('tab');
  if (!camposTab().some(([k]) => k === filtro.campo)) filtro.campo = 'fechaServ'; // la fecha elegida no aplica a esta pestaña
  const base = state.solicitudes.filter(enRangoBandeja);
  const m = metricas(base);
  const conRango = filtro.de || filtro.a;
  const TABS = [['POR REVISAR', 'Por aprobar', m.pendientes], ['APROBADA', 'Por asignar', m.porAsignar], ['ENVIADO', 'Enviadas', m.enviadas], ['RECHAZADA', 'Rechazadas', m.rechazadas], ['TODAS', 'Todas', m.total]];
  vista().innerHTML = `
    <section class="hero"><div>${tituloConExp('Bandeja de solicitudes')}<p>Actualizado ${fechaHora(state.cargado)}${state.demo ? ' · <b class="demo">Modo demostración</b>' : ''}</p></div>
      <div class="hero-der"><div class="hero-k"><div><b>${m.pendientes}</b><span>Por aprobar</span></div><div><b>${m.porAsignar}</b><span>Por asignar</span></div><div><b>${horasTxt(m.tAprob)}</b><span>T. prom. aprobación</span></div></div>${BTN_EXP}</div></section>
    <div class="tabs">${TABS.map(([k, t, n]) => `<button class="tab${filtro.tab === k ? ' on' : ''}" data-tab="${k}">${t}<i>${n}</i></button>`).join('')}</div>
    <div class="barra"><input class="inp busca" placeholder="🔎  Buscar por orden, cliente, mercancía, solicitante…" value="${esc(filtro.q)}"></div>
    <div class="barra fechas-b">
      <label class="rng">Fecha de<select class="inp" id="bCampo">${camposTab().map(([k, t]) => `<option value="${k}"${filtro.campo === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="rng">Desde<input class="inp" type="date" id="bDe" value="${filtro.de}"></label>
      <label class="rng">Hasta<input class="inp" type="date" id="bA" value="${filtro.a}"></label>
      <div class="pres">${atajos().map(([t, a, b], k) => `<button class="chip${filtro.de === diaRel(a) && filtro.a === diaRel(b) ? ' on' : ''}" data-pre="${k}">${t}</button>`).join('')}<button class="chip${conRango ? '' : ' on'}" data-pre="todo">Todas las fechas</button></div>
      ${conRango ? `<span class="rng-info">Mostrando ${base.length} de ${state.solicitudes.length}</span>` : ''}
    </div>
    <div class="lista"></div>`;
  const pintar = () => {
    const q = filtro.q.toLowerCase();
    const l = base.filter((s) => (filtro.tab === 'TODAS' || s.estado === filtro.tab) && (!q || [s.orden, s.cliente, s.mercancia, s.solicitante, s.tipoCarga].join(' ').toLowerCase().includes(q)));
    $('.lista').innerHTML = l.length ? l.map((s, i) => `
      <a class="item" href="#/solicitud?id=${s.id}" style="animation-delay:${Math.min(i, 12) * 35}ms">
        <div class="item-a"><b>N° Orden ${esc(s.orden)}</b>${pill(s.estado)}</div>
        <div class="item-c">${esc(s.cliente)} · ${esc(s.tipoCarga)}</div>
        <div class="item-m"><span>🗓 ${fecha(s.fechaServ)} · ${esc(s.horario)}</span><span>👤 ${esc(s.solicitante)}</span>
        ${s.transportistas.length ? `<span>🚚 ${esc(s.transportistas.join(', '))}</span>` : s.decididoPor ? `<span>✔ ${esc(s.decididoPor)}</span>` : ''}</div>${barraProceso(s, true)}</a>`).join('')
      : `<div class="vacio">✨ No hay solicitudes en esta pestaña${conRango ? ' para el rango de fechas elegido' : ''}.</div>`;
    return l;
  };
  let actual = pintar();
  $$('.tab').forEach((b) => b.onclick = () => { filtro.tab = b.dataset.tab; bandeja(new URLSearchParams()); });
  $('.busca').oninput = (e) => { filtro.q = e.target.value; actual = pintar(); };
  const rehacer = () => bandeja(new URLSearchParams());
  $('#bCampo').onchange = (e) => { filtro.campo = e.target.value; rehacer(); };
  $('#bDe').onchange = (e) => { filtro.de = e.target.value; if (filtro.a && filtro.de > filtro.a) filtro.a = filtro.de; rehacer(); };
  $('#bA').onchange = (e) => { filtro.a = e.target.value; if (filtro.de && filtro.a < filtro.de) filtro.de = filtro.a; rehacer(); };
  $$('[data-pre]').forEach((b) => b.onclick = () => {
    if (b.dataset.pre === 'todo') filtro.de = filtro.a = '';
    else { const [, x, y] = atajos()[+b.dataset.pre]; filtro.de = diaRel(x); filtro.a = diaRel(y); }
    rehacer();
  });
  $('[data-exp]').onclick = () => X.menu({ titulo: 'Bandeja de solicitudes', subtitulo: `${TABS.find((t) => t[0] === filtro.tab)[1]}${conRango ? ` · ${(camposTab().find(([k]) => k === filtro.campo) || [0, ''])[1]} ${filtro.de ? fecha(new Date(`${filtro.de}T00:00`)) : '…'} – ${filtro.a ? fecha(new Date(`${filtro.a}T00:00`)) : '…'}` : ''}`, kpis: [['Solicitudes', actual.length]], graficos: [], tabla: tablaSolicitudes(actual) });
}
export const tablaSolicitudes = (l) => ({
  ids: l.map((s) => s.id), // para abrir la solicitud al hacer clic en la fila
  cols: ['ID', 'Fecha solicitud', 'N° Orden', 'Cliente', 'Tipo de carga', 'Tipo de mercancía', "Cont. 20'", "Cont. 40'", 'Fecha servicio', 'Horario', 'Solicitante', 'Estado', 'Decidido por', 'Fecha decisión', 'Motivo', 'Transportista(s)', 'Fecha envío', 'Asignado por'],
  filas: l.map((s) => [s.id, fecha(s.fechaSol), s.orden, s.cliente, s.tipoCarga, s.tipoMerc || '', s.c20 ?? '', s.c40 ?? '', fecha(s.fechaServ), s.horario, s.solicitante, s.estado, s.decididoPor, fechaHora(s.fechaDecision), s.motivo, s.transportistas.join(', '), fechaHora(s.fechaEnvio), s.asignadoPor]),
});

/* ============================ DETALLE Y DECISIÓN ============================ */
const nombreVolver = () => ({ panel: 'Panel', dashboard: 'Dashboard', reportes: 'Reportes', ajustes: 'Ajustes' })[(window.__ultimaLista || '').replace(/^#\/?/, '').split('?')[0]] || 'Bandeja';
export function detalle(params) {
  const s = buscarSol(params.get('id'));
  if (!s) { vista().innerHTML = '<div class="vacio">No se encontró la solicitud.</div>'; return; }
  const secciones = [...new Set(CAMPOS.map((c) => c[2]))];
  const archivo = (a) => `<a class="arch" href="${esc(a.link)}" target="_blank" rel="noopener">${/\.(jpe?g|png|heic|webp)$/i.test(a.nombre) ? '🖼️' : '📄'} ${esc(a.nombre)}</a>`;
  const bloque = (sec) => `<div class="sec"><h3>${sec}</h3><div class="campos">${CAMPOS.filter((c) => c[2] === sec).map(([k, t]) =>
    ['documentos', 'fotos'].includes(k) ? `<div class="campo ancho"><span>${t}</span>${s[k].length ? s[k].map(archivo).join('') : '<b>Sin archivos</b>'}</div>`
      : `<div class="campo${['local', 'obs', 'mercancia', 'devolucion'].includes(k) ? ' ancho' : ''}"><span>${t}</span><b>${esc(valor(s, k))}</b></div>`).join('')}</div></div>`;
  const puede = permiso('aprobar') && s.estado === 'POR REVISAR';
  vista().innerHTML = `
    <a class="volver" href="${esc(window.__ultimaLista || '#/bandeja')}">‹ ${esc(nombreVolver())}</a>
    <section class="cab"><div><small>SOLICITUD DE SERVICIO DE TRANSPORTE</small><h1>N° Orden ${esc(s.orden)} · ${esc(s.cliente)}</h1>
      <p>${pill(s.estado)} Solicitado ${fechaHora(s.fechaSol)} por ${esc(s.solicitante)}</p></div>
      ${BTN_EXP}</section>
    ${linea(s)}
    ${barraProceso(s)}
    ${bloqueAsignacion(s)}
    <div class="detalle">${secciones.map(bloque).join('')}</div>
    ${puede ? `<div class="decision"><div class="dec-info"><b>Decisión</b><span>Aprueba la solicitud o recházala indicando el motivo.</span></div>
      <div class="dec-motivo"><textarea class="inp" id="motivo" rows="1" placeholder="Motivo del rechazo (obligatorio solo si rechaza)"></textarea></div>
      <div class="dec-b"><button class="btn rojo" data-rec>✕ Rechazar</button><button class="btn verde" data-apr>✓ Aprobar</button></div></div>`
      : s.estado === 'APROBADA' && permiso('asignar')
        ? `<div class="decision"><div class="dec-info"><b>Aprobada</b><span>Falta asignar el transportista.</span></div><div class="dec-b"><a class="btn" href="#/asignar?id=${s.id}">🚚 Asignar transportista</a></div></div>` : ''}`;
  $('[data-exp]').onclick = () => X.menu({ titulo: `Solicitud N° Orden ${s.orden}`, subtitulo: `${s.cliente} · ${s.tipoCarga}`,
    vista: ['.linea', '.asig', '.detalle'].map((q) => $(q)?.outerHTML || '').join(''), kpis: [['Estado', s.estado], ['Fecha servicio', `${fecha(s.fechaServ)} ${s.horario}`]],
    graficos: [], tabla: { cols: ['Sección', 'Campo', 'Valor'], filas: CAMPOS.map(([k, t, sec]) => [sec, t, valor(s, k)]) } });
  const hacer = async (dec) => {
    const motivo = $('#motivo').value.trim();
    if (dec === 'rechazar' && !motivo) { toast('Escribe el motivo del rechazo', true); $('#motivo').focus(); return; }
    const ok = await modal({ titulo: dec === 'aprobar' ? '¿Aprobar la solicitud?' : '¿Rechazar la solicitud?', ok: dec === 'aprobar' ? 'Sí, aprobar' : 'Sí, rechazar',
      cuerpo: `<p>N° Orden <b>${esc(s.orden)}</b> · ${esc(s.cliente)}</p>${motivo ? `<p>Motivo: ${esc(motivo)}</p>` : ''}<p class="sutil">Se enviará el aviso al solicitante y a las copias, como en el correo.</p>` });
    if (!ok) return;
    try { await decidir(s, dec, motivo); celebrar(dec === 'aprobar' ? '✓ Aprobada' : '✕ Rechazada', dec === 'aprobar');
      toast(state.demo ? 'Modo demostración: no se envió ningún correo' : 'Decisión registrada; los avisos salen en segundos');
      // Tras aprobar se queda en el detalle: el botón "Asignar transportista" se habilita solo cuando la aprobación
      // quedó registrada en el Excel (antes, Procesar Asignación la descartaría)
      if (dec === 'aprobar') navegarDetalle(s.id); else location.hash = '#/bandeja';
    } catch (e) { toast(e.message, true); }
  };
  $('[data-apr]')?.addEventListener('click', () => hacer('aprobar'));
  $('[data-rec]')?.addEventListener('click', () => hacer('rechazar'));
}
/* Transportistas asignados y las indicaciones que recibió cada uno en su Orden de Servicio */
function bloqueAsignacion(s) {
  const l = (s.asignacion && s.asignacion.length ? s.asignacion : s.transportistas.map((nombre) => ({ nombre, instrucciones: '' })));
  if (!l.length) return '';
  return `<section class="asig"><div class="asig-cab"><h3>🚚 Orden de servicio enviada</h3><span>${s.fechaEnvio ? `${fechaHora(s.fechaEnvio)} · ` : ''}${s.asignadoPor ? `por ${esc(s.asignadoPor)}` : ''}</span></div>
    <div class="asig-l">${l.map((x) => `<div class="asig-t"><b>${esc(x.nombre)}</b>${x.instrucciones ? `<p>${esc(x.instrucciones)}</p>` : '<p class="sutil">Sin indicaciones adicionales.</p>'}</div>`).join('')}</div></section>`;
}
/* Barra de progreso de lo que se hizo en la app y aún se está registrando (aprobación / orden de servicio) */
function barraProceso(s, chica = false) {
  const p = enProceso(s);
  if (!p.apr && !p.asig) return '';
  const fila = (t, ok) => `<div class="pr-f${ok ? ' ok' : ''}"><span>${ok ? '✓' : '⏳'} ${t}</span><div class="pr-b"><i></i></div></div>`;
  return `<div class="proceso${chica ? ' chica' : ''}">${s.estado === 'APROBADA' || s.estado === 'ENVIADO' ? fila(p.apr ? 'Registrando la aprobación…' : 'Aprobación registrada', !p.apr) : ''}${s.estado === 'ENVIADO' ? fila(p.asig ? (p.apr ? 'Orden de servicio en cola: se envía apenas se registre la aprobación…' : 'Enviando la orden de servicio a los transportistas…') : 'Orden de servicio enviada', !p.asig) : ''}</div>`;
}
function linea(s) {
  const pasos = [['📝', 'Solicitud', fechaHora(s.fechaSol), true], [s.estado === 'RECHAZADA' ? '✕' : '✓', s.estado === 'RECHAZADA' ? 'Rechazada' : 'Aprobación', s.fechaDecision ? `${fechaHora(s.fechaDecision)} · ${s.decididoPor}` : 'Pendiente', !!s.fechaDecision],
    ['🚚', 'Transportista', s.fechaEnvio ? `${fechaHora(s.fechaEnvio)} · ${s.transportistas.join(', ')}` : 'Pendiente', !!s.fechaEnvio]];
  return `<div class="linea">${pasos.map(([i, t, d, ok], k) => `<div class="paso${ok ? ' ok' : ''}${s.estado === 'RECHAZADA' && k === 1 ? ' malo' : ''}"><b>${i}</b><div><span>${t}</span><small>${esc(d)}</small></div></div>`).join('<i></i>')}</div>`;
}
function celebrar(texto, bien = true) {
  const c = document.createElement('div'); c.className = `celebra${bien ? '' : ' malo'}`; c.innerHTML = `<div>${texto}</div>`;
  for (let i = 0; i < (bien ? 40 : 0); i++) { const p = document.createElement('i'); p.style.setProperty('--x', `${Math.random() * 200 - 100}vw`); p.style.setProperty('--d', `${0.6 + Math.random() * 0.8}s`); p.style.background = PALETA[i % PALETA.length]; c.appendChild(p); }
  document.body.appendChild(c); setTimeout(() => c.remove(), 1800);
}

/* ============================ ASIGNAR TRANSPORTISTA ============================ */
/* Procesar Asignación solo envía si el Excel ya dice APROBADA. Si se asigna mientras la aprobación hecha desde la
   app todavía se procesa, el flujo la descarta. Por eso se espera la confirmación. */
const navegarDetalle = (id) => { if (location.hash === `#/solicitud?id=${id}`) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = `#/solicitud?id=${id}`; };

export function asignarVista(params) {
  const s = buscarSol(params.get('id'));
  if (!s) { vista().innerHTML = '<div class="vacio">No se encontró la solicitud.</div>'; return; }
  if (!permiso('asignar')) { vista().innerHTML = `<a class="volver" href="#/solicitud?id=${s.id}">‹ Detalle</a><div class="vacio">No tienes permiso para seleccionar transportistas.</div>`; return; }
  if (s.estado !== 'APROBADA') { vista().innerHTML = `<a class="volver" href="#/bandeja">‹ Bandeja</a><div class="vacio">Esta solicitud está <b>${esc(s.estado)}</b>${s.transportistas.length ? `: asignada a ${esc(s.transportistas.join(', '))}` : ''}.</div>`; return; }
  vista().innerHTML = `
    <a class="volver" href="#/solicitud?id=${s.id}">‹ Detalle</a>
    <section class="cab"><div><small>ASIGNAR TRANSPORTISTA</small><h1>N° Orden ${esc(s.orden)} · ${esc(s.cliente)}</h1>
      <p>${esc(s.tipoCarga)} · Servicio ${fecha(s.fechaServ)} ${esc(s.horario)} · Aprobada por ${esc(s.decididoPor)}</p></div></section>
    <p class="sutil">Marca uno o varios transportistas. Cada uno recibe solo sus instrucciones.</p>
    <div class="transp">${state.transportistas.map((t, i) => `<label class="tr" style="animation-delay:${i * 30}ms"><div class="tr-a"><input type="checkbox" value="${esc(t)}"><span class="ck"></span><b>${esc(t)}</b></div>
      <textarea class="inp" placeholder="Instrucciones para ${esc(t)} (opcional)"></textarea></label>`).join('')}</div>
    <div class="decision fija"><div class="dec-info"><b>Orden de servicio</b><span>Cada transportista recibe solo sus instrucciones.</span></div><div class="dec-b"><button class="btn" data-env disabled>Marca al menos un transportista</button></div></div>`;
  const btn = $('[data-env]');
  const sel = () => $$('.tr').filter((l) => l.querySelector('input').checked);
  $$('.tr input').forEach((c) => c.onchange = () => { c.closest('.tr').classList.toggle('on', c.checked); const n = sel().length;
    btn.disabled = !n; btn.textContent = n ? `Enviar a ${n} transportista${n > 1 ? 's' : ''}` : 'Marca al menos un transportista';
    if (c.checked) setTimeout(() => c.closest('.tr').querySelector('textarea').focus(), 120); });
  btn.onclick = async () => {
    const items = sel().map((l) => ({ nombre: l.querySelector('input').value, instrucciones: l.querySelector('textarea').value.trim() }));
    const ok = await modal({ titulo: '¿Enviar la Orden de Servicio?', ok: 'Sí, enviar', cuerpo: `<ul class="lst">${items.map((x) => `<li><b>${esc(x.nombre)}</b>${x.instrucciones ? `<br><small>${esc(x.instrucciones)}</small>` : ''}</li>`).join('')}</ul>` });
    if (!ok) return;
    try { await asignar(s, items); celebrar(`🚚 Enviada a ${items.length}`); toast(state.demo ? 'Modo demostración: no se envió ningún correo' : 'Asignación registrada; la Orden de Servicio sale en segundos'); location.hash = '#/bandeja?tab=ENVIADO'; }
    catch (e) { toast(e.message, true); }
  };
}

/* ================================ DASHBOARD ================================ */
let rango = 0; // 0 = todo el historial · -1 = rango manual (desde/hasta)
let dDe = null, dA = null;
export function dashboard() {
  destruirGraficos();
  const fechas = state.solicitudes.map((s) => s.fechaSol).filter(Boolean);
  let desde = rango > 0 ? new Date(Date.now() - rango * 864e5) : rango === 0 ? new Date(Math.min(...fechas, Date.now())) : new Date(`${dDe}T00:00`);
  desde.setHours(0, 0, 0, 0);
  const hasta = rango === -1 ? new Date(`${dA}T23:59:59`) : new Date();
  const l = state.solicitudes.filter((s) => s.fechaSol >= desde && s.fechaSol <= hasta);
  const m = metricas(l);
  const K = [['Solicitudes', m.total, '📥'], ['Por aprobar', m.pendientes, '⏳'], ['Por asignar', m.porAsignar, '🚚'], ['Enviadas', m.enviadas, '✅'],
    ['Tasa de aprobación', m.tasaAprob === null ? '—' : `${num(m.tasaAprob * 100, 1)} %`, '📈'], ['T. prom. aprobación', horasTxt(m.tAprob), '⏱'], ['T. prom. asignación', horasTxt(m.tAsig), '⚡'], ['Rechazadas', m.rechazadas, '✕']];
  vista().innerHTML = `
    <section class="hero"><div>${tituloConExp('Dashboard')}<p>Indicadores de solicitudes, aprobaciones y asignaciones</p></div>
      <div class="seg">${[7, 30, 90, 365, 0].map((d) => `<button class="${d === rango ? 'on' : ''}" data-r="${d}">${d === 0 ? 'Todo' : d === 365 ? '1 año' : `${d} días`}</button>`).join('')}</div>
      <div class="rngs"><label class="rng">Desde<input class="inp" type="date" id="dDe" value="${isoDia(desde)}"></label><label class="rng">Hasta<input class="inp" type="date" id="dA" value="${isoDia(hasta)}"></label>${BTN_EXP}</div></section>
    <div class="kpis">${K.map(([t, v, i], k) => `<div class="kpi" style="animation-delay:${k * 50}ms"><span class="ki">${i}</span><b data-cuenta="${typeof v === 'number' ? v : ''}">${v}</b><span>${t}</span></div>`).join('')}</div>
    <div class="graficos">
      <div class="g s8"><h3>Solicitudes por día</h3><div class="gc"><canvas data-titulo="Solicitudes por día" id="gDia"></canvas></div></div>
      <div class="g s4"><h3>Estado</h3><div class="gc"><canvas data-titulo="Solicitudes por estado" id="gEst"></canvas></div></div>
      <div class="g s4"><h3>Tipo de carga</h3><div class="gc"><canvas data-titulo="Tipo de carga" id="gCar"></canvas></div></div>
      <div class="g s4"><h3>Clientes</h3><div class="gc"><canvas data-titulo="Solicitudes por cliente" id="gCli"></canvas></div></div>
      <div class="g s4"><h3>Transportistas asignados</h3><div class="gc"><canvas data-titulo="Asignaciones por transportista" id="gTr"></canvas></div></div>
      <div class="g s12"><h3>Decisiones por autorizado</h3><div class="gc"><canvas data-titulo="Decisiones por autorizado" id="gAut"></canvas></div></div>
    </div>`;
  $$('.seg button').forEach((b) => b.onclick = () => { rango = +b.dataset.r; dashboard(); });
  const manual = () => { if (!$('#dDe').value || !$('#dA').value) return; if ($('#dA').value < $('#dDe').value) { toast('"Hasta" debe ser igual o posterior a "Desde"', true); return; }
    rango = -1; dDe = $('#dDe').value; dA = $('#dA').value; dashboard(); };
  $('#dDe').onchange = manual; $('#dA').onchange = manual;
  contar();
  const dias = []; for (let d = new Date(desde); d <= hasta; d = new Date(d.getTime() + 864e5)) dias.push(isoDia(d));
  const orden = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const irA = (tab) => () => { location.hash = `#/bandeja?tab=${tab}`; };
  grafico($('#gDia'), { type: 'line', data: { labels: dias.map((d) => d.slice(8, 10) + '/' + d.slice(5, 7)), datasets: [{ label: 'Solicitudes', data: dias.map((d) => m.porDia[d] || 0), fill: true, cubicInterpolationMode: 'monotone', borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,.18)', pointRadius: 2 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
  const est = orden(m.porEstado);
  grafico($('#gEst'), { type: 'doughnut', data: { labels: est.map(([k]) => k), datasets: [{ data: est.map(([, v]) => v), backgroundColor: est.map(([k]) => ({ 'POR REVISAR': '#fbbf24', APROBADA: '#38bdf8', ENVIADO: '#34d399', RECHAZADA: '#f87171' }[k] || '#a78bfa')), borderWidth: 0 }] },
    options: { cutout: '64%', plugins: { legend: { position: 'bottom' } }, onClick: (e, el) => el[0] && irA(est[el[0].index][0])() } });
  const car = orden(m.porCarga);
  grafico($('#gCar'), { type: 'pie', data: { labels: car.map(([k]) => k), datasets: [{ data: car.map(([, v]) => v), backgroundColor: ['#818cf8', '#22d3ee', '#f472b6'], borderWidth: 0 }] }, options: { plugins: { legend: { position: 'bottom' } } } });
  const barras = (id, datos, color) => grafico($(id), { type: 'bar', data: { labels: datos.map(([k]) => k), datasets: [{ data: datos.map(([, v]) => v), backgroundColor: color, borderRadius: 8 }] },
    options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } } });
  barras('#gCli', orden(m.porCliente).slice(0, 8), '#818cf8');
  barras('#gTr', orden(m.porTransp).slice(0, 10), '#34d399');
  const aut = orden(m.porDecisor);
  grafico($('#gAut'), { type: 'bar', data: { labels: aut.map(([k]) => k), datasets: [{ data: aut.map(([, v]) => v), backgroundColor: PALETA, borderRadius: 10 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
  $('[data-exp]').onclick = () => X.menu({ titulo: 'Dashboard de Solicitudes de Transporte', subtitulo: `Del ${fecha(desde)} al ${fecha(hasta)}`, kpis: K.map(([t, v]) => [t, v]), graficos: $$('.graficos canvas'), tabla: tablaSolicitudes(l) });
}
function contar() {
  $$('[data-cuenta]').forEach((el) => { const fin = +el.dataset.cuenta; if (!el.dataset.cuenta) return; const t0 = performance.now();
    const paso = (t) => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); }; requestAnimationFrame(paso); });
}

/* ================================ REPORTES ================================ */
export function reportes() {
  destruirGraficos();
  const fechas = state.solicitudes.map((s) => s.fechaSol).filter(Boolean);
  const hoy = isoDia(new Date()), hace = isoDia(fechas.length ? new Date(Math.min(...fechas)) : new Date(Date.now() - 30 * 864e5));
  const opc = (l) => [...new Set(l)].filter(Boolean).sort().map((x) => `<option>${esc(x)}</option>`).join('');
  vista().innerHTML = `
    <section class="hero"><div>${tituloConExp('Reportes')}<p>Arma el reporte, revísalo y compártelo en Excel, PowerPoint, PDF o HTML, por correo o WhatsApp</p></div></section>
    <div class="filtros">
      <label>Tipo<select class="inp" id="rTipo"><option value="general">General de solicitudes</option><option value="transp">Por transportista</option><option value="cliente">Por cliente</option><option value="tiempos">Tiempos de atención</option><option value="rech">Rechazadas y motivos</option></select></label>
      <label>Desde<input class="inp" type="date" id="rDe" value="${hace}"></label><label>Hasta<input class="inp" type="date" id="rA" value="${hoy}"></label>
      <label>Cliente<select class="inp" id="rCli"><option value="">Todos</option>${opc(state.solicitudes.map((s) => s.cliente))}</select></label>
      <label>Transportista<select class="inp" id="rTr"><option value="">Todos</option>${opc(state.transportistas)}</select></label>
      <div class="filtro-exp">${BTN_EXP}</div>
    </div>
    <div id="rep"></div>`;
  // Los filtros se recuerdan: al volver de una solicitud el reporte sigue igual
  for (const [id, v] of Object.entries(filtroRep)) if ($(`#${id}`) && v != null) $(`#${id}`).value = v;
  const armar = () => {
    destruirGraficos();
    for (const id of ['rTipo', 'rDe', 'rA', 'rCli', 'rTr']) filtroRep[id] = $(`#${id}`).value;
    const de = new Date(`${$('#rDe').value}T00:00`), a = new Date(`${$('#rA').value}T23:59`), cli = $('#rCli').value, tr = $('#rTr').value, tipo = $('#rTipo').value;
    let l = state.solicitudes.filter((s) => s.fechaSol >= de && s.fechaSol <= a && (!cli || s.cliente === cli) && (!tr || s.transportistas.includes(tr)));
    if (tipo === 'rech') l = l.filter((s) => s.estado === 'RECHAZADA');
    const m = metricas(l);
    let rep;
    const sub = `Del ${fecha(de)} al ${fecha(a)}${cli ? ` · ${cli}` : ''}${tr ? ` · ${tr}` : ''}`;
    if (tipo === 'transp' || tipo === 'cliente') {
      const clave = tipo === 'transp' ? 'porTransp' : 'porCliente';
      const filas = Object.entries(m[clave]).sort((x, y) => y[1] - x[1]).map(([k, v]) => [k, v, `${num((v / Math.max(1, tipo === 'transp' ? Object.values(m.porTransp).reduce((p, q) => p + q, 0) : m.total)) * 100, 1)} %`]);
      rep = { titulo: tipo === 'transp' ? 'Reporte por transportista' : 'Reporte por cliente', subtitulo: sub, kpis: [['Solicitudes', m.total], ['Enviadas', m.enviadas]], tabla: { cols: [tipo === 'transp' ? 'Transportista' : 'Cliente', 'Servicios', 'Participación'], filas } };
    } else if (tipo === 'tiempos') {
      const lt = l.filter((s) => s.fechaDecision);
      const filas = lt.map((s) => [s.orden, s.cliente, fechaHora(s.fechaSol), fechaHora(s.fechaDecision), horasTxt((s.fechaDecision - s.fechaSol) / 36e5), fechaHora(s.fechaEnvio), s.fechaEnvio ? horasTxt((s.fechaEnvio - s.fechaDecision) / 36e5) : '—', s.decididoPor, s.asignadoPor]);
      rep = { titulo: 'Reporte de tiempos de atención', subtitulo: sub, kpis: [['T. prom. aprobación', horasTxt(m.tAprob)], ['T. prom. asignación', horasTxt(m.tAsig)], ['Solicitudes', m.total]], tabla: { ids: lt.map((s) => s.id), cols: ['N° Orden', 'Cliente', 'Solicitud', 'Decisión', 'Tiempo aprob.', 'Envío', 'Tiempo asig.', 'Decidido por', 'Asignado por'], filas } };
    } else if (tipo === 'rech') {
      rep = { titulo: 'Reporte de solicitudes rechazadas', subtitulo: sub, kpis: [['Rechazadas', l.length]], tabla: { ids: l.map((s) => s.id), cols: ['N° Orden', 'Cliente', 'Fecha', 'Rechazado por', 'Motivo'], filas: l.map((s) => [s.orden, s.cliente, fecha(s.fechaSol), s.decididoPor, s.motivo]) } };
    } else rep = { titulo: 'Reporte general de solicitudes', subtitulo: sub, kpis: [['Solicitudes', m.total], ['Enviadas', m.enviadas], ['Rechazadas', m.rechazadas], ['Tasa aprobación', m.tasaAprob === null ? '—' : `${num(m.tasaAprob * 100, 1)} %`], ['T. prom. aprobación', horasTxt(m.tAprob)], ['T. prom. asignación', horasTxt(m.tAsig)]], tabla: tablaSolicitudes(l) };
    const iEst = rep.tabla.cols.indexOf('Estado'), iOrd = rep.tabla.cols.indexOf('N° Orden');
    $('#rep').innerHTML = `<div class="rep"><header><div><h2>${esc(rep.titulo)}</h2><p>${esc(rep.subtitulo)}</p></div></header>
      <div class="kpis chico">${rep.kpis.map(([k, v]) => `<div class="kpi"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
      ${rep.tabla.filas.length > 1 && (tipo === 'transp' || tipo === 'cliente') ? '<div class="g"><div class="gc"><canvas id="gRep"></canvas></div></div>' : ''}
      <div class="tabla"><table><thead><tr>${rep.tabla.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rep.tabla.filas.map((f, r) => { const id = rep.tabla.ids?.[r];
        return `<tr${id != null ? ` class="fila-ir" data-ir="${esc(id)}" title="Abrir la solicitud"` : ''}>${f.map((v, i) => `<td>${i === iEst ? pill(v) : i === iOrd && id != null ? `<a class="ir-orden" href="#/solicitud?id=${esc(id)}">${esc(v)}</a>` : esc(v)}</td>`).join('')}</tr>`; }).join('') || `<tr><td colspan="${rep.tabla.cols.length}">Sin datos en el rango</td></tr>`}</tbody></table></div></div>`;
    const cv = $('#gRep');
    if (cv) { cv.dataset.titulo = rep.titulo; grafico(cv, { type: 'bar', data: { labels: rep.tabla.filas.map((f) => f[0]), datasets: [{ data: rep.tabla.filas.map((f) => f[1]), backgroundColor: PALETA, borderRadius: 8 }] }, options: { plugins: { legend: { display: false } } } }); rep.graficos = [cv]; }
    $('[data-exp]').onclick = () => X.menu(rep);
    // Clic en cualquier parte de la fila (o en el N° de orden) abre la solicitud
    $('#rep tbody').onclick = (e) => { const tr = e.target.closest('tr[data-ir]'); if (tr && !e.target.closest('a')) location.hash = `#/solicitud?id=${tr.dataset.ir}`; };
  };
  $$('.filtros .inp').forEach((i) => i.onchange = armar);
  armar();
}

const filtroRep = {};
/* ================================ AJUSTES ================================ */
export function ajustes() {
  const c = G.getCfg();
  vista().innerHTML = `
    <section class="hero"><div><h1>Ajustes</h1><p>Conexión con Microsoft 365, Excel y SharePoint</p></div></section>
    <div class="ajustes">
      <div class="card"><h3>Sesión</h3><p>${state.user ? `${esc(state.user.nombre)} · ${esc(state.user.email)}` : 'Sin sesión'}</p>
        <p>Modo: <b>${state.demo ? 'Demostración (datos de ejemplo)' : 'Datos reales'}</b></p>
        <div class="fila"><button class="btn" data-modo>${state.demo ? 'Usar datos reales' : 'Ver demostración'}</button><button class="btn sec" data-intro>▶ Ver presentación</button>${state.user ? '<button class="btn sec" data-salir>Cerrar sesión</button>' : ''}</div></div>
      ${permiso('ajustes') ? `<div class="card"><h3>Fuente de datos</h3>
        ${[['spSite', 'Sitio de SharePoint'], ['excel', 'Archivo Excel (ruta en Documentos)'], ['tablaForms', 'Tabla de respuestas del Forms'], ['tablaControl', 'Tabla Control'], ['tablaTransp', 'Tabla Transportistas'], ['lista', 'Lista de acciones']].map(([k, t]) => `<label>${t}<input class="inp" data-cfg="${k}" value="${esc(c[k])}"></label>`).join('')}
        <div class="fila"><button class="btn" data-guardar>Guardar</button></div></div>` : ''}
      <div class="card"><h3>Usuarios y permisos</h3>
        <p>Tu rol: <b>${esc({ admin: 'Administrador', operativo: 'Operativo', lector: 'Lector' }[state.user?.rol] || '—')}</b>${permiso('aprobar') ? ' · puedes aprobar' : ''}${permiso('asignar') ? ' y asignar' : ''}</p>
        <p class="sutil">Autorizados en el flujo de aprobación: ${AUTORIZADOS.map((a) => esc(a.nombre)).join(', ')}.</p>
        ${permiso('usuarios') ? '<div class="fila"><a class="btn" href="#/usuarios">👥 Gestionar usuarios</a></div>' : ''}</div>
      <div class="card"><h3>Instalar la app</h3>
        <p>💻 <b>Windows:</b> en Edge o Chrome se instala como aplicación (menú Inicio y barra de tareas).</p>
        <p>📱 <b>Android:</b> <a href="https://github.com/sinoheugarte/Pacifico-Solicitudes-TP/releases/download/android/SolicitudesTP.apk" rel="noopener">descargar SolicitudesTP.apk</a>.</p>
        <p>🍎 <b>iPhone:</b> abre esta página en Safari → Compartir → <b>Agregar a inicio</b>.</p>
        <div class="fila"><button class="btn b-instalar">📲 Instalar en este dispositivo</button></div>
        <p class="sutil" style="margin-top:12px">Versión de la app: <b>${esc(window.__VERSION_APP || '')}</b> · se revisa cada minuto si hay una nueva.</p></div>
    </div>`;
  $('[data-guardar]')?.addEventListener('click', () => { const n = { ...c }; $$('[data-cfg]').forEach((i) => { n[i.dataset.cfg] = i.value.trim(); }); G.setCfg(n); toast('Ajustes guardados. Vuelve a iniciar sesión.'); });
  $('[data-modo]').onclick = () => window.dispatchEvent(new CustomEvent('cambiar-modo'));
  $('[data-intro]').onclick = () => window.dispatchEvent(new CustomEvent('ver-intro'));
  $('[data-salir]')?.addEventListener('click', () => { G.logout(); location.reload(); });
}
