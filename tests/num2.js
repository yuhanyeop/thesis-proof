const fs=require('fs');require('./srv.js')(async p=>{await p.evaluate(fs.readFileSync(__dirname+'/gen.js','utf8'));console.log(await p.evaluate(async()=>{
const o=[];
// body(k), note(k): 본문 번호와 각주 앞 번호를 따로 바꾼다
const typed=(body=k=>k,note=k=>k,drop=0)=>{const L=Gen.spec();let no=0;const out=[];for(const x of L){if(!x.n?.length){out.push(x);continue}let t='',q=0;const N=[];for(const [s,n] of x.n){no++;if(no===drop)continue;t+=x.t.slice(q,s)+body(no)+')';N.push(note(no)+') '+n);q=s}out.push({k:'p',t:t+x.t.slice(q)});N.forEach(t=>out.push({k:'p',t}))}return out};
const sw=(a,b)=>k=>k===a?b:k===b?a:k, one=(a,b)=>k=>k===a?b:k, many={2:3,5:7,7:6,9:12},sc=k=>many[k]||k;
const T=[['하나만 5>6',one(5,6)],['3,4 맞바뀜',sw(3,4)],['여기저기 4곳',sc],['5부터 밀림',k=>k>=5?k+1:k],['4부터 새로 매김',k=>k>=4?k-3:k]];
const run=(A,B)=>{const K=Key.run(A,B,Diff.compare(A,B));return `(${K.stat.note.a}/${K.stat.note.b}) `+K.list.map(x=>x.grp+':'+x.title+(x.tip?' ['+x.tip+']':'')+(x.lines?.length?' {'+x.lines.join('; ')+'}':'')).join('\n      ')};
const F=async(L,n,opt)=>Parse.file(await Gen.hwpx(L,opt),n);
const A=await F(typed(),'a.hwpx'),A2=await F(Gen.spec(),'a.hwpx');
for(const [n,f] of T)o.push('자동 '+n+' '+run(A2,await F(Gen.spec(),'b.hwpx',{num:f})));
for(const [n,f] of T){o.push('손 둘다 '+n+' '+run(A,await F(typed(f,f),'b.hwpx')));o.push('손 본문만 '+n+' '+run(A,await F(typed(f),'b.hwpx')));o.push('손 각주만 '+n+' '+run(A,await F(typed(k=>k,f),'b.hwpx')))}
o.push('자동>손 '+run(A2,await F(typed(),'b.hwpx')));
return o.join('\n')}))});
