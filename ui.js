/* 스펠링 슈터 — 화면·조작·소리·저장 */
(function () {
'use strict';
var $ = function (s) { return document.querySelector(s); };
var qs = new URLSearchParams(location.search);
var AUTO = qs.get('auto'), ALL = qs.has('all'), FAST = Math.max(1, Math.min(60, +qs.get('fast') || 1)), NOSOUND = qs.has('nosound');
var KEY = 'spell-shooter';
var G = { screen: 'title', S: null, paused: false, last: 0, t: 0, autoRes: [] };

/* ---------- 저장 ---------- */
var P = (function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
P.coins = P.coins || 0; P.own = P.own || ['s0']; P.ship = P.ship || 's0'; P.st = P.st || {}; P.m = P.m || {}; P.sel = P.sel || { g: 4, u: 1 }; P.seen = P.seen || {};
if (P.mute == null) P.mute = false;
var MUTE0 = P.mute; if (qs.has('mute')) P.mute = true; // 주소로 끈 소리는 저장하지 않아요
function save() { if (AUTO) return; try { localStorage.setItem(KEY, JSON.stringify(qs.has('mute') ? Object.assign({}, P, { mute: MUTE0 }) : P)); } catch (e) {} }
var sel = P.sel;
if (qs.get('g') === '4' || qs.get('g') === '6') sel.g = +qs.get('g');
var urlU = +qs.get('u'); if (urlU >= 1 && urlU <= 12) sel.u = urlU;
function uk(g, u) { return g + '-' + u; }
function stars(g, u) { return P.st[uk(g, u)] || [0, 0, 0, 0, 0, 0]; }
function starSum(g, u) { return stars(g, u).reduce(function (a, b) { return a + b; }, 0); }
function cleared(g, u) { return stars(g, u).filter(function (x) { return x > 0; }).length; }
function mast(g, u) { return (P.m[uk(g, u)] || []).length; }
function medal(g, u) { var s = stars(g, u); if (s.slice(0, 5).some(function (x) { return !x; })) return ''; var t = starSum(g, u); return t >= 17 ? '🥇' : t >= 13 ? '🥈' : '🥉'; }
function skin() { return AR.SHIPS.filter(function (s) { return s.id === P.ship; })[0] || AR.SHIPS[0]; }

/* ---------- 소리 ---------- */
var AC = null;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, type, vol, slide, delay) {
  if (P.mute || AUTO) return; var a = ac(); if (!a) return;
  var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
  g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + d + 0.02);
}
function noise(d, vol, f) {
  if (P.mute || AUTO) return; var a = ac(); if (!a) return;
  var n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), ch = b.getChannelData(0);
  for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  var fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f || 900;
  var g = a.createGain(); g.gain.value = vol || 0.2; n.buffer = b; n.connect(fl); fl.connect(g); g.connect(a.destination); n.start();
}
var SFX = {
  shoot: function () { tone(880, 0.07, 'square', 0.035, 1400); },
  good: function (n) { var f = 523 * Math.pow(2, Math.min(n, 14) / 12); tone(f, 0.12, 'triangle', 0.12); tone(f * 1.5, 0.1, 'sine', 0.05, null, 0.03); noise(0.08, 0.08, 3000); },
  wrong: function () { tone(160, 0.25, 'sawtooth', 0.09, 90); },
  word: function (c) { var b = 523 + Math.min(c, 6) * 30; [0, 4, 7, 12].forEach(function (s, i) { tone(b * Math.pow(2, s / 12), 0.16, 'triangle', 0.1, null, i * 0.07); }); },
  hurt: function () { noise(0.35, 0.3, 600); tone(110, 0.3, 'sawtooth', 0.08, 60); },
  shield: function () { tone(700, 0.18, 'sine', 0.1, 300); noise(0.15, 0.12, 2000); },
  invade: function () { [0, 0.18, 0.36].forEach(function (d) { tone(440, 0.14, 'square', 0.06, 330, d); }); },
  cap: function () { [0, 5, 9, 12, 16].forEach(function (s, i) { tone(880 * Math.pow(2, s / 12), 0.08, 'sine', 0.07, null, i * 0.04); }); },
  drop: function () { tone(300, 0.12, 'sine', 0.02, 200); },
  star: function () { tone(1500, 0.5, 'sine', 0.05, 520); tone(1900, 0.35, 'triangle', 0.025, 800, 0.08); },
  boss: function () { noise(0.5, 0.3, 400); tone(80, 0.5, 'sawtooth', 0.1, 40); },
  win: function () { [0, 4, 7, 12, 16, 19, 24].forEach(function (s, i) { tone(523 * Math.pow(2, s / 12), 0.2, 'triangle', 0.1, null, i * 0.09); }); },
  lose: function () { [0, -3, -7, -12].forEach(function (s, i) { tone(392 * Math.pow(2, s / 12), 0.25, 'triangle', 0.08, null, i * 0.16); }); },
  click: function () { tone(660, 0.05, 'sine', 0.05); }
};

