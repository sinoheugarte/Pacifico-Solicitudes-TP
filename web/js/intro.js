// Presentación de entrada (≈38 s) con banda sonora sintetizada (Web Audio) activada por defecto.
// Escenas: 1) big bang de partículas que forman el logo · 2) título 3D con anillos de luz ·
// 3) la solicitud se llena y recibe el sello APROBADA · 4) ruta nocturna al amanecer: el camión llega al puerto ·
// 5) montaje del dashboard (indicadores y gráficos animados) · 6) cierre con fuegos artificiales.
// Si el navegador no permite sonido automático, aparece "Toca para comenzar" (ese toque habilita el audio).
// Un botón la salta; se muestra una vez por sesión.

const DUR = 38000;
const T = { logo: 600, titulo: 4200, form: 10500, sello: 15200, ruta: 17500, dash: 26500, cierre: 32000 };

const CSS = `
.ix{position:fixed;inset:0;z-index:1000;overflow:hidden;color:#fff;background:#01040b;font-family:Inter,system-ui,sans-serif;transition:opacity 1s ease,transform 1.2s cubic-bezier(.32,.72,0,1);user-select:none}
.ix.fuera{opacity:0;transform:scale(1.08);pointer-events:none}
.ix canvas{position:absolute;inset:0;width:100%;height:100%}
.ix .capa{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;opacity:0}
.ix .on{animation:ixIn .8s ease forwards}.ix .off{animation:ixOut .7s ease forwards}
@keyframes ixIn{from{opacity:0}to{opacity:1}}@keyframes ixOut{from{opacity:1}to{opacity:0;filter:blur(8px)}}
.ix .logo{width:150px;height:150px;border-radius:40px;display:grid;place-items:center;background:linear-gradient(135deg,#1e3a8a,#0284c7 55%,#06b6d4);
 box-shadow:0 0 0 1px rgba(255,255,255,.3) inset,0 30px 90px -10px rgba(14,165,233,.9),0 0 160px 30px rgba(56,189,248,.35);position:relative;overflow:hidden;transform:scale(0)}
.ix .logo img{width:104px;height:104px;object-fit:contain}
.ix .logo.v{animation:ixPop 1.1s cubic-bezier(.34,1.7,.5,1) forwards}
.ix .logo:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.7) 50%,transparent 65%);background-size:250% 100%;background-position:160% 0;animation:ixBr 1.5s ease 1.2s forwards}
@keyframes ixPop{0%{transform:scale(0) rotate(-40deg)}100%{transform:scale(1) rotate(0)}}
@keyframes ixBr{to{background-position:-70% 0}}
.ix .tit{text-align:center;perspective:900px}
.ix .mini{width:96px;height:96px;margin:0 auto 26px;border-radius:28px;display:grid;place-items:center;background:linear-gradient(135deg,#1e3a8a,#0284c7 55%,#06b6d4);box-shadow:0 20px 60px -10px rgba(14,165,233,.8)}
.ix .mini img{width:66px;height:66px;object-fit:contain}
.ix .tit h1{margin:0;font-size:clamp(34px,7.5vw,92px);font-weight:900;letter-spacing:-.03em;line-height:1}
.ix .tit h1 span{display:inline-block;opacity:0;transform:translateY(60px) rotateX(-90deg);animation:ixL .8s cubic-bezier(.2,.9,.3,1.25) forwards;
 background:linear-gradient(180deg,#fff,#7dd3fc);-webkit-background-clip:text;background-clip:text;color:transparent}
@keyframes ixL{to{opacity:1;transform:none}}
.ix .tit p{margin:20px 0 0;font-size:clamp(11px,1.7vw,17px);letter-spacing:.42em;text-transform:uppercase;color:#7dd3fc;opacity:0;animation:ixIn 1.2s ease 2.6s forwards}
.ix .tit .linea{height:2px;width:0;margin:22px auto 0;background:linear-gradient(90deg,transparent,#38bdf8,#a78bfa,transparent);animation:ixW 1.4s ease 2.2s forwards}
@keyframes ixW{to{width:min(620px,80vw)}}
.ix .doc{width:min(440px,86vw);padding:26px;border-radius:24px;background:rgba(15,30,60,.78);border:1px solid rgba(125,211,252,.35);box-shadow:0 40px 120px -20px rgba(56,189,248,.55);backdrop-filter:blur(10px);
 transform:perspective(1000px) rotateY(-35deg) translateX(-60vw);position:relative;margin-top:60px}
.ix .doc.v{animation:ixDoc 1.3s cubic-bezier(.2,.9,.25,1) forwards}
@keyframes ixDoc{to{transform:perspective(1000px) rotateY(-8deg) translateX(0)}}
.ix .doc small{letter-spacing:.2em;color:#7dd3fc;font-weight:700;font-size:11px}
.ix .doc h3{margin:6px 0 16px;font-size:22px}
.ix .doc .f{display:flex;justify-content:space-between;gap:12px;padding:10px 12px;margin-bottom:8px;border-radius:12px;background:rgba(2,6,23,.55);font-size:14px;opacity:0;transform:translateX(30px)}
.ix .doc .f.v{animation:ixF .5s ease forwards}
@keyframes ixF{to{opacity:1;transform:none}}
.ix .doc .f span{color:#93c5fd}.ix .doc .f b{font-family:ui-monospace,Consolas,monospace;text-align:right}
.ix .sello{position:absolute;right:-26px;top:38%;padding:10px 22px;border:5px solid #34d399;border-radius:14px;color:#34d399;font-weight:900;font-size:clamp(26px,4vw,40px);letter-spacing:.08em;
 transform:rotate(-14deg) scale(4);opacity:0;background:rgba(5,46,22,.6);box-shadow:0 0 50px rgba(52,211,153,.6)}
.ix .sello.v{animation:ixS .45s cubic-bezier(.3,1.6,.5,1) forwards}
@keyframes ixS{to{transform:rotate(-14deg) scale(1);opacity:1}}
.ix .rot{position:absolute;left:0;right:0;text-align:center;top:9%;font-weight:800;font-size:clamp(20px,3.6vw,40px);text-shadow:0 4px 30px rgba(0,0,0,.6);padding:0 12px}
.ix .rot small{display:block;font-size:clamp(9px,1.4vw,14px);letter-spacing:.3em;color:#bae6fd;font-weight:700;margin-top:8px}
.ix .cierre{text-align:center;padding:0 12px}
.ix .cierre h2{margin:18px 0 0;font-size:clamp(32px,7vw,84px);font-weight:900;letter-spacing:-.02em;background:linear-gradient(90deg,#e0f2fe,#7dd3fc,#c4b5fd,#f0abfc,#e0f2fe);background-size:300%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ixG 4s linear infinite}
.ix .cierre p{margin:14px 0 0;letter-spacing:.38em;color:#bae6fd;font-size:clamp(10px,1.6vw,16px)}
.ix .cierre .mini{width:110px;height:110px;box-shadow:0 0 120px 20px rgba(56,189,248,.45)}
@keyframes ixG{to{background-position:300% 0}}
.ix .ctl{position:absolute;right:18px;bottom:20px;display:flex;gap:10px;z-index:5}
.ix .ctl button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;padding:9px 16px;font:600 13px Inter,sans-serif;cursor:pointer;backdrop-filter:blur(8px)}
.ix .bar{position:absolute;left:0;bottom:0;height:3px;width:0;background:linear-gradient(90deg,#38bdf8,#818cf8,#f0abfc);z-index:5}
.ix .puerta{position:absolute;inset:0;z-index:6;display:grid;place-items:center;cursor:pointer;background:radial-gradient(circle at 50% 45%,#0b1f4b,#01040b 70%)}
.ix .puerta div{text-align:center}
.ix .puerta .mini{width:120px;height:120px;animation:ixLat 1.6s ease-in-out infinite}
.ix .puerta b{display:block;font-size:clamp(22px,4vw,34px)}.ix .puerta span{display:block;margin-top:12px;color:#7dd3fc;letter-spacing:.3em;font-size:13px}
@keyframes ixLat{50%{transform:scale(1.08);box-shadow:0 0 90px 10px rgba(56,189,248,.6)}}
`;

