// Panel: programación de órdenes como calendario. Columnas = fechas de servicio, filas = horario.
// Cada celda muestra N° de orden, cliente y CS (carga suelta) / CT (contenerizada), con el color del cliente.
// Incluye leyenda de colores, conteo y proyección por día, y programación ingresada a mano.
import { state, esc, $, $$, isoDia, fecha, toast, modal, grafico, destruirGraficos, tituloConExp, BTN_EXP } from './core.js?v=__V__';
import { puede as permiso } from './usuarios.js?v=__V__';
import { cambiarManuales, cambiarProg, cambiarAjuste } from './datos.js?v=__V__';
import * as X from './exportar.js?v=__V__';
import { programacionObs } from './obsprog.js?v=__V__';

// 20 colores bien diferenciados (sin tonos casi iguales)
const COLORES = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#57534e', '#db2777', '#ca8a04', '#4338ca', '#0d9488',
  '#65a30d', '#9f1239', '#92400e', '#475569', '#c026d3', '#1e3a8a', '#d97706', '#6d28d9', '#7e22ce', '#b91c1c'];
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
let inicio = null, ndias = null;

const normCli = (c) => String(c || 'SIN CLIENTE').trim().toUpperCase();
/** Color fijo por cliente: cada cliente parte de su posición según su nombre y, si ese color ya lo tiene otro
    cliente, toma el siguiente libre. Así no se repiten colores y cada cliente conserva el suyo entre cargas. */