/* ---------- 영어 읽어 주기 ---------- */
var voice = null, sayOK = !NOSOUND && !!window.speechSynthesis, sayStarted = false, noSnd = NOSOUND;
function pickVoice() { try { var vs = speechSynthesis.getVoices(); voice = vs.filter(function (v) { return /en[-_]US/i.test(v.lang); })[0] || vs.filter(function (v) { return /^en/i.test(v.lang); })[0] || null; } catch (e) {} }
if (sayOK) { pickVoice(); try { speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {} }
/* ask: 학생이 소리 단추를 누른 때. 소리를 껐으면 저절로 읽지 않고 글자로 보여 줘요 */
function speak(text, ask) {
  if (AUTO || !text) return;
  if (!sayOK || noSnd || (P.mute && !ask)) { peek(); return; }
  try {
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/\u0001/g, ''));
    u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = (G.S ? G.S.g : sel.g) === 4 ? 0.78 : 0.88;
    var btn = $('#say'); btn.classList.add('talk');
    u.onstart = function () { sayStarted = true; };
    u.onend = u.onerror = function () { btn.classList.remove('talk'); };
    speechSynthesis.speak(u);
    clearTimeout(speak.t); speak.t = setTimeout(function () { btn.classList.remove('talk'); if (!sayStarted && !document.hidden && !G.paused) { $('#noSnd').classList.add('show'); peek(); } }, 3000);
  } catch (e) { $('#noSnd').classList.add('show'); }
}
function peek() { // 소리가 안 날 때: 들려줄 말을 잠깐 글자로
  var S = G.S; if (!S || !S.cur || S.over || S.live) return; // 대결에서는 소리가 안 나도 뜻만 보고 풀어요(모두 같은 조건)
  if (S.cur.mode === 'copy' || S.cur.mode === 'qa') return; // 이미 글자로 보이는 문제
  var t = S.cur, s = t.kind === 'spell' ? (t.sentence ? t.full : t.word) : (t.mode === 'qa' ? t.q : t.full);
  toast(s, 2200);
}

/* ---------- 화면 ---------- */
var screens = ['title', 'rounds', 'game', 'hangar'];
function show(id) {
  screens.forEach(function (s) { $('#' + s).classList.toggle('show', s === id); });
  G.screen = id; document.body.className = 'g' + sel.g + ' s-' + id;
  if (id !== 'game') { try { speechSynthesis.cancel(); } catch (e) {} }
  coinsUI();
  if (id === 'title') seeUnit(sel.u);
}
/* 목록이 길어 넘겨 볼 때, 고른 단원이 보이게 */
function seeUnit(u) { var g = $('#unitGrid'), b = g.querySelector('[data-u="' + u + '"]'); if (!b || g.scrollHeight <= g.clientHeight + 4) return; g.scrollTop += b.getBoundingClientRect().top - g.getBoundingClientRect().top - (g.clientHeight - b.offsetHeight) / 2; }
function coinsUI() { ['#tCoin', '#rCoin', '#hCoin', '#gCoin'].forEach(function (s) { $(s).textContent = P.coins + (G.S && s === '#gCoin' ? G.S.coins : 0); }); }
function soundIcon() { $('#bSound').textContent = P.mute ? '🔇' : '🔊'; $('#pSound').textContent = P.mute ? '소리 켜기' : '소리 끄기'; }

function renderTitle() {
  document.body.className = 'g' + sel.g + ' s-title';
  document.querySelectorAll('.gradeRow .gb[data-g]').forEach(function (b) { b.classList.toggle('on', +b.dataset.g === sel.g); });
  [4, 6].forEach(function (g) { var n = 0; for (var u = 1; u <= 12; u++) if (medal(g, u)) n++; $('#gSub' + g).textContent = (g === 4 ? '낱말 철자' : '문장·묻고 답하기') + (n ? ' · 메달 ' + n : ''); });
  var h = '';
  QG.units(sel.g).forEach(function (u) {
    var c = cleared(sel.g, u.n);
    h += '<button class="uc' + (u.n === sel.u ? ' last' : '') + '" data-u="' + u.n + '"><span class="md">' + medal(sel.g, u.n) + '</span><span class="n">' + u.n + '</span><span class="t">' + u.title + '</span><span class="s">' + (c ? '★ ' + starSum(sel.g, u.n) + ' · 🌟 ' + mast(sel.g, u.n) : '') + '</span></button>';
  });
  $('#unitGrid').innerHTML = h;
  coinsUI(); soundIcon();
}
function renderRounds() {
  var g = sel.g, u = sel.u, un = QG.unit(g, u), st = stars(g, u);
  $('#rTitle').textContent = u + '단원 · ' + un.title;
  $('#rMast').textContent = '익힌 낱말·표현 🌟 ' + mast(g, u) + ' / ' + QG.total(g, u);
  $('#rMedal').textContent = medal(g, u);
  var h = '', nextSet = false;
  QG.DEF[g].forEach(function (d, i) {
    var open = i === 0 || st[i - 1] > 0 || AUTO, isNext = open && !st[i] && !nextSet; if (isNext) nextSet = true;
    var s = ''; for (var k = 0; k < 3; k++) s += '<i class="' + (k < st[i] ? 'on' : '') + '">★</i>';
    h += '<button class="rc' + (open ? '' : ' lock') + (d.boss ? ' boss' : '') + (isNext ? ' next' : '') + '" data-r="' + (i + 1) + '"' + (open ? '' : ' disabled') + '><span class="rn">' + (i + 1) + '판' + (open ? '' : ' 🔒') + '</span><span class="ic">' + ({ copy: 'abc', listen: 'a?c', blank: 'a_c', chips: 'I am', sent: 'a__', qa: 'Q&amp;A', boss: '!!!', mix: '✦✦' })[d.mode] + '</span><span class="rt">' + d.name + '</span><span class="rs">' + s + '</span></button>';
  });
  $('#rGrid').innerHTML = h;
  coinsUI();
}
function renderHangar() {
  var h = '';
  AR.SHIPS.forEach(function (s) {
    var own = P.own.indexOf(s.id) >= 0, on = P.ship === s.id;
    h += '<div class="shc' + (on ? ' on' : '') + '"><canvas data-s="' + s.id + '" width="300" height="220"></canvas><b>' + s.name + '</b>' +
      (on ? '<span class="pill sm">타는 중</span>' : own ? '<button class="pill sm" data-use="' + s.id + '">타기</button>' : '<button class="pill sm" data-buy="' + s.id + '"' + (P.coins < s.cost ? ' disabled style="opacity:.5"' : '') + '><i class="coin" style="width:16px;height:16px;vertical-align:-3px"></i> ' + s.cost + '</button>') + '</div>';
  });
  $('#shipGrid').innerHTML = h;
  document.querySelectorAll('#shipGrid canvas').forEach(function (cv) {
    var c = cv.getContext('2d'), s = AR.SHIPS.filter(function (x) { return x.id === cv.dataset.s; })[0];
    c.clearRect(0, 0, 300, 220); AR.ship(c, s, 150, 100, 2.6, 0, 1);
    if (P.own.indexOf(s.id) < 0) { c.fillStyle = 'rgba(20,10,50,.45)'; c.fillRect(0, 0, 300, 220); }
  });
  coinsUI();
}

