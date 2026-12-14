// Capa de datos: solicitudes (26 campos del Forms + estado de Control), transportistas y acciones.
// En modo demostración genera datos de ejemplo; en modo real lee el Excel del sitio y registra
// cada decisión o asignación en la lista "Acciones" de SharePoint (Power Automate hace el resto).
import { state, AUTORIZADOS, isoDia, toast } from './core.js?v=__V__';
import { puede } from './usuarios.js?v=__V__';
import * as G from './graph.js?v=__V__';

export const CAMPOS = [
  // [clave, etiqueta, sección]
  ['fechaSol', 'Fecha de solicitud', 'GENERAL'], ['fechaServ', 'Fecha de servicio', 'GENERAL'], ['horario', 'Horario', 'GENERAL'],
  ['orden', 'N° Orden', 'GENERAL'], ['cliente', 'Cliente', 'GENERAL'], ['tipoCarga', 'Tipo de carga', 'GENERAL'],
  ['mercancia', 'Mercancía', 'CARGA'], ['tipoMerc', 'Tipo de mercancía', 'CARGA'], ['tipoBultos', 'Tipo de bultos', 'CARGA'],
  ['peso', 'Peso bruto', 'CARGA'], ['cantBultos', 'Cantidad de bultos', 'CARGA'], ['medidas', 'Medidas', 'CARGA'],
  ['c20', "Cont. 20'", 'CARGA'], ['c40', "Cont. 40'", 'CARGA'],
  ['resguardo', 'Resguardo', 'SERVICIOS ADICIONALES'], ['estiba', 'Estiba', 'SERVICIOS ADICIONALES'], ['montacargas', 'Montacargas', 'SERVICIOS ADICIONALES'],
  ['salida', 'Term./Depó. salida', 'RUTA'], ['entrega', 'Lugar de entrega', 'RUTA'], ['local', 'Local', 'RUTA'], ['devolucion', 'Devolución / retiro cont. vacío', 'RUTA'],
  ['vSobre', 'Vencimiento sobreestadía', 'FECHAS DE VENCIMIENTO'], ['vAlm', 'Vencimiento almacenaje', 'FECHAS DE VENCIMIENTO'],
  ['obs', 'Observaciones', 'OTROS'], ['documentos', 'Documentos', 'OTROS'], ['fotos', 'Fotos', 'OTROS'],
];

/* --------------------------- datos de ejemplo --------------------------- */
const TRANSP = ['CISA FREIGHT', 'TRANSBASSO', 'TRANSADUANAS', 'EMERSON', 'LINCARSA', 'JANO CARGO', 'JCH', 'RAMPAL', 'BRUNNEN', 'TCOMEX'];
const CLIENTES = ['QUIMPAC', 'EMUSA', 'PAPELERA NACIONAL', 'INMUNOCHEM', 'DISTRIBUIDORA JARDENS', 'ALICORP', 'SUPLACORP', 'PAMOLSA'];
const MERC = ['LLDPE SHELL 18F1B2', 'PAPEL KRAFT', 'REACTIVOS', 'RESINAS PLÁSTICAS', 'SODA CÁUSTICA', 'POLIPROPILENO', 'INSUMOS QUÍMICOS'];
const SALIDAS = ['APM Callao', 'DPW Callao', 'Neptunia', 'DHL EXPRESS', 'Ransa', 'Alconsa'];
const SOLIC = ['cleon@pacificodespachos.com.pe', 'jperez@pacificodespachos.com.pe', 'mmercado@pacificodespachos.com.pe', 'rsalas@pacificodespachos.com.pe'];

