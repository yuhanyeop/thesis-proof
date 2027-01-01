// gen2.js의 논문을 옛 한글 형식(.hwp, 5.0)으로 만든다. 기록의 차례와 크기는 한글이 저장한 파일을 따랐다
G2.hwp=async(D,w={})=>{
 const cat=L=>{const o=new Uint8Array(L.reduce((s,x)=>s+x.length,0));let p=0;for(const x of L){o.set(x,p);p+=x.length}return o};
 const B=n=>{const d=new Uint8Array(n),v=new DataView(d.buffer);return{d,u1:(p,x)=>(v.setUint8(p,x),0),u2:(p,x)=>v.setUint16(p,x,true),u4:(p,x)=>v.setUint32(p,x>>>0,true)}};
 const rec=(t,l,d)=>{const big=d.length>=4095,h=B(big?8:4);h.u4(0,t|l<<10|(big?4095:d.length)<<20);if(big)h.u4(4,d.length);return cat([h.d,d])};
 const u16=s=>{const o=B(s.length*2);for(let i=0;i<s.length;i++)o.u2(i*2,s.charCodeAt(i));return o.d},idb=s=>Uint8Array.from([...s].reverse().map(c=>c.charCodeAt(0)));
 const ctl=(code,id)=>{const o=B(16);o.u2(0,code);o.d.set(idb(id),2);o.u2(14,code);return o.d};
 const {L,o}=D,bn=w.bn||(k=>k),fn=w.fn||(k=>k),CODE={'tbl ':11,'gso ':11,'fn  ':17,atno:18,secd:2,cold:2,tcps:23,eqed:11,head:16};
 // 문단: 글과 개체가 섞인 조각들. 개체는 [이름, 머리 기록, 아래 기록을 만드는 함수]
 const para=(parts,l,{shape=0,style=0,last=0}={})=>{const tx=[],cs=[];let n=0;for(const q of parts)if(typeof q==='string'){tx.push(u16(q));n+=q.length}else{tx.push(ctl(CODE[q[0]],q[0]));n+=8;cs.push(q)}tx.push(Uint8Array.of(13,0));n++;
  const h=B(24);h.u4(0,(n|(last?0x80000000:0))>>>0);h.u4(4,cs.length?2048:0);h.u2(8,shape);h.d[10]=style;h.u2(12,1);h.u2(16,1);const g=B(36);g.u4(8,1000);g.u4(12,1000);
  return cat([rec(66,l,h.d),...(n>1?[rec(67,l+1,cat(tx))]:[]),rec(68,l+1,new Uint8Array(8)),rec(69,l+1,g.d),...cs.map(c=>cat([rec(71,l+1,cat([idb(c[0]),c[1]])),c[2]?c[2](l+2):new Uint8Array(0)]))])};
 const listH=(l,n,ex=new Uint8Array(0))=>{const h=B(8);h.u2(0,n);return rec(72,l,cat([h.d,ex]))};
 const atno=(n,ty)=>{const a=B(12);a.u4(0,ty);a.u2(4,n);return['atno',a.d]};
 const SEC=[['secd',(()=>{const s=B(43);s.u2(14,1);return s.d})()],['cold',Uint8Array.of(4,16,0,0,0,0,0,0,0,0,0,0)]];
 const oles=new Set(),out=[],bins=[],cf=CFB.utils.cfb_new();let no=0,end=[],first=1;const add=(parts,x)=>{out.push(para(first?[...SEC,...parts]:parts,0,x));first=0},flush=()=>{for(const q of end)add([q]);end=[]};
 const cnt=[0,0],pic=async(f,l)=>{const c=G2.chart(f,f.alt),u=new Uint8Array(await(await new Promise(k=>c.toBlob(k,'image/png'))).arrayBuffer());bins.push(u);const a=B(196),q=B(90);a.d.set(idb('$pic'),0);a.d.set(idb('$pic'),4);q.u2(71,bins.length);return l=>cat([rec(76,l,a.d),rec(85,l+1,q.d)])};
 const note=(k,n,l)=>cat([listH(l,1),para([atno(k,1),' '+n],l,{last:1})]),gso=(W,H)=>{const s=B(40);s.u4(12,W);s.u4(16,H);return s.d};
 // 한글 고유 기능: 캡션(번호는 한글이 매김), 수식, 글상자, 머리말, 글자 겹침, 묶은 그림, 차트
 const capRec=(c,l,side)=>{const e=B(14);e.u4(0,side);return cat([listH(l,1,e.d),para([c.pre,atno(c.n,c.ty),c.post],l,{last:1})])};
 const eq=s=>['eqed',new Uint8Array(40),l=>{const a=B(6+s.length*2+12);a.u2(4,s.length);a.d.set(u16(s),6);return rec(88,l,a.d)}],comp=s=>['tcps',(()=>{const a=B(2+s.length*2+44);a.u2(0,s.length);a.d.set(u16(s),2);return a.d})()];
 const mix=t=>t.split(/(\{(?:eq|c):[^}]*\})/).filter(Boolean).map(q=>{const m=q.match(/^\{(eq|c):(.*)\}$/);return m?(m[1]==='eq'?eq(m[2]):comp(m[2])):q});
 const tbl=(x,l0)=>{const g=[],cells=[];x.rows.forEach((r,i)=>{let j=0;for(const c of r){while(g[i]?.[j])j++;for(let a=0;a<(c.rs||1);a++)for(let d=0;d<(c.cs||1);d++)(g[i+a]=g[i+a]||[])[j+d]=1;cells.push([c,i,j])}});const W=x.rows[0].reduce((s,c)=>s+(c.cs||1),0);
  return['tbl ',new Uint8Array(40),l=>{const t=B(18+x.rows.length*2+4);t.u2(4,x.rows.length);t.u2(6,W);return cat([...(x.capin?[capRec(x.capin,l,2)]:[]),rec(77,l,t.d),...cells.map(([c,i,j])=>{const q=B(39);q.u2(0,j);q.u2(2,i);q.u2(4,c.cs||1);q.u2(6,c.rs||1);q.u4(8,5000);q.u4(12,1000);const P=c.t?mix(c.t):[];if(c.n)P.push(['fn  ',new Uint8Array(16),k=>note(c.n[0],c.n[1],k)]);if(c.sub)P.push(tbl(c.sub));return cat([listH(l,1,q.d),para(P,l,{last:1})])})])}]};
 for(const x of L){if(x.t==='참고문헌'&&end.length&&o.note==='hand'){add(['주석']);flush()}
  if(x.k==='t')add([tbl(x)]);
  else if(x.k==='g'){const F=[];for(const f of x.figs)F.push(await pic(f));add([['gso ',gso(40000,16674),l=>{const a=B(196);a.d.set(idb('$con'),0);a.d.set(idb('$con'),4);return cat([rec(76,l,a.d),...F.map(f=>f(l+1))])}]])}
  else if(x.k==='ole'){bins.push(x.data);const q=B(26);q.u2(0,1);q.u2(12,bins.length);q.ole=1;oles.add(bins.length);add([['gso ',gso(28800,16674),l=>{const a=B(196);a.d.set(idb('$ole'),0);return cat([rec(76,l,a.d),rec(84,l+1,q.d)])}]])}
  else if(x.k==='box')add([['gso ',gso(20000,5000),l=>{const a=B(196);a.d.set(idb('$rec'),0);a.d.set(idb('$rec'),4);return cat([rec(76,l,a.d),listH(l+1,x.ps.length),...x.ps.map((t,i)=>para(mix(t),l+1,{last:i===x.ps.length-1})),rec(79,l+1,new Uint8Array(33))])}]]);
  else if(x.k==='head')add([['head',new Uint8Array(8),l=>cat([listH(l,1),para([x.t],l,{last:1})])]]);
  else if(x.k==='f'){const f=await pic(x),W=Math.round(28800*(x.sx||1));add([['gso ',gso(W,16674),l=>cat([...(x.capin?[capRec(x.capin,l,3)]:[]),f(l)])]])}
  else{const parts=[];let s0=0;for(const [s,n] of x.n||[]){no++;const kb=x.bn??bn(no),kf=x.fn??fn(no);parts.push(x.t.slice(s0,s));if(o.note==='auto')parts.push(['fn  ',(()=>{const q=B(16);q.u4(0,kb);return q.d})(),l=>cat([listH(l,1),para([atno(kb,1),' '+n],l,{last:1})])]);else{parts[parts.length-1]+=`${kb})`;end.push(`${kf}) ${n}`)}s0=s}
   let t=x.t.slice(s0),x2={};
   // 번호가 순서에 맞는 제목은 한글이 매긴 번호로, 어긋난 것은 손으로 적은 번호로 둔다
   if(x.head&&o.h===0&&o.auto!==0&&t!=='참고문헌'){const m=t.match(/^([ⅠⅡⅢⅣⅤⅥ])\. (.*)$/),k=t.match(/^(\d)\. (.*)$/);if(m){const v='ⅠⅡⅢⅣⅤⅥ'.indexOf(m[1])+1;if(v===cnt[0]+1){cnt[0]=v;cnt[1]=0;t=m[2];x2={shape:1,style:1}}}else if(k&&+k[1]===cnt[1]+1){cnt[1]++;t=k[2];x2={shape:2,style:2}}}
   if(x.style){x2={style:x.style}}if(x.mix)parts.push(...mix(t));else parts.push(t);add(parts.filter(q=>q!==''),x2)}}
 if(end.length){if(o.note==='endhand')add(['<미주>']);flush()}
 const shp=(a,id)=>{const s=B(58);s.u4(0,a);s.u2(30,id);return rec(25,1,s.d)},sty=s=>{const n=B(2);n.u2(0,s.length);return rec(26,1,cat([n.d,u16(s),new Uint8Array(12)]))};
 const numb=cat([...['^1.','^2.','^3)','^4)','(^5)','(^6)','^7'].map((s,i)=>{const a=B(14);a.u4(0,(i?0:2)<<5);a.u2(12,s.length);return cat([a.d,u16(s)])}),new Uint8Array(2),...Array.from({length:7},()=>Uint8Array.of(1,0,0,0))]);
 const info=cat([rec(16,0,new Uint8Array(26)),rec(17,0,new Uint8Array(72)),...bins.map((_,i)=>{const O=oles.has(i+1),q=B(O?4:12);q.u2(0,O?2:1);q.u2(2,i+1);if(!O){q.u2(4,3);q.d.set(u16('png'),6)}return rec(18,1,q.d)}),rec(21,1,new Uint8Array(74)),rec(23,1,numb),shp(0,0),shp(1<<23,0),shp(1<<23|1<<25,0),sty('바탕글'),sty('개요 1'),sty('개요 2')]);
 const H=B(256);H.d.set([...'HWP Document File'].map(c=>c.charCodeAt(0)));H.u4(32,0x05010001);H.u4(36,1);
 const z=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()),put=(p,u)=>CFB.utils.cfb_add(cf,p,u);put('/FileHeader',H.d);put('/DocInfo',await z(info));put('/BodyText/Section0',await z(cat(out)));for(const [i,u] of bins.entries())put('/BinData/BIN'+(i+1).toString(16).toUpperCase().padStart(4,'0')+(oles.has(i+1)?'.OLE':'.png'),await z(u));
 return Uint8Array.from(CFB.write(cf,{type:'array'})).buffer};
