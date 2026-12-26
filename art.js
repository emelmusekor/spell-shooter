/* 스펠링 슈터 — 그리기 (배경·글자벌레·배·효과). 연출 난수는 Math.random 만 써요. */
(function (root) {
'use strict';
var W = 800, H = 560; // 세로 화면에서는 frame 이 SS 의 크기로 바꿔요
var SHIPS = [
  { id: 's0', name: '샛별호', cost: 0, body: '#f4f6ff', trim: '#4d7cff', glow: '#9fd0ff', fin: 1 },
  { id: 's1', name: '번개호', cost: 80, body: '#ffe14d', trim: '#ff7a1a', glow: '#fff3a0', fin: 2 },
  { id: 's2', name: '고래호', cost: 200, body: '#5fd0ff', trim: '#1a5bbf', glow: '#b8f0ff', fin: 3 },
  { id: 's3', name: '무지개호', cost: 400, body: '#ff8ad8', trim: '#7a3cff', glow: '#ffd0f4', fin: 4 },
  { id: 's4', name: '용호', cost: 700, body: '#53e08a', trim: '#0f7a43', glow: '#c6ffd8', fin: 5 },
  { id: 's5', name: '황금호', cost: 1100, body: '#ffd34d', trim: '#a86b00', glow: '#fff6c0', fin: 6 }
];
var BUG4 = ['#ff6fa8', '#ffb340', '#59d98e', '#5fb2ff'], BUG6 = ['#8f9cff', '#4fe3e0', '#ff7ad9', '#c4ff6a'];
var FX = [], shake = 0, flashA = 0, flashC = '#fff', stars = [], clouds = [];
for (var i = 0; i < 90; i++) stars.push({ x: Math.random(), y: Math.random() * 0.8, r: Math.random() * 1.6 + 0.4, p: Math.random() * 6 });
for (var j = 0; j < 6; j++) clouds.push({ x: Math.random(), y: 0.12 + Math.random() * 0.45, s: 0.6 + Math.random() * 0.9, v: 0.004 + Math.random() * 0.006 });

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ---------- 배경 ---------- */
function sky(c, w, h, g, t) {
  var gr = c.createLinearGradient(0, 0, 0, h);
  if (g === 4) { gr.addColorStop(0, '#2b1660'); gr.addColorStop(0.55, '#8a2f86'); gr.addColorStop(0.85, '#ff7a6b'); gr.addColorStop(1, '#ffbf73'); }
  else { gr.addColorStop(0, '#040a22'); gr.addColorStop(0.6, '#0f2257'); gr.addColorStop(1, '#2a3f8f'); }
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  stars.forEach(function (s) {
    var a = (g === 4 ? 0.55 : 0.85) * (0.5 + 0.5 * Math.sin(t * 2 + s.p));
    if (g === 4 && s.y > 0.45) return;
    c.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')'; c.beginPath(); c.arc(s.x * w, s.y * h, s.r, 0, 6.28); c.fill();
  });
  if (g === 6) { // 성운
    var n = c.createRadialGradient(w * 0.75, h * 0.25, 10, w * 0.75, h * 0.25, h * 0.6);
    n.addColorStop(0, 'rgba(255,90,200,.20)'); n.addColorStop(1, 'rgba(255,90,200,0)'); c.fillStyle = n; c.fillRect(0, 0, w, h);
    var n2 = c.createRadialGradient(w * 0.15, h * 0.55, 10, w * 0.15, h * 0.55, h * 0.5);
    n2.addColorStop(0, 'rgba(80,230,255,.16)'); n2.addColorStop(1, 'rgba(80,230,255,0)'); c.fillStyle = n2; c.fillRect(0, 0, w, h);
    // 멀리 있는 행성
    c.fillStyle = '#3550a8'; c.beginPath(); c.arc(w * 0.86, h * 0.16, Math.min(w, h) * 0.07, 0, 6.28); c.fill();
    c.strokeStyle = 'rgba(160,200,255,.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(w * 0.86, h * 0.16, Math.min(w, h) * 0.12, Math.min(w, h) * 0.025, -0.3, 0, 6.28); c.stroke();
  } else { // 큰 달과 구름
    c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(w * 0.82, h * 0.18, Math.min(w, h) * 0.06, 0, 6.28); c.fill();
    clouds.forEach(function (cl) {
      var x = ((cl.x + t * cl.v) % 1.3 - 0.15) * w, y = cl.y * h, s = cl.s * Math.min(w, h) * 0.06;
      c.fillStyle = 'rgba(255,190,220,.22)';
      c.beginPath(); c.arc(x, y, s, 0, 6.28); c.arc(x + s * 1.1, y - s * 0.3, s * 1.2, 0, 6.28); c.arc(x + s * 2.3, y, s * 0.9, 0, 6.28); c.fill();
    });
  }
}
function ground(c, w, gy, h, g, t) {
  if (g === 4) { // 지붕이 알록달록한 작은 마을
    c.fillStyle = '#3a1f5c'; c.fillRect(0, gy, w, h - gy);
    var cols = ['#ff8fb1', '#ffd166', '#7be0c3', '#9db8ff'];
    for (var x = -20, k = 0; x < w + 40; x += 54, k++) {
      var hh = 22 + (k * 37 % 19), bx = x + (k * 13 % 11);
      c.fillStyle = '#4b2a72'; c.fillRect(bx, gy - hh, 40, hh + 2);
      c.fillStyle = cols[k % 4]; c.beginPath(); c.moveTo(bx - 5, gy - hh); c.lineTo(bx + 20, gy - hh - 18); c.lineTo(bx + 45, gy - hh); c.fill();
      c.fillStyle = (k + Math.floor(t * 0.5)) % 3 ? '#ffe9a6' : '#6b4a90'; c.fillRect(bx + 14, gy - hh + 7, 10, 9);
    }
  } else { // 기지 돔
    c.fillStyle = '#1a2450'; c.fillRect(0, gy, w, h - gy);
    for (var x2 = 10, k2 = 0; x2 < w + 60; x2 += 92, k2++) {
      var r = 20 + (k2 * 23 % 14);
      c.fillStyle = '#28366e'; c.beginPath(); c.arc(x2, gy + 2, r, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(120,220,255,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(x2, gy + 2, r, Math.PI, 0); c.stroke();
      c.fillStyle = (k2 + Math.floor(t)) % 2 ? '#62e6ff' : '#ff7ad9'; c.beginPath(); c.arc(x2, gy - r - 4, 3, 0, 6.28); c.fill();
    }
  }
}

/* ---------- 글자벌레 ---------- */
function bug(c, e, g, t, glow, kind) {
  var col = (g === 4 ? BUG4 : BUG6)[e.kind], x = e.x, y = e.y;
  var flap = Math.sin(t * 14 + e.ph) * 0.5;
  if (glow) { c.fillStyle = 'rgba(255,230,90,' + (0.35 + 0.25 * Math.sin(t * 10)).toFixed(2) + ')'; c.beginPath(); c.arc(x, y, 36, 0, 6.28); c.fill(); }
  if (kind === 'spell') {
    // 날개
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.save(); c.translate(x - 18, y - 8); c.rotate(-0.6 + flap); c.beginPath(); c.ellipse(-8, 0, 13, 7, 0, 0, 6.28); c.fill(); c.restore();
    c.save(); c.translate(x + 18, y - 8); c.rotate(0.6 - flap); c.beginPath(); c.ellipse(8, 0, 13, 7, 0, 0, 6.28); c.fill(); c.restore();
    // 몸
    var gr = c.createRadialGradient(x - 7, y - 9, 4, x, y, 26);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, col); gr.addColorStop(1, shade(col, -0.35));
    c.fillStyle = e.flash > 0 ? '#ff4040' : gr;
    c.beginPath(); c.arc(x, y, 24, 0, 6.28); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
    // 더듬이
    c.strokeStyle = shade(col, -0.4); c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 7, y - 22); c.quadraticCurveTo(x - 12, y - 34, x - 16, y - 33); c.moveTo(x + 7, y - 22); c.quadraticCurveTo(x + 12, y - 34, x + 16, y - 33); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(x - 16, y - 33, 3, 0, 6.28); c.arc(x + 16, y - 33, 3, 0, 6.28); c.fill();
    // 배의 글자
    c.font = 'bold 30px Verdana, Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 5; c.strokeStyle = 'rgba(30,10,50,.75)'; c.strokeText(e.ch, x, y + 2);
    c.fillStyle = '#fff'; c.fillText(e.ch, x, y + 2);
  } else {
    var w = e.w, h = e.h;
    // 낱말 캡슐 비행체
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.save(); c.translate(x - w / 2 + 6, y - h / 2 + 4); c.rotate(-0.5 + flap * 0.6); c.beginPath(); c.ellipse(-6, -4, 11, 5, 0, 0, 6.28); c.fill(); c.restore();
    c.save(); c.translate(x + w / 2 - 6, y - h / 2 + 4); c.rotate(0.5 - flap * 0.6); c.beginPath(); c.ellipse(6, -4, 11, 5, 0, 0, 6.28); c.fill(); c.restore();
    var g2 = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    g2.addColorStop(0, shade(col, 0.35)); g2.addColorStop(1, shade(col, -0.3));
    c.fillStyle = e.flash > 0 ? '#ff4040' : g2; rr(c, x - w / 2, y - h / 2, w, h, h / 2); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 8, y - h / 2 - 2, 4.5, 0, 6.28); c.arc(x + 8, y - h / 2 - 2, 4.5, 0, 6.28); c.fill();
    c.fillStyle = '#222'; c.beginPath(); c.arc(x - 8 + Math.sin(t * 2 + e.ph), y - h / 2 - 1, 2.2, 0, 6.28); c.arc(x + 8 + Math.sin(t * 2 + e.ph), y - h / 2 - 1, 2.2, 0, 6.28); c.fill();
    var fs = Math.min(22, (w - 16) / Math.max(1, e.ch.length) * 1.7);
    c.font = 'bold ' + fs.toFixed(0) + 'px Verdana, Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = 'rgba(20,10,40,.7)'; c.strokeText(e.ch, x, y + 2);
    c.fillStyle = '#fff'; c.fillText(e.ch, x, y + 2);
  }
  if (kind === 'spell') { // 눈
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 8, y - 15, 5, 0, 6.28); c.arc(x + 8, y - 15, 5, 0, 6.28); c.fill();
    c.fillStyle = '#1a1030'; c.beginPath(); c.arc(x - 8, y - 14.5, 2.4, 0, 6.28); c.arc(x + 8, y - 14.5, 2.4, 0, 6.28); c.fill();
  }
  if (e.res || e.q) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.setLineDash([5, 5]); c.lineWidth = 2; c.beginPath(); c.arc(x, y, kind === 'spell' ? 31 : e.w / 2 + 6, 0, 6.28); c.stroke(); c.setLineDash([]); }
}
function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}

