/* 스펠링 슈터 — 문제 만들기 (교과서 단원 자료 content.js 만 씀) */
(function (root) {
'use strict';
var C = root.ENG_CONTENT;

function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(a, R) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function unit(g, u) { return C['g' + g][u - 1]; }
function lettersOf(s) { return (s.toLowerCase().match(/[a-z]/g) || []); }

/* 판 종류 — 4학년과 6학년은 구성이 달라요 */
var DEF = {
  4: [
    { name: '보고 쏘기', mode: 'copy', n: 9, dec: 5, T: 27, bomb: 4.2, hearts: 4, tip: '보이는 철자를 차례로 쏴요' },
    { name: '듣고 쏘기', mode: 'listen', n: 10, dec: 5, T: 30, bomb: 4.7, hearts: 5, tip: '듣고 철자를 차례로 쏴요' },
    { name: '빈칸 쏘기', mode: 'blank', n: 10, dec: 7, T: 23, bomb: 4.0, hearts: 4, tip: '빈칸 글자만 쏴요' },
    { name: '문장 쏘기', mode: 'chips', n: 8, dec: 2, T: 36, bomb: 5.0, hearts: 5, tip: '낱말을 문장 순서로 쏴요' },
    { name: '대장 우주선', mode: 'boss', n: 9, dec: 5, T: 30, bomb: 4.3, hearts: 5, boss: true, tip: '철자를 완성해 대장선을 부숴요' },
    { name: '섞어 도전', mode: 'mix', n: 11, dec: 5, T: 27, bomb: 4.4, hearts: 5, tip: '여러 단원이 섞여 와요' }
  ],
  6: [
    { name: '듣고 쏘기', mode: 'listen', n: 9, dec: 3, T: 33, bomb: 5.8, hearts: 5, tip: '듣고 철자를 차례로 쏴요' },
    { name: '문장 빈칸', mode: 'sent', n: 9, dec: 5, T: 30, bomb: 4.7, hearts: 5, tip: '문장의 빈칸 낱말을 쏴요' },
    { name: '문장 쏘기', mode: 'chips', n: 8, dec: 3, T: 36, bomb: 4.6, hearts: 5, tip: '들은 문장을 순서대로 쏴요' },
    { name: '묻고 답하기', mode: 'qa', n: 7, dec: 3, T: 36, bomb: 4.6, hearts: 5, tip: '알맞은 대답을 순서대로 쏴요' },
    { name: '대장 우주선', mode: 'boss', n: 9, dec: 4, T: 34, bomb: 5.4, hearts: 6, boss: true, tip: '맞힐 때마다 대장선이 부서져요' },
    { name: '섞어 도전', mode: 'mix', n: 10, dec: 4, T: 30, bomb: 4.7, hearts: 5, tip: '여러 단원이 섞여 와요' }
  ]
};

/* ---------- 고유명사(문장 첫머리에서도 대문자로 두는 낱말) ---------- */
var PROPER = {};
(function () {
  ['g4', 'g6'].forEach(function (g) {
    C[g].forEach(function (u) {
      var texts = u.sentences.map(function (s) { return s.en; });
      u.qa.forEach(function (q) { texts.push(q.q, q.a); });
      texts.forEach(function (t) {
        var start = true;
        t.split(/\s+/).forEach(function (tok) {
          var w = tok.replace(/[.,?!"]/g, '');
          if (!start && /^[A-Z]/.test(w) && !/^I('|$)/.test(w)) PROPER[w] = 1;
          start = /[.?!]$/.test(tok);
        });
      });
      u.words.forEach(function (w) { if (/^[A-Z]/.test(w.en)) w.en.split(' ').forEach(function (x) { PROPER[x] = 1; }); });
    });
  });
})();
var KNOWN_S = {}, KNOWN_W = {}; // 오답 조각·글자로 다른 정답이 만들어지는지 보려고
['g4', 'g6'].forEach(function (g) { C[g].forEach(function (u) {
  u.sentences.forEach(function (x) { KNOWN_S[normS(x.en)] = 1; });
  u.qa.forEach(function (x) { KNOWN_S[normS(x.a)] = 1; KNOWN_S[normS(x.q)] = 1; });
  u.words.forEach(function (w) { (KNOWN_W[w.en.toLowerCase()] = KNOWN_W[w.en.toLowerCase()] || []).push(w.ko); });
}); });
function normS(t) { return t.toLowerCase().replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim(); }
function koSame(a, b) { var A = a.split(/,\s*/), B = b.split(/,\s*/); return A.some(function (x) { return B.indexOf(x) >= 0; }); }
/* 오답 조각 c 를 어느 자리에 넣어도 이미 있는 다른 문장이 되면 true */
function chipMakesOther(chips, c) {
  for (var i = 0; i < chips.length; i++) { var t = chips.slice(); t[i] = c; if (KNOWN_S[normS(t.join(' '))]) return true; }
  return false;
}
/* 오답 글자 x 를 쏠 글자 자리에 넣었을 때 같은 뜻의 다른 낱말이 되면 true */
function letterMakesOther(slots, x, ko) {
  for (var i = 0; i < slots.length; i++) {
    if (slots[i].pre) continue;
    var w = slots.map(function (s, j) { return j === i ? x : s.c; }).join('').toLowerCase();
    if (KNOWN_W[w] && KNOWN_W[w].some(function (k) { return koSame(k, ko); })) return true;
  }
  return false;
}
function chipText(tok, i) {
  var w = tok.replace(/[.,?!"]/g, '');
  if (i === 0 && !PROPER[w] && !/^I('|$)/.test(w)) w = w.charAt(0).toLowerCase() + w.slice(1);
  return w;
}
function chipsOf(s) { return s.trim().split(/\s+/).map(chipText).filter(function (x) { return x; }); }

/* ---------- 철자 문제 ---------- */
var CONF = { a: 'eou', b: 'dpq', c: 'ksx', d: 'bpq', e: 'aio', f: 'tvp', g: 'jqy', h: 'nkb', i: 'lje', j: 'gyi', k: 'ch', l: 'ift', m: 'nw', n: 'mhu', o: 'uae', p: 'bqd', q: 'gpd', r: 'nl', s: 'czx', t: 'fl', u: 'vno', v: 'wuy', w: 'vm', x: 'zks', y: 'vjg', z: 'sx' };
function spellTarget(w, R, opt) {
  var word = w.en, slots = [], parts = word.split(' ');
  var total = lettersOf(word).length;
  var preWord = {}; // 긴 말은 짧은 낱말부터 미리 채워 10글자 이하로
  if (total > 10) {
    var order = parts.map(function (p, i) { return i; }).sort(function (a, b) { return lettersOf(parts[a]).length - lettersOf(parts[b]).length; });
    for (var k = 0; k < order.length - 1 && total > 10; k++) { preWord[order[k]] = 1; total -= lettersOf(parts[order[k]]).length; }
  }
  parts.forEach(function (p, pi) {
    if (pi > 0) slots.push({ c: ' ', pre: true });
    p.split('').forEach(function (ch) { slots.push({ c: ch, pre: !/[a-z]/i.test(ch) || !!preWord[pi] }); });
  });
  if (opt.blank) { // 빈칸: 약 40% 를 미리 채움(쏠 글자는 3개 이상)
    var need = []; slots.forEach(function (s, i) { if (!s.pre) need.push(i); });
    var k2 = Math.min(Math.round(need.length * 0.4), need.length - 3);
    shuffle(need, R).slice(0, Math.max(0, k2)).forEach(function (i) { slots[i].pre = true; slots[i].given = true; });
  }
  var seq = []; slots.forEach(function (s) { if (!s.pre) seq.push(s.c.toLowerCase()); });
  var inWord = {}; lettersOf(word).forEach(function (c) { inWord[c] = 1; });
  var dec = [], cand = [];
  seq.forEach(function (c) { (CONF[c] || '').split('').forEach(function (x) { cand.push(x); }); });
  cand = shuffle(cand, R);
  'abcdefghijklmnopqrstuvwxyz'.split('').forEach(function (x) { if (R() < 0.5) cand.push(x); });
  shuffle('abcdefghijklmnopqrstuvwxyz'.split(''), R).forEach(function (x) { cand.push(x); });
  cand.forEach(function (x) { if (dec.length < opt.dec && !inWord[x] && dec.indexOf(x) < 0 && !letterMakesOther(slots, x, w.ko)) dec.push(x); });
  return { kind: 'spell', key: 'w:' + word, word: word, ko: w.ko, emoji: w.emoji || '', say: opt.say || word, slots: slots, seq: seq, dec: dec,
    show: opt.show || '', sentence: opt.sentence || '', sentKo: opt.sentKo || '', full: opt.full || word };
}

/* ---------- 낱말 조각(문장) 문제 ---------- */
function chipTarget(text, ko, key, R, opt, pool, ban) {
  var chips = chipsOf(text), low = {};
  chips.forEach(function (c) { low[c.toLowerCase()] = 1; });
  (ban || []).forEach(function (b) { chipsOf(b).forEach(function (c) { low[c.toLowerCase()] = 1; }); });
  var dec = [];
  shuffle(pool, R).forEach(function (c) { if (dec.length < opt.dec && !low[c.toLowerCase()] && dec.indexOf(c) < 0 && c.length > 1 && !chipMakesOther(chips, c)) dec.push(c); });
  return { kind: 'chips', key: key, full: text, ko: ko, say: opt.say || text, q: opt.q || '', qko: opt.qko || '', seq: chips, dec: dec };
}
function chipPool(us) {
  var p = {};
  us.forEach(function (u) {
    u.sentences.forEach(function (s) { chipsOf(s.en).forEach(function (c) { p[c] = 1; }); });
    u.qa.forEach(function (q) { chipsOf(q.a).forEach(function (c) { p[c] = 1; }); });
  });
  return Object.keys(p);
}

/* ---------- 단원별 재료 ---------- */
function spellWords(u) { return u.words.filter(function (w) { return lettersOf(w.en).length >= 2; }); }
function wordRe(word) { return new RegExp('(^|[^A-Za-z\'])(' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=[^A-Za-z]|$)', 'i'); }
function sentPairs(u) { // 낱말이 들어 있는 문장
  var texts = u.sentences.map(function (s) { return { en: s.en, ko: s.ko }; });
  u.qa.forEach(function (q) { texts.push({ en: q.a, ko: q.ko[1] }); });
  var out = [];
  spellWords(u).forEach(function (w) {
    var hit = texts.filter(function (t) { return wordRe(w.en).test(t.en) && t.en.toLowerCase() !== w.en.toLowerCase(); });
    if (hit.length) out.push({ w: w, s: hit });
  });
  return out;
}
function shortSents(g, u) {
  var max = g === 4 ? 5 : 9, min = g === 4 ? 2 : 3, seen = {}, out = [];
  u.sentences.forEach(function (s) { var n = chipsOf(s.en).length; if (n >= min && n <= max && !seen[s.en]) { seen[s.en] = 1; out.push({ en: s.en, ko: s.ko }); } });
  if (g === 4) u.qa.forEach(function (q) { var n = chipsOf(q.a).length; if (n >= min && n <= max && !seen[q.a]) { seen[q.a] = 1; out.push({ en: q.a, ko: q.ko[1] }); } });
  return out;
}
function qaList(u) {
  var seen = {}, out = [];
  u.qa.forEach(function (q) { var n = chipsOf(q.a).length; var k = q.q + '|' + q.a; if (n >= 2 && n <= 10 && !seen[k]) { seen[k] = 1; out.push(q); } });
  return out;
}

function mkSpell(g, w, R, d, mode) {
  return spellTarget(w, R, { dec: d.dec, blank: mode === 'blank', show: mode === 'copy' ? 'ghost' : '' });
}
function mkSent(w, pair, R, d) {
  var s = pair[Math.floor(R() * pair.length)];
  var m = wordRe(w.en).exec(s.en), i = m.index + m[1].length;
  var t = spellTarget(w, R, { dec: d.dec, say: s.en, sentence: s.en.slice(0, i) + '\u0001' + s.en.slice(i + m[2].length), sentKo: s.ko, full: s.en });
  t.mode = 'sent'; return t;
}
function mkChips(g, s, R, d, us) {
  var t = chipTarget(s.en, s.ko, 's:' + s.en, R, d, chipPool(us), null); t.mode = 'chips'; return t;
}
function mkQa(q, R, d, u, us) {
  var others = u.qa.filter(function (x) { return x.q === q.q && x.a !== q.a; }).map(function (x) { return x.a; });
  var t = chipTarget(q.a, q.ko[1], 'q:' + q.q + '|' + q.a, R, d, chipPool(us), others.concat([q.q]));
  t.q = q.q; t.qko = q.ko[0]; t.say = q.q; t.mode = 'qa'; return t;
}

/* 한 판의 문제 목록 */
function build(g, uN, r, seed) {
  var d = DEF[g][r - 1], R = rng(seed || 1), u = unit(g, uN), out = [], us = [u];
  var take = function (list, n) { return shuffle(list, R).slice(0, n); };
  if (d.mode === 'copy' || d.mode === 'listen' || d.mode === 'blank') {
    out = take(spellWords(u), d.n).map(function (w) { var t = mkSpell(g, w, R, d, d.mode); t.mode = d.mode; return t; });
  } else if (d.mode === 'sent') {
    var sp = sentPairs(u), got = take(sp, d.n);
    out = got.map(function (p) { return mkSent(p.w, p.s, R, d); });
    if (out.length < d.n) { var have = {}; got.forEach(function (p) { have[p.w.en] = 1; });
      take(spellWords(u).filter(function (w) { return !have[w.en]; }), d.n - out.length).forEach(function (w) { var t = mkSpell(g, w, R, d, 'listen'); t.mode = 'listen'; out.push(t); }); }
  } else if (d.mode === 'chips') {
    out = take(shortSents(g, u), d.n).map(function (s) { return mkChips(g, s, R, d, us); });
  } else if (d.mode === 'qa') {
    out = take(qaList(u), d.n).map(function (q) { var dd = chipsOf(q.a).length > 8 ? { dec: 2 } : d; return mkQa(q, R, dd, u, us); });
    if (out.length < d.n) { var hv = {}; out.forEach(function (t) { hv[t.full] = 1; });
      take(shortSents(g, u).filter(function (s) { return !hv[s.en]; }), d.n - out.length).forEach(function (s) { out.push(mkChips(g, s, R, { dec: 3 }, us)); }); }
  } else if (d.mode === 'boss') {
    if (g === 4) {
      var ws = take(spellWords(u), d.n);
      out = ws.map(function (w, i) { var m = i % 2 ? 'blank' : 'listen'; var t = mkSpell(g, w, R, d, m); t.mode = m; return t; });
    } else {
      var sp2 = take(sentPairs(u), 4), used = {};
      sp2.forEach(function (p) { used[p.w.en] = 1; out.push(mkSent(p.w, p.s, R, d)); });
      var dq = { dec: 3 }; take(qaList(u), 3).forEach(function (q) { out.push(mkQa(q, R, dq, u, us)); });
      take(spellWords(u).filter(function (w) { return !used[w.en]; }), d.n - out.length).forEach(function (w) { var t = mkSpell(g, w, R, d, 'listen'); t.mode = 'listen'; out.push(t); });
      out = shuffle(out, R);
    }
  } else if (d.mode === 'mix') {
    var units = []; for (var i = 1; i <= uN; i++) units.push(unit(g, i));
    var cand = [];
    units.forEach(function (uu, ui) {
      var wt = uu === u ? 2 : 1;
      spellWords(uu).forEach(function (w) { for (var k = 0; k < wt; k++) cand.push({ t: 'w', w: w, u: uu }); });
      if (g === 6) qaList(uu).forEach(function (q) { cand.push({ t: 'q', q: q, u: uu }); });
    });
    var seen = {};
    shuffle(cand, R).forEach(function (c) {
      if (out.length >= d.n) return;
      var key = c.t === 'w' ? c.w.en : c.q.q + c.q.a; if (seen[key]) return; seen[key] = 1;
      if (c.t === 'w') { var m = R() < 0.35 ? 'blank' : 'listen'; var t = mkSpell(g, c.w, R, d, m); t.mode = m; out.push(t); }
      else out.push(mkQa(c.q, R, { dec: 3 }, c.u, [c.u]));
    });
  }
  out.forEach(function (t, i) { t.i = i; });
  return { def: d, targets: out };
}

/* ---------- 반 대결: 끝없이 이어지는 문제 ----------
   씨앗이 같으면 몇 번째 문제든 반 모두에게 같아요. 처음 나온 낱말은 두세 문제 뒤에 한 번 더 나와요
   (4학년은 보고 쓴 낱말을 안 보고, 6학년은 듣고 쓴 낱말을 문장 속에서). */
var TURN = { 4: ['copy', 'copy', 'again', 'chips', 'again', 'copy', 'chips', 'again'], 6: ['new', 'chips', 'again', 'qa'] };
function endless(g, uN, seed) {
  var u = unit(g, uN), us = [u], list = [], used = {}, pairs = {};
  sentPairs(u).forEach(function (p) { pairs[p.w.en] = p; });
  var pool = { w: spellWords(u), s: shortSents(g, u).filter(function (s) { return chipsOf(s.en).length <= 7; }), q: g === 6 ? qaList(u).filter(function (q) { return chipsOf(q.a).length <= 8; }) : [] };
  // 한 바퀴를 다 돌면 다시 섞어요. who 가 다르면 따로 세어요(처음 나온 낱말과 다시 나온 낱말)
  function draw(name, who) {
    var a = pool[name], k = used[who] = (used[who] || 0) + 1, lap = Math.floor((k - 1) / a.length);
    return { it: shuffle(a, rng(seed + lap * 101 + name.charCodeAt(0)))[(k - 1) % a.length], lap: lap };
  }
  function seen(t, n) { return list.slice(-n).some(function (o) { return o.full === t.full; }); }
  function make(i, turn) {
    var R = rng(seed * 31 + i * 7919 + 7), d, t, mode;
    if (turn === 'qa' && pool.q.length < 3) turn = 'chips';
    if (turn === 'qa') { d = draw('q', 'q').it; t = mkQa(d, R, { dec: 3 }, u, us); }
    else if (turn === 'chips') { d = draw('s', 's').it; t = mkChips(g, d, R, { dec: g === 4 ? 2 : 3 }, us); }
    else {
      d = draw('w', turn === 'again' ? 'again' : 'new');
      if (g === 6 && turn === 'again' && pairs[d.it.en]) t = mkSent(d.it, pairs[d.it.en].s, R, { dec: 5 });
      if (!t || seen(t, 3)) { mode = turn === 'copy' ? (d.lap ? 'blank' : 'copy') : 'listen'; t = mkSpell(g, d.it, R, { dec: g === 4 ? 5 : 4 }, mode); t.mode = mode; }
    }
    t.i = i; t.T = t.kind === 'spell' ? 8 + 2.2 * t.seq.length : 10 + 3 * t.seq.length; // 편대가 선까지 내려오는 시간(초)
    return t;
  }
  return function (i) {
    while (list.length <= i) {
      var n = list.length, turn = TURN[g][n % TURN[g].length], t = make(n, turn);
      for (var k = 0; k < 3 && t.kind === 'chips' && seen(t, 5); k++) t = make(n, turn); // 방금 나온 문장은 건너뛰어요
      list.push(t);
    }
    return list[i];
  };
}

/* 단원에서 익힐 수 있는 것(익힌 낱말·표현 n/N 의 N) */
function keys(g, uN) {
  var u = unit(g, uN), k = {};
  spellWords(u).forEach(function (w) { k['w:' + w.en] = 1; });
  shortSents(g, u).forEach(function (s) { k['s:' + s.en] = 1; });
  if (g === 6) qaList(u).forEach(function (q) { k['q:' + q.q + '|' + q.a] = 1; });
  return Object.keys(k);
}
function total(g, u) { return keys(g, u).length; }

root.QG = { chipMakesOther: chipMakesOther, letterMakesOther: letterMakesOther, DEF: DEF, build: build, endless: endless, keys: keys, total: total, unit: unit, rng: rng, shuffle: shuffle, chipsOf: chipsOf, lettersOf: lettersOf, units: function (g) { return C['g' + g]; } };
})(typeof window !== 'undefined' ? window : globalThis);
