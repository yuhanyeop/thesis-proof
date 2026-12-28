/* 처음 열었을 때 보여 주는 예시 원고. 내용과 숫자는 모두 지어낸 것이다. */
const Sample = (() => {
  const bar = (vals, say = vals, w = 480, h = 272) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fff"/>${vals.map((v, i) => `<rect x="${54 + i * 68}" y="${h - 34 - v * 1.7}" width="40" height="${v * 1.7}" fill="#4a6fa5"/><text x="${74 + i * 68}" y="${h - 42 - v * 1.7}" font-size="17" font-family="sans-serif" text-anchor="middle" fill="#111">${(say[i] / 10).toFixed(1)}</text><text x="${74 + i * 68}" y="${h - 12}" font-size="16" font-family="sans-serif" text-anchor="middle" fill="#111">${2017 + i}</text>`).join('')}<path d="M34 14V${h - 34}H${w - 14}" stroke="#000" fill="none"/></svg>`);
  const F = { k: 'fig', img: { url: bar([60, 72, 81, 78, 96, 118]), pw: 480, ph: 272, wIn: 4.7, hIn: 2.66, hash: 'sample' } };
  const F2 = { k: 'fig', img: { url: bar([60, 72, 81, 78, 96, 118], [60, 72, 81, 87, 96, 118]), pw: 480, ph: 272, wIn: 4.7, hIn: 2.66, hash: 'sample2' } };
  const T1o = [['연도', '표본 수', '비율(%)'], ['2020', '412', '32.0'], ['2021', '431', '33.5'], ['2022', '444', '34.5'], ['합계', '1,287', '100.0']];
  const T1r = [['연도', '표본 수', '비율(%)'], ['2020', '412', '32.0'], ['2021', '431', '33.5'], ['2022', '444', '34.5'], ['합계', '1,278', '100.0']];
  const T2o = [['변수', '모형 1', '모형 2'], ['TAX', '-0.043***', '-0.038**'], ['', '(-2.87)', '(-2.11)'], ['SIZE', '0.012**', '0.011***'], ['', '(2.24)', '(1.78)'], ['LEV', '0.105***', '0.098***'], ['', '(4.02)', '(3.76)'], ['표본 수', '1,287', '1,287']];
  const T2r = T2o.map(r => [...r]); T2r.splice(4, 1); T2r[1][2] = '-0.083**'; T2r[5 - 1][1] = '0.105';
  const rows = [ // [종류, 원본, 수정본, 쪽]
    ['h', '조세회피가 기업가치에 미치는 영향', '조세회피가 기업가치에 미치는 영향', 1],
    ['h', '국문초록', '국문초록', 1],
    ['p', '본연구는 2020년부터 2022년까지 유가증권시장 상장기업을 대상으로 조세회피가 기업 가치에 미치는 영향을 분석하였다. 분석결과 조세회피 수준이 높을수록 기업가치는 유의하게 감소하였다. 이는 조세회피가 대리인 비용을 키우는 수단이 될수 있음을 뜻한다.', '본 연구는 2020년부터 2022년까지 유가증권시장 상장기업을 대상으로 조세회피가 기업 가치에 미치는 영향을 분석하였다. 분석 결과 조세회피 수준이 높을수록 기업가치는 유의하게 증가하였다. 이는 조세회피가 대리인 비용을 키우는 수단이 될 수 있음을 뜻한다.', 1],
    ['p', '주제어: 조세회피, 기업가치, 대리인 비용, 지배구조', '주제어: 조세회피, 기업가치, 대리인 비용, 지배구조', 1],
    ['h', 'Ⅰ. 서론', 'Ⅰ. 서론', 2],
    ['p', '기업의 조세회피는 현금유출을 줄여 주주의 부를 늘리는 역활을 한다. 그러나 Jensen and Meckling(1976)의 관점에서 보면 경영자는 조세회피를 사적 이익을 감추는 수단으로 쓸 수 있다. 홍길동(2018)은 국내 상장기업 자료를 이용하여 이 문제를 처음 다루었다.', '기업의 조세회피는 현금 유출을 줄여 주주의 부를 늘리는 역할을 한다. 그러나 Jensen and Meckling(1976)의 관점에서 보면 경영자는 조세회피를 사적 이익을 감추는 수단으로 쓸 수 있다. 홍길동(2018)은 국내 상장기업 자료를 이용하여 이 문제를 처음 다루었다.', 2],
    ['p', '본 연구의 공헌점은 다음과 같다. 첫째, 자기자본이익율이 아닌 시장가치로 기업가치를 측정하였다. 둘째, 지배구조에 따라 결과가 달라지는지 살펴보았다.', '본 연구의 공헌점은 다음과 같다. 첫째, 자기자본이익율이 아닌 시장가치로 기업가치를 측정하였다. 둘째, 지배구조에 따라 결과가 달라지는지 살펴보았다.', 2],
    ['h', 'Ⅱ. 선행연구와 가설', 'Ⅱ. 선행연구와 가설', 3],
    ['p', '조세회피와 기업가치의 관계는 지배구조에 따라 다르게 나타난다(Desai and Dharmapala, 2006; 성춘향 외, 2021). 조세특례제한법 제 7조의 감면을 이용한 기업은 유효세율이 낮게 측정되므로 별도로 통제한다.', '조세회피와 기업가치의 관계는 지배구조에 따라 다르게 나타난다(Desai & Dharmapala, 2006; 성춘향 외, 2021). 조세특례제한법 제 7조의 감면을 이용한 기업은 유효세율이 낮게 측정되므로 별도로 통제한다.', 3],
    ['p', '가설 1: 조세회피 수준이 높을수록 기업가치는 낮을 것이다.', '가설 1: 조세회피 수준이 높을수록 기업가치는 낮을 것이다.', 3],
    ['h', 'Ⅲ. 연구설계', 'Ⅳ. 연구설계', 3],
    ['p', '표본은 결산월이 12월인 비금융업 기업으로 한정하였다. 연도별 표본 분포는 <표 1>과 같다. 기업-년도 기준으로 모두 1,287개이다.', '표본은 결산월이 12월인 비금융업 기업으로 한정하였다. 연도별 표본 분포는 <표 1>과 같다. 기업-년도 기준으로 모두 1,287개이다.', 3],
    ['cap', '<표 1> 연도별 표본 분포', '<표 1> 연도별 표본 분포', 3], ['table', T1o, T1r, 3],
    ['p', '재량적 발생액은 Dechow et al.(1995)의 방법으로 추정하였다. 조세회피 수준은 [그림 1]처럼 해마다 높아졌다.', '재량적 발생액은 Dechow et al.(1995)의 방법으로 추정하였다. 조세회피 수준은 [그림 1]처럼 해마다 높아졌다.', 4],
    ['fig', F, null, 4], ['cap', '[그림 1] 연도별 조세회피 수준', null, 4],
    ['h', 'Ⅳ. 실증분석 결과', 'Ⅳ. 실증분석 결과', 4],
    ['p', '<표 2>는 회귀분석 결과이다. 모형 1에서 TAX의 회귀계수는 -0.043으로 1% 수준에서 유의한 음(-)의 값을 보여진다. 따라서 가설 1은 지지되었다.', '<표 2>는 회귀분석 결과이다. 모형 1에서 TAX의 회귀계수는 -0.034로 1% 수준에서 유의한 음(-)의 값을 보인다. 따라서 가설 1은 지지되었다.', 4],
    ['cap', '<표 2> 조세회피와 기업가치의 회귀분석', '<표2> 조세회피와 기업가치의 회귀분석', 5], ['table', T2o, T2r, 5],
    ['note', '주) 괄호 안은 t값이다. ***, **, *는 각각 1%, 5%, 10% 수준에서 유의함을 나타낸다.', '주) 괄호 안은 t값이다. ***, **, *는 각각 1%, 5%, 10% 수준에서 유의함을 나타낸다.', 5],
    ['p', '추가분석에서는 외국인 지분율을 기준으로 표본을 나누었다. 이몽룡(2019)과 같이 중위수를 기준으로 삼았으며 결과는 본 분석과 질적으로 같다.', '추가분석에서는 외국인 지분율을 기준으로 표본을 나누었다. 이몽룡(2019)과 같이 중위수를 기준으로 삼았으며 결과는 본 분석과 질적으로 같다. 다만 외국인 지분율이 낮은 집단에서는 데이타의 수가 적어 해석에 주의가 필요하다.', 5],
    ['fig', null, F2, 6], ['cap', null, '[그림 1] 연도별 조세회피 수준', 6],
    ['h', 'Ⅵ. 결론', 'Ⅵ. 결론', 6],
    ['p', '본 연구는 조세회피가 기업가치를 낮춘다는 증거를 제시한다. 이 결과는 과세당국과 투자자에게 시사점을 준다. 자료의 한계로 비상장기업을 다루지 못한 점은 후속연구의 과제로 남긴다.', '본 연구는 조세회피가 기업가치를 낮춘다는 증거를 제시한다. 이 결과는 과세당국과 투자자에게 시사점을 준다.', 6],
    ['h', '참고문헌', '참고문헌', 7],
    ['ref', '홍길동, 2017, 조세회피와 기업가치, 예시회계연구 12(3), 45-78.', '홍길동, 2017, 조세회피와 기업가치, 예시회계연구 12(3), 45-78.', 7],
    ['ref', '성춘향, 변학도, 2021, 지배구조와 세무전략, 예시세무연구 8(1), 101-130.', '성춘향, 변학도, 2021, 지배구조와 세무전략, 예시세무연구 8(1), 101-130.', 7],
    ['ref', 'Dechow, P. M., R. G. Sloan, and A. P. Sweeney, 1995, Detecting earnings management, The Accounting Review 70(2), 193-225.', 'Dechow, P. M., R. G. Sloan, and A. P. Sweeney, 1995, Detecting earnings management, The Accounting Review 70(2), 193-225.', 7],
    ['ref', 'Desai, M. A., and D. Dharmapala, 2006, Corporate tax avoidance and high-powered incentives, Journal of Financial Economics 79(1), 145-179.', 'Desai, M. A., and D. Dharmapala, 2006, Corporate tax avoidance and high-powered incentives, Journal of Financial Economics 79(1), 145-179.', 7],
    ['ref', 'Fama, E. F., and K. R. French, 1993, Common risk factors in the returns on stocks and bonds, Journal of Financial Economics 33(1), 3-56.', 'Fama, E. F., and K. R. French, 1993, Common risk factors in the returns on stocks and bonds, Journal of Financial Economics 33(1), 3-56.', 7],
    ['ref', 'Jensen, M. C., and W. H. Meckling, 1976, Theory of the firm: Managerial behavior, agency costs and ownership structure, Journal of Financial Economics 3(4), 305-360.', 'Jensen, M. C., and W. H. Meckling, 1976, Theory of the firm: Managerial behavior, agency costs and ownership structure, Journal of Financial Economics 3(4), 305-360.', 7],
    ['h', 'Abstract', 'Abstract', 8],
    ['p', 'This study examines the effect of tax avoidance on firm value using firms listed on the Korean stock market. We finds that tax avoidance is negatively associated with firm value. These result are consistent to agency theory.', 'This study examines the effect of tax avoidance on firm value using firms listed on the Korean stock market. We find that tax avoidance is negatively associated with firm value. These result are consistent to agency theory.', 8],
    ['p', 'Keywords: tax avoidance, firm value, agency cost', 'Keywords: tax avoidance, firm value, agency cost', 8]
  ];
  // [본문에서 이 말 뒤에, 원본 주석, 수정본 주석]. null이면 그쪽에는 없다
  const NOTES = [['늘리는', '국세청, 2022, 국세통계연보, 45면.', '국세청, 2022, 국세통계연보, 54면.'], ['시장가치로', '시장가치는 회계연도 말 종가로 계산하였다.', '시장가치는 회계연도 말 종가로 계산하였다.'], ['유효세율이', '유효세율은 법인세비용을 세전이익으로 나눈 값이다.', null], ['비금융업', '금융업은 재무제표의 구조가 달라 제외하였다.', '금융업은 재무제표의 구조가 달라 제외하였다.'], ['중위수를', '평균을 기준으로 나누어도 결과는 같다.', '평균을 기준으로 나누어도 결과는 같다.']];
  function make(k, name) {
    const used = new Set(), foot = []; used.n = 0;
    const doc = { name, type: 'sample', blocks: [], warn: [], pageKnown: true };
    for (const r of rows) {
      const v = r[k]; if (v === null) continue;
      const b = { i: doc.blocks.length, kind: ['table', 'fig'].includes(r[0]) ? r[0] : 'p', text: '', segs: [], soft: [], marks: [], page: r[3] };
      if (r[0] === 'table') { const T = Parse.tableBuf(v.map(w => w.map(t => ({ paras: [{ text: t, segs: [] }] })))); Object.assign(b, { text: T.b.text, cells: T.cells, nr: T.nr, nc: T.nc }); }
      else if (r[0] === 'fig') b.img = { ...v.img }; else b.text = v;
      if (r[0] === 'p') for (const n of NOTES) { const at = b.text.indexOf(n[0]); if (at < 0 || !n[k] || used.has(n)) continue; used.add(n); foot.push([n[k], r[3]]); b.marks.push({ at: at + n[0].length, num: foot.length, type: '각주' }); }
      doc.blocks.push(b);
    }
    for (const [t, p] of foot) doc.blocks.push({ i: doc.blocks.length, kind: 'fn', text: t, segs: [], soft: [], marks: [], page: p, num: ++used.n, fn: '각주 ' + used.n, sub: 0 });
    return Parse.classify(doc);
  }
  return { get: () => [make(1, '예시 원본.hwp'), make(2, '예시 수정본.hwp')] };
})();