/* ---------- 한 판 ---------- */
/* 하늘 크기: 가로 화면은 800x560, 눕힌 휴대폰은 낮고 넓게, 세로 화면은 폭을 줄이고 높이를 다 써요 */
function fitWorld() {
  var cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return;
  if (cw >= ch) { if (ch < 330) SS.setWorld(Math.min(1000, Math.round(430 * cw / ch)), 430, G.S); else SS.setWorld(800, 560, G.S); return; }
  var w = Math.max(460, Math.min(800, Math.round(cw / 0.82)));
  SS.setWorld(w, Math.max(560, Math.min(1000, Math.round(w * ch / cw))), G.S);
}
window.addEventListener('resize', function () { if (G.screen === 'game') fitWorld(); });
function startRound(r) {
  var g = sel.g, u = sel.u;
  var seed = +qs.get('seed') || (Date.now() % 100000) + r * 7;
  P.fails = P.fails || {}; var fk = uk(g, u) + '-' + r, bonusH = AUTO ? 0 : Math.min(2, P.fails[fk] >= 2 ? (P.fails[fk] >= 4 ? 2 : 1) : 0);
  show('game'); fitWorld();
  G.S = SS.newRound({ g: g, u: u, r: r, seed: seed, bonusH: bonusH, bot: AUTO && AUTO !== '1' ? AUTO : (AUTO ? 'good' : null) });
  G.S.DANGER = SS.DANGER; G.S.SHIP_Y = SS.SHIP_Y;
  G.paused = false; G.ended = false; AR.clearFx();
  $('#result').classList.remove('show'); $('#pauseBox').classList.remove('show');
  show('game');
  hearts(); progUI();
  var d = G.S.def;
  if (!P.seen[g + d.mode] || AUTO) banner(d.name, d.tip, 2200); else banner(d.name, bonusH ? '하트 +' + bonusH + ' 도움' : '', 1500);
  P.seen[g + d.mode] = 1; save();
  try { window.CL && CL.begin(); } catch (e) {}
  handleEvents();
}
function banner(a, b, ms) { var el = $('#banner'); el.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); el.classList.add('show'); clearTimeout(banner.t); banner.t = setTimeout(function () { el.classList.remove('show'); }, ms || 1500); }
function toast(s, ms) { var el = $('#toast'); el.textContent = s; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, ms || 1200); }
function heartSvg(on) { return '<svg class="hrt" viewBox="0 0 24 22"><path d="M12 21s-9-6-10.5-11.5C.4 5.6 3 2 6.6 2 9 2 10.8 3.4 12 5.2 13.2 3.4 15 2 17.4 2 21 2 23.6 5.6 22.5 9.5 21 15 12 21 12 21z" fill="' + (on ? '#ff4d6d' : 'rgba(255,255,255,.18)') + '" stroke="' + (on ? '#fff' : 'none') + '" stroke-width="1.5"/></svg>'; }
function hearts() { var S = G.S, h = ''; for (var i = 0; i < S.maxH; i++) h += heartSvg(i < S.hearts); $('#hearts').innerHTML = h; }
function progUI() {
  var S = G.S, h = '';
  for (var i = 0; i < S.total; i++) { var cls = i < S.done ? 'd' : ''; if (S.phase === 'main' && S.cur && S.cur.i === i && S.done === i) cls = 'c'; h += '<i class="' + cls + '"></i>'; }
  if (S.phase === 'redo') for (var k = 0; k < S.queue.length + 1; k++) h += '<i class="r"></i>';
  $('#prog').innerHTML = h;
}
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function panel() {
  var S = G.S, t = S.cur; if (!t) return;
  var h = '';
  if (t.mode === 'sent') h = '<span class="sen">' + esc(t.sentence).replace('\u0001', '<u>' + '&nbsp;'.repeat(3) + '</u>') + '</span><br><span class="sub">' + esc(t.sentKo) + '</span>';
  else if (t.mode === 'qa') h = '<span class="q">' + esc(t.q) + '</span><br><span class="sub">대답: ' + esc(t.ko) + '</span>';
  else if (t.kind === 'chips') h = '<span class="ko">' + esc(t.ko) + '</span>';
  else h = (t.emoji ? '<span class="emo">' + t.emoji + '</span>' : '') + '<span class="ko">' + esc(t.ko) + '</span>';
  if (S.phase === 'redo') h = '<span class="sub" style="color:#ffb36b">한 번 더!</span> ' + h;
  $('#hint').innerHTML = h;
  slots();
}
function slots(done) {
  var S = G.S, t = S.cur; if (!t) return;
  var h = '';
  var hintIdx = S.mist >= 2 ? S.pend : -1, nowIdx = S.filled.indexOf(false), ans = !!S.live && S.live.lock > 0; // ans: 대결에서 틀린 뒤 정답을 보는 동안
  if (t.kind === 'spell') {
    var k = 0;
    t.slots.forEach(function (s) {
      if (s.c === ' ') { h += '<span class="sl sp"></span>'; return; }
      if (s.pre) { h += '<span class="sl pre' + (s.given ? ' gv' : '') + '">' + esc(s.c) + '</span>'; return; }
      var i = k++, f = S.filled[i] || done;
      var cls = f ? 'f' : ans ? 'ans' : (t.mode === 'copy' ? 'ghost' : (i === hintIdx ? 'hint' : ''));
      if (!f && i === nowIdx) cls += ' now';
      h += '<span class="sl ' + cls + (done ? ' done' : '') + '">' + (f || ans || t.mode === 'copy' || i === hintIdx ? esc(s.c) : '') + '</span>';
    });
  } else {
    t.seq.forEach(function (c, i) {
      var f = S.filled[i] || done;
      var cls = 'chip ' + (f ? 'f' : ans ? 'ans' : (i === hintIdx ? 'hint' : '')) + (!f && i === nowIdx ? ' now' : '');
      var txt = f || ans || i === hintIdx ? c : '&nbsp;';
      h += '<span class="sl ' + cls + (done ? ' done' : '') + '">' + (done ? '' : txt) + '</span>';
    });
    if (done) h = '<span class="sl chip done" style="padding:0 12px">' + esc(t.full) + '</span>';
  }
  $('#slots').innerHTML = h;
}
function flashPanel(cls) { var p = $('#panel'); p.classList.remove('ok', 'bad'); void p.offsetWidth; p.classList.add(cls); }

