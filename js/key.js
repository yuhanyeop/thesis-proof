/* 핵심 대조: 출판 현장에서 실제로 많이 나는 사고만 원본과 견준다.
   주석(번호, 내용, 자리), 표(칸, 줄), 제목과 번호, 빠진 내용, 그림, 그리고 본문 글자.
   결과 한 건 = {grp, cat, title, tip, L, R, lines, find}
   L, R = {where, empty | segs:[{t,m}] | table:{rows,note} | fig:블록}  m: 'x' 다른 곳, 'g' 빠진 곳 */
const Key = (() => {
  const GROUPS = [['note', '주석'], ['table', '표'], ['title', '제목과 번호'], ['gone', '빠진 내용'], ['fig', '그림'], ['text', '본문 글자']];
  const PUNC = { '‘': "'", '’': "'", '‛': "'", '“': '"', '”': '"', '〈': '<', '〉': '>', '＜': '<', '＞': '>', '−': '-', '–': '-', '—': '-', '‐': '-', '‑': '-', '－': '-', 'ㆍ': '·', '・': '·', '‧': '·', '∙': '·', '⋅': '·', '•': '·', '～': '~', '∼': '~', '〜': '~', '（': '(', '）': ')', '，': ',', '．': '.', '：': ':', '；': ';', '％': '%', '＊': '*', '∗': '*', '…': '...', '′': "'" };
  const norm = s => (s || '').replace(/[\s\u00A0\u200B\u00AD\uFEFF]+/g, '').replace(/[^\x00-\x7F가-힣]/g, c => PUNC[c] || c).replace(/[０-９Ａ-Ｚａ-ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  const bare = s => norm(s).replace(/[^\p{L}\p{N}]/gu, '');
  const sim = (a, b) => { a = norm(a); b = norm(b); return a === b ? 1 : Diff.sim(a, b); };
  const cut = (s, n) => { s = s.replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };
  const NUM = /\d+(?:[.,]\d+)*/g;

  /* 순서를 지키며 짝을 짓고, 남은 것은 자리가 바뀐 것인지 본다 */
  function pair(X, Y, score, min, moveMin = .75) {
    const n = X.length, m = Y.length, w = m + 1, D = new Float32Array((n + 1) * w), S = new Float32Array(n * m || 1), pairs = [];
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { let s = score(X[i], Y[j]); if (s < min) s = 0; S[i * m + j] = s; D[i * w + j] = Math.max(D[(i + 1) * w + j], D[i * w + j + 1], s ? D[(i + 1) * w + j + 1] + s : 0); }
    let i = 0, j = 0; const ux = [], uy = [];
    while (i < n && j < m) { const s = S[i * m + j]; if (s && Math.abs(D[i * w + j] - D[(i + 1) * w + j + 1] - s) < 1e-4) pairs.push([X[i++], Y[j++]]); else if (D[(i + 1) * w + j] >= D[i * w + j + 1]) ux.push(i++); else uy.push(j++); }
    while (i < n) ux.push(i++); while (j < m) uy.push(j++);
    const moved = [], gone = [];
    for (const x of ux) { let b = moveMin, at = -1; uy.forEach((y, q) => { const s = S[x * m + y]; if (s > b) { b = s; at = q; } }); if (at < 0) gone.push(X[x]); else moved.push([X[x], Y[uy.splice(at, 1)[0]]]); }
    return { pairs, moved, gone, fresh: uy.map(y => Y[y]) };
  }
  const where = (doc, b) => Parse.where(doc, b);

  /* 두 글을 견주어 다른 곳에 표시를 단다. 빈칸과 따옴표 모양만 다른 것은 같은 것으로 본다 */
  function marks(a, b) {
    if (norm(a) === norm(b)) return { D: [], L: [{ t: a }], R: [{ t: b }] };
    const L = [], R = []; let p = 0, q = 0; const D = Diff.inline(a, b).filter(d => norm(d.from) !== norm(d.to));
    for (const d of D) { L.push({ t: a.slice(p, d.a) }); R.push({ t: b.slice(q, d.s) }); L.push({ t: d.from, m: d.to ? 'x' : 'g' }); R.push(d.to ? { t: d.to, m: 'x' } : { t: '', m: 'hole' }); if (!d.from) L.push({ t: '', m: 'hole' }); p = d.a + d.from.length; q = d.s + d.to.length; }
    L.push({ t: a.slice(p) }); R.push({ t: b.slice(q) }); const c = S => S.filter(s => s.t || s.m === 'hole'); return { D, L: c(L), R: c(R) };
  }
  /* 긴 문단은 다른 곳 둘레만 남긴다 */
  function trim(S, k = 60) { return S.map((s, i) => { if (s.m || s.t.length < k * 2 + 20) return s; const a = i > 0 ? s.t.slice(0, k) + ' …' : '', z = i < S.length - 1 ? '… ' + s.t.slice(-k) : ''; return { t: a + (a && z ? ' ' : '') + z || s.t.slice(0, k) + '…' }; }); }
  const say = D => { const f = D.find(d => String(d.from.match(NUM)) !== String(d.to.match(NUM))); return f ? '숫자' : '글자'; };
  const find = (t, at = 0) => { const l = t.replace(/[\n\t]/g, '\u0001'); let s = Math.max(0, at - 12); while (s > 0 && l[s - 1] !== '\u0001' && l[s - 1] !== ' ' && at - s < 18) s--; return l.slice(s, s + 24).split('\u0001').sort((a, b) => b.length - a.length)[0].trim(); };

  /* ── 주석 ── */
  function noteList(doc) {
    const q = new Map(), all = []; let cur = null;
    for (const b of doc.blocks) if (b.kind === 'fn') { if (!b.sub || !cur || cur.fn !== b.fn) { cur = { fn: b.fn, num: b.num, type: b.fn.split(' ')[0], text: '', b }; all.push(cur); (q.get(b.fn) || q.set(b.fn, []).get(b.fn)).push(cur); } cur.text += (cur.text ? '\n' : '') + b.text.slice(b.typed || 0).trim(); }
    const L = [];
    for (const b of doc.blocks) for (const m of b.kind === 'fn' ? [] : b.marks) {
      const f = q.get(m.type + ' ' + m.num)?.shift(), pre = b.text.slice(0, m.at), post = b.text.slice(m.typed ? m.e : m.at);
      L.push({ num: m.num, type: m.type, text: f ? f.text : null, fb: f?.b, b, at: m.at, pre, post, k0: bare(pre).slice(-6), k1: bare(post).slice(0, 6) }); if (f) f.used = true;
    }
    for (const f of all) if (!f.used) L.push({ num: f.num, type: f.type, text: f.text, fb: f.b, b: null, k0: '', k1: '', orphan: true });
    return L;
  }
  const nm = n => `${n.type === '주' ? '주석' : n.type} ${n.num}번`;
  function noteSide(doc, n) { return { where: n.b ? where(doc, n.b) : where(doc, n.fb), anchor: n.b ? { pre: n.pre.slice(-28).replace(/^.*[\n\t]/s, ''), num: n.num, post: n.post.slice(0, 16).replace(/[\n\t].*$/s, '') } : null, segs: [{ t: n.text ?? '' }] }; }
  function notes(A, B, out) {
    const X = noteList(A), Y = noteList(B), anchor = (a, b) => a.b && b.b && (a.k0 && a.k0 === b.k0 || a.k1.length > 3 && a.k1 === b.k1);
    const P = pair(X, Y, (a, b) => { const t = a.text === null || b.text === null ? .4 : sim(a.text, b.text), k = anchor(a, b) ? 1 : 0; return t * .65 + k * .35; }, .3, .6);
    const E = [], base = { grp: 'note' };
    const gap = (doc, L, n) => { const i = L.indexOf(n), q = [...L.slice(0, i)].reverse().find(z => z.b); return q; };
    const near = (doc, src, n) => { // 이 주석이 붙어 있던 낱말을 상대 원고에서 찾는다
      const k = bare(n.pre).slice(-14); if (k.length < 6) return null; const b = doc.blocks.find(z => z.kind !== 'fn' && bare(z.text).includes(k)); return b ? { b, k } : null; };
    const lost = (n, from, to, side) => { const h = n.b && near(to, from, n); return { where: h ? where(to, h.b) : '', empty: h ? `'${cut(n.pre.slice(-14).replace(/^.*[\n\t]/s, ''), 20)}' 뒤에 주석 번호가 없습니다` : '이 주석이 없습니다' }; };
    for (const n of P.gone) E.push({ ...base, cat: '주석 빠짐', at: X.indexOf(n), title: `원본의 ${nm(n)}이 빠졌습니다`, L: noteSide(A, n), R: lost(n, A, B), find: { a: find(n.text || n.pre, 0), b: n.b && near(B, A, n) ? find(n.pre, n.pre.length) : '' }, order: (n.b || n.fb).i, n, d: -1 });
    for (const n of P.fresh) E.push({ ...base, cat: '주석 추가', title: `원본에 없던 ${nm(n)}이 들어갔습니다`, L: lost(n, B, A), R: noteSide(B, n), find: { a: '', b: find(n.text || n.pre, 0) }, order: (n.b || n.fb).i, n, d: 1 });
    const all = [...P.pairs, ...P.moved].sort((p, q) => X.indexOf(p[0]) - X.indexOf(q[0]));
    for (const [a, b] of all) {
      const mk = { L: noteSide(A, a), R: noteSide(B, b), order: (b.b || b.fb).i, find: { a: find(a.text || a.pre, 0), b: find(b.text || b.pre, 0) } };
      if (a.text !== null && b.text === null) E.push({ ...base, ...mk, cat: '주석 내용', title: `${nm(b)} 번호만 있고 내용이 없습니다`, R: { ...mk.R, segs: null, empty: '주석 내용을 찾지 못했습니다' } });
      else if (a.b && !b.b) E.push({ ...base, ...mk, cat: '주석 번호', title: `본문에서 ${nm(b)} 번호가 사라졌습니다`, tip: '주석 내용은 있는데 본문에 번호가 없습니다.', find: { a: mk.find.a, b: find(a.pre, a.pre.length) } });
      else if (norm(a.text) !== norm(b.text) && a.text !== null) {
        const s = sim(a.text, b.text), m = marks(a.text, b.text); if (m.D.length) E.push({ ...base, ...mk, cat: '주석 내용', title: s < .35 ? `${nm(b)}에 전혀 다른 내용이 들어 있습니다` : `${nm(b)} 내용의 ${say(m.D)}가 다릅니다`, L: { ...mk.L, segs: s < .35 ? [{ t: a.text, m: 'x' }] : m.L }, R: { ...mk.R, segs: s < .35 ? [{ t: b.text, m: 'x' }] : m.R }, find: { a: find(a.text, m.D[0].a), b: find(b.text, m.D[0].s) } });
      }
      if (a.b && b.b && a.k0 !== b.k0 && a.k1 !== b.k1 && !(a.k0.length < 3 || b.k0.length < 3) && sim(a.text || '', b.text || '') > .6) E.push({ ...base, ...mk, cat: '주석 자리', title: `${nm(b)}이 다른 낱말에 붙어 있습니다`, tip: '번호가 붙은 자리를 견주어 보세요.', find: { a: find(a.pre, a.pre.length), b: find(b.pre, b.pre.length) } });
    }
    // 번호 밀림: 같은 폭으로 밀린 구간을 한 건으로 묶는다
    const runs = []; let prev = 0;
    for (const [a, b] of all) { const d = b.num - a.num; if (d !== prev || !runs.length && d) { if (d) runs.push({ d, L: [], jump: d - prev }); prev = d; } if (d) runs.at(-1).L.push([a, b]); }
    if (runs.length > 6 && runs.length > all.length / 4) { const [a, b] = runs[0].L[0]; E.push({ ...base, cat: '주석 번호', title: '주석 번호를 매기는 방식이 다릅니다', tip: '쪽마다 새로 매기는지, 이어서 매기는지 설정을 확인하세요.', L: noteSide(A, a), R: noteSide(B, b), order: b.b?.i ?? 0, find: { a: '', b: '' } }); }
    else for (const r of runs) {
      const [a, b] = r.L[0], z = r.L.at(-1), ia = X.indexOf(a), ib = Y.indexOf(b), dir = `${Math.abs(r.d)}씩 ${r.d > 0 ? '뒤로 밀렸' : '앞으로 당겨졌'}`;
      const span = r.L.length > 1 ? `${nm(a)}부터 ${z[0].num}번까지` : nm(a), cause = E.find(e => e.d === Math.sign(r.jump) && (e.d < 0 ? X.indexOf(e.n) < ia && X.indexOf(e.n) >= ia - Math.abs(r.jump) : Y.indexOf(e.n) < ib && Y.indexOf(e.n) >= ib - Math.abs(r.jump)));
      if (cause) { cause.tip = `이 때문에 뒤 번호도 바뀌었습니다. 원본 ${span} 번호가 ${dir}습니다.`; continue; }
      E.push({ ...base, cat: '주석 번호', title: r.L.length > 1 ? `${span} 번호가 ${dir}습니다` : `${nm(a)}이 ${b.num}번으로 바뀌었습니다`, tip: '주석 내용은 같고 번호만 다릅니다.', L: noteSide(A, a), R: noteSide(B, b), lines: r.L.slice(1, 13).map(([p, q]) => `원본 ${p.num}번이 수정본 ${q.num}번: ${cut(p.text || p.pre.slice(-20), 30)}`), order: b.b?.i ?? 0, find: { a: find(a.pre, a.pre.length), b: find(b.pre, b.pre.length) } });
    }
    // 본문의 '각주 7 참조'가 옛 번호를 가리키는지
    const RE = /(각주|미주|주석|주)\s*(\d{1,3})\s*\)?\s*(?:번)?\s*(?:을|를|의)?\s*(?:참조|참고)/g, move = new Map(all.map(([a, b]) => [a.num, b]));
    if (runs.length <= 6) for (const b of B.blocks) for (const m of b.text.matchAll(RE)) { const t = move.get(+m[2]); if (t && t.num !== +m[2] && A.blocks.some(z => norm(z.text).includes(norm(m[0])))) E.push({ ...base, cat: '주석 번호', title: `'${m[0]}'의 번호를 고쳐야 할 수 있습니다`, tip: `원본의 ${m[2]}번 주석은 이제 ${t.num}번입니다.`, L: null, R: { where: where(B, b), segs: trim([{ t: b.text.slice(0, m.index) }, { t: m[0], m: 'x' }, { t: b.text.slice(m.index + m[0].length) }]) }, order: b.i, find: { a: '', b: m[0] } }); }
    // 수정본 안에서 번호가 겹치거나 건너뛴 곳
    const steps = L => { const s = new Set(), o = []; const last = {}; for (const n of L) if (n.b) { const p = last[n.type]; if (p !== undefined && n.num !== p + 1 && n.num !== 1) o.push([p, n]); s.add(p + '>' + n.num); last[n.type] = n.num; } return { s, o }; }, sa = steps(X).s;
    if (runs.length <= 6) for (const [p, n] of steps(Y).o) if (!sa.has(p + '>' + n.num) && !E.some(e => e.cat === '주석 번호' && e.R?.anchor?.num === n.num)) E.push({ ...base, cat: '주석 번호', title: n.num === p ? `${nm(n)}이 두 번 나옵니다` : `주석 번호가 ${p}번 다음에 ${n.num}번으로 이어집니다`, L: null, R: noteSide(B, n), order: n.b.i, find: { a: '', b: find(n.pre, n.pre.length) } });
    out.push(...E.map(({ n, d, at, ...e }) => e));
    return { a: X.length, b: Y.length, ok: all.filter(([a, b]) => norm(a.text) === norm(b.text) && a.num === b.num).map(([a, b]) => `${nm(b)}: ${cut(b.text || '', 60)}`) };
  }

  /* ── 표 ── */
  const cellText = (b, c) => b.text.slice(c.s, c.e);
  function tableList(doc) {
    const inv = new Map(Rules.inventory(doc).list.filter(x => x.obj).map(x => [x.obj.i, x.cap]));
    return doc.blocks.filter(b => b.kind === 'table').map(b => { const cap = inv.get(b.i), C = b.cells.map(c => norm(cellText(b, c))).filter(Boolean), cnt = new Map(); for (const c of C) cnt.set(c, (cnt.get(c) || 0) + 1); return { b, cap, name: cap ? `${cap.cap.type} ${cap.cap.num}` : '', C, cnt, box: b.cells.length === 1 }; });
  }
  function overlap(p, q, n) { let c = 0; for (const [k, v] of p) c += Math.min(v, q.get(k) || 0); return n ? c / n : 1; }
  const rowsOf = T => { const o = []; for (const b of T) for (let r = 0; r < b.nr; r++) { const cells = b.cells.filter(c => c.r === r).map(c => ({ b, c, t: cellText(b, c), n: norm(cellText(b, c)) })); if (cells.length) o.push({ b, r, cells, j: cells.map(c => c.n).join('') }); } return o; };
  function rowScore(a, b) {
    if (a.j === b.j) return a.j ? 1 : .3; const p = new Map(), q = new Map(); let n = 0, m = 0; for (const c of a.cells) if (c.n) { p.set(c.n, (p.get(c.n) || 0) + 1); n++; } for (const c of b.cells) if (c.n) { q.set(c.n, (q.get(c.n) || 0) + 1); m++; }
    const la = a.cells[0]?.n || '', lb = b.cells[0]?.n || '', eq = overlap(p, q, Math.max(n, m)); if (!n || !m) return 0;
    return (la || lb ? la === lb ? .45 : .35 * (la && lb ? sim(la, lb) : 0) : .25) + .5 * eq;
  }
  function tables(A, B, out, tx) {
    const X = tableList(A), Y = tableList(B), seq = A.type === 'pdf' || B.type === 'pdf';
    const sc = (a, b) => { const o = overlap(a.cnt, b.cnt, Math.max(a.C.length, b.C.length)), s = Math.max(o, a.C.length < 200 ? sim(a.b.text, b.b.text) * .9 : 0), c = a.cap && b.cap ? Math.max(sim(a.cap.cap.title, b.cap.cap.title), a.name === b.name ? .5 : 0) : 0; return s * .7 + c * .3; };
    const P = pair(X, Y, sc, .22, .5), parts = new Map(), nameOf = (doc, t) => t.name || '번호 없는 표';
    // 나뉜 표: 짝 없는 표가 바로 앞이나 뒤 짝의 빠진 줄을 갖고 있으면 이어 붙여 본다
    const all = [...P.pairs, ...P.moved].map(([a, b]) => ({ a: [a], b: [b] }));
    const glue = (rest, side, other) => { for (const t of [...rest]) { let best = null, bs = .5; const rt = rowsOf([t.b]); for (const p of all) { if (!p[side].some(q => Math.abs(q.b.i - t.b.i) <= 4)) continue; const have = new Set(rowsOf(p[side].map(q => q.b)).map(r => r.j)), want = rowsOf(p[other].map(q => q.b)).filter(r => r.j && !have.has(r.j)); let h = 0; for (const r of rt) if (r.j && want.some(w => w.j === r.j)) h++; if (h / rt.length > bs) { bs = h / rt.length; best = p; } } if (best) { best[side].push(t); best[side].sort((x, y) => x.b.i - y.b.i); rest.splice(rest.indexOf(t), 1); } } };
    glue(P.fresh, 'b', 'a'); glue(P.gone, 'a', 'b');
    const full = (doc, t, why) => ({ where: where(doc, t.b), name: nameOf(doc, t), table: { rows: rowsOf([t.b]).slice(0, 12).map(r => ({ r, m: why })), more: t.b.nr > 12, nc: t.b.nc } });
    for (const t of P.gone) {
      const rows = rowsOf([t.b]).filter(r => r.j.length > 2), miss = rows.filter(r => !tx.B.includes(r.j)); if (!miss.length || t.box && Diff.sim(norm(t.b.text), '') === 0 && tx.B.includes(norm(t.b.text))) continue;
      if (t.box) { out.push({ grp: 'gone', cat: '내용 빠짐', title: '상자 안의 글이 빠졌습니다', L: { where: where(A, t.b), segs: [{ t: cut(t.b.text, 500), m: 'g' }] }, R: { where: '', empty: '수정본에 없습니다' }, order: t.b.i, find: { a: find(t.b.text), b: '' } }); continue; }
      if (t.cap) tx.cover.add(t.cap.i); for (let k = t.b.i + 1; k <= t.b.i + 3 && ['note', 'cap'].includes(A.blocks[k]?.kind); k++) if (A.blocks[k].kind === 'note') tx.cover.add(k);
      out.push({ grp: 'table', cat: '표 빠짐', title: miss.length < rows.length * .5 ? `${nameOf(A, t)}의 줄 ${miss.length}개가 빠졌습니다` : `${josa(t.name || '표', '이', '가')} 통째로 빠졌습니다`, L: full(A, t, 'g'), R: { where: '', empty: '수정본에 이 표가 없습니다' }, order: t.b.i, find: { a: t.cap ? find(t.cap.text) : find(t.b.text), b: '' } });
    }
    for (const t of P.fresh) { if (t.box || tx.A.includes(norm(t.b.text))) continue; const rows = rowsOf([t.b]).filter(r => r.j.length > 2); if (rows.every(r => tx.A.includes(r.j))) continue; out.push({ grp: 'table', cat: '표 추가', title: '원본에 없던 표가 들어갔습니다', L: { where: '', empty: '원본에 이 표가 없습니다' }, R: full(B, t, 'x'), order: t.b.i, find: { a: '', b: t.cap ? find(t.cap.text) : find(t.b.text) } }); }
    const ok = [];
    for (const p of all) {
      const TA = p.a.map(t => t.b), TB = p.b.map(t => t.b), a0 = p.a[0], b0 = p.b[0], label = nameOf(B, b0) === '번호 없는 표' ? nameOf(A, a0) : b0.name;
      if (TA.map(b => norm(b.text)).join('') === TB.map(b => norm(b.text)).join('') && TA.length === TB.length && TA[0].nr === TB[0].nr) { ok.push(`${label}${b0.cap ? ' ' + cut(b0.cap.cap.title, 40) : ''}`); continue; }
      const RA = rowsOf(TA), RB = rowsOf(TB), R = pair(RA, RB, rowScore, .22, .8), dif = new Map(), lines = [], bad = c => dif.set(c.c.s + '@' + c.b.i + (TA.includes(c.b) ? 'A' : 'B'), 1);
      const rp = [...R.pairs, ...R.moved].sort((x, y) => RB.indexOf(x[1]) - RB.indexOf(y[1])), lab = (r, L) => { let k = L.indexOf(r), t = r.cells[0]?.t.trim(); if (t && !/^[-(]?[\d.]/.test(t)) return `'${cut(t, 18)}' 줄`; for (let n = k - 1; n >= 0 && n > k - 3; n--) { const u = L[n].cells[0]?.t.trim(); if (u && !/^[-(]?[\d.]/.test(u)) return `'${cut(u, 18)}' 아래 줄`; } return `${k + 1}번째 줄`; };
      const nca = Math.max(...TA.map(b => b.nc)), ncb = Math.max(...TB.map(b => b.nc)); let cols = null, gc = [], fc = [];
      const head = (T, c) => { const h = rowsOf([T[0]])[0]?.cells.find(q => q.c.c <= c && c < q.c.c + q.c.cs); return h && h.t.trim() ? cut(h.t, 16) : ''; };
      let cnt = { num: 0, txt: 0, blank: 0, extra: 0 };
      const diff = (x, y, r, c) => { // 칸 하나
        const f = x ? x.t.trim() : '', t = y ? y.t.trim() : ''; if (x) bad(x); if (y) bad(y); const kind = f && !t ? 'blank' : !f && t ? 'extra' : /\d/.test(f + t) && !/[가-힣]{3}/.test(f + t) ? 'num' : 'txt'; cnt[kind]++;
        const why = kind === 'num' ? (() => { const g = s => norm(s).replace(/\*/g, ''); const u = s => s.replace(/[^\d]/g, ''); if (g(f) === g(t)) return ' (별표가 다름)'; if (u(f) === u(t)) return g(f).replace(/[-()]/g, '') === g(t).replace(/[-()]/g, '') ? ' (부호나 괄호가 다름)' : ' (소수점이나 쉼표가 다름)'; return [...u(f)].sort().join('') === [...u(t)].sort().join('') ? ' (숫자 순서가 바뀜)' : ''; })() : '';
        lines.push({ at: `${lab(r, RB)}${c !== null && head(TB, c) ? `, '${head(TB, c)}' 칸` : ''}`, from: cut(f, 60) || '(빈칸)', to: cut(t, 60) || '(빈칸)', why, kind });
      };
      if (seq) {
        const tk = L => L.flatMap(r => r.cells.flatMap(c => c.t.split(/\s+/).filter(Boolean).map(t => ({ t, n: norm(t), c, r })))), cn = L => { const m = new Map(); for (const t of L) m.set(t.n, (m.get(t.n) || 0) + 1); return m; }, ta = tk(RA), tb = tk(RB), ca = cn(ta), cb = cn(tb), left = new Map([...ca].map(([k, v]) => [k, v - (cb.get(k) || 0)])), over = new Map([...cb].map(([k, v]) => [k, v - (ca.get(k) || 0)]));
        if (norm(ta.map(t => t.t).join('')) !== norm(tb.map(t => t.t).join(''))) for (const [x, y] of rp) {
          if (x.j === y.j) continue; const u = x.cells.flatMap(c => c.t.split(/\s+/).filter(Boolean).map(t => ({ t, n: norm(t), c }))).filter(t => left.get(t.n) > 0), v = y.cells.flatMap(c => c.t.split(/\s+/).filter(Boolean).map(t => ({ t, n: norm(t), c }))).filter(t => over.get(t.n) > 0);
          if (u.map(t => t.n).join('') === v.map(t => t.n).join('')) continue;
          for (let k = 0; k < Math.max(u.length, v.length); k++) { const f = u[k], t = v[k]; if (f) left.set(f.n, left.get(f.n) - 1); if (t) over.set(t.n, over.get(t.n) - 1); diff(f && { ...f.c, t: f.t }, t && { ...t.c, t: t.t }, y, null); }
        }
        R.gone = R.gone.filter(r => r.cells.some(c => c.t.split(/\s+/).some(t => left.get(norm(t)) > 0))); R.fresh = R.fresh.filter(r => r.cells.some(c => c.t.split(/\s+/).some(t => over.get(norm(t)) > 0))); R.moved = [];
        if (B.type === 'pdf') R.gone = R.gone.filter(r => !(r.j.length > 6 && tx.B.includes(r.j))); if (A.type === 'pdf') R.fresh = R.fresh.filter(r => !(r.j.length > 6 && tx.A.includes(r.j)));
      } else {
        if (nca !== ncb) { // 칸 수가 다르면 세로줄부터 맞춘다
          const at = (r, c) => r.cells.find(q => q.c.c === c)?.n ?? '', C = n => [...Array(n).keys()], q = pair(C(nca), C(ncb), (i, j) => { let e = 0, n = 0; for (const [x, y] of rp) { const u = at(x, i), v = at(y, j); if (!u && !v) continue; n++; if (u === v) e++; } return n ? e / n : .2; }, .34, 2); cols = new Map(q.pairs); gc = q.gone; fc = q.fresh;
        }
        for (const [x, y] of rp) {
          if (x.j === y.j && nca === ncb && x.cells.length === y.cells.length && x.cells.every((c, k) => c.n === y.cells[k].n)) continue; const seen = new Set();
          for (const c of x.cells) { if (cols && !cols.has(c.c.c)) { if (gc.includes(c.c.c)) bad(c); continue; } const j = cols ? cols.get(c.c.c) : c.c.c, d = y.cells.find(q => q.c.c === j); if (d) seen.add(d); if ((d?.n || '') !== c.n) diff(c, d, y, j); }
          for (const d of y.cells) if (!seen.has(d) && d.n) { if (fc.includes(d.c.c)) { bad(d); continue; } diff(null, d, y, d.c.c); }
        }
      }
      // 두 칸이 서로 바뀐 경우
      for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) if (!lines[i].sw && !lines[j].sw && lines[i].from === lines[j].to && lines[i].to === lines[j].from && lines[i].from !== '(빈칸)') { lines[i].sw = lines[j].sw = true; lines[i].why = lines[j].why = ' (두 칸의 값이 서로 바뀜)'; }
      const rg = R.gone.filter(r => r.j), rf = R.fresh.filter(r => r.j), mv = R.moved.filter(([x]) => x.j); const T = [];
      if (rg.length) T.push(`줄 ${rg.length}개가 빠졌습니다`); if (gc.length) T.push(`세로줄 ${gc.length}개가 빠졌습니다`); if (cnt.blank) T.push(`빈칸이 된 곳이 ${cnt.blank}군데입니다`); if (cnt.num) T.push(`숫자 ${cnt.num}개가 다릅니다`); if (cnt.txt) T.push(`글자가 ${cnt.txt}군데 다릅니다`); if (rf.length) T.push(`줄 ${rf.length}개가 늘었습니다`); if (fc.length) T.push(`세로줄 ${fc.length}개가 늘었습니다`); if (cnt.extra) T.push(`빈칸이 채워진 곳이 ${cnt.extra}군데입니다`); if (mv.length) T.push(`줄 순서가 바뀌었습니다`);
      if (!T.length) { ok.push(label); continue; }
      const ex = [...rg.map(r => `빠진 줄: ${lab(r, RA).startsWith("'") && lab(r, RA).endsWith('아래 줄') ? lab(r, RA) + ' ' : ''}${cut(r.cells.map(c => c.t).join('  '), 80)}`), ...gc.map(c => `빠진 세로줄: ${head(TA, c) || c + 1 + '번째'}`), ...rf.map(r => `늘어난 줄: ${cut(r.cells.map(c => c.t).join('  '), 80)}`), ...fc.map(c => `늘어난 세로줄: ${head(TB, c) || c + 1 + '번째'}`), ...mv.map(([x]) => `자리가 바뀐 줄: ${cut(x.cells.map(c => c.t).join('  '), 60)}`)];
      const view = (R0, L, tag, whole) => { const hot = R0.map(r => whole.includes(r) ? 'w' : r.cells.some(c => dif.has(c.c.s + '@' + c.b.i + tag)) ? 'c' : ''); return R0.map((r, k) => ({ r, m: hot[k] === 'w' ? tag === 'A' ? 'g' : 'x' : '', on: r.cells.map(c => dif.has(c.c.s + '@' + c.b.i + tag)), show: k === 0 || [k - 1, k, k + 1].some(q => hot[q]) || R0.length <= 14 })); };
      const mA = [...rg, ...mv.map(m => m[0])], mB = [...rf, ...mv.map(m => m[1])], f = lines[0];
      if (b0.box && a0.box) { const m = marks(TA[0].text, TB[0].text); out.push({ grp: 'text', cat: '상자 글', title: `상자 안 ${say(m.D)}가 다릅니다`, L: { where: where(A, TA[0]), segs: trim(m.L) }, R: { where: where(B, TB[0]), segs: trim(m.R) }, order: TB[0].i, find: { a: find(TA[0].text, m.D[0]?.a), b: find(TB[0].text, m.D[0]?.s) } }); continue; }
      out.push({ grp: 'table', cat: '표 내용', title: `${label === '번호 없는 표' ? '표' : label}에서 ${T[0]}`, tip: T.slice(1).map(t => t + '.').join(' '), lines: [...ex, ...lines.slice(0, 40).map(l => ({ at: l.at, from: l.from, to: l.to, why: l.why }))], more: Math.max(0, lines.length - 40), L: { where: where(A, TA[0]), name: a0.cap ? a0.cap.text : '', table: { rows: view(RA, null, 'A', mA), nc: nca } }, R: { where: where(B, TB[0]), name: b0.cap ? b0.cap.text : '', table: { rows: view(RB, null, 'B', mB), nc: ncb } }, order: TB[0].i, find: { a: f && f.from !== '(빈칸)' ? f.from : a0.cap ? find(a0.cap.text) : '', b: f && f.to !== '(빈칸)' ? f.to : b0.cap ? find(b0.cap.text) : '' } });
    }
    for (const [a, b] of P.moved) out.push({ grp: 'table', cat: '표 순서', title: `${nameOf(B, b) === '번호 없는 표' ? '표' : b.name}의 순서가 바뀌었습니다`, L: full(A, a, ''), R: full(B, b, ''), order: b.b.i, find: { a: a.cap ? find(a.cap.text) : '', b: b.cap ? find(b.cap.text) : '' } });
    return { a: X.filter(t => !t.box).length, b: Y.filter(t => !t.box).length, ok };
  }

  /* ── 제목 ── */
  function titleList(doc, kind) {
    return doc.blocks.filter(b => b.kind === kind).map(b => {
      if (kind === 'cap') return { b, num: `${b.cap.type} ${b.cap.num}`, t: b.cap.title, full: Parse.full(b) };
      const f = kind === 'toc' ? b.toc.text : Parse.full(b).trim(), m = f.match(Parse.HNUM); return { b, num: m ? norm(m[1]) : '', t: m ? f.slice(m[0].length) : f, full: f };
    });
  }
  function titles(A, B, cmp, out, tx) {
    let na = 0, nb = 0; const ok = [], name = { h: '제목', cap: '', toc: '목차' };
    for (const kind of ['h', 'cap', 'toc']) {
      const X = titleList(A, kind), Y = titleList(B, kind); if (kind !== 'toc') { na += X.length; nb += Y.length; }
      const P = pair(X, Y, (a, b) => { const s = sim(a.t, b.t), n = a.num && a.num === b.num ? 1 : 0; return s * .8 + n * .2 + (cmp.map.get(b.b.i) === a.b.i ? .12 : 0); }, .3, .75);
      const word = x => kind === 'cap' ? `${x.b.cap.type} 제목` : name[kind];
      const cmpr = (a, b, moved) => {
        const same = norm(a.t) === norm(b.t), sn = norm(a.num).replace(/\.$/, '') === norm(b.num).replace(/\.$/, ''); if (same && sn) { if (kind !== 'toc') ok.push(cut(b.full, 60)); return; }
        const m = marks(a.full, b.full); if (!m.D.length) return;
        const num = !sn || String(a.t.match(NUM)) !== String(b.t.match(NUM)); out.push({ grp: 'title', cat: num ? '제목 번호' : '제목 글자', title: !sn && same ? `${word(b)}의 번호가 ${a.num || '없음'}에서 ${b.num || '없음'}으로 바뀌었습니다`.replace(/(\S*)으로 바뀌/, (z, q) => q + ro(q) + ' 바뀌') : num ? `${word(b)}의 숫자가 다릅니다` : `${word(b)}이 다릅니다`.replace('목차이', '목차가'), L: { where: where(A, a.b), segs: m.L }, R: { where: where(B, b.b), segs: m.R }, order: b.b.i, find: { a: find(a.b.text), b: find(b.b.text) } });
      };
      for (const [a, b] of [...P.pairs, ...P.moved]) cmpr(a, b);
      for (const a of P.gone) { // 상대 원고에서 다른 종류로 읽혔을 수 있다
        if (tx.cover.has(a.b.i)) continue; const j = cmp.back.get(a.b.i), q = j !== undefined && B.blocks[j]; if (q && q.kind !== kind && (q.kind !== 'table' && q.kind !== 'fig')) { if (norm(Parse.full(q)) !== norm(a.full)) cmpr(a, { b: q, num: a.num && Parse.full(q).trim().match(Parse.HNUM)?.[1] || '', t: Parse.full(q), full: Parse.full(q) }); continue; }
        if (tx.B.includes(norm(a.b.text)) && norm(a.b.text).length > 3 && count(tx.B, norm(a.b.text)) >= count(tx.A, norm(a.b.text))) continue;
        out.push({ grp: 'title', cat: '제목 빠짐', title: `${word(a)}이 빠졌습니다`.replace('목차이', '목차 줄이'), L: { where: where(A, a.b), segs: [{ t: a.full, m: 'g' }] }, R: hole(A, B, cmp, a.b), order: a.b.i, find: { a: find(a.b.text), b: '' } });
      }
      for (const b of P.fresh) { const i = cmp.map.get(b.b.i), q = i !== undefined && A.blocks[i]; if (q) { if (q.kind !== kind && norm(Parse.full(q)) !== norm(b.full) && !out.some(o => o.order === b.b.i && o.grp === 'title')) cmpr({ b: q, num: Parse.full(q).trim().match(Parse.HNUM)?.[1] || '', t: Parse.full(q), full: Parse.full(q) }, b); continue; } if (tx.A.includes(norm(b.b.text)) && count(tx.A, norm(b.b.text)) >= count(tx.B, norm(b.b.text))) continue; out.push({ grp: 'title', cat: '제목 추가', title: `원본에 없던 ${word(b)}이 들어갔습니다`.replace('목차이', '목차 줄이'), L: { where: '', empty: '원본에 없습니다' }, R: { where: where(B, b.b), segs: [{ t: b.full, m: 'x' }] }, order: b.b.i, find: { a: '', b: find(b.b.text) } }); }
    }
    // 목차와 본문 제목
    const toc = titleList(B, 'toc'), hs = [...titleList(B, 'h'), ...titleList(B, 'cap')];
    if (toc.length > 2) for (const t of toc) {
      if (hs.some(h => norm(h.full) === norm(t.full))) continue; let best = null, s = .62; const cp = !!Parse.caption(t.full); for (const h of hs) { if (cp !== (h.b.kind === 'cap')) continue; const q = sim(h.t, t.t); if (q > s && norm(h.t).length > 2) { s = q; best = h; } } if (!best) continue;
      const m = marks(t.full, best.full); if (!m.D.length || bare(t.full) === bare(best.full)) continue; const dup = out.find(o => o.grp === 'title' && o.order === best.b.i); if (dup) { dup.tip = `수정본 목차에는 '${cut(t.full, 50)}'로 되어 있습니다.`; continue; } out.push({ grp: 'title', cat: '목차', title: '목차와 본문의 제목이 다릅니다', tip: '왼쪽은 수정본의 목차, 오른쪽은 수정본의 본문입니다.', heads: ['수정본 목차', '수정본 본문'], L: { where: '목차', segs: m.L }, R: { where: where(B, best.b), segs: m.R }, order: best.b.i, find: { a: find(t.b.text), b: find(best.b.text) } });
    }
    // 쪽 위의 머리글
    const clean = L => [...new Set((L || []).map(t => t.replace(/^\s*\d+\s*|\s*\d+\s*$/g, '').trim()).filter(t => bare(t).length > 4))], ra = clean(A.running), rb = clean(B.running);
    for (const t of rb) if (ra.length && !ra.some(q => bare(q) === bare(t))) { const q = ra.map(x => [sim(x, t), x]).sort((x, y) => y[0] - x[0])[0]; if (q[0] < .4) continue; const m = marks(q[1], t); if (m.D.length) out.push({ grp: 'title', cat: '머리글', title: '쪽 위 머리글이 다릅니다', L: { where: '머리글', segs: m.L }, R: { where: '머리글', segs: m.R }, order: -1, find: { a: find(q[1]), b: find(t) } }); }
    return { a: na, b: nb, ok };
  }
  const ro = w => { const c = w.at(-1) || '', k = c.charCodeAt(0); if (/[가-힣]/.test(c)) { const j = (k - 0xAC00) % 28; return j === 0 || j === 8 ? '로' : '으로'; } return /[0136]$/.test(c) || /[ⅠⅢⅥⅦⅧⅩ]/.test(c) && !/[ⅠⅦⅧ]/.test(c) ? '으로' : '로'; };
  const josa = (w, a, b) => { const c = w.replace(/[^가-힣0-9A-Za-z]+$/, '').at(-1) || ''; const t = /[가-힣]/.test(c) ? (c.charCodeAt(0) - 0xAC00) % 28 > 0 : /[013678lmnrLMNR]/.test(c); return w + (t ? a : b); };
  const count = (s, q) => { if (!q) return 0; let n = 0, p = 0; while ((p = s.indexOf(q, p)) >= 0) { n++; p += q.length; } return n; };

  /* ── 빠진 내용, 본문 글자 ── */
  function hole(A, B, cmp, a) { // 빠진 자리의 앞뒤 글
    let p = a.i, q = a.i; const okb = i => cmp.back.has(i) && ['p', 'h', 'cap', 'ref', 'note', 'toc'].includes(A.blocks[i].kind); while (--p >= 0 && !okb(p)); while (++q < A.blocks.length && !okb(q));
    const x = p >= 0 ? B.blocks[cmp.back.get(p)] : null, y = q < A.blocks.length ? B.blocks[cmp.back.get(q)] : null, one = s => s.replace(/\s+/g, ' ').trim();
    return { where: x || y ? where(B, x || y) : '', segs: [x && { t: '… ' + one(x.text).slice(-50) + '\n' }, { t: '여기에 있어야 합니다', m: 'slot' }, y && { t: '\n' + one(y.text).slice(0, 50) + ' …' }].filter(Boolean) };
  }
  function body(A, B, cmp, out, tx) {
    const grams = s => { const o = new Set(); for (let i = 0; i + 4 <= s.length; i++) o.add(s.substr(i, 4)); return o; }, cover = (g, s) => { if (!g.size) return 0; let c = 0; for (const x of g) if (s.includes(x)) c++; return c / g.size; };
    const nA = A.blocks.map(b => norm(b.text)), nB = B.blocks.map(b => norm(b.text)), sents = t => t.split(/(?<=[다요음함임됨]\.)\s*|\n/).map(s => s.trim()).filter(s => norm(s).length > 5);
    // 이 글이 상대 원고의 다른 자리에 있는가. 그 자리가 원래 짝부터 갖고 있던 글이면 치지 않는다
    const seek = (t, src, nX, nY, link) => { const n = norm(t); if (n.length < 6) return null; const g = grams(n); for (let j = 0; j < nY.length; j++) { const hit = nY[j].includes(n) || nY[j].length > n.length * .6 && cover(g, nY[j]) > .85; if (!hit) continue; const i = link.get(j); if (i !== undefined && i !== src && (nX[i].includes(n) || cover(g, nX[i]) > .85)) continue; return j; } for (let j = 0; j + 1 < nY.length; j++) if (n.length > 20 && (nY[j] + nY[j + 1]).includes(n)) return j; return null; };
    const missing = (t, src) => sents(t).filter(s => seek(s, src, nA, nB, cmp.map) === null), extra = (t, src) => sents(t).filter(s => seek(s, src, nB, nA, cmp.back) === null);
    const tk = b => ['p', 'ref', 'note'].includes(b.kind), gone = cmp.gone.map(g => A.blocks[g.i]).filter(b => tk(b) && !tx.cover.has(b.i)).map(b => ({ b, miss: missing(b.text, b.i), n: sents(b.text).length })).filter(x => x.miss.length || norm(x.b.text).length <= 5 && !tx.B.includes(norm(x.b.text)));
    const word = b => b.kind === 'ref' ? '참고문헌' : b.kind === 'note' ? '표 아래 설명' : '문단'; let run = [];
    const flush = () => { if (!run.length) return; const f = run[0], part = run.length === 1 && f.miss.length < f.n, t = run.reduce((n, x) => n + norm(x.b.text).length, 0), w = word(f.b);
      out.push({ grp: f.b.kind === 'note' ? 'table' : 'gone', cat: '내용 빠짐', title: part ? `문장 ${f.miss.length}개가 빠졌습니다` : run.length > 1 ? `${w} ${run.length}개가 연달아 빠졌습니다` : f.b.kind === 'ref' ? '참고문헌 한 건이 빠졌습니다' : `${w}${w === '문단' ? '이 통째로' : '이'} 빠졌습니다`, tip: t > 60 ? `모두 ${t.toLocaleString()}자입니다.` : '', L: { where: where(A, f.b), segs: run.slice(0, 6).flatMap((x, k) => [k ? { t: '\n\n' } : null, { t: part ? x.miss.join(' ') : cut(x.b.text, 600), m: 'g' }]).filter(Boolean) }, R: hole(A, B, cmp, f.b), order: f.b.i, find: { a: find(f.b.text), b: '' } }); run = []; };
    for (const x of gone) { const l = run.at(-1); if (l && (x.b.i !== l.b.i + 1 || l.miss.length < l.n || x.miss.length < x.n || l.b.kind !== x.b.kind)) flush(); run.push(x); } flush();
    for (const b of B.blocks) if (tk(b) && !cmp.map.has(b.i)) {
      const dup = nB[b.i].length > 24 && nB.findIndex((t, j) => t === nB[b.i] && j !== b.i); if (dup !== false && dup >= 0 && nA.filter(t => t === nB[b.i]).length < nB.filter(t => t === nB[b.i]).length) { out.push({ grp: 'gone', cat: '겹친 내용', title: '같은 문단이 두 번 들어갔습니다', heads: ['수정본의 한 곳', '수정본의 다른 곳'], L: { where: where(B, B.blocks[dup]), segs: [{ t: cut(b.text, 400) }] }, R: { where: where(B, b), segs: [{ t: cut(b.text, 400), m: 'x' }] }, order: b.i, find: { a: find(b.text), b: find(b.text) } }); continue; }
      const ex = extra(b.text, b.i); if (ex.length) out.push({ grp: b.kind === 'note' ? 'table' : 'gone', cat: '내용 추가', title: b.kind === 'ref' ? '원본에 없던 참고문헌입니다' : ex.length < sents(b.text).length ? `원본에 없던 문장 ${ex.length}개가 들어갔습니다` : '원본에 없던 문단이 들어갔습니다', L: { where: '', empty: '원본에 없습니다' }, R: { where: where(B, b), segs: [{ t: ex.length < sents(b.text).length ? ex.join(' ') : cut(b.text, 600), m: 'x' }] }, order: b.i, find: { a: '', b: find(ex[0]) } });
    }
    let same = 0, tot = 0, sp = 0; const script = d => /^hwp/.test(d.type);
    for (const [j, i] of cmp.map) {
      const a = A.blocks[i], b = B.blocks[j];
      if ((a.eq || b.eq) && (script(A) && script(B) || A.type === B.type) && (a.eq || []).map(norm).join('|') !== (b.eq || []).map(norm).join('|')) { const m = marks((a.eq || []).join('\n'), (b.eq || []).join('\n')); out.push({ grp: 'text', cat: '수식', title: (b.eq || []).length < (a.eq || []).length ? '수식이 빠졌습니다' : '수식이 다릅니다', tip: '수식 편집기의 글로 견준 것입니다.', L: { where: where(A, a), segs: m.L }, R: { where: where(B, b), segs: m.R }, order: j, find: { a: find(a.text.replace(/\[수식\]/g, '\n')), b: find(b.text.replace(/\[수식\]/g, '\n')) } }); }
      if (!tk(b) || !tk(a)) continue; tot++; if (nA[i] === nB[j]) { same++; if (a.text !== b.text) sp++; continue; }
      const m = marks(a.text, b.text), ty = (z, s, e) => s === e || z.marks.some(k => k.typed && s >= k.at && e <= k.e);
      m.D = m.D.filter(d => !(ty(a, d.a, d.a + d.from.length) && ty(b, d.s, d.e) && (d.from || d.to) && [...a.marks, ...b.marks].some(k => k.typed))); // 손으로 단 주석 번호는 '주석'에서 다룬다
      if (!m.D.length) { same++; continue; } const big = [];
      // PDF는 문단이 합쳐지거나 쪼개져 읽힌다. 문장이 모두 상대 원고에 있으면 자리만 다른 것이다
      if ((A.type === 'pdf' || B.type === 'pdf') && sents(a.text).every(t => tx.B.includes(norm(t))) && sents(b.text).every(t => tx.A.includes(norm(t)))) { same++; continue; }
      for (const d of m.D) { // 문장이 통째로 사라졌거나, 줄바꿈 때문에 옆 문단으로 넘어간 것
        if (norm(d.from).length >= 14 && norm(d.to).length < norm(d.from).length * .4) { const s = missing(d.from, i); if (sents(d.from).length && !s.length) d.skip = 1; else if (/[다요]\.|^.{26,}/s.test(norm(d.from))) big.push(d); }
        else if (norm(d.to).length >= 14 && norm(d.from).length < norm(d.to).length * .4 && sents(d.to).length && !extra(d.to, j).length) d.skip = 1;
      }
      for (const d of big) out.push({ grp: b.kind === 'note' ? 'table' : 'gone', cat: '내용 빠짐', title: /[다요]\.\s*$/.test(d.from.trim()) || /[다요]\.\s*$/.test(a.text.slice(0, d.a).trim()) ? '문단 안의 문장이 빠졌습니다' : '문단의 일부가 빠졌습니다', tip: `${norm(d.from).length}자가 없습니다.`, L: { where: where(A, a), segs: trim([{ t: a.text.slice(0, d.a) }, { t: d.from, m: 'g' }, { t: a.text.slice(d.a + d.from.length) }]) }, R: { where: where(B, b), segs: trim([{ t: b.text.slice(0, d.s) }, d.to ? { t: d.to, m: 'x' } : { t: '여기에 있어야 합니다', m: 'slot' }, { t: b.text.slice(d.e) }]) }, order: j, find: { a: find(a.text, d.a), b: find(b.text, d.s) } });
      const rest = m.D.filter(d => !d.skip && !big.includes(d)); if (!rest.length) continue;
      const D = new Set(rest.map(d => d.a + ',' + d.s)); let p = 0, q = 0; const L = [], R = []; for (const d of m.D) { const on = D.has(d.a + ',' + d.s); L.push({ t: a.text.slice(p, d.a) }, { t: d.from, m: on ? 'x' : '' }); R.push({ t: b.text.slice(q, d.s) }, { t: d.to, m: on ? 'x' : '' }); p = d.a + d.from.length; q = d.e; } L.push({ t: a.text.slice(p) }); R.push({ t: b.text.slice(q) });
      const n = say(rest), flip = rest.some(d => d.cat === '뜻 변화'), nu = rest.filter(d => String(d.from.match(NUM)) !== String(d.to.match(NUM))).length;
      out.push({ grp: b.kind === 'note' ? 'table' : 'text', cat: b.kind === 'note' ? '표 아래 설명' : flip ? '뜻 변화' : nu ? '본문 숫자' : '본문 글자', pri: nu || flip ? 0 : 1, title: flip ? '뜻이 반대로 바뀐 듯한 곳이 있습니다' : nu ? `${b.kind === 'note' ? '표 아래 설명' : b.kind === 'ref' ? '참고문헌' : '본문'}의 숫자가 다릅니다` : rest.every(d => !d.from.trim() && norm(d.to).length > 14) ? '원본에 없던 문장이 들어갔습니다' : `글자가 ${rest.length}군데 다릅니다`, L: { where: where(A, a), segs: trim(L.filter(s => s.t)) }, R: { where: where(B, b), segs: trim(R.filter(s => s.t)) }, order: j, find: { a: find(a.text, rest[0].a), b: find(b.text, rest[0].s) } });
    }
    for (const j of cmp.moved) { const b = B.blocks[j], a = A.blocks[cmp.map.get(j)]; if (!tk(b) || norm(b.text).length < 25) continue; out.push({ grp: 'gone', cat: '자리 이동', pri: 1, title: '문단의 자리가 바뀌었습니다', L: { where: where(A, a), segs: [{ t: cut(a.text, 240) }] }, R: { where: where(B, b), segs: [{ t: cut(b.text, 240) }] }, order: j, find: { a: find(a.text), b: find(b.text) } }); }
    const cntp = d => d.blocks.filter(tk).length, chars = d => d.blocks.filter(tk).reduce((n, b) => n + norm(b.text).length, 0);
    return { gone: { a: cntp(A), b: cntp(B), ok: [], chars: [chars(A), chars(B)] }, text: { a: tot, b: same, ok: [], sp } };
  }

  /* ── 그림 ── */
  function shot(a, b) { // 0 같음 ~ 1 다름, null 견줄 수 없음
    if (a.img?.hash && a.img.hash === b.img?.hash) return 0; const p = a.img?.sig, q = b.img?.sig; if (!p || !q) return null; const N = Math.round(Math.sqrt(p.length)); let n = 0, ink = 0;
    const out = (x, y, k) => { let lo = 1, hi = 0; const r = k / N | 0, c = k % N; for (let i = Math.max(0, r - 1); i <= Math.min(N - 1, r + 1); i++) for (let j = Math.max(0, c - 1); j <= Math.min(N - 1, c + 1); j++) { const v = y[i * N + j]; if (v < lo) lo = v; if (v > hi) hi = v; } return x[k] < lo - .1 || x[k] > hi + .1; };
    for (let k = 0; k < p.length; k++) { if (out(p, q, k) || out(q, p, k)) n++; if (p[k] < .93 || q[k] < .93) ink++; }
    const r = a.img.ratio / b.img.ratio; if (n < 4 && r < 1.2 && r > .83) return 0; return Math.min(1, .06 + n / Math.max(200, ink) + (r > 1.2 || r < .83 ? .3 : 0));
  }
  function figs(A, B, out, tx) {
    const list = d => { const inv = new Map(Rules.inventory(d).list.filter(x => x.obj).map(x => [x.obj.i, x.cap])); return d.blocks.filter(b => b.kind === 'fig').map(b => ({ b, cap: inv.get(b.i), name: inv.get(b.i) ? `${inv.get(b.i).cap.type} ${inv.get(b.i).cap.num}` : '' })).filter(x => x.cap || !(x.b.img?.wIn && x.b.img.wIn < .5 && x.b.img.hIn < .5)); };
    const X = list(A), Y = list(B), pdf = A.type === 'pdf' || B.type === 'pdf', lim = pdf ? .5 : .05, look = new Map(), S = (a, b) => { const k = a.b.i + '_' + b.b.i; if (!look.has(k)) look.set(k, shot(a.b, b.b)); return look.get(k); };
    const P = pair(X, Y, (a, b) => { const s = S(a, b), c = a.cap && b.cap ? sim(a.cap.cap.title, b.cap.cap.title) * .75 + (a.name === b.name ? .25 : 0) : null; return (s === null ? .3 : s < lim ? 1 : .15) * (c === null ? .8 : .45) + (c === null ? 0 : c * .55); }, .1, .7);
    const side = (d, x) => ({ where: where(d, x.b), name: x.cap ? x.cap.text : '', fig: x.b }), nmf = x => x.name || '그림', ok = [], f = x => x.cap ? find(x.cap.text) : ''; let blind = 0;
    for (const x of P.gone) if (x.cap) tx.cover.add(x.cap.i);
    for (const x of P.gone) out.push({ grp: 'fig', cat: '그림 빠짐', title: x.name ? `${x.name} 그림이 빠졌습니다` : '그림이 빠졌습니다', L: side(A, x), R: { where: '', empty: '수정본에 이 그림이 없습니다' }, order: x.b.i, find: { a: f(x), b: '' } });
    for (const x of P.fresh) out.push({ grp: 'fig', cat: '그림 추가', title: '원본에 없던 그림이 들어갔습니다', L: { where: '', empty: '원본에 이 그림이 없습니다' }, R: side(B, x), order: x.b.i, find: { a: '', b: f(x) } });
    const all = [...P.pairs, ...P.moved];
    for (const [a, b] of all) {
      const s = S(a, b), base = { grp: 'fig', L: side(A, a), R: side(B, b), order: b.b.i, find: { a: f(a), b: f(b) } };
      if (s === null) { blind++; if (a.b.img?.hash && b.b.img?.hash && A.type === B.type) out.push({ ...base, cat: '그림 확인', title: `${nmf(b)}의 그림 파일이 바뀌었습니다`, tip: '이 형식은 화면에 띄울 수 없어 파일만 견주었습니다. 한글에서 눈으로 확인하세요.' }); else out.push({ ...base, cat: '그림 확인', pri: 1, title: `${josa(b.name || '이 그림', '은', '는')} 눈으로 확인해 주세요`, tip: '자동으로 견줄 수 없는 그림입니다.' }); continue; }
      if (s >= lim) { const o = X.find(x => x !== a && S(x, b) !== null && S(x, b) < lim); out.push({ ...base, cat: '그림 다름', title: o ? `${nmf(b)} 자리에 원본의 ${nmf(o)} 그림이 들어 있습니다` : s < .2 && !pdf ? `${nmf(b)}의 일부가 원본과 다릅니다` : `${josa(nmf(b), '이', '가')} 원본과 ${pdf ? '달라 보입니다' : '다릅니다'}` }); continue; }
      const u = a.b.img, v = b.b.img; if (!pdf && u.pw && v.pw && v.pw < u.pw * .6) { out.push({ ...base, cat: '그림 화질', pri: 1, title: `${nmf(b)}의 화질이 낮아졌습니다`, tip: `가로 ${u.pw}점에서 ${v.pw}점으로 줄었습니다.` }); continue; } ok.push(nmf(b) + (b.cap ? ' ' + cut(b.cap.cap.title, 40) : ''));
    }
    return { a: X.length, b: Y.length, ok, blind };
  }

  function run(A, B, cmp) {
    const out = [], tx = { cover: new Set(),  A: A.blocks.map(b => norm(b.text)).join(''), B: B.blocks.map(b => norm(b.text)).join('') }, stat = {};
    stat.note = notes(A, B, out); stat.table = tables(A, B, out, tx); stat.fig = figs(A, B, out, tx); stat.title = titles(A, B, cmp, out, tx); Object.assign(stat, body(A, B, cmp, out, tx));
    const G = GROUPS.map(g => g[0]); out.sort((a, b) => G.indexOf(a.grp) - G.indexOf(b.grp) || (a.pri || 0) - (b.pri || 0) || a.order - b.order);
    const seen = new Map(); for (const x of out) { let h = 5381; for (const c of [x.grp, x.cat, x.title, JSON.stringify(x.L?.segs || x.L?.empty || ''), JSON.stringify(x.R?.segs || x.R?.empty || ''), JSON.stringify(x.lines || '')].join('\u0001')) h = Math.imul(h, 33) ^ c.charCodeAt(0); let k = 'k' + (h >>> 0).toString(36); const n = seen.get(k) || 0; seen.set(k, n + 1); x.k = n ? k + '_' + n : k; }
    return { list: out, stat };
  }
  return { run, GROUPS, norm };
})();