/* ---------- 배 ---------- */
function ship(c, sk, x, y, s, tilt, t) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate((tilt || 0) * 0.18);
  // 불꽃
  var fl = 10 + Math.sin((t || 0) * 40) * 4;
  var fg = c.createLinearGradient(0, 14, 0, 30 + fl); fg.addColorStop(0, sk.glow); fg.addColorStop(1, 'rgba(255,120,40,0)');
  c.fillStyle = fg; c.beginPath(); c.moveTo(-9, 14); c.lineTo(0, 30 + fl); c.lineTo(9, 14); c.fill();
  // 날개
  c.fillStyle = sk.trim;
  c.beginPath(); c.moveTo(-10, -2); c.lineTo(-34, 16); c.lineTo(-30, 22); c.lineTo(-8, 14); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(10, -2); c.lineTo(34, 16); c.lineTo(30, 22); c.lineTo(8, 14); c.closePath(); c.fill();
  if (sk.fin >= 3) { c.beginPath(); c.moveTo(-22, 8); c.lineTo(-26, -8); c.lineTo(-18, 6); c.fill(); c.beginPath(); c.moveTo(22, 8); c.lineTo(26, -8); c.lineTo(18, 6); c.fill(); }
  if (sk.fin === 5) { c.fillStyle = sk.body; c.beginPath(); c.moveTo(-6, 16); c.lineTo(-14, 30); c.lineTo(-2, 18); c.fill(); c.beginPath(); c.moveTo(6, 16); c.lineTo(14, 30); c.lineTo(2, 18); c.fill(); }
  // 몸
  var bg = c.createLinearGradient(-14, 0, 14, 0); bg.addColorStop(0, shade(sk.body, -0.25)); bg.addColorStop(0.5, sk.body); bg.addColorStop(1, shade(sk.body, -0.3));
  c.fillStyle = bg; c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(14, -18, 15, 6, 11, 18); c.lineTo(-11, 18); c.bezierCurveTo(-15, 6, -14, -18, 0, -30); c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
  // 창
  c.fillStyle = sk.fin === 4 ? '#fff' : '#20305a'; c.beginPath(); c.ellipse(0, -8, 6, 9, 0, 0, 6.28); c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-2, -11, 2, 3.5, 0, 0, 6.28); c.fill();
  if (sk.fin === 4) { ['#ff5a5a', '#ffb340', '#ffe14d', '#59d98e', '#5fb2ff'].forEach(function (cc, i) { c.fillStyle = cc; c.fillRect(-11 + i * 4.4, 10, 4.4, 5); }); }
  if (sk.fin === 6) { c.fillStyle = '#fff'; c.beginPath(); for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * 1.2566; c.lineTo(Math.cos(a) * 5, 8 + Math.sin(a) * 5); a += 0.628; c.lineTo(Math.cos(a) * 2.2, 8 + Math.sin(a) * 2.2); } c.fill(); }
  if (sk.fin === 2) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(2, 2); c.lineTo(-4, 10); c.lineTo(0, 10); c.lineTo(-2, 16); c.lineTo(5, 7); c.lineTo(1, 7); c.fill(); }
  c.restore();
}

