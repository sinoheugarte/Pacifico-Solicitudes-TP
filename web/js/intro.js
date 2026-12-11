// Presentación de entrada (≈15 s): aurora y partículas, logo, el recorrido de una solicitud
// (Solicitud → Aprobación → Transportista → Puerto) con un camión que cruza la ruta, y cierre con el título.
// Banda sonora sintetizada con Web Audio (se activa con el botón de sonido). Un toque o una tecla la saltan.
// Se muestra una vez por sesión del navegador.

const DURACION = 15500;
const CSS = `
.ix{position:fixed;inset:0;z-index:1000;overflow:hidden;cursor:pointer;color:#fff;background:#02060f;font-family:Inter,system-ui,sans-serif;transition:opacity .9s ease,transform 1.1s cubic-bezier(.32,.72,0,1)}
.ix.fuera{opacity:0;transform:scale(1.06);pointer-events:none}
.ix canvas{position:absolute;inset:0;width:100%;height:100%}
.ix .aur{position:absolute;inset:-20%;filter:blur(40px);opacity:.75}
.ix .aur i{position:absolute;border-radius:50%;animation:ixf 9s ease-in-out infinite alternate}
.ix .aur i:nth-child(1){width:55vmax;height:55vmax;left:0;top:-5%;background:radial-gradient(circle,#1d4ed8,transparent 65%)}
.ix .aur i:nth-child(2){width:50vmax;height:50vmax;right:-5%;top:15%;background:radial-gradient(circle,#0891b2,transparent 65%);animation-delay:-3s}
.ix .aur i:nth-child(3){width:45vmax;height:45vmax;left:30%;bottom:-15%;background:radial-gradient(circle,#6d28d9,transparent 65%);animation-delay:-6s}
@keyframes ixf{to{transform:translate(6%,-8%) scale(1.15)}}
.ix .logo{position:absolute;left:50%;top:50%;width:140px;height:140px;margin:-70px 0 0 -70px;border-radius:38px;display:grid;place-items:center;
 background:linear-gradient(135deg,#1e40af,#0284c7 55%,#06b6d4);box-shadow:0 0 0 1px rgba(255,255,255,.25) inset,0 30px 80px -10px rgba(14,165,233,.8),0 0 120px 20px rgba(56,189,248,.35);
 animation:ixli 1.5s cubic-bezier(.34,1.56,.64,1) .3s both,ixls 1.2s cubic-bezier(.65,0,.35,1) 2.8s forwards}
.ix .logo img{width:96px;height:96px;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,.35))}
.ix .logo:after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);background-size:250% 100%;animation:ixbr 1.4s ease 1.4s both}
@keyframes ixli{from{opacity:0;transform:scale(.3) rotate(-25deg)}to{opacity:1;transform:none}}
@keyframes ixls{to{transform:translateY(-30vh) scale(.62)}}
@keyframes ixbr{from{background-position:150% 0}to{background-position:-60% 0}}
.ix .tit{position:absolute;left:0;right:0;top:50%;text-align:center;transform:translateY(-50%)}
.ix .tit h1{margin:0;font-size:clamp(28px,6vw,64px);font-weight:800;letter-spacing:-.02em;line-height:1.05}
.ix .tit h1 span{display:inline-block;opacity:0;transform:translateY(40px) rotateX(-70deg);animation:ixle .7s cubic-bezier(.2,.9,.3,1.2) both}
.ix .tit p{margin:14px 0 0;font-size:clamp(12px,1.8vw,17px);letter-spacing:.32em;text-transform:uppercase;color:#7dd3fc;opacity:0;animation:ixfi 1s ease both}
@keyframes ixle{to{opacity:1;transform:none}}
@keyframes ixfi{to{opacity:1}}
.ix .e1{animation:ixsale .9s ease 6.3s forwards}
@keyframes ixsale{to{opacity:0;transform:translateY(-50%) scale(.9);filter:blur(6px)}}
.ix .ruta{position:absolute;left:6%;right:6%;top:50%;height:200px;margin-top:-60px;opacity:0;animation:ixfi .8s ease 6.6s forwards,ixsale2 .8s ease 12.2s forwards}
@keyframes ixsale2{to{opacity:0;transform:scale(.95)}}
.ix .nodos{position:absolute;inset:0;display:flex;justify-content:space-between;align-items:flex-start}
.ix .nodo{width:22%;text-align:center;opacity:0;transform:translateY(30px) scale(.8);animation:ixno .8s cubic-bezier(.34,1.56,.64,1) both}
.ix .nodo b{display:grid;place-items:center;width:clamp(56px,9vw,92px);height:clamp(56px,9vw,92px);margin:0 auto 12px;border-radius:28%;font-size:clamp(26px,4vw,42px);
 background:rgba(255,255,255,.06);border:1px solid rgba(125,211,252,.35);box-shadow:0 0 40px -6px rgba(56,189,248,.7),inset 0 0 22px rgba(56,189,248,.25);backdrop-filter:blur(6px)}
.ix .nodo span{display:block;font-weight:700;font-size:clamp(11px,1.6vw,17px)}
.ix .nodo small{display:block;color:#93c5fd;font-size:clamp(9px,1.2vw,12px);margin-top:4px}
@keyframes ixno{to{opacity:1;transform:none}}
.ix .cierre{position:absolute;inset:0;display:grid;place-items:center;text-align:center;opacity:0;animation:ixfi 1s ease 12.6s forwards}
.ix .cierre h2{margin:0;font-size:clamp(30px,6.5vw,70px);font-weight:800;background:linear-gradient(90deg,#e0f2fe,#7dd3fc,#a5b4fc,#e0f2fe);background-size:200%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ixgr 3s linear infinite}
.ix .cierre p{margin:12px 0 0;color:#bae6fd;letter-spacing:.2em;font-size:clamp(11px,1.6vw,15px)}
@keyframes ixgr{to{background-position:200% 0}}
.ix .ctl{position:absolute;right:18px;bottom:18px;display:flex;gap:10px;z-index:3}
.ix .ctl button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:999px;padding:9px 16px;font:600 13px Inter,sans-serif;cursor:pointer;backdrop-filter:blur(8px)}
.ix .bar{position:absolute;left:0;bottom:0;height:3px;background:linear-gradient(90deg,#38bdf8,#818cf8);animation:ixbar ${DURACION}ms linear forwards;z-index:3}
@keyframes ixbar{from{width:0}to{width:100%}}
`;

