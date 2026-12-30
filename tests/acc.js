const good=`본 연구는 외부감사인의 특성이 재량적 발생액에 미치는 영향을 분석하였다. 감사시간이 길수록 이익조정은 감소하는 것으로 나타났다.
기업의 지배구조는 경영자의 의사결정에 영향을 미쳐 투자효율성을 높일 수 있다. 이러한 결과는 대리인 이론과 일치한다.
법인세 최고세율이 인하된 2009년 이후 3년간 유효세율은 평균 2.3%p 하락하였다. 할인율과 이자율, 환율은 외생변수로 가정하였다.
취업률과 성장률, 수익률은 한국은행 자료를 이용하였다. 법률상 요건을 충족하지 못할 확률은 낮다. 자율규제와 규율 기능은 보완적이다.
기업가 정신은 혁신의 원천이다. 시장가 기준으로 평가하면 전문가와 비전문가의 차이가 줄어든다. 물가 상승은 자산가에게 유리하다.
통제변수로는 기업규모, 부채비율, 총자산이익률을 포함하였다. 표본은 중소기업과 대기업 등으로 구성된다. 차등배당과 균등배당을 구분하였다.
실수 없는 신고를 돕기 위하여 국세청은 전자신고 제도를 운영한다. 납세자는 세무대리인을 통해 신고할 수 있다.
분석기간 중 상장폐지된 기업은 제외하였다. 이는 생존편의를 완화하기 위한 것이다. 이 때문에 표본의 크기가 줄었다.
회계연도 말 현재 유가증권시장에 상장된 기업을 대상으로 하였다. 2015년도 사업보고서를 이용하였다.
효과가 크지 않은 이유는 두 가지이다. 첫 번째 이유는 표본의 이질성이다. 두 번째 이유는 측정오차이다.
조세특례제한법 제7조와 법인세법 제52조 제1항을 근거로 한다. 소득세법상 양도소득은 분류과세된다.
연구자로서 독립성을 유지하였다. 세액공제를 확대함으로써 투자를 유도할 수 있다. 정책 수단으로써 활용된다.
이익이 증가하면 배당도 증가한다. 기업으로부터 받은 자료를 사용하였다. 자본으로 분류되는 신종자본증권이 늘었다.
비율은 0과 1 사이의 값을 가진다. 위험은 분산될 수 있다. 가설은 지지되었다. 모형과 표본이 달라도 결과는 같다.
정보비대칭이 심한 기업일수록 자본비용이 높다. 그 결과 기업가치가 하락한다. 이때 시장은 즉시 반응한다.
감사위원회의 전문성은 회계투명성을 높이는 역할을 한다. 그동안 선행연구는 이 문제를 다루지 않았다.
영업권 손상차손은 비용으로 인식한다. 최댓값과 최솟값의 차이가 크므로 상하위 1%를 조정하였다.
기준금리가 0.5%p 인상되면 주가는 평균 1.2% 하락한다. 약 30%의 기업이 배당을 하지 않았다.`;
const bad=[['몇일','며칠'],['연구를 할려고 한다','하려고'],['성장율이 높다','률'],['부채비률은 낮다','율'],['이자률이 오른다','율'],['회계년도 말','회계연도'],['최대값은 3이다','최댓값'],['영향을 줄수 있다',' '],['영향을 줄 수있다',' '],['효과이 크다','효과가'],['기업를 대상으로','기업을'],['비용가 증가했다','비용이'],['본논문은 의의가 있다',' '],['각기업의 자료',' '],['하기때문에 그렇다',' '],['이에따라 달라진다',' '],['정책에대한 연구',' '],['데이타를 모았다','데이터'],['비지니스 모델','비즈니스'],['재무재표를 분석','재무제표'],['회기분석 결과','회귀분석'],['되어진다','된다'],['보여지는 결과','보이는'],['약 30개 정도의 기업','약 30개'],['과반수 이상의 주주','과반수'],['10 % 수준',''],['값이 크다.그러나 작다','. '],['기업간 거래',' '],['연구중에 발견',' '],['제 5조에 따라',''],['역활을 한다','역할'],['생각컨대 이는','생각건대'],['두번째 가설',' '],['여러가지 이유',' '],['뿐만아니라 비용도',' '],['크지않다',' '],['경영자로써 판단한다','경영자로서'],['감사인 (외부감사인)은','인('],['영향을 을 미친다',null],['분석 분석 결과를','분석']];
const badEn=[['This paper provide a empirical evidence.','an '],['We examine the the effect.','the'],['These result suggest that','These results'],['The results shows that','results show'],['It is significant at 5%.','5% level'],['The goverment raised taxes.','government'],['regardless to size','regardless of'],['it affects to value','affects']];
const goodEn=`We examine whether an increase in audit hours affects earnings quality. The results show that a one-unit change in the tax rate is associated with a higher return on assets. These findings are consistent with agency theory. An hour of audit effort is costly. A European firm and a U.S. firm are compared. The coefficient is significant at the 1% level.`;
require('./srv.js')(async p=>{const r=await p.evaluate(([g,bad,ge,be])=>{const o=[];const run=t=>{const d=Parse.txt('제목\n'+t,'a.txt');return Rules.run(d).map(x=>[x.cat,x.from,x.to,x.why,d.blocks[x.block].text.slice(Math.max(0,x.s-8),x.e+8)])};
for(const x of run(g))o.push('오탐 '+x.join('|'));for(const x of run(ge))o.push('영문오탐 '+x.join('|'));let hit=0;for(const [t,w] of [...bad,...be]){const L=run(t+(/[a-z]\.?$/.test(t)?'':' 결과이다.'));const ok=L.some(x=>w===null||x[2]===w||(x[2]!==null&&x[2].includes(w)&&w));if(ok)hit++;else o.push('놓침 '+t+' '+JSON.stringify(L))}o.push('적중 '+hit+'/'+(bad.length+be.length));return o.join('\n')},[good,bad,goodEn,badEn]);console.log(r)});