/* ---------- 효과 ---------- */
function burst(x, y, col, n, sp) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = (0.3 + Math.random()) * (sp || 220); FX.push({ k: 'p', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.5 + Math.random() * 0.4, c: col, r: 2 + Math.random() * 3 }); } }
function text(x, y, s, col, big) { FX.push({ k: 't', x: x, y: y, s: s, c: col, l: 1.1, big: big }); }
function ring(x, y, col, r) { FX.push({ k: 'r', x: x, y: y, c: col, l: 0.5, r: r || 60 }); }
function flee(x, y, ch, kind) { FX.push({ k: 'f', x: x, y: y, vx: (x - W / 2) * 1.5 + (Math.random() - 0.5) * 200, vy: -220 - Math.random() * 150, ch: ch, l: 0.9, kind: kind }); }
function launch(x, y, to) { FX.push({ k: 'm', x: x, y: y, vx: 0, vy: -(y + 120) / 0.95, l: 0.95, s: to }); } // 친구에게 날아가는 별똥별
function doShake(v) { shake = Math.max(shake, v); }
function doFlash(col, a) { flashC = col; flashA = a; }
function stepFx(dt) {
  for (var i = FX.length - 1; i >= 0; i--) { var f = FX[i]; f.l -= dt; if (f.l <= 0) { FX.splice(i, 1); continue; }
    if (f.k === 'p' || f.k === 'f') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.k === 'p' ? 300 : 500) * dt; }
    if (f.k === 'm') f.y += f.vy * dt;
    if (f.k === 't') f.y -= 40 * dt; }
  shake *= Math.pow(0.02, dt); if (shake < 0.3) shake = 0; flashA = Math.max(0, flashA - dt * 2.2);
}
function drawFx(c, g) {
  FX.forEach(function (f) {
    var a = Math.min(1, f.l * 2);
    if (f.k === 'p') { c.globalAlpha = a; c.fillStyle = f.c; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.28); c.fill(); }
    else if (f.k === 'r') { c.globalAlpha = f.l * 2; c.strokeStyle = f.c; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, f.r * (1.2 - f.l * 2) + 10, 0, 6.28); c.stroke(); }
    else if (f.k === 't') { c.globalAlpha = a; c.font = 'bold ' + (f.big ? 34 : 22) + 'px "Malgun Gothic", Verdana, sans-serif'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(f.s, f.x, f.y); c.fillStyle = f.c; c.fillText(f.s, f.x, f.y); }
    else if (f.k === 'f') { c.globalAlpha = a; c.save(); c.translate(f.x, f.y); c.rotate((0.9 - f.l) * 6); c.fillStyle = (g === 4 ? BUG4 : BUG6)[f.kind]; c.beginPath(); c.arc(0, 0, 16, 0, 6.28); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 16px Verdana'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f.ch.slice(0, 4), 0, 1); c.restore(); }
  });
  c.globalAlpha = 1;
}