function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function generarDemo() {
  const r = rnd(20261210);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const hoy = new Date(); hoy.setMinutes(0, 0, 0);
  const lista = [];
  for (let i = 0; i < 96; i++) {
    const diasAtras = Math.floor((i / 96) * 75 + r() * 2);
    const sol = new Date(hoy.getTime() - diasAtras * 864e5 - Math.floor(r() * 10) * 36e5);
    const serv = i < 34 ? new Date(hoy.getTime() + (Math.floor(r() * 12) - 1) * 864e5) : new Date(sol.getTime() + (1 + Math.floor(r() * 3)) * 864e5);
    serv.setHours(0, 0, 0, 0);
    const cont = r() < 0.62;
    const reciente = i < 14;
    let estado = reciente ? (i < 6 ? 'POR REVISAR' : i < 10 ? 'APROBADA' : 'ENVIADO') : r() < 0.08 ? 'RECHAZADA' : r() < 0.04 ? 'APROBADA' : 'ENVIADO';
    const aut = pick(AUTORIZADOS);
    const fDec = estado === 'POR REVISAR' ? null : new Date(sol.getTime() + (0.15 + r() * 3.5) * 36e5);
    const nT = estado === 'ENVIADO' ? (r() < 0.75 ? 1 : 2) : 0;
    const ts = [];
    while (ts.length < nT) { const t = pick(TRANSP); if (!ts.includes(t)) ts.push(t); }
    const fEnv = estado === 'ENVIADO' ? new Date(fDec.getTime() + (0.1 + r() * 2.5) * 36e5) : null;
    const orden = String(9990 - i * 7 + Math.floor(r() * 5));
    const cliente = pick(CLIENTES);
    lista.push({
      id: String(2000 - i), fechaSol: sol, fechaServ: serv, horario: `${String([6, 7, 8, 9, 10, 13, 14, 15, 16][Math.floor(r() * 9)]).padStart(2, '0')}:00`,
      orden, cliente, tipoCarga: cont ? 'Contenerizada' : 'Carga Suelta', mercancia: pick(MERC), tipoMerc: 'Carga General',
      tipoBultos: cont ? 'Bultos' : pick(['Rollos', 'Pallets', 'Cajas']), peso: Math.round(2000 + r() * 28000), cantBultos: Math.round(1 + r() * 990),
      medidas: cont ? '-' : '40X40X40', c20: cont && r() < 0.4 ? 1 + Math.floor(r() * 2) : '-', c40: cont ? 1 + Math.floor(r() * 2) : '-',
      resguardo: r() < 0.3 ? 'Combo 2' : '-', estiba: r() < 0.2 ? 'Sí' : '-', montacargas: r() < 0.2 ? 'Sí' : '-',
      salida: pick(SALIDAS), entrega: cliente, local: pick(['CDL', 'Lurín', 'Ate', 'Callao', 'Villa El Salvador']), devolucion: cont ? pick(['APM INLAND S.', 'DPW LOGISTICS (NEPTUNIA)', 'DPW Callao']) : '-',
      vSobre: cont ? new Date(serv.getTime() + 4 * 864e5) : null, vAlm: cont ? new Date(serv.getTime() + 864e5) : null,
      obs: r() < 0.3 ? 'Coordinar ingreso con vigilancia del almacén.' : '-',
      documentos: [{ nombre: `J_${orden}.pdf`, link: '#' }, ...(r() < 0.5 ? [{ nombre: `${orden}-MEMO-DEVOLUCION.pdf`, link: '#' }] : [])],
      fotos: r() < 0.3 ? [{ nombre: `Foto_${orden}.jpg`, link: '#' }] : [],
      solicitante: pick(SOLIC), estado,
      decididoPor: fDec ? aut.nombre : '', fechaDecision: fDec, motivo: estado === 'RECHAZADA' ? 'Faltan documentos de la carga.' : '',
      transportistas: ts, fechaEnvio: fEnv, asignadoPor: fEnv ? pick(AUTORIZADOS).nombre : '',
      asignacion: ts.map((nombre, k) => ({ nombre, instrucciones: ts.length > 1
        ? `${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][(serv.getDay() + 5 + k) % 6]} ${new Date(serv.getTime() + k * 864e5).getDate()}: 1 contenedor (${k ? '10:00' : '08:00'} am)`
        : r() < 0.5 ? 'Presentarse 30 min antes con EPP completo.' : '' })),
    });
  }
  return lista;
}