/* ============================== banda sonora ============================== */
function crearAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  try { return AC ? new AC() : null; } catch { return null; }
}
function banda(C) {
  const out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.knee.value = 10; out.connect(C.destination);
  const master = C.createGain(); master.gain.value = 1.0; master.connect(out);
  const rev = C.createConvolver(); const len = C.sampleRate * 3, buf = C.createBuffer(2, len, C.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2); }
  rev.buffer = buf; const wet = C.createGain(); wet.gain.value = 0.32; rev.connect(wet); wet.connect(master);
  const ruido = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = C.currentTime + 0.08, s = (ms) => t0 + ms / 1000;
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
  const osc = (tipo, f, t, d, v, { corte = 5000, a = 0.02, envio = 0.3 } = {}) => {
    const o = C.createOscillator(), g = C.createGain(), fl = C.createBiquadFilter();
    o.type = tipo; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = corte;
    env(g, t, a, v, d); o.connect(fl); fl.connect(g); g.connect(master);
    if (envio) { const e = C.createGain(); e.gain.value = envio; g.connect(e); e.connect(rev); }
    o.start(t); o.stop(t + d + 0.1);
  };
  const bombo = (t, v = 0.9) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.3); env(g, t, 0.005, v, 0.42); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.5); };
  const ruidoN = (t, d, v, tipo, f, q = 1) => { const n = C.createBufferSource(), g = C.createGain(), fl = C.createBiquadFilter(); n.buffer = ruido; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; env(g, t, 0.003, v, d); n.connect(fl); fl.connect(g); g.connect(master); n.start(t); n.stop(t + d + 0.05); return { fl }; };
  const caja = (t) => { ruidoN(t, 0.22, 0.45, 'bandpass', 1800, 0.8); osc('triangle', 190, t, 0.12, 0.25, { envio: 0.1 }); };
  const plato = (t, v = 0.12) => ruidoN(t, 0.06, v, 'highpass', 8000);
  const impacto = (t) => { bombo(t, 1); osc('sine', 48, t, 2.2, 0.7, { envio: 0.5 }); const r = ruidoN(t, 2.4, 0.35, 'lowpass', 6000); r.fl.frequency.exponentialRampToValueAtTime(300, t + 2.2); };
  const subida = (t, d) => { const n = C.createBufferSource(), g = C.createGain(), fl = C.createBiquadFilter(); n.buffer = ruido; n.loop = true; fl.type = 'bandpass'; fl.Q.value = 2;
    fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(9000, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.05);
    n.connect(fl); fl.connect(g); g.connect(master); g.connect(rev); n.start(t); n.stop(t + d + 0.1); };
  const latido = (t) => { bombo(t, 0.7); bombo(t + 0.22, 0.5); };

  const b = 60 / 120;
  const AC = [[110, 164.8, 220, 261.6], [87.3, 130.8, 174.6, 220], [130.8, 196, 261.6, 329.6], [98, 146.8, 196, 246.9]]; // Am F C G
  const ARP = [0, 2, 3, 1, 2, 3, 0, 3];
  const MEL = [659.3, 587.3, 523.3, 587.3, 659.3, 783.9, 659.3, 523.3, 587.3, 523.3, 440, 493.9, 523.3, 587.3, 523.3, 440];
  osc('sawtooth', 55, s(0), 4.4, 0.25, { corte: 400, a: 2, envio: 0.4 }); osc('sawtooth', 55.4, s(0), 4.4, 0.2, { corte: 400, a: 2 });
  [300, 1300, 2300, 3100].forEach((m) => latido(s(m)));
  subida(s(1200), 3);
  impacto(s(T.titulo));
  const inicio = T.titulo / 1000;
  for (let k = 0; ; k++) {
    const tc = t0 + inicio + k * 4 * b; if (tc - t0 > 36.5) break;
    const ms = (tc - t0) * 1000, ac = AC[k % 4], fin = ms > T.cierre + 500;
    ac.forEach((f, i) => osc('sawtooth', f * (i === 0 ? 1 : 2), tc, 4 * b + 0.2, 0.05, { corte: fin ? 1800 : 2600, a: 0.3, envio: 0.6 }));
    osc('triangle', ac[0] / 2, tc, 4 * b, 0.32, { corte: 900, envio: 0 });
    if (fin) continue;
    for (let q = 0; q < 4; q++) {
      const tq = tc + q * b;
      bombo(tq); plato(tq + b / 2);
      if (ms > T.form) { plato(tq + b / 4, 0.06); plato(tq + 3 * b / 4, 0.06); }
      if (ms > T.ruta && (q === 1 || q === 3)) caja(tq);
    }
    if (ms > T.form - 400) for (let i = 0; i < 8; i++) osc('square', ac[ARP[i]] * 4, tc + i * b / 2, b / 2, 0.045, { corte: 3800, envio: 0.4 });
    if (ms > T.ruta) for (let i = 0; i < 4; i++) { const f = MEL[(k * 4 + i) % MEL.length]; osc('sawtooth', f, tc + i * b, b * 0.95, 0.07, { corte: 4200, envio: 0.5 }); osc('sine', f * 2, tc + i * b, b * 0.9, 0.03); }
  }
  osc('square', 1046.5, s(T.sello), 0.25, 0.25, { envio: 0.6 }); bombo(s(T.sello), 1); ruidoN(s(T.sello), 0.5, 0.4, 'lowpass', 3000);
  subida(s(T.ruta - 1800), 1.8); impacto(s(T.ruta));
  subida(s(T.dash - 1500), 1.5); impacto(s(T.dash));
  subida(s(T.cierre - 2000), 2); impacto(s(T.cierre));
  [523.3, 659.3, 783.9, 1046.5].forEach((f, i) => osc('sine', f, s(T.cierre) + i * 0.12, 5, 0.12, { a: 0.05, envio: 0.8 }));
  return { parar() { try { master.gain.setTargetAtTime(0.0001, C.currentTime, 0.25); setTimeout(() => C.close(), 1200); } catch { /* */ } } };
}

