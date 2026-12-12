// Exportación y envío de reportes: Excel, PowerPoint, PDF y HTML; compartir por correo y WhatsApp.
// Un "reporte" es { titulo, subtitulo, kpis: [[etiqueta, valor]], graficos: [canvas], tabla: { cols, filas } }.
import { state, esc, toast, modal, descargarBlob, archivoSeguro, ahoraTxt, aBase64, graficosActivos, esNativa } from './core.js?v=__V__';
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

/* ------------------------------ Excel ------------------------------ */
export async function excel(rep) {
  const wb = new window.ExcelJS.Workbook(); wb.creator = 'Solicitudes TP · Pacífico';
  const ws = wb.addWorksheet('Reporte', { views: [{ state: 'frozen', ySplit: 5 }] });
  ws.mergeCells(1, 1, 1, rep.tabla.cols.length);
  ws.getCell(1, 1).value = rep.titulo; ws.getCell(1, 1).font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  ws.getCell(1, 1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${AZUL}` } }; ws.getRow(1).height = 28;
  ws.getCell(2, 1).value = `${rep.subtitulo || ''} · Generado ${ahoraTxt()}`; ws.getCell(2, 1).font = { italic: true, color: { argb: 'FF475569' } };
  ws.getCell(3, 1).value = (rep.kpis || []).map(([k, v]) => `${k}: ${v}`).join('   ·   '); ws.getCell(3, 1).font = { bold: true, color: { argb: `FF${CIAN}` } };
  const hr = ws.getRow(5); rep.tabla.cols.forEach((c, i) => { const cell = hr.getCell(i + 1); cell.value = c;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${CIAN}` } }; cell.alignment = { vertical: 'middle', wrapText: true }; });
  rep.tabla.filas.forEach((f, j) => { const r = ws.getRow(6 + j); f.forEach((v, i) => { r.getCell(i + 1).value = v; });
    if (j % 2) r.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; }); });
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: rep.tabla.cols.length } };
  rep.tabla.cols.forEach((c, i) => { const largo = Math.max(String(c).length, ...rep.tabla.filas.slice(0, 200).map((f) => String(f[i] ?? '').length)); ws.getColumn(i + 1).width = Math.min(45, Math.max(10, largo + 2)); });
  if (rep.graficos?.length) {
    const wg = wb.addWorksheet('Gráficos');
    rep.graficos.forEach((cv, i) => { const id = wb.addImage({ base64: imagenGrafico(cv), extension: 'png' });
      wg.addImage(id, { tl: { col: (i % 2) * 9, row: Math.floor(i / 2) * 22 }, ext: { width: 600, height: 380 } }); });
  }
  const buf = await wb.xlsx.writeBuffer();
  return { blob: new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombre: nombreArchivo(rep, 'xlsx') };
}

/* ------------------------------ PowerPoint ------------------------------ */
export async function ppt(rep) {
  const p = new window.PptxGenJS(); p.layout = 'LAYOUT_WIDE'; p.title = rep.titulo;
  const port = p.addSlide(); port.background = { color: AZUL };
  port.addImage({ path: 'img/logo.png', x: 0.6, y: 0.5, w: 1.3, h: 1.3 });
  port.addText(rep.titulo, { x: 0.6, y: 2.4, w: 12, h: 1.2, fontSize: 40, bold: true, color: 'FFFFFF', fontFace: 'Segoe UI' });
  port.addText(`${rep.subtitulo || ''}\nGenerado ${ahoraTxt()}`, { x: 0.6, y: 3.7, w: 12, h: 1, fontSize: 18, color: '7DD3FC', fontFace: 'Segoe UI' });
  if (rep.kpis?.length) {
    const s = p.addSlide(); s.addText('Indicadores', { x: 0.5, y: 0.3, w: 12, h: 0.7, fontSize: 28, bold: true, color: AZUL });
    rep.kpis.forEach(([k, v], i) => { const x = 0.5 + (i % 4) * 3.15, y = 1.4 + Math.floor(i / 4) * 2.3;
      s.addShape(p.ShapeType.roundRect, { x, y, w: 2.95, h: 2, fill: { color: 'EFF6FF' }, line: { color: 'BFDBFE' }, rectRadius: 0.15 });
      s.addText(String(v), { x, y: y + 0.25, w: 2.95, h: 0.9, fontSize: 30, bold: true, color: CIAN, align: 'center' });
      s.addText(k, { x, y: y + 1.15, w: 2.95, h: 0.6, fontSize: 13, color: '334155', align: 'center' }); });
  }
  (rep.graficos || []).forEach((cv) => { const s = p.addSlide();
    s.addText(cv.dataset.titulo || 'Gráfico', { x: 0.5, y: 0.3, w: 12, h: 0.7, fontSize: 24, bold: true, color: AZUL });
    s.addImage({ data: imagenGrafico(cv), x: 1.2, y: 1.2, w: 10.9, h: 5.9, sizing: { type: 'contain', w: 10.9, h: 5.9 } }); });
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
  (rep.graficos || []).slice(0, 4).forEach((cv, i) => { const w = (W - 75) / 2, h = w * 0.55, x = 30 + (i % 2) * (w + 15);
    if (i && i % 2 === 0) y += h + 15; d.addImage(imagenGrafico(cv), 'PNG', x, y, w, h); });
  if (rep.graficos?.length) y += ((W - 75) / 2) * 0.55 + 20;
  d.autoTable({ startY: y, head: [rep.tabla.cols], body: rep.tabla.filas.map((f) => f.map((v) => String(v ?? ''))), styles: { fontSize: 7.5, cellPadding: 3 },
    headStyles: { fillColor: [2, 132, 199] }, alternateRowStyles: { fillColor: [241, 245, 249] }, margin: { left: 30, right: 30 } });
  return { blob: d.output('blob'), nombre: nombreArchivo(rep, 'pdf') };
}