const FIJOS = { QUIMPAC: '#ea580c', INMUNOCHEM: '#0ea5e9', PAMOLSA: '#2563eb' }; // colores asignados por pedido
let mapaColores = null, firmaColores = '';
export function colorCliente(c) {
  const elegidos = { ...FIJOS, ...(state.coloresCliente || {}) };
  const todos = [...new Set([...state.solicitudes.map((s) => normCli(s.cliente)), ...(state.manuales || []).map((m) => normCli(m.cliente)), normCli(c)])].sort();
  const firma = todos.join('|') + JSON.stringify(elegidos);
  if (firma !== firmaColores) {
    mapaColores = {}; const usados = new Set(Object.values(elegidos).map((x) => x.toLowerCase()));
    for (const n of todos) {
      if (elegidos[n]) { mapaColores[n] = elegidos[n]; continue; }
      let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      let i = h % COLORES.length, k = 0;
      while (usados.has(COLORES[i].toLowerCase()) && k < COLORES.length) { i = (i + 1) % COLORES.length; k++; }
      usados.add(COLORES[i].toLowerCase()); mapaColores[n] = COLORES[i];
    }
    firmaColores = firma;
  }
  return mapaColores[normCli(c)];
}
const hora = (v) => {
  if (v === null || v === undefined || v === '') return 'Sin hora';
  if (typeof v === 'number') { const m = Math.round(v * 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  if (v instanceof Date) return `${String(v.getHours()).padStart(2, '0')}:${String(v.getMinutes()).padStart(2, '0')}`;
  const m = /(\d{1,2})[:.h](\d{2})/.exec(String(v)); if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  const s = /^(\d{1,2})\s*(am|pm)?$/i.exec(String(v).trim()); if (s) { let hh = +s[1]; if (/pm/i.test(s[2] || '') && hh < 12) hh += 12; return `${String(hh).padStart(2, '0')}:00`; }
  return String(v).trim();
};
const cant = (v) => { const n = parseInt(String(v ?? '').replace(/[^\d]/g, ''), 10); return n > 0 ? n : 0; };
/** Peso escrito de cualquier forma ("1,043.700", "79.000 kg", "30 KG", 2) → número de kg, o null. */
export function pesoKg(v) {
  if (typeof v === 'number') return v > 0 ? v : null;
  let t = String(v ?? '').toLowerCase().replace(/[^0-9.,]/g, '');
  if (!t) return null;
  if (t.includes(',') && t.includes('.')) t = t.replace(/,/g, '');        // 1,043.700
  else if (/^\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');        // 1,043
  else t = t.replace(',', '.');                                             // 9,5
  const n = parseFloat(t); return n > 0 ? n : null;
}
const kgTxt = (n) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} kg`;
/** Carga suelta: "1,043.7 kg · 7 paletas" (en singular si es 1). */
const cargaCS = (o) => {
  if (o.tipo !== 'CS') return [];
  const kg = pesoKg(o.peso), n = parseInt(String(o.bultos ?? '').replace(/[^0-9]/g, ''), 10) || 0;
  let tb = String(o.tipoBultos || 'bultos').trim().toLowerCase() || 'bultos';
  if (n === 1) tb = tb.replace(/s$/, ''); // 1 paleta, 1 bulto
  return [kg ? kgTxt(kg) : '', n ? `${n} ${tb}` : ''].filter(Boolean);
};
const conts = (o) => (o.tipo === 'CT' ? [o.c20 ? `${o.c20}×20'` : '', o.c40 ? `${o.c40}×40'` : ''].filter(Boolean) : []);
const tipo = (t) => (/suelta|^cs$/i.test(String(t)) ? 'CS' : /conten|^ct$/i.test(String(t)) ? 'CT' : String(t || '').slice(0, 3).toUpperCase());

/** Aplica a una orden del Forms lo cambiado en el Panel (fecha/hora movida, transportista, contenedores, cancelación). */
function conAjuste(o) {
  const a = (state.ajustesProg || {})[o.clave];
  if (!a) return o;
  return { ...o, original: { fecha: o.fecha, hora: o.hora, c20: o.c20, c40: o.c40, transp: o.transp }, ajuste: a,
    fecha: a.fecha ? new Date(`${a.fecha}T00:00`) : o.fecha, hora: a.hora !== undefined ? hora(a.hora) : o.hora,
    c20: a.c20 ?? o.c20, c40: a.c40 ?? o.c40, transp: a.transp ?? o.transp, cancelado: !!a.cancelado, motivoCancel: a.motivo || '' };
}

/** Todas las órdenes programadas: las del Forms (excepto rechazadas) y las ingresadas a mano. */
function programadas() {
  const deForms = state.solicitudes.filter((s) => s.fechaServ && !['RECHAZADA', 'SIN REGISTRO'].includes(s.estado)).flatMap((s) => {
    const o = { id: s.id, origen: 'forms', fecha: s.fechaServ, hora: hora(s.horario), orden: s.orden, cliente: normCli(s.cliente), tipo: tipo(s.tipoCarga), estado: s.estado, transp: s.transportistas.join(', '), c20: cant(s.c20), c40: cant(s.c40), peso: s.peso, bultos: s.cantBultos, tipoBultos: s.tipoBultos };
    const ref = s.fechaSol || s.fechaServ, ct = o.tipo === 'CT';
    // 1) Indicaciones dadas a cada transportista al asignar (tienen prioridad: es lo que realmente se coordinó)
    let r20 = o.c20, r40 = o.c40, partes = [];
    for (const a of s.asignacion || []) {
      const p = programacionObs(a.instrucciones, ref, { c20: r20, c40: r40, ct, horaBase: o.hora });
      p.forEach((x) => { r20 = Math.max(0, r20 - x.c20); r40 = Math.max(0, r40 - x.c40); });
      partes.push(...p.map((x) => ({ ...x, transp: a.nombre, fuente: 'indicaciones al transportista' })));
    }
    // 2) Si no, la programación escrita en Observaciones (fechas, horas y cantidades)
    if (!partes.length) partes = programacionObs(s.obs, ref, { c20: o.c20, c40: o.c40, ct, horaBase: o.hora }).map((x) => ({ ...x, transp: o.transp, fuente: 'Observaciones' }));
    // 3) A veces la programación viene en el campo Local: "(02*40HQ RETIRO 26.11.2026) P.A.: …"
    if (!partes.length) partes = programacionObs(s.local, ref, { c20: o.c20, c40: o.c40, ct, horaBase: o.hora }).map((x) => ({ ...x, transp: o.transp, fuente: 'Local' }));
    if (!partes.length) return [conAjuste({ ...o, clave: `${s.id}#0` })];
    partes.sort((a, b) => a.fecha - b.fecha || a.hora.localeCompare(b.hora));
    return partes.map((p, i) => conAjuste({ ...o, clave: `${s.id}#${i + 1}`, fecha: p.fecha, hora: p.hora, c20: p.c20, c40: p.c40, transp: p.transp, fuente: p.fuente, parte: `${i + 1}/${partes.length}`, viajes: p.n }));
  });
  const man = (state.manuales || []).filter((m) => m.fecha).map((m) => ({ ...m, origen: 'manual', clave: `m:${m.id}`, hora: hora(m.hora), cliente: normCli(m.cliente), tipo: tipo(m.tipo), c20: cant(m.c20), c40: cant(m.c40), transp: m.transp || '', cancelado: !!m.cancelado, motivoCancel: m.motivo || '' }));
  return [...deForms, ...man];
}