/* ---------- 별똥별(반 대결) ---------- */
function meteor(c, x, y, vx, vy, t) {
  c.save(); c.translate(x, y); c.save(); c.rotate(Math.atan2(-vy, -vx)); // 꼬리는 지나온 쪽으로
  var g = c.createLinearGradient(0, 0, 100, 0); g.addColorStop(0, 'rgba(255,225,110,.8)'); g.addColorStop(1, 'rgba(255,225,110,0)'); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -15); c.lineTo(66, -11); c.lineTo(40, -5); c.lineTo(100, 0); c.lineTo(40, 5); c.lineTo(72, 11); c.lineTo(0, 15); c.closePath(); c.fill(); c.restore();
  c.rotate(Math.sin(t * 5) * 0.3); c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 12.5 : 23; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
  c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#8a4b00'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffd53d'; c.stroke(); c.fillStyle = '#ffd53d'; c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-6, -1, 4.4, 0, 6.28); c.arc(6, -1, 4.4, 0, 6.28); c.fill(); c.fillStyle = '#3a2200'; c.beginPath(); c.arc(-5.4, 0, 2.3, 0, 6.28); c.arc(6.6, 0, 2.3, 0, 6.28); c.fill();
  c.restore();
}
/* 이름표: sk 가 있으면 보낸 친구의 우주선도 함께 */
function tag(c, x, y, name, sk) {
  name = String(name); if (name.length > 9) name = name.slice(0, 8) + '…';
  var fs = Math.max(16, 14 / view.sc), h = fs * 1.6, ic = sk ? fs * 1.35 : 0; c.font = 'bold ' + fs.toFixed(1) + 'px "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  var w = c.measureText(name).width + ic + fs * 0.9; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
  rr(c, x - w / 2, y - h / 2, w, h, h / 2); c.fillStyle = '#fffdf4'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#2a1450'; c.stroke();
  if (sk) ship(c, sk, x - w / 2 + fs * 0.45 + ic * 0.42, y - fs * 0.06, fs / 44, 0, 0);
  c.fillStyle = '#2a1450'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(name, x - w / 2 + fs * 0.45 + ic, y + 1);
}