/* ------------------------------ modo real ------------------------------ */
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const CLAVES = {
  fechaSol: ['fecha de solicitud'], fechaServ: ['fecha de servicio'], horario: ['horario', 'hora'], orden: ['n orden', 'orden'], cliente: ['cliente'],
  tipoCarga: ['tipo de carga'], mercancia: ['mercancia'], tipoMerc: ['tipo de mercancia'], tipoBultos: ['tipo de bultos'], peso: ['peso'],
  cantBultos: ['cantidad de bultos'], medidas: ['medidas'], c20: ['cont 20', ' 20'], c40: ['cont 40', ' 40'], resguardo: ['resguardo'], estiba: ['estiba'],
  montacargas: ['montacargas'], salida: ['salida'], entrega: ['lugar de entrega', 'entrega'], local: ['local'], devolucion: ['devolucion'],
  vSobre: ['sobreestadia'], vAlm: ['almacenaje'], obs: ['observaciones'], documentos: ['documentos'], fotos: ['fotos'], solicitante: ['correo electronico', 'responder', 'email'], nombreSol: ['nombre'],
};
function buscar(fila, claves) {
  const hs = Object.keys(fila);
  for (const c of claves) { const h = hs.find((x) => norm(x).includes(c)); if (h) return fila[h]; }
  return '';
}
const excelFecha = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (typeof v === 'number') { const ms = Math.round((v - 25569) * 864e5); return new Date(ms + new Date(ms).getTimezoneOffset() * 6e4); }
  const t = String(v).trim();
  const f = t.match(/^(\d{4})-(\d{2})-(\d{2})$/); // fecha sola (Forms): día local, no medianoche UTC
  if (f) return new Date(+f[1], f[2] - 1, +f[3]);
  const d = new Date(t.replace(' ', 'T'));
  return isNaN(d) ? null : d;
};
const archivos = (v) => {
  const t = String(v ?? '').trim();
  if (!t) return [];
  if (t.startsWith('[')) { try { return (JSON.parse(t) || []).map((x) => ({ nombre: x.name, link: x.link })); } catch { return []; } }
  return t.split(/\s*[;\n]\s*|,\s*(?=https?:)/).filter((u) => /^https?:/.test(u)).map((u) => {
    let n = u.split('?')[0].split('/').pop(); try { n = decodeURIComponent(n); } catch { /* */ }
    return { nombre: n, link: u };
  });
};

/* Espejo del Excel: el flujo "Espejo Excel" lee las tablas con el conector de Excel (ve lo último, aunque el archivo
   aún no esté guardado en SharePoint) y las escribe cada pocos minutos en datos.json. Si no existe o está viejo,
   se lee el Excel directamente. */
