// Exportación y envío de reportes: Excel, PowerPoint, PDF y HTML; compartir por correo y WhatsApp.
// Un "reporte" es { titulo, subtitulo, kpis: [[etiqueta, valor]], graficos: [canvas], tabla: { cols, filas } }.
import { state, esc, toast, modal, descargarBlob, archivoSeguro, ahoraTxt, aBase64, graficosActivos, esNativa, pill } from './core.js?v=__V__';
import * as G from './graph.js?v=__V__';

const AZUL = '0B1F4B', CIAN = '0284C7';
const nombreArchivo = (rep, ext) => `${archivoSeguro(rep.titulo)} - ${archivoSeguro(ahoraTxt().replace(/[/:]/g, '-'))}.${ext}`;
/** Imagen PNG de un gráfico con fondo blanco y colores para documentos claros. */
function imagenGrafico(canvas) {
  const ch = graficosActivos().find((c) => c.canvas === canvas);
  const w = canvas.width, h = canvas.height;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const x = out.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h);
  if (ch) {
    const prev = { color: window.Chart.defaults.color };
    const ops = ch.options; const guard = JSON.stringify(ops.scales ? Object.keys(ops.scales) : []);
    ch.options.color = '#334155';
    Object.values(ch.options.scales || {}).forEach((s) => { s.ticks = { ...(s.ticks || {}), color: '#334155' }; s.grid = { ...(s.grid || {}), color: 'rgba(15,23,42,.08)' }; });
    if (ch.options.plugins?.legend) ch.options.plugins.legend.labels = { ...(ch.options.plugins.legend.labels || {}), color: '#334155' };
    ch.update('none'); x.drawImage(canvas, 0, 0);
    ch.options.color = prev.color;
    Object.values(ch.options.scales || {}).forEach((s) => { delete s.ticks.color; delete s.grid.color; });
    if (ch.options.plugins?.legend?.labels) delete ch.options.plugins.legend.labels.color;
    ch.update('none'); void guard;
  } else x.drawImage(canvas, 0, 0);
  return out.toDataURL('image/png');
}

/** Gráfico redibujado en alta resolución para documentos (Excel, PowerPoint, PDF): fondo blanco, letras grandes,
    título y el valor escrito sobre cada barra/punto, para que se lea bien aunque se amplíe. */
const VALORES = {
  id: 'valores',
  afterDatasetsDraw(ch) {
    const x = ch.ctx; const tipo = ch.config.type;
    x.save(); x.font = '700 24px Inter, system-ui, sans-serif'; x.fillStyle = '#0f172a'; x.textAlign = 'center';
    ch.data.datasets.forEach((d, i) => {
      const meta = ch.getDatasetMeta(i); if (meta.hidden || (tipo === 'line' && d.data.length > 31)) return; // muchas fechas: solo la línea
      meta.data.forEach((el, j) => {
        const v = d.data[j]; if (v == null || v === 0 || typeof v === 'object') return;
        if (tipo === 'doughnut' || tipo === 'pie') {
          const tot = d.data.reduce((a, b) => a + (+b || 0), 0); const p = el.tooltipPosition();
          x.fillStyle = '#ffffff'; x.fillText(`${v} (${Math.round((v / tot) * 100)}%)`, p.x, p.y + 8); x.fillStyle = '#0f172a';
        } else if (ch.options.indexAxis === 'y') { x.textAlign = 'left'; x.fillText(v, el.x + 10, el.y + 8); x.textAlign = 'center'; }
        else x.fillText(v, el.x, el.y - 12);
      });
    });
    x.restore();
  },
};
async function imagenAlta(cv, W = 1800, H = 1000) {
  const g = configGrafico(cv);
  if (!g || !window.Chart) return imagenGrafico(cv);
  const caja = document.createElement('div'); caja.style.cssText = `position:fixed;left:-99999px;top:0;width:${W}px;height:${H}px`;
  const c = document.createElement('canvas'); c.width = W; c.height = H; caja.appendChild(c); document.body.appendChild(caja);
  const T = '#334155', L = 'rgba(15,23,42,.10)', F = (size, weight = 600) => ({ size, weight, family: 'Inter, system-ui, sans-serif' });
  const o = g.options || {};
  o.responsive = false; o.maintainAspectRatio = false; o.animation = false; o.devicePixelRatio = 1;
  o.layout = { padding: { top: 30, right: 40, bottom: 20, left: 20 } };
  o.color = T; o.font = F(22);
  o.plugins = { ...(o.plugins || {}), tooltip: { enabled: false },
    title: { display: !!g.titulo, text: g.titulo, color: '#0b1f4b', font: F(36, 800), padding: { bottom: 30 } },
    legend: { ...(o.plugins?.legend || {}), labels: { ...(o.plugins?.legend?.labels || {}), color: T, font: F(22), padding: 24, boxWidth: 28 } } };
  Object.values(o.scales || {}).forEach((sc) => { sc.ticks = { ...(sc.ticks || {}), color: T, font: F(22), padding: 10 }; sc.grid = { ...(sc.grid || {}), color: L }; if (sc.title) sc.title = { ...sc.title, color: T, font: F(22, 700) }; });
  if (g.type === 'bar' || g.type === 'line') { const ej = o.indexAxis === 'y' ? 'x' : 'y'; o.scales = o.scales || {}; o.scales[ej] = { ...(o.scales[ej] || {}), grace: '12%' }; }
  g.data.datasets.forEach((d) => { if (g.type === 'line') { d.borderWidth = 5; d.pointRadius = 7; } if (g.type === 'bar') d.maxBarThickness = 120; });
  let url;
  try {
    const ch = new window.Chart(c, { type: g.type, data: g.data, options: o, plugins: [VALORES, { id: 'fondo', beforeDraw: (k) => { k.ctx.save(); k.ctx.fillStyle = '#fff'; k.ctx.fillRect(0, 0, W, H); k.ctx.restore(); } }] });
    url = c.toDataURL('image/png'); ch.destroy();
  } catch { url = imagenGrafico(cv); }
  caja.remove();
  return url;
}
/** Datos de un gráfico como tabla (etiqueta + valor por serie), para escribirlos junto a la imagen. */
function datosGrafico(cv) {
  const g = configGrafico(cv); if (!g) return null;
  const labels = g.data.labels || [];
  const series = g.data.datasets.filter((d) => Array.isArray(d.data) && d.data.every((v) => v == null || typeof v !== 'object'));
  if (!labels.length || !series.length) return null;
  return { titulo: g.titulo, cols: ['', ...series.map((d, i) => d.label || (series.length > 1 ? `Serie ${i + 1}` : 'Cantidad'))], filas: labels.map((l, j) => [Array.isArray(l) ? l.join(' ') : l, ...series.map((d) => d.data[j] ?? '')]) };
}