function handleEvents() {
  var S = G.S, ev = S.ev.splice(0);
  ev.forEach(function (e) {
    if (S.live && lvEvent(S, e)) return;
    switch (e.type) {
      case 'target':
        panel(); progUI(); fitWorld();
        var say = S.cur.say;
        setTimeout(function () { if (G.S === S && S.cur === e.t) speak(say); }, S.done === 0 && S.phase === 'main' ? 700 : 250);
        break;
      case 'shoot': SFX.shoot(); break;
      case 'good':
        SFX.good(e.n + S.combo * 2); AR.burst(e.x, e.y, '#fff6a0', 14); AR.ring(e.x, e.y, '#fff', 30); AR.text(e.x, e.y - 20, '+' + (!S.live ? 1 : S.cur.kind === 'spell' ? SS.LV.letter : SS.LV.chip), '#fff6a0');
        slots(); coinsUI(); break;
      case 'wrong':
        SFX.wrong(); AR.shake(10); flashPanel('bad'); AR.text(e.x, e.y - 34, S.live ? lvLost(S.live.pt) : '앗!', '#ff8080', true);
        slots(); break;
      case 'shieldPop': SFX.shield(); AR.burst(e.x, SS.SHIP_Y, '#8fdcff', 18); AR.ring(e.x, SS.SHIP_Y, '#8fdcff', 50); toast(e.why === 'wrong' ? '방패가 막았어요' : '방패가 깨졌어요', 900); break;
      case 'boom': AR.burst(e.x, SS.SHIP_Y, '#ff8a3c', 26, 260); AR.shake(14); AR.flash('#ff3030', 0.25); break;
      case 'hurt': SFX.hurt(); hearts(); AR.flash('#ff3030', 0.2); break;
      case 'invade': SFX.invade(); AR.shake(16); AR.flash('#ff3030', 0.3); toast('침공! 다시 올라가요', 1100); slots(); break;
      case 'word':
        SFX.word(S.combo); slots(true); flashPanel('ok'); AR.burst(e.x, e.y, '#7fffb0', 30, 300); AR.ring(e.x, e.y, '#7fffb0', 70);
        AR.text(SS.W / 2, SS.H * 0.54, (e.perfect ? (S.combo >= 3 ? S.combo + '연속!' : '완성!') : '완성') + (S.live && e.bonus ? ' +' + e.bonus : ''), e.perfect ? '#ffe14d' : '#fff', true);
        if (e.rescue) setTimeout(function () { toast('하트 +1', 900); }, 300);
        if (e.phase === 'redo' && e.perfect) setTimeout(function () { toast('다시 맞혔어요! 멋져요', 1000); }, 200);
        if (S.cur && S.cur.kind === 'spell' && !S.live && !AUTO && !P.mute && sayOK && !noSnd) { try { speechSynthesis.cancel(); var uu = new SpeechSynthesisUtterance(S.cur.word); uu.lang = 'en-US'; if (voice) uu.voice = voice; uu.rate = 0.9; speechSynthesis.speak(uu); } catch (x) {} }
        hearts(); progUI(); coinsUI(); break;
      case 'flee': AR.flee(e.x, e.y, e.ch, e.kind); break;
      case 'cap': SFX.cap(); AR.burst(e.x, SS.SHIP_Y - 10, '#fff', 16); toast(({ shield: '방패!', slow: '느려져라!', x2: '다음 낱말 코인 두 배!' })[e.cap], 1100); break;
      case 'drop': SFX.drop(); break;
      case 'bossHit': SFX.boss(); AR.shake(12); AR.burst(SS.W / 2 + Math.sin(S.t * 0.7) * 120, 62, '#ffcf3f', 30, 320); AR.text(SS.W / 2, 110, '-1', '#ffcf3f', true); break;
      case 'bossAngry': banner('대장선이 화났어요!', '', 1300); break;
      case 'bossDown': SFX.win(); AR.shake(20); for (var i = 0; i < 4; i++) AR.burst(SS.W / 2 - 100 + i * 70, 60 + (i % 2) * 20, i % 2 ? '#ffcf3f' : '#ff7ad9', 30, 380); AR.flash('#fff', 0.5); banner('대장선 격추!', '', 1400); break;
      case 'redoStart': setTimeout(function () { if (G.S === S && !S.over) banner('한 번 더!', '틀렸던 ' + e.n + '개', 1600); }, 900); progUI(); break;
      case 'end': setTimeout(function () { if (G.S === S) endRound(); }, AUTO ? 30 : (S.win ? 900 : 1100)); if (S.win) SFX.win(); else SFX.lose(); break;
    }
  });
}