/* ---------- 대장 우주선 ---------- */
function boss(c, B, t, g) {
  if (!B || B.dead) return;
  var x = W / 2 + Math.sin(t * 0.7) * 120, y = 62 + Math.sin(t * 1.3) * 5;
  c.save(); c.translate(x, y);
  if (B.hit > 0) c.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6);
  var base = B.angry ? '#ff5a6e' : (g === 4 ? '#b06cff' : '#6c7dff');
  c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.ellipse(0, 22, 120, 14, 0, 0, 6.28); c.fill();
  var gr = c.createLinearGradient(0, -30, 0, 30); gr.addColorStop(0, shade(base, 0.4)); gr.addColorStop(1, shade(base, -0.45));
  c.fillStyle = B.hit > 0.5 ? '#fff' : gr; c.beginPath(); c.ellipse(0, 6, 110, 26, 0, 0, 6.28); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.stroke();
  c.fillStyle = 'rgba(200,240,255,.85)'; c.beginPath(); c.ellipse(0, -10, 46, 30, 0, Math.PI, 0); c.fill();
  for (var i = -3; i <= 3; i++) { c.fillStyle = (Math.floor(t * 6) + i) % 2 ? '#ffe14d' : '#62e6ff'; c.beginPath(); c.arc(i * 28, 14, 5, 0, 6.28); c.fill(); }
  // 눈
  c.fillStyle = '#20184a'; c.beginPath(); c.arc(-14, -16, 6, 0, 6.28); c.arc(14, -16, 6, 0, 6.28); c.fill();
  if (B.angry) { c.strokeStyle = '#20184a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-24, -28); c.lineTo(-6, -22); c.moveTo(24, -28); c.lineTo(6, -22); c.stroke(); }
  c.restore();
  // 체력 막대
  var bw = 220, f = B.hp / B.max;
  c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, W / 2 - bw / 2, 8, bw, 12, 6); c.fill();
  c.fillStyle = B.angry ? '#ff5a6e' : '#ffcf3f'; rr(c, W / 2 - bw / 2 + 2, 10, Math.max(0, (bw - 4) * f), 8, 4); c.fill();
}

