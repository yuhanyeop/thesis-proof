/* 파일 해석: DOCX, HWPX, HWP, PDF, TXT를 같은 모양의 문서로 바꾼다.
   doc   = {name, type, blocks:[], warn:[], pageKnown}
   block = {i, kind, text, segs, page, ...}
   kind  = h 제목 | p 본문 | cap 표,그림 제목 | table | fig | ref 참고문헌 | note 표 아래 주 | fn 각주
   segs  = [{node, s, n}] : text의 s부터 n글자가 원본 XML의 어느 노드에서 왔는지. 되돌려 쓸 때 사용한다. */
const Parse = (() => {
  /* 긴 논문을 읽을 때 화면이 멈추지 않도록 틈틈이 브라우저에 차례를 넘긴다 */
  let spell = 0; const turn = typeof MessageChannel === 'undefined' ? null : new MessageChannel(), queue = []; if (turn) turn.port1.onmessage = () => queue.shift()?.();
  const rest = () => { const t = performance.now(); if (t - spell < 30) return; return new Promise(ok => { queue.push(() => { spell = performance.now(); ok(); }); turn.port2.postMessage(0); }); };
  const kids = (el, name) => [...el.children].filter(c => !name || c.localName === name);
  const first = (el, name) => { for (const c of el.children) if (c.localName === name) return c; return null; };
  const deep = (el, name) => [...el.getElementsByTagName('*')].filter(c => c.localName === name);
  const attr = (el, name) => { if (!el) return null; for (const a of el.attributes) if (a.localName === name) return a.value; return null; };
  const xml = s => {
    const d = new DOMParser().parseFromString(s, 'application/xml');
    if (d.getElementsByTagName('parsererror').length) throw new Error('파일 안의 내용이 깨져 있어 읽지 못했습니다.');
    return d;
  };

  /* 자동 번호: 글자로 저장되지 않는 개요 번호와 문단 번호를 순서대로 계산한다 */
  const ROMAN = n => { let o = ''; for (const [v, c] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { o += c; n -= v; } return o; };
  const pick = (str, n) => n > 0 && n <= str.length ? [...str][n - 1] : String(n);
  const NUMFMT = {
    DIGIT: n => n, CIRCLED_DIGIT: n => n <= 20 ? String.fromCharCode(0x245F + n) : n, ROMAN_CAPITAL: n => n <= 10 ? 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ'[n - 1] : ROMAN(n), ROMAN_SMALL: n => ROMAN(n).toLowerCase(),
    LATIN_CAPITAL: n => pick('ABCDEFGHIJKLMNOPQRSTUVWXYZ', n), LATIN_SMALL: n => pick('abcdefghijklmnopqrstuvwxyz', n), HANGUL_SYLLABLE: n => pick('가나다라마바사아자차카타파하', n), HANGUL_JAMO: n => pick('ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ', n), CIRCLED_HANGUL_SYLLABLE: n => pick('㉮㉯㉰㉱㉲㉳㉴㉵㉶㉷㉸㉹㉺㉻', n), CIRCLED_HANGUL_JAMO: n => pick('㉠㉡㉢㉣㉤㉥㉦㉧㉨㉩㉪㉫㉬㉭', n), HANGUL_PHONETIC: n => pick('일이삼사오육칠팔구십', n), IDEOGRAPH: n => pick('一二三四五六七八九十', n)
  };
  class Numbering {
    constructor(defs) { this.defs = defs; this.c = {}; } // defs[id][level] = {fmt, text, start}
    next(id, lv) {
      const D = this.defs[id]; if (!D || !D[lv]) return ''; const c = this.c[id] ||= [];
      c[lv] = c[lv] === undefined ? D[lv].start ?? 1 : c[lv] + 1; c.length = lv + 1;
      const val = k => { const f = D[k] || D[lv]; if (c[k] === undefined) c[k] = f.start ?? 1; return (NUMFMT[f.fmt] || NUMFMT.DIGIT)(c[k]); };
      return D[lv].text.replace(/\^([1-9])|\^[nN]/g, (m, k) => k ? val(k - 1) : Array.from({ length: lv + 1 }, (_, i) => val(i)).join('.')).trim();
    }
  }

  class Builder {
    constructor(name, type) { this.doc = { name, type, blocks: [], warn: [], pageKnown: false }; this.page = 1; }
    buf() { return { text: '', segs: [], soft: [], marks: [] }; }
    add(kind, b, extra = {}) {
      if (kind !== 'table' && kind !== 'fig' && !b.text.trim()) return null;
      const block = { i: this.doc.blocks.length, kind, text: b.text, segs: b.segs || [], soft: b.soft || [], marks: b.marks || [], sup: b.sup, eq: b.eq, page: this.page, ...extra };
      this.doc.blocks.push(block); return block;
    }
  }
  /* 위첨자로 찍힌 숫자는 손으로 단 주석 번호일 수 있다. [시작, 끝]을 적어 둔다 */
  const sup = (b, s, e) => { if (e <= s) return; const l = (b.sup ||= []).at(-1); if (l && l[1] === s) l[1] = e; else b.sup.push([s, e]); };
  const put = (b, str, node) => { if (node) b.segs.push({ node, s: b.text.length, n: str.length }); b.text += str; };

  /* 표: 모든 칸의 글을 하나의 text로 잇고 칸마다 시작과 끝 위치를 기억한다 */
  function tableBuf(rows) {
    const out = { text: '', segs: [], marks: [], eq: [] }, cells = [];
    rows.forEach((row, r) => row.forEach((c, k) => {
      if (k) out.text += '\t'; else if (r) out.text += '\n';
      const s = out.text.length;
      c.paras.forEach((p, j) => {
        if (j) out.text += '\n';
        for (const g of p.segs) out.segs.push({ node: g.node, s: g.s + out.text.length, n: g.n });
        if (p.eq) out.eq.push(...p.eq);
        for (const m of p.marks || []) out.marks.push({ ...m, at: m.at + out.text.length });
        out.text += p.text;
      });
      cells.push({ r, c: c.col ?? k, s, e: out.text.length, cs: c.cs || 1, rs: c.rs || 1 });
    }));
    return { b: out, cells, nr: rows.length, nc: Math.max(0, ...rows.map(r => r.reduce((a, c) => a + (c.cs || 1), 0))) };
  }

  const dut = (main, sub) => (main || '') + (sub ? `(${sub})` : ''); // 덧말

  /* 그림 파일 머리에서 실제 픽셀 크기를 읽는다 */
  function imageSize(u) {
    const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    if (u.length > 24 && u[0] === 0x89 && u[1] === 0x50) return { w: v.getUint32(16), h: v.getUint32(20), mime: 'image/png' };
    if (u[0] === 0x47 && u[1] === 0x49) return { w: v.getUint16(6, true), h: v.getUint16(8, true), mime: 'image/gif' };
    if (u[0] === 0x42 && u[1] === 0x4D && u.length > 26) return { w: v.getInt32(18, true), h: Math.abs(v.getInt32(22, true)), mime: 'image/bmp' };
    if (u[0] === 0xFF && u[1] === 0xD8) {
      let p = 2;
      while (p + 9 < u.length) {
        if (u[p] !== 0xFF) { p++; continue; }
        const m = u[p + 1];
        if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { w: v.getUint16(p + 7), h: v.getUint16(p + 5), mime: 'image/jpeg' };
        if (m === 0xFF) { p++; continue; }
        if (m >= 0xD0 && m <= 0xD9) { p += 2; continue; }
        p += 2 + v.getUint16(p + 2);
      }
      return { mime: 'image/jpeg' };
    }
    return {};
  }
  function hash(u) { let h = 2166136261; const st = Math.max(1, Math.floor(u.length / 4000)); for (let i = 0; i < u.length; i += st) h = Math.imul(h ^ u[i], 16777619); return (h >>> 0).toString(36) + '-' + u.length; }
  function imgInfo(u, wIn, hIn, name) {
    const z = imageSize(u);
    return { hash: hash(u), url: z.mime ? URL.createObjectURL(new Blob([u], { type: z.mime })) : null, pw: z.w, ph: z.h, wIn, hIn, name };
  }

  /* ───────── DOCX ───────── */
  async function docx(buf, name, tell) {
    const zip = await JSZip.loadAsync(buf);
    const read = async p => zip.file(p) ? xml(await zip.file(p).async('string')) : null;
    const main = await read('word/document.xml');
    if (!main) throw new Error('워드 문서의 본문을 찾지 못했습니다.');
    const B = new Builder(name, 'docx'), doc = B.doc;
    doc.zip = zip; doc.parts = { 'word/document.xml': main };
    const styles = {}, st = await read('word/styles.xml');
    if (st) for (const s of deep(st, 'style')) {
      const nm = (attr(first(s, 'name'), 'val') || '').toLowerCase();
      const m = nm.match(/(?:heading|제목|개요)\s*(\d)/);
      styles[attr(s, 'styleId')] = { level: m ? +m[1] : /^(title|제목)$/.test(nm) ? 1 : 0, cap: /caption|캡션/.test(nm) };
    }
    const defs = {}, WF = { decimal: 'DIGIT', upperRoman: 'ROMAN_CAPITAL', lowerRoman: 'ROMAN_SMALL', upperLetter: 'LATIN_CAPITAL', lowerLetter: 'LATIN_SMALL', ganada: 'HANGUL_SYLLABLE', chosung: 'HANGUL_JAMO', decimalEnclosedCircle: 'CIRCLED_DIGIT' }, nm = await read('word/numbering.xml');
    if (nm) { const abs = {}; for (const a of deep(nm, 'abstractNum')) abs[attr(a, 'abstractNumId')] = kids(a, 'lvl').reduce((o, l) => { const f = attr(first(l, 'numFmt'), 'val'); o[attr(l, 'ilvl')] = f === 'bullet' || f === 'none' ? null : { fmt: WF[f] || 'DIGIT', text: (attr(first(l, 'lvlText'), 'val') || '').replace(/%(\d)/g, '^$1'), start: +(attr(first(l, 'start'), 'val') || 1) }; return o; }, []); for (const n of kids(nm.documentElement, 'num')) defs[attr(n, 'numId')] = abs[attr(first(n, 'abstractNumId'), 'val')]; }
    const numb = new Numbering(defs), styNum = {}; if (st) for (const s of deep(st, 'style')) { const q = first(s, 'pPr') && first(first(s, 'pPr'), 'numPr'); if (q) styNum[attr(s, 'styleId')] = [attr(first(q, 'numId'), 'val'), +(attr(first(q, 'ilvl'), 'val') || 0)]; }
    const rels = {}, rl = await read('word/_rels/document.xml.rels');
    if (rl) for (const r of deep(rl, 'Relationship')) rels[r.getAttribute('Id')] = r.getAttribute('Target');
    const hasLRPB = main.getElementsByTagName('w:lastRenderedPageBreak').length > 0;
    doc.pageKnown = hasLRPB;

    const fnNo = {}, count = { footnote: 0, endnote: 0 }; doc.running = [];
    async function figure(d) {
      const ext = deep(d, 'extent')[0], blip = deep(d, 'blip')[0] || deep(d, 'imagedata')[0];
      const chart = deep(d, 'chart')[0], sm = deep(d, 'relIds')[0];
      if (!blip && !chart && !sm) return null;
      const w = ext ? attr(ext, 'cx') / 914400 : null, h = ext ? attr(ext, 'cy') / 914400 : null;
      let img = { hash: null, wIn: w, hIn: h, crop: deep(d, 'srcRect').some(s => s.attributes.length) };
      const id = blip && (attr(blip, 'embed') || attr(blip, 'id')), t = id && rels[id];
      if (t) {
        const f = zip.file(t.startsWith('/') ? t.slice(1) : 'word/' + t);
        if (f) img = { ...img, ...imgInfo(await f.async('uint8array'), w, h, t.split('/').pop()) };
      } else if (chart) img.name = '차트';
      return img;
    }
    async function para(p) {
      const b = B.buf(), objs = [], boxes = [], pp = first(p, 'pPr');
      const sty = pp && styles[attr(first(pp, 'pStyle'), 'val')];
      const info = { el: p, style: sty?.level || 0, capStyle: !!sty?.cap, align: pp && attr(first(pp, 'jc'), 'val'), auto: !!(pp && first(pp, 'numPr')), page: B.page };
      { const q = pp && first(pp, 'numPr'), sn = pp && styNum[attr(first(pp, 'pStyle'), 'val')], n = q ? [attr(first(q, 'numId'), 'val') ?? sn?.[0], +(attr(first(q, 'ilvl'), 'val') ?? sn?.[1] ?? 0)] : sn; if (n && n[0] !== '0') info.head = numb.next(n[0], n[1]); }
      const inline = async el => {
        for (const c of el.children) {
          const n = c.localName;
          if (n === 'r' || n === 'ins' || n === 'hyperlink' || n === 'smartTag' || n === 'sdt' || n === 'sdtContent' || n === 'fldSimple' || n === 'moveTo') await inline(c);
          else if (n === 't') { const s0 = b.text.length; put(b, c.textContent, c); const rp = first(c.parentNode, 'rPr'); if (rp && attr(first(rp, 'vertAlign'), 'val') === 'superscript') sup(b, s0, b.text.length); }
          else if (n === 'tab') { if (c.parentNode.localName === 'r') put(b, '\t'); }
          else if (n === 'noBreakHyphen') put(b, '-');
          else if (n === 'br') { if (attr(c, 'type') === 'page') { if (!hasLRPB) B.page++; } else put(b, '\n'); }
          else if (n === 'lastRenderedPageBreak') { B.page++; if (!b.text.trim()) info.page = B.page; }
          else if (n === 'AlternateContent') { const ch = first(c, 'Choice'); if (ch) await inline(ch); }
          else if ((n === 'footnoteReference' || n === 'endnoteReference') && !attr(c, 'customMarkFollows')) { const k = n.slice(0, n.indexOf('R')), id = k + attr(c, 'id'); fnNo[id] ||= ++count[k]; b.marks.push({ at: b.text.length, num: fnNo[id], type: k === 'footnote' ? '각주' : '미주' }); }
          else if (n === 'oMath' || n === 'oMathPara') { const q = deep(c, 't').map(t => t.textContent).join(''); put(b, q); (b.eq ||= []).push(q); info.math = true; }
          else if (n === 'drawing' || n === 'pict' || n === 'object') {
            const f = await figure(c); if (f) objs.push(f);
            for (const t of deep(c, 'txbxContent')) boxes.push(t);
          }
        }
      };
      await inline(p);
      return { b, objs, boxes, info };
    }
    const emit = (P, kind = 'p', extra = {}) => {
      const save = B.page; B.page = P.info.page;
      B.add(kind, P.b, { ...P.info, ...extra });
      B.page = save;
      for (const f of P.objs) B.add('fig', { text: '' }, { img: f, align: P.info.align, el: P.info.el, part: extra.part });
    };
    async function walk(el, part) {
      for (const c of el.children) {
        if (c.localName === 'p') { await rest(); const P = await para(c); emit(P, 'p', { part }); for (const t of P.boxes) await walk(t, part); }
        else if (c.localName === 'tbl') await table(c, part);
        else if (['sdt', 'sdtContent', 'ins', 'customXml', 'body', 'moveTo'].includes(c.localName)) await walk(c, part);
      }
    }
    async function table(t, part) {
      const start = B.page, rows = [], all = [];
      for (const tr of kids(t, 'tr')) {
        const row = []; let col = 0;
        for (const tc of [...kids(tr, 'tc'), ...kids(tr, 'sdt').flatMap(s => deep(s, 'tc'))]) {
          const pr = first(tc, 'tcPr'), cs = +(pr && attr(first(pr, 'gridSpan'), 'val') || 1);
          const vm = pr && first(pr, 'vMerge'), cont = vm && attr(vm, 'val') !== 'restart';
          const paras = [];
          for (const p of deep(tc, 'p').filter(p => p.namespaceURI.includes('wordprocessingml'))) { const P = await para(p); all.push(P); if (P.b.text) paras.push(P.b); }
          if (cont) for (let r = rows.length - 1; r >= 0; r--) { const up = rows[r].find(x => x.col === col); if (up) { up.rs++; break; } }
          else row.push({ paras, cs, rs: 1, col });
          col += cs;
        }
        rows.push(row);
      }
      const figs = all.flatMap(P => P.objs);
      if (figs.length && rows.length <= 4) { for (const P of all) emit(P, 'p', { part }); return; } // 그림 배치용 표
      const T = tableBuf(rows), end = B.page; B.page = start;
      B.add('table', T.b, { el: deep(t, 'p')[0], cells: T.cells, nr: T.nr, nc: T.nc, part, align: attr(first(first(t, 'tblPr') || t, 'jc'), 'val') });
      B.page = end;
    }
    await walk(main.documentElement, 'word/document.xml');
    for (const [p, label] of [['word/footnotes.xml', '각주'], ['word/endnotes.xml', '미주']]) {
      const f = await read(p); if (!f) continue; doc.parts[p] = f;
      let k = 0;
      for (const n of kids(f.documentElement)) {
        if (attr(n, 'type')) continue; k++;
        const no = fnNo[(label === '각주' ? 'footnote' : 'endnote') + attr(n, 'id')] ?? null; let sub = 0;
        for (const q of kids(n, 'p')) { const P = await para(q); P.info.page = null; const had = doc.blocks.length; emit(P, 'fn', { part: p, fn: label + ' ' + (no ?? k), num: no, sub }); if (doc.blocks.length > had) sub++; }
      }
    }
    for (const f of Object.keys(zip.files)) if (/word\/header\d*\.xml$/.test(f)) { const t = deep(await read(f), 't').map(x => x.textContent).join('').trim(); if (t) doc.running.push(t); }
    return classify(doc);
  }

  /* 세로 좌표가 위로 되돌아가면 다음 쪽(또는 다음 단)으로 본다 */
  class Pager {
    constructor(B) { this.B = B; this.y = -1; this.cols = 1; this.col = 0; }
    line(y) { if (y < this.y) { if (++this.col >= this.cols) { this.col = 0; this.B.page++; } } this.y = y; }
    section(firstOne) { if (!firstOne) this.B.page++; this.y = -1; this.col = 0; }
  }

  /* ───────── HWPX ───────── */
  async function hwpx(buf, name, tell) {
    const zip = await JSZip.loadAsync(buf);
    const secs = Object.keys(zip.files).filter(f => /section\d+\.xml$/i.test(f)).sort((a, b) => a.match(/(\d+)\.xml/)[1] - b.match(/(\d+)\.xml/)[1]);
    if (!secs.length) throw new Error('한글 문서의 본문을 찾지 못했습니다. 암호가 걸려 있다면 암호를 풀고 다시 올려 주세요.');
    const B = new Builder(name, 'hwpx'), doc = B.doc, pg = new Pager(B);
    doc.zip = zip; doc.parts = {}; doc.running = [];
    const bin = {}, hpf = Object.keys(zip.files).find(f => /content\.hpf$/i.test(f));
    if (hpf) for (const it of deep(xml(await zip.file(hpf).async('string')), 'item')) bin[it.getAttribute('id')] = it.getAttribute('href');
    const styles = {}, hd = Object.keys(zip.files).find(f => /header\.xml$/i.test(f));
    const defs = {}, shapes = {}, supId = new Set();
    if (hd) {
      const h = xml(await zip.file(hd).async('string'));
      for (const n of deep(h, 'numbering')) defs[n.getAttribute('id')] = kids(n, 'paraHead').reduce((o, q) => { o[q.getAttribute('level') - 1] = { fmt: q.getAttribute('numFormat'), text: q.textContent, start: +(q.getAttribute('start') || 1) }; return o; }, []);
      for (const q of deep(h, 'supscript')) supId.add(q.parentNode.getAttribute('id'));
      for (const q of deep(h, 'paraPr')) { const g = deep(q, 'heading')[0]; if (g) shapes[q.getAttribute('id')] = [g.getAttribute('type'), g.getAttribute('idRef'), +g.getAttribute('level')]; }
    }
    const numb = new Numbering(defs); let outline = '1';
    if (hd) for (const s of deep(xml(await zip.file(hd).async('string')), 'style')) { const m = (s.getAttribute('name') || '').match(/개요\s*(\d)/); if (m) styles[s.getAttribute('id')] = +m[1]; }
    const foot = [], seq = {};
    async function pic(el) {
      const c = first(el, 'sz') || first(el, 'curSz'), w = c && c.getAttribute('width') / 7200, h = c && c.getAttribute('height') / 7200;
      const im = deep(el, 'img')[0], id = im && im.getAttribute('binaryItemIDRef'), href = bin[id];
      const f = href && (zip.file(href) || zip.file('Contents/' + href));
      return f ? imgInfo(await f.async('uint8array'), w, h, href.split('/').pop()) : { hash: null, wIn: w, hIn: h };
    }
    async function ole(o) { const z = first(o, 'sz') || first(o, 'curSz'), href = bin[o.getAttribute('binaryItemIDRef')] || o.getAttribute('chartIDRef'), f = href && (zip.file(href) || zip.file('Contents/' + href)); return { hash: f ? hash(await f.async('uint8array')) : null, name: '차트', wIn: z && z.getAttribute('width') / 7200, hIn: z && z.getAttribute('height') / 7200 }; }
    async function para(p, top) {
      const b = B.buf(), objs = [], notes = [];
      const ls = first(p, 'linesegarray'), ys = ls ? kids(ls).map(l => +l.getAttribute('vertpos')) : [];
      if (top) { const cp = deep(p, 'colPr').find(x => x.getAttribute('colCount')); if (cp) pg.cols = +cp.getAttribute('colCount') || 1; }
      if (top && ys.length) pg.line(ys[0]);
      const info = { style: styles[p.getAttribute('styleIDRef')] || 0, page: B.page }, sh = shapes[p.getAttribute('paraPrIDRef')];
      if (top) { const sp = deep(p, 'secPr')[0]; if (sp && sp.getAttribute('outlineShapeIDRef')) outline = sp.getAttribute('outlineShapeIDRef'); }
      if (sh && (sh[0] === 'OUTLINE' || sh[0] === 'NUMBER')) info.head = numb.next(sh[0] === 'OUTLINE' ? outline : sh[1], sh[2]);
      for (const run of kids(p, 'run')) for (const c of run.children) {
        const n = c.localName, s0 = b.text.length;
        if (n === 't') {
          let del = 0;
          for (const x of c.childNodes) {
            if (x.nodeType === 3) { if (!del) put(b, x.data, x); }
            else if (x.localName === 'deleteBegin') del++;
            else if (x.localName === 'deleteEnd') del = Math.max(0, del - 1);
            else if (x.localName === 'tab') put(b, '\t');
            else if (x.localName === 'lineBreak') put(b, '\n');
            else if (x.localName === 'nbSpace' || x.localName === 'fwSpace') put(b, ' ');
            else if (x.localName === 'hyphen') put(b, '-');
          }
          if (supId.has(run.getAttribute('charPrIDRef'))) sup(b, s0, b.text.length);
        } else if (n === 'ctrl') {
          for (const x of c.children) {
            if (x.localName === 'autoNum' || x.localName === 'newNum') { const ty = x.getAttribute('numType') || '', no = x.getAttribute('num') || ''; if (/NOTE/.test(ty)) b.auto = +no; else if (x.localName === 'autoNum') put(b, no); }
            else if (x.localName === 'footNote' || x.localName === 'endNote') { const k = x.localName === 'footNote' ? '각주' : '미주', q = deep(x, 'autoNum')[0], no = +(x.getAttribute('number') || q?.getAttribute('num') || 0) || (seq[k] || 0) + 1; seq[k] = no; b.marks.push({ at: b.text.length, num: no, type: k }); notes.push([x, no, k]); }
            else if (x.localName === 'header') { const t = deep(x, 't').map(q => q.textContent).join('').trim(); if (t) doc.running.push(t); }
          }
        } else if (n === 'equation') { put(b, ' [수식] '); const q = first(c, 'script'); (b.eq ||= []).push(q ? q.textContent : ''); info.math = true; }
        else if (n === 'compose') put(b, c.getAttribute('composeText') || '');
        else if (n === 'dutmal') put(b, dut(first(c, 'mainText')?.textContent, first(c, 'subText')?.textContent));
        else if (['tbl', 'pic', 'container', 'ole', 'chart', 'rect', 'ellipse', 'polygon', 'arc', 'curve', 'switch'].includes(n)) objs.push(n === 'switch' ? (first(first(c, 'case') || c, 'chart') || c) : c);
      }
      const cont = () => { if (top) for (const y of ys.slice(1)) pg.line(y); };
      return { b, objs, notes, info, cont };
    }
    async function object(o, part) {
      const cap = first(o, 'caption'), side = cap && cap.getAttribute('side');
      const caption = async () => { if (cap) for (const p of deep(cap, 'p')) { const P = await para(p); B.add('p', P.b, { part, capStyle: true, inObj: true, head: P.info.head }); } };
      const n = o.localName;
      if (cap && side !== 'BOTTOM') await caption();
      if (n === 'tbl') await table(o, part);
      else if (n === 'pic') B.add('fig', { text: '' }, { img: await pic(o) });
      else if (n === 'ole' || n === 'chart') B.add('fig', { text: '' }, { img: await ole(o) });
      else {
        const pics = []; (function walk(x) { for (const k of x.children) if (k.localName === 'pic') pics.push(k); else if (k.localName === 'container') walk(k); })(o);
        let lead; for (const q of pics) { const f = B.add('fig', { text: '' }, { img: await pic(q), lead }); lead ??= f.i; }
        for (const d of deep(o, 'drawText')) for (const s of kids(d, 'subList')) await list(s, part, false);
      }
      if (cap && side === 'BOTTOM') await caption();
    }
    async function table(t, part) {
      const rows = [], figs = [], inner = [], had = foot.length;
      for (const tr of kids(t, 'tr')) {
        const row = [];
        for (const tc of kids(tr, 'tc')) {
          const sp = first(tc, 'cellSpan'), ad = first(tc, 'cellAddr'), paras = [];
          for (const p of kids(tc, 'subList').flatMap(q => kids(q, 'p'))) { const P = await para(p); if (P.b.text) paras.push(P.b); await takeNotes(P, part); inner.push(...P.objs); figs.push(...P.objs.filter(o => o.localName === 'pic')); }
          row.push({ paras, col: ad ? +ad.getAttribute('colAddr') : undefined, cs: sp ? +sp.getAttribute('colSpan') : 1, rs: sp ? +sp.getAttribute('rowSpan') : 1 });
        }
        rows.push(row);
      }
      if (figs.length && rows.length <= 4) {
        foot.length = had;
        for (const tc of deep(t, 'tc').filter(x => x.closest && nearest(x, 'tbl') === t)) for (const s of kids(tc, 'subList')) await list(s, part, false);
        return;
      }
      const T = tableBuf(rows); if (T.b.text.trim() || !inner.length) B.add('table', T.b, { cells: T.cells, nr: T.nr, nc: T.nc, part });
      for (const x of inner) await object(x, part);
    }
    async function takeNotes(P, part) { for (const [nt, no, k] of P.notes) { let sub = 0; for (const q of deep(nt, 'p')) { const Q = await para(q); foot.push([Q.b, { part, fn: k + ' ' + no, num: no, page: B.page, sub: sub++ }]); } } }
    const nearest = (x, n) => { while ((x = x.parentNode) && x.localName !== n); return x; };
    let sec = 0; async function list(el, part, top) {
      const L = kids(el, 'p'); let n = 0; for (const p of L) {
        if (top) { await rest(); tell?.((sec + n++ / L.length) / secs.length); }
        const P = await para(p, top); const pn = P.info.page, now = B.page; B.page = pn;
        B.add('p', P.b, { part, style: P.info.style, math: P.info.math, head: P.info.head }); B.page = now;
        for (const o of P.objs) await object(o, part);
        P.cont();
        await takeNotes(P, part);
      }
    }
    for (let k = 0; k < secs.length; k++) { sec = k;
      const d = xml(await zip.file(secs[k]).async('string')); doc.parts[secs[k]] = d;
      pg.section(k === 0); await list(d.documentElement, secs[k], true);
    }
    foot.forEach(([b, x]) => B.add('fn', b, x));
    doc.pageKnown = B.page > 1; doc.pageApprox = true;
    return classify(doc);
  }

  /* ───────── HWP 5.0 ───────── */
  async function hwp(buf, name, tell) {
    const cf = CFB.read(new Uint8Array(buf), { type: 'array' });
    const get = p => { const i = cf.FullPaths.findIndex(f => f.replace(/^[^/]*\//, '') === p); return i < 0 ? null : new Uint8Array(cf.FileIndex[i].content); };
    const head = get('FileHeader');
    if (!head || !String.fromCharCode(...head.slice(0, 17)).startsWith('HWP Document File')) throw new Error('한글 5.0 이후 형식이 아닙니다. 한글에서 다른 이름으로 저장을 눌러 HWPX로 바꿔 주세요.');
    const fl = head[36];
    if (fl & 2) throw new Error('암호가 걸린 문서입니다. 암호를 풀고 다시 올려 주세요.');
    if (fl & 4) throw new Error('배포용으로 잠긴 문서입니다. 편집 가능한 원본을 올려 주세요.');
    const unz = u => fl & 1 ? pako.inflateRaw(u) : u;
    const records = u => {
      const v = new DataView(u.buffer, u.byteOffset, u.byteLength), root = { level: -1, kids: [] }, stack = [root];
      for (let p = 0; p + 4 <= u.length;) {
        const h = v.getUint32(p, true); p += 4;
        let size = h >>> 20; const level = h >>> 10 & 1023;
        if (size === 4095) { size = v.getUint32(p, true); p += 4; }
        const rec = { tag: h & 1023, level, d: u.subarray(p, p + size), kids: [] }; p += size;
        while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
        stack[stack.length - 1].kids.push(rec); stack.push(rec);
      }
      return root;
    };
    const dv = r => new DataView(r.d.buffer, r.d.byteOffset, r.d.byteLength);
    const id = r => r.d.length < 4 ? '' : String.fromCharCode(r.d[3], r.d[2], r.d[1], r.d[0]);
    const B = new Builder(name, 'hwp'), doc = B.doc, pg = new Pager(B), foot = [], seq = {}; doc.running = [];
    const defs = [null], shapes = [], FMT = ['DIGIT', 'CIRCLED_DIGIT', 'ROMAN_CAPITAL', 'ROMAN_SMALL', 'LATIN_CAPITAL', 'LATIN_SMALL', '', '', 'HANGUL_SYLLABLE', 'CIRCLED_HANGUL_SYLLABLE', 'HANGUL_JAMO', 'CIRCLED_HANGUL_JAMO', 'HANGUL_PHONETIC', 'IDEOGRAPH'];
    const bins = [], supId = [], styles = []; const di = get('DocInfo');
    if (di) for (const r of flat(records(unz(di)))) if (r.tag === 18) { const v = dv(r), t = v.getUint16(0, true) & 15; bins.push(t === 1 || t === 2 ? v.getUint16(2, true) : 0); } // 1 그림, 2 차트와 OLE
      else if (r.tag === 26 && r.d.length >= 2) { const v = dv(r), n = v.getUint16(0, true); let t = ''; for (let i = 0; i < n && 4 + i * 2 <= r.d.length; i++) t += String.fromCharCode(v.getUint16(2 + i * 2, true)); styles.push(+(t.match(/개요\s*(\d)/)?.[1] || 0)); }
      else if (r.tag === 21) supId.push(r.d.length >= 50 && !!(dv(r).getUint32(46, true) & 1 << 15));
      else if (r.tag === 25 && r.d.length >= 32) { const v = dv(r), a = v.getUint32(0, true); shapes.push([a >>> 23 & 3, v.getUint16(30, true), a >>> 25 & 7]); }
      else if (r.tag === 23) {
        const v = dv(r), D = []; let p = 0;
        try { for (let k = 0; k < 7; k++) { const a = v.getUint32(p, true); p += 12; const n = v.getUint16(p, true); p += 2; let t = ''; for (let i = 0; i < n; i++, p += 2) t += String.fromCharCode(v.getUint16(p, true)); D.push({ fmt: FMT[a >>> 5 & 15], text: t, start: 1 }); } p += 2; for (let k = 0; k < 7 && p + 4 <= r.d.length; k++, p += 4) D[k].start = v.getUint32(p, true); } catch { }
        defs.push(D);
      }
    const numb = new Numbering(defs); let outline = 1;
    function flat(r, out = []) { for (const k of r.kids) { out.push(k); flat(k, out); } return out; }
    function pic(r, w, h, at = 71) {
      const o = { hash: null, wIn: w, hIn: h };
      if (r.d.length < at + 2) return o;
      const n = bins[dv(r).getUint16(at, true) - 1]; if (!n) return o;
      const key = 'BinData/BIN' + n.toString(16).toUpperCase().padStart(4, '0');
      const i = cf.FullPaths.findIndex(f => f.replace(/^[^/]*\//, '').startsWith(key)); if (i < 0) return o;
      let u = new Uint8Array(cf.FileIndex[i].content); if (fl & 1) try { u = pako.inflateRaw(u); } catch { }
      return imgInfo(u, w, h, key.slice(8));
    }
    function para(rec, top) {
      const b = B.buf(), ctrls = rec.kids.filter(k => k.tag === 71), cs = rec.kids.find(k => k.tag === 68), seg = rec.kids.find(k => k.tag === 69), t = rec.kids.find(k => k.tag === 67);
      const ys = []; if (seg) { const v = dv(seg); for (let p = 0; p + 36 <= seg.d.length; p += 36) ys.push(v.getInt32(p + 4, true)); }
      if (top) for (const c of ctrls) if (id(c) === 'cold' && c.d.length >= 6) pg.cols = Math.max(1, dv(c).getUint16(4, true) >> 2 & 255);
      if (top && ys.length) pg.line(ys[0]);
      if (top) for (const c of ctrls) if (id(c) === 'secd' && c.d.length >= 20) outline = dv(c).getUint16(18, true) || 1;
      const sh = rec.d.length >= 10 ? shapes[dv(rec).getUint16(8, true)] : null, head = sh && (sh[0] === 1 || sh[0] === 2) ? numb.next(sh[0] === 1 ? outline : sh[1], sh[2]) : '';
      const page = B.page, style = rec.d.length >= 11 ? styles[rec.d[10]] || 0 : 0; let math = false;
      if (t) {
        const v = dv(t), sh = []; let k = 0, q = 0; if (cs) for (let p = 0; p + 8 <= cs.d.length; p += 8) sh.push([dv(cs).getUint32(p, true), supId[dv(cs).getUint32(p + 4, true)]]);
        for (let p = 0; p + 2 <= t.d.length;) {
          const c = v.getUint16(p, true); while (q + 1 < sh.length && sh[q + 1][0] <= p / 2) q++;
          if (c > 31) { b.text += String.fromCharCode(c); p += 2; if (sh[q]?.[1]) sup(b, b.text.length - 1, b.text.length); }
          else if (c === 10) { b.text += '\n'; p += 2; }
          else if (c === 24) { b.text += '-'; p += 2; }
          else if (c === 30 || c === 31) { b.text += ' '; p += 2; }
          else if (c === 0 || c === 13 || c >= 25 && c <= 29) p += 2;
          else {
            if (c === 9) b.text += '\t';
            else if (![4, 5, 6, 7, 8, 19, 20].includes(c)) {
              const x = ctrls[k++];
              if (x && id(x) === 'atno' && x.d.length >= 10) { const ty = dv(x).getUint32(4, true) & 15, no = dv(x).getUint16(8, true); if (ty === 1 || ty === 2) b.auto = no; else b.text += no; }
              if (x && (id(x) === 'fn  ' || id(x) === 'en  ')) { const k = id(x) === 'fn  ' ? '각주' : '미주', a = flat(x).find(q => q.tag === 71 && id(q) === 'atno'), no = a && a.d.length >= 10 ? dv(a).getUint16(8, true) : (seq[k] || 0) + 1; seq[k] = no; x.no = no; b.marks.push({ at: b.text.length, num: no, type: k }); let sub = 0; for (const y of groups(x)) for (const q of y.ps) foot.push([para(q).b, { page: B.page, num: no, sub: sub++, fn: k + ' ' + no }]); }
              const str = (v, at) => { let s = ''; if (at + 2 > v.byteLength) return s; for (let i = 0, n = v.getUint16(at, true); i < n && at + 4 + i * 2 <= v.byteLength; i++) s += String.fromCharCode(v.getUint16(at + 2 + i * 2, true)); return s; };
              if (x && id(x) === 'tcps') { const s = str(dv(x), 4), m = x.d[6 + s.length * 2]; b.text += m ? s.slice(1) : s.replace(/^\u3000/, ''); } // 글자 겹침. 테두리 모양이 있으면 첫 글자가 그 모양이다
              if (x && id(x) === 'tdut') { const s = str(dv(x), 4); b.text += dut(s, str(dv(x), 6 + s.length * 2)); }
              if (x && id(x) === 'eqed') { b.text += ' [수식] '; math = true; const e = flat(x).find(q => q.tag === 88), n = e && e.d.length > 6 ? dv(e).getUint16(4, true) : 0; let s = ''; for (let i = 0; i < n && 6 + i * 2 + 2 <= e.d.length; i++) s += String.fromCharCode(dv(e).getUint16(6 + i * 2, true)); (b.eq ||= []).push(s); }
            }
            p += 16;
          }
        }
      }
      return { b, ctrls, page, math, head, style, cont() { if (top) for (const y of ys.slice(1)) pg.line(y); } };
    }
    const groups = r => { const out = []; for (const k of r.kids) { if (k.tag === 72) out.push({ h: k, ps: [] }); else if (k.tag === 66 && out.length) out[out.length - 1].ps.push(k); else if (k.tag !== 66) out.push({ rec: k, ps: [] }); } return out; };
    function object(c) {
      const type = id(c), g = groups(c);
      const cut = g.findIndex(x => x.rec && (x.rec.tag === 77 || x.rec.tag === 76));
      const caps = cut > 0 ? g.slice(0, cut).filter(x => x.h) : [], side = caps[0] && caps[0].h.d.length >= 12 ? dv(caps[0].h).getUint32(8, true) & 3 : 3;
      const caption = () => { for (const x of caps) for (const p of x.ps) { const P = para(p); B.add('p', P.b, { capStyle: true, inObj: true, head: P.head }); } };
      if (caps.length && side !== 3) caption();
      if (type === 'tbl ') {
        const cells = g.slice(cut + 1).filter(x => x.h && x.h.d.length >= 16), rows = [], inner = [], had = foot.length; let figs = 0;
        for (const x of cells) {
          const v = dv(x.h), col = v.getUint16(8, true), r = v.getUint16(10, true);
          const paras = x.ps.map(p => { const P = para(p); figs += P.ctrls.filter(k => id(k) === 'gso ' && flat(k).some(q => q.tag === 85)).length; inner.push(...P.ctrls.filter(k => id(k) === 'gso ' || id(k) === 'tbl ')); return P.b; }).filter(p => p.text);
          (rows[r] ||= []).push({ paras, col, cs: v.getUint16(12, true), rs: v.getUint16(14, true) });
        }
        for (let r = 0; r < rows.length; r++) rows[r] ||= [];
        if (figs && rows.length <= 4) { foot.length = had; for (const x of cells) list(x.ps, false); }
        else { const T = tableBuf(rows); if (T.b.text.trim() || !inner.length) B.add('table', T.b, { cells: T.cells, nr: T.nr, nc: T.nc }); for (const x of inner) object(x); }
      } else if (type === 'gso ') {
        const pics = [], v = dv(c); let ole = null; (function walk(r) { for (const k of r.kids) if (k.tag === 85) pics.push(k); else if (k.tag === 84) ole ||= k; else if (k.tag === 76) walk(k); })(c);
        const w = c.d.length >= 24 ? v.getUint32(16, true) / 7200 : null, h = c.d.length >= 24 ? v.getUint32(20, true) / 7200 : null;
        if (pics.length) { let lead; for (const p of pics) { const f = B.add('fig', { text: '' }, { img: pics.length > 1 ? pic(p) : pic(p, w, h), lead }); lead ??= f.i; } } // 묶은 그림은 한 장씩 모두 본다
        else if (ole) B.add('fig', { text: '' }, { img: { ...pic(ole, w, h, 12), url: null, name: '차트' } });
        const boxes = r => { for (const k of r.kids) if (k.tag === 76) { for (const x of groups(k)) if (x.h) list(x.ps, false); boxes(k); } };
        boxes(c);
      }
      if (caps.length && side === 3) caption();
    }
    function list(ps, top) {
      for (const p of ps) {
        const P = para(p, top), now = B.page; B.page = P.page;
        B.add('p', P.b, { style: P.style, math: P.math, head: P.head }); B.page = now;
        for (const c of P.ctrls) {
          const t = id(c);
          if (t === 'tbl ' || t === 'gso ') object(c);
          else if (t === 'head') { const s = groups(c).flatMap(x => x.ps).map(q => para(q).b.text).join('').trim(); if (s) doc.running.push(s); }
        }
        P.cont();
      }
    }
    for (let k = 0; ; k++) {
      const s = get('BodyText/Section' + k); if (!s) { if (!k) throw new Error('한글 문서의 본문을 찾지 못했습니다.'); break; }
      pg.section(k === 0); const L = records(unz(s)).kids.filter(r => r.tag === 66); for (let n = 0; n < L.length; n++) { list([L[n]], true); await rest(); tell?.(n / L.length); }
    }
    foot.forEach(([b, x]) => B.add('fn', b, x));
    doc.pageKnown = B.page > 1; doc.pageApprox = true;
    return classify(doc);
  }

  /* ───────── PDF ───────── */
  async function pdf(buf, name, onProgress) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    const maps = self.PDF_CMAPS || {};
    class CMap { async fetch({ name }) { if (!maps[name]) throw new Error('cmap ' + name); return { cMapData: Uint8Array.from(atob(maps[name]), c => c.charCodeAt(0)), compressionType: 1 }; } }
    const d = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)), CMapReaderFactory: CMap, useWorkerFetch: false, isEvalSupported: false }).promise;
    const B = new Builder(name, 'pdf'), doc = B.doc; doc.pageKnown = true;
    const pages = [], raw = [];
    async function crop(pg, vp, figs, ls) {
      for (const [k, l] of ls.entries()) { // 선으로 그린 그림: 제목 위쪽 자리를 통째로 떠 온다
        const c = caption(l.s); if (!c || c.type !== '그림' || figs.some(f => Math.abs(f.y + f.h - l.y) < 90 || Math.abs(f.y - l.y) < 60)) continue;
        let top = 0; for (const q of ls.slice(0, k)) if (/[가-힣]{2,}.*다\.\s*$|[가-힣\s]{24,}/.test(q.s)) top = Math.max(top, q.y + 4);
        top = Math.max(top, l.y - 330); const bottom = l.y - l.h * 1.1; if (bottom - top > 60) figs.push({ x: vp.width * .1, y: top, w: vp.width * .8, h: bottom - top, vector: true });
      }
      try {
        const K = 2, v = pg.getViewport({ scale: K }), cv = document.createElement('canvas'); cv.width = v.width; cv.height = v.height; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
        await pg.render({ canvasContext: cx, viewport: v }).promise;
        for (const f of figs) { const o = document.createElement('canvas'); o.width = Math.max(1, f.w * K); o.height = Math.max(1, f.h * K); const ox = o.getContext('2d'); ox.drawImage(cv, -f.x * K, -f.y * K); if (f.vector) { const q = ox.getImageData(0, 0, o.width, o.height).data; let ink = 0; for (let i = 0; i < q.length; i += 16) if (q[i] < 200) ink++; if (ink < q.length / 16 * .004) { f.drop = 1; continue; } } f.url = await new Promise(ok => o.toBlob(b => ok(b ? URL.createObjectURL(b) : null))); }
        for (let i = figs.length - 1; i >= 0; i--) if (figs[i].drop) figs.splice(i, 1);
      } catch (e) { console.warn(e); }
    }
    for (let n = 1; n <= d.numPages; n++) {
      const pg = await d.getPage(n), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent();
      let items = tc.items.filter(t => t.str !== undefined && (t.str || t.hasEOL)).map(t => ({ s: t.str, x: t.transform[4], y: vp.height - t.transform[5], w: t.width, h: Math.hypot(t.transform[2], t.transform[3]) || t.height, eol: t.hasEOL }));
      const OPS = pdfjsLib.OPS, figs = [];
      try {
        const ol = await pg.getOperatorList(); let m = [1, 0, 0, 1, 0, 0]; const st = [];
        ol.fnArray.forEach((f, i) => {
          const a = ol.argsArray[i];
          if (f === OPS.save) st.push(m); else if (f === OPS.restore) m = st.pop() || m;
          else if (f === OPS.transform) m = pdfjsLib.Util.transform(m, a);
          else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject || f === OPS.paintJpegXObject) {
            const w = Math.hypot(m[0], m[1]), h = Math.hypot(m[2], m[3]);
            if (w > 90 && h > 60) figs.push({ y: vp.height - Math.max(m[5], m[5] + m[3]), x: m[4], w, h, pw: a[1], ph: a[2] });
          }
        });
      } catch { }
      const mid = vp.width / 2;
      const blanks = items.reduce((n, t) => n + (t.s.match(/\s/g) || []).length, 0), chars = items.reduce((n, t) => n + t.s.length, 0) || 1;
      const need = blanks / chars > .06 ? .7 : .22;   // 빈칸 글자가 들어 있는 PDF면 간격만 보고 띄우지 않는다
      const lines = part => {
        const ls = [];
        const hs = part.filter(t => t.s.trim()).map(t => t.h).sort((p, q) => p - q), med = hs[hs.length >> 1] || 10, sup = [];
        for (const t of part) {
          if (!t.s) continue; let l = null;
          if (t.h < (hs.at(-1) || med) * .8 && /^\s*\d{1,3}\s*\)?\s*$/.test(t.s)) { sup.push(t); continue; }
          for (let k = ls.length - 1; k >= 0 && k > ls.length - 40; k--) if (Math.abs(ls[k].y - t.y) < Math.max(3, Math.max(ls[k].h, t.h) * .42)) { l = ls[k]; break; }
          if (!l) { if (!t.s.trim()) continue; ls.push(l = { y: t.y, h: t.h, it: [] }); }
          l.it.push(t); if (t.s.trim() && t.h > l.h) { l.h = t.h; l.y = t.y; }
        }
        for (const t of sup) { // 위로 올라간 작은 숫자는 주석 번호. 바로 옆 글자와 크기를 견준다
          let best = null, own = null; for (const l of ls) { const dy = l.y - t.y, x0 = Math.min(...l.it.map(q => q.x)), x1 = Math.max(...l.it.map(q => q.x + q.w)); if (Math.abs(dy) < Math.max(3, Math.max(l.h, t.h) * .42) && t.h > l.h * .8 && (!own || Math.abs(dy) < Math.abs(own.y - t.y))) own = l; if (dy > -2 && dy < l.h * .95 && t.x > x0 - 14 && t.x < x1 + 12 && t.h <= l.h * .8 && (!best || dy < best.y - t.y)) best = l; }
          if (own && !(best && best.y - t.y > best.h * .12 && Math.abs(own.y - t.y) > 1)) own.it.push(t); else if (best) { const x0 = Math.min(...best.it.filter(q => q.s.trim()).map(q => q.x)); best.it.push(best.y - t.y > best.h * .12 && (t.x > x0 || best.h > med * .95) ? { ...t, sup: 1 } : t); } else ls.push({ y: t.y, h: t.h, it: [t] });
        }
        for (const l of ls) {
          { const w = {}; for (const t of l.it) if (t.s.trim()) { const k = Math.round(t.h * 2) / 2; w[k] = (w[k] || 0) + t.s.trim().length; } l.hm = +(Object.entries(w).sort((p, q) => q[1] - p[1])[0]?.[0] || l.h); } // 가장 많은 글자의 크기
          l.it.sort((p, q) => p.x - q.x); l.s = ''; l.x2 = null;
          for (const t of l.it) {
            if (l.x2 !== null && t.s.trim()) { const gap = t.x - l.x2; if (gap > l.h * 1.4) l.s = l.s.trimEnd() + '\t'; else if (gap > l.h * need && !/\s$/.test(l.s) && !/^\s/.test(t.s)) l.s += ' '; }
            if (l.x2 === null && !t.s.trim()) continue;
            l.s += t.sup ? '\uE000' + t.s.match(/\d+/)[0] + '\uE001' : t.s; if (l.x === undefined) l.x = t.x; if (t.s.trim()) l.x2 = Math.max(l.x2 ?? 0, t.x + t.w);
          }
        }
        return ls.sort((p, q) => p.y - q.y);
      };
      // 2단 편집인지: 가운데가 비어 있는 줄과 가운데를 지나는 줄을 센다
      let split = 0, through = 0;
      for (const l of lines(items)) {
        const it = l.it.filter(t => t.s.trim()), L = it.filter(t => t.x + t.w <= mid + 4), R = it.filter(t => t.x >= mid - 4), txt = q => q.map(t => t.s).join('').length;
        if (L.length + R.length < it.length) { through++; continue; }
        if (!L.length || !R.length) continue;
        const gap = Math.min(...R.map(t => t.x)) - Math.max(...L.map(t => t.x + t.w)); if (gap > l.h * .9 && txt(L) > 12 && txt(R) > 12) split++; else through++;
      }
      if (figs.length || /(^|\n)\s*[<〈＜\[［【]?\s*(그림|Figure|Fig\.)\s*\d/.test(lines(items).map(l => l.s).join('\n'))) await crop(pg, vp, figs, lines(items));
      raw.push({ items, figs, H: vp.height, W: vp.width, mid, lines, two: split > 8 && split > through * 2 }); onProgress?.(n / d.numPages);
    }
    const twoDoc = raw.filter(r => r.two).length > raw.length * .4;
    for (const r of raw) {
      const { items, mid, lines } = r;
      const ls = twoDoc && r.two ? [...lines(items.filter(t => t.x < mid - 4)), ...lines(items.filter(t => t.x >= mid - 4)).map(l => ({ ...l, col: 1 }))] : lines(items);
      pages.push({ ls, figs: r.figs, H: r.H, W: r.W });
    }
    if (!pages.some(p => p.ls.length)) throw new Error('글자가 없는 PDF입니다. 종이를 스캔한 파일로 보입니다. 글자를 선택할 수 있는 PDF나 한글 원본을 올려 주세요.');
    // 머리말과 쪽 번호 빼기
    const key = s => s.replace(/\d+/g, '#').replace(/\s/g, ''), cnt = {};
    for (const p of pages) for (const l of p.ls) if (l.y < p.H * .09 || l.y > p.H * .92) cnt[key(l.s)] = (cnt[key(l.s)] || 0) + 1;
    doc.running = [...new Set(pages.flatMap(p => p.ls.filter(l => l.y < p.H * .09 && /[가-힣A-Za-z]{4}/.test(l.s) && cnt[key(l.s)] >= Math.max(2, pages.length * .3)).map(l => l.s.replace(/[\uE000\uE001\t]/g, ' ').trim())))];
    for (const p of pages) p.ls = p.ls.filter(l => !((l.y < p.H * .09 || l.y > p.H * .92) && (/^[-–\s]*\d+[-–\s]*$/.test(l.s) || cnt[key(l.s)] >= Math.max(2, pages.length * .3))));
    const all = pages.flatMap(p => p.ls), ends = all.filter(l => /\s$/.test(l.s)).length;
    const trust = ends > all.length * .15;
    const hs = all.filter(l => l.s.length > 20).map(l => l.hm).sort((a, b) => a - b), body = hs[hs.length >> 1] || 10;
    const figures = (s, n) => (s.match(/\d[\d.,]*\*{0,3}(?=\s|$)/g) || []).length >= n && s.length < 110 && !/다\.\s*$/.test(s) && (s.match(/[가-힣]/g) || []).length < s.replace(/\s/g, '').length * .45; // 숫자가 늘어선 줄. 숫자가 많은 문장은 빼고 본다
    let cur = null, last = null;
    const unmark = b => { const soft = new Set(b.soft); let o = '', m, re = /\uE000(\d+)\uE001/g, p = 0; const S = []; b.marks = []; const copy = (a, z) => { for (let i = a; i < z; i++) { if (soft.has(i)) S.push(o.length); o += b.text[i]; } }; while (m = re.exec(b.text)) { copy(p, m.index); b.marks.push({ at: o.length, num: +m[1], type: '각주' }); p = m.index + m[0].length; } copy(p, b.text.length); b.text = o; b.soft = S; };
    const glue = (t, l) => { if (/[a-z]-$/.test(t.text) && /^[a-z]/.test(l)) t.text = t.text.slice(0, -1); else if (!/\s$/.test(t.text)) { const cjk = /[가-힣]$/.test(t.text.replace(/\uE000\d+\uE001$/, '')) && /^[가-힣]/.test(l); if (!cjk) t.text += ' '; else if (!trust) { t.soft.push(t.text.length); t.text += ' '; } } t.text += l; };
    // 쪽 바닥의 작은 글씨 가운데 번호로 시작하는 줄부터 끝까지를 각주로 본다
    const foot = [];
    pages.forEach((p, n) => { for (const c of [0, 1]) {
      const L = p.ls.filter(l => (l.col | 0) === c); let f = -1;
      for (let k = L.length - 1; k >= 0 && L[k].hm < body * .95 && L[k].y > p.H * .4; k--) if (/^\s*\d{1,3}\s*\)|^\s*\d{1,3}\s+[가-힣A-Z]/.test(L[k].s)) f = k;
      if (f < 0) continue; let N = null;
      for (const l of L.slice(f)) { const m = l.s.match(/^\s*(\d{1,3})\s*\)?\s*(.*)$/s), prev = foot.at(-1); if (m && (!N || +m[1] === N.num + 1)) foot.push(N = { b: B.buf(), num: +m[1], page: n + 1 }), N.b.text = m[2]; else if (N || prev) glue((N || prev).b, l.s.trimStart()); }
      const cut = new Set(L.slice(f)); p.ls = p.ls.filter(l => !cut.has(l));
    } });
    const flush = () => { if (cur) { B.page = cur.page; cur.b.text = cur.b.text.replace(/\s+$/, ''); unmark(cur.b); B.add('p', cur.b, { big: cur.h > body * 1.15 }); cur = null; } };
    const CAP = /^\s*[<〈＜\[［【]?\s*(표|그림|Table|Figure|Fig\.)\s*[\dA-Z]/, HEAD = /^\s*([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+\.|제\s*\d+\s*[장절]|[1-9]\d?(\.[1-9]\d?)*\.?\s+(?!(년|월|일|개|명|배|건|회|차|면|쪽|편|종|점|단계|이고|이며|이다|에서|으로|로|보다|수준)(\s|[가-힣]|$))[가-힣A-Z]|[가나다라마바사]\.\s|참고문헌|References|Abstract|국문\s*초록)/;
    pages.forEach((p, n) => {
      const xs = p.ls.map(l => l.x).sort((a, b) => a - b), colL = [xs[Math.floor(xs.length * .15)] || 0, Math.min(...p.ls.filter(l => l.col).map(l => l.x), 1e9)];
      const x2 = [Math.max(0, ...p.ls.filter(l => !l.col).map(l => l.x2)), Math.max(0, ...p.ls.filter(l => l.col).map(l => l.x2))];
      const figs = [...p.figs];
      const figAt = y => { while (figs.length && figs[0].y < y) { flush(); const f = figs.shift(); B.page = n + 1; B.add('fig', { text: '' }, { img: { hash: null, url: f.url, vector: f.vector, wIn: f.w / 72, hIn: f.h / 72, pw: +f.pw || 0, ph: +f.ph || 0 } }); } };
      figs.sort((a, b) => a.y - b.y);
      p.ls.forEach((l, k) => {
        figAt(l.y);
        const c = l.col ? 1 : 0, tabby = l.s.includes('\t') || figures(l.s, 4);
        const indent = l.x - colL[c] > body * .7, short = last && last.x2 < x2[last.col ? 1 : 0] - body * 3;
        const gap = last && last.pg === n && (last.col | 0) === c ? l.y - last.y > Math.max(last.h, l.h) * 2.3 : false;
        const nth = +(l.s.match(/^\s*(\d{1,3})\)\s*\S/)?.[1] || 0), isNew = !cur || nth && nth === cur.nth + 1 || tabby || cur.tabby || CAP.test(l.s) || HEAD.test(l.s) || short || gap || Math.abs(l.h - last.h) > 1.5 || indent && !(last && last.x - colL[last.col ? 1 : 0] > body * .7 && l.x === last.x);
        if (isNew) flush();
        if (!cur) cur = { b: B.buf(), page: n + 1, h: l.h, tabby, nth };
        else { glue(cur.b, l.s); last = { ...l, pg: n }; return; }
        cur.b.text += l.s; last = { ...l, pg: n };
      });
      figAt(1e9);
    });
    flush();
    // 숫자가 탭으로 나뉜 줄이 이어지면 표로 묶는다
    const out = [], bl = doc.blocks;
    for (let i = 0; i < bl.length;) {
      const row = k => bl[k]?.kind === 'p' && (bl[k].text.includes('\t') || figures(bl[k].text, 3)), lone = k => bl[k]?.kind === 'p' && /^\s*[(\-]{0,2}\d[\d.,]*\)?\*{0,3}\s*$/.test(bl[k].text); // 값이 하나뿐인 줄도 표 가운데 있으면 표의 줄이다
      let j = i; while (j < bl.length && (row(j) || lone(j) && (j > i || row(j + 1))) && bl[j].page === bl[i].page) j++;
      if (j - i >= 2) {
        const T = tableBuf(bl.slice(i, j).map(x => x.text.split('\t').map(t => ({ paras: [{ text: t.trim(), segs: [] }] }))));
        out.push({ ...bl[i], kind: 'table', text: T.b.text, cells: T.cells, nr: T.nr, nc: T.nc, soft: [] }); i = j;
      } else out.push(bl[i++]);
    }
    doc.blocks = out.map((x, i) => ({ ...x, i }));
    for (const f of foot) { unmark(f.b); f.b.text = f.b.text.trimEnd(); if (f.b.text) doc.blocks.push({ i: doc.blocks.length, kind: 'fn', ...f.b, page: f.page, num: f.num, fn: '각주 ' + f.num, sub: 0 }); }
    if (!trust) doc.warn.push('이 PDF는 줄 끝 띄어쓰기 정보가 없어 줄이 바뀌는 자리의 띄어쓰기는 검사하지 않습니다.');
    doc.warn.push('PDF는 표의 칸 구조가 남아 있지 않아 표 검사가 한글이나 워드 파일보다 거칩니다.');
    return classify(doc);
  }

  function txt(str, name) {
    const B = new Builder(name, 'txt');
    for (const l of str.replace(/\r/g, '').split('\n')) B.add('p', { text: l.replace(/\s+$/, '') });
    return classify(B.doc);
  }

  /* ───────── 문단 성격 나누기 ───────── */
  const CAP = /^(\s*)([<〈＜\[［【(]?)(\s*)(표|그림|도표|Table|TABLE|Figure|FIGURE|Fig\.?)(\s*)((?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩA-Z][-–.]?)?\d+(?:[-–.]\d+)*)(\s*)([>〉＞\]］】)]?)([.:]?)(\s*)(.*)$/s;
  function caption(t) {
    if (t.length > 220) return null;
    const m = t.match(CAP); if (!m) return null;
    const rest = m[11];
    if (!m[7] && !m[8] && !m[9] && !m[10] && rest) return null;                       // 표 1은, 표 1에서
    if (/^(은|는|이|가|을|를|에|에서|에는|의|과|와|및|로|으로|부터|처럼|에서는|shows|reports|presents|provides|summarizes)(\s|$)/.test(rest)) return null;
    if (/(다|요)\.\s*$/.test(rest) && rest.length > 40) return null;
    return { type: /^(그림|Fig|FIG)/.test(m[4]) ? '그림' : '표', num: m[6], open: m[2], word: m[4], gap: m[5], close: m[8], dot: m[9], title: rest.trim(), end: t.length - rest.length };
  }
  const TOC = /^(.{2,120}?)\s*(?:\t+|[.·‥…⋯∙]{3,}|(?:[.·]\s){3,})[\s.·‥…⋯∙]*(\d{1,3}|[ivxlⅰ-ⅹ]{1,5})\s*$/s;
  const NAMED = /^\s*(?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ\dIVX]+\.?\s*)?(국문\s*초록|초\s*록|요\s*약|국문\s*요약|논문\s*요약|영문\s*초록|abstract|참\s*고\s*문\s*헌|references|부\s*록|appendix|목\s*차|서\s*론|결\s*론|감사의\s*글)\s*[:.]?\s*$/i;
  const HNUM = /^\s*(제\s*\d+\s*[장절]|[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+\s*\.?|[IVX]+\.|\d+(?:[.-]\d+)*\s*\.|\d+(?:\.\d+)+|\d+\)|\(\d+\)|[가나다라마바사아자차카타파하]\s*[.)]|\([가나다라마바사아]\)|[①-⑮])(?:\s+(?=\S)|(?=[^\s\d.,%]))/;
  /* 손으로 단 주석: 본문의 위첨자 숫자나 '낱말1)'을 번호로 읽고, '1) 내용'으로 시작하는 문단을 그 주석의 글로 잇는다 */
  function linkNotes(doc) {
    const B = doc.blocks, heads = new Map();
    for (const b of B) if (['p', 'note', 'h', 'ref'].includes(b.kind) && !b.head) { const m = b.text.match(/^\s*(?:주\s*)?(\d{1,3})\s*\)\s*(?=\S)/) || b.sup?.[0]?.[0] === 0 && b.text.match(/^(\d{1,3})\s*(?=\S)/); if (m) (heads.get(+m[1]) || heads.set(+m[1], []).get(+m[1])).push([b, m[0].length]); }
    const has = new Set(B.filter(b => b.kind === 'fn').map(b => b.fn)), used = new Set(), typed = [], maybe = [];
    for (const b of B) {
      if (!['p', 'h', 'cap', 'table', 'note'].includes(b.kind)) continue;
      const add = (at, e, num) => { if (num && !b.marks.some(m => m.at === at)) typed.push([b, { at, e, num, type: '주', typed: true }]); };
      for (const [s, e] of b.sup || []) { const m = b.text.slice(s, e).trim().match(/^(?:주\s*)?\(?(\d{1,3})\s*\)?$/); if (m && s > 0 && /[가-힣.,)”’"'\]』」]\s?$/.test(b.text.slice(0, s))) add(s, e, +m[1]); }
      if (b.kind === 'p') for (const m of b.text.matchAll(/[가-힣.,”’"』」](\d{1,3})\)/g)) { const at = m.index + 1, pre = b.text.slice(0, at); if ((pre.match(/\(/g) || []).length > (pre.match(/\)/g) || []).length) continue; if (heads.has(+m[1])) add(at, at + m[1].length + 1, +m[1]); else if (+m[1]) maybe.push([b, { at, e: at + m[1].length + 1, num: +m[1], type: '주', typed: true }]); }
    }
    const mk = [...typed.map(([b, m]) => [b, m]), ...(doc.type === 'pdf' ? B.flatMap(b => b.marks.map(m => [b, m])) : [])].sort((a, z) => a[0].i - z[0].i || a[1].at - z[1].at);
    if (typed.length && !typed.some(([b, m]) => heads.has(m.num))) { return; } // 짝이 되는 글이 하나도 없으면 주석이 아니다
    for (const [b, m] of typed) { b.marks.push(m); b.marks.sort((x, y) => x.at - y.at); }
    for (const [b, m] of mk) {
      if (has.has(m.type + ' ' + m.num)) continue;
      const c = (heads.get(m.num) || []).find(([q]) => !used.has(q) && q.i > b.i && !/^[ⅠⅡⅢⅣⅤ]/.test(q.text)); if (!c) continue;
      used.add(c[0]); Object.assign(c[0], { kind: 'fn', num: m.num, fn: m.type + ' ' + m.num, sub: 0, typed: c[1], cap: null });
    }
    if (doc.type === 'pdf') for (let k = 1; k < B.length - 1; k++) { const b = B[k], p = B[k - 1], q = B[k + 1]; if (['p', 'ref'].includes(b.kind) && p.kind === 'fn' && p.typed !== undefined && q.kind === 'fn' && q.num === p.num + 1 && !/[다음면조항]\.\s*$/.test(p.text)) Object.assign(b, { kind: 'fn', num: p.num, fn: p.fn, sub: 1, cap: null }); } // 줄이 바뀌며 끊긴 주석
    // 짝을 못 찾은 본문 번호와 주석 글: 앞뒤 흐름이 주석이면 주석으로 읽고, 어긋났다는 사실은 대조할 때 알린다
    if (used.size < 2 || doc.type === 'pdf') return;
    const noted = b => b.kind === 'fn' || b.marks.some(m => m.typed), lone = [];
    for (const [n, L] of heads) for (const [b, len] of L) if (!used.has(b) && b.kind !== 'fn' && !/^[ⅠⅡⅢⅣⅤ]/.test(b.text)) lone.push([b, len, n]);
    lone.sort((x, y) => x[0].i - y[0].i); const add2 = [], seq = [];
    for (const [b, len, n] of lone) { const p = B[b.i - 1], q = B[b.i + 1]; if (p && (p.kind === 'fn' || p.marks.some(m => m.typed) || maybe.some(([x]) => x === p)) || q?.kind === 'fn' && q.typed) { Object.assign(b, { kind: 'fn', num: n, fn: '주 ' + n, sub: 0, typed: len, cap: null }); add2.push(b); } }
    for (const b of B) for (const m of b.marks) if (m.typed) seq.push([b.i, m.at, m.num]);
    for (const [b, m] of maybe) {
      const lo = seq.filter(([i, at]) => i < b.i || i === b.i && at < m.at).at(-1)?.[2] ?? 0, hi = seq.find(([i, at]) => i > b.i || i === b.i && at > m.at)?.[2] ?? Infinity;
      if (b.kind !== 'fn' && (add2.length || m.num > lo && m.num < hi && m.num <= lo + 3) && !b.marks.some(x => x.at === m.at)) { b.marks.push(m); b.marks.sort((x, y) => x.at - y.at); }
    }
  }
  function classify(doc) {
    let inRef = false, sec = '', n = 0, prevTable = false, inToc = false;
    for (const b of doc.blocks) {
      if (b.head && !/[가-힣A-Za-z\dⅠ-Ⅹ①-⑳]/.test(b.head)) b.head = '';
      const t = ((b.head ? b.head + ' ' : '') + b.text).trim();
      if (b.i === 0 && b.kind === 'p' && t.length < 90 && !/다\.\s*$/.test(t) && !caption(b.text) && !NAMED.test(t)) { b.kind = 'h'; b.num = ''; b.level = 0; b.lang = /[가-힣]/.test(t) ? 'ko' : 'en'; b.sec = ''; b.nth = 0; continue; }
      b.lang = (t.match(/[A-Za-z]/g) || []).length > (t.match(/[가-힣]/g) || []).length * 1.5 ? 'en' : 'ko';
      if (b.kind === 'p') {
        const c = caption(b.text) || b.head && caption(t), tc = !inRef && t.length < 160 && (t.match(TOC) || inToc && t.match(/^(.{2,120}?\D)\s+(\d{1,3})\s*$/s)); if (/^\s*(목\s*차|차\s*례|(표|그림)\s*(목\s*차|차\s*례)|contents)\s*$/i.test(t)) inToc = true; else if (inToc && !tc) inToc = false;
        if (tc && !/다\.\s*$/.test(tc[1])) { b.kind = 'toc'; b.toc = { text: tc[1].trim(), page: tc[2] }; }
        else if (c) { b.kind = 'cap'; b.cap = c; if (b.head && !caption(b.text)) c.end = Math.max(0, c.end - b.head.length - 1); }
        else if (NAMED.test(t) || b.style && t.length < 90 || t.length < 60 && HNUM.test(t) && !/[다요]\.?\s*$|[,;:]\s*$/.test(t) && !inRef) {
          b.kind = 'h'; const m = t.match(HNUM); b.num = m ? m[1].replace(/\s/g, '') : ''; b.level = b.style || 0;
        }
        else if (/^\s*(주\s*[)):]|주\d\)|자료\s*[:)]|출처\s*[:)]|Notes?\s*[:.]|Source\s*[:.]|\*{1,3}\s*[,:p는은]|[*＊]{1,3}\s*,\s*[*＊])/i.test(t) && prevTable) b.kind = 'note';
        if (b.kind === 'h') {
          if (/참\s*고\s*문\s*헌|references/i.test(t)) inRef = true;
          else if (inRef && (NAMED.test(t) || b.style)) inRef = false;
        } else if (inRef && b.kind === 'p') b.kind = 'ref';
      }
      if (b.kind === 'h' && (!b.num || /장|절|[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩIVX]|^\d+(\.\d+)*\.?$/.test(b.num))) { sec = t.replace(/\s+/g, ' ').slice(0, 40); n = 0; }
      if (b.kind === 'p' || b.kind === 'ref') n++;
      b.sec = sec; b.nth = n;
      if (b.kind !== 'cap' || !prevTable) prevTable = b.kind === 'table' || prevTable && (b.kind === 'note' || b.text.length < 60 && b.kind !== 'h');
    }
    linkNotes(doc);
    return doc;
  }
  function where(doc, b) {
    const out = [];
    if (b.kind === 'fn') out.push(b.fn);
    else if (b.kind === 'toc') out.push('목차');
    else { if (b.sec) out.push(b.sec.length > 24 ? b.sec.slice(0, 23) + '…' : b.sec);
      out.push({ h: '제목', cap: '표, 그림 제목', table: '표 안', fig: '그림', note: '표 아래 주' }[b.kind] || (b.nth || 1) + '번째 ' + (b.kind === 'ref' ? '문헌' : '문단')); }
    if (doc.pageKnown && b.page) out.push((doc.pageApprox ? '약 ' : '') + b.page + '쪽');
    return out.join(', ');
  }
  const file = async (buf, name, on) => { const d = await open(buf, name, on && (p => on(p * .6))); return sigs(d, on && (p => on(.6 + p * .4))); };
  async function open(buf, name, onProgress) {
    const u = new Uint8Array(buf, 0, Math.min(8, buf.byteLength)), ext = name.split('.').pop().toLowerCase();
    if (u[0] === 0x50 && u[1] === 0x4B) {
      if (ext === 'docx') return docx(buf, name, onProgress);
      if (ext === 'hwpx') return hwpx(buf, name, onProgress);
      const z = await JSZip.loadAsync(buf); return z.file('word/document.xml') ? docx(buf, name, onProgress) : hwpx(buf, name, onProgress);
    }
    if (u[0] === 0xD0 && u[1] === 0xCF) { if (ext === 'doc') throw new Error('옛 워드 형식(.doc)입니다. 워드에서 .docx로 다시 저장해 주세요.'); return hwp(buf, name, onProgress); }
    if (u[0] === 0x25 && u[1] === 0x50) return pdf(buf, name, onProgress);
    if (ext === 'txt' || ext === 'md') { let s = new TextDecoder('utf-8').decode(buf); if (s.includes('\uFFFD')) s = new TextDecoder('euc-kr').decode(buf); return txt(s, name); }
    throw new Error('지원하지 않는 파일입니다. HWP, HWPX, DOCX, PDF, TXT를 올려 주세요.');
  }
  const full = b => (b.head ? b.head + ' ' : '') + b.text;
  /* 그림 눈대중: 여백을 잘라 64칸으로 줄인 밝기 표. 다시 저장하거나 크기를 바꿔도 거의 같게 나온다 */
  const seen = new Map(); // 원본과 수정본에 똑같이 든 그림은 한 번만 들여다본다
  async function sigs(doc, on) {
    const N = 64, todo = doc.blocks.filter(b => b.kind === 'fig' && b.img?.url && b.img.sig === undefined); let kept = 0, k = 0;
    for (const b of todo) {
      const g = b.img; on?.(k++ / todo.length); g.sig = null; const old = g.hash && seen.get(g.hash);
      if (old && (old.fine || kept >= 120)) { Object.assign(g, old); if (kept++ >= 120) delete g.fine; continue; }
      await rest(); try {
        const im = new Image(); im.src = g.url; await im.decode(); const k = Math.min(1, 1000 / Math.max(im.naturalWidth || 700, im.naturalHeight || 700)), w = Math.max(1, Math.round((im.naturalWidth || 700) * k)), h = Math.max(1, Math.round((im.naturalHeight || 400) * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
        const d = x.getImageData(0, 0, w, h).data, L = (i, j) => { const p = (j * w + i) * 4; return .3 * d[p] + .59 * d[p + 1] + .11 * d[p + 2]; }; let x0 = w, x1 = 0, y0 = h, y1 = 0;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (L(i, j) < 236) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
        if (x1 <= x0 || y1 <= y0) continue; const W = x1 - x0 + 1, H = y1 - y0 + 1, S = new Float32Array(N * N), n = new Float32Array(N * N);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = Math.min(N - 1, j * N / H | 0) * N + Math.min(N - 1, i * N / W | 0); S[q] += L(x0 + i, y0 + j); n[q]++; }
        for (let q = 0; q < N * N; q++) S[q] = n[q] ? S[q] / n[q] / 255 : 1; g.sig = S; g.ratio = W / H; g.box = [x0 / w, y0 / h, W / w, H / h];
        if (kept++ < 120) { const f = new Uint8Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) f[j * w + i] = L(i, j); g.fine = { w, h, d: f }; }
        if (g.hash) { if (seen.size > 240) seen.clear(); seen.set(g.hash, { sig: g.sig, ratio: g.ratio, box: g.box, fine: g.fine }); }
      } catch { }
    }
    return doc;
  }
  return { sigs, full, file, txt, classify, where, caption, tableBuf, HNUM };
})();
if (typeof module !== 'undefined') module.exports = Parse;