let audio = null;
function musica() {
  try {
    const C = new (window.AudioContext || window.webkitAudioContext)();
    const master = C.createGain(); master.gain.value = 0.0001; master.connect(C.destination);
    master.gain.exponentialRampToValueAtTime(0.35, C.currentTime + 1.2);
    const rev = C.createConvolver();
    const len = C.sampleRate * 2.5, buf = C.createBuffer(2, len, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
    rev.buffer = buf; const wet = C.createGain(); wet.gain.value = 0.35; rev.connect(wet); wet.connect(master);
    const t0 = C.currentTime + 0.05, BPM = 112, beat = 60 / BPM;
    const nota = (f, t, d, tipo = 'sawtooth', v = 0.08) => {
      const o = C.createOscillator(), g = C.createGain(), fl = C.createBiquadFilter();
      o.type = tipo; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.setValueAtTime(600, t); fl.frequency.exponentialRampToValueAtTime(3200, t + d * 0.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(fl); fl.connect(g); g.connect(master); g.connect(rev); o.start(t); o.stop(t + d + 0.05);
    };
    const bombo = (t) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.4); };
    const acordes = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]];
    const arp = [440, 523.3, 659.3, 784, 659.3, 523.3];
    for (let compas = 0; compas < 7; compas++) {
      const tc = t0 + compas * 4 * beat, ac = acordes[compas % 4];
      ac.forEach((f) => nota(f, tc, 4 * beat, 'sawtooth', 0.035));
      nota(ac[0] / 2, tc, 4 * beat, 'triangle', 0.12);
      if (compas >= 1) for (let b = 0; b < 4; b++) bombo(tc + b * beat);
      if (compas >= 2) for (let k = 0; k < 8; k++) nota(arp[(k + compas) % arp.length] * (ac[0] / 220), tc + k * beat / 2, beat / 2, 'square', 0.025);
    }
    nota(880, t0 + 28 * beat, 3, 'sine', 0.08); nota(1318.5, t0 + 28 * beat, 3, 'sine', 0.05);
    return { parar() { try { master.gain.exponentialRampToValueAtTime(0.0001, C.currentTime + 0.8); setTimeout(() => C.close(), 900); } catch { /* */ } } };
  } catch { return null; }
}