/* ---------- 한 장면 ---------- */
var view = { sc: 1, ox: 0, oy: 0, cw: 0, ch: 0 };
function frame(cv, S, t, skin, dt) {
  var c = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  var cw = cv.clientWidth, ch = cv.clientHeight;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  W = root.SS.W; H = root.SS.H;
  var sc = Math.min(cw / W, ch / H), ox = (cw - W * sc) / 2, oy = ch - H * sc;
  view = { sc: sc, ox: ox, oy: oy, cw: cw, ch: ch };
  stepFx(dt);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  var g = S.g;
  sky(c, cw, ch, g, t);
  ground(c, cw, oy + (H - 26) * sc, ch, g, t);
  var sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0;
  c.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (ox + sx), dpr * (oy + sy));
  // 위험선
  var low = -1e9; S.enemies.forEach(function (e) { if (e.alive) low = Math.max(low, e.y + e.h / 2); });
  var near = Math.max(0, Math.min(1, (low - (S.DANGER - 170)) / 170));
  c.strokeStyle = 'rgba(255,' + (200 - near * 160 | 0) + ',90,' + (0.3 + near * 0.6 + (near > 0.6 ? 0.2 * Math.sin(t * 16) : 0)).toFixed(2) + ')';
  c.lineWidth = 3; c.setLineDash([14, 10]); c.lineDashOffset = -t * 30; c.beginPath(); c.moveTo(0, S.DANGER); c.lineTo(W, S.DANGER); c.stroke(); c.setLineDash([]);
  if (near > 0.5) { var dg = c.createLinearGradient(0, S.DANGER - 60, 0, S.DANGER); dg.addColorStop(0, 'rgba(255,60,60,0)'); dg.addColorStop(1, 'rgba(255,60,60,' + (0.25 * near).toFixed(2) + ')'); c.fillStyle = dg; c.fillRect(0, S.DANGER - 60, W, 60); }
  boss(c, S.boss, t, g);
  // 편대
  var kind = S.cur ? S.cur.kind : 'spell', need = S.cur ? S.cur.seq[S.pend] : null;
  var showHelp = S.help > 0 || (S.mist >= 2);
  if (S.charge) { var cx0 = null; if (S.charge.boss) cx0 = { x: W / 2 + Math.sin(S.t * 0.7) * 120, y: 80 }; else S.enemies.forEach(function (e) { if (e.id === S.charge.id && e.alive) cx0 = e; });
    if (cx0) { var ca = 0.35 + 0.35 * Math.sin(t * 30); c.fillStyle = 'rgba(255,60,40,' + ca.toFixed(2) + ')'; c.beginPath(); c.arc(cx0.x, cx0.y + 24, 12 + (0.55 - S.charge.t) * 20, 0, 6.28); c.fill(); } }
  if (S.live) { // 별똥별은 오는 것도 가는 것도 글자벌레 뒤로 지나가요
    FX.forEach(function (f) { if (f.k === 'm') { meteor(c, f.x, f.y, f.vx, f.vy, t); tag(c, f.x, f.y - 44, '→ ' + f.s); } });
    S.live.stars.forEach(function (m) { meteor(c, m.x, m.y, m.vx, m.vy, t); tag(c, m.x, m.y + 42, m.by, SHIPS[m.v] || SHIPS[0]); });
  }
  var dim = S.live && S.live.lock > 0; // 대결에서 정답을 보는 동안에는 지금 쏠 벌레만 밝게
  S.enemies.forEach(function (e) { if (e.flash > 0) e.flash -= dt * 2.5; if (e.alive) { var on = showHelp && !e.res && need != null && e.ch === need.toLowerCase() && S.help > 0; if (dim && !on) c.globalAlpha = 0.45; bug(c, e, g, t, on, kind); c.globalAlpha = 1; } });
  if (S.kbSel != null) S.enemies.concat(S.live ? S.live.stars : []).forEach(function (e) { if (e.id === S.kbSel && e.alive) { var rw = kind === 'spell' ? 32 : e.w / 2 + 8; c.strokeStyle = '#fff'; c.lineWidth = 3; var k = 10; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var px = e.x + q[0] * rw, py = e.y + q[1] * (kind === 'spell' ? 32 : e.h / 2 + 8); c.beginPath(); c.moveTo(px, py - q[1] * k); c.lineTo(px, py); c.lineTo(px - q[0] * k, py); c.stroke(); }); } });
  if (S.hurry && S.form && Math.sin(t * 12) > 0) { c.fillStyle = 'rgba(255,60,60,.07)'; c.fillRect(0, 0, W, S.DANGER); }
  // 총알
  S.shots.forEach(function (s) {
    var col = g === 4 ? '#fff28a' : '#7ff3ff';
    c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 12;
    c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y + 22); c.stroke(); c.shadowBlur = 0;
  });
  // 폭탄
  S.bombs.forEach(function (b) {
    var gr = c.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, 10); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(0.4, '#ff7a3c'); gr.addColorStop(1, '#a01e3c');
    c.fillStyle = gr; c.beginPath(); c.arc(b.x, b.y, 9, 0, 6.28); c.fill();
    c.fillStyle = 'rgba(255,150,60,.35)'; c.beginPath(); c.arc(b.x - b.vx * 0.03, b.y - 12, 5, 0, 6.28); c.fill();
  });
  // 보급 상자
  S.caps.forEach(function (cp) {
    var col = cp.type === 'shield' ? '#5fb2ff' : cp.type === 'slow' ? '#59d98e' : '#ffcf3f';
    c.save(); c.translate(cp.x, cp.y); c.rotate(Math.sin(t * 5) * 0.2);
    c.fillStyle = col; rr(c, -18, -14, 36, 28, 9); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 16px Verdana'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (cp.type === 'shield') { c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, 8, 0, 6.28); c.stroke(); }
    else if (cp.type === 'slow') { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 8, 0, 6.28); c.moveTo(0, 0); c.lineTo(0, -6); c.moveTo(0, 0); c.lineTo(4, 2); c.stroke(); }
    else c.fillText('x2', 0, 1);
    c.restore();
  });
  // 배
  var sh = S.ship, blink = S.inv > 0 && Math.sin(t * 30) > 0;
  if (!blink) ship(c, skin, sh.x, S.SHIP_Y, 1.15, sh.tilt, t);
  if (S.shield) { c.strokeStyle = 'rgba(120,220,255,' + (0.55 + 0.2 * Math.sin(t * 5)).toFixed(2) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(sh.x, S.SHIP_Y, 40, 0, 6.28); c.stroke(); c.fillStyle = 'rgba(120,220,255,.08)'; c.fill(); }
  if (sh.aim != null) { var te = null; S.enemies.concat(S.live ? S.live.stars : []).forEach(function (e) { if (e.id === sh.aim && e.alive) te = e; }); if (te) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([4, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(sh.x, S.SHIP_Y - 34); c.lineTo(te.x, te.y + 26); c.stroke(); c.setLineDash([]); } }
  if (S.slow > 0) { c.fillStyle = 'rgba(89,217,142,.10)'; c.fillRect(0, 0, W, S.DANGER); }
  drawFx(c, g);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (flashA > 0) { c.globalAlpha = flashA; c.fillStyle = flashC; c.fillRect(0, 0, cw, ch); c.globalAlpha = 1; }
}
function toWorld(px, py) { return { x: (px - view.ox) / view.sc, y: (py - view.oy) / view.sc }; }