/* ============================== escena en canvas ============================== */
function escena(cv) {
  const x = cv.getContext('2d'); let w, h, dpr, raf; const t0 = performance.now();
  const tam = () => { dpr = Math.min(2, devicePixelRatio || 1); w = cv.width = innerWidth * dpr; h = cv.height = innerHeight * dpr; };
  tam(); addEventListener('resize', tam);
  const R = Math.random;
  const est = Array.from({ length: 260 }, () => ({ x: R(), y: R(), z: R(), a: R() * 7 }));
  const big = Array.from({ length: 420 }, () => ({ an: R() * Math.PI * 2, v: 0.2 + R() * 0.8, c: ['#38bdf8', '#818cf8', '#22d3ee', '#f0abfc', '#ffffff'][Math.floor(R() * 5)] }));
  const fuegos = [];
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  const rr = (bx, by, bw, bh, r) => { x.beginPath(); if (x.roundRect) x.roundRect(bx, by, bw, bh, r); else x.rect(bx, by, bw, bh); };

  function fondo(el) {
    const amanecer = el > T.ruta && el < T.dash ? ease((el - T.ruta - 2500) / 5000) : 0;
    const g = x.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
    g.addColorStop(0, `rgb(${lerp(10, 150, amanecer)},${lerp(24, 70, amanecer)},${lerp(56, 90, amanecer)})`); g.addColorStop(1, '#01040b');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.25 + i * 0.25) + Math.sin(el / 2600 + i * 2) * w * 0.12, cy = h * (0.3 + 0.2 * Math.sin(el / 3100 + i)), r = Math.max(w, h) * 0.45;
      const a = x.createRadialGradient(cx, cy, 0, cx, cy, r); a.addColorStop(0, ['rgba(29,78,216,.28)', 'rgba(8,145,178,.22)', 'rgba(109,40,217,.24)'][i]); a.addColorStop(1, 'transparent');
      x.fillStyle = a; x.fillRect(0, 0, w, h);
    }
    const salto = [T.titulo, T.ruta, T.dash, T.cierre].reduce((m, t) => Math.max(m, 1 - Math.abs(el - t) / 700), 0);
    for (const s of est) {
      s.z -= 0.0008 + salto * 0.02; if (s.z <= 0.02) { s.z = 1; s.x = R(); s.y = R(); }
      const px = (s.x - 0.5) / s.z * w * 0.5 + w / 2, py = (s.y - 0.5) / s.z * h * 0.5 + h / 2, r = (1 - s.z) * 2.2 * dpr;
      x.globalAlpha = Math.min(1, (1 - s.z) * 1.4) * (0.6 + 0.4 * Math.sin(el / 300 + s.a));
      if (salto > 0.05) { x.strokeStyle = '#bae6fd'; x.lineWidth = r; x.beginPath(); x.moveTo(px, py); x.lineTo(px - (px - w / 2) * salto * 0.25, py - (py - h / 2) * salto * 0.25); x.stroke(); }
      else { x.fillStyle = '#e0f2fe'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    }
    x.globalAlpha = 1;
  }
  function bigBang(el) {
    if (el > T.titulo + 700) return;
    const k = el / T.titulo, cx = w / 2, cy = h / 2, M = Math.max(w, h);
    for (const p of big) {
      const rad = k < 0.45 ? lerp(M * 0.7, 0, ease(k / 0.45)) * p.v : el < T.titulo ? 0 : lerp(0, M * 0.9, ease((el - T.titulo) / 600)) * p.v;
      if (k >= 0.45 && el < T.titulo) continue;
      const an = p.an + el / 1400;
      x.globalAlpha = k < 0.45 ? 0.9 : Math.max(0, 1 - (el - T.titulo) / 700);
      x.fillStyle = p.c; x.beginPath(); x.arc(cx + Math.cos(an) * rad, cy + Math.sin(an) * rad, 1.6 * dpr, 0, 7); x.fill();
    }
    if (k > 0.3 && el < T.titulo) for (let i = 0; i < 3; i++) {
      const r = (100 + i * 36 + Math.sin(el / 400 + i) * 6) * dpr; x.globalAlpha = 0.45 - i * 0.1; x.strokeStyle = ['#38bdf8', '#818cf8', '#f0abfc'][i]; x.lineWidth = 2 * dpr;
      x.beginPath(); x.ellipse(cx, cy, r, r * 0.32, el / 900 + i, 0, Math.PI * 2); x.stroke();
    }
    x.globalAlpha = 1;
  }
  function onda(el, t, color) {
    const k = (el - t) / 900; if (k < 0 || k > 1) return;
    x.globalAlpha = 1 - k; x.strokeStyle = color; x.lineWidth = 6 * dpr * (1 - k);
    x.beginPath(); x.arc(w / 2, h / 2, ease(k) * Math.max(w, h) * 0.6, 0, 7); x.stroke(); x.globalAlpha = 1;
  }
  function ruta(el) {
    if (el < T.ruta - 300 || el > T.dash + 300) return;
    const k = (el - T.ruta) / (T.dash - T.ruta);
    x.globalAlpha = Math.max(0, Math.min(1, (el - T.ruta + 300) / 600, (T.dash + 300 - el) / 600));
    const hor = h * 0.62, bw = w / 30;
    x.fillStyle = 'rgba(8,16,36,.96)';
    for (let i = 0; i < 12; i++) { const bh = (40 + ((i * 53) % 100)) * dpr; x.fillRect(i * bw * 1.1, hor - bh, bw, bh); }
    x.fillStyle = 'rgba(253,224,71,.6)';
    for (let i = 0; i < 36; i++) x.fillRect(((i * 7) % 12) * bw * 1.1 + bw * 0.3, hor - ((i * 31) % 34 + 10) * dpr, 3 * dpr, 3 * dpr);
    x.strokeStyle = 'rgba(20,36,70,1)'; x.lineWidth = 6 * dpr;
    for (let i = 0; i < 3; i++) { const gx = w * (0.72 + i * 0.08); x.beginPath(); x.moveTo(gx, hor); x.lineTo(gx, hor - 160 * dpr); x.lineTo(gx - 70 * dpr, hor - 160 * dpr); x.moveTo(gx, hor - 160 * dpr); x.lineTo(gx + 30 * dpr, hor - 160 * dpr); x.stroke(); }
    x.fillStyle = 'rgba(12,26,54,1)'; x.beginPath(); x.moveTo(w * 0.8, hor - 10 * dpr); x.lineTo(w, hor - 10 * dpr); x.lineTo(w, hor + 30 * dpr); x.lineTo(w * 0.83, hor + 30 * dpr); x.fill();
    ['#ef4444', '#38bdf8', '#f59e0b', '#22c55e'].forEach((c, i) => { x.fillStyle = c; x.fillRect(w * (0.84 + i * 0.037), hor - 34 * dpr, w * 0.032, 22 * dpr); });
    x.fillStyle = 'rgba(15,23,42,.96)'; x.beginPath(); x.moveTo(0, h); x.lineTo(w, h); x.lineTo(w * 0.6, hor); x.lineTo(w * 0.4, hor); x.fill();
    x.strokeStyle = '#facc15'; x.lineWidth = 4 * dpr; x.setLineDash([30 * dpr, 30 * dpr]); x.lineDashOffset = -el / 3;
    x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, hor); x.stroke(); x.setLineDash([]);
    const p = ease(k * 1.05);
    const cy = lerp(h * 0.96, hor + 8 * dpr, p), cxp = lerp(w * 0.46, w * 0.78, (p - 0.6) / 0.4), esc = lerp(3, 0.6, p);
    const luz = x.createRadialGradient(cxp, cy - 40 * dpr * esc, 0, cxp, cy - 40 * dpr * esc, 280 * dpr * esc);
    luz.addColorStop(0, 'rgba(254,240,138,.35)'); luz.addColorStop(1, 'transparent'); x.fillStyle = luz; x.fillRect(0, 0, w, h);
    x.font = `${70 * dpr * esc}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center';
    x.save(); x.translate(cxp, cy); x.scale(-1, 1); x.fillText('🚛', 0, 0); x.restore();
    x.globalAlpha = 1;
  }
  function dash(el) {
    if (el < T.dash - 300 || el > T.cierre + 300) return;
    x.globalAlpha = Math.max(0, Math.min(1, (el - T.dash + 300) / 500, (T.cierre + 300 - el) / 500));
    const pw = Math.min(w * 0.92, 1100 * dpr), px = (w - pw) / 2, py = h * 0.26, ph = h * 0.6, gap = 14 * dpr;
    const caja = (bx, by, bw, bh) => { x.fillStyle = 'rgba(15,30,60,.75)'; x.strokeStyle = 'rgba(125,211,252,.25)'; x.lineWidth = dpr; rr(bx, by, bw, bh, 16 * dpr); x.fill(); x.stroke(); };
    const kp = [['Solicitudes', 112], ['Aprobadas', 92], ['Enviadas', 65], ['Min. asig.', 26]];
    const kw = (pw - gap * 3) / 4, kh = ph * 0.26;
    kp.forEach(([t, v], i) => { const bx = px + i * (kw + gap), kk = ease((el - T.dash - i * 180) / 900);
      caja(bx, py, kw, kh); x.fillStyle = '#7dd3fc'; x.font = `800 ${Math.min(44 * dpr, kh * 0.42, kw * 0.3)}px Inter,sans-serif`; x.textAlign = 'left';
      x.fillText(`${Math.round(v * kk)}${i === 1 ? '%' : ''}`, bx + 14 * dpr, py + kh * 0.55); x.fillStyle = '#cbd5f5'; x.font = `600 ${Math.min(14 * dpr, kw * 0.11)}px Inter,sans-serif`; x.fillText(t, bx + 14 * dpr, py + kh * 0.82); });
    const gy = py + kh + gap, gh = ph - kh - gap, gw1 = pw * 0.58;
    caja(px, gy, gw1, gh);
    const n = 9; for (let i = 0; i < n; i++) { const kk = ease((el - T.dash - 500 - i * 120) / 800), bh = (0.25 + ((i * 37) % 70) / 100) * (gh - 60 * dpr) * kk, bwid = (gw1 - 60 * dpr) / n * 0.6;
      const bx = px + 30 * dpr + i * (gw1 - 60 * dpr) / n, gr = x.createLinearGradient(0, gy + gh - 30 * dpr - bh, 0, gy + gh - 30 * dpr); gr.addColorStop(0, '#38bdf8'); gr.addColorStop(1, '#4f46e5');
      x.fillStyle = gr; rr(bx, gy + gh - 30 * dpr - bh, bwid, bh, 6 * dpr); x.fill(); }
    const lk = ease((el - T.dash - 900) / 1800); x.strokeStyle = '#f0abfc'; x.lineWidth = 3 * dpr; x.beginPath();
    for (let i = 0; i <= 40 * lk; i++) { const lx = px + 30 * dpr + i / 40 * (gw1 - 60 * dpr), ly = gy + gh * 0.35 + Math.sin(i / 4) * gh * 0.12 - i * gh * 0.004; if (i) x.lineTo(lx, ly); else x.moveTo(lx, ly); } x.stroke();
    const dx = px + gw1 + gap, dw = pw - gw1 - gap; caja(dx, gy, dw, gh);
    const cxd = dx + dw / 2, cyd = gy + gh / 2, rd = Math.min(dw, gh) * 0.3, dk = ease((el - T.dash - 700) / 1400);
    [[0.58, '#34d399'], [0.22, '#38bdf8'], [0.12, '#fbbf24'], [0.08, '#f87171']].reduce((a0, [v, c]) => { x.strokeStyle = c; x.lineWidth = Math.min(22 * dpr, rd * 0.35); x.beginPath();
      x.arc(cxd, cyd, rd, -Math.PI / 2 + a0 * Math.PI * 2 * dk, -Math.PI / 2 + (a0 + v) * Math.PI * 2 * dk); x.stroke(); return a0 + v; }, 0);
    x.fillStyle = '#fff'; x.font = `800 ${Math.min(28 * dpr, rd * 0.5)}px Inter,sans-serif`; x.textAlign = 'center'; x.fillText(`${Math.round(92 * dk)}%`, cxd, cyd + 10 * dpr);
    x.globalAlpha = 1;
  }
  function cierre(el) {
    if (el < T.cierre) return;
    if (R() < 0.12 && el < DUR - 1500) { const cx = w * (0.15 + R() * 0.7), cy = h * (0.12 + R() * 0.4), c = ['#38bdf8', '#f0abfc', '#fde047', '#34d399', '#a78bfa'][Math.floor(R() * 5)];
      for (let i = 0; i < 70; i++) { const an = R() * 7, v = (1 + R() * 4) * dpr; fuegos.push({ x: cx, y: cy, vx: Math.cos(an) * v, vy: Math.sin(an) * v, v: 1, c }); } }
    for (let i = fuegos.length - 1; i >= 0; i--) { const f = fuegos[i]; f.x += f.vx; f.y += f.vy; f.vy += 0.04 * dpr; f.vx *= 0.985; f.v -= 0.012; if (f.v <= 0) { fuegos.splice(i, 1); continue; }
      x.globalAlpha = f.v; x.fillStyle = f.c; x.beginPath(); x.arc(f.x, f.y, 2 * dpr, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  const dib = (t) => {
    const el = t - t0;
    fondo(el); bigBang(el); ruta(el); dash(el); cierre(el);
    onda(el, T.titulo, '#38bdf8'); onda(el, T.sello, '#34d399'); onda(el, T.cierre, '#f0abfc');
    raf = requestAnimationFrame(dib);
  };
  raf = requestAnimationFrame(dib);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', tam); };
}

/** Muestra la presentación. Devuelve una promesa que se resuelve al terminar o al saltarla. */
export function mostrarIntro({ forzar = false } = {}) {
  return new Promise((resolve) => {
    if (!forzar && sessionStorage.getItem('pst_intro')) { resolve(); return; }
    sessionStorage.setItem('pst_intro', '1');
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const letras = (t, d0) => [...t].map((c, i) => `<span style="animation-delay:${d0 + i * 0.05}s">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    const mini = '<div class="mini"><img src="img/logo.png" alt=""></div>';
    const ix = document.createElement('div');
    ix.className = 'ix';
    ix.innerHTML = `<canvas></canvas>
      <div class="capa" data-c="logo"><div class="logo"><img src="img/logo.png" alt=""></div></div>
      <div class="capa" data-c="titulo"><div class="tit">${mini}<h1>${letras('Solicitudes de', 0.2)}<br>${letras('Transporte', 0.9)}</h1><div class="linea"></div><p>Pacífico Transportation · Pacífico Despachos</p></div></div>
      <div class="capa" data-c="form"><div class="rot" style="top:6%">Cada solicitud, al instante<small>26 CAMPOS · DOCUMENTOS · FOTOS</small></div>
        <div class="doc"><small>SOLICITUD DE SERVICIO DE TRANSPORTE</small><h3>N° Orden 9991</h3>
        ${[['Cliente', 'PAPELERA NACIONAL'], ['Tipo de carga', 'Contenerizada'], ['Fecha de servicio', '11/12 · 06:00'], ['Salida → Entrega', 'DPW Callao → CDL'], ['Contenedores', "2 × 20' · 2 × 40'"]].map(([a, v]) => `<div class="f"><span>${a}</span><b>${v}</b></div>`).join('')}
        <div class="sello">APROBADA</div></div></div>
      <div class="capa" data-c="ruta"><div class="rot">Del almacén al puerto<small>TRANSPORTISTA ASIGNADO · ORDEN DE SERVICIO ENVIADA</small></div></div>
      <div class="capa" data-c="dash"><div class="rot" style="top:8%">Todo medido en tiempo real<small>DASHBOARD · REPORTES · EXCEL · POWERPOINT · WHATSAPP</small></div></div>
      <div class="capa" data-c="cierre"><div class="cierre">${mini}<h2>Aprobar · Asignar · Medir</h2><p>SOLICITUDES DE TRANSPORTE · PACÍFICO</p></div></div>
      <div class="ctl"><button data-son>🔇 Silenciar</button><button data-saltar>Saltar ›</button></div><div class="bar"></div>`;
    document.body.appendChild(ix);
    const capa = (n) => ix.querySelector(`[data-c="${n}"]`);
    let fin = false, audio = null, parar = null; const timers = [];
    const en = (ms, fn) => timers.push(setTimeout(fn, ms));
    const terminar = () => {
      if (fin) return; fin = true; timers.forEach(clearTimeout); audio?.parar();
      ix.classList.add('fuera'); setTimeout(() => { parar?.(); ix.remove(); st.remove(); resolve(); }, 1100);
    };
    const btnSon = ix.querySelector('[data-son]');
    const cambiar = (de, a) => { capa(de)?.classList.replace('on', 'off'); if (a) capa(a).classList.add('on'); };
    const arrancar = (C) => {
      if (C) { try { audio = banda(C); } catch { audio = null; } }
      btnSon.textContent = audio ? '🔇 Silenciar' : '🔈 Sin sonido';
      parar = escena(ix.querySelector('canvas'));
      const bar = ix.querySelector('.bar'); bar.style.transition = `width ${DUR}ms linear`; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = '100%'; }));
      en(T.logo, () => { capa('logo').classList.add('on'); capa('logo').querySelector('.logo').classList.add('v'); });
      en(T.titulo - 250, () => cambiar('logo', 'titulo'));
      en(T.form - 600, () => cambiar('titulo'));
      en(T.form, () => { capa('form').classList.add('on'); capa('form').querySelector('.doc').classList.add('v');
        ix.querySelectorAll('.doc .f').forEach((f, i) => en(1300 + i * 550, () => f.classList.add('v'))); });
      en(T.sello, () => ix.querySelector('.sello').classList.add('v'));
      en(T.ruta - 400, () => cambiar('form', 'ruta'));
      en(T.dash - 400, () => cambiar('ruta', 'dash'));
      en(T.cierre - 400, () => cambiar('dash', 'cierre'));
      en(DUR, terminar);
    };
    btnSon.addEventListener('click', (e) => { e.stopPropagation(); if (audio) { audio.parar(); audio = null; btnSon.textContent = '🔈 Sin sonido'; } });
    ix.querySelector('[data-saltar]').addEventListener('click', (e) => { e.stopPropagation(); terminar(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') terminar(); });
    // Sonido activado por defecto: si el navegador lo permite arranca directo; si no, un toque lo habilita.
    const C = crearAudio();
    if (C && C.state === 'running') { arrancar(C); return; }
    const puerta = document.createElement('div');
    puerta.className = 'puerta';
    puerta.innerHTML = `<div>${mini}<b>Solicitudes de Transporte</b><span>TOCA PARA COMENZAR</span></div>`;
    ix.appendChild(puerta);
    puerta.addEventListener('click', async (e) => {
      e.stopPropagation(); puerta.remove();
      try { await C?.resume(); } catch { /* */ }
      arrancar(C && C.state === 'running' ? C : null);
    }, { once: true });
  });
}