/** Hoja "Calendario" del Panel: fechas en columnas y horarios en filas, como en la pantalla. */
function hojaCalendario(wb, rep) {
  const cal = rep.calendario, n = cal.dias.length;
  const ws = wb.addWorksheet('Calendario', { views: [{ state: 'frozen', xSplit: 1, ySplit: 4, showGridLines: false }],
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .3, right: .3, top: .4, bottom: .4, header: .2, footer: .2 } } });
  const borde = { style: 'thin', color: { argb: 'FFCBD5E1' } }, bordes = { top: borde, left: borde, bottom: borde, right: borde };
  const relleno = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
  ws.mergeCells(1, 1, 1, n + 1);
  Object.assign(ws.getCell(1, 1), { value: rep.titulo, font: { bold: true, size: 16, color: { argb: 'FFFFFFFF' } }, fill: relleno(`FF${AZUL}`), alignment: { vertical: 'middle', indent: 1 } });
  ws.getRow(1).height = 30;
  ws.mergeCells(2, 1, 2, n + 1);
  ws.getCell(2, 1).value = { richText: [{ text: `${rep.subtitulo || ''} · Generado ${ahoraTxt()}     `, font: { italic: true, color: { argb: 'FF475569' } } },
    ...cal.leyenda.flatMap(([c, col]) => [{ text: '■ ', font: { size: 13, color: { argb: `FF${col}` } } }, { text: `${c}   `, font: { bold: true, color: { argb: 'FF334155' } } }]),
    { text: "   CS = carga suelta · CT = contenerizada · ✍ = ingresada a mano · ✱ = modificada en el Panel", font: { color: { argb: 'FF64748B' }, size: 9 } }] };
  ws.getRow(2).height = 22;
  // Encabezado: Horario + una columna por día
  const h = ws.getRow(4); h.height = 36;
  Object.assign(h.getCell(1), { value: 'Horario', font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: relleno(`FF${AZUL}`), alignment: { horizontal: 'center', vertical: 'middle' }, border: bordes });
  cal.dias.forEach((d, i) => Object.assign(h.getCell(i + 2), {
    value: { richText: [{ text: `${d.dia}\n`, font: { bold: true, size: 9, color: { argb: 'FFBAE6FD' } } }, { text: `${d.fecha}  ·  ${d.ord} ord.`, font: { bold: true, size: 11, color: { argb: 'FFFFFFFF' } } }] },
    fill: relleno(d.hoy ? 'FF2563EB' : `FF${AZUL}`), alignment: { horizontal: 'center', vertical: 'middle', wrapText: true }, border: bordes }));
  ws.getColumn(1).width = 11; for (let i = 0; i < n; i++) ws.getColumn(i + 2).width = n > 16 ? 24 : 30;
  // Filas por horario: cada orden ocupa su propia celda pintada con el color de su cliente (como las tarjetas del Panel);
  // si en un horario hay varias órdenes el mismo día, ese horario usa varias filas.
  const blanco = { style: 'medium', color: { argb: 'FFFFFFFF' } }, sep = { style: 'thin', color: { argb: 'FFCBD5E1' } };
  let fila = 5;
  cal.horas.forEach((hr) => {
    const m = Math.max(1, ...cal.dias.map((d) => (cal.celdas[`${d.iso}|${hr}`] || []).length));
    if (m > 1) ws.mergeCells(fila, 1, fila + m - 1, 1);
    Object.assign(ws.getCell(fila, 1), { value: hr, font: { bold: true, size: 12, color: { argb: `FF${AZUL}` } }, fill: relleno('FFE2E8F0'), alignment: { horizontal: 'center', vertical: 'middle' }, border: bordes });
    for (let k = 0; k < m; k++) {
      const row = ws.getRow(fila + k);
      const lleno = cal.dias.some((d) => (cal.celdas[`${d.iso}|${hr}`] || [])[k]);
      row.height = lleno ? 66 : 24;
      cal.dias.forEach((d, i) => {
        const o = (cal.celdas[`${d.iso}|${hr}`] || [])[k], c = row.getCell(i + 2);
        // bordes de la celda del día: línea gris arriba solo en la primera fila del horario y abajo en la última
        c.border = { left: sep, right: sep, top: k === 0 ? sep : undefined, bottom: k === m - 1 ? sep : undefined };
        if (d.hoy) c.fill = relleno('FFEFF6FF');
        if (!o) return;
        const col = o.cancelado ? '6B7280' : o.color, tach = !!o.cancelado, bl = { argb: 'FFFFFFFF' };
        c.fill = relleno(`FF${col}`);
        c.border = { top: blanco, bottom: blanco, left: { style: 'medium', color: bl }, right: { style: 'medium', color: bl } };
        c.alignment = { vertical: 'top', wrapText: true, indent: 1 };
        c.value = { richText: [
          ...(o.cancelado ? [{ text: 'CANCELADO\n', font: { bold: true, size: 8, color: { argb: 'FFFDE68A' } } }] : []),
          { text: `${o.orden}${o.manual ? ' ✍' : ''}${o.ajustado ? ' ✱' : ''}`, font: { bold: true, size: 12, color: bl, strike: tach } },
          ...(o.parte ? [{ text: `   ${o.parte}`, font: { bold: true, size: 9, color: { argb: 'FFF1F5F9' } } }] : []),
          { text: `\n${o.cliente}`, font: { bold: true, size: 9, color: bl, strike: tach } },
          { text: `\n${o.detalle}`, font: { size: 9, color: bl, strike: tach } },
          ...(o.transp ? [{ text: `\n🚚 ${o.transp}`, font: { bold: true, size: 9, color: bl, strike: tach } }] : []),
        ] };
      });
    }
    fila += m;
  });
  // Totales por día
  cal.totales.forEach(([t, vals], k) => {
    const row = ws.getRow(fila + k); row.height = 22;
    Object.assign(row.getCell(1), { value: t, font: { bold: true, size: 9, color: { argb: 'FFFFFFFF' } }, fill: relleno(`FF${CIAN}`), alignment: { vertical: 'middle', indent: 1 }, border: bordes });
    vals.forEach((v, i) => Object.assign(row.getCell(i + 2), { value: v, font: { bold: true, color: { argb: `FF${AZUL}` } }, fill: relleno('FFE0F2FE'), alignment: { horizontal: 'center', vertical: 'middle' }, border: bordes }));
  });
  return ws;
}

/** Calendario del Panel en bloques para PowerPoint y PDF: semanas de hasta 7 días (columnas) y, por cada horario,
    tantas filas como órdenes tenga ese horario el día más cargado (una orden por celda, como en el Excel). */