/* ---------- 결과 ---------- */
/* 결과 화면 '다시 볼 말': 틀린 것을 최대 세 개, 누르면 읽어 줘요 */
function revHtml(g, keys) {
  var out = [], seen = {}, C = window.ENG_CONTENT['g' + g];
  (keys || []).forEach(function (k) {
    var p = k.slice(2), hit = null;
    C.forEach(function (U) {
      if (hit) return;
      if (k[0] === 'w') U.words.forEach(function (w) { if (!hit && w.en.toLowerCase() === p.toLowerCase()) hit = [w.en, w.ko]; });
      else if (k[0] === 's') U.sentences.forEach(function (s) { if (!hit && s.en === p) hit = [s.en, s.ko]; });
      else U.qa.forEach(function (q) { if (!hit && q.q + '|' + q.a === p) hit = [q.a, q.ko[1]]; });
    });
    if (hit && !seen[hit[0]] && out.length < 3) { seen[hit[0]] = 1; out.push(hit); }
  });
  return out.length ? '<div class="rev"><b>다시 볼 말</b>' + out.map(function (w) { return '<button data-say="' + esc(w[0]) + '"><span>' + esc(w[0]) + '</span><small>' + esc(w[1]) + '</small></button>'; }).join('') + '</div>' : '';
}
function endRound() {
  var S = G.S; if (!S || G.ended) return; G.ended = true;
  var g = S.g, u = S.u, r = S.r, k = uk(g, u);
  var st = stars(g, u).slice(), before = mast(g, u);
  if (S.win && S.stars > st[r - 1]) st[r - 1] = S.stars;
  P.fails = P.fails || {}; var fk = k + '-' + r; if (S.win) delete P.fails[fk]; else P.fails[fk] = (P.fails[fk] || 0) + 1;
  P.st[k] = st;
  var ms = P.m[k] || [], keys = QG.keys(g, u);
  S.mastered.forEach(function (x) { if (ms.indexOf(x) < 0 && keys.indexOf(x) >= 0) ms.push(x); });
  P.m[k] = ms; var newM = ms.length - before;
  P.coins += S.coins; save();
  try { if (window.CL) CL.round({ grade: g, unit: u, round: r, stars: S.stars, done: cleared(g, u), starSum: starSum(g, u), learned: mast(g, u), total: QG.total(g, u), redo: S.redoOk }); } catch (e) {}
  if (AUTO) document.title = 'END ' + (S.win ? 'win' : 'lose') + ' g' + g + 'u' + u + 'r' + r + ' st' + (S.stars || 0) + ' t' + Math.round(S.t) + ' lost' + S.lost + ' wr' + S.wrongs + ' inv' + S.invades + ' bomb' + S.bombHits + ' c' + S.coins;
  if (AUTO) { G.autoRes.push({ r: r, win: S.win, t: S.t }); if (ALL && r < 6) { setTimeout(function () { startRound(r + 1); }, 60); return; }
    if (ALL) { document.title = 'ALLDONE g' + g + 'u' + u + ' wins=' + G.autoRes.filter(function (x) { return x.win; }).length + '/' + G.autoRes.length + ' time=' + Math.round(G.autoRes.reduce(function (a, x) { return a + x.t; }, 0)); return; } }
  var h = '';
  if (S.win) {
    var s = ''; for (var i = 0; i < 3; i++) s += '<i class="' + (i < S.stars ? 'on' : '') + '" style="animation-delay:' + (i * 0.18) + 's">★</i>';
    h += '<h2>' + (S.boss ? '대장선 격추!' : '판 완료!') + '</h2><div class="stars">' + s + '</div>';
  } else h += '<h2>아깝다!</h2><div class="rl">낱말·문장 <b>' + S.done + '</b>개를 완성했어요</div>';
  h += '<div class="rl">익힌 낱말·표현 🌟 <b>' + mast(g, u) + '</b> / ' + QG.total(g, u) + '</div>';
  if (newM > 0) h += '<div class="new">새로 익힌 것 +' + newM + '</div>';
  if (S.redoOk) h += '<div class="new">틀렸던 것 ' + S.redoOk + '개를 다시 맞혔어요. 잘했어요!</div>';
  h += '<div class="rl"><i class="coin" style="width:18px;height:18px;vertical-align:-3px"></i> +' + S.coins + (S.best >= 3 ? ' · 최고 ' + S.best + '연속' : '') + '</div>';
  h += revHtml(g, S.again);
  var next = r < 6 && S.win;
  h += '<div class="btns">' + (next ? '<button class="big" data-a="next">다음 판</button>' : '') + '<button class="' + (next ? 'pill' : 'big') + '" data-a="again">' + (S.win ? '다시 하기' : '다시 도전') + '</button><button class="pill" data-a="back">단원으로</button></div>';
  $('#resCard').innerHTML = h; $('#result').classList.add('show');
}

