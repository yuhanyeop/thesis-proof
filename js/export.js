/* 내보내기: 변경추적 워드, 교정 대장, CSV, 고친 HWPX */
const Export = (() => {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', WHO = '논문 교정실';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  const now = () => new Date().toISOString().slice(0, 19) + 'Z';
  const FONT = '<w:rFonts w:ascii="Batang" w:hAnsi="Batang" w:eastAsia="바탕"/>';
  const runs = (t, rp = '') => t.split(/(\t|\n)/).filter(Boolean).map(x => `<w:r><w:rPr>${rp}</w:rPr>${x === '\t' ? '<w:tab/>' : x === '\n' ? '<w:br/>' : `<w:t xml:space="preserve">${esc(x)}</w:t>`}</w:r>`).join('');
  const P = (t, { pp = '', rp = '' } = {}) => `<w:p><w:pPr>${pp}</w:pPr>${runs(t, rp)}</w:p>`;
  const BORD = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="single" w:sz="4" w:color="999999"/>`).join('') + '</w:tblBorders>';

  async function wrap(body, landscape) {
    const z = new JSZip(), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    z.file('[Content_Types].xml', H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
    z.file('_rels/.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    z.file('word/_rels/document.xml.rels', H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    z.file('word/styles.xml', H + `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr>${FONT}<w:sz w:val="20"/><w:lang w:val="en-US" w:eastAsia="ko-KR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="320" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="H1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="26"/></w:rPr></w:style></w:styles>`);
    z.file('word/document.xml', H + `<w:document xmlns:w="${W}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:pgSz w:w="${landscape ? 16838 : 11906}" w:h="${landscape ? 11906 : 16838}"${landscape ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="1200" w:right="1100" w:bottom="1100" w:left="1100" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    return z;
  }
  /* 워드가 아닌 원고는 글만 옮긴 워드 문서를 새로 만든다. 블록 하나가 문단(또는 표) 하나가 된다 */
  function plain(doc) {
    let body = '';
    for (const b of doc.blocks) {
      if (b.kind === 'table') {
        body += `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${BORD}</w:tblPr>`;
        const open = {};
        for (let r = 0; r < b.nr; r++) {
          body += '<w:tr>'; const row = b.cells.filter(c => c.r === r); let c = 0;
          const cont = () => { while (open[c] && open[c].n > 0) { const o = open[c]; o.n--; body += `<w:tc><w:tcPr><w:gridSpan w:val="${o.cs}"/><w:vMerge/></w:tcPr><w:p/></w:tc>`; c += o.cs; } };
          for (const x of row) { cont(); if (x.rs > 1) open[c] = { n: x.rs - 1, cs: x.cs }; body += `<w:tc><w:tcPr><w:gridSpan w:val="${x.cs}"/>${x.rs > 1 ? '<w:vMerge w:val="restart"/>' : ''}</w:tcPr>${P(b.text.slice(x.s, x.e))}</w:tc>`; c += x.cs; }
          cont(); if (!row.length && c === 0) body += '<w:tc><w:p/></w:tc>'; body += '</w:tr>';
        }
        body += '</w:tbl>';
      } else if (b.kind === 'fig') body += P('[그림 자리]', { pp: '<w:jc w:val="center"/>', rp: '<w:color w:val="888888"/>' });
      else body += P(b.text, b.kind === 'h' ? { pp: '<w:pStyle w:val="H1"/>' } : b.kind === 'cap' ? { pp: '<w:jc w:val="center"/>', rp: '<w:b/>' } : b.kind === 'fn' || b.kind === 'note' ? { rp: '<w:sz w:val="17"/>' } : {});
    }
    return wrap(body);
  }

  /* edits: [{block,s,e,to,why,cat}]  comments: [{block,s,e,whole,text}] */
  async function tracked(doc, buf, edits, comments) {
    let src = buf; const own = doc.type !== 'docx';
    if (own) src = await (await plain(doc)).generateAsync({ type: 'arraybuffer' });
    const d = await Parse.file(src, 'x.docx');
    if (d.blocks.length !== doc.blocks.length) { if (d.blocks.length < doc.blocks.length) throw new Error('원고를 워드로 옮기는 중 문단 수가 맞지 않았습니다.'); }
    let id = 9000, cid = 0; const ns = n => d.parts['word/document.xml'].createElementNS(W, 'w:' + n);
    const set = (el, o) => { for (const k in o) el.setAttributeNS(W, 'w:' + k, o[k]); return el; };
    const comXml = d.zip.file('word/comments.xml') ? new DOMParser().parseFromString(await d.zip.file('word/comments.xml').async('string'), 'application/xml') : new DOMParser().parseFromString(`<w:comments xmlns:w="${W}"/>`, 'application/xml');
    for (const c of comXml.getElementsByTagNameNS(W, 'comment')) cid = Math.max(cid, +c.getAttributeNS(W, 'id') + 1);
    const jobs = new Map(); for (const [L, t] of [[edits, 'e'], [comments, 'c']]) for (const x of L) (jobs.get(x.block) || jobs.set(x.block, []).get(x.block)).push({ ...x, t });
    let done = 0, noted = 0; const skipped = [];
    const setT = (t, s) => { t.textContent = s; t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve'); };
    for (const [bi, L] of jobs) {
      const b = d.blocks[bi]; if (!b || !own && b.text !== doc.blocks[bi].text) { skipped.push(...L); continue; }
      const doc2 = d.parts[b.part || 'word/document.xml'];
      // 런 하나에 글자 조각 하나만 남도록 나눈다
      for (const g of b.segs) {
        const r = g.node.parentNode; if (r.localName !== 'r') continue; const pr = [...r.children].find(c => c.localName === 'rPr'), ch = [...r.children].filter(c => c !== pr); if (ch.length < 2) continue;
        for (const c of ch.slice(0, -1)) { const n = r.cloneNode(false); if (pr) n.appendChild(pr.cloneNode(true)); n.appendChild(c); r.parentNode.insertBefore(n, r); }
      }
      const segs = b.segs.map(g => ({ ...g }));
      const cut = pos => { // pos 앞에서 끊는다
        const k = segs.findIndex(g => g.s < pos && pos < g.s + g.n); if (k < 0) return; const g = segs[k], r = g.node.parentNode, r2 = r.cloneNode(true), t2 = [...r2.children].find(c => c.localName === 't'), s = g.node.textContent;
        setT(g.node, s.slice(0, pos - g.s)); setT(t2, s.slice(pos - g.s)); r.parentNode.insertBefore(r2, r.nextSibling); segs.splice(k + 1, 0, { node: t2, s: pos, n: g.s + g.n - pos }); g.n = pos - g.s;
      };
      const mark = (kind) => set(doc2.createElementNS(W, 'w:' + kind), { id: id++, author: WHO, date: now() });
      L.sort((a, z) => (z.whole ? -1 : z.s) - (a.whole ? -1 : a.s));
      for (const x of L) {
        if (x.t === 'e') {
          cut(x.s); cut(x.e); const hit = segs.filter(g => g.n && g.s >= x.s && g.s + g.n <= x.e); let at = null, model = null;
          for (const g of hit) { const r = g.node.parentNode; model ||= r; const del = mark('del'); r.parentNode.insertBefore(del, r); del.appendChild(r); const dt = doc2.createElementNS(W, 'w:delText'); setT(dt, g.node.textContent); r.replaceChild(dt, g.node); at = del; }
          if (x.to) {
            let before = null; if (!at) { const l = segs.filter(g => g.n && g.s + g.n === x.s).pop(), q = segs.find(g => g.n && g.s === x.s); if (l) { at = l.node.parentNode; model = at; } else if (q) { before = q.node.parentNode; model = before; } }
            const host = at || before; if (!host && !b.el) { skipped.push(x); continue; }
            const r = doc2.createElementNS(W, 'w:r'), pr = model && [...model.children].find(c => c.localName === 'rPr'); if (pr) r.appendChild(pr.cloneNode(true)); const t = doc2.createElementNS(W, 'w:t'); setT(t, x.to); r.appendChild(t);
            let box = host; while (box && (box.parentNode.localName === 'ins' || box.parentNode.localName === 'del')) box = box.parentNode;
            const ins = mark('ins'); ins.appendChild(r); if (!host) b.el.appendChild(ins); else box.parentNode.insertBefore(ins, at ? box.nextSibling : box);
          } else if (!hit.length) { skipped.push(x); continue; }
          done++;
        } else {
          if (b.kind === 'fn' || !b.el) { skipped.push(x); continue; }
          const c = cid++, A = set(doc2.createElementNS(W, 'w:commentRangeStart'), { id: c }), Z = set(doc2.createElementNS(W, 'w:commentRangeEnd'), { id: c }), r = doc2.createElementNS(W, 'w:r'); r.appendChild(set(doc2.createElementNS(W, 'w:commentReference'), { id: c }));
          let a, z; if (!x.whole && x.e > x.s) { cut(x.s); cut(x.e); const hit = segs.filter(g => g.n && g.s >= x.s && g.s + g.n <= x.e); a = hit[0]?.node.parentNode; z = hit.at(-1)?.node.parentNode; }
          if (a && z && z.parentNode) { a.parentNode.insertBefore(A, a); z.parentNode.insertBefore(Z, z.nextSibling); Z.parentNode.insertBefore(r, Z.nextSibling); }
          else { const pp = [...b.el.children].find(q => q.localName === 'pPr'); b.el.insertBefore(A, pp ? pp.nextSibling : b.el.firstChild); b.el.appendChild(Z); b.el.appendChild(r); }
          const e = set(comXml.createElementNS(W, 'w:comment'), { id: c, author: WHO, date: now(), initials: '교정' }), p = comXml.createElementNS(W, 'w:p'), rr = comXml.createElementNS(W, 'w:r'), t = comXml.createElementNS(W, 'w:t'); setT(t, x.text); rr.appendChild(t); p.appendChild(rr); e.appendChild(p); comXml.documentElement.appendChild(e); noted++;
        }
      }
    }
    const ser = x => { const s = new XMLSerializer().serializeToString(x); return s.startsWith('<?xml') ? s : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + s; };
    for (const p in d.parts) d.zip.file(p, ser(d.parts[p]));
    if (noted) {
      const had = !!d.zip.file('word/comments.xml'); d.zip.file('word/comments.xml', ser(comXml));
      if (!had) {
        let ct = await d.zip.file('[Content_Types].xml').async('string'); ct = ct.replace(/<\/Types>\s*$/, '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/></Types>'); d.zip.file('[Content_Types].xml', ct);
        const rp = 'word/_rels/document.xml.rels'; let rl = await d.zip.file(rp).async('string'); rl = rl.replace(/<\/Relationships>\s*$/, '<Relationship Id="rIdProof1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/></Relationships>'); d.zip.file(rp, rl);
      }
    }
    return { blob: await d.zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), done, noted, skipped: skipped.length };
  }

  /* rows: [{no, where, pre, from, to, post, cat, why, st}] */
  async function ledger(title, rows, asks) {
    const cell = (inner, w, fill) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:fill="${fill}"/>` : ''}</w:tcPr><w:p><w:pPr><w:spacing w:after="0" w:line="260" w:lineRule="auto"/></w:pPr>${inner}</w:p></w:tc>`;
    const tbl = (heads, ws, data) => `<w:tbl><w:tblPr><w:tblW w:w="${ws.reduce((a, b) => a + b)}" w:type="dxa"/>${BORD}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${heads.map((h, i) => cell(runs(h, '<w:b/><w:sz w:val="18"/>'), ws[i], 'EEEEEE')).join('')}</w:tr>${data.map(r => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c, i) => cell(c, ws[i])).join('')}</w:tr>`).join('')}</w:tbl>`;
    const s = '<w:sz w:val="18"/>', R = '<w:color w:val="C9211A"/>' + s;
    let body = P('교정 대장', { rp: '<w:b/><w:sz w:val="34"/>' }) + P(title);
    if (rows.length) body += P(`고친 곳 ${rows.length}건`, { pp: '<w:pStyle w:val="H1"/>' }) + tbl(['번호', '위치', '원문', '교정', '분류', '사유', '처리'], [650, 2200, 3700, 3700, 1150, 2300, 900], rows.map(r => [runs(String(r.no), s), runs(r.where, s), runs(r.pre, s) + runs(r.from, '<w:strike/>' + R) + runs(r.post, s), runs(r.pre, s) + runs(r.to, '<w:b/>' + R) + runs(r.post, s), runs(r.cat, s), runs(r.why, s), runs(r.st, s)]));
    if (asks.length) body += P(`저자 확인 사항 ${asks.length}건`, { pp: '<w:pStyle w:val="H1"/>' }) + tbl(['번호', '위치', '해당 부분', '확인할 내용', '저자 답변'], [650, 2500, 3700, 4750, 3000], asks.map(r => [runs(String(r.no), s), runs(r.where, s), runs(r.pre + r.from + r.post, s), runs(r.why, s), '']));
    return (await wrap(body, true)).generateAsync({ type: 'blob', compression: 'DEFLATE' });
  }
  function csv(rows, asks) {
    const q = s => '"' + String(s).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"';
    return '\uFEFF' + [['번호', '위치', '원문', '교정', '분류', '사유', '처리'], ...rows.map(r => [r.no, r.where, r.pre + r.from + r.post, r.pre + r.to + r.post, r.cat, r.why, r.st]), ...asks.map(r => [r.no, r.where, r.pre + r.from + r.post, '', r.cat, r.why, '저자 확인'])].map(r => r.map(q).join(',')).join('\r\n');
  }
  /* 한글(HWPX) 원고의 글자만 바꿔 다시 묶는다 */
  async function hwpx(doc, buf, edits, name) {
    const d = await Parse.file(buf, 'x.hwpx'); let done = 0, skip = 0;
    const by = new Map(); for (const x of edits) (by.get(x.block) || by.set(x.block, []).get(x.block)).push(x);
    for (const [bi, L] of by) {
      const b = d.blocks[bi]; if (!b || b.text !== doc.blocks[bi].text) { skip += L.length; continue; }
      for (const x of L.sort((a, z) => z.s - a.s)) {
        const hit = b.segs.filter(g => g.s < x.e && g.s + g.n > x.s), one = hit[0] || b.segs.filter(g => g.s + g.n === x.s).pop() || b.segs.find(g => g.s === x.s);
        if (!one || hit.reduce((n, g) => n + Math.min(x.e, g.s + g.n) - Math.max(x.s, g.s), 0) < x.e - x.s) { skip++; continue; } // 탭이나 고정폭 빈칸은 글자가 아니라 지울 수 없다
        const touch = hit.length ? hit : [one];
        for (const g of [...touch].reverse()) { const a = Math.max(0, x.s - g.s), z = Math.max(a, Math.min(g.n, x.e - g.s)); g.node.data = g.node.data.slice(0, a) + (g === touch[0] ? x.to : '') + g.node.data.slice(z); }
        for (const g of touch) { let p = g.node.parentNode; while (p && p.localName) { if (p.localName === 'p') for (const c of [...p.children]) if (c.localName === 'linesegarray') p.removeChild(c); p = p.parentNode; } }
        done++;
      }
    }
    for (const p in d.parts) { const s = new XMLSerializer().serializeToString(d.parts[p]); d.zip.file(p, s.startsWith('<?xml') ? s : '<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>' + s); }
    if (d.zip.file('mimetype')) d.zip.file('mimetype', await d.zip.file('mimetype').async('string'), { compression: 'STORE' });
    const inner = await d.zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }), out = new JSZip(); out.file(name, inner);
    return { blob: await out.generateAsync({ type: 'blob' }), inner, done, skip };
  }
  /* 고칠 곳 목록: 한글이나 워드로 열어 보며 고치는 표 */
  async function fixlist(names, groups) {
    const HL = '<w:shd w:val="clear" w:color="auto" w:fill="FFE36E"/><w:b/>', head = (t, sz) => P(t, { rp: `<w:b/><w:sz w:val="${sz}"/>` });
    const cell = (w, inner, shade) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${shade ? '<w:shd w:val="clear" w:color="auto" w:fill="EEEEEE"/>' : ''}</w:tcPr>${inner}</w:tc>`;
    const side = s => { if (!s) return '<w:p/>'; const at = s.where ? P(s.where, { rp: '<w:color w:val="666666"/><w:sz w:val="17"/>' }) : ''; if (s.empty) return at + P(s.empty, { rp: '<w:color w:val="666666"/>' });
      const a = s.anchor ? `<w:p>${runs('…' + s.anchor.pre)}${runs(String(s.anchor.num) + ')', '<w:b/><w:vertAlign w:val="superscript"/>')}${runs(s.anchor.post)}</w:p>` : '';
      const body = s.segs ? `<w:p>${s.segs.map(q => runs(q.m === 'slot' ? '【' + q.t + '】' : q.t, q.m && q.m !== 'hole' ? HL : '')).join('')}</w:p>` : P(s.name || (s.fig ? '[그림]' : ''), {}); return at + a + body; };
    const W5 = [760, 3500, 4800, 4800, 840]; let body = head('고칠 곳 목록', 34) + P(`원본: ${names[0]}`) + P(`수정본: ${names[1]}`) + P('노란 부분이 서로 다른 곳입니다.');
    for (const [title, list] of groups) {
      if (!list.length) continue; body += head(`${title} ${list.length}건`, 26) + `<w:tbl><w:tblPr><w:tblW w:w="14700" w:type="dxa"/>${BORD}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W5.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${['번호', '무엇이 다른가', '원본', '수정본', '고침'].map((t, i) => cell(W5[i], P(t, { rp: '<w:b/>' }), 1)).join('')}</w:tr>`;
      list.forEach((x, i) => { const ln = (x.lines || []).slice(0, 30).map(l => typeof l === 'string' ? P(l, { rp: '<w:sz w:val="18"/>' }) : P(`${l.at}: ${l.from} → ${l.to}${l.why}`, { rp: '<w:sz w:val="18"/>' })).join('') + (x.lines?.length > 30 || x.more ? P('나머지는 화면에서 확인하세요.', { rp: '<w:sz w:val="18"/>' }) : ''); body += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cell(W5[0], P(String(i + 1)))}${cell(W5[1], P(x.title, { rp: '<w:b/>' }) + (x.tip ? P(x.tip, { rp: '<w:sz w:val="18"/>' }) : '') + ln)}${cell(W5[2], side(x.L))}${cell(W5[3], side(x.R))}${cell(W5[4], P('□'))}</w:tr>`; }); body += '</w:tbl><w:p/>';
    }
    return (await wrap(body, true)).generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  return { fixlist, tracked, ledger, csv, hwpx };
})();
