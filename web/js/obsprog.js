/* Programación escrita en el campo Observaciones.
   Ejemplo: "*Viernes 18: 2 contenedores (01:00 pm, 02:00 pm) *Sábado 19: 2 contenedores (01:00 pm, 02:00 pm)
             *Martes 22: 5 contenedores (07:00 am, 09:00 am, 11:00 am, 01:00 pm, 02:00 pm)"
   → un retiro por cada fecha y hora, con los contenedores repartidos.
   Módulo sin dependencias (se prueba con node --test). */

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const mesNum = (m) => { if (!m) return -1; if (/^sep/.test(m)) return 8; return MESES.findIndex((x) => x.startsWith(m.slice(0, 3))); };

// Cabeceras de fecha: "viernes 18", "vie 18", "18 de diciembre", "18/12", "18/12/2026", "viernes 18/12"
const DIA_RE = '\\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo|lun|mar|mie|jue|vie|sab|dom)\\.?';
const MES_RE = '(enero|febrero|marzo|abril|mayo|junio|julio|agosto|setiembre|septiembre|octubre|noviembre|diciembre|ene|feb|abr|may|jun|jul|ago|set|sep|oct|nov|dic)';
const CABECERA = new RegExp(
  `(?:${DIA_RE}\\s*(\\d{1,2})(?:\\s*(?:de\\s*)?${MES_RE}|\\s*\\/\\s*(\\d{1,2})(?:\\s*\\/\\s*(\\d{2,4}))?)?)`
  + `|(?:\\b(\\d{1,2})\\s*(?:de\\s*)?${MES_RE}\\b)`
  + `|(?:\\b(\\d{1,2})\\s*\\/\\s*(\\d{1,2})(?:\\s*\\/\\s*(\\d{2,4}))?\\b)`, 'g');
const CANTIDAD = /(\d{1,3})\s*(?:contenedores?|conts?\b\.?|cntrs?|cnt\b|unidades|und\b|viajes?|servicios?|camiones|camion|retiros?|despachos?|unid\b|carros?|tractos?|plataformas?|furgones?|camionadas?)/;
const HORA = /(\d{1,2})(?::(\d{2})?)?\s*(a\.?\s?m\.?|p\.?\s?m\.?|hrs?\b|h\b)?/g;

const corto = { lun: 1, mar: 2, mie: 3, jue: 4, vie: 5, sab: 6, dom: 0 };
const numDia = (d) => (d ? (d.length <= 3 ? corto[d] : DIAS.indexOf(d)) : -1);

function horas(seg) {
  const out = [];
  for (const m of seg.matchAll(HORA)) {
    const conDos = m[2] !== undefined || /^\d{1,2}:/.test(m[0]), suf = m[3] || '';
    if (!conDos && !suf) continue; // un número suelto no es una hora
    if (/^\d{1,2}:\s*$/.test(m[0]) && !suf) continue;
    if (/^\d{1,2}\s*(?:contenedor|cont|cnt|unidad|viaje|servicio|camion|retiro|despacho|carro|tracto|plataforma|furgon)/.test(seg.slice(m.index))) continue;
    let h = +m[1]; const mi = m[2] !== undefined ? +m[2] : 0;
    if (h > 23 || mi > 59) continue;
    if (/p/.test(suf) && h < 12) h += 12;
    if (/a/.test(suf) && h === 12) h = 0;
    out.push(`${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`);
  }
  return out;
}

/** Fecha para un día del mes (y opcionalmente día de semana/mes/año), cercana a la fecha de referencia. */
function resolverFecha({ dia, mes, anio, sem }, ref) {
  const r = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  if (mes >= 0) {
    let y = anio || r.getFullYear();
    let f = new Date(y, mes, dia);
    if (!anio && f < new Date(r.getTime() - 60 * 864e5)) f = new Date(y + 1, mes, dia); // "4 de enero" pedido en diciembre
    return f.getDate() === dia ? f : null;
  }
  const cands = [];
  for (let k = -1; k <= 3; k++) {
    const f = new Date(r.getFullYear(), r.getMonth() + k, dia);
    if (f.getDate() === dia && f >= new Date(r.getTime() - 7 * 864e5)) cands.push(f);
  }
  return (sem >= 0 ? cands.find((f) => f.getDay() === sem) : null) || cands[0] || null;
}

/**
 * @param {string} obs   texto de Observaciones
 * @param {Date}   ref   fecha de referencia (fecha de solicitud o de servicio)
 * @param {{c20:number,c40:number,ct:boolean,horaBase:string}} o
 * @returns {Array<{fecha:Date,hora:string,n:number,c20:number,c40:number}>}  [] si no hay programación escrita
 */