const ESPEJO = 'datos.json';
const ESPEJO_MAX_MIN = 20;
const valorEspejo = (v) => (typeof v === 'string' && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(v.trim()) ? Number(v) : v ?? '');
const filasEspejo = (arr) => (Array.isArray(arr) ? arr : []).map((f) => Object.fromEntries(Object.entries(f)
  .filter(([k]) => !k.startsWith('@odata') && k !== 'ItemInternalId')
  .map(([k, v]) => [k.replace(/_x([0-9a-f]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).trim(), valorEspejo(v)])));
async function leerEspejo() {
  try {
    const { data } = await G.leerJSON(ESPEJO);
    const t = Date.parse(data?.actualizado || '');
    if (!data?.forms?.length || !(Date.now() - t < ESPEJO_MAX_MIN * 6e4)) return null;
    return { forms: filasEspejo(data.forms), control: filasEspejo(data.control), transp: filasEspejo(data.transp), t: new Date(t) };
  } catch { return null; }
}

/* Respuestas nuevas: el flujo de Forms guarda cada respuesta en "nuevas/<id>.json" al instante. La tabla de Forms
   del Excel solo se sincroniza cuando alguien abre el libro, así que mientras tanto la solicitud se arma desde ahí. */
const PREG = { // id de pregunta de Forms → encabezado de la tabla del Excel
  rb888acc8c4d84993bebbbbf712ec70d3: 'Fecha de Solicitud', r2a436db996c047eeb1fb79808266b8fd: 'Fecha de Servicio', r3649f451c9ca43c8b6f005c7faeff998: 'Horario',
  r86f29390b0f4408daba91131a623ab5f: 'N° Orden', rd054f95efd6a4c1ebaf9ad0ba4829c19: 'Cliente', r34bcd590e7884121b1cd778347072c3a: 'Tipo de Carga',
  r143d1a2140bd4ee5a20d1e2bcbfe2d52: 'Mercancia', ra965ccea2ede4b3fab6c36d2af61481e: 'Tipo de Mercancia', rc61cf577ad3e43b58544ded7ac651514: 'Tipo de Bultos',
  r91be6bbabef84f45a0144a34ff837d94: 'Peso Bruto', rffebb382455a4f3f8f0e7e30d29c32c1: 'Cantidad de Bultos', rbe08992c9f4b482eb09055159af55ec2: 'Medidas',
  r775ee30f1fe9449b8609877ad2e47d1f: "Cont. 20'", ra3f473771fb84821a5b309d1e5d3697d: "Cont. 40'", rff576eb8cfeb481eb865c68c855ba8bd: 'Resguardo',
  r9179417d6dd1420681a9f617203f9380: 'Estiba', r33f325a939074c2f9596508ce855c40e: 'Montacargas', raf8258f47e95454dabdc2310b5d3aa85: 'Term./Depo.Salida',
  rda29b6555424495ab1799c1a4c62b2e8: 'Lugar de Entrega', rb2c5e4f38a074a5f89cb373538a84631: 'Local', r5a744e81b019418d883dbf6becd3cad4: 'Terminal Devolución/Retiro Cont. Vacío',
  r5e2e706438c144a78f9f11592e7a43fb: 'Vencimiento Sobreestadia', r967754947c8a4b8bb32663900db55fc8: 'Vencimiento Almacenaje', rd764e87829314eb79e459f97d3e221b1: 'Observaciones',
};
const Q_DOCS = 'r6cb3625355ef4142892a2545f58eaad4', Q_FOTOS = 'rf7ab7fd3ca724ef0be4b9ef0e5dad57f';
const fechaForms = (v) => { // "12/11/2026 7:10:05 AM" (UTC) → Date
  const m = String(v || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) { const d = new Date(v); return isNaN(d) ? '' : d; }
  let h = +m[4] % 12; if (/pm/i.test(m[7] || '')) h += 12; else if (!m[7]) h = +m[4];
  return new Date(Date.UTC(+m[3], m[1] - 1, +m[2], h, +m[5], +m[6]));
};
function filaDeRespuesta(nombre, r) {
  const b = r?.body || r || {};
  const f = { _nueva: true, Id: nombre.replace(/\.json$/i, ''), 'Hora de finalización': fechaForms(b.submitDate), 'Correo electrónico': b.responder || '', Nombre: b.responderName || '' };
  for (const [q, h] of Object.entries(PREG)) f[h] = b[q] ?? '';
  f.Documentos = b[Q_DOCS] || ''; f.Fotos = b[Q_FOTOS] || ''; // JSON [{name, link}] de las preguntas de carga de archivos
  return f;
}
async function leerNuevas(idsForms) {
  try { return (await G.leerCarpetaJSON('nuevas', idsForms)).map((x) => filaDeRespuesta(x.nombre, x.data)); } catch { return []; }
}

/* Asignaciones (transportistas e indicaciones de cada uno). Fuentes, de mayor a menor prioridad:
   1) "asignaciones/<id>.json" que guardan los flujos al enviar la Orden de Servicio (correo o app)
   2) la lista Acciones (asignaciones hechas desde la app y ya procesadas) */
const itemsAsig = (arr) => (Array.isArray(arr) ? arr : []).map((x) => ({
  nombre: String(x.n ?? x.nombre ?? x.transportista ?? x.Nombre ?? '').trim(),
  instrucciones: String(x.i ?? x.instrucciones ?? x.indicaciones ?? x.Instrucciones ?? '').trim(),
})).filter((x) => x.nombre);
const jsonSeguro = (v) => { if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch { return null; } };
async function leerAsignaciones() {
  const mapa = new Map();
  try {
    const acc = await G.leerAcciones(300);
    for (const a of acc.slice().reverse()) { // de la más antigua a la más reciente: queda la última
      if (a.TipoAccion !== 'ASIGNACION' || a.EstadoAccion !== 'PROCESADO') continue;
      const it = itemsAsig(jsonSeguro(a.Items));
      if (it.length) mapa.set(String(a.Title), { items: it, fuente: 'app', fecha: a.creado ? new Date(a.creado) : null });
    }
  } catch { /* sin lista */ }
  try {
    for (const { nombre, data } of await G.leerCarpetaJSON('asignaciones')) {
      const d = jsonSeguro(data) || {};
      const it = itemsAsig(Array.isArray(d) ? d : jsonSeguro(d.items) || d.Marcados || d.marcados);
      if (it.length) mapa.set(String(d.id ?? nombre.replace(/\.json$/i, '')), { items: it, fuente: 'flujo', fecha: d.fecha ? new Date(d.fecha) : null });
    }
  } catch { /* sin carpeta */ }
  return mapa;
}

async function cargarReal() {
  const cfg = G.getCfg();
  const esp = await leerEspejo();
  state.fuente = esp ? { tipo: 'espejo', t: esp.t } : { tipo: 'excel', t: new Date() };
  const [forms, control, transp] = esp ? [esp.forms, esp.control, esp.transp]
    : await Promise.all([G.leerTabla(cfg.tablaForms), G.leerTabla(cfg.tablaControl), G.leerTabla(cfg.tablaTransp)]);
  const idsForms = new Set(forms.map((f) => String(f[Object.keys(f).find((x) => norm(x) === 'id')] ?? '')));
  const [nuevas, asignaciones] = await Promise.all([leerNuevas(idsForms), leerAsignaciones()]);
  forms.push(...nuevas.filter((f) => !idsForms.has(f.Id)));
  const ctrl = new Map(control.map((c) => [String(buscar(c, ['id respuesta'])), c]));
  state.transportistas = transp.map((t) => buscar(t, ['nombre'])).filter(Boolean);
  return forms.map((f) => {
    const hId = Object.keys(f).find((x) => norm(x) === 'id');
    const id = String(hId ? f[hId] : '');
    const c = ctrl.get(id) || {};
    const s = { id };
    for (const [k, cl] of Object.entries(CLAVES)) s[k] = buscar(f, cl);
    for (const k of ['fechaSol', 'fechaServ', 'vSobre', 'vAlm']) s[k] = excelFecha(s[k]);
    s.fechaSol = excelFecha(buscar(f, ['hora de finalizacion'])) || s.fechaSol; // momento real del envío del Forms
    s.documentos = archivos(s.documentos); s.fotos = archivos(s.fotos);
    s.estado = ctrl.has(id) ? String(buscar(c, ['estado']) || 'POR REVISAR').toUpperCase() : f._nueva ? 'POR REVISAR' : 'SIN REGISTRO';
    s.decididoPor = buscar(c, ['decidido por']); s.fechaDecision = excelFecha(buscar(c, ['fecha decision']));
    s.motivo = buscar(c, ['motivo']);
    s.transportistas = String(buscar(c, ['transportista']) || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean);
    const asg = asignaciones.get(String(id));
    s.asignacion = asg ? asg.items : s.transportistas.map((nombre) => ({ nombre, instrucciones: '' }));
    s.fechaEnvio = excelFecha(buscar(c, ['fecha envio'])); s.asignadoPor = buscar(c, ['asignado por']);
    return s;
  }).map(aplicarRecientes).sort((a, b) => (b.fechaSol || 0) - (a.fechaSol || 0));
}

/* Decisiones y asignaciones hechas en esta app: se muestran al instante y se mantienen hasta que el Excel
   (vía espejo) las refleje, para que una recarga no "devuelva" la solicitud a su estado anterior. */
const REC_KEY = 'pst_recientes'; // se guarda en el navegador: sobrevive a recargas de la página
const leerRec = () => { try { return JSON.parse(localStorage.getItem(REC_KEY) || '{}'); } catch { return {}; } };
const guardarRec = (o) => { try { localStorage.setItem(REC_KEY, JSON.stringify(o)); } catch { /* sin storage */ } };
function recordar(s, previo, cambios) {
  const o = leerRec(), id = String(s.id), ant = o[id];
  // Aprobar y luego asignar: se guardan ambos estados previos para que la asignación no se pierda si el
  // Excel aún muestra "POR REVISAR"
  const previos = [...new Set([...(ant && Date.now() <= ant.hasta ? ant.previos || [ant.previo] : []), previo])];
  o[id] = { cambios: { ...(ant && Date.now() <= ant.hasta ? ant.cambios : {}), ...cambios }, previos, hasta: Date.now() + 30 * 6e4 };
  guardarRec(o);
}
function aplicarRecientes(s) {
  const o = leerRec(), id = String(s.id), r = o[id];
  s.estadoReal = s.estado; // lo que dice el Excel (confirmado por los flujos)
  if (!r) return s;
  if (Date.now() > r.hasta || !(r.previos || [r.previo]).includes(s.estado)) { delete o[id]; guardarRec(o); return s; }
  const c = { ...r.cambios };
  for (const k of ['fechaDecision', 'fechaEnvio']) if (c[k]) c[k] = new Date(c[k]);
  return Object.assign(s, c);
}

export async function cargar() {
  if (state.demo) { state.solicitudes = generarDemo(); state.transportistas = TRANSP; }
  else { state.solicitudes = await cargarReal(); await procesarCola(); }
  await cargarManuales();
  state.cargado = new Date();
}

/* -------- programación manual y colores de clientes del Panel
   (se guardan en SharePoint: Solicitudes Transporte/programacion.json → { items, colores }) -------- */
const ARCH_PROG = 'programacion.json';
const revivir = (m) => ({ ...m, fecha: m.fecha ? new Date(`${m.fecha}T00:00`) : null });
const plano = (m) => ({ ...m, fecha: m.fecha instanceof Date ? isoDia(m.fecha) : m.fecha });
// ajustes: cambios hechos en el Panel a las órdenes del Forms (mover, transportista, contenedores, cancelar), por clave "id#parte"
function aplicar(doc) { state.manuales = (doc?.items || []).map(revivir); state.coloresCliente = doc?.colores || {}; state.ajustesProg = doc?.ajustes || {}; }
async function cargarManuales() {
  if (state.demo) {
    try { const doc = JSON.parse(localStorage.getItem('pst_prog') || 'null') || { items: JSON.parse(localStorage.getItem('pst_manuales') || '[]'), colores: {} }; aplicar(doc); } catch { aplicar(null); }
    return;
  }
  try { const { data } = await G.leerJSON(ARCH_PROG); aplicar(data); } catch { /* se mantiene lo último leído */ }
}
/** Aplica un cambio al documento { items, colores } con control de concurrencia (reintenta si otro usuario guardó antes). */
export async function cambiarProg(fn) {
  const limpio = (doc) => ({ items: (doc?.items || []).map(plano), colores: { ...(doc?.colores || {}) }, ajustes: { ...(doc?.ajustes || {}) } });
  if (state.demo) { const doc = fn(limpio({ items: state.manuales, colores: state.coloresCliente, ajustes: state.ajustesProg })); localStorage.setItem('pst_prog', JSON.stringify(doc)); aplicar(doc); return; }
  for (let intento = 0; intento < 3; intento++) {
    const { data, etag } = await G.leerJSON(ARCH_PROG);
    const doc = fn(limpio(data));
    try { await G.guardarJSON(ARCH_PROG, { ...doc, actualizado: new Date().toISOString(), por: state.user?.email || '' }, etag); aplicar(doc); return; }
    catch (e) { if (e.status !== 412) throw e; }
  }
  throw new Error('Otro usuario está editando la programación; intenta de nuevo.');
}
export const cambiarManuales = (fn) => cambiarProg((doc) => ({ ...doc, items: fn(doc.items) }));
/** Cambia (o quita, con null) el ajuste de una orden automática del Panel. */
export const cambiarAjuste = (clave, fn) => cambiarProg((doc) => {
  const a = { ...doc.ajustes }; const v = fn(a[clave] || null);
  if (v) a[clave] = { ...v, por: state.user?.email || '', actualizado: new Date().toISOString() }; else delete a[clave];
  return { ...doc, ajustes: a };
});

/* ------------------------------ acciones ------------------------------ */
const conexionActiva = () => { if (!state.demo && !G.getCfg().acciones) throw new Error('La conexión con Power Automate aún no está activa. Por ahora decide y asigna desde el correo.'); };
export async function decidir(s, decision, motivo) {
  if (!puede('aprobar')) throw new Error('No tienes permiso para aprobar o rechazar solicitudes.');
  conexionActiva();
  if (!state.demo) await G.crearAccion({ Title: s.id, TipoAccion: 'DECISION', Decision: decision, Motivo: motivo || '', EstadoAccion: 'PENDIENTE' });
  const previo = s.estado;
  s.estadoReal = s.estadoReal || previo;
  Object.assign(s, { estado: decision === 'aprobar' ? 'APROBADA' : 'RECHAZADA', decididoPor: state.user?.nombre || 'Usuario', fechaDecision: new Date(), motivo: motivo || '' });
  recordar(s, previo, { estado: s.estado, decididoPor: s.decididoPor, fechaDecision: s.fechaDecision, motivo: s.motivo });
  if (state.demo && decision === 'aprobar') simularConfirmacion(s, 'apr');
}
/* Asignar sin esperar: si la aprobación hecha en la app todavía no llega al Excel, la asignación queda en cola en este
   equipo y se envía sola apenas el Excel diga APROBADA (Procesar Asignación descarta las órdenes no aprobadas). */
const COLA_KEY = 'pst_cola_asig';
const leerCola = () => { try { return JSON.parse(localStorage.getItem(COLA_KEY) || '{}'); } catch { return {}; } };
const guardarCola = (c) => { try { localStorage.setItem(COLA_KEY, JSON.stringify(c)); } catch { /* */ } };
const itemsAccion = (items) => JSON.stringify(items.map((x) => ({ n: x.nombre, t: '1', i: x.instrucciones || '' })));
const confirmada = (s) => state.demo || !s.estadoReal || s.estadoReal === 'APROBADA';

export async function asignar(s, items) {
  if (!puede('asignar')) throw new Error('No tienes permiso para seleccionar transportistas.');
  conexionActiva();
  if (!state.demo) {
    if (confirmada(s)) await G.crearAccion({ Title: s.id, TipoAccion: 'ASIGNACION', Items: itemsAccion(items), EstadoAccion: 'PENDIENTE' });
    else { const c = leerCola(); c[String(s.id)] = { items: itemsAccion(items), t: Date.now() }; guardarCola(c); }
  }
  const previo = s.estado;
  Object.assign(s, { estado: 'ENVIADO', transportistas: items.map((x) => x.nombre), fechaEnvio: new Date(), asignadoPor: state.user?.nombre || 'Usuario',
    asignacion: items.map((x) => ({ nombre: x.nombre, instrucciones: x.instrucciones || '' })) });
  recordar(s, previo, { estado: s.estado, transportistas: s.transportistas, fechaEnvio: s.fechaEnvio, asignadoPor: s.asignadoPor, asignacion: s.asignacion });
  if (state.demo) simularConfirmacion(s, 'asig');
}

/** Envía las asignaciones en cola cuyas aprobaciones ya se registraron. Se llama después de cada lectura de datos. */
export async function procesarCola() {
  if (state.demo) return;
  const c = leerCola(); let cambio = false;
  for (const [id, q] of Object.entries(c)) {
    const s = state.solicitudes.find((x) => String(x.id) === id);
    if (!s) { if (Date.now() - q.t > 864e5) { delete c[id]; cambio = true; } continue; }
    if (s.estadoReal === 'APROBADA') {
      try { await G.crearAccion({ Title: id, TipoAccion: 'ASIGNACION', Items: q.items, EstadoAccion: 'PENDIENTE' }); delete c[id]; cambio = true; } catch { /* reintenta en la próxima lectura */ }
    } else if (['ENVIADO', 'RECHAZADA'].includes(s.estadoReal)) {
      delete c[id]; cambio = true;
      if (s.estadoReal === 'RECHAZADA') toast(`La orden ${s.orden} fue rechazada: no se envió la asignación.`, true);
    }
  }
  if (cambio) guardarCola(c);
}

/** Qué falta registrar de lo que se hizo en la app (para la barra de progreso). */
export function enProceso(s) {
  if (state.demo ? !s._simulando : !s.estadoReal) return { apr: false, asig: false };
  const real = state.demo ? s._real : s.estadoReal;
  return { apr: real === 'POR REVISAR' && ['APROBADA', 'ENVIADO'].includes(s.estado), asig: s.estado === 'ENVIADO' && real !== 'ENVIADO' };
}
/* Demostración: simula que los flujos registran la aprobación (~8 s) y luego la asignación (~6 s después) */
const avisar = () => window.dispatchEvent(new Event('datos-cambiaron'));
function simularConfirmacion(s, tipo) {
  if (!s._simulando) { s._simulando = true; s._real = tipo === 'apr' ? 'POR REVISAR' : 'APROBADA'; }
  if (tipo === 'apr') setTimeout(() => { s._real = 'APROBADA'; if (s.estado !== 'ENVIADO') s._simulando = false; avisar(); }, 8000);
  else {
    const fin = () => { if (s._real === 'POR REVISAR') { setTimeout(fin, 1500); return; } setTimeout(() => { s._real = 'ENVIADO'; s._simulando = false; avisar(); }, 6000); };
    fin();
  }
}

/* ------------------------------ indicadores ------------------------------ */
const hDif = (a, b) => (a && b ? (b - a) / 36e5 : null);
const prom = (l) => (l.length ? l.reduce((x, y) => x + y, 0) / l.length : null);
export function metricas(lista) {
  const total = lista.length;
  const by = (f) => lista.reduce((m, s) => { const k = f(s); if (k !== null && k !== undefined && k !== '') m[k] = (m[k] || 0) + 1; return m; }, {});
  const decididas = lista.filter((s) => s.fechaDecision);
  const enviadas = lista.filter((s) => s.fechaEnvio);
  const porTransp = {};
  enviadas.forEach((s) => s.transportistas.forEach((t) => { porTransp[t] = (porTransp[t] || 0) + 1; }));
  const porDia = {};
  lista.forEach((s) => { if (s.fechaSol) { const d = isoDia(s.fechaSol); porDia[d] = (porDia[d] || 0) + 1; } });
  return {
    total,
    pendientes: lista.filter((s) => s.estado === 'POR REVISAR').length,
    porAsignar: lista.filter((s) => s.estado === 'APROBADA').length,
    enviadas: enviadas.length,
    rechazadas: lista.filter((s) => s.estado === 'RECHAZADA').length,
    tasaAprob: decididas.length ? decididas.filter((s) => s.estado !== 'RECHAZADA').length / decididas.length : null,
    tAprob: prom(decididas.map((s) => hDif(s.fechaSol, s.fechaDecision)).filter((x) => x !== null)),
    tAsig: prom(enviadas.map((s) => hDif(s.fechaDecision, s.fechaEnvio)).filter((x) => x !== null)),
    porEstado: by((s) => s.estado), porCliente: by((s) => s.cliente), porCarga: by((s) => s.tipoCarga),
    porDecisor: by((s) => s.decididoPor), porTransp, porDia,
  };
}
