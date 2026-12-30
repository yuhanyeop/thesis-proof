// 무작위 논문 생성기: 논문마다 제목 표기, 표 모양, 주석 방식, 초록 모양이 다르다
window.G2=(()=>{let sd=1;const rnd=()=>(sd=(sd*48271)%2147483647)/2147483647,pick=a=>a[rnd()*a.length|0],I=(a,b)=>a+Math.floor(rnd()*(b-a+1)),R=(a,b,d=3)=>(a+rnd()*(b-a)).toFixed(d);
const S='조세회피|기업가치|지배구조|감사품질|재량적발생액|대리인비용|외국인지분율|이익조정|투자효율성|유효세율|내부통제|배당정책|자기자본비용|정보비대칭|공시수준|경영자보상|부채비율|성장기회|현금보유수준|소유구조|이연법인세|세무조사위험|회계이익과 과세소득의 차이|연구개발비|영업현금흐름|감사보수|기업집단|사외이사 비율'.split('|');
const P=['은(는) 자본시장에서 중요한 정보로 받아들여진다.','에 관한 선행연구는 서로 엇갈리는 결과를 보고하고 있다.','을(를) 측정하기 위하여 연도별 횡단면 자료를 이용하였다.','의 영향은 규모가 큰 기업에서 더 뚜렷하게 나타났다.','을(를) 추가로 통제한 뒤에도 주요 결과는 질적으로 달라지지 않았다.','이(가) 높을수록 경영자의 기회주의적 행동이 억제될 가능성이 있다.','을(를) 고려하지 않으면 추정치가 편의될 수 있다.','에 대한 투자자의 반응은 공시 시점에 따라 다르다.'];
const nm=()=>pick('김 이 박 최 정 강 조 윤 장 임 한 오'.split(' '))+pick('민수 영희 다은 지훈 서연 도윤 하늘 준호 은지 태형 수빈 가람'.split(' '));
const sent=()=>{const k=rnd(),a=pick(S),b=pick(S);if(k<.16)return `표본은 ${I(2003,2012)}년부터 ${I(2015,2023)}년까지의 ${I(1,9)},${I(100,999)}개 기업-연도로 이루어진다.`;if(k<.3)return `${nm()}(${I(2005,2022)})은 ${a}과(와) ${b} 사이에 유의한 양(+)의 관계가 있다고 보고하였다.`;if(k<.36)return `추정된 회귀계수는 ${R(-1,1)}이고 t값은 ${R(-5,5,2)}이다.`;return a+pick([' 및 ',' 또는 ','과(와) '])+b+pick(P)};
const para=n=>Array.from({length:n},sent).join(' ');
function spec(seed){sd=seed*7919+13;for(let i=0;i<5;i++)rnd();const L=[],o={note:pick(['auto','auto','auto','hand','endhand']),cap:pick([(w,n,a)=>`<${w} ${n}> ${a}`,(w,n,a)=>`[${w} ${n}] ${a}`,(w,n,a)=>`${w} ${n}. ${a}`,(w,n,a)=>`〈${w} ${n}〉 ${a}`,(w,n,a)=>`<${w}${n}>  ${a}`]),num:pick(['1','Ⅳ-1','4-1']),place:pick(['p','p','p','row','two']),unit:rnd()<.4,h:pick([0,1,2]),abs:pick([0,1,2])};
 const p=(t,x)=>(L.push({k:'p',t,...x}),L.at(-1));const N={표:0,그림:0};
 const cap=(w,a)=>{N[w]++;const n=o.num==='1'?''+N[w]:o.num.replace('1',''+N[w]);return{t:o.cap(w,n,a),w,n,a}};
 const table=(a,rows,kind)=>{const c=cap('표',a);if(o.place==='row')L.push({k:'t',kind,cap:c,rows:[[{t:c.t,cs:rows[0].reduce((s,x)=>s+(x.cs||1),0)}],...rows],inner:1});else{if(o.place==='two'){L.push({k:'cap',t:o.cap('표',c.n,'').trim().replace(/\.$/,''),c,two:1});L.push({k:'cap2',t:a,c})}else L.push({k:'cap',t:c.t,c});if(o.unit&&kind==='sel')p('(단위: 개, %)',{unit:1});L.push({k:'t',kind,rows,cap:c})}p(pick(['주) 괄호 안은 t값이며 ***, **, *는 각각 1%, 5%, 10% 수준에서 유의함을 나타낸다.','주: 1) 변수의 정의는 본문을 참조. 2) ***, **, *는 1%, 5%, 10% 수준에서 유의함.','자료: 저자 작성.']),{tn:1})};
 const c=t=>({t:String(t)}),star=()=>pick(['***','***','**','*','','']);
 const fig=(a)=>{const n=I(5,7),v=Array.from({length:n},()=>+R(15,95,1)),y=I(2008,2017);const f={k:'f',v,y,type:pick(['bar','line'])},cc=cap('그림',a);L.push(f);L.push({k:'cap',t:cc.t,c:cc})};
 const VAR='TQ TAX GOV SIZE LEV ROA GRW FOR BIG4 AGE CFO DA'.split(' ');
 p(`${pick(S)}과 ${pick(S)}이 ${pick(S)}에 미치는 영향 ${I(2005,2012)}-${I(2015,2023)}`,{title:1});p(nm()+'*');
 // 초록
 const ab=para(5),ea=['This study examines whether tax avoidance is associated with firm value.',`Using ${I(1,9)},${I(100,999)} firm-year observations from ${I(2003,2010)} to ${I(2015,2023)}, we find that corporate governance mitigates agency costs.`,`The estimated coefficient is ${R(-1,1)} and is significant at the 1% level.`,'Our results are robust to alternative measures of earnings management.'].join(' ');
 const kw=[pick(S),pick(S),pick(S)];p(['국문초록','<국문요약>','요  약'][o.abs],{hd:1});p(ab,{abs:1});p(['주제어: ','핵심주제어 : ','주제어: '][o.abs]+kw.join(', '),{abs:1,kw:1});p(['Abstract','ABSTRACT','<Abstract>'][o.abs],{hd:1});p(ea,{abs:1,en:1});p(['Keywords: ','Key Words : ','Keywords: '][o.abs]+'Tax avoidance, Firm value, Corporate governance',{abs:1,kw:1});
 const rom='ⅠⅡⅢⅣⅤ',H=(i,a)=>L.push({k:'p',t:[`${rom[i]}. ${a}`,`제${i+1}장 ${a}`,`${i+1}. ${a}`][o.h],head:1}),h=(i,j,a)=>L.push({k:'p',t:[`${j}. ${a}`,`제${j}절 ${a}`,`${i+1}.${j} ${a}`][o.h],head:1});
 const nt=()=>{const k=rnd();return k<.3?`${nm()}, ${I(1998,2022)}, ${pick(S)}의 이해, 가상출판사, ${I(3,300)}면.`:k<.5?`조세특례제한법 제${I(3,120)}조 제${I(1,9)}항 참조.`:k<.65?`위의 책, ${I(10,300)}면.`:k<.85?`${pick(S)}의 정의는 ${nm()}(${I(2000,2020)})을 따랐다.`:sent()};
 const body=(n)=>{for(let j=0;j<n;j++){const x=p(para(I(2,5)));if(rnd()<.55){x.n=[[0,nt()]];const cuts=[...x.t.matchAll(/다\./g)].map(m=>m.index+2);x.n[0][0]=pick(cuts)}}};
 H(0,'서론');body(I(3,5));H(1,'선행연구 및 가설의 설정');h(1,1,'선행연구의 검토');body(I(2,4));h(1,2,'가설의 설정');body(I(2,3));p(`가설 1: ${pick(S)}이 높을수록 ${pick(S)}이 증가할 것이다.`);H(2,'연구설계');h(2,1,'표본의 선정');body(I(2,3));
 {const a=I(3000,9000),b=I(100,500),d=I(50,300),e=I(50,300);table('표본의 선정 과정',[[c('구분'),c('표본 수'),c('비율(%)')],...[['유가증권시장 상장기업',a],['(-) 금융업',-b],['(-) 결산월이 12월이 아닌 기업',-d],['(-) 재무자료 결측',-e],['최종 표본',a-b-d-e]].map(([k,v])=>[c(k),c(v<0?`(${-v})`:v.toLocaleString('en')),c((Math.abs(v)/a*100).toFixed(1))])],'sel')}
 h(2,2,'변수의 측정');body(I(2,3));fig('연도별 '+pick(S)+'의 추이');H(3,'실증분석 결과');h(3,1,'기술통계량');body(I(1,3));
 {const vs=VAR.slice(0,I(6,12));table('기술통계량',[['변수','평균','표준편차','최솟값','중위수','최댓값'].map(c),...vs.map(v=>[c(v),...Array.from({length:5},()=>c(R(-2,9)))])],'desc');h(3,2,'상관관계 분석');body(1);table('변수 간 상관관계',[[c(''),...vs.slice(0,-1).map(c)],...vs.slice(1).map((v,i)=>[c(v),...vs.slice(0,-1).map((_,j)=>c(j<=i?R(-.9,.9)+star():''))])],'corr')}
 h(3,3,'회귀분석 결과');body(I(2,4));{const m=I(3,5),vs=VAR.slice(1,I(6,10)),rows=[[{t:'변수',rs:2},{t:'종속변수: TQ',cs:m}],[...Array.from({length:m},(_,i)=>c(`모형 ${i+1}`))]];for(const v of vs){rows.push([{t:v,rs:2},...Array.from({length:m},()=>c(rnd()<.12?'':R(-2,2)+star()))]);rows.push(Array.from({length:m},(_,i)=>c(rows.at(-1)[i+1].t?`(${R(-6,6,2)})`:'')))}rows.push([c('업종 및 연도 더미'),...Array.from({length:m},()=>c('포함'))]);rows.push([c('Adj. R²'),...Array.from({length:m},()=>c(R(.05,.6)))]);rows.push([c('표본 수'),...Array.from({length:m},()=>c(I(1000,9999).toLocaleString('en')))]);table('다중회귀분석 결과',rows,'reg')}
 fig(pick(S)+' 수준별 '+pick(S));h(3,4,'강건성 검증');body(I(2,4));table('집단별 평균 차이 검증',[['구분','집단 1','집단 2','차이','t값'].map(c),...VAR.slice(0,5).map(v=>[c(v),c(R(0,5)),c(R(0,5)),c(R(-1,1)+star()),c(R(-5,5,2))])],'diff');H(4,'결론');body(I(3,4));
 p('참고문헌',{head:1});const refs=[];for(let i=0;i<I(8,14);i++)refs.push(`${nm()}, ${nm()}, ${I(1995,2022)}, ${pick(S)}과 ${pick(S)}, 가상회계연구 ${I(10,50)}(${I(1,6)}), ${I(1,300)}-${I(301,500)}.`);refs.sort().forEach(t=>p(t,{ref:1}));p('Hong, G. D., 2015, Tax avoidance and firm value, Imaginary Accounting Review 41(2), 11-39.',{ref:1});return{L,o,seed}}
const chart=(f,alt={})=>{const c=document.createElement('canvas');c.width=760;c.height=440;const x=c.getContext('2d'),n=f.v.length,w=680/n,Y=v=>390-v*3.4;x.fillStyle='#fff';x.fillRect(0,0,760,440);x.strokeStyle='#888';for(let i=0;i<=5;i++){x.beginPath();x.moveTo(50,390-i*68);x.lineTo(740,390-i*68);x.stroke()}x.fillStyle='#4a6fa5';x.strokeStyle='#4a6fa5';x.lineWidth=2;if(f.type==='bar')f.v.forEach((v,i)=>x.fillRect(65+i*w,Y(v),w*.6,390-Y(v)));else{x.beginPath();f.v.forEach((v,i)=>x.lineTo(65+i*w+w*.3,Y(v)));x.stroke()}x.fillStyle='#111';x.font='15px sans-serif';for(let i=0;i<=5;i++)x.fillText(alt.axis===i?i*20+5:i*20,16,395-i*68);f.v.forEach((v,i)=>{x.fillText((alt.i===i?alt.v:v).toFixed(1),68+i*w,Y(v)-8);x.fillText(alt.year===i?f.y+i+10:f.y+i,68+i*w,412)});return c};
const e=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),t=s=>`<hp:run charPrIDRef="0"><hp:t>${e(s)}</hp:t></hp:run>`,pp=r=>`<hp:p paraPrIDRef="0" styleIDRef="0">${r}</hp:p>`;
async function hwpx(D,w={}){const z=new JSZip(),{L,o}=D;let no=0,im=0,items='',b='',end=[];const bn=w.bn||(k=>k),fn=w.fn||(k=>k);const flush=()=>{for(const q of end)b+=pp(t(q));end=[]};
 for(const x of L){if(x.head&&o.note==='hand'&&x.t!=='참고문헌'&&0)flush();if(x.t==='참고문헌'&&end.length&&o.note==='hand'){b+=pp(t('주석'));flush()}
  if(x.k==='t'){const g=[],W=x.rows[0].reduce((s,c)=>s+(c.cs||1),0);b+=pp(`<hp:run charPrIDRef="0"><hp:tbl rowCnt="${x.rows.length}" colCnt="${W}">${x.rows.map((r,i)=>{let j=0;return'<hp:tr>'+r.map(c=>{while(g[i]?.[j])j++;for(let a=0;a<(c.rs||1);a++)for(let d=0;d<(c.cs||1);d++)(g[i+a]=g[i+a]||[])[j+d]=1;return`<hp:tc><hp:subList>${pp(t(c.t))}</hp:subList><hp:cellAddr colAddr="${j}" rowAddr="${i}"/><hp:cellSpan colSpan="${c.cs||1}" rowSpan="${c.rs||1}"/></hp:tc>`}).join('')+'</hp:tr>'}).join('')}</hp:tbl></hp:run>`)}
  else if(x.k==='f'){im++;let c=chart(x,x.alt),ty='image/png',q;if(w.jpeg){const d=document.createElement('canvas'),k=w.jpeg;d.width=Math.round(760*k);d.height=Math.round(440*k);const gx=d.getContext('2d');gx.imageSmoothingQuality='high';gx.drawImage(c,0,0,d.width,d.height);c=d;ty='image/jpeg';q=.8}const ext=ty.slice(6);z.file(`BinData/image${im}.${ext}`,new Uint8Array(await(await new Promise(k=>c.toBlob(k,ty,q))).arrayBuffer()));items+=`<opf:item id="image${im}" href="BinData/image${im}.${ext}" media-type="${ty}"/>`;b+=pp(`<hp:run charPrIDRef="0"><hp:pic><hp:sz width="${Math.round(28800*(x.sx||1))}" height="16674"/><hc:img binaryItemIDRef="image${im}"/></hp:pic></hp:run>`)}
  else{let r='',s0=0;for(const [s,n] of x.n||[]){no++;const kb=x.bn??bn(no),kf=x.fn??fn(no);if(o.note==='auto')r+=t(x.t.slice(s0,s))+`<hp:run charPrIDRef="0"><hp:ctrl><hp:footNote number="${kb}" suffixChar="41" instId="1"><hp:subList>${pp(`<hp:run charPrIDRef="0"><hp:ctrl><hp:autoNum num="${kb}" numType="FOOTNOTE"/></hp:ctrl><hp:t> ${e(n)}</hp:t></hp:run>`)}</hp:subList></hp:footNote></hp:ctrl></hp:run>`;else{r+=t(x.t.slice(s0,s)+`${kb})`);end.push(`${kf}) ${n}`)}s0=s}b+=pp(r+t(x.t.slice(s0)))}}
 if(end.length){if(o.note==='endhand')b+=pp(t('<미주>'));flush()}
 z.file('Contents/content.hpf',`<opf:package xmlns:opf="http://www.idpf.org/2007/opf/"><opf:manifest>${items}</opf:manifest></opf:package>`);z.file('Contents/header.xml','<hh:head xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head"/>');z.file('Contents/section0.xml',`<hs:sec xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core">${b}</hs:sec>`);return z.generateAsync({type:'arraybuffer',compression:'DEFLATE'})}
const m={rnd,pick,I,R,spec,hwpx,chart,setSeed:s=>{sd=s*104729+7;rnd();rnd()},S,nt:()=>`새로 끼워 넣은 설명으로 ${pick(S)}을 가리킨다.`};return m})();
// 심는 오류. 돌려주는 값: [기대하는 묶음, 기대하는 말이나 값]
window.ERR=(()=>{const {pick,I,R}=G2,cells=(D,f)=>D.L.filter(x=>x.k==='t').flatMap(T=>T.rows.flatMap((r,i)=>r.map((c,j)=>({T,r,c,i,j})))).filter(f),notes=D=>D.L.filter(x=>x.n?.length),num=c=>/^\(?-?[\d,.]+\)?\**$/.test(c.t)&&/\d/.test(c.t),swapd=s=>{const k=[...s.matchAll(/\d\d/g)].filter(m=>m[0][0]!==m[0][1]);if(!k.length)return s.replace(/\d/,d=>(+d+1)%10);const m=k.at(-1);return s.slice(0,m.index)+m[0][1]+m[0][0]+s.slice(m.index+2)},plain=D=>D.L.filter(x=>x.k==='p'&&x.t.length>60&&!x.abs&&!x.ref&&!x.tn&&!x.title);
const h=D=>D.o.note!=='auto';
return{
 '표 숫자 자리 바뀜':D=>{const c=pick(cells(D,q=>num(q.c)&&q.i&&q.j));c.c.t=swapd(c.c.t);return['table',c.c.t]},
 '표 소수점 자리':D=>{const c=pick(cells(D,q=>/^-?\d\.\d{3}/.test(q.c.t)));c.c.t=c.c.t.replace(/(\d)\.(\d)/,'$1$2.');return['table',c.c.t]},
 '표 음수 부호 빠짐':D=>{const c=pick(cells(D,q=>/^-\d/.test(q.c.t)));c.c.t=c.c.t.slice(1);return['table',c.c.t]},
 '표 괄호 빠짐':D=>{const c=pick(cells(D,q=>/^\(-?\d/.test(q.c.t)&&num(q.c)));c.c.t=c.c.t.replace(/[()]/g,'');return['table',c.c.t]},
 '별 3개 빠짐':D=>{const c=pick(cells(D,q=>/\d\*\*\*$/.test(q.c.t)));c.c.t=c.c.t.replace(/\*+/,'');return['table','별']},
 '별 3개 생김':D=>{const c=pick(cells(D,q=>/^-?\d\.\d{3}$/.test(q.c.t)&&q.T.kind!=='desc'));c.c.t+='***';return['table','별']},
 '별 개수 다름':D=>{const c=pick(cells(D,q=>/\d\*\*\*$/.test(q.c.t)));c.c.t=c.c.t.slice(0,-1);return['table','별']},
 '표 칸 비움':D=>{const c=pick(cells(D,q=>num(q.c)&&q.i&&q.j));c.c.t='';return['table','빈칸']},
 '표 변수 이름 바뀜':D=>{const c=pick(cells(D,q=>/^(SIZE|LEV|ROA|GRW|GOV)$/.test(q.c.t)));c.c.t=c.c.t==='ROA'?'ROE':c.c.t+'1';return['table',c.c.t]},
 '표 줄 빠짐':D=>{const T=pick(D.L.filter(x=>x.k==='t'&&x.kind!=='reg'));T.rows.splice(I(2,T.rows.length-1),1);return['table','빠졌']},
 '표 제목 번호 바뀜':D=>{const a=D.L.filter(x=>x.c?.w==='표'&&!/^cap2$/.test(x.k)),b=D.L.filter(x=>x.inner),x=pick(a.length?a:b),cap=x.c||x.cap,n=cap.n.replace(/\d+$/,d=>+d+I(1,3));if(x.inner)x.rows[0][0].t=x.rows[0][0].t.replace(cap.n,n);else x.t=x.t.replace(cap.n,n);return['table','제목의 번호']},
 '표 제목 낱말 바뀜':D=>{const a=D.L.filter(x=>x.c?.w==='표'&&!x.two),b=D.L.filter(x=>x.inner),x=pick(a.length?a:b),f=t=>t.replace('기술통계량','기초통계량').replace('선정 과정','선별 과정').replace('상관관계','상관계수').replace('다중회귀','회귀').replace('평균 차이','평균차');if(x.inner)x.rows[0][0].t=f(x.rows[0][0].t);else x.t=f(x.t);return['table','제목']},
 '그림 제목 바뀜':D=>{const x=pick(D.L.filter(x=>x.c?.w==='그림'));x.t+=' 비교';return['fig','제목']},
 '그림 제목 번호 바뀜':D=>{const x=pick(D.L.filter(x=>x.c?.w==='그림'));x.t=x.t.replace(x.c.n,x.c.n.replace(/\d+$/,d=>+d+2));return['fig','번호']},
 '그림 속 숫자 바뀜':D=>{const f=pick(D.L.filter(x=>x.k==='f')),i=I(0,f.v.length-1);f.alt={i,v:+swapd(f.v[i].toFixed(1))};if(f.alt.v===f.v[i])f.alt.v+=3;return['fig','속|다릅니다']},
 '그림 속 연도 바뀜':D=>{const f=pick(D.L.filter(x=>x.k==='f'));f.alt={year:I(0,f.v.length-1)};return['fig','속|다릅니다']},
 '그림 막대 높이 바뀜':D=>{const f=pick(D.L.filter(x=>x.k==='f')),i=I(0,f.v.length-1);f.v[i]=f.v[i]>55?f.v[i]-25:f.v[i]+25;return['fig','다릅니다|속']},
 '그림 옆으로 늘어남':D=>{pick(D.L.filter(x=>x.k==='f')).sx=1.2;return['fig','비율|늘어났']},
 '두 그림 바뀜':D=>{const f=D.L.filter(x=>x.k==='f'),[a,b]=f,c=D.L.indexOf(a),d=D.L.indexOf(b);D.L[c]=b;D.L[d]=a;return['fig','자리에|다릅니다']},
 '주석 빠짐':D=>{const x=pick(notes(D));x.n=[];return['note','빠졌']},
 '주석 추가':D=>{const x=pick(plain(D).filter(x=>!x.n?.length));x.n=[[x.t.indexOf('다.')+2,G2.nt()]];return['note','원본에 없던']},
 '주석 내용 숫자':D=>{const x=pick(notes(D).filter(x=>/\d\d/.test(x.n[0][1])));x.n[0][1]=swapd(x.n[0][1]);return['note','숫자']},
 '주석 내용 글자':D=>{const x=pick(notes(D)),o=x.n[0][1];x.n[0][1]=o.replace(/참조|이해|따랐다|위의|한다|이다|있다|않았다|보고/,m=>m+'의');if(x.n[0][1]===o){window.NOOP=(window.NOOP||0)+1;x.n[0][1]=o.replace('다.','음.')}return['note','내용|다릅니다']},
 '주석 번호 하나 바뀜':D=>{const a=notes(D),k=I(1,a.length-1);const w=h(D)?pick(['bn','fn','both']):'both';if(w!=='fn')a[k].bn=k+2;if(w!=='bn')a[k].fn=k+2;return['note','번']},
 '주석 번호 두 곳 맞바뀜':D=>{const a=notes(D),k=I(1,a.length-3);a[k].bn=k+3;a[k+2].bn=k+1;if(!h(D)){a[k].fn=k+3;a[k+2].fn=k+1}return['note','번']},
 '제목 번호 바뀜':D=>{const x=pick(D.L.filter(x=>x.head&&x.t!=='참고문헌'));x.t=x.t.replace(/[ⅠⅡⅢⅣⅤ]|\d(?=[장절. ]|$)/,m=>/\d/.test(m)?+m+1:'ⅡⅢⅣⅤⅥ'['ⅠⅡⅢⅣⅤ'.indexOf(m)]);return['title','번호|제목']},
 '제목 낱말 바뀜':D=>{const x=pick(D.L.filter(x=>x.head&&/검토|설정|선정|측정|통계량|분석|검증|설계/.test(x.t)));x.t=x.t.replace(/검토|설정|선정|측정|통계량|분석|검증|설계/,'검정');return['title','제목']},
 '논문 제목 연도':D=>{D.L[0].t=swapd(D.L[0].t);return['title','숫자|제목']},
 '초록 숫자':D=>{const x=pick(D.L.filter(x=>x.abs&&!x.kw&&/\d\d/.test(x.t)));x.t=swapd(x.t);return['abs','숫자']},
 '초록 문장 빠짐':D=>{const x=pick(D.L.filter(x=>x.abs&&!x.kw)),s=x.t.match(/[^.]+\.(?=\s|$)/g)?.filter(q=>q.trim().length>22);x.t=x.t.replace(pick(s),'').trim();return['abs','빠졌']},
 '초록 주제어 바뀜':D=>{const x=pick(D.L.filter(x=>x.kw));x.t=x.t.replace(/,[^,]+$/,'');return['abs','빠졌|다릅니다']},
 '문단 빠짐':D=>{const x=pick(plain(D).filter(x=>!x.n?.length));D.L.splice(D.L.indexOf(x),1);return['gone','문단']},
 '문장 빠짐':D=>{const x=pick(plain(D).filter(x=>!x.n?.length&&(x.t.match(/다\./g)||[]).length>2)),a=x.t.match(/.+?다\.\s*/g),k=I(0,a.length-1);a.splice(k,1);x.t=a.join('').trim();return['gone','문장|문단']},
 '참고문헌 빠짐':D=>{const x=pick(D.L.filter(x=>x.ref));D.L.splice(D.L.indexOf(x),1);return['gone','참고문헌']},
 '표 단위 바뀜':D=>{const x=D.L.find(x=>x.unit);if(!x)return null;x.t='(단위: 명, %)';return['table','단위']},
 '표 아래 설명 별 바뀜':D=>{const x=pick(D.L.filter(x=>x.tn&&/\*\*\*/.test(x.t)));if(!x)return null;x.t=x.t.replace('***, **, *','***, **, **');return['table','설명|다릅니다']},
 '본문 숫자 바뀜':D=>{const x=pick(plain(D).filter(x=>!x.n?.length&&/\d\d/.test(x.t)));if(!x)return null;x.t=swapd(x.t);return['text','숫자']},
}})();