/* ---------- 조작 ---------- */
var cv = $('#cv'), drag = null;
function pt(e) { var r = cv.getBoundingClientRect(); return AR.toWorld(e.clientX - r.left, e.clientY - r.top); }
// 휙 끌고 바로 다른 단추를 눌러도 그 누름이 사라지지 않게
cv.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
cv.addEventListener('pointerdown', function (e) {
  ac(); var S = G.S; if (!S || S.over || G.paused || AUTO) return;
  e.preventDefault(); S.kb = false; if (S.live && lvTap(S, pt(e))) return;
  var p = pt(e), best = null, bd = 1e9;
  S.enemies.forEach(function (en) {
    if (!en.alive || en.res) return;
    var dx = Math.max(0, Math.abs(p.x - en.x) - en.w / 2), dy = Math.max(0, Math.abs(p.y - en.y) - en.h / 2), d = Math.hypot(dx, dy);
    if (d < 22 && d < bd) { bd = d; best = en; }
  });
  if (best) { SS.aim(S, best.id); return; }
  // 벌레가 없는 곳: 배만 움직여요(폭탄 피하기·상자 받기). 쏘기는 벌레를 누를 때만
  drag = { id: e.pointerId }; SS.moveTo(S, p.x, false); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
});
cv.addEventListener('pointermove', function (e) { if (drag && drag.id === e.pointerId && G.S && !G.S.over && !G.paused) SS.moveTo(G.S, pt(e).x, false); });
function endDrag(e) { if (drag && drag.id === e.pointerId) drag = null; }
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
var keys = {};
document.addEventListener('keydown', function (e) {
  if (G.screen !== 'game' || !G.S) return;
  var S = G.S;
  if (e.key === 'Escape') { pause(!G.paused); return; }
  if (G.paused || S.over || AUTO || (S.live && lvWet())) return;
  ac();
  // 키보드: ←→ 로 배를 옮겨 겨누고(↑↓ 로 같은 줄의 앞·뒤 벌레 고르기) 스페이스로 쏴요. 글자 키 자동 조준은 없어요.
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { S.kb = true; keys[e.key] = 1; S.ship.dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); e.preventDefault(); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { S.kb = true; G.kbRow = (G.kbRow || 0) + (e.key === 'ArrowUp' ? 1 : -1); e.preventDefault(); }
  else if (e.key === ' ') { S.kb = true; kbPick(S); if (S.kbSel != null) SS.fire(S, S.kbSel); else SS.fire(S, null); e.preventDefault(); }
  else if (e.key === 'Enter') { speak(S.cur && S.cur.say, true); }
});
document.addEventListener('keyup', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys[e.key] = 0; if (G.S) G.S.ship.dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); } });
function kbPick(S) { // 배 바로 위 기둥의 벌레(아래부터). ↑↓ 로 고른 줄.
  var col = S.enemies.concat(S.live ? S.live.stars : []).filter(function (en) { return en.alive && !en.res && Math.abs(en.x - S.ship.x) < en.w / 2 + 6 && !(S.form && S.form.enter > 0.15); })
    .sort(function (a, b) { return b.y - a.y; });
  if (!col.length) { S.kbSel = null; G.kbRow = 0; return; }
  G.kbRow = Math.max(0, Math.min(col.length - 1, G.kbRow || 0));
  S.kbSel = col[G.kbRow].id;
}
function letGo() { keys = {}; drag = null; if (G.S) G.S.ship.dir = 0; } // 누르고 있던 글쇠를 놓은 것으로
window.addEventListener('blur', letGo);
function pause(on) { if (!G.S || G.S.over || G.S.live) return; G.paused = on; letGo(); $('#pauseBox').classList.toggle('show', on); if (on) { try { speechSynthesis.cancel(); } catch (e) {} } }