/* ------------------------------ HTML ------------------------------ */
export async function html(rep) {
  const kp = (rep.kpis || []).map(([k, v]) => `<div class="k"><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join('');
  const gr = (rep.graficos || []).map((cv) => `<figure><figcaption>${esc(cv.dataset.titulo || '')}</figcaption><img src="${imagenGrafico(cv)}" alt=""></figure>`).join('');
  const tb = `<table><thead><tr>${rep.tabla.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rep.tabla.filas.map((f) => `<tr>${f.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const doc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(rep.titulo)}</title>
<style>body{margin:0;font-family:Inter,"Segoe UI",Arial,sans-serif;background:#f1f5f9;color:#0f172a}header{background:linear-gradient(120deg,#0b1f4b,#0369a1);color:#fff;padding:28px 32px}
header h1{margin:0;font-size:26px}header p{margin:6px 0 0;color:#bae6fd}main{max-width:1200px;margin:0 auto;padding:24px}.ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.k{background:#fff;border-radius:14px;padding:16px;box-shadow:0 4px 14px rgba(15,23,42,.06)}.k b{display:block;font-size:26px;color:#0284c7}.k span{color:#475569;font-size:13px}
.gs{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:14px;margin:18px 0}figure{margin:0;background:#fff;border-radius:14px;padding:14px;box-shadow:0 4px 14px rgba(15,23,42,.06)}
figcaption{font-weight:700;margin-bottom:8px}figure img{width:100%}.t{overflow:auto;background:#fff;border-radius:14px;box-shadow:0 4px 14px rgba(15,23,42,.06)}
table{border-collapse:collapse;width:100%;font-size:12.5px}th{background:#0284c7;color:#fff;text-align:left;padding:8px;position:sticky;top:0}td{padding:7px 8px;border-bottom:1px solid #e2e8f0}tr:nth-child(even) td{background:#f8fafc}
footer{text-align:center;color:#64748b;font-size:12px;padding:20px}</style></head><body><header><h1>${esc(rep.titulo)}</h1><p>${esc(rep.subtitulo || '')} · Generado ${esc(ahoraTxt())}</p></header>
<main><div class="ks">${kp}</div><div class="gs">${gr}</div><div class="t">${tb}</div></main><footer>Solicitudes de Transporte · Pacífico Transportation S.A.C.</footer></body></html>`;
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
  const f = new File([arch.blob], arch.nombre, { type: arch.blob.type });
  let puede = false; try { puede = !pc() && !!navigator.canShare?.({ files: [f] }); } catch { /* */ }
  if (puede) { await copiar(texto); try { await navigator.share({ files: [f], title: rep.titulo }); } catch { /* cancelado */ } return; }
  // PC: panel para arrastrar el archivo al chat
  const caja = m.querySelector('#waArr');
  const url = URL.createObjectURL(arch.blob);
  const ext = arch.nombre.split('.').pop().toUpperCase();
  caja.hidden = false;
  caja.innerHTML = `<div class="wa-arr-t"><b>Listo para WhatsApp</b><span>1) Abre el chat · 2) Arrastra el archivo y suéltalo en el chat · 3) Envía</span></div>
    <div class="wa-arr-f" draggable="true" title="Arrástralo al chat de WhatsApp"><span class="wa-grip" aria-hidden="true"></span><i>${ext === 'XLSX' ? 'XLS' : ext}</i><b>${esc(arch.nombre)}</b><small>${(arch.blob.size / 1024).toFixed(0)} KB</small></div>
    <div class="wa-arr-b"><button class="btn" data-wa-abrir>💬 Abrir WhatsApp</button><button class="btn sec" data-wa-bajar>⬇ Descargar</button></div>
    <p class="sutil">El mensaje con el resumen ya está copiado: pégalo en el chat con Ctrl + V. Si no puedes arrastrar, descárgalo y arrástralo desde Descargas (Ctrl + J).</p>`;
  const fila = caja.querySelector('.wa-arr-f');
  fila.addEventListener('dragstart', (e) => { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('DownloadURL', `${arch.blob.type || 'application/octet-stream'}:${arch.nombre}:${url}`); });
  caja.querySelector('[data-wa-abrir]').onclick = () => abrirWa(texto);
  caja.querySelector('[data-wa-bajar]').onclick = () => descargarBlob(arch.blob, arch.nombre);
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
