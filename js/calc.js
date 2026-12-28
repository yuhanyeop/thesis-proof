/* 대조 계산. 화면과 따로 도는 일꾼(웹 워커)에서 돌려, 느린 컴퓨터에서도 화면이 멈추지 않게 한다.
   같은 파일을 화면에서는 '일을 맡기는 쪽', 일꾼 안에서는 '일하는 쪽'으로 쓴다 */
if (typeof document === 'undefined') importScripts(...['parse', 'diff', 'rules', 'key'].map(f => f + '.js' + self.location.search));
const Calc = (() => {
  const inside = typeof document === 'undefined';
  function work({ A, B, set }, on = () => { }) {
    const r = { red: [], old: [], cmp: null, key: null, bug: '' };
    if (A && B) { on('text', 0); r.cmp = Diff.compare(A, B); try { r.key = Key.run(A, B, r.cmp, on); } catch (e) { console.error(e); r.bug = String(e?.stack || e); } }
    on('rule', 0); r.red = Rules.run(B || A, set); if (A && B) { on('rule', .5); r.old = Rules.run(A, set); }
    return r;
  }
  if (inside) { onmessage = ({ data }) => { let t = 0, was = ''; const r = work(data, (s, p) => { const n = performance.now(); if (s === was && n - t < 80) return; was = s; t = n; postMessage({ s, p }); }); for (const d of [data.A, data.B]) if (d) for (const b of d.blocks) if (b.img) { delete b.img.fine; delete b.img.sig; } postMessage({ r }); }; return { work }; }

  /* 파일 조각(XML)은 옮길 수 없고 계산에도 쓰지 않으므로 떼고 보낸다 */
  const slim = d => { if (!d) return null; const { zip, parts, ...o } = d; o.blocks = d.blocks.map(b => { const { segs, el, ...q } = b; q.segs = []; return q; }); return o; };
  let W = null, stop = null, off = false;
  const kill = () => { W?.terminate(); W = null; const s = stop; stop = null; s?.(null); };
  /* 결과를 돌려준다. 그만두면 null */
  async function run(A, B, set, on = () => { }) {
    kill(); const job = { A: slim(A), B: slim(B), set };
    if (!off) try {
      const src = document.querySelector('script[src*="js/calc.js"]').src;
      return await new Promise((ok, no) => {
        let up = false; stop = ok; const w = W = new Worker(src); w.onmessage = ({ data }) => { up = true; if (W !== w) return; if (data.r) { stop = null; w.terminate(); W = null; ok(data.r); } else on(data.s, data.p); };
        w.onerror = e => { e.preventDefault?.(); if (W !== w) return; stop = null; w.terminate(); W = null; off = !up; no(new Error(e.message || 'worker')); }; w.postMessage(job);
      });
    } catch (e) { stop = null; W?.terminate(); W = null; console.warn('일꾼을 쓰지 못해 화면에서 계산합니다', e.message); }
    on('text', 0); await new Promise(r => setTimeout(r, 60)); return work({ A, B, set });
  }
  return { run, work, stop: kill };
})();