$('#say').onclick = function () { ac(); if (G.S && G.S.cur) speak(G.S.cur.say, true); };
$('#noSnd').onclick = function () { noSnd = true; peek(); };
$('#bPause').onclick = function () { pause(true); };
$('#pResume').onclick = function () { pause(false); if (G.S && G.S.cur && !G.S.over && G.S.pause <= 0) speak(G.S.cur.say); };
function leave() { G.paused = false; $('#pauseBox').classList.remove('show'); $('#result').classList.remove('show'); G.S = null; renderRounds(); show('rounds'); }
$('#pQuit').onclick = leave;
/* 태블릿 '뒤로': 판에서는 멈춤, 그 밖에는 한 단계 앞 화면 */
function goBack() {
  if (G.screen === 'game') { if (G.S && !G.S.over && !G.paused) pause(true); else leave(); return true; }
  if (G.screen === 'rounds' || G.screen === 'hangar') { renderTitle(); show('title'); return true; }
  return false;
}
$('#pSound').onclick = $('#bSound').onclick = function () { P.mute = !P.mute; save(); soundIcon(); if (!P.mute) { ac(); SFX.click(); } };
document.querySelector('#title .gradeRow').onclick = function (e) { var b = e.target.closest('[data-g]'); if (!b) return; ac(); SFX.click(); sel.g = +b.dataset.g; save(); renderTitle(); };
$('#unitGrid').onclick = function (e) { var b = e.target.closest('[data-u]'); if (!b) return; ac(); SFX.click(); openUnit(+b.dataset.u); };
function openUnit(u) {
  sel.u = u; save(); renderRounds(); show('rounds');
  try { window.CL && CL.open && CL.open({ grade: sel.g, unit: u, done: cleared(sel.g, u), starSum: starSum(sel.g, u), learned: mast(sel.g, u), total: QG.total(sel.g, u) }); } catch (e) {}
}
$('#rBack').onclick = function () { renderTitle(); show('title'); };
$('#rGrid').onclick = function (e) { var b = e.target.closest('[data-r]'); if (!b || b.disabled) return; ac(); SFX.click(); startRound(+b.dataset.r); };
$('#bHangar').onclick = function () { renderHangar(); show('hangar'); };
$('#hBack').onclick = function () { renderTitle(); show('title'); };
$('#shipGrid').onclick = function (e) {
  var b = e.target.closest('button'); if (!b) return;
  if (b.dataset.buy) { var s = AR.SHIPS.filter(function (x) { return x.id === b.dataset.buy; })[0]; if (P.coins >= s.cost) { P.coins -= s.cost; P.own.push(s.id); P.ship = s.id; save(); SFX.cap(); } }
  else if (b.dataset.use) { P.ship = b.dataset.use; save(); SFX.click(); }
  renderHangar();
};
$('#resCard').onclick = function (e) {
  var w = e.target.closest('[data-say]'); if (w) { ac(); speak(w.dataset.say, true); return; }
  var b = e.target.closest('[data-a]'); if (!b) return; SFX.click();
  var S = G.S, a = b.dataset.a;
  if (a === 'next') startRound(S.r + 1); else if (a === 'again') startRound(S.r); else { G.S = null; $('#result').classList.remove('show'); renderRounds(); show('rounds'); }
};

/* ---------- 반 대결 ----------
   반 모두가 같은 낱말을 같은 순서로 쏴요. 규칙과 점수는 core.js 의 LV 에 있고, 혼자 하는 진도(별·열린 판·익힌 낱말)는 바꾸지 않아요.
   만남 '별똥별': 낱말이나 문장 두 개를 틀리지 않고 이어 완성하면 바로 앞 등수 친구의 하늘에 떨어져요 */
