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
// Teléfonos y app Android: menos carga para que la música y la animación no se traben
const LIVIANO = !!window.Capacitor?.isNativePlatform?.() || matchMedia('(pointer: coarse)').matches;
function crearAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  // latencyHint "playback": búfer de audio más grande → sin cortes aunque el procesador esté ocupado con la animación
  try { return AC ? new AC({ latencyHint: 'playback' }) : null; } catch { try { return new AC(); } catch { return null; } }
}
function banda(C) {
  const out = C.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.knee.value = 10; out.connect(C.destination);
  const master = C.createGain(); master.gain.value = 1.0; master.connect(out);
  const rev = C.createConvolver(); const len = Math.round(C.sampleRate * (LIVIANO ? 1.6 : 3)), buf = C.createBuffer(2, len, C.sampleRate);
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
    if (ms > T.form - 400) for (let i = 0; i < 8; i++) osc('square', ac[ARP[i]] * 4, tc + i * b / 2, b / 2, 0.045, { corte: 3800, envio: LIVIANO ? 0 : 0.4 });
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
  const tam = () => { dpr = LIVIANO ? 1 : Math.min(2, devicePixelRatio || 1); w = cv.width = innerWidth * dpr; h = cv.height = innerHeight * dpr; };
  tam(); addEventListener('resize', tam);
  const R = Math.random;
  const est = Array.from({ length: LIVIANO ? 140 : 260 }, () => ({ x: R(), y: R(), z: R(), a: R() * 7 }));
  const big = Array.from({ length: LIVIANO ? 220 : 420 }, () => ({ an: R() * Math.PI * 2, v: 0.2 + R() * 0.8, c: ['#38bdf8', '#818cf8', '#22d3ee', '#f0abfc', '#ffffff'][Math.floor(R() * 5)] }));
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
  // Escena 4: vista lateral realista. El camión (tracto + contenedor) sale del almacén, recorre la avenida
  // de noche hacia el amanecer y se detiene en la garita del puerto. Cámara que lo sigue, capas con paralaje,
  // ruedas que giran, faros que alumbran hacia adelante y humo del escape.
  const humo = [];
  function camion(px, gy, u, dist, el) {
    const Y = (v) => gy - v * u, X = (v) => px + v * u;
    // haz de luz de los faros hacia adelante (derecha)
    const hz = x.createLinearGradient(X(0), 0, X(420), 0); hz.addColorStop(0, 'rgba(254,249,195,.55)'); hz.addColorStop(1, 'rgba(254,249,195,0)');
    x.fillStyle = hz; x.beginPath(); x.moveTo(X(-4), Y(62)); x.lineTo(X(420), Y(110)); x.lineTo(X(420), Y(-8)); x.lineTo(X(-4), Y(50)); x.fill();
    // sombra
    x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(X(-285), gy + 4 * u, 300 * u, 10 * u, 0, 0, 7); x.fill();
    // contenedor (semirremolque)
    const cg = x.createLinearGradient(0, Y(168), 0, Y(42)); cg.addColorStop(0, '#1d4ed8'); cg.addColorStop(1, '#1e3a8a');
    x.fillStyle = cg; x.fillRect(X(-560), Y(172), 438 * u, 126 * u);
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2 * u;
    for (let i = 1; i < 29; i++) { x.beginPath(); x.moveTo(X(-560 + i * 15), Y(170)); x.lineTo(X(-560 + i * 15), Y(48)); x.stroke(); }
    x.fillStyle = '#e0f2fe'; x.font = `800 ${22 * u}px Inter,sans-serif`; x.textAlign = 'center';
    x.fillText('PACÍFICO', X(-341), Y(116)); x.font = `600 ${12 * u}px Inter,sans-serif`; x.fillText('TRANSPORTATION S.A.C.', X(-341), Y(96));
    // chasis
    x.fillStyle = '#0f172a'; x.fillRect(X(-566), Y(46), 556 * u, 12 * u);
    x.fillStyle = '#334155'; x.fillRect(X(-300), Y(46), 10 * u, 28 * u); x.fillRect(X(-280), Y(46), 10 * u, 28 * u); // patas de apoyo
    x.fillStyle = '#94a3b8'; x.fillRect(X(-108), Y(58), 40 * u, 18 * u); // tanque de combustible
    x.fillStyle = '#111827'; [-186, -560].forEach((m) => x.fillRect(X(m), Y(42), 8 * u, 30 * u)); // guardafangos
    // tracto (cabina) mirando a la derecha
    const tg = x.createLinearGradient(0, Y(150), 0, Y(30)); tg.addColorStop(0, '#f8fafc'); tg.addColorStop(1, '#cbd5e1');
    x.fillStyle = tg; x.beginPath(); x.moveTo(X(-112), Y(34)); x.lineTo(X(-112), Y(150)); x.lineTo(X(-50), Y(150)); x.lineTo(X(-14), Y(98)); x.lineTo(X(-4), Y(96)); x.lineTo(X(-2), Y(34)); x.closePath(); x.fill();
    x.fillStyle = '#0284c7'; x.fillRect(X(-112), Y(70), 110 * u, 10 * u);
    x.fillStyle = '#0b1f4b'; x.beginPath(); x.moveTo(X(-90), Y(142)); x.lineTo(X(-54), Y(142)); x.lineTo(X(-24), Y(102)); x.lineTo(X(-90), Y(102)); x.closePath(); x.fill();
    x.fillStyle = 'rgba(186,230,253,.25)'; x.beginPath(); x.moveTo(X(-86), Y(138)); x.lineTo(X(-66), Y(138)); x.lineTo(X(-84), Y(110)); x.closePath(); x.fill();
    x.strokeStyle = '#94a3b8'; x.lineWidth = 2 * u; x.strokeRect(X(-100), Y(96), 2 * u, 46 * u);
    x.fillStyle = '#475569'; for (let i = 0; i < 4; i++) x.fillRect(X(-10), Y(88 - i * 9), 8 * u, 5 * u);
    x.fillStyle = '#64748b'; x.fillRect(X(-122), Y(176), 8 * u, 60 * u); // tubo de escape
    // faro y luz trasera
    x.fillStyle = '#fef9c3'; x.shadowColor = '#fef08a'; x.shadowBlur = 25 * u; x.fillRect(X(-8), Y(60), 7 * u, 10 * u); x.shadowBlur = 0;
    x.fillStyle = '#ef4444'; x.shadowColor = '#ef4444'; x.shadowBlur = 14 * u; x.fillRect(X(-564), Y(64), 5 * u, 12 * u); x.shadowBlur = 0;
    // ruedas que giran según la distancia recorrida
    const giro = dist / (24 * u);
    // tracto: eje direccional + tándem de tracción · plataforma: tridem
    [-40, -152, -204, -428, -480, -532].forEach((wx) => {
      const cx = X(wx), cy = Y(24);
      x.fillStyle = '#0b0f19'; x.beginPath(); x.arc(cx, cy, 24 * u, 0, 7); x.fill();
      x.fillStyle = '#94a3b8'; x.beginPath(); x.arc(cx, cy, 11 * u, 0, 7); x.fill();
      x.strokeStyle = '#475569'; x.lineWidth = 2.5 * u;
      for (let r = 0; r < 5; r++) { const a = giro + r * 1.2566; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 18 * u, cy + Math.sin(a) * 18 * u); x.stroke(); }
    });
    // humo del escape
    if (Math.random() < 0.5) humo.push({ x: X(-118), y: Y(178), r: 4 * u, v: 1 });
    for (let i = humo.length - 1; i >= 0; i--) { const p = humo[i]; p.x -= 1.8 * u; p.y -= 0.9 * u; p.r += 0.35 * u; p.v -= 0.012;
      if (p.v <= 0) { humo.splice(i, 1); continue; } x.fillStyle = `rgba(148,163,184,${p.v * 0.25})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); }
  }
  function ruta(el) {
    if (el < T.ruta - 300 || el > T.dash + 300) return;
    const k = Math.max(0, Math.min(1, (el - T.ruta) / (T.dash - T.ruta)));
    x.globalAlpha = Math.max(0, Math.min(1, (el - T.ruta + 300) / 500, (T.dash + 300 - el) / 500));
    const vert = h > w, u = vert ? w / 950 : Math.min(w / 1500, h / 820), gy = h * (vert ? 0.64 : 0.8), L = 4200 * u;
    const ini = 760 * u, finX = L - 520 * u;
    const mov = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const tx = ini + (finX - ini) * mov(Math.min(1, k * 1.12));
    const cam = Math.max(0, Math.min(L - w, tx - w * 0.42));
    const amanecer = ease((k - 0.15) / 0.8);
    // cielo: de noche al amanecer
    const sk = x.createLinearGradient(0, 0, 0, gy);
    sk.addColorStop(0, `rgb(${lerp(2, 30, amanecer)},${lerp(6, 58, amanecer)},${lerp(23, 120, amanecer)})`);
    sk.addColorStop(0.75, `rgb(${lerp(11, 251, amanecer)},${lerp(31, 146, amanecer)},${lerp(75, 60, amanecer)})`);
    sk.addColorStop(1, `rgb(${lerp(15, 254, amanecer)},${lerp(40, 215, amanecer)},${lerp(90, 170, amanecer)})`);
    x.fillStyle = sk; x.fillRect(0, 0, w, h);
    // sol que asoma detrás del mar (derecha)
    const sy = lerp(gy + 60 * u, gy - 120 * u, amanecer), sx = w * 0.8 - cam * 0.05;
    const sol = x.createRadialGradient(sx, sy, 0, sx, sy, 260 * u); sol.addColorStop(0, `rgba(255,237,160,${0.9 * amanecer})`); sol.addColorStop(0.25, `rgba(253,186,116,${0.5 * amanecer})`); sol.addColorStop(1, 'rgba(253,186,116,0)');
    x.fillStyle = sol; x.fillRect(0, 0, w, h);
    // estrellas que se apagan
    x.fillStyle = '#e0f2fe'; for (let i = 0; i < 70; i++) { x.globalAlpha = (1 - amanecer) * 0.8 * Math.min(1, (el - T.ruta + 300) / 500); x.fillRect((i * 7919) % w, ((i * 3571) % (gy * 0.55)), 1.6 * dpr, 1.6 * dpr); }
    x.globalAlpha = Math.max(0, Math.min(1, (el - T.ruta + 300) / 500, (T.dash + 300 - el) / 500));
    const base = x.globalAlpha;
    // cerros lejanos (paralaje 0.12) y ciudad (0.3)
    x.fillStyle = `rgba(${lerp(15, 70, amanecer)},${lerp(23, 52, amanecer)},${lerp(50, 80, amanecer)},1)`;
    x.beginPath(); x.moveTo(0, gy); for (let sx2 = 0; sx2 <= w; sx2 += 8 * dpr) { const wx = sx2 + cam * 0.12; x.lineTo(sx2, gy - 150 * u - Math.sin(wx / (260 * u)) * 60 * u - Math.sin(wx / (97 * u)) * 18 * u); } x.lineTo(w, gy); x.fill();
    for (let i = 0; i < 60; i++) {
      const bx = i * 120 * u - cam * 0.3, bw = 80 * u, bh = (70 + ((i * 53) % 130)) * u; if (bx < -bw || bx > w) continue;
      x.fillStyle = `rgba(${lerp(10, 40, amanecer)},${lerp(18, 35, amanecer)},${lerp(40, 60, amanecer)},1)`; x.fillRect(bx, gy - 40 * u - bh, bw, bh);
      x.fillStyle = `rgba(253,224,71,${0.55 * (1 - amanecer * 0.7)})`;
      for (let j = 0; j < 10; j++) if ((i * 7 + j * 3) % 4) x.fillRect(bx + (8 + (j % 3) * 24) * u, gy - 40 * u - bh + (12 + Math.floor(j / 3) * 26) * u, 10 * u, 8 * u);
    }
    // vereda, berma y pista
    x.fillStyle = '#1e293b'; x.fillRect(0, gy - 40 * u, w, 40 * u);
    x.fillStyle = '#111827'; x.fillRect(0, gy, w, h - gy);
    x.fillStyle = '#e5e7eb'; x.fillRect(0, gy + 2 * u, w, 3 * u);
    x.fillStyle = '#facc15'; for (let d = -((cam) % (160 * u)); d < w; d += 160 * u) x.fillRect(d, gy + 70 * u, 80 * u, 6 * u);
    // postes de alumbrado (paralaje 1, mismo plano que la vereda)
    for (let wx = 300 * u; wx < L; wx += 520 * u) {
      const px = wx - cam; if (px < -100 * u || px > w + 100 * u) continue;
      // poste y brazo
      x.fillStyle = '#475569'; x.fillRect(px, gy - 260 * u, 6 * u, 220 * u); x.fillRect(px, gy - 260 * u, 60 * u, 6 * u);
      const on = 1 - amanecer * 0.55, lx = px + 56 * u, ly = gy - 248 * u; // encendidas toda la noche; al amanecer bajan un poco
      // cono de luz hasta la pista
      const cono = x.createLinearGradient(0, ly, 0, gy + 60 * u); cono.addColorStop(0, `rgba(254,240,138,${0.42 * on})`); cono.addColorStop(1, 'rgba(254,240,138,0)');
      x.fillStyle = cono; x.beginPath(); x.moveTo(lx - 16 * u, ly); x.lineTo(lx + 16 * u, ly); x.lineTo(lx + 120 * u, gy + 60 * u); x.lineTo(lx - 120 * u, gy + 60 * u); x.closePath(); x.fill();
      // charco de luz en el suelo
      const pz = x.createRadialGradient(lx, gy + 30 * u, 0, lx, gy + 30 * u, 140 * u); pz.addColorStop(0, `rgba(254,240,138,${0.32 * on})`); pz.addColorStop(1, 'rgba(254,240,138,0)');
      x.fillStyle = pz; x.fillRect(lx - 140 * u, gy - 30 * u, 280 * u, 120 * u);
      // halo alrededor de la lámpara
      const lg = x.createRadialGradient(lx, ly, 0, lx, ly, 90 * u); lg.addColorStop(0, `rgba(255,251,214,${0.85 * on})`); lg.addColorStop(0.25, `rgba(254,240,138,${0.45 * on})`); lg.addColorStop(1, 'rgba(254,240,138,0)');
      x.fillStyle = lg; x.fillRect(lx - 90 * u, ly - 90 * u, 180 * u, 180 * u);
      // carcasa y foco encendido
      x.fillStyle = '#334155'; x.beginPath(); x.moveTo(lx - 18 * u, ly - 8 * u); x.lineTo(lx + 18 * u, ly - 8 * u); x.lineTo(lx + 12 * u, ly); x.lineTo(lx - 12 * u, ly); x.closePath(); x.fill();
      x.fillStyle = `rgba(255,253,231,${0.75 + 0.25 * on})`; x.beginPath(); x.ellipse(lx, ly + 1 * u, 11 * u, 4 * u, 0, 0, Math.PI * 2); x.fill();
    }
    // almacén de salida (inicio del recorrido)
    const ax = 120 * u - cam;
    if (ax > -620 * u) {
      x.fillStyle = '#334155'; x.fillRect(ax, gy - 260 * u, 560 * u, 220 * u);
      x.fillStyle = '#475569'; x.beginPath(); x.moveTo(ax - 20 * u, gy - 260 * u); x.lineTo(ax + 280 * u, gy - 330 * u); x.lineTo(ax + 580 * u, gy - 260 * u); x.fill();
      x.fillStyle = '#0f172a'; x.fillRect(ax + 330 * u, gy - 180 * u, 180 * u, 140 * u);
      x.fillStyle = 'rgba(254,240,138,.35)'; x.fillRect(ax + 340 * u, gy - 170 * u, 160 * u, 130 * u);
      x.fillStyle = '#0284c7'; x.fillRect(ax + 40 * u, gy - 240 * u, 240 * u, 46 * u);
      x.fillStyle = '#fff'; x.font = `800 ${26 * u}px Inter,sans-serif`; x.textAlign = 'center'; x.fillText('ALMACÉN', ax + 160 * u, gy - 208 * u);
    }
    // puerto (destino): garita, grúas pórtico, contenedores apilados, barco y mar
    const P = L - 460 * u - cam;
    if (P < w + 900 * u) {
      x.fillStyle = `rgba(${lerp(8, 40, amanecer)},${lerp(30, 90, amanecer)},${lerp(60, 140, amanecer)},1)`; x.fillRect(P + 120 * u, gy - 40 * u, 2000 * u, 40 * u);
      x.fillStyle = '#1f2937'; x.beginPath(); x.moveTo(P + 230 * u, gy - 52 * u); x.lineTo(P + 900 * u, gy - 52 * u); x.lineTo(P + 860 * u, gy - 10 * u); x.lineTo(P + 250 * u, gy - 10 * u); x.fill();
      const cols = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e', '#a855f7', '#0ea5e9'];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { x.fillStyle = cols[(i + j * 2) % 6]; x.fillRect(P + (270 + i * 64) * u, gy - (80 + j * 28) * u, 60 * u, 26 * u); }
      for (let c = 0; c < 2; c++) { const gx = P + (300 + c * 300) * u; x.strokeStyle = '#f59e0b'; x.lineWidth = 7 * u;
        x.beginPath(); x.moveTo(gx, gy - 40 * u); x.lineTo(gx, gy - 330 * u); x.moveTo(gx + 90 * u, gy - 40 * u); x.lineTo(gx + 90 * u, gy - 330 * u);
        x.moveTo(gx - 160 * u, gy - 320 * u); x.lineTo(gx + 260 * u, gy - 320 * u); x.stroke(); }
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.fillStyle = cols[(i * 2 + j) % 6]; x.fillRect(P - (260 - i * 64) * u, gy - (66 + j * 28) * u, 60 * u, 26 * u); }
      x.fillStyle = '#64748b'; x.fillRect(P + 30 * u, gy - 210 * u, 12 * u, 170 * u); x.fillRect(P + 170 * u, gy - 210 * u, 12 * u, 170 * u);
      x.fillStyle = '#475569'; x.fillRect(P + 24 * u, gy - 214 * u, 164 * u, 8 * u);
      x.fillStyle = '#0284c7'; x.fillRect(P + 20 * u, gy - 240 * u, 172 * u, 40 * u);
      x.fillStyle = '#fff'; x.font = `800 ${18 * u}px Inter,sans-serif`; x.textAlign = 'center'; x.fillText('PUERTO', P + 106 * u, gy - 213 * u);
      x.fillStyle = k > 0.92 ? '#22c55e' : '#ef4444'; x.beginPath(); x.arc(P + 36 * u, gy - 190 * u, 7 * u, 0, 7); x.fill();
      // pluma de la garita: gira sobre su base (caja de control) y sube suavemente cuando el camión se detiene
      const ab = -Math.PI / 2 * ease((k - 0.9) / 0.07), bx0 = P + 14 * u, by0 = gy - 92 * u;
      x.fillStyle = '#e2e8f0'; x.fillRect(bx0 - 14 * u, by0 - 4 * u, 28 * u, 56 * u);
      x.save(); x.translate(bx0, by0); x.rotate(ab);
      for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ef4444'; x.fillRect(i * 25 * u, -4 * u, 25 * u, 8 * u); }
      x.restore();
      x.fillStyle = '#334155'; x.beginPath(); x.arc(bx0, by0, 6 * u, 0, 7); x.fill();
    }
    camion(tx - cam, gy + 40 * u, u, tx, el);
    x.globalAlpha = base; x.globalAlpha = 1;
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

/* Pantalla encendida durante la presentación: en la APK con la ventana de Android (FLAG_KEEP_SCREEN_ON);
   en el navegador con Wake Lock, que se pierde al ocultar la página y se vuelve a pedir al regresar. */
function pantallaEncendida() {
  if (window.AndroidPantalla) { try { AndroidPantalla.mantener(true); } catch { /* */ } return () => { try { AndroidPantalla.mantener(false); } catch { /* */ } }; }
  if (!navigator.wakeLock) return () => {};
  let lock = null, activo = true;
  const pedir = async () => { if (!activo || document.hidden) return; try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } };
  const vis = () => { if (!document.hidden && activo) pedir(); };
  document.addEventListener('visibilitychange', vis); pedir();
  return () => { activo = false; document.removeEventListener('visibilitychange', vis); lock?.release().catch(() => {}); lock = null; };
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
    const soltarPantalla = pantallaEncendida();
    const capa = (n) => ix.querySelector(`[data-c="${n}"]`);
    let fin = false, audio = null, parar = null; const timers = [];
    const en = (ms, fn) => timers.push(setTimeout(fn, ms));
    const terminar = () => {
      if (fin) return; fin = true; timers.forEach(clearTimeout); audio?.parar();
      soltarPantalla(); ix.classList.add('fuera'); setTimeout(() => { parar?.(); ix.remove(); st.remove(); resolve(); }, 1100);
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