function particulas(cv) {
  const ctx = cv.getContext('2d'); let w, h, raf; const P = [];
  const tam = () => { w = cv.width = innerWidth * devicePixelRatio; h = cv.height = innerHeight * devicePixelRatio; };
  tam(); addEventListener('resize', tam);
  for (let i = 0; i < 140; i++) P.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.3, v: Math.random() * 0.0006 + 0.0002, a: Math.random() * Math.PI * 2 });
  const t0 = performance.now();
  const dib = (t) => {
    const el = t - t0; ctx.clearRect(0, 0, w, h);
    for (const p of P) { p.y -= p.v; p.a += 0.02; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(p.a)); ctx.fillStyle = '#bae6fd';
      ctx.beginPath(); ctx.arc(p.x * w + Math.sin(p.a) * 6, p.y * h, p.r * devicePixelRatio, 0, 7); ctx.fill(); }
    // ruta con el camión (escena 2: 6.6 s – 12.2 s)
    if (el > 6600 && el < 12400) {
      const k = Math.min(1, (el - 7000) / 4600), y = h * 0.5 + Math.min(170, innerHeight * 0.2) * devicePixelRatio, x0 = w * 0.1, x1 = w * 0.9;
      ctx.globalAlpha = 1; ctx.lineWidth = 3 * devicePixelRatio; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(148,163,184,.25)'; ctx.setLineDash([10 * devicePixelRatio, 12 * devicePixelRatio]);
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.setLineDash([]);
      const xs = x0 + (x1 - x0) * Math.max(0, k);
      const gr = ctx.createLinearGradient(x0, 0, xs, 0); gr.addColorStop(0, 'rgba(56,189,248,0)'); gr.addColorStop(1, '#38bdf8');
      ctx.strokeStyle = gr; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 18 * devicePixelRatio;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(xs, y); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.font = `${34 * devicePixelRatio}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`; ctx.textAlign = 'center';
      ctx.save(); ctx.translate(xs, y - 16 * devicePixelRatio); ctx.scale(-1, 1); ctx.fillText('🚚', 0, 0); ctx.restore();
    }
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
    const letras = (t, d0) => [...t].map((c, i) => `<span style="animation-delay:${d0 + i * 0.045}s">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    const ix = document.createElement('div');
    ix.className = 'ix';
    ix.innerHTML = `<div class="aur"><i></i><i></i><i></i></div><canvas></canvas>
      <div class="logo"><img src="img/logo.png" alt=""></div>
      <div class="tit e1"><h1>${letras('Solicitudes de', 3.2)}<br>${letras('Transporte', 3.85)}</h1><p style="animation-delay:4.7s">Pacífico Transportation · Pacífico Despachos</p></div>
      <div class="ruta"><div class="nodos">
        <div class="nodo" style="animation-delay:6.9s"><b>📝</b><span>Solicitud</span><small>Forms · 26 campos</small></div>
        <div class="nodo" style="animation-delay:8.1s"><b>✅</b><span>Aprobación</span><small>Autorizados</small></div>
        <div class="nodo" style="animation-delay:9.3s"><b>🚛</b><span>Transportista</span><small>Orden de servicio</small></div>
        <div class="nodo" style="animation-delay:10.5s"><b>⚓</b><span>Servicio</span><small>Control y reportes</small></div>
      </div></div>
      <div class="cierre"><div><h2>Gestión en tiempo real</h2><p>APROBAR · ASIGNAR · MEDIR</p></div></div>
      <div class="ctl"><button data-son>🔊 Sonido</button><button data-saltar>Saltar ›</button></div><div class="bar"></div>`;
    document.body.appendChild(ix);
    const parar = particulas(ix.querySelector('canvas'));
    let fin = false;
    const terminar = () => {
      if (fin) return; fin = true; audio?.parar(); audio = null;
      ix.classList.add('fuera'); setTimeout(() => { parar(); ix.remove(); st.remove(); resolve(); }, 1000);
    };
    ix.querySelector('[data-son]').addEventListener('click', (e) => { e.stopPropagation(); if (!audio) { audio = musica(); e.target.textContent = '🔈 Sonido activo'; } });
    ix.querySelector('[data-saltar]').addEventListener('click', (e) => { e.stopPropagation(); terminar(); });
    ix.addEventListener('click', terminar);
    addEventListener('keydown', terminar, { once: true });
    setTimeout(terminar, DURACION);
  });
}