export function panel() {
  destruirGraficos();
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  if (!ndias) ndias = innerWidth < 700 ? 3 : innerWidth < 1200 ? 7 : 14;
  if (!inicio) inicio = new Date(hoy); // el rango empieza hoy
  const dias = Array.from({ length: ndias }, (_, i) => new Date(inicio.getTime() + i * 864e5));
  const claves = dias.map(isoDia);
  const todas = programadas();
  const enRango = todas.filter((o) => claves.includes(isoDia(o.fecha)));
  const activas = enRango.filter((o) => !o.cancelado); // las canceladas se ven (en gris) pero no se cuentan
  const horas = [...new Set(enRango.map((o) => o.hora))].sort((a, b) => (a === 'Sin hora') - (b === 'Sin hora') || a.localeCompare(b));
  const celda = {}; enRango.forEach((o) => { const k = `${isoDia(o.fecha)}|${o.hora}`; (celda[k] = celda[k] || []).push(o); });
  const unicas = (l) => new Set(l.map((o) => `${o.origen}:${o.id}`)).size; // una orden repartida en varios retiros cuenta una vez
  const porDia = Object.fromEntries(claves.map((k) => [k, unicas(activas.filter((o) => isoDia(o.fecha) === k))]));
  const clientes = [...new Set(enRango.map((o) => o.cliente))].sort();
  const totDia = (k) => { const l = activas.filter((o) => isoDia(o.fecha) === k);
    return { ord: unicas(l), c20: l.reduce((x, o) => x + (o.tipo === 'CT' ? o.c20 : 0), 0), c40: l.reduce((x, o) => x + (o.tipo === 'CT' ? o.c40 : 0), 0), cs: l.filter((o) => o.tipo === 'CS').length }; };
  const totR = claves.reduce((t, k) => { const d = totDia(k); return { ord: t.ord + d.ord, c20: t.c20 + d.c20, c40: t.c40 + d.c40, cs: t.cs + d.cs }; }, { ord: 0, c20: 0, c40: 0, cs: 0 });
  totR.ord = unicas(activas); // en el rango, cada orden una sola vez aunque tenga retiros en varios días
  // proyección (desde hoy, próximos 14 días, sin importar el rango visible)
  const prox = Array.from({ length: 14 }, (_, i) => isoDia(new Date(hoy.getTime() + i * 864e5)));
  const cuenta = (k) => unicas(todas.filter((o) => !o.cancelado && isoDia(o.fecha) === k));
  const proyeccion = prox.map((k) => [k, cuenta(k)]);
  const pico = proyeccion.reduce((m, x) => (x[1] > m[1] ? x : m), ['', 0]);
  const sem = proyeccion.slice(0, 7).reduce((a, x) => a + x[1], 0);
  const puede = permiso('programar');
  const chip = (o) => {
    const c = o.cancelado ? '#6b7280' : colorCliente(o.cliente);
    const tit = `N° ${o.orden} · ${o.cliente} · ${o.tipo}${conts(o).length ? ` (${conts(o).join(' + ')})` : ''}${cargaCS(o).length ? ` (${cargaCS(o).join(' · ')})` : ''}${o.transp ? ` · ${o.transp}` : ''}${o.origen === 'manual' ? ' · ingresada a mano' : ` · ${o.estado}`}${o.parte ? ` · retiro ${o.parte} según ${o.fuente}` : ''}${o.cancelado ? ` · CANCELADO${o.motivoCancel ? `: ${o.motivoCancel}` : ''}` : ''}${o.ajuste ? ' · modificada en el Panel' : ''}${puede ? ' · arrastra para moverla de fecha u hora; ✎ para editar' : ''}`;
    return `<button class="ord${o.origen === 'manual' ? ' man' : ''}${o.cancelado ? ' cancel' : ''}${o.ajuste ? ' aj' : ''}" style="--c:${c}" data-o="${esc(o.origen)}:${esc(o.id)}" data-k="${esc(o.clave)}" title="${esc(tit)}">
      ${puede ? '<span class="ord-ed" data-ed role="button" aria-label="Editar programación">✎</span>' : ''}
      ${o.cancelado ? '<em class="cancelado">CANCELADO</em>' : ''}
      <b>${esc(o.orden)}${o.origen === 'manual' ? ' ✍' : ''}${o.ajuste && !o.cancelado ? ' <sup title="Modificada en el Panel">✱</sup>' : ''}${o.parte ? `<em class="parte">${esc(o.parte)}</em>` : ''}</b><span>${esc(o.cliente)}</span><i>${esc(o.tipo)}</i>${conts(o).map((c) => `<i class="cn">${esc(c)}</i>`).join('')}${cargaCS(o).map((c) => `<i class="cn">${esc(c.replace(/^(\d+) ([a-záéíóúñ]{3})[a-záéíóúñ]+$/i, '$1 $2.'))}</i>`).join('')}${o.transp ? `<small>🚚 ${esc(o.transp)}</small>` : ''}</button>`;
  };
  $('#vista').innerHTML = `
    <section class="hero"><div>${tituloConExp('Panel de programación')}<p>Órdenes por fecha y horario de servicio · ${state.demo ? '<b class="demo">Modo demostración</b>' : 'datos del Forms + ingresos manuales'}</p></div>
      <div class="hero-k"><div><b>${cuenta(prox[0])}</b><span>Hoy</span></div><div><b>${cuenta(prox[1])}</b><span>Mañana</span></div><div><b>${sem}</b><span>Próximos 7 días</span></div><div><b>${pico[1] ? `${pico[1]}` : '—'}</b><span>Día pico ${pico[1] ? fecha(new Date(`${pico[0]}T00:00`)).slice(0, 5) : ''}</span></div></div></section>
    <div class="pnl-barra">
      <div class="seg"><button data-nav="-1">◀</button><button data-nav="0">Hoy</button><button data-nav="1">▶</button></div>
      <div class="seg">${[3, 7, 14, 30].map((n) => `<button class="${n === ndias ? 'on' : ''}" data-n="${n}">${n} d</button>`).join('')}</div>
      <label class="rng">Desde<input class="inp" type="date" id="pDe" value="${claves[0]}"></label>
      <label class="rng">Hasta<input class="inp" type="date" id="pA" value="${claves[claves.length - 1]}"></label>
      <span class="pnl-rango"><b>${totR.ord}</b> órdenes · <b>${totR.c20 + totR.c40}</b> cont. (${totR.c20}×20' · ${totR.c40}×40') · <b>${totR.cs}</b> CS</span>
      <span class="sep"></span>
      ${puede ? '<button class="btn" data-nueva>＋ Programar orden</button>' : ''}${BTN_EXP}
    </div>
    <div class="leyenda">${clientes.length ? clientes.map((c) => `<span class="ley${puede ? ' edit' : ''}" data-cli="${esc(c)}" title="${puede ? 'Cambiar el color de este cliente' : ''}"><i style="background:${colorCliente(c)}"></i>${esc(c)}</span>`).join('') : '<span class="sutil">Sin órdenes en este rango</span>'}<span class="sutil ley-x">CS = carga suelta · CT = contenerizada · ✍ = ingresada a mano · ✱ = modificada en el Panel${puede ? ' · arrastra una orden para moverla' : ''}</span></div>
    <div class="pnl-tabla"><table class="cal">
      <thead><tr><th class="h">Horario</th>${dias.map((d, i) => { const k = claves[i]; const esHoy = k === isoDia(hoy);
        return `<th class="${esHoy ? 'hoy' : d < hoy ? 'pas' : ''}"><span>${DIAS[d.getDay()]}</span><b>${fecha(d).slice(0, 5)}</b><em>${porDia[k]} ord.</em></th>`; }).join('')}</tr></thead>
      <tbody>${horas.length ? horas.map((h) => `<tr><th class="h">${esc(h)}</th>${claves.map((k, i) => {
        const l = celda[`${k}|${h}`] || []; return `<td class="${k === isoDia(hoy) ? 'hoy' : dias[i] < hoy ? 'pas' : ''}" data-f="${k}" data-h="${esc(h)}">${l.map(chip).join('')}</td>`; }).join('')}</tr>`).join('')
        : `<tr><td colspan="${ndias + 1}" class="vacio-c">No hay órdenes programadas en estas fechas.${puede ? ' Usa <b>＋ Programar orden</b> para agregar una.' : ''}</td></tr>`}</tbody>
      <tfoot><tr><th class="h tot"><span>Órdenes</span><span>Contenedores</span><span>Carga suelta</span></th>${claves.map((k) => { const t = totDia(k);
        return `<th class="tot"><span><b>${t.ord}</b></span><span><b>${t.c20 + t.c40}</b>${t.c20 + t.c40 ? `<small>${[t.c20 ? `${t.c20}×20'` : '', t.c40 ? `${t.c40}×40'` : ''].filter(Boolean).join(' · ')}</small>` : ''}</span><span><b>${t.cs}</b></span></th>`; }).join('')}</tr></tfoot>
    </table></div>
    <div class="g pnl-proy"><h3>Proyección · órdenes de los próximos 14 días</h3><div class="gc"><canvas id="gProy" data-titulo="Proyección de órdenes (14 días)"></canvas></div></div>`;

  $$('[data-nav]').forEach((b) => b.onclick = () => { const n = +b.dataset.nav; inicio = n === 0 ? new Date(hoy) : new Date(inicio.getTime() + n * ndias * 864e5); panel(); });
  $$('[data-n]').forEach((b) => b.onclick = () => { ndias = +b.dataset.n; inicio = new Date(hoy); panel(); }); // 3/7/14/30 días desde hoy
  const rangoManual = () => { const de = new Date(`${$('#pDe').value}T00:00`), a = new Date(`${$('#pA').value}T00:00`);
    if (isNaN(de) || isNaN(a)) return; const n = Math.round((a - de) / 864e5) + 1;
    if (n < 1) { toast('La fecha "Hasta" debe ser igual o posterior a "Desde"', true); return; }
    if (n > 62) { toast('Elige un rango de hasta 62 días', true); return; } inicio = de; ndias = n; panel(); };
  $('#pDe').onchange = rangoManual; $('#pA').onchange = rangoManual;
  $('[data-nueva]')?.addEventListener('click', () => editar({ fecha: isoDia(hoy) }));
  if (puede) $$('.ley.edit').forEach((el) => el.onclick = () => {
    const cli = el.dataset.cli, inp = document.createElement('input'); inp.type = 'color'; inp.value = colorCliente(cli);
    inp.style.cssText = 'position:fixed;opacity:0;pointer-events:none'; document.body.appendChild(inp);
    inp.onchange = async () => { try { await cambiarProg((doc) => ({ ...doc, colores: { ...doc.colores, [cli]: inp.value } })); toast(`Color de ${cli} actualizado ✓`); panel(); } catch (e) { toast(e.message, true); } inp.remove(); };
    inp.click();
  });
  $('.cal tbody').addEventListener('click', (e) => {
    if (arrastreReciente) return; // fue un arrastre, no un clic
    const b = e.target.closest('.ord');
    if (b && e.target.closest('[data-ed]')) { e.stopPropagation(); editarOrden(todas.find((o) => o.clave === b.dataset.k)); return; }
    if (b) { const [org, id] = b.dataset.o.split(':'); if (org === 'forms') location.hash = `#/solicitud?id=${id}`; else if (puede) editar(state.manuales.find((m) => m.id === id)); return; }
    const td = e.target.closest('td[data-f]'); if (td && puede) editar({ fecha: td.dataset.f, hora: td.dataset.h === 'Sin hora' ? '' : td.dataset.h });
  });
  if (puede) arrastrar($('.cal tbody'), todas);
  grafico($('#gProy'), { type: 'bar', data: { labels: proyeccion.map(([k]) => `${DIAS[new Date(`${k}T00:00`).getDay()]} ${k.slice(8, 10)}/${k.slice(5, 7)}`),
    datasets: [{ data: proyeccion.map(([, v]) => v), backgroundColor: proyeccion.map((x, i) => (i === 0 ? '#f59e0b' : x === pico ? '#f472b6' : '#38bdf8')), borderRadius: 8 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } } });
  $('[data-exp]').onclick = () => X.menu({
    titulo: 'Panel de programación de órdenes', subtitulo: `${fecha(dias[0])} – ${fecha(dias[dias.length - 1])}`,
    kpis: [['Órdenes en el rango', totR.ord], ['Contenedores', `${totR.c20 + totR.c40} (${totR.c20}×20' · ${totR.c40}×40')`], ['Carga suelta', totR.cs], ['Hoy', cuenta(prox[0])], ['Próximos 7 días', sem], ['Clientes', clientes.length]],
    graficos: [$('#gProy')],
    vista: `${$('.leyenda')?.outerHTML || ''}${$('.pnl-tabla')?.outerHTML || ''}`, // calendario tal como se ve
    // Excel: calendario horizontal (fechas en columnas, horarios en filas) como en la pantalla
    calendario: {
      dias: dias.map((d, i) => ({ iso: claves[i], dia: DIAS[d.getDay()].toUpperCase(), fecha: fecha(d).slice(0, 5), ord: porDia[claves[i]], hoy: claves[i] === isoDia(hoy) })),
      horas,
      leyenda: clientes.map((c) => [c, hex6(colorCliente(c))]),
      celdas: Object.fromEntries(Object.entries(celda).map(([k, l]) => [k, l.map((o) => ({ orden: o.orden, parte: o.parte, cliente: o.cliente, color: hex6(colorCliente(o.cliente)),
        detalle: [o.tipo, ...conts(o), ...cargaCS(o)].join(' · '), transp: o.transp, cancelado: o.cancelado, manual: o.origen === 'manual', ajustado: !!o.ajuste }))])),
      totales: [['Órdenes', claves.map((k) => totDia(k).ord)],
        ['Contenedores', claves.map((k) => { const t = totDia(k); return t.c20 + t.c40 ? `${t.c20 + t.c40} (${[t.c20 ? `${t.c20}×20'` : '', t.c40 ? `${t.c40}×40'` : ''].filter(Boolean).join(' · ')})` : 0; })],
        ['Carga suelta', claves.map((k) => totDia(k).cs)]],
    },
    tabla: { cols: ['Fecha', 'Día', 'Horario', 'N° Orden', 'Cliente', 'Tipo', "Cont. 20'", "Cont. 40'", 'Peso bruto (kg)', 'Bultos', 'Transportista', 'Origen', 'Estado', 'Programación'],
      filas: enRango.sort((a, b) => a.fecha - b.fecha || a.hora.localeCompare(b.hora)).map((o) => [fecha(o.fecha), DIAS[o.fecha.getDay()], o.hora, o.orden, o.cliente, o.tipo, o.c20 || '', o.c40 || '', o.tipo === 'CS' ? pesoKg(o.peso) || '' : '', o.tipo === 'CS' ? (cargaCS(o).find((x) => !x.endsWith(' kg')) || '') : '', o.transp || '', o.origen === 'manual' ? 'Manual' : 'Forms', o.estado || 'Programada', o.cancelado ? `Cancelado${o.motivoCancel ? `: ${o.motivoCancel}` : ''}` : o.ajuste ? 'Modificada en el Panel' : o.origen === 'manual' ? 'Ingresada a mano' : 'Según Forms']) },
  });
}

/** Color CSS (hex, hsl, nombre) → "RRGGBB" para Excel. */
function hex6(c) {
  const x = document.createElement('canvas').getContext('2d'); x.fillStyle = '#000'; x.fillStyle = c;
  const v = x.fillStyle; return /^#[0-9a-f]{6}$/i.test(v) ? v.slice(1).toUpperCase() : '0284C7';
}

/** Ventana para ingresar o editar una orden programada a mano. */
async function editar(m = {}) {
  const nueva = !m.id;
  const clientes = [...new Set([...state.solicitudes.map((s) => normCli(s.cliente)), ...(state.manuales || []).map((x) => normCli(x.cliente))])].sort();
  const f = m.fecha instanceof Date ? isoDia(m.fecha) : m.fecha || '';
  const r = await modal({
    titulo: nueva ? 'Programar orden' : `Orden ${m.orden} (ingresada a mano)`, ok: nueva ? 'Guardar' : 'Guardar cambios',
    cuerpo: `<div class="form2">
      <label>N° Orden<input class="inp" name="orden" value="${esc(m.orden || '')}" required></label>
      <label>Cliente<input class="inp" name="cliente" list="pnlCli" value="${esc(m.cliente || '')}" required><datalist id="pnlCli">${clientes.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>
      <label>Tipo de carga<select class="inp" name="tipo"><option value="CT"${m.tipo === 'CT' ? ' selected' : ''}>CT · Contenerizada</option><option value="CS"${m.tipo === 'CS' ? ' selected' : ''}>CS · Carga suelta</option></select></label>
      <label>Cont. 20' (cantidad)<input class="inp" type="number" min="0" name="c20" value="${esc(m.c20 || '')}"></label>
      <label>Cont. 40' (cantidad)<input class="inp" type="number" min="0" name="c40" value="${esc(m.c40 || '')}"></label>
      <label>Peso bruto (kg) · carga suelta<input class="inp" name="peso" inputmode="decimal" value="${esc(m.peso || '')}"></label>
      <label>Cantidad de bultos · carga suelta<input class="inp" type="number" min="0" name="bultos" value="${esc(m.bultos || '')}"></label>
      <label>Fecha de servicio<input class="inp" type="date" name="fecha" value="${esc(f)}" required></label>
      <label>Horario<input class="inp" type="time" name="hora" value="${esc(m.hora && m.hora !== 'Sin hora' ? m.hora : '')}"></label>
      <label class="ancho">Transportista<input class="inp" name="transp" list="pnlTr" value="${esc(m.transp || '')}" placeholder="(opcional)">${listaTransp()}</label>
      <label class="ancho">Nota (opcional)<input class="inp" name="nota" value="${esc(m.nota || '')}"></label>
      ${nueva ? '' : `<label class="ancho u-ch"><input type="checkbox" name="cancelado" ${m.cancelado ? 'checked' : ''}><span>Orden <b>cancelada</b> (se ve en gris y no se cuenta)</span></label>`}
      ${nueva ? '' : '<button type="button" class="btn rojo ancho" data-borrar>🗑 Eliminar esta orden</button>'}</div>`,
    alAbrir: (el) => el.querySelector('[data-borrar]')?.addEventListener('click', async () => {
      if (!confirm(`¿Eliminar la orden ${m.orden} de la programación?`)) return;
      try { await cambiarManuales((l) => l.filter((x) => x.id !== m.id)); el.querySelector('.x').click(); toast('Orden eliminada'); panel(); } catch (e) { toast(e.message, true); }
    }),
    onOk: (el) => {
      const v = Object.fromEntries([...el.querySelectorAll('[name]')].map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.value.trim()]));
      if (!v.orden || !v.cliente || !v.fecha) throw new Error('Completa N° Orden, Cliente y Fecha');
      return { ...v, cliente: normCli(v.cliente) };
    },
  });
  if (!r) return;
  try {
    const item = { ...r, id: m.id || `m${Date.now().toString(36)}`, por: state.user?.email || '', actualizado: new Date().toISOString() };
    await cambiarManuales((l) => (nueva ? [...l, item] : l.map((x) => (x.id === m.id ? item : x))));
    toast(nueva ? `Orden ${r.orden} programada ✓` : 'Cambios guardados ✓'); panel();
  } catch (e) { toast(e.message, true); }
}

