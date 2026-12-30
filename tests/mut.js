const fs=require('fs');require('./srv.js')(async p=>{await p.evaluate(fs.readFileSync(__dirname+'/gen.js','utf8'));
const out=await p.evaluate(async()=>{
 const base=Gen.spec(),A=await Parse.file(await Gen.hwpx(base),'a.hwpx');
 const N=L=>L.filter(x=>x.n?.length),tb=(L,k)=>L.filter(x=>x.k==='t')[k],ix=(L,f)=>L.findIndex(f),cap=(L,s)=>L.find(x=>x.k==='cap'&&x.t.includes(s)),del=(L,f,n=1)=>L.splice(ix(L,f),n);
 const long=L=>L.filter(x=>x.k==='p'&&x.t.length>120);
 const M=[
 ['변화 없음',[],L=>{}],
 ['재편집 잡음(그림 재저장, 문단 나눔, 빈칸, 따옴표)',[],L=>{const x=long(L)[8],i=L.indexOf(x),s=x.t.indexOf('. ')+2;if(!x.n?.length){L.splice(i,1,{k:'p',t:x.t.slice(0,s-1)},{k:'p',t:x.t.slice(s)})}const y=long(L)[13],j=L.indexOf(y),z=L[j+1];if(z.k==='p'&&!z.n?.length&&!y.n?.length&&z.t.length>100){y.t+=' '+z.t;L.splice(j+1,1)}long(L)[4].t=long(L)[4].t.replace(' 및 ',' 및  ')},{jpeg:1}],
 ['주석 4번 빠짐',['note:번이 빠졌'],L=>{N(L)[3].n=[]}],
 ['주석 추가',['note:원본에 없던'],L=>{const x=long(L).find(x=>!x.n?.length);x.n=[[x.t.indexOf('.')+1,'새로 넣은 설명이다.']]}],
 ['주석 두 개 내용 서로 바뀜',['note:번','note:번'],L=>{const n=N(L),a=n[1].n[0][1];n[1].n[0][1]=n[4].n[0][1];n[4].n[0][1]=a}],
 ['주석 번호 5부터 밀림',['note:밀렸'],L=>{},{num:k=>k>=5?k+1:k}],
 ['주석 안 쪽수 바뀜',['note:숫자'],L=>{N(L)[0].n[0][1]=N(L)[0].n[0][1].replace('45면','54면')}],
 ['주석 자리 옮김',['note:다른 낱말'],L=>{const x=N(L)[2],s=x.t.indexOf('.',x.n[0][0]+2)+1;x.n[0][0]=s}],
 ['주석 내용 잘림',['note:다릅니다'],L=>{N(L)[4].n[0][1]='한국거래소 상장공시시스템의'}],
 ['표 숫자 하나',['table:숫자 1개'],L=>{tb(L,1).rows[3][2]='9.999'}],
 ['표 두 칸 맞바꿈',['table:숫자 2개'],L=>{const r=tb(L,1).rows[4],a=r[1];r[1]=r[2];r[2]=a}],
 ['표 별표 빠짐',['table:별표가 1곳'],L=>{const r=tb(L,2).rows[1];r[1]=r[1].replace('***','**')}],
 ['표 부호 빠짐',['table:숫자 1개'],L=>{for(const r of tb(L,1).rows.slice(1)){const k=r.findIndex(c=>c[0]==='-');if(k>0){r[k]=r[k].slice(1);break}}}],
 ['표 줄 빠짐',['table:줄 1개가 빠'],L=>{tb(L,0).rows.splice(3,1)}],
 ['표 짝수 줄(t값) 빠짐',['table:줄 1개가 빠'],L=>{tb(L,2).rows.splice(4,1)}],
 ['표 세로줄 빠짐',['table:세로줄 1개가 빠'],L=>{tb(L,1).rows.forEach(r=>r.splice(3,1))}],
 ['표 칸 비움',['table:빈칸이 된'],L=>{tb(L,2).rows[5][2]=''}],
 ['표 통째로 빠짐',['table:통째로'],L=>{del(L,x=>x.k==='cap'&&x.t.includes('표 2'),3)}],
 ['표만 빠지고 제목은 남음',['table:통째로'],L=>{L.splice(L.indexOf(tb(L,1)),1)}],
 ['표 두 쪽으로 나뉨',[],L=>{const t=tb(L,2),i=L.indexOf(t),r=t.rows.splice(6);L.splice(i+1,0,{k:'t',rows:r})}],
 ['표 줄 순서 바뀜',['table:순서'],L=>{const r=tb(L,1).rows;const a=r[2];r[2]=r[6];r[6]=a}],
 ['장 제목 번호 바뀜',['title:번호가'],L=>{L.findLast(x=>x.t==='Ⅳ. 실증분석 결과').t='Ⅴ. 실증분석 결과'}],
 ['표 제목 번호 바뀜',['table:번호가'],L=>{cap(L,'표 3').t='<표 4> 회귀분석 결과'}],
 ['논문 제목 연도 바뀜',['title:숫자가'],L=>{L[0].t=L[0].t.replace('2023','2032')}],
 ['제목 낱말 바뀜',['title:다릅니다'],L=>{L.findLast(x=>x.t==='2. 표본의 선정').t='2. 표본의 선택'}],
 ['제목 빠짐',['title:빠졌'],L=>{L.splice(L.findLastIndex(x=>x.t==='1. 연구가설'),1)}],
 ['그림 제목 바뀜',['fig:제목이 다릅니다'],L=>{cap(L,'그림 2').t='[그림 2] 지배구조 등급별 유효세율'}],
 ['문단 빠짐',['gone:통째로','note:빠졌'],L=>{L.splice(L.indexOf(long(L)[12]),1)}],
 ['문단 셋 연달아 빠짐',['gone:연달아'],L=>{const x=long(L)[15];const i=L.indexOf(long(L)[15]);L.splice(i,2)}],
 ['가운데 문장 빠짐',['gone:문장이 빠'],L=>{const x=long(L).find((x,i)=>i>9&&!x.n?.length),s=x.t.split('. ');s.splice(1,1);x.t=s.join('. ')}],
 ['끝 문장 빠짐',['gone:문장이 빠'],L=>{const x=long(L).find((x,i)=>i>16&&!x.n?.length),s=x.t.split('. ');s.pop();x.t=s.join('. ')+'.'}],
 ['같은 문단 두 번',['gone:두 번'],L=>{const x=long(L)[10];L.splice(L.indexOf(x)+2,0,{k:'p',t:x.t})}],
 ['참고문헌 빠짐',['gone:참고문헌'],L=>{L.splice(L.length-2,1)}],
 ['그림 서로 바뀜',['fig:원본의','fig:원본의'],L=>{const f=L.filter(x=>x.k==='f'),a=f[0].v;f[0].v=f[1].v;f[1].v=a}],
 ['그림 막대 하나 다름',['fig:다릅니다'],L=>{const f=L.find(x=>x.k==='f');f.v=[...f.v];f.v[2]=150}],
 ['그림 빠짐',['fig:빠졌'],L=>{L.splice(ix(L,x=>x.k==='f'),1)}],
 ['본문 숫자 바뀜',['text:숫자'],L=>{const x=long(L).find(x=>/표본은 \d+개/.test(x.t));x.t=x.t.replace(/표본은 (\d)(\d)(\d)개/,(m,a,b,c)=>`표본은 ${a}${c}${b==c?9:b}개`)}],
 ];
 const o=[];window.R0=[];for(const [name,want,f,opt] of M){const L=structuredClone(base);f(L);const B=await Parse.file(await Gen.hwpx(L,opt),'b.hwpx'),K=Key.run(A,B,Diff.compare(A,B)),g=K.list.map(x=>x.grp+':'+x.title),left=[...g],miss=want.filter(w=>{const [q,t]=w.split(':'),i=left.findIndex(s=>s.startsWith(q+':')&&s.includes(t));if(i<0)return true;left.splice(i,1);return false});R0.push([name,K]);o.push((miss.length||left.length?'✗ ':'✓ ')+name+(miss.length||left.length?'  놓침 '+JSON.stringify(miss)+' 덤 '+JSON.stringify(left):'  '+g.join(' / ')))}
 return o.join('\n')});console.log(out);
 const fmt=process.argv[2];if(fmt)console.log(JSON.stringify(await p.evaluate(n=>R0.find(x=>x[0].startsWith(n))[1].list,fmt),(k,v)=>k==='b'||k==='c'&&typeof v==='object'?undefined:v,1).slice(0,6000));
});