var lvh = document.createElement('div'); lvh.id = 'lvh'; lvh.innerHTML = '<span class="lvsc"><b>0</b>점</span><span class="lvst">별똥별<i></i><i></i></span>'; $('#hud').appendChild(lvh);
function lvHud(S) {
  var L = S.live, b = lvh.querySelector('b'), d = L.sc - b.textContent, n = L.due ? 2 : S.combo % 2;
  if (d) { b.textContent = L.sc; b.className = ''; void b.offsetWidth; b.className = d > 0 ? 'up' : 'dn'; }
  lvh.querySelectorAll('i').forEach(function (e, i) { e.className = i < n ? 'on' : ''; });
}
function lvLost(n) { return n ? '-' + n : '앗!'; } // 0점일 때는 잃을 점수가 없어요
function lvWet() { var h = document.getElementById('lvHost'); return !!(h && h.shadowRoot && h.shadowRoot.querySelector('.wet')); } // 물에 젖은 동안에는 글쇠로도 못 쏴요
function lvStep(S, gap) { // 느린 기기도 같은 빠르기로 가게, 밀린 시간을 나눠서 걸어요
  for (gap = Math.min(0.25, gap); gap > 0.001 && !S.over; gap -= 0.05) SS.step(S, Math.min(0.05, gap));
  handleEvents(); var L = S.live;
  if (L.due && !L.wait && S.t >= (L.again || 0)) { L.wait = S.t + 4; LIVE.hit('meteor', 'up', AR.SHIPS.indexOf(skin())); }
  if (L.wait && S.t > L.wait) L.wait = 0;
  if (!L.told && S.t > 5) { L.told = 1; if (!S.letters && !S.wrongs) toast('글자벌레를 철자 순서대로 눌러요', 2400); }
}
/* 판에서 일어난 일을 반에 알려요. true 를 돌려주면 혼자 하는 판의 반응은 건너뛰어요 */
function lvEvent(S, e) {
  var L = S.live, done = true;
  switch (e.type) {
    case 'good': LIVE.score(L.sc); done = false; break;
    case 'word': if (e.perfect) { if (S.combo % 2 === 0) L.due = Math.min(2, (L.due || 0) + 1); LIVE.answer(true, L.sc); } else LIVE.score(L.sc); done = false; break;
    case 'lose':
      if (e.first) LIVE.answer(false, L.sc); else LIVE.score(L.sc);
      if (e.why === 'bomb') { SFX.hurt(); AR.text(S.ship.x, SS.SHIP_Y - 46, lvLost(e.pt), '#ff8080', true); }
      else { slots(); if (e.why === 'invade') AR.text(SS.W / 2, SS.DANGER - 24, lvLost(e.pt), '#ff8080', true); }
      break;
    case 'unlock': slots(); break;
    case 'star': SFX.star(); break;
    case 'starHit': SFX.cap(); LIVE.score(L.sc); AR.burst(e.x, e.y, '#ffe14d', 26, 300); AR.ring(e.x, e.y, '#fff', 60); AR.text(e.x, e.y - 24, '+' + SS.LV.star, '#ffe14d', true); break;
    case 'starMiss': SFX.boss(); LIVE.score(L.sc); AR.shake(16); AR.burst(e.x, SS.SHIP_Y + 8, '#ffb340', 30, 320); AR.text(e.x, SS.SHIP_Y - 46, lvLost(e.pt), '#ff8080', true); break;
    default: return false;
  }
  lvHud(S); return done;
}
/* 별똥별을 눌렀으면 그쪽을 쏴요. 글자벌레 바로 위를 눌렀을 때는 글자벌레가 먼저예요 */
function lvTap(S, p) {
  var m = S.live.stars.filter(function (m) { return Math.hypot(p.x - m.x, p.y - m.y) < 46; })[0]; if (!m) return false;
  var near = Math.hypot(p.x - m.x, p.y - m.y) < 26, bug = S.enemies.some(function (en) { return en.alive && !en.res && Math.abs(p.x - en.x) < en.w / 2 + (near ? 0 : 22) && Math.abs(p.y - en.y) < en.h / 2 + (near ? 0 : 22); });
  if (!bug) SS.aim(S, m.id); return !bug;
}
function lvNow() { return G.S && G.S.live && !G.S.over ? G.S : null; }
function lvClear() { letGo(); G.paused = false; AR.clearFx(); ['#pauseBox', '#result', '#banner', '#toast'].forEach(function (s) { $(s).classList.remove('show'); }); try { speechSynthesis.cancel(); } catch (e) {} }
window.LIVE_GAME = {
  id: 'ss',
  quit: function () { lvClear(); G.S = null; $('#game').classList.remove('lv'); renderTitle(); show('title'); },
  prep: function (o) {
    var g = o.g === 6 ? 6 : 4, u = Math.max(1, Math.min(12, o.u || 1)); lvClear(); G.S = null; G.ended = true; $('#game').classList.add('lv');
    $('#hint').innerHTML = '<span class="ko">' + u + '단원 ' + esc(QG.unit(g, u).title) + '</span>'; $('#slots').innerHTML = ''; $('#panel').classList.remove('ok', 'bad');
    show('game'); document.body.className = 'g' + g + ' s-game'; fitWorld();
    G.S = SS.newRound({ g: g, u: u, seed: o.seed, live: true, sc: o.sc }); G.S.live.from = G.S.live.sc; G.paused = true; lvHud(G.S);
  },
  go: function (o) {
    var S = lvNow(); if (!S) return; ac(); if (o.late) S.live.i = Math.max(0, Math.floor((o.secs - LIVE.left() / 1000) / 6)); // 늦게 온 학생은 지금쯤 하고 있을 낱말부터
    G.paused = false; SS.begin(S); handleEvents();
  },
  end: function () {
    var S = lvNow(), seen = {}; if (!S) return {}; S.over = true; letGo(); try { speechSynthesis.cancel(); } catch (e) {}
    var c = Math.min(60, Math.round((S.live.sc - S.live.from) / 12)); if (c > 0) { P.coins += c; save(); }
    return { sc: S.live.sc, review: S.live.miss.slice().reverse().filter(function (w) { return !seen[w[0]] && (seen[w[0]] = 1); }).slice(0, 4) };
  },
  hit: function (k, m) { if (k === 'meteor' && lvNow()) SS.star(G.S, m.by, m.v); },
  did: function (k, m) {
    var S = lvNow(); if (k !== 'meteor' || !S) return; S.live.wait = 0; if (m.no) { S.live.again = S.t + 2.5; return; } // 받을 친구가 없으면 조금 뒤에 다시
    S.live.due = Math.max(0, S.live.due - 1); SFX.star(); AR.launch(S.ship.x, SS.SHIP_Y - 30, m.to); lvHud(S);
  },
  sfx: function (n) { var f = SFX[{ tap: 'click', count: 'click', go: 'cap', got: 'cap', throw: 'shoot', splash: 'hurt', up: 'good', tick: 'click', end: 'invade', win: 'win', fin: 'word', invite: 'cap' }[n]]; if (f) f(4); }
};

/* ---------- 고리 ---------- */
function loop(now) {
  var gap = (now - (G.last || now)) / 1000, dt = Math.min(0.05, gap); G.last = now; G.t += dt;
  if (G.screen === 'game' && G.S) {
    var S = G.S;
    if (S.kb && !S.over) kbPick(S); else S.kbSel = null;
    if (S.live && !G.paused && !S.over) lvStep(S, gap);
    else if (!G.paused && !S.over) { var n = FAST; for (var i = 0; i < n && !S.over; i++) SS.step(S, dt); handleEvents(); }
    else if (S.over) handleEvents();
    AR.frame(cv, S, G.t, skin(), G.paused ? 0 : dt);
    if ((G.fc = (G.fc || 0) + 1) % 10 === 0) coinsUI();
  } else if (G.screen === 'title') AR.titleBg($('#tbg'), sel.g, skin(), dt);
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', function () { if (document.hidden && G.S && !G.S.over && !AUTO) pause(true); });

/* ---------- 시작 ---------- */
renderTitle();
try { if (window.CL) { CL.mount($('#clHost')); CL.ready(function (i) { if (i.grade && !qs.get('g')) { sel.g = i.grade; save(); if (G.screen === 'title') renderTitle(); } }); CL.back(goBack); } } catch (e) {}
if (AUTO) { startRound(Math.max(1, Math.min(6, +qs.get('round') || 1))); }
else if (qs.get('round')) { startRound(Math.max(1, Math.min(6, +qs.get('round')))); }
else if (urlU) openUnit(urlU);
requestAnimationFrame(loop);
window.__G = G; window.__P = P;
})();
