// Utilidades comunes: estado, formato, avisos, ventanas, gráficos y descargas (web y app nativa).

export const state = {
  user: null,          // { nombre, email, rol: 'autorizado' | 'lector' | 'admin' }
  demo: true,          // true = datos de ejemplo (prototipo); false = Excel / SharePoint reales
  solicitudes: [],
  transportistas: [],
  manuales: [],      // programación ingresada a mano en el Panel
  coloresCliente: {}, // colores elegidos por cliente (Panel)
  autorizados: [],
  cargado: null,
};

export const AUTORIZADOS = [
  { email: 'eugarte@pacificotransportation.com.pe', nombre: 'Enrique Ugarte' },
  { email: 'daguirre@pacificotransportation.com.pe', nombre: 'Diego Aguirre' },
  { email: 'jvargas@pacificodespachos.com.pe', nombre: 'Jonathan Vargas' },
  { email: 'nhuaripata@pacificodespachos.com.pe', nombre: 'Nicole Huaripata' },
  { email: 'ficopd@pacificotransportation.com.pe', nombre: 'Fico PD' },
];
export const esAutorizado = () => state.demo || AUTORIZADOS.some((a) => a.email === state.user?.email) || state.user?.rol === 'admin';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const p2 = (n) => String(n).padStart(2, '0');
export const aFecha = (v) => (v instanceof Date ? v : v ? new Date(v) : null);
export const fecha = (v) => { const d = aFecha(v); return d && !isNaN(d) ? `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}` : '—'; };
export const fechaHora = (v) => { const d = aFecha(v); return d && !isNaN(d) ? `${fecha(d)} ${p2(d.getHours())}:${p2(d.getMinutes())}` : '—'; };
export const isoDia = (v) => { const d = aFecha(v); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const num = (v, d = 0) => (v === null || v === undefined || v === '' || isNaN(v) ? '—' : Number(v).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d }));
export const horasTxt = (h) => (h === null || h === undefined || isNaN(h) ? '—' : h < 1 ? `${Math.round(h * 60)} min` : `${num(h, 1)} h`);
export const ahoraTxt = () => fechaHora(new Date());
export const archivoSeguro = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- .]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);

export const ESTADOS = {
  'POR REVISAR': { txt: 'Por aprobar', cls: 'st-pend' },
  APROBADA: { txt: 'Por asignar', cls: 'st-apr' },
  RECHAZADA: { txt: 'Rechazada', cls: 'st-rec' },
  ENVIADO: { txt: 'Enviada', cls: 'st-env' },
  'SIN REGISTRO': { txt: 'Sin registro', cls: 'st-sin' },
};
export const pill = (estado, larga = false) => { const e = ESTADOS[estado] || { txt: estado, cls: '' }; return `<span class="pill ${e.cls}">${esc(e.txt)}</span>`; };

export function toast(msg, malo = false) {
  const t = document.createElement('div');
  t.className = `toast${malo ? ' malo' : ''}`; t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('on'));
  setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, 3600);
}

/** Ventana modal. Devuelve una promesa que se resuelve con el valor de onOk (o null si se cancela). */
export function modal({ titulo, cuerpo, ok = 'Aceptar', cancelar = 'Cancelar', alAbrir, onOk, ancho = false }) {
  return new Promise((resolve) => {
    const m = document.createElement('div');
    m.className = 'modal-fondo';
    m.innerHTML = `<div class="modal${ancho ? ' ancho' : ''}" role="dialog" aria-modal="true"><header><h3>${esc(titulo)}</h3><button class="x" aria-label="Cerrar">×</button></header>
      <div class="modal-cuerpo">${cuerpo}</div><footer>${cancelar ? `<button class="btn sec" data-c>${esc(cancelar)}</button>` : ''}${ok ? `<button class="btn" data-ok>${esc(ok)}</button>` : ''}</footer></div>`;
    document.body.appendChild(m);
    requestAnimationFrame(() => m.classList.add('on'));
    const cerrar = (v) => { m.classList.remove('on'); setTimeout(() => m.remove(), 250); resolve(v); };
    m.querySelector('.x').onclick = () => cerrar(null);
    m.querySelector('[data-c]')?.addEventListener('click', () => cerrar(null));
    m.addEventListener('click', (e) => { if (e.target === m) cerrar(null); });
    m.querySelector('[data-ok]')?.addEventListener('click', async () => {
      try { const v = onOk ? await onOk(m) : true; if (v !== false) cerrar(v); } catch (e) { toast(e.message, true); }
    });
    alAbrir?.(m);
  });
}

/* ------------------------------ gráficos ------------------------------ */
const graficos = new Set();
export function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
export const PALETA = ['#38bdf8', '#818cf8', '#34d399', '#fbbf24', '#f472b6', '#fb923c', '#22d3ee', '#a78bfa', '#4ade80', '#f87171'];
export function grafico(canvas, config) {
  if (!window.Chart) return null;
  const Chart = window.Chart;
  Chart.defaults.color = css('--txt2') || '#9fb0d6';
  Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
  Chart.defaults.borderColor = css('--linea') || 'rgba(255,255,255,.08)';
  const c = new Chart(canvas, { ...config, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 900, easing: 'easeOutQuart' }, ...config.options } });
  graficos.add(c);
  return c;
}
export function destruirGraficos() { graficos.forEach((c) => { try { c.destroy(); } catch { /* */ } }); graficos.clear(); }
export const graficosActivos = () => [...graficos];

/* ------------------------------ descargas ------------------------------ */
/** Botón único de "Exportar y compartir": mismo modelo en todas las ventanas, siempre arriba junto al título. */
export const BTN_EXP = '<button class="btn btn-exp" data-exp title="Exportar a Excel, PowerPoint, PDF o HTML y compartir por WhatsApp o correo"><span class="bx-i">⇪</span><span class="bx-t">Exportar y compartir</span></button>';
// La fila del botón va arriba a la derecha de la ventana; el título queda en su lugar
export const tituloConExp = (t) => `<h1>${t}</h1>`;
export const filaExp = () => `<div class="fila-exp">${BTN_EXP}</div>`;
export const esNativa = () => !!window.Capacitor?.isNativePlatform?.();
export const aBase64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
async function guardarNativo(blob, nombre) {
  const { Filesystem, Share } = window.Capacitor.Plugins;
  const seguro = String(nombre).replace(/[\\/:*?"<>|]+/g, '-');
  const r = await Filesystem.writeFile({ path: seguro, data: await aBase64(blob), directory: 'CACHE' });
  try { await Share.share({ title: seguro, url: r.uri, dialogTitle: 'Abrir o compartir el archivo' }); } catch { /* menú cerrado */ }
}
export function descargarBlob(blob, nombre) {
  if (esNativa()) { guardarNativo(blob, nombre).catch((e) => toast(`No se pudo guardar el archivo: ${e.message}`, true)); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
