/* 스펠링 슈터 — 규칙 엔진 (화면과 상관없는 부분: 편대·총알·폭탄·하트·문제 흐름·자동 시험 봇) */
(function (root) {
'use strict';
var QG = root.QG;
var W = 800, H = 560, SHIP_Y = 508, DANGER = 446, START_Y = 74, BOSS_START = 150, KV = 1; // KV: 하늘이 길어진 만큼 떨어지고 나는 빠르기

/* 반 대결 값. 점수: 글자 하나 2, 문장 조각 하나 4, 틀리지 않고 완성하면 5 + 빠르기 0~5 + 이어 맞히기 0~5 */
var LV = { ship: 900, cool: 0.14, letter: 2, chip: 4, clean: 5, star: 5, starT: 5.5, lose: { wrong: 3, invade: 5, bomb: 2 }, lock: { wrong: 1.2, invade: 1.5 } };

function newRound(o) {
  var b = o.live ? { def: { mode: 'live', T: 20, bomb: 6.5, hearts: 0 }, targets: [] } : QG.build(o.g, o.u, o.r, o.seed), d = b.def;
  var R = QG.rng((o.seed || 1) * 31 + 7);
  var S = {
    g: o.g, u: o.u, r: o.r, def: d, R: R, t: 0, queue: b.targets.slice(), redo: [], phase: 'main', total: b.targets.length,
    cur: null, prog: 0, done: 0, hearts: d.hearts + (o.bonusH || 0), maxH: d.hearts + (o.bonusH || 0), lost: 0, shield: true, inv: 0,
    ship: { x: W / 2, goal: W / 2, cool: 0, stun: 0, aim: null, fireArrive: false, dir: 0, tilt: 0 },
    shots: [], bombs: [], enemies: [], caps: [], form: null, bombT: d.bomb * 1.1, help: 0, slow: 0, x2: false,
    combo: 0, best: 0, coins: 0, mastered: [], redoOk: 0, miss: 0, wrongs: 0, invades: 0, bombHits: 0,
    boss: d.boss ? { hp: b.targets.length, max: b.targets.length, angry: false, hit: 0, dead: false } : null,
    over: false, win: false, DANGER: DANGER, SHIP_Y: SHIP_Y, ev: [], pause: 0, bot: o.bot ? { kind: o.bot, wait: 1.2 } : null, nid: 1, capN: 0, mist: 0, letters: 0, ended: 0
  };
  if (o.live) { S.shield = false; S.live = { sc: o.sc || 0, seed: o.seed, at: QG.endless(o.g, o.u, o.seed), i: 0, lock: 0, hold: false, next: [], stars: [], miss: [] }; return S; } // 첫 문제는 출발할 때
  nextTarget(S);
  return S;
}
function emit(S, type, o) { o = o || {}; o.type = type; S.ev.push(o); }

/* ---------- 편대 ---------- */
function formLayout(S, items) {
  var spell = S.cur.kind === 'spell', n = items.length, cols, cw, rh = 64;
  if (spell) { var mc = Math.min(8, Math.floor((W - 40) / 70)); cols = n <= mc ? n : Math.ceil(n / 2); if (cols > mc) cols = mc; cw = Math.min(78, (W < 700 ? W - 40 : 640) / cols); }
  else {
    var mx = 0; items.forEach(function (t) { mx = Math.max(mx, t.length); });
    cols = n <= 4 ? n : (n <= 8 ? Math.ceil(n / 2) : Math.ceil(n / 3)); if (cols > 5) cols = 5;
    cw = Math.min(170, Math.max(96, mx * 15 + 40)); if (W < 700) cols = Math.min(cols, Math.max(2, Math.floor((W - 20) / cw)));
    if (W > 850 && n > 4) cols = Math.min(7, Math.ceil(n / 2)); // 낮은 화면은 두 줄까지만
    var room = W < 700 ? W - 20 : W > 850 ? W - 60 : 720; if (cols * cw > room) cw = room / cols; rh = 58;
  }
  return { cols: cols, rows: Math.ceil(n / cols), cw: cw, rh: rh };
}
function seat(L, i, n) { var row = Math.floor(i / L.cols), inRow = Math.min(L.cols, n - row * L.cols); return { row: row, col: i % L.cols + (L.cols - inRow) / 2 }; }
function chipW(L, ch) { return Math.min(L.cw - 10, Math.max(70, ch.length * 15 + 34)); }
function topY(S) { return S.boss ? BOSS_START : START_Y + (S.live && H > W ? 44 : 0); } // 대결의 세로 화면은 알림이 뜨는 자리를 비켜서 시작해요
/* 세로 화면은 좁고 긴 하늘을 써서 글자벌레가 작아지지 않아요. 하는 중에 화면을 돌려도 내려온 만큼 그대로 이어져요 */
function setWorld(w, h, S) {
  if (w === W && h === H) return;
  var kx = w / W, ky = h / H;
  W = w; H = h; KV = h / 560; SHIP_Y = h - 52; DANGER = h - 114; START_Y = h < 500 ? 50 : 74; BOSS_START = h < 500 ? 128 : 150;
  root.SS.W = W; root.SS.H = H; root.SS.SHIP_Y = SHIP_Y; root.SS.DANGER = DANGER;
  if (!S) return;
  S.SHIP_Y = SHIP_Y; S.DANGER = DANGER;
  S.ship.x *= kx; S.ship.goal *= kx;
  S.shots.concat(S.bombs, S.caps, S.live ? S.live.stars : []).forEach(function (o) { o.x *= kx; o.y *= ky; if (o.vy) o.vy *= ky; if (o.vx) o.vx *= kx; });
  var F = S.form; if (!F) return;
  var gone = (F.y - F.top) / F.span, L = formLayout(S, S.enemies.map(function (e) { return e.ch; }));
  S.enemies.forEach(function (e, i) { var q = seat(L, i, S.enemies.length); e.row = q.row; e.col = q.col; if (S.cur.kind !== 'spell') e.w = chipW(L, e.ch); });
  F.L = L; F.top = topY(S); F.span = DANGER - (F.top + (L.rows - 1) * L.rh + 24); F.vy = F.span / S.def.T; F.y = F.top + gone * F.span;
  placeEnemies(S, 0);
}
function spawnForm(S) {
  var t = S.cur, items = t.kind === 'spell' ? t.seq.concat(t.dec) : t.seq.concat(t.dec);
  items = QG.shuffle(items, S.R);
  var L = formLayout(S, items);
  S.enemies = items.map(function (ch, i) {
    var q = seat(L, i, items.length), w = t.kind === 'spell' ? 50 : chipW(L, ch);
    // 낱말 조각은 모두 소문자로 보여요(I·고유명사 대문자가 첫 낱말을 알려 주지 않게). 칸에 들어가면 원래 표기로.
    return { id: S.nid++, ch: t.kind === 'spell' ? ch : ch.toLowerCase(), col: q.col, row: q.row, x: W / 2, y: -100, w: w, h: t.kind === 'spell' ? 46 : 40, alive: true, flash: 0, ph: S.R() * 6.28, kind: i % 4 };
  });
  var top = topY(S);
  var span = DANGER - (top + (L.rows - 1) * L.rh + 24);
  S.form = { L: L, y: top, top: top, span: span, vy: span / S.def.T, enter: 1, sway: 0, swPh: S.R() * 6.28 };
  placeEnemies(S, 0);
}
function placeEnemies(S, dt) {
  var F = S.form; if (!F) return;
  var L = F.L, width = L.cols * L.cw;
  var amp = Math.max(0, Math.min(150, (W - width) / 2 - 24));
  var spd = (S.g === 6 ? 0.55 : 0.45) * (S.slow > 0 ? 0.6 : 1);
  F.sway += dt * spd;
  var cx = W / 2 + amp * Math.sin(F.sway + F.swPh);
  var enterOff = F.enter > 0 ? -320 * F.enter * F.enter : 0;
  S.enemies.forEach(function (e) {
    if (!e.alive) return;
    e.x = cx + (e.col - (L.cols - 1) / 2) * L.cw;
    e.y = F.y + e.row * L.rh + enterOff + Math.sin(S.t * 2.2 + e.ph) * 3;
  });
}
function nextTarget(S) {
  if (S.live) { S.queue.push(S.live.at(S.live.i)); S.def.T = S.queue[0].T; S.R = QG.rng(S.live.seed + ++S.live.i * 104729); } // 벌레가 서는 자리도 반 모두 같게
  if (S.phase === 'main' && !S.queue.length) {
    if (S.boss && !S.boss.dead) { S.boss.dead = true; emit(S, 'bossDown'); }
    if (S.redo.length) { S.phase = 'redo'; S.queue = S.redo.slice(); S.redo = []; emit(S, 'redoStart', { n: S.queue.length }); }
  }
  if (!S.queue.length) { finish(S, true); return; }
  S.cur = S.queue.shift(); S.prog = 0; S.pend = 0; S.filled = S.cur.seq.map(function () { return false; }); S.mist = 0;
  if (S.live) { S.live.hold = false; S.shots = S.shots.filter(function (s) { return s.star; }); } else { S.shots = []; S.ship.aim = null; }
  S.ship.fireArrive = false; S.idleT = 0; S.charge = null;
  spawnForm(S);
  emit(S, 'target', { t: S.cur });
}
// pend: 이미 날아가는 맞는 총알까지 센 '다음에 쏠 차례'. 쏘는 순간 판정해서 빨리 연달아 쏴도 순서가 꼬이지 않아요.
function needNow(S) { return S.cur ? S.cur.seq[S.pend] : null; }
function matches(S, e) { var n = needNow(S); return n != null && !e.res && e.ch === n.toLowerCase(); }

/* ---------- 맞힘·틀림 ---------- */
function loseHeart(S, why) {
  if (S.live) { liveLose(S, why); return; }
  S.hearts--; S.lost++; S.combo = 0;
  emit(S, 'hurt', { why: why });
  if (S.hearts <= 0) { S.hearts = 0; finish(S, false); }
}
function judge(S, e) { // 쏘는 순간(또는 곧은 총알이 닿는 순간) 판정
  if (matches(S, e)) { e.res = true; return S.pend++; }
  return -1;
}
function hit(S, e, idx) {
  if (e.star) { endStar(S, e, true); return; }
  if (idx >= 0) {
    e.alive = false; S.prog++; S.filled[idx] = true; S.letters++; S.coins += 1;
    if (S.live) livePt(S, S.cur.kind === 'spell' ? LV.letter : LV.chip);
    emit(S, 'good', { x: e.x, y: e.y, ch: e.ch, n: S.prog, idx: idx, combo: S.combo });
    if (S.prog >= S.cur.seq.length) completeTarget(S, e);
  } else {
    e.flash = 1; S.mist++; S.wrongs++; (S.again = S.again || []).push(S.cur.key);
    emit(S, 'wrong', { x: e.x, y: e.y, ch: e.ch, need: needNow(S) });
    S.help = 1.8;
    if (S.shield) { S.shield = false; S.combo = 0; emit(S, 'shieldPop', { x: S.ship.x, why: 'wrong' }); } // 낱말마다 한 번은 방패가 막아 줘요
    else loseHeart(S, 'wrong');
  }
}
function completeTarget(S, e) {
  var t = S.cur, perfect = S.mist === 0;
  S.done++;
  if (perfect) { S.combo++; S.best = Math.max(S.best, S.combo); }
  var bonus = 3 + Math.min(S.combo, 5); if (S.x2) { bonus *= 2; S.x2 = false; }
  if (S.live) bonus = perfect ? livePt(S, LV.clean + Math.round(5 * Math.max(0, 1 - (S.form.y - S.form.top) / S.form.span)) + Math.min(5, S.combo - 1)) : 0; // 편대가 높이 있을 때 완성할수록 많이
  S.coins += bonus;
  if (S.live) { /* 다시 할 낱말·하트·방패·보급 상자는 대결에 없어요 */ }
  else if (perfect) { if (S.mastered.indexOf(t.key) < 0) S.mastered.push(t.key); if (S.phase === 'redo') S.redoOk++; }
  else if (S.phase === 'main') S.redo.push(t);
  var rescue = false;
  if (S.hearts === 1 && !S.over) { S.hearts = 2; rescue = true; }
  S.shield = !S.live;
  emit(S, 'word', { t: t, perfect: perfect, x: e.x, y: e.y, bonus: bonus, rescue: rescue, phase: S.phase });
  if (S.boss && S.phase === 'main' && !S.boss.dead) {
    S.boss.hp--; S.boss.hit = 1; emit(S, 'bossHit', { hp: S.boss.hp });
    if (!S.boss.angry && S.boss.hp <= S.boss.max / 2) { S.boss.angry = true; emit(S, 'bossAngry'); }
  }
  if (perfect && S.done % 2 === 1 && S.queue.length && !S.live) { // 보급 상자: 잡으러 갈지 고르기
    var types = ['shield', 'slow', 'x2'];
    S.caps.push({ x: e.x, y: e.y, type: types[S.capN++ % 3], vy: 120 * KV });
  }
  S.enemies.forEach(function (x) { if (x.alive) { x.alive = false; emit(S, 'flee', { x: x.x, y: x.y, ch: x.ch, kind: x.kind }); } });
  S.form = null; S.bombs = []; S.pause = S.live ? 0.5 : 0.9;
}

/* ---------- 반 대결 ----------
   하트와 방패 없이 이어져요. 틀리거나 편대가 선에 닿으면 점수를 조금 잃고, 정답을 보는 동안(lock) 쏠 수 없어요. 쓰던 글자는 그대로 남아요. */
function livePt(S, n) { var a = S.live.sc; S.live.sc = Math.max(0, a + n); return S.live.sc - a; }
function liveLose(S, why) {
  var L = S.live, t = S.cur, first = why !== 'bomb' && S.mist === 1, lost = -livePt(S, -LV.lose[why]);
  if (why !== 'bomb') { S.combo = 0; L.lock = LV.lock[why]; L.hold = false; liveClear(S); if (first) L.miss.push(t.kind === 'spell' ? [t.word, t.ko] : [t.full, t.ko]); }
  L.pt = lost; emit(S, 'lose', { why: why, first: first, pt: lost });
}
function liveClear(S) { S.ship.aim = null; S.live.next = []; S.enemies.concat(S.live.stars).forEach(function (e) { e.q = false; }); }
function liveAim(S, id) { // 빨리 이어 눌러도 누른 차례대로 쏴요
  var L = S.live, e = enemyById(S, id);
  if (!e || e.res || e.q || L.lock > 0 || L.next.length > 3) return;
  if (S.ship.aim == null) S.ship.aim = id; else L.next.push(id);
  e.q = true; S.ship.fireArrive = false;
}
/* 친구가 보낸 별똥별: 편대가 없는 쪽 하늘로 천천히 떨어져요 */
function star(S, by, v) {
  var L = S.live; if (!L || S.over || L.stars.length > 1) return;
  var cx = S.form ? Math.sin(S.form.sway + 0.8 + S.form.swPh) : S.nid % 2 - 0.5, x0 = cx > 0 ? 0.1 : 0.9, x1 = cx > 0 ? 0.24 : 0.76;
  L.stars.push({ id: S.nid++, star: true, alive: true, by: by, v: v, x: W * x0, y: -30, vx: W * (x1 - x0) / LV.starT, vy: (SHIP_Y + 30) / LV.starT, w: 44, h: 44 });
  emit(S, 'star', { by: by });
}
function endStar(S, m, shot) {
  m.alive = false; S.live.stars.splice(S.live.stars.indexOf(m), 1);
  emit(S, shot ? 'starHit' : 'starMiss', { x: m.x, y: m.y, by: m.by, pt: Math.abs(livePt(S, shot ? LV.star : -LV.star)) });
}
function liveStep(S, dt) {
  var L = S.live;
  if (L.lock > 0) { L.lock -= dt; if (L.lock <= 0) emit(S, 'unlock'); }
  if (S.ship.aim == null && L.next.length) S.ship.aim = L.next.shift();
  L.stars.slice().forEach(function (m) { m.x += m.vx * dt; m.y += m.vy * dt; if (m.y >= SHIP_Y + 8) endStar(S, m, false); });
}
function finish(S, win) {
  if (S.over) return;
  S.over = true; S.win = win;
  S.stars = !win ? 0 : (S.lost === 0 && S.wrongs <= 1 ? 3 : (S.lost <= Math.floor(S.maxH / 2) ? 2 : 1));
  if (win) S.coins += S.stars * 5;
  emit(S, 'end', { win: win });
}

/* ---------- 조작 ---------- */
function aim(S, id) {
  if (S.over) return;
  if (S.live) { liveAim(S, id); return; }
  var e = S.enemies.filter(function (x) { return x.id === id && x.alive; })[0];
  if (!e) return;
  if (e.res) return;
  S.ship.aim = id; S.ship.fireArrive = false;
}
function aimLetter(S, ch) {
  if (S.over || !S.cur) return false;
  var best = null, bd = 1e9;
  S.enemies.forEach(function (e) { if (e.alive && !e.res && e.ch.toLowerCase() === ch) { var d = Math.abs(e.x - S.ship.x); if (d < bd) { bd = d; best = e; } } });
  if (best) { aim(S, best.id); return true; }
  return false;
}
function moveTo(S, x, fire) { if (S.live && S.ship.aim != null) return; S.ship.aim = null; S.ship.goal = Math.max(30, Math.min(W - 30, x)); S.ship.fireArrive = !!fire; }
function fire(S, homing) {
  var sh = S.ship;
  if (sh.cool > 0 || sh.stun > 0 || S.over) return false;
  var idx = -1, he = null;
  if (S.live && (S.live.lock > 0 || S.live.hold || (needNow(S) == null && !(enemyById(S, homing) || {}).star))) return false; // 정답을 보는 동안, 틀린 총알이나 마지막 글자의 총알이 날아가는 동안
  sh.cool = S.live ? LV.cool : 0.2; S.idleT = 0;
  if (homing != null) { he = enemyById(S, homing); if (!he || he.res) return false; if (he.star) he.res = true; else idx = judge(S, he); }
  if (S.live && he && !he.star && idx < 0) S.live.hold = true;
  S.shots.push({ x: sh.x, y: SHIP_Y - 26, target: homing != null ? homing : null, idx: idx, star: !!(he && he.star) });
  emit(S, 'shoot', { x: sh.x });
  return true;
}
function enemyById(S, id) {
  for (var i = 0; i < S.enemies.length; i++) if (S.enemies[i].id === id && S.enemies[i].alive) return S.enemies[i];
  if (S.live) for (i = 0; i < S.live.stars.length; i++) if (S.live.stars[i].id === id) return S.live.stars[i];
  return null;
}

/* ---------- 한 걸음 ---------- */
function step(S, dt) {
  if (S.over) return;
  S.t += dt;
  if (S.bot) botStep(S, dt);
  var sh = S.ship;
  sh.cool -= dt; sh.stun -= dt; S.inv -= dt; S.help -= dt; S.slow -= dt;
  if (S.boss && S.boss.hit > 0) S.boss.hit -= dt * 2;
  if (S.live) liveStep(S, dt);
  // 배 움직임
  var spd = S.live ? LV.ship : 560, px = sh.x;
  if (sh.dir) { if (S.live && sh.aim != null) liveClear(S); sh.x += sh.dir * spd * dt; sh.goal = sh.x; sh.aim = null; }
  else {
    if (sh.aim != null) { var te = enemyById(S, sh.aim); if (!te) sh.aim = null; else sh.goal = te.x; }
    var dx = sh.goal - sh.x; sh.x += Math.max(-spd * dt, Math.min(spd * dt, dx));
  }
  sh.x = Math.max(30, Math.min(W - 30, sh.x));
  sh.tilt = (sh.x - px) / Math.max(dt, 1e-3) / spd;
  if (sh.aim != null) { var ae = enemyById(S, sh.aim); if (ae && Math.abs(ae.x - sh.x) < 26 && !(S.form && S.form.enter > 0.15)) { if (fire(S, ae.id)) sh.aim = null; } }
  else if (sh.fireArrive && Math.abs(sh.goal - sh.x) < 4) { if (fire(S, null)) sh.fireArrive = false; }

  // 쉬는 틈(낱말 완성 뒤)
  if (S.pause > 0) {
    S.pause -= dt;
    stepCaps(S, dt); stepShots(S, dt);
    if (S.pause <= 0) nextTarget(S);
    return;
  }
  var F = S.form;
  if (F) {
    if (F.enter > 0) F.enter = Math.max(0, F.enter - dt / (S.live ? 0.45 : 0.75));
    else {
      var fac = S.live && S.live.lock > 0 ? 0 : (S.slow > 0 ? 0.45 : 1) * (S.boss && S.boss.angry ? 1.15 : 1);
      F.y += F.vy * dt * fac;
    }
    placeEnemies(S, dt);
    // 침공
    var low = -1e9; S.enemies.forEach(function (e) { if (e.alive) low = Math.max(low, e.y + e.h / 2); });
    if (low >= DANGER) {
      S.invades++; S.mist++; S.help = 2.5;
      emit(S, 'invade', { need: needNow(S) });
      F.y = F.top - 10; F.enter = 0.6;
      loseHeart(S, 'invade');
      if (S.over) return;
    }
  }
  // 폭탄
  if (F && F.enter <= 0 && !(S.live && S.live.lock > 0)) {
    S.idleT = (S.idleT || 0) + dt;
    S.hurry = !S.live && S.idleT > (S.cur && S.cur.kind !== 'spell' && !S.pend ? 10 : 7); // 오래 안 쏘면 폭탄이 쏟아져요(새 문장은 읽을 틈을 더 줘요)
    S.bombT -= dt * (S.hurry ? 2.6 : 1);
    if (S.bombT <= 0) {
      var alive = S.enemies.filter(function (e) { return e.alive; });
      if (S.boss && !S.boss.dead && S.R() < 0.4) S.charge = { boss: true, t: 0.55 };
      else if (alive.length) S.charge = { id: alive[Math.floor(S.R() * alive.length)].id, t: 0.55 };
      S.bombT = S.def.bomb * (0.8 + 0.4 * S.R()) * (S.boss && S.boss.angry ? 0.8 : 1);
    }
    if (S.charge) { // 폭탄을 떨어뜨리기 전에 0.55초 빨갛게 빛나요(피할 틈)
      S.charge.t -= dt * (S.hurry ? 2 : 1);
      var src = null;
      if (S.charge.boss) src = { x: W / 2 + Math.sin(S.t * 0.7) * 120, y: 80 };
      else src = enemyById(S, S.charge.id);
      if (!src) S.charge = null;
      else if (S.charge.t <= 0) {
        S.charge = null;
        var vy = (S.g === 6 ? 215 : 200) * KV, tt = (SHIP_Y - src.y) / vy;
        var vx = Math.max(-120, Math.min(120, (sh.x - src.x) / tt * 0.85));
        S.bombs.push({ x: src.x, y: src.y + 18, vx: vx, vy: vy });
        emit(S, 'drop', { x: src.x, y: src.y });
      }
    }
  }
  stepShots(S, dt);
  // 폭탄 움직임·맞음
  for (var i = S.bombs.length - 1; i >= 0; i--) {
    var b = S.bombs[i]; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y > H + 20) { S.bombs.splice(i, 1); continue; }
    if (Math.abs(b.y - SHIP_Y) < 22 && Math.abs(b.x - sh.x) < 28) {
      S.bombs.splice(i, 1);
      if (S.inv > 0) continue;
      S.inv = 1.6; sh.stun = 0.45; S.bombHits++;
      if (S.shield) { S.shield = false; S.combo = 0; emit(S, 'shieldPop', { x: sh.x }); }
      else { emit(S, 'boom', { x: sh.x }); loseHeart(S, 'bomb'); if (S.over) return; }
    }
  }
  stepCaps(S, dt);
}
function stepShots(S, dt) {
  for (var i = S.shots.length - 1; i >= 0; i--) {
    var s = S.shots[i], gone = false;
    if (s.target != null) {
      var e = enemyById(S, s.target);
      if (!e || (S.pause > 0 && !e.star)) { S.shots.splice(i, 1); continue; }
      var dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy), v = (S.live ? 1700 : 1150) * KV * dt;
      if (d <= v + 14) { S.shots.splice(i, 1); hit(S, e, s.idx); if (S.over) return; continue; }
      s.x += dx / d * v; s.y += dy / d * v;
    } else {
      s.y -= 1050 * dt;
      if (S.pause <= 0 && !(S.live && S.live.lock > 0)) for (var k = 0; k < S.enemies.length; k++) {
        var en = S.enemies[k];
        if (en.alive && !en.res && Math.abs(en.x - s.x) < en.w / 2 + 4 && Math.abs(en.y - s.y) < en.h / 2 + 6) { S.shots.splice(i, 1); gone = true; hit(S, en, judge(S, en)); break; }
      }
      if (S.over) return;
      if (S.live && !gone) { var m = S.live.stars.filter(function (q) { return Math.abs(q.x - s.x) < 28 && Math.abs(q.y - s.y) < 28; })[0]; if (m) { S.shots.splice(i, 1); gone = true; hit(S, m); } }
      if (!gone && s.y < -20) S.shots.splice(i, 1);
    }
  }
}
function stepCaps(S, dt) {
  for (var i = S.caps.length - 1; i >= 0; i--) {
    var c = S.caps[i]; c.y += c.vy * dt;
    if (Math.abs(c.y - SHIP_Y) < 30 && Math.abs(c.x - S.ship.x) < 38) {
      S.caps.splice(i, 1);
      if (c.type === 'shield') { S.shield = true; S.inv = Math.max(S.inv, 0.5); }
      else if (c.type === 'slow') { S.slow = 7; }
      else S.x2 = true;
      emit(S, 'cap', { cap: c.type, x: c.x });
    } else if (c.y > H + 20) S.caps.splice(i, 1);
  }
}