const listaTransp = () => `<datalist id="pnlTr">${[...new Set([...(state.transportistas || []).map((t) => t.nombre || t), ...state.solicitudes.flatMap((x) => x.transportistas || [])].filter(Boolean))].sort().map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`;

/** Editar una orden del calendario: las del Forms guardan un ajuste (sin tocar el Forms ni el Excel); las manuales se editan. */
async function editarOrden(o) {
  if (!o) return;
  if (o.origen === 'manual') { editar(state.manuales.find((m) => m.id === o.id)); return; }
  const org = o.original || o, ct = o.tipo === 'CT';
  const r = await modal({
    titulo: `Orden ${o.orden}${o.parte ? ` · retiro ${o.parte}` : ''} · ${o.cliente}`, ok: 'Guardar cambios', ancho: true,
    cuerpo: `<p class="sutil" style="margin:0 0 12px">Los cambios quedan solo en la programación del Panel (no modifican el Forms, el Excel ni los correos ya enviados).
        Según el Forms: <b>${fecha(org.fecha)} ${esc(org.hora)}</b>${ct ? ` · ${org.c20 || 0}×20' · ${org.c40 || 0}×40'` : ''}${org.transp ? ` · ${esc(org.transp)}` : ''}.</p>
      <div class="form2">
      <label>Fecha de servicio<input class="inp" type="date" name="fecha" value="${isoDia(o.fecha)}" required></label>
      <label>Horario<input class="inp" type="time" name="hora" value="${esc(o.hora !== 'Sin hora' ? o.hora : '')}"></label>
      ${ct ? `<label>Cont. 20' (cantidad)<input class="inp" type="number" min="0" name="c20" value="${o.c20 || 0}"></label>
      <label>Cont. 40' (cantidad)<input class="inp" type="number" min="0" name="c40" value="${o.c40 || 0}"></label>` : ''}
      <label class="ancho">Transportista<input class="inp" name="transp" list="pnlTr" value="${esc(o.transp || '')}">${listaTransp()}</label>
      <label class="ancho u-ch"><input type="checkbox" name="cancelado" ${o.cancelado ? 'checked' : ''}><span>Orden <b>cancelada</b> (se ve en gris con la palabra CANCELADO y no se cuenta en los totales)</span></label>
      <label class="ancho" data-mot ${o.cancelado ? '' : 'hidden'}>Motivo de la cancelación (opcional)<input class="inp" name="motivo" value="${esc(o.motivoCancel || '')}"></label>
      <div class="ancho fila" style="margin:0"><a class="btn sec" href="#/solicitud?id=${esc(o.id)}">📄 Ver la solicitud</a>${o.ajuste ? '<button type="button" class="btn sec" data-rest>↺ Volver a lo del Forms</button>' : ''}</div></div>`,
    alAbrir: (el) => {
      const ch = el.querySelector('[name=cancelado]'); ch.onchange = () => { el.querySelector('[data-mot]').hidden = !ch.checked; };
      el.querySelector('a[href^="#/solicitud"]').addEventListener('click', () => el.querySelector('.x').click());
      el.querySelector('[data-rest]')?.addEventListener('click', async () => {
        try { await cambiarAjuste(o.clave, () => null); el.querySelector('.x').click(); toast(`Orden ${o.orden}: vuelve a lo programado en el Forms`); panel(); } catch (e) { toast(e.message, true); }
      });
    },
    onOk: (el) => {
      const v = Object.fromEntries([...el.querySelectorAll('[name]')].map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.value.trim()]));
      if (!v.fecha) throw new Error('Elige la fecha');
      return v;
    },
  });
  if (!r) return;
  try {
    await cambiarAjuste(o.clave, (a) => {
      const n = { ...(a || {}), fecha: r.fecha, hora: r.hora, transp: r.transp, cancelado: r.cancelado, motivo: r.cancelado ? r.motivo : '' };
      if (ct) { n.c20 = cant(r.c20); n.c40 = cant(r.c40); }
      return n;
    });
    toast(r.cancelado ? `Orden ${o.orden} cancelada` : `Orden ${o.orden} actualizada ✓`); panel();
  } catch (e) { toast(e.message, true); }
}

/** Mueve una orden a otra fecha/hora (al soltarla en otra celda). */
async function moverOrden(o, f, h) {
  const hh = h === 'Sin hora' ? '' : h;
  if (isoDia(o.fecha) === f && o.hora === h) return;
  try {
    if (o.origen === 'manual') await cambiarManuales((l) => l.map((x) => (x.id === o.id ? { ...x, fecha: f, hora: hh, por: state.user?.email || '', actualizado: new Date().toISOString() } : x)));
    else await cambiarAjuste(o.clave, (a) => ({ ...(a || {}), fecha: f, hora: hh }));
    toast(`Orden ${o.orden} movida al ${f.slice(8, 10)}/${f.slice(5, 7)}${hh ? ` · ${hh}` : ''} ✓`);
  } catch (e) { toast(e.message, true); }
  panel();
}

/* Arrastrar y soltar: con el mouse se mantiene el clic y se arrastra; en el celular se mantiene presionada la orden
   medio segundo y luego se arrastra (así el dedo sigue sirviendo para desplazar el calendario). Un clic sin mover
   abre el detalle como siempre. */
let arrastreReciente = false;
let d = null, ctx = null; // arrastre en curso y calendario visible
const celdaEn = (x, y) => document.elementFromPoint(x, y)?.closest?.('td[data-f]');
function empezar() {
  d.activo = true;
  const r = d.el.getBoundingClientRect();
  d.fantasma = d.el.cloneNode(true); d.fantasma.classList.add('ord-fantasma');
  Object.assign(d.fantasma.style, { width: `${r.width}px`, left: `${r.left}px`, top: `${r.top}px` });
  d.dx = d.x0 - r.left; d.dy = d.y0 - r.top;
  document.body.appendChild(d.fantasma); d.el.classList.add('ord-origen'); document.body.classList.add('arrastrando');
  navigator.vibrate?.(30);
}
function moverA(x, y) {
  d.fantasma.style.left = `${x - d.dx}px`; d.fantasma.style.top = `${y - d.dy}px`;
  const td = celdaEn(x, y);
  if (td !== d.td) { d.td?.classList.remove('destino'); d.td = td; td?.classList.add('destino'); }
  // desplaza el calendario cuando la orden se acerca a un borde
  const caja = ctx?.caja; if (!caja) return;
  const b = caja.getBoundingClientRect(), m = 50;
  caja.scrollLeft += x > b.right - m ? 18 : x < b.left + m + 78 ? -18 : 0;
  if (y > innerHeight - m) scrollBy(0, 18); else if (y < m) scrollBy(0, -18);
}
function soltar() {
  if (!d) return;
  clearTimeout(d.t);
  if (d.activo) {
    d.fantasma.remove(); d.el.classList.remove('ord-origen'); document.body.classList.remove('arrastrando'); d.td?.classList.remove('destino');
    arrastreReciente = true; setTimeout(() => { arrastreReciente = false; }, 350);
    const o = ctx?.todas.find((x) => x.clave === d.el.dataset.k);
    if (o && d.td) moverOrden(o, d.td.dataset.f, d.td.dataset.h);
  }
  d = null;
}
addEventListener('pointermove', (e) => {
  if (!d) return;
  const lejos = Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6;
  if (!d.activo) { if (!lejos) return; if (d.tactil) { clearTimeout(d.t); d = null; return; } empezar(); } // en el celular, mover antes de tiempo = desplazar
  e.preventDefault(); moverA(e.clientX, e.clientY);
});
addEventListener('pointerup', (e) => { if (d && !(d.tactil && d.activo)) soltar(); });
addEventListener('pointercancel', () => { if (d && !d.activo) { clearTimeout(d.t); d = null; } });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && d?.activo) { d.td?.classList.remove('destino'); d.td = null; soltar(); } });

function arrastrar(tbody, todas) {
  ctx = { todas, caja: tbody.closest('.pnl-tabla') };
  tbody.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.ord');
    if (!el || e.target.closest('[data-ed]') || e.button > 0) return;
    d = { el, x0: e.clientX, y0: e.clientY, tactil: e.pointerType === 'touch', activo: false };
    if (d.tactil) d.t = setTimeout(() => { if (d && !d.activo) empezar(); }, 450);
    else e.preventDefault(); // sin seleccionar texto al arrastrar con el mouse
  });
  // En el celular el arrastre sigue los eventos táctiles (el navegador cancela los "pointer" al desplazar)
  tbody.addEventListener('touchmove', (e) => { if (d?.activo) { e.preventDefault(); const t = e.touches[0]; moverA(t.clientX, t.clientY); } }, { passive: false });
  tbody.addEventListener('touchend', (e) => { if (d?.activo) { e.preventDefault(); soltar(); } else if (d) { clearTimeout(d.t); d = null; } });
  tbody.addEventListener('contextmenu', (e) => { if (e.target.closest('.ord')) e.preventDefault(); });
}