export function programacionObs(obs, ref, { c20 = 0, c40 = 0, ct = true, horaBase = 'Sin hora' } = {}) {
  const t = sinTildes(obs);
  if (!t || !(ref instanceof Date) || isNaN(ref)) return [];
  const cabs = [];
  for (const m of t.matchAll(CABECERA)) {
    let d;
    if (m[2]) d = { sem: numDia(m[1]), dia: +m[2], mes: m[3] ? mesNum(m[3]) : m[4] ? +m[4] - 1 : -1, anio: m[5] ? (+m[5] < 100 ? 2000 + +m[5] : +m[5]) : 0 };
    else if (m[6]) d = { sem: -1, dia: +m[6], mes: mesNum(m[7]), anio: 0 };
    else if (m[8]) d = { sem: -1, dia: +m[8], mes: +m[9] - 1, anio: m[10] ? (+m[10] < 100 ? 2000 + +m[10] : +m[10]) : 0 };
    if (!d || d.dia < 1 || d.dia > 31 || d.mes > 11) continue;
    cabs.push({ ...d, ini: m.index, fin: m.index + m[0].length });
  }
  if (!cabs.length) return [];
  // Formato "cantidad antes de la fecha": hay cantidad antes de la primera fecha y nada después de la última
  const ult = t.slice(cabs[cabs.length - 1].fin);
  const antes = CANTIDAD.test(t.slice(0, cabs[0].ini)) && !CANTIDAD.test(ult) && !horas(ult).length;
  const partes = [];
  cabs.forEach((c, i) => {
    const fecha = resolverFecha(c, ref);
    if (!fecha) return;
    const seg = t.slice(c.fin, i + 1 < cabs.length ? cabs[i + 1].ini : undefined);
    let hs = horas(seg);
    // Formato "RETIRARA 1 CONTENEDOR LUNES 14/12 / RETIRARA 3 CONTENEDORES MARTES 15/12": la cantidad va ANTES de su fecha
    let q = antes ? CANTIDAD.exec(t.slice(i ? cabs[i - 1].fin : 0, c.ini)) : CANTIDAD.exec(seg);
    // Intervalo: "con una diferencia de 1 hora", "cada 2 horas", "con 40 minutos de diferencia", "cada 30 min"
    const pasoH = /(?:diferencia de|cada)\s*(\d+|una|dos)?\s*horas?/.exec(seg);
    const pasoM = /(?:(?:diferencia de|cada)\s*(\d+)\s*min(?:utos|s)?\b)|(?:(\d+)\s*min(?:utos|s)?\s*de\s*diferencia)/.exec(seg);
    if (q && hs.length === 1 && +q[1] > 1 && (pasoH || pasoM)) { // "5 contenedores (08:00 am con una diferencia de 1 hora por carro)"
      const st = pasoM ? +(pasoM[1] || pasoM[2]) : (({ una: 1, dos: 2 })[pasoH[1]] || +pasoH[1] || 1) * 60;
      const [h0, m0] = hs[0].split(':').map(Number);
      hs = Array.from({ length: +q[1] }, (_, k) => { const m = (h0 * 60 + m0 + k * st) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; });
    }
    if (!hs.length && !q) return; // fecha mencionada sin horas ni cantidad (p. ej. "el viernes 11 no habrá atención"): no es programación
    const n = q ? +q[1] : hs.length;
    if (!hs.length) { partes.push({ fecha, hora: horaBase, n }); return; }
    const base = Math.floor(n / hs.length), resto = n % hs.length;
    hs.forEach((h, k) => { const nn = base + (k < resto ? 1 : 0); if (nn > 0) partes.push({ fecha, hora: h, n: nn }); });
  });
  // Tipo de contenedor: si la orden tiene un solo tipo, todos son de ese tipo; si tiene ambos, se usan primero los de 20'.
  let p20 = c20, p40 = c40;
  return partes.map((p) => {
    if (!ct) return { ...p, c20: 0, c40: 0 };
    let a20 = 0, a40 = 0;
    if (p20 && !p40) a20 = p.n; else if (p40 && !p20) a40 = p.n;
    else { a20 = Math.min(p.n, p20); a40 = Math.min(p.n - a20, p40); if (a20 + a40 < p.n) a40 += p.n - a20 - a40; }
    p20 = Math.max(0, p20 - a20); p40 = Math.max(0, p40 - a40);
    return { ...p, c20: a20, c40: a40 };
  });
}
