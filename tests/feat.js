// 한글 고유 기능(캡션, 묶은 그림, 차트, 수식, 글상자, 머리말, 글자 겹침, 표 안 각주, 표 안의 표, 제목 스타일)에 심은 오류를 찾는가
const fs=require('fs');require('./srv.js')(async p=>{for(const f of ['gen2','hwp'])await p.evaluate(fs.readFileSync(__dirname+`/${f}.js`,'utf8'));
console.log(await p.evaluate(async s0=>{const o=[];for(let s=s0;s<s0+3;s++){const D=G2.spec(s),L=D.L;D.o.auto=1;D.o.note='auto';
 const fig=k=>({k:'f',type:'bar',y:2012,v:[21.5,38.2,47.3,62.8,55.1].map(v=>+(v+k).toFixed(1))}),c=t=>({t}),at=()=>L.findIndex(x=>x.t==='참고문헌');
 L.splice(at(),0,{k:'p',t:'변수 정의와 추가 검증',style:1,tag:'sty'},{k:'p',t:'다음의 모형을 추정하였다. {eq:TQ _{it} = beta _{0} + beta _{1} TAX _{it} + epsilon _{it}} 여기에서 기호의 뜻은 앞과 같으며 표본의 구성도 같다.',mix:1,tag:'eq'},
  {k:'t',tag:'cap',capin:{pre:'표 ',n:7,ty:3,post:'. 산업별 표본의 분포'},rows:[['산업','기업 수','비율'],['제조업','1,284','64.2'],['도소매업','312','15.6'],['건설업','198','9.9'],['기타','206','10.3']].map(r=>r.map(c))},
  {k:'p',t:'주요 결과는 산업을 나누어 살펴본 경우에도 질적으로 비슷하게 유지되었다.'},
  {k:'t',tag:'cell',capin:{pre:'표 ',n:8,ty:3,post:'. 모형의 식과 표본'},rows:[[c('모형'),c('식'),c('표본')],[c('모형 1'),c('{eq:y = a + b x}'),{t:'1,024',n:[90,'결측치 37개를 제외한 수이다.']}],[c('모형 2'),c('{eq:y = a + b x + c z}'),{t:'',sub:{rows:[['상위','512'],['하위','498']].map(r=>r.map(c))}}]]},
  {k:'p',t:'아래 그림은 두 집단의 차이를 나란히 보여 주며 해석은 본문과 같다.'},{k:'g',tag:'grp',figs:[fig(0),fig(7)]},{k:'p',t:'그림 9. 두 집단의 추이 비교'},
  {k:'p',t:'차트로 나타낸 연도별 평균은 다음과 같으며 추세는 완만하게 상승하였다.'},{k:'ole',tag:'ole',data:Uint8Array.from({length:9000},(_,i)=>i*7&255)},{k:'p',t:'그림 10. 연도별 평균'},
  {k:'box',tag:'box',ps:['가설 2: 외국인지분율이 32% 이상인 기업에서 그 관계가 약할 것이다.','조절변수 {c:가}는 소유구조이다.']},{k:'p',t:'이 절에서 쓴 기호 {c:甲}은 첫째 집단을 {c:乙}은 둘째 집단을 가리키는 표시이다.',mix:1,tag:'comp'});
 L.splice(3,0,{k:'head',tag:'head',t:'조세회피와 기업가치에 관한 연구'});
 const g=(L,t)=>L.find(x=>x.tag===t),M=[['변화 없음',null,L=>{}],['제목 스타일만 있는 제목','title',L=>{g(L,'sty').t='변수 정의와 추가 검정'}],['수식','text',L=>{g(L,'eq').t=g(L,'eq').t.replace('beta _{1} TAX','beta _{2} TAX')}],
  ['캡션 번호','table',L=>{g(L,'cap').capin.n=8}],['캡션 낱말','table',L=>{g(L,'cap').capin.post='. 업종별 표본의 분포'}],['캡션 표 안 숫자','table',L=>{g(L,'cap').rows[1][1].t='1,248'}],
  ['표 안 수식','table',L=>{g(L,'cell').rows[1][1].t='{eq:y = a - b x}'}],['표 안 각주','note',L=>{g(L,'cell').rows[1][2].n[1]='결측치 73개를 제외한 수이다.'}],['표 안의 표','table',L=>{g(L,'cell').rows[2][2].sub.rows[1][1].t='489'}],
  ['묶은 그림 둘째 장 숫자','fig',L=>{g(L,'grp').figs[1].alt={i:3,v:96.8}}],['묶은 그림 첫 장 숫자','fig',L=>{g(L,'grp').figs[0].alt={i:3,v:26.8}}],['묶은 그림 한 장 빠짐','fig',L=>{g(L,'grp').figs.pop()}],['차트 바뀜','fig',L=>{g(L,'ole').data[500]^=255;g(L,'ole').data[4000]^=255}],['글상자 숫자','text',L=>{g(L,'box').ps[0]=g(L,'box').ps[0].replace('32%','23%')}],
  ['글자 겹침','text',L=>{g(L,'comp').t=g(L,'comp').t.replace('甲','丙')}],['머리말','title',L=>{g(L,'head').t='조세회피와 기업가치에 대한 연구'}],['두 그림이 바뀌고 숫자도 다름','fig',L=>{const f=L.filter(x=>x.k==='f'),i=L.indexOf(f[0]),j=L.indexOf(f[1]);f[0].alt={i:1,v:f[0].v[1]+4.1};L[i]=f[1];L[j]=f[0]},/속/]];
 const A=await Parse.file(await G2.hwp(D),'a.hwp');for(const [n,grp,f,re] of M){const E={o:D.o,L:structuredClone(L)};f(E.L);const B=await Parse.file(await G2.hwp(E),'b.hwp'),K=Key.run(A,B,Diff.compare(A,B)).list,hit=grp?K.some(x=>x.grp===grp&&!/눈으로 확인해/.test(x.title)&&(!re||re.test(x.title+(x.tip||'')))):!K.length,over=K.length>(re?3:1);o.push(`${hit&&!over?'✓':'✗'} ${s} ${n} ${hit&&!over?'':'← '+(K.map(x=>x.grp+':'+x.title).join(' | ')||'지적 없음')}`)}}return o.join('\n')},+process.argv[2]||300));console.log('끝까지 돌았음')});
