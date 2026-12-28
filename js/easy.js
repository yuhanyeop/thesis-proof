/* 쉬운 화면: 파일 두 개를 넣고, 다른 곳을 하나씩 보고, 고칠 곳 목록을 저장한다 */
const Easy = (() => {
  let X, el, at = '', grp = '', busyK = '', msg = {}, last = null, opened = new Set(), toastT;
  const big = () => { try { return +(localStorage.getItem('proof.size') || 0); } catch { return 0; } };
  const one = () => { try { return localStorage.getItem('proof.view') !== 'all'; } catch { return true; } }; // 한 번에 한 곳씩 보기
  const e = s => X.esc(s), S = () => X.S, st = x => S().easy[x.k];
  const list = g => S().key ? S().key.list.filter(x => !g || x.grp === g) : [];
  const todo = g => list(g).filter(x => st(x) !== 'ok' && st(x) !== 'no').length;
  const NAME = Object.fromEntries(Key.GROUPS);

  const svg = (d, n = 24) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const DOC = '<path d="M6 3h8l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M14 3v5h5"/>', CHECK = '<path d="M5 12.5l4.5 4.5L19 7.5"/>';
  const ICON = { note: '<path d="M4 6h9M4 11h9M4 18h16"/><path d="M18 11V4l-2 1.4"/>', table: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M3.5 14.8h17M9.5 4.5v15"/>', title: '<path d="M5 5h14M12 5v14M9 19h6"/>', gone: '<path d="M4 6h16M4 18h16"/><path d="M4 12h4M16 12h4" /><path d="M10.5 10.5l3 3M13.5 10.5l-3 3"/>', fig: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 3.5 2.6L16 12l4.5 4"/>', abs: '<path d="M6 3.5h12v17H6z"/><path d="M9 8h6M9 11.5h6M9 15h3.5"/>', text: '<path d="M4 19L10 5l6 14M6.2 14h7.6"/><path d="M19 12v7"/>' };
  /* 첫 화면 그림: 원본과 수정본 두 장, 노란 줄 하나가 수정본에서 비어 있다 */
  const ART = (() => { const pg = (x, y, miss) => { let h = `<g transform="translate(${x} ${y})"><rect width="196" height="250" rx="10" fill="#fff"/><rect x="24" y="26" width="104" height="11" rx="3" fill="#14171f"/>`; [54, 70, 86, 102, 118].forEach((t, k) => { h += k === 3 ? miss ? `<rect x="22" y="${t - 4}" width="152" height="15" rx="4" fill="none" stroke="#ff5a4e" stroke-width="2" stroke-dasharray="5 4"/>` : `<rect x="20" y="${t - 4}" width="156" height="15" rx="3" fill="#ffe14d"/><rect x="24" y="${t}" width="148" height="7" rx="3" fill="#14171f"/>` : `<rect x="24" y="${t}" width="${k === 4 ? 90 : 148}" height="7" rx="3" fill="#c9cede"/>`; }); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const on = r === 2 && c === 1; h += `<rect x="${24 + c * 50}" y="${146 + r * 20}" width="48" height="18" fill="${on ? '#ffe14d' : r ? '#f1f3f9' : '#dde2f2'}"/><rect x="${34 + c * 50}" y="${152 + r * 20}" width="${on && miss ? 14 : 28}" height="6" rx="3" fill="${on ? '#14171f' : '#b3bacf'}"/>`; } return h + '</g>'; }; return `<svg class="art" viewBox="0 0 470 300" role="img" aria-label="원본에는 있는 줄이 수정본에서 빠진 그림">${pg(6, 6)}${pg(262, 40, 1)}<path d="M206 110C232 110 230 144 256 144" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/></svg>`; })();
  function start() {
    const box = (k, t, d) => { const f = S()[k], b = busyK === k, m = msg[k]; return `<label class="drop ${f ? 'has' : ''} ${m ? 'bad' : ''}" data-drop="${k}"><input type="file" data-file="${k}" accept=".hwp,.hwpx,.docx,.pdf,.txt"><span class="ic">${svg(f ? CHECK : DOC, 30)}</span><span class="w"><b>${t}</b><span class="d">${b ? '읽고 있습니다' + (msg.p ? ` ${Math.round(msg.p * 100)}%` : '') : f ? e(f.name) : d}</span>${m ? `<span class="m">${e(m)}</span>` : ''}</span><span class="pick">${f ? '바꾸기' : '파일 고르기'}</span></label>`; };
    el.innerHTML = `<div class="start"><div class="say"><h1>논문 교정실</h1><p class="big">원본과 달라진 곳을<br>찾아 드립니다</p>${ART}</div>
      <div class="put"><h2>파일 두 개를 넣어 주세요</h2><div class="drops">${box('A', '원본', '저자가 보낸 논문')}${box('B', '수정본', '편집을 마친 논문')}</div>
      ${busyK === 'go' ? '<p class="go" role="status">두 파일을 견주고 있습니다. 잠시만 기다려 주세요.</p>' : ''}
      <p class="note">한글(hwp, hwpx), 워드(docx), PDF를 쓸 수 있습니다. 논문은 이 컴퓨터 밖으로 나가지 않습니다. <a href="about.html">이용 안내</a></p>
      <div class="sub">${last ? `<button data-a="resume" class="pri">지난번에 보던 논문 이어서 보기</button>` : ''}<button data-a="demo">예시로 먼저 보기</button></div></div></div>`;
  }
  const seg = s => s.m === 'slot' ? `<span class="slot2">${e(s.t)}</span>` : s.m === 'hole' ? '<mark class="hole" aria-label="빠진 자리"></mark>' : s.m ? `<mark>${e(s.t)}</mark>` : e(s.t);
  function table(T) {
    let h = '<div class="tw"><table>', skip = false;
    for (const q of T.rows) {
      if (q.show === false) { if (!skip) h += `<tr class="gap"><td colspan="${T.nc}">줄 생략</td></tr>`; skip = true; continue; } skip = false; h += `<tr class="${q.m ? 'hot' : ''}">`; let c = 0;
      q.r.cells.forEach((x, k) => { while (c < x.c.c) { h += '<td></td>'; c++; } h += `<td${x.c.cs > 1 ? ` colspan="${+x.c.cs}"` : ''}>${q.on?.[k] ? `<mark class="${x.t.trim() ? '' : 'blank'}">${e(x.t) || '빈칸'}</mark>` : e(x.t)}</td>`; c = x.c.c + x.c.cs; }); while (c < T.nc) { h += '<td></td>'; c++; } h += '</tr>';
    }
    return h + '</table></div>' + (T.more ? '<p class="more">아래 줄은 줄였습니다.</p>' : '');
  }
  const pct = v => (v * 100).toFixed(2) + '%';
  function pic(s, name) { // 그림 위에 다른 자리를 네모로 표시한다
    const f = s.fig.img, sp = s.spots || []; if (!f?.url) return '<p class="empty2">화면에 띄울 수 없는 그림입니다. 한글에서 확인하세요.</p>';
    return `<div class="pic"><img src="${e(f.url)}" alt="${name} 그림"${s.shape ? ` style="aspect-ratio:${s.shape.toFixed(3)};width:${s.shape > 1 ? 100 : 60}%"` : ''}>${sp.map((q, i) => `<i style="left:${pct(q[0])};top:${pct(q[1])};width:${pct(q[2] - q[0])};height:${pct(q[3] - q[1])}">${sp.length > 1 ? `<b>${i + 1}</b>` : ''}</i>`).join('')}</div>`;
  }
  function zoom(x) { // 다른 자리를 원본과 수정본 나란히 크게
    const a = x.L?.spots, b = x.R?.spots, u = x.L?.fig?.img, v = x.R?.fig?.img; if (!a || !b || !u?.url || !v?.url) return '';
    const cut = (g, q, w, h) => { const r = (g.pw || 4) / (g.ph || 3), W = Math.min(1, w), H = Math.min(1, h), cx = Math.max(0, Math.min(1 - W, (q[0] + q[2]) / 2 - W / 2)), cy = Math.max(0, Math.min(1 - H, (q[1] + q[3]) / 2 - H / 2)); return `<span class="zm" style="aspect-ratio:${(W * r / H).toFixed(3)};background-image:url('${e(g.url)}');background-size:${pct(1 / W)} ${pct(1 / H)};background-position:${W < 1 ? pct(cx / (1 - W)) : 0} ${H < 1 ? pct(cy / (1 - H)) : 0}"></span>`; };
    return `<div class="zooms"><p class="nm">다른 자리를 크게 보기</p>${a.slice(0, 6).map((p, i) => { const q = b[i], r = (u.pw || 4) / (u.ph || 3), w = Math.max(.1, (p[2] - p[0]) * 1.8), h = Math.max(w * r / 3.2, (p[3] - p[1]) * 1.8); return `<div class="zr">${a.length > 1 ? `<b class="zn">${i + 1}</b>` : ''}<div><em>원본</em>${cut(u, p, w, h)}</div><div><em>수정본</em>${cut(v, q, w, h)}</div></div>`; }).join('')}${a.length > 6 ? `<p class="more">그 밖에 ${a.length - 6}군데가 더 있습니다.</p>` : ''}</div>`;
  }
  /* 주석 번호 대조표 */
  function nums(stat) {
    const R = stat.rows || []; if (!R.length) return ''; const bad = R.filter(r => r.bad), f = stat.fix, no = v => !v ? '없음' : v[0] === null ? `본문에 없음, 주석 ${v[1]}번` : v[1] === null ? `본문 ${v[0]}번, 주석 없음` : v[0] === v[1] ? `${v[0]}번` : `본문 ${v[0]}번, 주석 ${v[1]}번`;
    const T = L => `<div class="tw"><table class="nt"><thead><tr><th>원본</th><th>수정본</th><th>주석 내용</th></tr></thead><tbody>${L.map(r => `<tr><td>${no(r.a)}</td><td>${r.bad ? `<mark>${no(r.b)}</mark>` : no(r.b)}</td><td>${e(r.t)}</td></tr>`).join('')}</tbody></table></div>`;
    const say = !f ? '' : f.how === 'file' && f.edits.length ? `<p>이 파일의 주석 번호는 손으로 적은 숫자입니다. 원본 번호대로 바꾼 파일을 만들어 드립니다. 지금 파일은 그대로 두고 새 파일로 저장합니다.</p><button class="fix" data-a="renum">원본 번호로 고친 파일 저장</button>`
      : f.how === 'auto' ? `<p>번호를 고치는 법: 이 번호는 ${S().B.doc.type === 'docx' ? '워드가' : '한글이'} 저절로 매긴 것입니다. ${f.gone || R.some(r => !r.a) ? '빠진 주석을 다시 넣고 새로 들어간 주석을 지우면 번호가 저절로 맞습니다.' : S().B.doc.type === 'docx' ? "워드에서 주석의 '시작 번호'와 '번호 매기기'를 원본과 똑같이 맞추세요." : "한글에서 [쪽] 메뉴의 '새 번호로 시작'이 잘못 들어갔는지, 주석 모양의 '시작 번호'가 원본과 같은지 확인하세요."}</p>`
      : f.how === 'extra' ? '<p>새로 들어간 주석이 있어 번호를 대신 고칠 수 없습니다. 그 주석을 먼저 지우거나 남길지 정하세요.</p>' : f.how === 'hwp' ? "<p>한글에서 '다른 이름으로 저장하기'를 눌러 hwpx로 저장한 뒤 다시 넣으면, 원본 번호로 고친 파일을 만들어 드립니다.</p>" : '<p>위 표를 보고 한글이나 워드에서 번호를 고치세요.</p>';
    return `<section class="nums"><h3>${bad.length ? `번호가 다른 주석 ${bad.length}개` : '주석 번호는 모두 원본과 같습니다'}</h3>${bad.length ? T(bad.slice(0, 60)) + say : ''}<details><summary>주석 번호 ${R.length}개 모두 견주어 보기</summary>${T(R)}</details></section>`;
  }
  function side(x, k) {
    const s = x[k], name = x.heads ? x.heads[k === 'L' ? 0 : 1] : k === 'L' ? '원본' : '수정본'; if (!s) return ''; const f = x.find?.[k === 'L' ? 'a' : 'b']; let h = '';
    if (s.empty) h = `<p class="empty2">${e(s.empty)}</p>`;
    else if (s.table) h = (s.name ? `<p class="nm">${e(s.name)}</p>` : '') + table(s.table);
    else if (s.fig) h = pic(s, name) + (s.name ? `<p class="nm">${e(s.name)}</p>` : '');
    else h = (s.anchor ? `<p class="anc">…${e(s.anchor.pre)}<sup>${s.anchor.num})</sup>${e(s.anchor.post)}</p>` : '') + `<p class="tx">${s.anchor ? `<b>${s.anchor.nn ?? s.anchor.num})</b> ` : ''}${s.segs.map(seg).join('')}</p>`;
    return `<div class="side"><p class="hd"><b>${name}</b><span>${e(s.where || '')}</span></p>${h}${f ? `<button class="copy" data-copy="${e(f)}">한글에서 찾을 말 복사</button>` : ''}</div>`;
  }
  function card(x) {
    const s = st(x), done = s === 'ok' || s === 'no', solo = one();
    if (done && !solo && !opened.has(x.k)) return `<article class="it done ${s}" data-k="${x.k}"><h3>${e(x.title)}</h3><span class="tag">${s === 'ok' ? '이상 없음' : '고칠 곳'}</span><button data-re="1">다시 보기</button></article>`;
    const wide = x.L?.table && x.R?.table && Math.max(x.L.table.nc, x.R.table.nc) > 5, ln = x.lines || [];
    return `<article class="it" data-k="${x.k}">${s === 'again' ? '<p class="again">지난번에 고치기로 한 곳입니다. 아직 그대로입니다.</p>' : ''}${solo && done ? `<p class="was">${s === 'ok' ? "'이상 없습니다'로" : "'고쳐야 합니다'로"} 표시한 곳입니다.</p>` : ''}<h3>${e(x.title)}</h3>${x.tip ? `<p class="tip">${e(x.tip)}</p>` : ''}
      ${ln.length ? `<ul class="ln">${ln.map(l => typeof l === 'string' ? `<li>${e(l)}</li>` : `<li><span>${e(l.at)}</span> <b>${e(l.from)}</b> → <mark>${e(l.to)}</mark>${e(l.why)}</li>`).join('')}${x.more ? `<li>그 밖에 ${x.more}군데가 더 있습니다.</li>` : ''}</ul>` : ''}
      <div class="sides ${wide || !x.L || !x.R ? 'one' : ''}">${side(x, 'L')}${side(x, 'R')}</div>${zoom(x)}
      <div class="act ${solo ? 'stay' : ''}"><button class="fix" data-v="no">고쳐야 합니다</button><button data-v="ok">이상 없습니다</button></div></article>`;
  }
  const J = (w, a, b) => { const c = w.at(-1).charCodeAt(0) - 0xAC00; return w + (c % 28 > 0 ? a : b); };
  function result() {
    const K = S().key, G = Key.GROUPS.map(g => g[0]); if (!grp) grp = G.find(g => todo(g)) || 'note';
    const L = list(grp), left = todo(grp), stat = K.stat[grp] || {}, all = list(), rest = todo(), fix = all.filter(x => st(x) === 'no').length;
    const pct = all.length ? Math.round((all.length - rest) / all.length * 100) : 100, same = S().cmp.map.size / Math.max(1, Math.min(S().A.doc.blocks.length, S().B.doc.blocks.length));
    const unit = grp === 'gone' ? '문단' : '', num = grp === 'text' ? '' : stat.a === stat.b ? `원본과 수정본 모두 ${unit} ${stat.a}개입니다.` : `원본에는 ${unit} ${stat.a}개, 수정본에는 ${stat.b}개 있습니다.`;
    const next = [...G.slice(G.indexOf(grp) + 1), ...G].find(g => g !== grp && todo(g));
    const head = !L.length ? `${J(NAME[grp], '은', '는')} 다른 곳이 없습니다.` : left ? `${left}곳을 확인해 주세요.` : `${J(NAME[grp], '은', '는')} 모두 확인했습니다.`;
    const solo = one(), cur = solo ? L.find(x => x.k === at) || L.find(x => !['ok', 'no'].includes(st(x))) : null, n = cur ? L.indexOf(cur) : -1; at = cur?.k || '';
    const bar = L.length ? `<div class="pos"><p>${cur ? `<b>${L.length}곳 가운데 ${n + 1}번째</b> ${n || rest < all.length ? '' : '원본과 수정본을 견주어 보고, 아래 단추 하나를 누르세요.'}` : solo ? '' : `<b>${L.length}곳을 모두 펼쳤습니다.</b>`}</p><button data-a="view">${solo ? '한꺼번에 보기' : '한 곳씩 보기'}</button></div>` : '';
    const steps = cur && L.length > 1 ? `<div class="steps"><button data-to="${n ? L[n - 1].k : ''}" ${n ? '' : 'disabled'}>이전 곳</button><button data-to="${L[n + 1]?.k || ''}" ${L[n + 1] ? '' : 'disabled'}>다음 곳</button></div>` : '', fin = !cur && L.length && solo ? `<div class="did"><ul>${L.map(x => `<li><span class="tag ${st(x)}">${st(x) === 'ok' ? '이상 없음' : '고칠 곳'}</span><b>${e(x.title)}</b><button data-to="${x.k}">다시 보기</button></li>`).join('')}</ul></div>` : '';
    el.innerHTML = `<div class="cols"><nav aria-label="검사 항목"><h1>논문 교정실</h1>${Key.GROUPS.map(([g, n]) => { const t = todo(g), c = list(g).length; return `<button data-g="${g}" ${g === grp ? 'aria-current="true"' : ''}>${svg(ICON[g])}<b>${n}</b><span class="${t ? 'c' : 'z'}">${t ? t + '곳' : c ? '확인 끝' : '이상 없음'}</span></button>`; }).join('')}
      <div class="save"><p>고칠 곳 <b>${fix}</b>건, 남은 것 <b>${rest}</b>건</p><div class="pb" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="확인한 정도"><i style="width:${pct}%"></i></div><button class="keep" data-a="save" ${all.length ? '' : 'disabled'}>고칠 곳 목록 저장</button><button class="lnk" data-a="detail">맞춤법과 전체 글 보기</button></div></nav>
    <div class="main"><header class="top"><p><span>원본</span>${e(S().A.name)}<br><span>수정본</span>${e(S().B.name)}</p><div><button data-a="size">글자 ${big() ? '보통으로' : '크게'}</button><button data-a="again">고친 수정본 다시 검사</button><button data-a="new">새 논문 넣기</button></div><input type="file" id="reB" accept=".hwp,.hwpx,.docx,.pdf,.txt" hidden></header>
    ${S().sample ? '<p class="warn ex">지어낸 예시입니다. 실제 논문이 아닙니다.</p>' : same < .25 ? '<p class="warn">두 파일이 서로 다른 논문처럼 보입니다. 파일을 잘못 고르지 않았는지 확인해 주세요.</p>' : ''}
    <section><h2>${NAME[grp]}</h2><p class="sum"><b>${head}</b> ${num}${grp === 'gone' && stat.chars ? ` 본문 글자 수는 원본 ${stat.chars[0].toLocaleString()}자, 수정본 ${stat.chars[1].toLocaleString()}자입니다.` : ''}${grp === 'fig' && stat.blind ? ` 자동으로 견줄 수 없는 그림이 ${stat.blind}개 있습니다.` : ''}</p>
      ${bar}${solo ? (cur ? card(cur) + steps : fin) : L.map(card).join('')}
      ${next && !(solo && cur) ? `<button class="next" data-g="${next}">다음: ${NAME[next]} ${todo(next)}곳 보기</button>` : !rest ? `<div class="fin"><h3>확인을 모두 마쳤습니다</h3><p>${fix ? `고칠 곳은 ${fix}건입니다. 목록을 저장해서 한글 파일을 고치세요. 고친 뒤 위쪽의 '고친 수정본 다시 검사'를 누르면 제대로 고쳤는지 확인해 드립니다.` : '고칠 곳이 없습니다.'}</p>${fix ? '<button class="fix" data-a="save">고칠 곳 목록 저장</button>' : ''}</div>` : ''}
      ${grp === 'note' ? nums(stat) : ''}
      ${stat.ok?.length ? `<details><summary>이상 없는 ${stat.ok.length}개 보기</summary><ul>${stat.ok.map(t => `<li>${e(t)}</li>`).join('')}</ul></details>` : ''}</section></div></div>`;
  }
  function render() { if (!el) return; document.documentElement.classList.toggle('bigger', !!big()); S().key && !busyK ? result() : start(); }
  function toast(t) { let q = document.getElementById('toast'); if (!q) { q = document.createElement('p'); q.id = 'toast'; q.setAttribute('role', 'status'); document.body.append(q); } q.textContent = t; q.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => q.className = '', 4500); }
  async function saveList() {
    const all = list(), n = [['고칠 곳', all.filter(x => st(x) === 'no')], ['아직 확인하지 않은 곳', all.filter(x => !['ok', 'no'].includes(st(x)))]]; if (!n[0][1].length && !n[1][1].length) return toast('고칠 곳이 없습니다.');
    try { await X.give(S().B.name.replace(/\.[^.]+$/, '') + '_고칠곳목록.docx', await Export.fixlist([S().A.name, S().B.name], n)); toast('저장했습니다. 한글이나 워드로 열 수 있습니다.'); } catch (x) { if (!x?.code) console.error(x); toast(x?.code === 'declined' ? '저장을 취소했습니다.' : '저장하지 못했습니다. 다시 눌러 주세요.'); }
  }
  async function files(k, L) { // 두 개를 한꺼번에 놓으면 이름을 보고 원본과 수정본을 가른다
    L = [...L]; if (L.length > 1) { const b = L.findIndex(f => /수정|교정|최종|편집|조판|재교|삼교|rev/i.test(f.name)), [p, q] = b === 0 ? [L[1], L[0]] : [L[0], L[1]]; await X.load('A', p); await X.load('B', q); } else if (L[0]) await X.load(k, L[0]);
  }
  const top = () => { const h = el.querySelector('.main h2'); if (h && (h.getBoundingClientRect().top < 0 || innerWidth <= 860)) h.scrollIntoView(); };
  async function renum(b) { // 손으로 적은 주석 번호를 원본 번호로 바꾼 새 파일
    const { doc, buf, name } = S().B, f = S().key.stat.note.fix, base = name.replace(/\.[^.]+$/, '') + '_번호고침'; if (!f || S().sample) return toast('예시에서는 쓸 수 없습니다. 실제 논문을 넣어 보세요.'); b.disabled = true;
    try { let r; if (doc.type === 'docx') { r = await Export.tracked(doc, buf, f.edits, []); await X.give(base + '.docx', r.blob); } else { r = await Export.hwpx(doc, buf, f.edits, base + '.hwpx'); if (window.claude) await X.give(base + '.zip', r.blob); else await X.give(base + '.hwpx', new Blob([r.inner])); }
      const miss = r.skip || r.skipped || 0; toast(`번호 ${r.done}개를 원본대로 바꿔 새 파일로 저장했습니다.${miss ? ` ${miss}개는 바꾸지 못했으니 직접 확인하세요.` : ''} 저장한 파일을 '고친 수정본 다시 검사'에 넣어 확인하세요.`); } catch (x) { if (!x?.code) console.error(x); toast(x?.code === 'declined' ? '저장을 취소했습니다.' : '저장하지 못했습니다. 다시 눌러 주세요.'); } b.disabled = false;
  }
  function init(x) {
    X = x; el = X.$('easy'); x.last().then(n => { last = n; if (!S().key) render(); }); render();
    el.onclick = async ev => {
      const b = ev.target.closest('button'); if (!b) return; const a = b.dataset.a, it = b.closest('.it');
      if (b.dataset.g) { grp = b.dataset.g; at = ''; opened.clear(); render(); scrollTo(0, 0); }
      else if (a === 'demo') { grp = ''; X.demo(); scrollTo(0, 0); } else if (a === 'resume') { grp = ''; await X.resume(); scrollTo(0, 0); }
      else if (a === 'new') { if (S().sample || b.dataset.sure) { grp = ''; last = null; msg = {}; X.wipe(); } else { b.dataset.sure = 1; b.textContent = '한 번 더 누르면 지웁니다'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = '새 논문 넣기'; } }, 4000); } }
      else if (b.dataset.to) { at = b.dataset.to; render(); top(); }
      else if (a === 'view') { try { localStorage.setItem('proof.view', one() ? 'all' : 'one'); } catch { } at = ''; render(); }
      else if (a === 'renum') renum(b);
      else if (a === 'size') { try { localStorage.setItem('proof.size', big() ? 0 : 1); } catch { } render(); }
      else if (a === 'again') { if (S().sample) return toast('예시에서는 쓸 수 없습니다. 실제 논문을 넣어 보세요.'); document.getElementById('reB').click(); }
      else if (a === 'save') saveList(); else if (a === 'detail') { document.body.classList.add('detail'); X.all(); scrollTo(0, 0); }
      else if (b.dataset.copy) { try { await navigator.clipboard.writeText(b.dataset.copy); toast('복사했습니다. 한글에서 Ctrl+F를 누르고 붙여 넣으세요.'); } catch { toast(`한글에서 이 말을 찾으세요: ${b.dataset.copy}`); } }
      else if (b.dataset.re) { opened.add(it.dataset.k); render(); } 
      else if (b.dataset.v && one()) { // 답하면 다음 곳으로 저절로 넘어간다
        const L = list(grp), n = L.findIndex(x => x.k === it.dataset.k), un = x => !['ok', 'no'].includes(st(x)); S().easy[it.dataset.k] = b.dataset.v; X.save(); at = ([...L.slice(n + 1), ...L].find(un) || {}).k || ''; render(); top(); el.querySelector('.it .act button, .next, .fin button')?.focus({ preventScroll: true }); }
      else if (b.dataset.v) { const y = it.getBoundingClientRect().top; S().easy[it.dataset.k] = b.dataset.v; opened.delete(it.dataset.k); X.save(); const k = it.dataset.k; render(); const n = el.querySelector(`[data-k="${k}"]`); scrollBy(0, n.getBoundingClientRect().top - Math.min(y, 90)); el.querySelector('.it:not(.done) .act button')?.focus({ preventScroll: true }); }
    };
    el.onchange = async ev => { const i = ev.target; if (i.dataset.file) files(i.dataset.file, i.files); else if (i.id === 'reB' && i.files[0]) { const f = i.files[0], E = S().easy; for (const k in E) if (E[k] === 'no') E[k] = 'again'; grp = ''; at = ''; await X.load('B', f); scrollTo(0, 0); } };
    el.ondragover = ev => { ev.preventDefault(); el.querySelectorAll('.drop').forEach(d => d.classList.toggle('over', d === ev.target.closest('.drop'))); };
    el.ondragleave = () => el.querySelectorAll('.drop').forEach(d => d.classList.remove('over'));
    el.ondrop = ev => { ev.preventDefault(); const d = ev.target.closest('[data-drop]'); if (!S().key && ev.dataTransfer.files.length) files(d ? d.dataset.drop : S().A ? 'B' : 'A', ev.dataTransfer.files); };
    X.$('btnEasy').onclick = () => { document.body.classList.remove('detail'); render(); scrollTo(0, 0); };
  }
  return { init, render: () => { busyK = ''; render(); }, busy(k, name, p) { busyK = k || 'go'; if (k) msg = { p }; else msg = {}; if (el) start(); }, fail(k, name, t) { busyK = ''; msg = { [k]: `${name}: ${t}` }; if (S().key) { render(); toast(t); } else start(); } };
})();
