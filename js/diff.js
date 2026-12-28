/* 원본과 수정본 대조. 결과 항목은 수정본 글자 위치(s,e)를 기준으로 한다. */
const Diff = (() => {
  const TOK = /\s|[가-힣]+|[A-Za-z]+|\d+(?:[.,]\d+)*|[^]/gu;
  const toks = s => s.match(TOK) || [];
  const flat = s => s.replace(/\s+/g, '');
  const memo = new Map(); // 같은 글의 글자 묶음을 되풀이해 세지 않는다
  function grams(s) { let r = memo.get(s); if (!r) { if (memo.size > 20000) memo.clear(); memo.set(s, r = count2(s)); } return r; }
  function count2(s) { const m = new Map(), t = flat(s); for (let i = 0; i < t.length - 1; i++) { const g = t.substr(i, 2); m.set(g, (m.get(g) || 0) + 1); } return { m, n: Math.max(0, t.length - 1) }; }
  function sim(a, b) {
    if (!a.n || !b.n) return a.n === b.n ? 1 : 0;
    if (Math.min(a.n, b.n) / Math.max(a.n, b.n) < .15) return 0;
    let c = 0; const [p, q] = a.m.size < b.m.size ? [a, b] : [b, a];
    for (const [g, k] of p.m) c += Math.min(k, q.m.get(g) || 0);
    return 2 * c / (a.n + b.n);
  }
  function lev(a, b) { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return d[b.length]; }

  /* 토큰 단위 LCS → [type, aStart, aEnd, bStart, bEnd] */
  function ops(A, B) {
    let p = 0, x = A.length, y = B.length;
    while (p < x && p < y && A[p] === B[p]) p++;
    while (x > p && y > p && A[x - 1] === B[y - 1]) { x--; y--; }
    const n = x - p, m = y - p, out = []; if (!n && !m) return out;
    if (!n || !m || n * m > 9e6) return [[p, x, p, y]];
    const w = m + 1, L = new Uint16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * w + j] = A[p + i] === B[p + j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
    let i = 0, j = 0, cur = null;
    while (i < n || j < m) {
      if (i < n && j < m && A[p + i] === B[p + j]) { if (cur) { out.push(cur); cur = null; } i++; j++; continue; }
      cur ||= [p + i, p + i, p + j, p + j];
      if (j >= m || i < n && L[(i + 1) * w + j] >= L[i * w + j + 1]) cur[1] = p + ++i; else cur[3] = p + ++j;
    }
    if (cur) out.push(cur);
    // 사이에 공백 하나만 끼어 있으면 한 덩어리로 본다
    const mg = [];
    for (const o of out) {
      const l = mg[mg.length - 1];
      if (l && o[0] - l[1] === 1 && /^\s$/.test(A[l[1]]) && (l[1] > l[0] || l[3] > l[2]) && (o[1] > o[0] && o[3] > o[2] || l[1] > l[0] && l[3] > l[2])) { l[1] = o[1]; l[3] = o[3]; } else mg.push([...o]);
    }
    return mg;
  }
  const POLAR = [['유의(?:한|하게|하다|적)', '유의(?:하지|적이지)\\s*않'], ['증가', '감소'], ['상승', '하락'], ['높', '낮'], ['크(?:다|게|며|고)', '작(?:다|게|으|고)'], ['긍정', '부정'], ['양\\(\\+\\)|양의', '음\\([-−–]\\)|음의'], ['강화', '약화'], ['지지', '기각'], ['과대', '과소'], ['포함', '제외'], ['이상', '이하'], ['초과', '미만'], ['있', '없'], ['positive', 'negative'], ['increase', 'decrease'], ['higher', 'lower'], ['significant(?!ly in)', 'insignificant|not significant']].map(p => p.map(r => new RegExp(r, 'g')));
  const cnt = (s, r) => (s.match(r) || []).length;
  function flips(a, b) { for (const [p, q] of POLAR) { const dp = cnt(b, p) - cnt(a, p), dq = cnt(b, q) - cnt(a, q); if (dq > 0 && dp <= 0 && cnt(a, p) > 0 && cnt(a, q) < cnt(b, q) || dp > 0 && dq < 0) return true; } return /않/.test(b) !== /않/.test(a) && Math.abs(a.length - b.length) < 14 && /[가-힣]지\s*않/.test(a + b); }
  const nums = s => (s.match(/\d+(?:[.,]\d+)*/g) || []).sort().join('|');

  function label(from, to, ctx) {
    if (flat(from) === flat(to)) return ['띄어쓰기', '띄어쓰기를 바꿨습니다.'];
    const a = flat(from), b = flat(to), L = /[가-힣A-Za-z\d]/;
    if (nums(from) !== nums(to)) {
      if (/(표|그림|Table|Figure|제|장|절)\s*[<〈]?\s*$/.test(ctx) || /(표|그림|Table|Figure)\s*\d/.test(from + to)) return ['번호', '표, 그림, 장절 번호가 바뀌었습니다. 본문 언급도 함께 바뀌었는지 보세요.'];
      return ['숫자', a && b ? '숫자가 바뀌었습니다. 원자료와 맞는지 저자 확인이 필요합니다.' : a ? '숫자가 빠졌습니다.' : '숫자가 새로 들어갔습니다.', 1];
    }
    if (flips(ctx + from, ctx + to)) return ['뜻 변화', '증감, 긍정과 부정, 유의성 표현이 뒤집혔습니다. 의도한 수정인지 확인하세요.', 1];
    if (!L.test(a) && !L.test(b) || /^(&|and)$/.test(a) && /^(&|and)$/.test(b)) return ['문장부호', '문장부호나 기호를 바꿨습니다.'];
    if (!a) return ['추가', '새로 넣은 내용입니다.'];
    if (!b) return ['삭제', '빠진 내용입니다.'];
    if (Math.max(a.length, b.length) <= 10 && lev(a, b) <= 2) return ['오탈자', '낱말을 고쳤습니다.'];
    return ['문장', '문장을 다듬었습니다.'];
  }
  function inline(a, b, soft = []) {
    const A = toks(a), B = toks(b), ap = [0], bp = [0]; for (const t of A) ap.push(ap[ap.length - 1] + t.length); for (const t of B) bp.push(bp[bp.length - 1] + t.length);
    const out = [];
    for (const [i, j, k, l] of ops(A, B)) {
      let s0 = ap[i], s = bp[k], from = a.slice(s0, ap[j]), to = b.slice(s, bp[l]);
      if (flat(from) === flat(to)) { // 공백만 다르면 자리마다 하나씩
        let x = 0, y = 0;
        while (x < from.length || y < to.length) {
          const f = from.slice(x).match(/^\s*/)[0], t = to.slice(y).match(/^\s*/)[0];
          if (f !== t && !(f && t && f.length === t.length)) { const at = s + y; if (!soft.includes(at)) out.push({ s: at, e: at + t.length, a: s0 + x, from: f, to: t, cat: '띄어쓰기', why: t.length > f.length ? '띄어 썼습니다.' : f && t ? '빈칸 수를 맞췄습니다.' : '붙여 썼습니다.' }); }
          x += f.length; y += t.length; if (x < from.length) x++; if (y < to.length) y++;
        }
        continue;
      }
      while (from && to && /\s/.test(from[0]) && from[0] === to[0]) { from = from.slice(1); to = to.slice(1); s++; s0++; }
      while (from && to && /\s/.test(from.at(-1)) && from.at(-1) === to.at(-1)) { from = from.slice(0, -1); to = to.slice(0, -1); }
      const [cat, why, ask] = label(from, to, b.slice(Math.max(0, s - 12), s));
      out.push({ s, e: s + to.length, a: s0, from, to, cat, why, ask: !!ask });
    }
    return out;
  }

  /* 문단 짝짓기 */
  function align(X, Y) {
    const key = b => b.kind === 'fig' ? '#fig' + (b.img?.hash || '') : b.kind[0] + flat(b.text);
    const gx = X.map(b => grams(b.text)), gy = Y.map(b => grams(b.text));
    const group = b => b.kind === 'table' ? 't' : b.kind === 'fig' ? 'f' : b.kind === 'cap' ? 'c' : 'p';
    const score = (i, j) => { const g = group(X[i]); if (g !== group(Y[j])) return 0; if (g === 'f') return X[i].img?.hash && X[i].img.hash === Y[j].img?.hash ? 1 : .45; const s = sim(gx[i], gy[j]); return s > .38 ? s : 0; };
    const pairs = [];
    const count = (A, k) => { const m = new Map(); A.forEach((b, i) => { const q = k(b); m.set(q, m.has(q) ? -1 : i); }); return m; };
    const mx = count(X, key), my = count(Y, key), anchors = [];
    for (const [k, i] of mx) { const j = my.get(k); if (i >= 0 && j >= 0 && k !== '#fig' && k.length > 6) anchors.push([i, j]); }
    anchors.sort((a, b) => a[0] - b[0]);
    // 가장 긴 증가 부분열만 기준점으로 쓴다
    const tail = [], prev = anchors.map(() => -1);
    anchors.forEach(([, j], q) => { let lo = 0, hi = tail.length; while (lo < hi) { const m = lo + hi >> 1; anchors[tail[m]][1] < j ? lo = m + 1 : hi = m; } if (lo) prev[q] = tail[lo - 1]; tail[lo] = q; });
    const chain = []; for (let q = tail.length ? tail[tail.length - 1] : -1; q >= 0; q = prev[q]) chain.unshift(anchors[q]);
    const gap = (x0, x1, y0, y1) => {
      const n = x1 - x0, m = y1 - y0; if (!n || !m) return;
      if (n * m > 400000) return;
      const w = m + 1, D = new Float32Array((n + 1) * w), S = new Float32Array(n * m);
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const s = S[i * m + j] = score(x0 + i, y0 + j); D[i * w + j] = Math.max(D[(i + 1) * w + j], D[i * w + j + 1], s ? D[(i + 1) * w + j + 1] + s : 0); }
      let i = 0, j = 0; while (i < n && j < m) { const s = S[i * m + j]; if (s && Math.abs(D[i * w + j] - D[(i + 1) * w + j + 1] - s) < 1e-4) { pairs.push([x0 + i, y0 + j]); i++; j++; } else if (D[(i + 1) * w + j] >= D[i * w + j + 1]) i++; else j++; }
    };
    let px = 0, py = 0; for (const [i, j] of [...chain, [X.length, Y.length]]) { gap(px, i, py, j); if (i < X.length) pairs.push([i, j]); px = i + 1; py = j + 1; }
    const ux = new Set(X.keys()), uy = new Set(Y.keys()); for (const [i, j] of pairs) { ux.delete(i); uy.delete(j); }
    const moved = [];
    for (const i of [...ux]) { let best = 0, at = -1; for (const j of uy) { const s = X[i].kind === 'fig' && !X[i].img?.hash ? 0 : score(i, j); if (s > best) { best = s; at = j; } } if (best > .62 && (X[i].text.length > 12 || X[i].kind === 'fig')) { moved.push([i, at]); ux.delete(i); uy.delete(at); } }
    return { pairs, moved, gone: [...ux], fresh: [...uy] };
  }

  function compare(A, B) {
    const X = A.blocks, Y = B.blocks, al = align(X, Y), items = [], map = new Map(), back = new Map();
    for (const [i, j] of [...al.pairs, ...al.moved]) { map.set(j, i); back.set(i, j); }
    const add = (j, o) => items.push({ src: 'cmp', block: j, ...o });
    for (const [j, i] of map) {
      const a = X[i], b = Y[j];
      if (b.kind === 'fig') {
        if (a.img?.hash && b.img?.hash && a.img.hash !== b.img.hash) add(j, { s: 0, e: 0, from: '', to: '', cat: '그림', why: '원본과 다른 그림 파일로 바뀌었습니다. 새 그림이 맞는지 확인하세요.', ask: true, whole: true });
        else if (a.img?.wIn && b.img?.wIn) { const r = b.img.wIn / a.img.wIn; if (r < .85 || r > 1.18) add(j, { s: 0, e: 0, from: '', to: '', cat: '그림', why: `그림 너비가 ${(a.img.wIn * 2.54).toFixed(1)}cm에서 ${(b.img.wIn * 2.54).toFixed(1)}cm로 바뀌었습니다.`, whole: true }); }
        continue;
      }
      if (a.text === b.text) continue;
      if (b.kind === 'table') {
        if (a.cells.length === b.cells.length && a.nr === b.nr) b.cells.forEach((c, k) => { const o = a.cells[k]; for (const d of inline(a.text.slice(o.s, o.e), b.text.slice(c.s, c.e))) add(j, { ...d, s: d.s + c.s, e: d.e + c.s, a: d.a + o.s, cell: `${c.r + 1}행 ${c.c + 1}열` }); });
        else {
          const l = s => { const m = new Map(); for (const x of s.match(/\d+(?:[.,]\d+)*/g) || []) m.set(x, (m.get(x) || 0) + 1); return m; }, p = l(a.text), q = l(b.text);
          const out = [...p].filter(([x, n]) => (q.get(x) || 0) < n).map(x => x[0]), inn = [...q].filter(([x, n]) => (p.get(x) || 0) < n).map(x => x[0]);
          add(j, { s: 0, e: 0, from: '', to: '', cat: '표', ask: true, whole: true, why: `표 모양이 ${a.nr}행 ${a.nc}열에서 ${b.nr}행 ${b.nc}열로 바뀌었습니다.` + (out.length ? ` 사라진 숫자: ${out.slice(0, 8).join('  ')}` : '') + (inn.length ? ` 새 숫자: ${inn.slice(0, 8).join('  ')}` : '') });
        }
        continue;
      }
      for (const d of inline(a.text, b.text, b.soft)) add(j, d);
    }
    for (const [i, j] of al.moved) add(j, { s: 0, e: 0, from: '', to: '', cat: '이동', whole: true, why: `자리를 옮겼습니다. 원본 위치: ${Parse.where(A, X[i])}` });
    for (const j of al.fresh) { const b = Y[j]; add(j, { s: 0, e: b.kind === 'fig' || b.kind === 'table' ? 0 : b.text.length, from: '', to: b.kind === 'table' ? '' : b.text, cat: '추가', whole: true, why: { fig: '원본에 없던 그림입니다.', table: '원본에 없던 표입니다.' }[b.kind] || '원본에 없던 문단입니다.' }); }
    // 사라진 문단은 바로 앞 짝 뒤에 붙여 보여 준다
    const gone = al.gone.map(i => { let k = i; while (--k >= 0 && !back.has(k)); return { i, after: k < 0 ? -1 : back.get(k) }; });
    for (const g of gone) { const a = X[g.i]; items.push({ src: 'cmp', block: Math.max(0, g.after), gone: g.i, goneTop: g.after < 0, s: 0, e: 0, from: a.kind === 'fig' ? '' : a.text, to: '', cat: '삭제', ask: a.kind !== 'p' || a.text.length > 40, whole: true, why: { fig: '원본에 있던 그림이 사라졌습니다.', table: '원본에 있던 표가 사라졌습니다.' }[a.kind] || '원본에 있던 문단이 사라졌습니다.' }); }
    items.sort((a, b) => a.block - b.block || a.s - b.s);
    return { items, map, back, gone, moved: new Set(al.moved.map(m => m[1])) };
  }
  return { compare, inline, sim: (a, b) => sim(grams(a), grams(b)), flat };
})();
if (typeof module !== 'undefined') module.exports = Diff;