function bloquesCalendario(cal, porBloque = 7) {
  const out = [];
  for (let i = 0; i < cal.dias.length; i += porBloque) {
    const dias = cal.dias.slice(i, i + porBloque), idx = dias.map((_, k) => i + k);
    const horas = cal.horas.map((hr) => {
      const m = Math.max(1, ...dias.map((d) => (cal.celdas[`${d.iso}|${hr}`] || []).length));
      return { hr, filas: Array.from({ length: m }, (_, k) => dias.map((d) => (cal.celdas[`${d.iso}|${hr}`] || [])[k] || null)) };
    }).filter((h) => h.filas.some((f) => f.some(Boolean)) || cal.horas.length <= 12);
    out.push({ dias, horas, totales: cal.totales.map(([t, v]) => [t, idx.map((j) => v[j])]) });
  }
  return out;
}
const textoOrden = (o) => [`${o.cancelado ? 'CANCELADO · ' : ''}${o.orden}${o.parte ? `  (${o.parte})` : ''}${o.manual ? ' ✍' : ''}${o.ajustado ? ' *' : ''}`, o.cliente, o.detalle, o.transp ? `> ${o.transp}` : ''].filter(Boolean);
const rgb = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];

/* ------------------------------ Excel ------------------------------ */
/** Un número que llegó como texto ("1676", de una respuesta nueva del Forms o de una orden manual) se escribe como número,
    para que Excel no lo marque como "número almacenado como texto" ni lo alinee distinto. Los que empiezan con 0 se dejan. */