/* ---------- 자동 시험 봇 ---------- */
// good: 빠르고 정확 · mid: 평범한 학생(정답 약 80%, 느림) · bad: 아무거나 · idle: 손 뗌
function botStep(S, dt) {
  var B = S.bot; if (B.kind === 'idle') return;
  var sh = S.ship;
  // 폭탄 피하기: 사람처럼 0.15~0.45초 늦게 알아채요. 보통 학생은 4번 중 3번만 피하려 해요.
  S.bombs.forEach(function (b) {
    if (b.seen) return; b.seen = true;
    var p = B.kind === 'good' ? 1 : B.kind === 'mid' ? 0.75 : 0;
    if (S.R() < p) (B.react = B.react || []).push({ b: b, t: 0.15 + S.R() * 0.3 });
  });
  if (B.react && B.react.length) {
    for (var i = B.react.length - 1; i >= 0; i--) {
      var rx = B.react[i]; rx.t -= dt; if (rx.t > 0) continue;
      B.react.splice(i, 1);
      if (S.bombs.indexOf(rx.b) < 0) continue;
      var land = rx.b.x + rx.b.vx * Math.max(0, (SHIP_Y - rx.b.y) / rx.b.vy);
      if (Math.abs(land - sh.x) < 46 && S.inv <= 0) { sh.aim = null; var nx = sh.x + (land > sh.x ? -100 : 100); if (nx < 40 || nx > W - 40) nx = sh.x + (land > sh.x ? 100 : -100); sh.goal = nx; B.wait = Math.max(B.wait, 0.35); }
    }
  }
  B.wait -= dt;
  if (B.wait > 0 || sh.aim != null || S.pause > 0 || !S.form || S.form.enter > 0) return;
  var alive = S.enemies.filter(function (e) { return e.alive && !e.res; }); if (!alive.length) return;
  var right = alive.filter(function (e) { return matches(S, e); }), pick;
  var MID = { copy: 0.93, blank: 0.88, listen: 0.85, sent: 0.86, chips: 0.88, qa: 0.84 };
  var pr = B.kind === 'good' ? 0.99 : B.kind === 'mid' ? (S.help > 0 || S.mist >= 2 ? 0.96 : (MID[S.cur.mode] || 0.85)) : 0;
  if (right.length && S.R() < pr) pick = right[Math.floor(S.R() * right.length)];
  else pick = alive[Math.floor(S.R() * alive.length)];
  aim(S, pick.id);
  B.wait = B.kind === 'good' ? 0.35 : B.kind === 'mid' ? 0.95 + S.R() * 0.8 : 0.9;
}

/* 화면 없이 한 판 돌리기(시험용) */
function simulate(o) {
  var S = newRound(o), dt = 1 / 30;
  while (!S.over && S.t < 600) { step(S, dt); S.ev.length = 0; }
  return S;
}

root.SS = { W: W, H: H, SHIP_Y: SHIP_Y, DANGER: DANGER, LV: LV, setWorld: setWorld, newRound: newRound, begin: nextTarget, star: star, step: step, aim: aim, aimLetter: aimLetter, moveTo: moveTo, fire: fire, needNow: needNow, matches: matches, simulate: simulate };
})(typeof window !== 'undefined' ? window : globalThis);
