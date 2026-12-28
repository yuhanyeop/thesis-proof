/* 규칙 교정. 각 검사는 {block, s, e, from, to|null, cat, why, ask, whole}를 돌려준다.
   to가 null이면 자동으로 고칠 수 없는 확인 사항이다. */
const Rules = (() => {
  const final = c => { const k = c.charCodeAt(0) - 0xAC00; return k < 0 || k > 11171 ? -1 : k % 28; }; // 받침 번호, 0 없음, 4 ㄴ, 8 ㄹ
  const DEFAULT = { bracket: 'auto', tablePos: 'above', figPos: 'below', refOrder: 'ko', dpi: 200, longSent: 170, star: '10-5-1', dict: '' };

  /* [찾기, 바꾸기, 이유, 확인용?] : 찾기는 전부 g 붙임 */
  const S = '맞춤법', P = '띄어쓰기', F = '외래어', M = '문장부호', T = '전공 용어', Y = '문체';
  const LIST = [
    // 맞춤법
    [/됬/g, '됐', S, "'되었'이 줄면 '됐'입니다."], [/(?<![가-힣])않(되|된|될|됩)/g, '안 $1', S, "'아니'의 준말은 '안'입니다."],
    [/몇\s?일(?![가-힣]*\s?몇)/g, '며칠', S, "표준어는 '며칠'입니다."], [/할려(고|면|는)/g, '하려$1', S, "'하려'가 맞습니다."],
    [/함으로서/g, '함으로써', S, "수단이나 방법은 '으로써'입니다."], [/하므로써/g, '함으로써', S, "'함으로써'가 맞습니다."], [/([음됨임])으로서(?=\s)/g, '$1으로써', S, "수단이나 방법은 '으로써'입니다."],
    [/(변수|지표|기관|주체|주주|국가|정부|회사|투자자|연구자|경영자|감사인|납세자|납세의무자|대용치)로써(?=\s|,)/g, '$1로서', S, "자격이나 지위는 '로서'입니다.", 1], [/(기업|요인|수단|상품|자본|자산|모형|측정치임)으로써(?=\s|,)(?!\s*활용)/g, '$1으로서', S, "자격이면 '으로서', 수단이면 '으로써'입니다.", 1],
    [/역활/g, '역할', S, "'역할'이 맞습니다."], [/댓가/g, '대가', S, '한자어에는 사이시옷을 쓰지 않습니다.'], [/갯수/g, '개수', S, '한자어에는 사이시옷을 쓰지 않습니다.'], [/촛점/g, '초점', S, '한자어에는 사이시옷을 쓰지 않습니다.'], [/싯점/g, '시점', S, '한자어에는 사이시옷을 쓰지 않습니다.'], [/잇점/g, '이점', S, '한자어에는 사이시옷을 쓰지 않습니다.'], [/헛점/g, '허점', S, "'허점'이 맞습니다."], [/전셋가/g, '전세가', S, '한자어에는 사이시옷을 쓰지 않습니다.'],
    [/최대값/g, '최댓값', S, "사이시옷을 넣어 '최댓값'입니다."], [/최소값/g, '최솟값', S, "사이시옷을 넣어 '최솟값'입니다."], [/절대값/g, '절댓값', S, "사이시옷을 넣어 '절댓값'입니다."], [/대표값/g, '대푯값', S, "사이시옷을 넣어 '대푯값'입니다."], [/기대값/g, '기댓값', S, "사이시옷을 넣어 '기댓값'입니다."], [/근사값/g, '근삿값', S, "사이시옷을 넣어 '근삿값'입니다."], [/극대값/g, '극댓값', S, "사이시옷을 넣어 '극댓값'입니다."],
    [/요컨데/g, '요컨대', S, "'요컨대'가 맞습니다."], [/예컨데/g, '예컨대', S, "'예컨대'가 맞습니다."], [/생각컨대/g, '생각건대', S, "'생각건대'가 맞습니다."], [/일일히/g, '일일이', S, "'일일이'가 맞습니다."], [/꼼꼼이/g, '꼼꼼히', S, "'꼼꼼히'가 맞습니다."], [/깨끗히/g, '깨끗이', S, "'깨끗이'가 맞습니다."], [/더우기/g, '더욱이', S, "'더욱이'가 맞습니다."], [/일찌기/g, '일찍이', S, "'일찍이'가 맞습니다."], [/통털어/g, '통틀어', S, "'통틀어'가 맞습니다."],
    [/들어(났|난다|난\s|나는|나고|나며|나지|날\s)/g, '드러$1', S, "겉으로 나타난다는 뜻이면 '드러나다'입니다.", 1], [/받아드(리|려|린|릴|렸)/g, '받아들$1', S, "'받아들이다'가 맞습니다.", 0, m => m.replace('받아드리', '받아들이').replace('받아드려', '받아들여').replace('받아드린', '받아들인').replace('받아드릴', '받아들일').replace('받아드렸', '받아들였')],
    [/바램(?=[은이을과도]|\s)/g, '바람', S, "희망한다는 뜻은 '바람'입니다.", 1], [/서슴치/g, '서슴지', S, "'서슴지'가 맞습니다."], [/익숙치/g, '익숙지', S, "받침 ㄱ 뒤에서는 '하'가 통째로 줄어 '익숙지'입니다."], [/넉넉치/g, '넉넉지', S, "'넉넉지'가 맞습니다."], [/비로서(?=\s)/g, '비로소', S, "'비로소'가 맞습니다."], [/어짜피/g, '어차피', S, "'어차피'가 맞습니다."], [/유래없/g, '유례없', S, "비슷한 예가 없다는 뜻은 '유례없다'입니다."], [/짜집기/g, '짜깁기', S, "'짜깁기'가 맞습니다."], [/나뉘어(진|질|져|졌)/g, '나누어$1', S, "'나뉘다'에 '어지다'를 겹쳐 쓴 이중 피동입니다."], [/덮힌/g, '덮인', S, "'덮인'이 맞습니다."], [/왠만/g, '웬만', S, "'웬만'이 맞습니다."], [/오랫만/g, '오랜만', S, "'오랜만'이 맞습니다."], [/금새(?=\s)/g, '금세', S, "'금세'가 맞습니다."],
    [/(회계|사업|과세|결산|영업|학)년도/g, (m, a) => a === '학' ? m : a + '연도', S, "앞말과 합쳐진 말은 두음법칙에 따라 '연도'로 적습니다."], [/당해\s?년도/g, '당해 연도', S, "독립된 말은 '연도'입니다."], [/기업\s?([-–])\s?년(도)?/g, '기업$1연도', S, "'연도'로 적습니다."], [/(?<![\d가-힣])년도별/g, '연도별', S, "낱말 첫머리는 '연도'입니다."], [/(?<![\d가-힣])년간(?=\s)/g, '연간', S, "낱말 첫머리는 '연간'입니다.", 1],
    [/되어지(는|고|며|지|기)/g, '되$1', Y, "'되다'에 '어지다'를 겹친 이중 피동입니다."], [/되어진다/g, '된다', Y, '이중 피동입니다.'], [/되어졌/g, '되었', Y, '이중 피동입니다.'], [/되어진(?=\s)/g, '된', Y, '이중 피동입니다.'], [/되어질/g, '될', Y, '이중 피동입니다.'], [/되어짐/g, '됨', Y, '이중 피동입니다.'],
    [/보여지(는|고|며|지|기)/g, '보이$1', Y, "'보이다'에 '어지다'를 겹친 이중 피동입니다."], [/보여진다/g, '보인다', Y, '이중 피동입니다.'], [/보여졌/g, '보였', Y, '이중 피동입니다.'], [/보여진(?=\s)/g, '보인', Y, '이중 피동입니다.'], [/보여질/g, '보일', Y, '이중 피동입니다.'], [/쓰여지(는|고|며)/g, '쓰이$1', Y, '이중 피동입니다.'], [/쓰여진(?=\s)/g, '쓰인', Y, '이중 피동입니다.'], [/놓여진(?=\s)/g, '놓인', Y, '이중 피동입니다.'], [/불리워(지|진|졌)?/g, m => ({ 불리워지: '불리', 불리워진: '불린', 불리워졌: '불렸' })[m] || '불려', Y, "'불리다'가 맞습니다."],
    [/에\s?있어서(?=[\s,])/g, '에서', Y, "일본어 번역투입니다. '에서'로 충분합니다.", 1], [/함에\s?있어서?(?=[\s,])/g, '할 때', Y, '번역투입니다.', 1], [/에\s?다름\s?아니다/g, '와 다름없다', Y, '번역투입니다.', 1], [/(?<![가-힣])및\s등/g, '등', Y, "'및'과 '등'이 겹쳤습니다."], [/([가-힣]+)들\s?간의\s?상호\s?/g, '$1 간 ', Y, "'간'과 '상호'가 겹쳤습니다.", 1], [/(?<![가-힣])(매|각)\s([가-힣]+)마다/g, '$2마다', Y, "'$1'과 '마다'가 겹쳤습니다.", 1], [/약\s?(\d[\d,.]*\s?[가-힣%]{0,3})\s?(정도|가량|여)(?=[의로를이가\s])/g, '약 $1', Y, "'약'과 '$2'가 겹쳤습니다.", 1], [/과반수\s?이상/g, '과반수', Y, "'과반수'에 이미 '넘는다'는 뜻이 있습니다."],
    // 조사
    [/([가-힣])를(?=[\s,])/g, (m, a) => final(a) > 0 ? a + '을' : m, S, "받침 뒤에는 '을'을 씁니다."], [/(효과|결과|회사|변수|지표|가치|투자자|자료|연구|정보|규모|성과|차이|부채|조세|회계|제도|관계|요소|기회|보고서)(이|은|을|과)(?=\s)/g, (m, a, j) => a + { 이: '가', 은: '는', 을: '를', 과: '와' }[j], S, '받침 없는 말 뒤의 조사가 잘못되었습니다.'], [/(분석|이익|자본|비용|위험|비율|영향|모형|현금|가설|표본|기간|수준|정책|세금|세율|시장|기업|검증)(는|와)(?=\s)/g, (m, a, j) => a + { 는: '은', 와: '과' }[j], S, '받침 있는 말 뒤의 조사가 잘못되었습니다.'], [/(분석|이익|비용|위험|비율|영향|모형|현금|가설|표본|기간|수준|정책|세금|세율|검증)가(?=\s)/g, '$1이', S, "받침 있는 말 뒤에는 '이'를 씁니다."], [/(분석|비용|위험|영향|모형|현금|가설|표본|기간|수준|정책|세금|기업|시장|이익|자본)로(?=\s|부터)/g, '$1으로', S, "받침 있는 말 뒤에는 '으로'를 씁니다."],
    // 띄어쓰기
    [/([가-힣])(?<!(?<![가-힣])[실필발])수\s?(있|없)(?=[다는을었으고어음지습])/g, (m, a, b) => final(a) === 8 ? a + ' 수 ' + b : m, P, "의존명사 '수'는 앞뒤를 띄어 씁니다."], [/ 수(있|없)(?=[다는을었으고어음지습])/g, ' 수 $1', P, "'수' 뒤를 띄어 씁니다."], [/([가-힣])수밖에/g, (m, a) => final(a) === 8 ? a + ' 수밖에' : m, P, "의존명사 '수'는 띄어 씁니다."],
    [/(하는|되는|있는|없는|같은|높은|낮은|미치는|보이는|않는|[가-힣]할|[가-힣]될|[가-힣]한|[가-힣]된)것(?=[이은을과으도]|\s)/g, '$1 것', P, "의존명사 '것'은 띄어 씁니다."], [/것같(다|은|이|아)/g, '것 같$1', P, "'같다'는 띄어 씁니다."], [/기때문/g, '기 때문', P, "'때문'은 띄어 씁니다."], [/것때문/g, '것 때문', P, "'때문'은 띄어 씁니다."], [/뿐만아니라/g, '뿐만 아니라', P, "'아니라'를 띄어 씁니다."], [/뿐아니라/g, '뿐 아니라', P, "'아니라'를 띄어 씁니다."], [/(?<=[가-힣]지)않(?=[는은다을았고으])/g, ' 않', P, "'않다'는 앞말과 띄어 씁니다."], [/(?<=[가-힣]지)못(?=[하한할했])/g, ' 못', P, "'못하다'는 앞말과 띄어 씁니다."],
    [/(하는|되는|있는)등(?=[\s의을])/g, '$1 등', P, "의존명사 '등'은 띄어 씁니다."], [/([가-힣]{2,})등(?=[의을은이과]\s|\s)/g, (m, a) => /(평|균|고|중|초|차|대|동|열|우|일|이|삼|신호|형광|가로|월|특|훈|강|갈|상)$/.test(a) || final(a.at(-1)) === 8 && a.length < 3 ? m : a + ' 등', P, "열거하는 '등'은 띄어 씁니다.", 1],
    [/(?<![가-힣])본(연구|논문|장에|절에|고에)/g, '본 $1', P, "관형사 '본'은 띄어 씁니다."], [/(?<![가-힣])각(기업|국가|변수|집단|연도|산업|모형|가설)(?=[의은이을별에\s])/g, '각 $1', P, "관형사 '각'은 띄어 씁니다."], [/(?<![가-힣])전세계/g, '전 세계', P, "관형사 '전'은 띄어 씁니다."], [/(?<![가-힣])(첫|두|세|네)번째/g, '$1 번째', P, "단위 '번째'는 띄어 씁니다."], [/(?<![가-힣])(몇|여러|한|두|세|네)가지/g, '$1 가지', P, "단위 '가지'는 띄어 씁니다."], [/(?<![가-힣])그결과/g, '그 결과', P, "관형사 '그'는 띄어 씁니다."], [/(?<![가-힣])이 때(?=[\s,에])/g, '이때', P, "한 낱말이므로 붙여 씁니다."], [/(?<![가-힣])그 동안(?=[\s의에])/g, '그동안', P, '한 낱말이므로 붙여 씁니다.'], [/지난 해(?=[\s에의])/g, '지난해', P, '한 낱말이므로 붙여 씁니다.'],
    [/(?<=[가-힣)\]])및(?=\s)/g, ' 및', P, "'및'은 앞뒤를 띄어 씁니다."], [/(?<=[\s)\]])및(?=[가-힣A-Z])/g, '및 ', P, "'및'은 앞뒤를 띄어 씁니다."], [/([가-힣])에(의하여|의해|의한|따라|따른|따르면|대한|대해|대하여|관한|관하여|비해|비하여|미치는)(?=[\s,])/g, '$1에 $2', P, '앞말의 조사와 띄어 씁니다.'], [/([가-힣])(을|를)(통해|통하여|통한|위해|위하여|위한|이용하여|사용하여|대상으로)(?=[\s,])/g, '$1$2 $3', P, '앞말의 조사와 띄어 씁니다.'], [/([가-힣])로(인해|인한|인하여)(?=[\s,])/g, '$1로 $2', P, '앞말의 조사와 띄어 씁니다.'], [/([가-힣])(와|과)(같이|같은|함께|관련된|관련하여)(?=[\s,])/g, '$1$2 $3', P, '앞말의 조사와 띄어 씁니다.'],
    [/(기업|국가|집단|변수|산업|부처|업종|지역|개인|세대|표본|학교|대학|연도|상호|계층|시장)간(?=[의에]|\s)/g, '$1 간', P, "'사이'를 뜻하는 '간'은 띄어 씁니다."], [/(기간|회계기간|연구|진행|조사|분석|회기)중(?=[에의인]|\s)/g, '$1 중', P, "의존명사 '중'은 띄어 씁니다."], [/(분석|추정|측정|계산|산출|신고|취득|양도|처분|적용)시(?=에는?\s|에도|\s|,)/g, '$1 시', P, "의존명사 '시'는 띄어 씁니다."],
    [/제\s+(\d+)\s?(장|절|조|항|호|차|기|판|권)/g, '제$1$2', P, "'제'는 숫자에 붙여 씁니다."], [/제(\d+)\s+(조|항)(?=[의에은을와과\s,)])/g, '제$1$2', P, '조문 번호는 붙여 씁니다.'], [/(\d)\s+(%|％|퍼센트)/g, '$1$2', P, '숫자와 백분율 기호는 붙여 씁니다.'], [/(?<=\S) {2,}(?=\S)/g, ' ', P, '빈칸이 두 번 이상 들어갔습니다.'],
    // 외래어
    ...Object.entries({ 데이타: '데이터', 메세지: '메시지', 컨텐츠: '콘텐츠', 싸이클: '사이클', 리더쉽: '리더십', 파트너쉽: '파트너십', 멤버쉽: '멤버십', 스튜어드쉽: '스튜어드십', 오너쉽: '오너십', 매니져: '매니저', 벤쳐: '벤처', 스케쥴: '스케줄', 써비스: '서비스', 플랫홈: '플랫폼', 로얄티: '로열티', 비지니스: '비즈니스', 디지탈: '디지털', 글로발: '글로벌', 심포지움: '심포지엄', 레포트: '리포트', 센타: '센터', 프렌차이즈: '프랜차이즈', 헷지: '헤지', 헷징: '헤징', 모랄해저드: '모럴해저드', '모랄 해저드': '모럴 해저드', 판넬: '패널', 블럭: '블록', 바우쳐: '바우처', 에이젼시: '에이전시', 카타고리: '카테고리', 시뮬레이숀: '시뮬레이션', 커뮤니케이숀: '커뮤니케이션', 레버러지: '레버리지', 화이낸스: '파이낸스', 어플리케이션: '애플리케이션', 알고리듬: '알고리즘', 악세스: '액세스', 스탠다드: '스탠더드', 인센디브: '인센티브', 코퍼레이트거버넌스: '코퍼레이트 거버넌스' }).map(([a, b]) => [new RegExp(a, 'g'), b, F, `외래어 표기법에 따라 '${b}'입니다.`]),
    [/컨셉트?/g, '콘셉트', F, "외래어 표기법에 따라 '콘셉트'입니다."], [/네트웍(?!크)/g, '네트워크', F, "외래어 표기법에 따라 '네트워크'입니다."], [/타겟/g, '타깃', F, "외래어 표기법에 따라 '타깃'입니다."], [/캐피탈(?=[의이은을\s,)])/g, '캐피털', F, "외래어 표기법은 '캐피털'입니다. 회사 이름이면 그대로 두세요.", 1],
    // 전공 용어 오타
    ...Object.entries({ 재무재표: '재무제표', 제무제표: '재무제표', 대손충담금: '대손충당금', 충담금: '충당금', 충담부채: '충당부채', 손상챠손: '손상차손', 회기분석: '회귀분석', 회기모형: '회귀모형', 회기식: '회귀식', 회기계수: '회귀계수', 다중공산성: '다중공선성', 다중공선형성: '다중공선성', 통재변수: '통제변수', 종속변소: '종속변수', 지베구조: '지배구조', 조세특례재한법: '조세특례제한법', 한국체택: '한국채택', 이연범인세: '이연법인세', 제량적: '재량적', 재량적발생엑: '재량적발생액', 감가상각누게액: '감가상각누계액', 자기자본이익율: '자기자본이익률', 총자산이익율: '총자산이익률', 매출액이익율: '매출액이익률', 기획제정부: '기획재정부', 금융감독윈: '금융감독원', 국제회계기중: '국제회계기준', 상관관게: '상관관계', 유이수준: '유의수준', 내셍성: '내생성' }).map(([a, b]) => [new RegExp(a, 'g'), b, T, `'${b}'의 오타입니다.`]),
    [/(?<![가-힣])대차대조표/g, '재무상태표', T, "K-IFRS 도입 뒤 공식 명칭은 '재무상태표'입니다. 도입 전 자료를 말하는 경우라면 그대로 두세요.", 1], [/(?<![가-힣])고정자산/g, '비유동자산', T, "현행 회계기준 용어는 '비유동자산'입니다. 세법이나 옛 기준을 인용한 경우라면 그대로 두세요.", 1],
    // 문장부호
    [/(?<=[가-힣A-Za-z\d)])\s+([,.])(?=\s|$)/g, '$1', M, '마침표와 쉼표는 앞말에 붙입니다.'], [/(?<=[가-힣]다)\.(?=[가-힣A-Z])/g, '. ', M, '마침표 뒤를 띄어 씁니다.'], [/(?<=[가-힣]),(?=[가-힣])/g, ', ', M, '쉼표 뒤를 띄어 씁니다.'], [/,{2,}/g, ',', M, '쉼표가 겹쳤습니다.'], [/(?<!\.)\.\.(?!\.)/g, '.', M, '마침표가 겹쳤습니다.'], [/([(\[])\s+(?=\S)/g, '$1', M, '여는 괄호 안쪽은 붙여 씁니다.'], [/(?<=\S)\s+([)\]])/g, '$1', M, '닫는 괄호 안쪽은 붙여 씁니다.'], [/([가-힣]) \((?!단위)(?=[A-Za-z가-힣]|(?:19|20)\d\d)/g, '$1(', M, '괄호는 앞말에 붙여 씁니다.'], [/。/g, '.', M, '우리말 마침표가 아닙니다.'], [/，/g, ',', M, '전각 쉼표입니다.'], [/(\d)\s+~\s+(\d)/g, '$1~$2', M, '물결표는 앞뒤를 붙여 씁니다.'],
    [/(?<![가-힣])([가-힣]{2,}) \1(?= )/g, (m, a) => /^(하나|가지|각각|매우|서로|점점|차츰|조금|거듭|아주)$/.test(a) ? m : a, S, '같은 낱말이 잇달아 나옵니다.'], [/([가-힣]{2,}(?:을|를|은|는|에서|으로))\1/g, '$1', S, '같은 말이 겹쳤습니다.']
  ];
  const E1 = '영문';
  const typo = { emprical: 'empirical', emperical: 'empirical', goverment: 'government', corparate: 'corporate', corporte: 'corporate', managment: 'management', enviroment: 'environment', seperate: 'separate', occured: 'occurred', refered: 'referred', recieve: 'receive', explantory: 'explanatory', accural: 'accrual', accurals: 'accruals', regresion: 'regression', signifcant: 'significant', siginificant: 'significant', significanty: 'significantly', leverge: 'leverage', hypothesys: 'hypothesis', relevent: 'relevant', consistant: 'consistent', independant: 'independent', dependant: 'dependent', furthemore: 'furthermore', therfore: 'therefore', analyis: 'analysis', invesment: 'investment', investers: 'investors', finanical: 'financial', aquisition: 'acquisition', performace: 'performance', wheter: 'whether', whith: 'with', reasearch: 'research', prefered: 'preferred', benifit: 'benefit', benifits: 'benefits', sampel: 'sample', avoidence: 'avoidance', govenance: 'governance', shareholer: 'shareholder', auditer: 'auditor', earings: 'earnings' };
  const EN = [
    [new RegExp('\\b(' + Object.keys(typo).join('|') + ')\\b', 'gi'), m => { const t = typo[m.toLowerCase()]; return /^[A-Z]/.test(m) ? t[0].toUpperCase() + t.slice(1) : t; }, E1, '철자 오류입니다.'],
    [/\b([Aa]) (?=[aeio][a-z]|u(?!ni|se|su|ti|ro|biq)[a-z])(?!one\b|once\b|eu)/g, '$1n ', E1, "모음 소리 앞에는 'an'입니다."], [/\b([Aa])n (?=[bcdfgjklmnpqrstvwyz][a-z]{2,}|uni|use|one\b|eu)/g, '$1 ', E1, "자음 소리 앞에는 'a'입니다."],
    [/\b([A-Za-z]+) \1\b/g, (m, a) => /^(that|had|very)$/i.test(a) ? m : a, E1, '같은 낱말이 잇달아 나옵니다.'], [/\binformations\b/g, 'information', E1, '셀 수 없는 명사입니다.'], [/\bevidences\b/g, 'evidence', E1, '셀 수 없는 명사입니다.'], [/\bresearches\b/g, 'research', E1, "명사라면 'research' 또는 'studies'입니다.", 1], [/\bdatas\b/g, 'data', E1, "'data'가 이미 복수형입니다."],
    [/\bconsistent to\b/g, 'consistent with', E1, "'consistent with'입니다."], [/\b(is|are) consist(s)? of\b/g, (m, a) => a === 'is' ? 'consists of' : 'consist of', E1, "'consist'는 수동태로 쓰지 않습니다."], [/\bdiscuss(es|ed)? about\b/g, 'discuss$1', E1, "'discuss' 뒤에는 전치사가 오지 않습니다."], [/\bregardless to\b/g, 'regardless of', E1, "'regardless of'입니다."], [/\baffect(s|ed)? (to|on)\b/g, 'affect$1', E1, "'affect'는 목적어를 바로 받습니다."], [/\bmore better\b/g, 'better', E1, '비교급이 겹쳤습니다.'], [/\bas following\b/g, 'as follows', E1, "'as follows'입니다."], [/\b([Tt]hese) (result|study|finding|variable)\b/g, '$1 $2s', E1, '복수형이어야 합니다.', 0, m => m.replace(/studys$/, 'studies')], [/\b([Tt])his (results|findings|variables|studies)\b/g, '$1hese $2', E1, "복수 명사 앞은 'these'입니다."], [/\b(results) (shows|indicates|suggests|implies)\b/g, (m, a, v) => a + ' ' + ({ implies: 'imply' }[v] || v.slice(0, -1)), E1, '주어가 복수입니다.'], [/\b(study|paper|analysis) (examine|investigate|find|show|suggest|provide|analyze)\b/g, '$1 $2s', E1, '주어가 단수입니다.', 1], [/\bsignificant at (\d+)%(?! level)/g, 'significant at the $1% level', E1, "'at the N% level'이 관용 표현입니다."], [/ ,/g, ',', E1, '쉼표는 앞말에 붙입니다.'], [/(?<=[a-z]),(?=[A-Za-z])/g, ', ', E1, '쉼표 뒤를 띄어 씁니다.'], [/(?<=[a-z]{2})\.(?=[A-Z][a-z])/g, '. ', E1, '마침표 뒤를 띄어 씁니다.'], [/(?<=\S) {2,}(?=\S)/g, ' ', P, '빈칸이 두 번 이상 들어갔습니다.'], [/(?<=[a-z])\((?=[A-Za-z\d])/g, ' (', E1, '영문에서는 괄호 앞을 띄어 씁니다.']
  ];

  /* 률과 율 */
  function rate(t, hit) {
    for (const m of t.matchAll(/[가-힣]{2,}?[률율](?=[은이을의과도로만에]|[\s,.)\]]|$)/g)) {
      const w = m[0], ch = w.at(-1), f = final(w.at(-2)), good = f === 0 || f === 4 ? '율' : '률';
      if (ch !== good && !(w.length === 3 && /^[김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국여은편용]/.test(w) && !/(수익|성장|이익|취업|실업|할인|이자|증가|환급|지분|세금|점유|응답|하락|상승|보유|가입|적립)/.test(w))) hit(m.index + w.length - 1, m.index + w.length, good, S, f === 0 || f === 4 ? "모음이나 ㄴ 받침 뒤에는 '율'입니다." : "ㄴ을 뺀 받침 뒤에는 '률'입니다.");
    }
  }
  const JOSA = /(으로써|으로서|에서는|에게는|으로는|이라는|에서|에게|으로|까지|부터|보다|처럼|이나|라는|에는|에도|와의|과의|이란|이다|이며|이고|은|는|이|가|을|를|의|에|와|과|로|도|만|란)$/;
  const stem = w => w.length > 2 ? w.replace(JOSA, '') : w;

  function run(doc, opt = {}) {
    const o = { ...DEFAULT, ...opt }, out = [], B = doc.blocks;
    const add = (b, s, e, to, cat, why, x = {}) => out.push({ src: 'rule', block: b.i, s, e, from: b.text.slice(s, e), to, cat, why, ask: to === null, ...x });
    const dict = (o.dict || '').split('\n').map(l => l.split(/\s*(?:→|->|=>|=)\s*/)).filter(p => p.length === 2 && p[0].trim());

    /* 1. 문단마다 */
    for (const b of B) {
      if (b.kind === 'fig') continue;
      const t = b.text;
      for (const [a, z] of dict) for (let p = t.indexOf(a.trim()); p >= 0; p = t.indexOf(a.trim(), p + a.trim().length)) if (!(z.includes(a.trim()) && t.substr(p - z.indexOf(a.trim()), z.length) === z)) add(b, p, p + a.trim().length, z.trim(), '우리 용어집', '직접 등록한 용어입니다.', { pri: 5 });
      if (b.kind === 'ref') {
        for (const m of t.matchAll(/(?<=\S) {2,}(?=\S)/g)) add(b, m.index, m.index + m[0].length, ' ', P, '빈칸이 두 번 이상 들어갔습니다.');
        continue;
      }
      const isTable = b.kind === 'table';
      const apply = L => {
        for (const [re, rep, cat, why, ask, fix] of L) {
          if (isTable && (cat === M || cat === Y || /빈칸/.test(why))) continue;
          re.lastIndex = 0;
          for (const m of t.matchAll(re)) {
            let to = fix ? fix(typeof rep === 'string' ? m[0].replace(new RegExp(re.source, re.flags), rep) : m[0]) : typeof rep === 'string' ? rep.replace(/\$(\d)/g, (_, k) => m[k] || '') : rep(...m);
            if (fix && to === m[0]) to = fix(m[0]);
            if (to === m[0] || /[\t\n]/.test(m[0])) continue;
            let s = m.index, e = s + m[0].length, from = m[0];
            while (from.length && to.length && from[0] === to[0] && !/[가-힣A-Za-z]/.test(from[0])) { from = from.slice(1); to = to.slice(1); s++; }
            if (cat === P && from.replace(/\s/g, '') === to.replace(/\s/g, '')) { // 띄어쓰기는 바뀌는 자리만
              const at = []; let x = 0, y = 0;
              while (x < from.length || y < to.length) { const f = from.slice(x).match(/^\s*/)[0], g = to.slice(y).match(/^\s*/)[0]; if (f !== g) at.push([s + x, s + x + f.length, g]); x += f.length + 1; y += g.length + 1; }
              for (const [a, z, g] of at) if (!(b.soft || []).includes(a)) add(b, a, z, g, cat, why, ask ? { soft: 1 } : {});
            } else add(b, s, e, to, cat, why.replace(/\$(\d)/g, (_, k) => m[k] || ''), ask ? { soft: 1 } : {});
          }
        }
      };
      if (b.lang === 'en') { if (!isTable) apply(EN); continue; }
      apply(LIST); rate(t, (s, e, to, c, w) => add(b, s, e, to, c, w));
      if (b.kind !== 'p' && b.kind !== 'fn') continue;
      if (t.length > 40 && /[가-힣]다\s*$/.test(t) && b.kind === 'p') add(b, t.trimEnd().length, t.trimEnd().length, '.', M, '문장 끝에 마침표가 없습니다.');
      const st = []; const pair = { ')': '(', ']': '[', '」': '「', '』': '『', '〉': '〈', '》': '《', '”': '“', '’': '‘' };
      for (let i = 0; i < t.length; i++) {
        const c = t[i]; if ('([「『〈《“'.includes(c)) st.push([c, i]);
        else if (pair[c] && !(c === '’' || '〉》'.includes(c) && !t.includes(pair[c]))) { const k = st.map(x => x[0]).lastIndexOf(pair[c]); if (k >= 0) st.splice(k, 1); else if (!(c === ')' && /(^|\s|,)[\dⅠ-Ⅹ가-하a-z]{1,2}$/.test(t.slice(Math.max(0, i - 3), i)))) add(b, i, i + 1, null, M, `'${c}'의 여는 짝이 없습니다.`); }
      }
      for (const [c, i] of st) add(b, i, i + 1, null, M, `'${c}'의 닫는 짝이 없습니다.`);
      let p = 0; for (const s of t.split(/(?<=[다요]\.)\s+/)) { if (s.length > o.longSent) add(b, t.indexOf(s, p), t.indexOf(s, p) + Math.min(s.length, 14), null, Y, `한 문장이 ${s.length}자입니다. 둘로 나누는 편이 읽기 좋습니다.`, { minor: 1 }); p += s.length; }
      const me = t.match(/(?<![가-힣])(나는|내가|우리는|필자는|필자가)(?=\s)/); if (me) add(b, me.index, me.index + me[0].length, me[0].endsWith('가') ? '본 연구가' : '본 연구는', Y, "논문에서는 '본 연구'가 일반적입니다.", { soft: 1 });
    }
    consistency(doc, add); captions(doc, add, o); tables(doc, add, o); citations(doc, add, o); structure(doc, add);
    return tidy(out);
  }

  /* 겹치는 항목 정리: 고칠 수 있는 것, 범위가 넓은 것을 먼저 남긴다 */
  function tidy(items) {
    const by = new Map(), keep = [];
    for (const x of items) { if (!by.has(x.block)) by.set(x.block, []); by.get(x.block).push(x); }
    for (const L of by.values()) {
      L.sort((a, b) => (b.pri || 0) - (a.pri || 0) || (a.to === null) - (b.to === null) || (b.e - b.s) - (a.e - a.s));
      const used = [];
      for (const x of L) {
        if (x.whole) { keep.push(x); continue; }
        if (used.some(u => x.s < u.e && u.s < x.e || x.s === u.s && x.e === u.e || (x.s === x.e || u.s === u.e) && x.s <= u.e && u.s <= x.e)) continue;
        used.push(x); keep.push(x);
      }
    }
    return keep.sort((a, b) => a.block - b.block || a.s - b.s);
  }

  /* 2. 문서 전체 통일 */
  const GROUPS = [
    ['유의성 표현', [['유의한', /유의한(?=\s)/g], ['유의미한', /유의미한(?=\s)/g], ['유의적인', /유의적인(?=\s)/g]]],
    ['회계기준 약칭', [['K-IFRS', /K-IFRS/g], ['KIFRS', /(?<![-A-Z])KIFRS/g], ['K-ifrs', /K-ifrs/g]]],
    ['가설 검증 용어', [['가설검증', /가설\s?검증/g], ['가설검정', /가설\s?검정/g]]],
    ['금액 단위', [['억 원', /(?<=\d)억 원/g], ['억원', /(?<=\d)억원/g]]], ['금액 단위', [['만 원', /(?<=\d)만 원/g], ['만원', /(?<=\d)만원/g]]], ['금액 단위', [['조 원', /(?<=\d)조 원/g], ['조원', /(?<=\d)조원/g]]],
    ['유의확률 표기', [['p<', /(?<![A-Za-z])p\s?[<＜]/g], ['P<', /(?<![A-Za-z])P\s?[<＜]/g]]],
    ['이분산 용어', [['heteroskedasticity', /heteroskedasticity/gi], ['heteroscedasticity', /heteroscedasticity/gi]]],
    ['물결표와 붙임표', [['~', /(?<=(?:19|20)\d\d년?)~(?=(?:19|20)\d\d)/g], ['-', /(?<=[^(]\s?(?:19|20)\d\d)-(?=(?:19|20)\d\d년)/g]]]
  ];
  function consistency(doc, add) {
    const T = doc.blocks.filter(b => ['p', 'h', 'cap', 'fn', 'note'].includes(b.kind));
    for (const [name, forms] of GROUPS) {
      const hits = forms.map(([f, re]) => [f, T.flatMap(b => [...b.text.matchAll(re)].map(m => [b, m.index, m.index + m[0].length]))]).filter(h => h[1].length);
      if (hits.length < 2) continue; hits.sort((a, b) => b[1].length - a[1].length);
      for (const [f, L] of hits.slice(1)) for (const [b, s, e] of L) add(b, s, e, b.text.slice(s, e).replace(/^.*$/, hits[0][0]), '용어 통일', `${name}이 섞여 있습니다. '${hits[0][0]}' ${hits[0][1].length}번, '${f}' ${L.length}번 나옵니다.`, { soft: 1 });
    }
    // 띄어쓴 말과 붙여 쓴 말이 섞인 합성어
    const solo = new Map(), pair = new Map(), H = /^[가-힣]{2,}$/;
    for (const b of T) {
      if (b.lang === 'en') continue;
      const w = [...b.text.matchAll(/[가-힣]+/g)];
      w.forEach((m, i) => {
        const s = stem(m[0]); if (s.length >= 4) (solo.get(s) || solo.set(s, []).get(s)).push([b, m.index]);
        const n = w[i + 1]; if (!n || !H.test(m[0]) || m[0].length > 5 || b.text.slice(m.index + m[0].length, n.index) !== ' ') return;
        const k = stem(n[0]); if (k.length < 2) return; const j = m[0] + k;
        (pair.get(j) || pair.set(j, []).get(j)).push([b, m.index, m[0].length]);
      });
    }
    for (const [j, L] of pair) {
      const U = solo.get(j); if (!U || U.length + L.length < 3 || j.length > 8) continue; const a = L[0][2], open = j.slice(0, a) + ' ' + j.slice(a);
      if (JOSA.test(j.slice(0, a)) && /[은는을를의에]$/.test(j.slice(0, a))) continue;
      const why = `같은 말의 띄어쓰기가 섞여 있습니다. '${j}' ${U.length}번, '${open}' ${L.length}번 나옵니다.`;
      if (U.length > L.length) for (const [b, s, n] of L) add(b, s + n, s + n + 1, '', '용어 통일', why, { soft: 1 });
      else for (const [b, s] of U) add(b, s + a, s + a, ' ', '용어 통일', why, { soft: 1 });
    }
    // 종결 어미
    const P1 = doc.blocks.filter(b => b.kind === 'p' && b.lang === 'ko'), f = re => P1.flatMap(b => [...b.text.matchAll(re)].map(m => [b, m.index, m.index + m[0].length]));
    const ha = f(/[가-힣]+(?:습니다|입니다|합니다|됩니다)(?=[.\s])/g), da = f(/[가-힣]+(?<!니)다(?=\.)/g);
    if (ha.length && da.length > ha.length) for (const [b, s, e] of ha.slice(0, 30)) add(b, s, e, null, Y, `본문은 '~다'로 끝나는데 여기만 높임말입니다.`);
    const us = f(/\b(analyze|behavior|labor|center|favor)\w*/gi), en = doc.blocks.filter(b => b.lang === 'en' && b.kind === 'p');
    const g = re => en.flatMap(b => [...b.text.matchAll(re)].map(m => [b, m.index, m.index + m[0].length])); const am = g(/\b(analyz|behavior|labor\b|center)\w*/gi), br = g(/\b(analys(?:e|ed|ing)\b|behaviour|labour|centre)\w*/gi);
    if (am.length && br.length) for (const [b, s, e] of am.length >= br.length ? br : am) add(b, s, e, null, E1, '미국식과 영국식 철자가 섞여 있습니다.');
  }

  /* 3. 표와 그림 */
  const MENT = /([<〈＜\[［]?)\s*(표|그림|Table|Figure|Fig\.)\s*((?:[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩA-Z][-–.]?)?\d+(?:[-–.]\d+)*)(\s*[>〉＞\]］]?)/g;
  const norm = n => n.replace(/[–.]/g, '-');
  function inventory(doc) {
    const B = doc.blocks, caps = B.filter(b => b.kind === 'cap'), objs = B.filter(b => b.kind === 'table' && b.nr > 1 || b.kind === 'fig');
    const taken = new Set(), list = [];
    const near = (i, d) => { for (let k = i + d, n = 0; k >= 0 && k < B.length && n < 3; k += d, n++) { if (B[k].kind === 'cap') return B[k]; if (B[k].kind === 'p' && B[k].text.length > 45 || B[k].kind === 'h' || B[k].kind === 'table' || B[k].kind === 'fig') return null; } return null; };
    for (const x of objs) {
      const want = x.kind === 'fig' ? '그림' : '표', up = near(x.i, -1), dn = near(x.i, 1);
      const ok = c => c && !taken.has(c.i) && c.cap.type === want;
      const c = want === '표' ? ok(up) ? up : ok(dn) ? dn : null : ok(dn) ? dn : ok(up) ? up : null;
      if (c) taken.add(c.i);
      list.push({ obj: x, type: want, cap: c, pos: c ? c.i < x.i ? 'above' : 'below' : null });
    }
    for (const c of caps) if (!taken.has(c.i)) list.push({ obj: null, type: c.cap.type, cap: c, pos: null });
    const ment = {};
    for (const b of B) if (['p', 'fn', 'note'].includes(b.kind)) for (const m of b.text.matchAll(MENT)) { const k = (/^(그림|Fig)/.test(m[2]) ? '그림' : '표') + norm(m[3]); (ment[k] ||= []).push({ b, s: m.index, e: m.index + m[0].trimEnd().length, m }); }
    for (const x of list) if (x.cap) x.ment = ment[x.type + norm(x.cap.cap.num)] || [];
    list.sort((a, b) => (a.obj || a.cap).i - (b.obj || b.cap).i);
    return { list, ment };
  }
  function captions(doc, add, o) {
    const C = '표와 그림', { list, ment } = inventory(doc), known = new Set();
    for (const type of ['표', '그림']) {
      const L = list.filter(x => x.type === type && x.cap), seen = new Map(); let last = null;
      const style = new Map(); for (const x of L) { const c = x.cap.cap, k = c.open + '|' + (c.gap ? ' ' : '') + '|' + c.close; style.set(k, (style.get(k) || 0) + 1); }
      let best = [...style].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (o.bracket !== 'auto' && best) best = { '<': '<| |>', '〈': '〈| |〉', '[': '[| |]', '': '| |' }[o.bracket] || best;
      for (const x of L.sort((a, b) => a.cap.i - b.cap.i)) {
        const c = x.cap.cap, b = x.cap, n = norm(c.num), pre = b.text.match(/^\s*/)[0].length; known.add(type + n); if (b.head) { last = n; continue; }
        const eng = /[A-Za-z]/.test(c.word);
        if (seen.has(n + eng)) add(b, pre, c.end, null, C, `${type} ${c.num} 번호가 두 번 나옵니다. 앞의 것은 '${seen.get(n + eng)}'입니다.`);
        else {
          const m = n.match(/^(.*?)(\d+)$/), l = last && last.match(/^(.*?)(\d+)$/);
          if (!eng && !seen.size && /^\d+$/.test(n) && +n !== 1) add(b, pre, c.end, null, C, `첫 ${type} 번호가 ${c.num}입니다. 1번이 빠졌는지 보세요.`);
          if (!eng && l && m[1] === l[1] && +m[2] !== +l[2] + 1) add(b, pre, c.end, null, C, `번호가 건너뛰었습니다. 바로 앞은 ${type} ${last}입니다.`);
          if (!eng) last = n;
        }
        seen.set(n + eng, c.title.slice(0, 20) || '제목 없음');
        const [op, gp, cl] = best.split('|'), k = c.open + '|' + (c.gap ? ' ' : '') + '|' + c.close;
        if (k !== best && !eng) add(b, pre, c.end - (b.text.slice(0, c.end).match(/\s*$/)[0].length), op + c.word + gp + c.num + cl, C, `${type} 제목 표기가 다른 곳과 다릅니다. '${op}${type}${gp}1${cl}' 모양이 기준입니다.`);
        if (!c.title && b.text.length < 14) { const nx = doc.blocks[b.i + 1]; if (!nx || nx.kind !== 'p' || nx.text.length > 60) add(b, pre, c.end, null, C, `${type} ${c.num}에 제목 글이 없습니다.`); }
        if (/[.]\s*$/.test(c.title) && !eng) { const e = b.text.trimEnd().length; add(b, e - 1, e, '', C, '제목 끝에는 마침표를 찍지 않습니다.'); }
        const want = type === '표' ? o.tablePos : o.figPos;
        if (x.obj && want !== 'any' && x.pos !== want) add(b, 0, 0, null, C, `${type} 제목이 ${type} ${x.pos === 'above' ? '위' : '아래'}에 있습니다. ${type} 제목은 ${want === 'above' ? '위' : '아래'}에 두는 설정입니다.`, { whole: 1 });
        if (!x.obj && doc.type !== 'txt' && !(doc.type === 'pdf')) add(b, 0, 0, null, C, type === '그림' ? '제목만 있고 가까이에 그림이 보이지 않습니다. 그림이 빠졌거나 선으로 그린 도형일 수 있습니다.' : '제목만 있고 가까이에 표가 보이지 않습니다. 표가 빠졌거나 그림으로 붙였을 수 있습니다.', { whole: 1 });
        const at = (x.obj || b).i;
        if (!x.ment.length) { if (!eng) add(b, 0, 0, null, C, `${type} ${c.num}: 본문에서 한 번도 언급하지 않습니다.`, { whole: 1 }); }
        else {
          const f = x.ment[0].b, gap = doc.blocks.slice(Math.min(at, f.i), Math.max(at, f.i)).filter(q => q.kind === 'p').length, pg = doc.pageKnown && f.page && b.page ? Math.abs(b.page - f.page) : 0;
          if (f.i > at && gap > 2) add(b, 0, 0, null, C, `본문이 언급하기 전에 ${type}가 먼저 나옵니다. 첫 언급은 ${Parse.where(doc, f)}입니다.`.replace('그림가', '그림이'), { whole: 1 });
          else if (pg >= 2 || gap > 8) add(b, 0, 0, null, C, `첫 언급에서 ${pg >= 2 ? pg + '쪽' : gap + '문단'} 떨어져 있습니다. 첫 언급은 ${Parse.where(doc, f)}입니다. 가까이 옮기는 편이 좋습니다.`, { whole: 1 });
        }
        if (best && !eng) for (const q of x.ment) {
          const has = q.m[1] || q.m[4].trim(); if (/[A-Z]/.test(q.m[2])) continue;
          const good = op + q.m[2] + gp + q.m[3] + cl, now = q.b.text.slice(q.s, q.e); const s = q.s + (now.length - now.trimStart().length);
          if (now.trim() !== good && (has || op)) add(q.b, s, q.e, good, C, `본문 언급을 제목과 같은 모양으로 맞춥니다.`);
        }
      }
      for (const x of list.filter(x => x.type === type && !x.cap && x.obj)) {
        const b = x.obj; if (type === '표' && (b.nr < 3 || b.nc < 2 || b.text.length < 40)) continue;
        if (doc.type === 'pdf' && type === '표') continue;
        add(b, 0, 0, null, C, `${type === '표' ? '표' : '그림'} 번호와 제목이 없습니다.`, { whole: 1 });
      }
      for (const k in ment) if (k.startsWith(type) && L.length && !known.has(k)) for (const q of ment[k]) { const other = doc.blocks[q.b.i].text.slice(Math.max(0, q.s - 25), q.s); if (!/\d{4}\)?의?\s*$|연구의\s*$/.test(other)) add(q.b, q.s, q.e, null, C, `${type} ${k.slice(type.length)}번은 원고에 없습니다.`); }
    }
    for (const x of list) if (x.type === '그림' && x.obj) {
      const g = x.obj.img || {}; if (g.pw && g.wIn) {
        const dpi = Math.round(g.pw / g.wIn); if (dpi < o.dpi) add(x.obj, 0, 0, null, C, `해상도가 약 ${dpi}dpi입니다. 기준 ${o.dpi}dpi보다 낮아 인쇄하면 흐릴 수 있습니다. 원본 그림을 요청하세요.`, { whole: 1 });
        if (g.ph && g.hIn && !g.crop && doc.type === 'docx') { const r = (g.wIn / g.hIn) / (g.pw / g.ph); if (r < .9 || r > 1.11) add(x.obj, 0, 0, null, C, `그림의 가로세로 비율이 원본과 달라 ${r > 1 ? '옆으로 늘어나' : '위아래로 늘어나'} 보입니다.`, { whole: 1 }); }
      }
    }
  }
  const num = s => { const m = s.replace(/[−–△▲]/g, '-').replace(/\s/g, '').match(/^\(?(-?)\(?([\d,]*\.?\d+)\)?(\*{0,4})\)?$/); return m ? { v: (m[1] ? -1 : 1) * parseFloat(m[2].replace(/,/g, '')), stars: m[3].length, paren: /^[(\[]/.test(s.trim()), dec: (m[2].split('.')[1] || '').length, raw: s.trim() } : null; };
  function tables(doc, add, o) {
    const C = '숫자 검산', { list } = inventory(doc);
    for (const x of list) {
      const b = x.obj; if (!b || b.kind !== 'table') continue;
      const grid = {}; for (const c of b.cells) { const raw = b.text.slice(c.s, c.e); grid[c.r + ',' + c.c] = { ...c, raw, n: num(raw.replace(/＊/g, '*')) }; }
      const note = [doc.blocks[b.i + 1], doc.blocks[b.i + 2], doc.blocks[b.i + 3]].filter(q => q && (q.kind === 'note' || /t값|t-|\*/.test(q.text) && q.text.length < 300)).map(q => q.text).join(' ') + (x.cap?.text || '') + b.text.slice(-300);
      const isT = /t\s?[-–]?\s?(값|통계|value|stat)/i.test(note) && !/표준오차|standard error|p\s?[-–]?\s?값/i.test(note), isZ = /z\s?[-–]?\s?(값|통계|value|stat)/i.test(note);
      // 별표와 t값
      if (isT || isZ) for (const k in grid) {
        const c = grid[k]; if (!c.n || c.n.paren) continue;
        let t = grid[(c.r + 1) + ',' + c.c]; if (!t?.n?.paren) t = grid[c.r + ',' + (c.c + 1)];
        if (!t?.n?.paren) { const m = c.raw.match(/\(\s*(-?[\d.]+)\s*\)/); if (!m) continue; }
        if (!t?.n?.paren) continue;
        const a = Math.abs(t.n.v); if (a > 1000) continue;
        const lv = o.star === '5-1-0.1' ? [1.96, 2.576, 3.291] : [1.645, 1.96, 2.576], need = lv.filter(z => a >= z).length, edge = lv.some(z => Math.abs(a - z) < .06);
        const st = Math.max(c.n.stars, t.n.stars); if (st !== need && !edge) add(b, c.s, c.e, null, C, `${c.r + 1}행 ${c.c + 1}열: t값이 ${t.n.raw.replace(/[()*]/g, '')}이면 별표가 ${need || '없어야'}${need ? '개여야' : ''} 하는데 ${st ? st + '개' : '없습'}${st ? '입' : ''}니다. 단측검정이나 소표본이면 예외일 수 있습니다.`);
      }
      // 합계 검산
      for (let r = 1; r < b.nr; r++) {
        const h = grid[r + ',0']; if (!h || !/^(합\s*계|총\s*계|소\s*계|계|Total|Sum)$/i.test(h.raw.trim())) continue;
        for (let c = 1; c < b.nc; c++) {
          const tot = grid[r + ',' + c]; if (!tot?.n) continue; let sum = 0, n = 0, bad = false;
          for (let k = r - 1; k >= 0; k--) { const q = grid[k + ',' + c], hh = grid[k + ',0']; if (hh && /^(합\s*계|총\s*계|소\s*계|계)$/.test(hh.raw.trim())) { bad = n === 0; break; } if (!q || !q.n) { if (n && q && q.raw.trim() && !/^[-–]$/.test(q.raw.trim())) break; continue; } sum += q.n.v; n++; }
          const d = Math.pow(10, -tot.n.dec), tol = d * Math.max(.6, n * .5);
          if (!bad && n >= 2 && !tot.n.paren && Math.abs(sum - tot.n.v) > (tot.n.dec ? tol : .5)) add(b, tot.s, tot.e, null, C, `${r + 1}행 ${c + 1}열: 위 ${n}개 값을 더하면 ${sum.toLocaleString('ko-KR', { maximumFractionDigits: tot.n.dec })}인데 합계는 ${tot.raw.trim()}입니다.`);
        }
      }
      // 소수 자릿수
      for (let c = 1; c < b.nc; c++) for (const paren of [false, true]) {
        const V = []; for (let r = 0; r < b.nr; r++) { const q = grid[r + ',' + c]; if (q?.n && q.n.dec && q.n.paren === paren) V.push(q); }
        if (V.length < 5) continue; const f = {}; V.forEach(q => f[q.n.dec] = (f[q.n.dec] || 0) + 1); const [d, n] = Object.entries(f).sort((a, z) => z[1] - a[1])[0];
        const odd = V.filter(q => q.n.dec !== +d); if (odd.length && n / V.length >= .75) for (const q of odd) add(b, q.s, q.e, null, C, `${q.r + 1}행 ${q.c + 1}열: 이 열은 소수 ${d}자리가 기준인데 여기만 ${q.n.dec}자리입니다.`, { minor: 1 });
      }
    }
    // 본문에 옮겨 적은 숫자가 표에 있는가
    const byNum = {}; for (const x of list) if (x.type === '표' && x.cap && x.obj) byNum[norm(x.cap.cap.num)] = x.obj;
    if (Object.keys(byNum).length) for (const b of doc.blocks) {
      if (b.kind !== 'p' || b.lang === 'en') continue;
      const refs = [...b.text.matchAll(MENT)].filter(m => /표|Table/.test(m[2])).map(m => byNum[norm(m[3])]).filter(Boolean); if (!refs.length) continue;
      const pool = refs.map(t => t.text.replace(/[−–]/g, '-')).join(' ');
      for (const m of b.text.matchAll(/(?<![\d.,])[-−–]?(\d*\.\d{2,})(?![\d%.])/g)) {
        const v = m[1].replace(/^0/, ''); if (/(19|20)\d\d/.test(m[0])) continue;
        if (!pool.includes(v) && !(refs.some(t => (t.text.match(/\d*\.\d+/g) || []).some(q => Math.abs(parseFloat(q) - parseFloat(m[1])) < .5 * Math.pow(10, -(m[1].split('.')[1].length)) + 1e-9)))) add(b, m.index, m.index + m[0].length, null, C, `언급한 표에 ${m[0]} 값이 없습니다. 옮겨 적다 틀렸는지 확인하세요.`);
      }
    }
  }

  /* 4. 인용과 참고문헌 */
  const SUR = '김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국';
  function refInfo(b) {
    const t = b.text.trim().replace(/^\[?\d+[\]).]\s*/, ''), y = t.match(/(?<!\d)((?:19|20)\d{2})([a-z])?(?!\d)/);
    const ko = /^[가-힣]/.test(t), a = ko ? (t.match(/^[가-힣]+/) || [''])[0] : (t.match(/^(?:(?:van|de|von|der|den|la|le)\s+)*[A-Z][\w'’\-À-ž]+/i) || [''])[0];
    return { b, ko, a, y: y ? y[1] : null, sfx: y?.[2] || '', t, used: false };
  }
  function citations(doc, add, o) {
    const C = '인용', R = '참고문헌', refs = doc.blocks.filter(b => b.kind === 'ref').map(refInfo).filter(r => r.a && (r.y || r.t.length > 25));
    if (refs.length < 3) { if (doc.blocks.length > 40 && !doc.blocks.some(b => b.kind === 'h' && /참\s*고\s*문\s*헌|references/i.test(b.text))) add(doc.blocks[doc.blocks.length - 1], 0, 0, null, R, "'참고문헌' 제목을 찾지 못해 인용 대조를 하지 못했습니다.", { whole: 1 }); return; }
    const find = (a, y) => { const A = a.toLowerCase(); const same = refs.filter(r => r.ko ? r.a === a || r.a.length > 4 && r.a.startsWith(a) || a.length > 4 && a.startsWith(r.a) : r.a.toLowerCase() === A); const hit = same.filter(r => r.y === y); return { same, hit }; };
    let amp = [], and = [];
    const check = (b, s, e, a, y) => {
      const { same, hit } = find(a, y); if (hit.length) { hit.forEach(r => r.used = true); return; }
      if (same.length) { const yy = [...new Set(same.map(r => r.y))]; same.forEach(r => r.near = true); add(b, s, e, null, C, `인용은 ${y}년인데 참고문헌의 ${a} 문헌은 ${yy.join(', ')}년입니다. 연도를 확인하세요.`); }
      else add(b, s, e, null, C, `참고문헌에 없는 인용입니다. 저자 ${a}, ${y}년.`);
    };
    const KN = '[가-힣]{2,4}', EN1 = "[A-Z][A-Za-z'’\\-À-ž]+";
    for (const b of doc.blocks) {
      if (!['p', 'fn', 'note'].includes(b.kind)) continue; const t = b.text;
      // 괄호 안 인용
      for (const m of t.matchAll(/\(([^()]*(?:19|20)\d{2}[a-z]?[^()]*)\)/g)) {
        let at = m.index + 1;
        for (const part of m[1].split(/;/)) {
          const s = at + part.search(/\S|$/), e = at + part.trimEnd().length; at += part.length + 1;
          const p = part.trim(), k = p.match(new RegExp(`^(?:예[:：]|see|cf\\.|e\\.g\\.,?)?\\s*(${KN}|[가-힣]{5,14}|${EN1})((?:\\s*(?:,|및|와|과|and|&|·|ㆍ|et al\\.?|등|외)\\s*(?:${KN}|${EN1})?)*)[\\s,]+((?:19|20)\\d{2}[a-z]?(?:\\s*,\\s*(?:19|20)\\d{2}[a-z]?)*)`));
          if (!k) continue; let a = k[1]; if (/^[가-힣]/.test(a)) { const x = a.replace(/(와|과|등|외)$/, ''); if (x.length >= 2 && refs.some(r => r.a === x)) a = x; }
          if (/^(기준일|자료|출처|표본|개정|시행|단위|이후|이전|현재|기간|년도|연도|제정|신설|January|February|March|April|May|June|July|August|September|October|November|December|Table|Figure|Panel)/.test(a)) continue;
          if (/^[가-힣]/.test(a) && a.length > 4 && !refs.some(r => r.ko && r.a.slice(0, 3) === a.slice(0, 3)) && !/(원|청|부|처|회|은행|연구소|공사|거래소|위원회)$/.test(a)) continue;
          if (/ & /.test(p)) amp.push([b, s + p.indexOf('&'), s + p.indexOf('&') + 1]); if (/ and /.test(p)) and.push([b, s + p.indexOf(' and ') + 1, s + p.indexOf(' and ') + 4]);
          for (const y of k[3].match(/(19|20)\d{2}/g)) check(b, s, e, a, y);
        }
      }
      // 본문 인용: 홍길동(2020), Fama and French(1993)
      for (const m of t.matchAll(new RegExp(`(${EN1})((?:,?\\s+(?:and|&)\\s+|,\\s+)${EN1})*(\\s+et al\\.?)?(?:\\s*등)?\\s?\\(((?:19|20)\\d{2})[a-z]?(?:\\s*,\\s*(?:19|20)\\d{2}[a-z]?)*\\)`, 'g'))) for (const y of m[0].match(/(19|20)\d{2}/g)) check(b, m.index, m.index + m[0].length, m[1], y);
      for (const m of t.matchAll(/([가-힣]+)((?:\s*(?:,|및|·|ㆍ)\s*|\s)[가-힣]{2,4}){0,4}(\s?(?:등|외))?\s?\(((?:19|20)\d{2})[a-z]?(?:\s*,\s*(?:19|20)\d{2}[a-z]?)*\)/g)) {
        const w = m[0].slice(0, m[0].indexOf('(')).trim().replace(/\s?(등|외)$/, ''), ws = w.split(/\s*(?:,|및|·|ㆍ|\s)\s*/).filter(Boolean), etal = !!m[3] || /등$/.test(m[0].slice(0, m[0].indexOf('(')).trim());
        // 뒤에서부터 저자로 보이는 낱말을 모은다
        const names = []; for (let i = ws.length - 1; i >= 0; i--) { const x = ws[i], y = x.replace(/(와|과)$/, ''); const isRef = z => refs.some(r => r.ko && r.t.slice(0, 60).includes(z)); if (names.length === 0 ? isRef(x) || SUR.includes(x[0]) && x.length === 3 && (etal || !/[은는을를의에서로]$/.test(x)) : /(와|과)$/.test(x) && x.length <= 5 || isRef(x) && x.length <= 4) names.unshift(names.length === 0 ? x : isRef(y) || x !== y ? y : x); else break; }
        if (!names.length) continue; const a = names[0]; if (/(년도|연도|개정|기준|제정|이후|연구|논문|자료|조사|통계|시행)$/.test(a)) continue;
        const s = m.index + m[0].indexOf(a); for (const y of m[0].slice(m[0].indexOf('(')).match(/(19|20)\d{2}/g)) check(b, s, m.index + m[0].length, a, y);
      }
    }
    if (amp.length && and.length) { const [L, to] = amp.length >= and.length ? [and, '&'] : [amp, 'and']; for (const [b, s, e] of L) add(b, s, e, to, C, `괄호 안 공저자 연결이 'and'와 '&'로 섞여 있습니다.`, { soft: 1 }); }
    for (const r of refs) if (!r.used) add(r.b, 0, 0, null, R, r.near ? '본문 인용과 연도가 맞지 않습니다.' : '본문에서 인용한 곳을 찾지 못했습니다.', { whole: 1 });
    // 순서
    const col = new Intl.Collator('ko'), ce = new Intl.Collator('en', { sensitivity: 'base' });
    const rank = r => o.refOrder === 'en' ? r.ko ? 1 : 0 : r.ko ? 0 : 1; let prev = null;
    for (const r of refs) {
      if (prev && o.refOrder !== 'none') {
        const d = rank(prev) - rank(r) || (r.ko ? col : ce).compare(prev.a, r.a);
        if (d > 0) { add(r.b, 0, Math.min(r.b.text.length, r.b.text.indexOf(r.a) + r.a.length), null, R, rank(prev) > rank(r) ? `${r.ko ? '국문' : '영문'} 문헌이 뒤로 밀려 있습니다. ${o.refOrder === 'ko' ? '국문을 먼저, 영문을 뒤에' : '영문을 먼저, 국문을 뒤에'} 두는 설정입니다.` : `${r.ko ? '가나다' : '알파벳'} 순서가 어긋납니다. '${prev.a}' 앞에 와야 합니다.`); continue; }
        if (d === 0 && prev.y && r.y && prev.t.slice(0, 25) === r.t.slice(0, 25) && prev.y === r.y && !r.sfx) add(r.b, 0, 0, null, R, '저자와 연도가 앞 문헌과 같습니다. 중복이거나 2020a, 2020b처럼 구분이 필요합니다.', { whole: 1 });
      } prev = r;
    }
    const dot = refs.filter(r => /\.\s*$/.test(r.t)).length; if (dot > refs.length * .7) for (const r of refs) if (!/[.\d/a-z]\s*$/i.test(r.t.slice(-1)) || !/\.\s*$/.test(r.t) && !/https?:|doi/i.test(r.t.slice(-60))) add(r.b, r.b.text.trimEnd().length, r.b.text.trimEnd().length, '.', R, '다른 문헌은 마침표로 끝납니다.');
    for (const r of refs) { if (!r.y) add(r.b, 0, 0, null, R, '발행 연도를 찾지 못했습니다.', { whole: 1 }); const m = r.b.text.match(/(?<![\d-])(\d{1,4})\s?[-–~]\s?(\d{1,4})(?![\d-])/); if (m && +m[1] > +m[2] && m[2].length === m[1].length && !/^(19|20)/.test(m[1])) add(r.b, m.index, m.index + m[0].length, null, R, '끝 쪽이 시작 쪽보다 앞섭니다.'); }
  }

  /* 5. 짜임새 */
  function structure(doc, add) {
    const C = '짜임새', B = doc.blocks, has = re => B.some(b => (b.kind === 'h' || b.text.length < 200) && re.test(b.text));
    const ROM = 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ', GA = '가나다라마바사아자차카타파하';
    const read = n => { let m; if (m = n.match(/^제(\d+)(장|절)$/)) return ['제' + m[2], +m[1]]; if (m = n.match(/^([ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ])\.?$/)) return ['Ⅰ', ROM.indexOf(m[1]) + 1]; if (m = n.match(/^(\d+)\.$/)) return ['1.', +m[1]]; if (m = n.match(/^(\d+(?:[.-]\d+)*)[.-](\d+)\.?$/)) return ['1.1' + (m[1].match(/[.-]/g) || []).length, +m[2], m[1]]; if (m = n.match(/^([가-하])\.$/)) return ['가.', GA.indexOf(m[1]) + 1]; if (m = n.match(/^\((\d+)\)$/)) return ['(1)', +m[1]]; if (m = n.match(/^(\d+)\)$/)) return ['1)', +m[1]]; return null; };
    const order = [], last = {}, redo = []; let ref = false;
    for (const b of B) {
      if (b.kind !== 'h') continue; if (/참\s*고\s*문\s*헌|references|부\s*록|목\s*차/i.test(b.text)) { ref = true; } if (ref || !b.num || b.head) continue;
      const r = read(b.num); if (!r) continue; const [k, n, parent] = r; if (!order.includes(k)) order.push(k);
      const key = k, l = last[key], pre = b.text.match(/^\s*/)[0].length;
      if (l && l.parent === parent ? n !== l.n + 1 && n !== 1 : n !== 1 && (l || order.indexOf(k) > 0)) add(b, pre, pre + b.num.length, null, C, `제목 번호가 이어지지 않습니다. ${l && l.parent === parent ? `바로 앞은 ${l.n}번입니다.` : '1번이 보이지 않습니다.'}`);
      else if (l && l.parent === parent && n === 1 && l.n >= 1) redo.push([b, pre, pre + b.num.length]);
      last[key] = { n, parent }; for (const q of order.slice(order.indexOf(k) + 1)) delete last[q];
    }
    if (B.length > 25 && doc.type !== 'txt') {
      const z = B[0], miss = []; if (!has(/국문\s*초록|^\s*초\s*록|국문\s*요약|논문\s*요약|^\s*요\s*약/)) miss.push('국문초록'); if (!has(/주제어|핵심어|주요어|핵심\s*단어|키워드/)) miss.push('주제어'); if (!has(/abstract/i)) miss.push('영문초록'); if (!has(/key\s*-?\s*words?/i)) miss.push('영문 Keywords'); if (!has(/참\s*고\s*문\s*헌|references/i)) miss.push('참고문헌');
      if (miss.length) add(z, 0, 0, null, C, `이 원고에서 찾지 못한 항목: ${miss.join(', ')}. 투고처 규정에 필요한지 확인하세요.`, { whole: 1, minor: miss.length < 3 });
    }
    const again = '같은 묶음에서 1번이 다시 나옵니다.'; if (redo.length < 6) for (const [b, s, e] of redo) add(b, s, e, null, C, again);
    const kw = re => B.find(b => re.test(b.text) && b.text.length < 300), a = kw(/^\s*[<\[【]?\s*(주제어|핵심어|주요어|핵심\s*단어|키워드)/), e = kw(/^\s*[<\[【]?\s*key\s*-?\s*words?/i), c = b => b.text.replace(/^[^:：\])】>]*[:：\])】>]\s*/, '').split(/[,;，、]/).filter(x => x.trim()).length;
    if (a && e && c(a) !== c(e) && c(a) > 1 && c(e) > 1) add(e, 0, 0, null, C, `국문 주제어는 ${c(a)}개인데 영문 Keywords는 ${c(e)}개입니다.`, { whole: 1 });
  }
  return { run, inventory, tidy, DEFAULT, num };
})();
if (typeof module !== 'undefined') module.exports = Rules;