/* 시작 화면 배경: 편대가 떠다니고 배가 쏘는 장면 */
var demo = { t: 0, shots: [] };
function titleBg(cv, g, skin, dt) {
  var c = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth, ch = cv.clientHeight;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  demo.t += dt; var t = demo.t;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  sky(c, cw, ch, g, t);
  ground(c, cw, ch - 34, ch, g, t);
  var word = g === 4 ? 'abcdefgh' : 'spelling';
  var phone = cw <= 560 || ch <= 480; // 휴대폰은 단원 목록·링크와 겹치지 않게 글자벌레를 빼고 배는 왼쪽 아래에
  for (var i = 0; i < word.length && !phone; i++) {
    // 제목과 겹치지 않게 좌우 가장자리에만
    var side = i < 4 ? 0 : 1, k2 = i % 4;
    var x = side ? cw - 48 : 48, y = ch * 0.3 + k2 * ch * 0.13 + Math.sin(t * 2 + i) * 6;
    if (cw < 1200) { y = ch * 0.84 - (k2 % 2) * 40; x = side ? cw - 32 - k2 * 50 : 32 + k2 * 50; }
    c.globalAlpha = 0.45; bug(c, { x: x, y: y, ch: word[i], kind: i % 4, ph: i, flash: 0 }, g, t, false, 'spell'); c.globalAlpha = 1;
  }
  if (phone && ch > 480) ship(c, skin, 36, ch - 70 + Math.sin(t * 1.6) * 4, 0.9, 0, t);
  else if (!phone) ship(c, skin, cw * 0.38 + Math.sin(t * 0.8) * cw * 0.24, ch - 62, 1.3, Math.cos(t * 0.8) * 0.6, t);
}

root.AR = { SHIPS: SHIPS, frame: frame, toWorld: toWorld, ship: ship, titleBg: titleBg, burst: burst, text: text, ring: ring, flee: flee, launch: launch, shake: doShake, flash: doFlash, clearFx: function () { FX.length = 0; shake = 0; flashA = 0; }, view: function () { return view; } };
})(window);