const numero = (v) => (typeof v === 'string' && /^[1-9]\d{0,9}$/.test(v.trim()) ? +v.trim() : v);
export async function excel(rep) {
  const wb = new window.ExcelJS.Workbook(); wb.creator = 'Solicitudes TP · Pacífico';
  if (rep.calendario) hojaCalendario(wb, rep); // el Panel abre con el calendario horizontal
  const ws = wb.addWorksheet(rep.calendario ? 'Detalle' : 'Reporte', { views: [{ state: 'frozen', ySplit: 5 }] });
  ws.mergeCells(1, 1, 1, rep.tabla.cols.length);
  ws.getCell(1, 1).value = rep.titulo; ws.getCell(1, 1).font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  ws.getCell(1, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${AZUL}` } }; ws.getRow(1).height = 28;
  ws.getCell(2, 1).value = `${rep.subtitulo || ''} · Generado ${ahoraTxt()}`; ws.getCell(2, 1).font = { italic: true, color: { argb: 'FF475569' } };
  ws.getCell(3, 1).value = (rep.kpis || []).map(([k, v]) => `${k}: ${v}`).join('   ·   '); ws.getCell(3, 1).font = { bold: true, color: { argb: `FF${CIAN}` } };
  const hr = ws.getRow(5); rep.tabla.cols.forEach((c, i) => { const cell = hr.getCell(i + 1); cell.value = c;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${CIAN}` } }; cell.alignment = { vertical: 'middle', wrapText: true }; });
  rep.tabla.filas.forEach((f, j) => { const r = ws.getRow(6 + j); f.forEach((v, i) => { r.getCell(i + 1).value = numero(v); });
    if (j % 2) r.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; }); });
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: rep.tabla.cols.length } };
  rep.tabla.cols.forEach((c, i) => { const largo = Math.max(String(c).length, ...rep.tabla.filas.slice(0, 200).map((f) => String(f[i] ?? '').length)); ws.getColumn(i + 1).width = Math.min(45, Math.max(10, largo + 2)); });
  if (rep.graficos?.length) {
    // Un gráfico debajo de otro, grande y nítido (alta resolución), con sus datos al lado
    const wg = wb.addWorksheet('Gráficos', { views: [{ showGridLines: false }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    wg.getColumn(1).width = 2; for (let c = 2; c <= 14; c++) wg.getColumn(c).width = 12; wg.getColumn(16).width = 26; wg.getColumn(17).width = 14; wg.getColumn(18).width = 14;
    let fila = 1;
    for (const cv of rep.graficos) {
      const url = await imagenAlta(cv);
      const id = wb.addImage({ base64: url, extension: 'png' });
      wg.addImage(id, { tl: { col: 1, row: fila }, ext: { width: 1080, height: 600 } });
      const dt = datosGrafico(cv);
      if (dt) {
        dt.cols.forEach((c, i) => Object.assign(wg.getCell(fila + 1, 16 + i), { value: c || 'Detalle', font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${AZUL}` } }, alignment: { horizontal: 'center' } }));
        dt.filas.forEach((f, j) => f.forEach((v, i) => { const cell = wg.getCell(fila + 2 + j, 16 + i); cell.value = v; if (i) cell.alignment = { horizontal: 'center' };
          if (j % 2) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; }));
      }
      fila += Math.max(33, (dt?.filas.length || 0) + 4);
    }
  }
  const buf = await wb.xlsx.writeBuffer();
  return { blob: new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombre: nombreArchivo(rep, 'xlsx') };
}

/* ------------------------------ PowerPoint ------------------------------ */
export async function ppt(rep) {
  const p = new window.PptxGenJS(); p.layout = 'LAYOUT_WIDE'; p.title = rep.titulo;
  const port = p.addSlide(); port.background = { color: AZUL };
  port.addImage({ path: 'img/icono-192.png', x: 0.6, y: 0.5, w: 1.3, h: 1.3 });
  port.addText(rep.titulo, { x: 0.6, y: 2.4, w: 12, h: 1.2, fontSize: 40, bold: true, color: 'FFFFFF', fontFace: 'Segoe UI' });
  port.addText(`${rep.subtitulo || ''}\nGenerado ${ahoraTxt()}`, { x: 0.6, y: 3.7, w: 12, h: 1, fontSize: 18, color: '7DD3FC', fontFace: 'Segoe UI' });
  if (rep.kpis?.length) {
    const s = p.addSlide(); s.addText('Indicadores', { x: 0.5, y: 0.3, w: 12, h: 0.7, fontSize: 28, bold: true, color: AZUL });
    rep.kpis.forEach(([k, v], i) => { const x = 0.5 + (i % 4) * 3.15, y = 1.4 + Math.floor(i / 4) * 2.3;
      s.addShape(p.ShapeType.roundRect, { x, y, w: 2.95, h: 2, fill: { color: 'EFF6FF' }, line: { color: 'BFDBFE' }, rectRadius: 0.15 });
      s.addText(String(v), { x, y: y + 0.25, w: 2.95, h: 0.9, fontSize: 30, bold: true, color: CIAN, align: 'center' });
      s.addText(k, { x, y: y + 1.15, w: 2.95, h: 0.6, fontSize: 13, color: '334155', align: 'center' }); });
  }
  if (rep.calendario) {
    // Calendario: una diapositiva por semana (fechas en columnas, horarios en filas); si no entra, continúa en otra
    const MAX = 11; // filas de órdenes por diapositiva
    bloquesCalendario(rep.calendario).forEach((b) => {
      const ancho = 12.5, wH = 0.85, wD = (ancho - wH) / b.dias.length;
      const pags = []; let act = [], n = 0;
      b.horas.forEach((h) => { if (n && n + h.filas.length > MAX) { pags.push(act); act = []; n = 0; } act.push(h); n += h.filas.length; });
      pags.push(act);
      pags.forEach((hs, pi) => {
        const sl = p.addSlide();
        sl.addText(`${rep.titulo} · ${b.dias[0].fecha} al ${b.dias[b.dias.length - 1].fecha}${pags.length > 1 ? ` (${pi + 1}/${pags.length})` : ''}`, { x: 0.4, y: 0.15, w: 12.5, h: 0.5, fontSize: 18, bold: true, color: AZUL });
        sl.addText(rep.calendario.leyenda.flatMap(([c, col]) => [{ text: '■ ', options: { color: col, fontSize: 11 } }, { text: `${c}   `, options: { color: '334155', fontSize: 8, bold: true } }]), { x: 0.4, y: 0.62, w: 12.5, h: 0.3 });
        const cab = [{ text: 'Horario', options: { bold: true, color: 'FFFFFF', fill: { color: AZUL }, align: 'center', valign: 'middle' } },
          ...b.dias.map((d) => ({ text: [{ text: d.dia, options: { fontSize: 7, color: 'BAE6FD', breakLine: true } }, { text: `${d.fecha} · ${d.ord} ord.`, options: { fontSize: 9, bold: true, color: 'FFFFFF' } }],
            options: { fill: { color: d.hoy ? '2563EB' : AZUL }, align: 'center', valign: 'middle' } }))];
        const filas = [cab];
        hs.forEach((h) => h.filas.forEach((f, k) => {
          const row = k === 0 ? [{ text: h.hr, options: { rowspan: h.filas.length, bold: true, color: AZUL, fill: { color: 'E2E8F0' }, align: 'center', valign: 'middle', fontSize: 10 } }] : [];
          f.forEach((o, i) => row.push(o ? { text: textoOrden(o).map((t, j, l) => ({ text: t, options: { bold: j < 2, fontSize: j === 0 ? 9 : 7, color: 'FFFFFF', breakLine: j < l.length - 1 } })),
            options: { fill: { color: o.cancelado ? '6B7280' : o.color }, valign: 'top', margin: 0.04 } } : { text: '', options: { fill: { color: b.dias[i].hoy ? 'EFF6FF' : 'FFFFFF' } } }));
          filas.push(row);
        }));
        if (pi === pags.length - 1) b.totales.forEach(([t, v]) => filas.push([{ text: t, options: { bold: true, fontSize: 8, color: 'FFFFFF', fill: { color: CIAN } } },
          ...v.map((x) => ({ text: String(x), options: { bold: true, fontSize: 8, color: AZUL, fill: { color: 'E0F2FE' }, align: 'center' } }))]));
        sl.addTable(filas, { x: 0.4, y: 0.98, w: ancho, colW: [wH, ...b.dias.map(() => wD)], fontSize: 8, border: { type: 'solid', color: 'FFFFFF', pt: 1.5 }, autoPage: false, rowH: 0.2 });
      });
    });
  }
  const imgs = []; for (const cv of rep.graficos || []) imgs.push(await imagenAlta(cv));
  (rep.graficos || []).forEach((cv, gi) => { const s = p.addSlide();
    s.addText(cv.dataset.titulo || 'Gráfico', { x: 0.5, y: 0.3, w: 12, h: 0.7, fontSize: 24, bold: true, color: AZUL });
    s.addImage({ data: imgs[gi], x: 1.2, y: 1.2, w: 10.9, h: 5.9, sizing: { type: 'contain', w: 10.9, h: 5.9 } }); });
  const filas = rep.tabla.filas; const porPag = 14;
  for (let i = 0; i < Math.min(filas.length, 140); i += porPag) {
    const s = p.addSlide(); s.addText(`Detalle ${i + 1}–${Math.min(i + porPag, filas.length)} de ${filas.length}`, { x: 0.5, y: 0.25, w: 12, h: 0.6, fontSize: 20, bold: true, color: AZUL });
    s.addTable([rep.tabla.cols.map((c) => ({ text: c, options: { bold: true, color: 'FFFFFF', fill: { color: CIAN } } })), ...filas.slice(i, i + porPag).map((f) => f.map((v) => String(v ?? '')))],
      { x: 0.4, y: 0.95, w: 12.5, fontSize: 9, border: { type: 'solid', color: 'E2E8F0', pt: 0.5 }, autoPage: false });
  }
  const blob = await p.write({ outputType: 'blob' });
  return { blob, nombre: nombreArchivo(rep, 'pptx') };
}

/* ------------------------------ PDF ------------------------------ */
export async function pdf(rep) {
  const { jsPDF } = window.jspdf; const d = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const W = d.internal.pageSize.getWidth();
  d.setFillColor(11, 31, 75); d.rect(0, 0, W, 70, 'F');
  d.setTextColor(255, 255, 255); d.setFontSize(20); d.text(rep.titulo, 30, 38);
  d.setFontSize(10); d.setTextColor(125, 211, 252); d.text(`${rep.subtitulo || ''} · Generado ${ahoraTxt()}`, 30, 56);
  let y = 95;
  if (rep.kpis?.length) { d.setTextColor(2, 132, 199); d.setFontSize(10); d.text(rep.kpis.map(([k, v]) => `${k}: ${v}`).join('    ·    '), 30, y, { maxWidth: W - 60 }); y += 22; }
  if (rep.calendario) {
    // Calendario por semanas: fechas en columnas, horarios en filas, cada orden en su celda con el color del cliente
    const ley = rep.calendario.leyenda; let x = 30;
    d.setFontSize(8); ley.forEach(([c, col]) => { d.setFillColor(...rgb(col)); d.rect(x, y - 7, 8, 8, 'F'); d.setTextColor(51, 65, 85); d.text(c, x + 11, y); x += d.getTextWidth(c) + 26; });
    y += 10;
    bloquesCalendario(rep.calendario).forEach((b, bi) => {
      if (bi) { d.addPage(); y = 30; }
      const cuerpo = [], meta = [];
      b.horas.forEach((h) => h.filas.forEach((f, k) => {
        const row = k === 0 ? [{ content: h.hr, rowSpan: h.filas.length, styles: { fontStyle: 'bold', textColor: [11, 31, 75], fillColor: [226, 232, 240], halign: 'center', valign: 'middle', fontSize: 9 } }] : [];
        f.forEach((o) => row.push(o ? textoOrden(o).join('\n') : ''));
        cuerpo.push(row); meta.push({ f, k });
      }));
      b.totales.forEach(([t, v]) => { cuerpo.push([{ content: t, styles: { fontStyle: 'bold', fillColor: [2, 132, 199], textColor: 255, fontSize: 7 } }, ...v.map((z) => ({ content: String(z), styles: { fontStyle: 'bold', halign: 'center', fillColor: [224, 242, 254], textColor: [11, 31, 75] } }))]); meta.push(null); });
      d.autoTable({ startY: y, margin: { left: 30, right: 30 }, theme: 'grid', rowPageBreak: 'avoid',
        head: [['Horario', ...b.dias.map((x2) => `${x2.dia}\n${x2.fecha} · ${x2.ord} ord.`)]], body: cuerpo,
        styles: { fontSize: 6.8, cellPadding: 3, lineColor: [255, 255, 255], lineWidth: 1.2, valign: 'top', overflow: 'linebreak' },
        headStyles: { fillColor: [11, 31, 75], halign: 'center', valign: 'middle', fontSize: 8 },
        columnStyles: { 0: { cellWidth: 48 } },
        didParseCell: (c) => {
          if (c.section === 'head' && c.column.index > 0 && b.dias[c.column.index - 1].hoy) c.cell.styles.fillColor = [37, 99, 235];
          if (c.section !== 'body') return;
          const m = meta[c.row.index]; if (!m) return;
          if (c.column.index === 0) return; // horario (combinado en varias filas)
          const o = m.f[c.column.index - 1];
          if (o) { c.cell.styles.fillColor = o.cancelado ? [107, 114, 128] : rgb(o.color); c.cell.styles.textColor = 255; c.cell.styles.fontStyle = 'bold'; }
          else c.cell.styles.fillColor = b.dias[c.column.index - 1].hoy ? [239, 246, 255] : [248, 250, 252];
        } });
      y = d.lastAutoTable.finalY + 20;
    });
    d.addPage(); y = 30;
  }
  const gi = []; for (const cv of (rep.graficos || []).slice(0, 4)) gi.push(await imagenAlta(cv, 1600, 880));
  gi.forEach((img, i) => { const w = (W - 75) / 2, h = w * 0.55, x = 30 + (i % 2) * (w + 15);
    if (i && i % 2 === 0) y += h + 15; d.addImage(img, 'PNG', x, y, w, h); });
  if (rep.graficos?.length) y += ((W - 75) / 2) * 0.55 + 20;
  d.autoTable({ startY: y, head: [rep.tabla.cols], body: rep.tabla.filas.map((f) => f.map((v) => String(v ?? ''))), styles: { fontSize: 7.5, cellPadding: 3 },
    headStyles: { fillColor: [2, 132, 199] }, alternateRowStyles: { fillColor: [241, 245, 249] }, margin: { left: 30, right: 30 } });
  return { blob: d.output('blob'), nombre: nombreArchivo(rep, 'pdf') };
}

/* ------------------------------ HTML ------------------------------
   Reporte autónomo con el mismo aspecto de la app (como en Control Sal): selector de tema claro/oscuro,
   gráficos interactivos (Chart.js incluido en el archivo, funciona sin internet), tabla con búsqueda,
   filtros por columna y orden por encabezado, y la vista de la ventana cuando aplica (calendario del Panel,
   detalle de la solicitud). */
const recursos = {};
async function recurso(url) {
  if (!recursos[url]) recursos[url] = fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
  return recursos[url];
}
/** Configuración serializable de un gráfico en pantalla (sin funciones ni degradados). */
function configGrafico(cv) {
  const ch = window.Chart?.getChart?.(cv);
  if (!ch) return null;
  const limpio = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'function' ? undefined : v && typeof v === 'object' && !Array.isArray(v) && v.constructor && /Gradient|Pattern/.test(v.constructor.name) ? '#38bdf8' : v)));
  try {
    const data = limpio(ch.config.data);
    data.datasets.forEach((d) => { ['backgroundColor', 'borderColor'].forEach((k) => { if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) d[k] = '#38bdf8'; }); });
    return { titulo: cv.dataset.titulo || '', type: ch.config.type, data, options: limpio(ch.config.options || {}) };
  } catch { return null; }
}
const SCRIPT_REP = String.raw`(function(){
var R=document.documentElement;
function tema(t){if(t==='claro')R.setAttribute('data-tema','claro');else R.removeAttribute('data-tema');var b=document.getElementById('bTema');if(b)b.innerHTML=t==='claro'?'🌙 Modo oscuro':'☀️ Modo claro';try{localStorage.setItem('pst_tema_rep',t)}catch(e){}pintar()}
var css=function(v){return getComputedStyle(R).getPropertyValue(v).trim()};
var charts=[];
function pintar(){if(!window.Chart)return;charts.forEach(function(c){c.destroy()});charts=[];
 Chart.defaults.color=css('--txt2')||'#9fb0d6';Chart.defaults.borderColor=css('--linea')||'rgba(148,163,184,.14)';Chart.defaults.font.family='Inter, system-ui, sans-serif';
 (window.__GRAFICOS||[]).forEach(function(g,i){var cv=document.getElementById('rg'+i);if(!cv)return;var o=g.options||{};o.responsive=true;o.maintainAspectRatio=false;o.animation={duration:600};
  charts.push(new Chart(cv,{type:g.type,data:JSON.parse(JSON.stringify(g.data)),options:o}))})}
document.getElementById('bTema').addEventListener('click',function(){tema(R.getAttribute('data-tema')==='claro'?'oscuro':'claro')});
var t0='oscuro';try{t0=localStorage.getItem('pst_tema_rep')||document.body.getAttribute('data-t0')}catch(e){t0=document.body.getAttribute('data-t0')}
tema(t0);
// Tablas: búsqueda, filtros por columna y orden por encabezado
function num(t){var s=t.replace(/[^0-9,.\-]/g,'');if(!/\d/.test(s))return null;var n=parseFloat(s.replace(/,/g,''));return isNaN(n)?null:n}
function fecha(t){var m=t.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/);return m?(+m[3])*1e8+(+m[2])*1e6+(+m[1])*1e4+(m[4]?(+m[4])*100+(+m[5]):0):null}
var esNum=/^[\s\d.,\-%]+$/;
document.querySelectorAll('.rep-tabla table').forEach(function(t){
 var tb=t.tBodies[0],head=t.tHead&&t.tHead.rows[0];if(!tb||!head)return;var filas=[].slice.call(tb.rows),ncol=head.cells.length,fv=[];
 var bar=document.createElement('div');bar.className='rf-bar';bar.innerHTML='<input type="search" placeholder="🔎 Buscar en la tabla…"><button type="button">Filtros por columna</button><span class="rf-n"></span>';
 t.parentNode.parentNode.insertBefore(bar,t.parentNode);
 var q=bar.querySelector('input'),btn=bar.querySelector('button'),cnt=bar.querySelector('.rf-n');
 var fr=document.createElement('tr');fr.className='rf-fil';fr.hidden=true;
 for(var i=0;i<ncol;i++){var th=document.createElement('th'),inp=document.createElement('input');inp.placeholder='Filtrar';inp.setAttribute('data-c',i);th.appendChild(inp);fr.appendChild(th);fv.push('')}
 t.tHead.appendChild(fr);
 function txt(r,i){var c=r.cells[i];return c?c.textContent.trim():''}
 function aplicar(){var s=q.value.trim().toLowerCase(),v=0;filas.forEach(function(r){var ok=!s||r.textContent.toLowerCase().indexOf(s)>=0;for(var i=0;ok&&i<ncol;i++){if(fv[i]&&txt(r,i).toLowerCase().indexOf(fv[i])<0)ok=false}r.style.display=ok?'':'none';if(ok)v++});cnt.textContent=v+' de '+filas.length+' filas'}
 q.addEventListener('input',aplicar);
 fr.addEventListener('input',function(e){var c=e.target.getAttribute('data-c');if(c==null)return;fv[c]=e.target.value.trim().toLowerCase();aplicar()});
 btn.addEventListener('click',function(){fr.hidden=!fr.hidden;btn.className=fr.hidden?'':'on';if(fr.hidden){for(var i=0;i<ncol;i++)fv[i]='';fr.querySelectorAll('input').forEach(function(x){x.value=''});aplicar()}});
 [].forEach.call(head.cells,function(th,i){var dir=0;th.style.cursor='pointer';th.title='Ordenar';th.addEventListener('click',function(){dir=dir===1?-1:1;[].forEach.call(head.cells,function(o){o.removeAttribute('data-ord')});th.setAttribute('data-ord',dir>0?'▲':'▼');
  filas.sort(function(a,b){var x=txt(a,i),y=txt(b,i),fx=fecha(x),fy=fecha(y);if(fx!=null&&fy!=null)return(fx-fy)*dir;var nx=num(x),ny=num(y);if(nx!=null&&ny!=null&&esNum.test(x)&&esNum.test(y))return(nx-ny)*dir;return x.localeCompare(y,'es',{numeric:true})*dir});
  filas.forEach(function(r){tb.appendChild(r)})})});
 aplicar()});
})();`;

export async function html(rep) {
  const [cssApp, chartJs] = await Promise.all([recurso('css/app.css'), recurso('vendor/chart.umd.js')]);
  const graf = (rep.graficos || []).map(configGrafico).filter(Boolean);
  const kp = (rep.kpis || []).map(([k, v]) => `<div class="kpi"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('');
  const iEst = rep.tabla.cols.indexOf('Estado');
  const tb = `<div class="rep-tabla"><div class="tabla"><table><thead><tr>${rep.tabla.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rep.tabla.filas.map((f) => `<tr>${f.map((v, i) => `<td>${i === iEst && v ? pill(String(v)) : esc(v ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  const tema0 = document.documentElement.dataset.tema === 'claro' ? 'claro' : 'oscuro';
  const doc = `<!DOCTYPE html><html lang="es"${tema0 === 'claro' ? ' data-tema="claro"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(rep.titulo)}</title>
<style>${cssApp}
*,*::before,*::after{animation:none!important}
body{padding:0}.rep-doc{max-width:1500px;margin:0 auto;padding:22px 24px 30px}
.rep-h{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:18px;padding:18px 22px;border-radius:18px;background:linear-gradient(120deg,#0b1f4b,#0369a1 60%,#4f46e5);color:#fff;box-shadow:var(--sombra)}
.rep-h h1{margin:0;font-size:24px}.rep-h small{display:block;margin-top:4px;opacity:.85}
#bTema{margin-left:auto;font:inherit;font-size:13.5px;font-weight:700;color:#fff;cursor:pointer;border:0;padding:9px 16px;border-radius:999px;background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 1px rgba(255,255,255,.4)}
#bTema:hover{background:rgba(255,255,255,.3)}
.rep-sec{margin:18px 0}.rep-sec>h2{font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:var(--acc);margin:0 0 10px}
.rep-graf{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:14px}.rep-graf .g h3{margin:0 0 8px;font-size:14px}
.rep-tabla .tabla{max-height:75vh}
.rf-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 8px}
.rf-bar input{flex:1 1 220px;min-width:0;padding:9px 12px;border-radius:10px;border:1px solid var(--linea);background:var(--card);color:var(--txt);font:inherit;font-size:13px}
.rf-bar button{font:inherit;font-size:12.5px;font-weight:700;padding:8px 12px;border-radius:10px;border:1px solid var(--linea);background:var(--card2);color:var(--txt);cursor:pointer}
.rf-bar button.on{background:rgba(56,189,248,.16);color:var(--acc);border-color:var(--acc)}.rf-n{color:var(--txt2);font-size:12px;margin-left:auto}
.rf-fil input{width:100%;min-width:70px;padding:5px 8px;font:inherit;font-size:12px;border:1px solid var(--linea);border-radius:7px;background:var(--card);color:var(--txt)}
th[data-ord]::after{content:' ' attr(data-ord);font-size:10px}
.rep-vista .decision,.rep-vista .btn,.rep-vista .volver,.rep-vista [data-exp],.rep-vista .ord-ed{display:none!important}
.rep-vista .ord{cursor:default}
.rep-vista .pnl-tabla{max-height:none}
.rep-f{margin-top:22px;color:var(--txt2);font-size:12px;text-align:center}
.kpi b{overflow-wrap:anywhere}.kpis.chico .kpi b{font-size:20px}
@media(max-width:700px){.rep-doc{padding:12px}.rep-graf{grid-template-columns:1fr}.kpis{grid-template-columns:repeat(2,1fr)}}
@media print{#bTema,.rf-bar,.rf-fil{display:none!important}}
</style></head><body data-t0="${tema0}"><div class="rep-doc">
<header class="rep-h"><div><h1>${esc(rep.titulo)}</h1><small>${esc(rep.subtitulo || '')} · Generado ${esc(ahoraTxt())} · Pacífico Transportation S.A.C.</small></div><button id="bTema" type="button">☀️ Modo claro</button></header>
${kp ? `<div class="kpis chico">${kp}</div>` : ''}
${rep.vista ? `<section class="rep-sec rep-vista">${rep.vista}</section>` : ''}
${graf.length ? `<section class="rep-sec"><h2>Gráficos</h2><div class="rep-graf">${graf.map((g, i) => `<div class="g"><h3>${esc(g.titulo)}</h3><div class="gc"><canvas id="rg${i}"></canvas></div></div>`).join('')}</div></section>` : ''}
<section class="rep-sec"><h2>Detalle</h2>${tb}</section>
<div class="rep-f">Solicitudes de Transporte · Pacífico Transportation S.A.C. — reporte de solo lectura</div></div>
<script>${chartJs.replace(/<\/script/gi, '<\\/script')}</script>
<script>window.__GRAFICOS=${JSON.stringify(graf).replace(/</g, '\\u003c')};</script>
<script>${SCRIPT_REP}</script></body></html>`;
  return { blob: new Blob([doc], { type: 'text/html;charset=utf-8' }), nombre: nombreArchivo(rep, 'html') };
}

const FORMATOS = { excel, ppt, pdf, html };
const textoResumen = (rep) => `*${rep.titulo}*\n${rep.subtitulo || ''}\n\n${(rep.kpis || []).map(([k, v]) => `• ${k}: ${v}`).join('\n')}\n\nGenerado ${ahoraTxt()} · Solicitudes TP`;

/* ------------------------------ WhatsApp ------------------------------
   Igual que en Kipu:
   · App Android (APK): el plugin "Compartir" pasa el archivo real (también Excel y PowerPoint) y abre WhatsApp en la lista
     de contactos; el mensaje queda copiado para pegarlo (WhatsApp descarta los documentos si llegan con texto).
   · Celular con navegador que permite compartir archivos: hoja de compartir del sistema.
   · PC (Windows): el compartir de Windows no deja pasar Excel ni PowerPoint, así que el archivo se ARRASTRA al chat
     de WhatsApp desde la ventana de la app (o se descarga), y WhatsApp se abre con el mensaje. */
const pc = () => !esNativa() && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const copiar = async (t) => { try { return await Promise.race([navigator.clipboard.writeText(t).then(() => true), new Promise((ok) => setTimeout(() => ok(false), 1200))]); } catch { return false; } };
const abrirWa = (texto) => { if (pc()) location.href = `whatsapp://send?text=${encodeURIComponent(texto)}`; else window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank'); };

/* Compartir del sistema (Windows / teléfono). navigator.share exige el gesto del usuario "fresco": se llama primero,
   sin esperar nada antes (copiar al portapapeles antes lo invalidaba y el botón no hacía nada). */
async function compartirSistema(f, rep, texto) {
  let p;
  // Como en Control Sal: el archivo va con el mensaje del resumen; si WhatsApp no lo toma, también queda copiado
  try { p = navigator.share({ files: [f], title: rep.titulo, text: texto }); } catch (e) { p = Promise.reject(e); }
  if (pc()) toast('Elige WhatsApp y el contacto: el archivo va con el mensaje del resumen.');
  copiar(texto);
  try { await p; } catch (e) {
    if (e?.name === 'AbortError') return; // cerró la ventana sin elegir
    toast(`El sistema no permitió compartir este archivo (${e?.message || e}). Usa "Descargar" y adjúntalo en el chat.`, true);
  }
}

/* Ayudante de Windows: el número de versión va en el protocolo (debe coincidir con VER de ayudante/generar-instalador.py) */
const AYUDANTE = 'solicitudestp-copiar2';
/** Llama al ayudante y espera hasta 8 s a que Windows lo abra (la ventana pierde el foco). true = respondió. */
function abrirAyudante(url) {
  return new Promise((ok) => {
    let listo = false;
    const fin = (v) => { if (listo) return; listo = true; removeEventListener('blur', si); document.removeEventListener('visibilitychange', vis); clearTimeout(t); ok(v); };
    const si = () => fin(true), vis = () => { if (document.hidden) fin(true); };
    addEventListener('blur', si); document.addEventListener('visibilitychange', vis);
    const t = setTimeout(() => fin(false), 8000);
    location.href = url;
  });
}

async function whatsapp(rep, formato, m) {
  const texto = textoResumen(rep);
  if (!formato) { abrirWa(texto); return; }
  const arch = await FORMATOS[formato](rep);
  const P = window.Capacitor?.Plugins;
  if (esNativa() && P?.Filesystem && (P.Compartir || P.Share)) {
    const { uri } = await P.Filesystem.writeFile({ path: archivoSeguro(arch.nombre), data: await aBase64(arch.blob), directory: 'CACHE' });
    if (P.Compartir) {
      toast('Elige el contacto o grupo en WhatsApp y envía. El mensaje quedó copiado: pégalo en el chat si quieres.');
      await P.Compartir.compartir({ archivos: [uri], texto, asunto: rep.titulo, titulo: rep.titulo, app: 'whatsapp', textoAparte: true });
    } else await P.Share.share({ title: rep.titulo, files: [uri], dialogTitle: 'Enviar por WhatsApp' }); // APK anterior
    return;
  }
  // El compartir del navegador rechaza tipos con parámetros ("text/html;charset=utf-8"): se pasa el tipo limpio
  const f = new File([arch.blob], arch.nombre, { type: (arch.blob.type || 'application/octet-stream').split(';')[0].trim() });
  // PDF y HTML se comparten directo (hoja de compartir del sistema → WhatsApp → contacto), también en Windows.
  // Excel y PowerPoint en PC no pasan por el compartir de Windows: para ellos queda el panel con el ayudante.
  const oficina = formato === 'excel' || formato === 'ppt';
  let puede = false; try { puede = (!pc() || !oficina) && !!navigator.canShare?.({ files: [f] }); } catch { /* */ }
  if (puede) { await compartirSistema(f, rep, texto); return; }
  if (!pc()) { // celular cuyo navegador no comparte este tipo de archivo: se descarga y se abre el chat con el mensaje
    descargarBlob(arch.blob, arch.nombre); abrirWa(texto);
    toast('Se descargó el archivo: en el chat toca 📎 › Documento y elígelo de Descargas.'); return;
  }
  // PC (Windows): como en Kipu — copiar y pegar con el ayudante (todo tipo de archivo), arrastrar al chat o compartir de Windows
  const caja = m.querySelector('#waArr');
  const url = URL.createObjectURL(arch.blob);
  const ext = arch.nombre.split('.').pop().toUpperCase();
  caja.hidden = false;
  caja.innerHTML = `<div class="wa-arr-t"><b>${esc(arch.nombre)}</b><span>Elige cómo enviarlo por WhatsApp</span></div>
    <button class="wa-op" data-wa-pegar><em>📋</em><span><b>Copiar y pegar en WhatsApp</b><small>Se abre WhatsApp: haz clic en el chat y el archivo se pega solo junto con el mensaje del resumen. Revisa y presiona Enviar.</small></span></button>
    <div class="wa-arr-f" draggable="true" title="Arrástralo al chat de WhatsApp"><span class="wa-grip" aria-hidden="true"></span><i>${ext === 'XLSX' ? 'XLS' : ext}</i><span class="wa-n"><b>Arrastrar al chat</b><small>Con WhatsApp abierto, arrastra este archivo y suéltalo en el chat; el mensaje ya está copiado (Ctrl + V) · ${(arch.blob.size / 1024).toFixed(0)} KB</small></span></div>
    <div class="wa-arr-b"><button class="btn sec" data-wa-bajar>⬇ Descargar</button></div>
    <div class="wa-res" hidden></div>`;
  const fila = caja.querySelector('.wa-arr-f');
  fila.addEventListener('dragstart', (e) => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('DownloadURL', `${arch.blob.type || 'application/octet-stream'}:${arch.nombre}:${url}`); });
  caja.querySelector('[data-wa-bajar]').onclick = () => descargarBlob(arch.blob, arch.nombre);
  caja.querySelector('[data-wa-pegar]').onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    const res = caja.querySelector('.wa-res');
    try {
      descargarBlob(arch.blob, arch.nombre);
      await new Promise((r) => setTimeout(r, 700));
      res.hidden = false;
      res.innerHTML = `<b>Archivo copiado</b><p>Se abre WhatsApp: haz clic en el chat y el archivo se pega solo con el mensaje del resumen; presiona <b>Enviar</b>. Puedes hacer clic en otros chats para enviárselo también. (Si no se pega, presiona <b>Ctrl + V</b>.)</p>`;
      // ¿Respondió el ayudante? Si está instalado, Windows abre WhatsApp y esta ventana pierde el foco. Si no hay
      // respuesta, falta instalarlo o actualizarlo (cada versión usa su propio protocolo): recién ahí se muestra el aviso.
      const respondio = await abrirAyudante(`${AYUDANTE}:?f=${encodeURIComponent(arch.nombre)}&t=${encodeURIComponent(texto)}`);
      if (respondio) { try { localStorage.setItem('pst_ayudante', AYUDANTE); } catch { /* */ } return; }
      const tenia = (() => { try { return localStorage.getItem('pst_ayudante'); } catch { return null; } })();
      res.insertAdjacentHTML('beforeend', `<div class="wa-inst"><p>${tenia && tenia !== AYUDANTE ? '<b>Hay una versión nueva del ayudante.</b> Instálala para seguir pegando los archivos.' : tenia ? '<b>El ayudante no respondió</b>: puede que se haya desinstalado.' : '<b>Falta instalar el ayudante de Solicitudes TP para Windows</b> (una sola vez).'}
        Descárgalo, ábrelo con doble clic (si Windows avisa, elige <i>Más información › Ejecutar de todas formas</i>) y vuelve a pulsar <b>Copiar y pegar en WhatsApp</b>. La primera vez el navegador preguntará si abre el ayudante: marca <i>Permitir siempre</i>.</p>
        <a class="btn sec" href="ayudante/instalar-ayudante-solicitudes.cmd" download="instalar-ayudante-solicitudes.cmd">⬇ Descargar el ayudante</a></div>`);
      try { localStorage.removeItem('pst_ayudante'); } catch { /* */ }
    } finally { b.disabled = false; }
  };
  await copiar(texto);
  caja.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/** Envía por correo desde la cuenta del usuario (Graph) con el archivo adjunto; si no se puede, abre Outlook redactado. */
async function correo(rep, formato, para) {
  const arch = await FORMATOS[formato](rep);
  const asunto = `${rep.titulo} · ${ahoraTxt()}`;
  const cuerpo = `<p>Estimados,</p><p>Se adjunta el reporte <b>${esc(rep.titulo)}</b>${rep.subtitulo ? ` (${esc(rep.subtitulo)})` : ''}.</p><ul>${(rep.kpis || []).map(([k, v]) => `<li><b>${esc(k)}:</b> ${esc(v)}</li>`).join('')}</ul><p>Saludos.</p>`;
  if (!state.demo) {
    try {
      await G.asegurarPermisoCorreo();
      await G.enviarCorreo({ para: para.split(/[;,]/).map((x) => x.trim()).filter(Boolean), asunto, html: cuerpo, adjuntos: [{ nombre: arch.nombre, tipo: arch.blob.type, base64: await aBase64(arch.blob) }] });
      toast('Correo enviado ✓'); return;
    } catch (e) { toast(`${e.message}`, true); }
  }
  descargarBlob(arch.blob, arch.nombre);
  G.abrirCorreo(`mailto:${encodeURIComponent(para)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(textoResumen(rep).replace(/\*/g, ''))}`);
  toast(state.demo ? 'Modo demostración: se descargó el archivo para adjuntarlo' : 'Se descargó el archivo para adjuntarlo');
}

const BTN = [['excel', '📊', 'Excel'], ['ppt', '📽️', 'PowerPoint'], ['pdf', '📄', 'PDF'], ['html', '🌐', 'HTML']];
/** Menú de exportar / compartir para cualquier reporte. */
export async function menu(rep) {
  if (document.body.classList.contains('sin-exportar')) { toast('No tienes permiso para exportar ni compartir.', true); return; }
  recurso('css/app.css'); recurso('vendor/chart.umd.js'); // precarga: el HTML se arma al instante al compartir
  await modal({
    titulo: `Exportar y compartir · ${rep.titulo}`, ok: null, cancelar: 'Cerrar', ancho: true,
    cuerpo: `<div class="exp">
      <h4>Descargar</h4><div class="exp-grid">${BTN.map(([f, i, t]) => `<button class="exp-b" data-dl="${f}"><span>${i}</span>${t}</button>`).join('')}</div>
      <h4>Enviar por WhatsApp</h4><div class="exp-grid"><button class="exp-b wa" data-wa=""><span>💬</span>Resumen</button>${BTN.map(([f, i, t]) => `<button class="exp-b wa" data-wa="${f}"><span>${i}</span>${t}</button>`).join('')}</div>
      <div class="wa-arr" id="waArr" hidden></div>
      <h4>Enviar por correo</h4><input class="inp" id="exPara" placeholder="Para: correo1@…; correo2@…" value="${esc(state.user?.email || '')}">
      <div class="exp-grid">${BTN.map(([f, i, t]) => `<button class="exp-b ml" data-ml="${f}"><span>${i}</span>${t}</button>`).join('')}</div></div>`,
    alAbrir: (m) => m.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      b.classList.add('cargando');
      try {
        if (b.dataset.dl) { const a = await FORMATOS[b.dataset.dl](rep); descargarBlob(a.blob, a.nombre); toast(`${a.nombre} ✓`); }
        else if ('wa' in b.dataset) await whatsapp(rep, b.dataset.wa || null, m);
        else if (b.dataset.ml) { const para = m.querySelector('#exPara').value.trim(); if (!para) throw new Error('Escribe al menos un correo'); await correo(rep, b.dataset.ml, para); }
      } catch (err) { toast(err.message, true); } finally { b.classList.remove('cargando'); }
    }),
  });
}
