/**
 * Phase 2: 실용 중심 한국 정통 자평명리 해석 엔진
 * - 내부 계산: 《자평진전》 격국론 + 《궁통보감》 조후론(10일간x12월지 120조합) + 억부론 + 통관론
 * - 출력 문체: 어려운 한자·명리 전문 용어를 최소화하고, 일상 언어와 챕터별 '앞으로의 구체적 행동 조언' 중심으로 구성
 * - 모든 판단의 명리 근거(basis)를 데이터로 보존하며 용신-조언 무모순성 100% 보장
 * - Zero external dependencies (Node & Browser UMD compatible)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./manse'));
  } else {
    root.SajuMyeongri = factory(root.SajuManse);
  }
})(typeof self !== 'undefined' ? self : this, function (M) {
  'use strict';

  const ELEMS = ['木', '火', '土', '金', '水'];
  const ELEM_KOR = { '木': '목(木)', '火': '화(火)', '土': '토(土)', '金': '금(金)', '水': '수(水)' };
  const ELEM_PLAIN = {
    '木': '나무 기운(성장·기획)',
    '火': '불 기운(열정·표현)',
    '土': '흙 기운(안정·신뢰)',
    '金': '쇠 기운(결단·원칙)',
    '水': '물 기운(지혜·유연함)'
  };
  const ELEM_SHORT = { '木': '목', '火': '화', '土': '토', '金': '금', '水': '수' };
  const ELEM_GENERATES = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
  const ELEM_CONTROLS  = { '木': '土', '火': '金', '土': '水', '金': '木', '水': '火' };
  const ELEM_GENERATED_BY = { '木': '水', '火': '木', '土': '火', '金': '土', '水': '金' };
  const ELEM_CONTROLLED_BY = { '木': '金', '火': '水', '土': '木', '金': '火', '水': '土' };

  const GROUP_PLAIN = {
    '비겁': '자기주도력',
    '인성': '학습·기획력',
    '식상': '표현·창의력',
    '재성': '현실·재물감각',
    '관성': '책임·조직력'
  };

  // 천간합·충 / 지지 육합·삼합·방합·충·형·파·해·원진·귀문
  const STEM_COMBINE = [
    [0, 5, '土', '갑기합', '실속과 신뢰로 안정감을 만드는 결속'],
    [1, 6, '金', '을경합', '유연함과 결단력이 만나 추진력을 높이는 결속'],
    [2, 7, '水', '병신합', '화려한 감각과 섬세함이 조화를 이루는 결속'],
    [3, 8, '木', '정임합', '깊은 통찰과 부드러운 지혜가 어우러지는 결속'],
    [4, 9, '火', '무계합', '듬직한 중심에 감성과 활력을 더하는 결속']
  ];
  const STEM_CLASH = [
    [0, 6, '갑경충', '주관과 원칙이 부딪히며 새 돌파구를 만드는 긴장'],
    [1, 7, '을신충', '섬세한 감수성과 완벽주의가 맞서 예민해지기 쉬운 긴장'],
    [2, 8, '병임충', '열정과 냉정한 계산이 교차해 변화 폭이 커지는 긴장'],
    [3, 9, '정계충', '내면의 집중력과 예민한 직관이 부딪혀 고민이 깊어지는 긴장']
  ];
  const BRANCH_SIX_COMBINE = [
    [0, 1, '土', '자축합', '조용하지만 단단한 실속·신뢰를 쌓는 조합'],
    [2, 11, '木', '인해합', '새로운 시작과 배움에 힘이 실리는 조합'],
    [3, 10, '火', '묘술합', '사람과 아이디어가 모여 활력이 커지는 조합'],
    [4, 9, '金', '진유합', '현실적 계획이 깔끔한 결과물로 정리되는 조합'],
    [5, 8, '水', '사신합', '빠른 실행력과 전략적 유연함이 결합되는 조합'],
    [6, 7, '火', '오미합', '따뜻한 유대감과 표현력이 강해지는 조합']
  ];
  const BRANCH_TRINE = [
    [8, 0, 4, '水', '신자진 물의 결속', '지혜·유통·전략적 확장력이 크게 모이는 흐름'],
    [11, 3, 7, '木', '해묘미 나무의 결속', '성장·기획·사람을 키우는 에너지가 모이는 흐름'],
    [2, 6, 10, '火', '인오술 불의 결속', '열정·브랜딩·대외 활동력이 폭발하는 흐름'],
    [5, 9, 1, '金', '사유축 쇠의 결속', '결단·전문성·재무 관리력이 단단해지는 흐름']
  ];
  const BRANCH_DIRECTIONAL = [
    [2, 3, 4, '木', '인묘진 봄 기운 집중', '새로운 도전과 성장 에너지가 한쪽으로 크게 쏠림'],
    [5, 6, 7, '火', '사오미 여름 기운 집중', '표현력·추진력이 매우 강해지므로 과열 조절 필요'],
    [8, 9, 10, '金', '신유술 가을 기운 집중', '냉철한 판단과 정리 능력이 매우 강해지는 구조'],
    [11, 0, 1, '水', '해자축 겨울 기운 집중', '사색과 기획력이 깊어지며 활동성 보완이 중요']
  ];
  const BRANCH_CLASH = [
    [0, 6, '자오충', '감정·수면 리듬 변화와 주거·직장 이동수가 생기기 쉬운 지점'],
    [1, 7, '축미충', '기존 방식을 바꾸고 새로운 생활 기반을 다시 짜게 되는 지점'],
    [2, 8, '인신충', '이동·출장·이직 등 역동적인 환경 변화가 강하게 일어나는 지점'],
    [3, 9, '묘유충', '인간관계나 일의 기준을 깔끔하게 정리하고 재편하는 지점'],
    [4, 10, '진술충', '오래 쌓아둔 일이나 주거·자산 구조를 갈아엎고 새로 여는 지점'],
    [5, 11, '사해충', '생각이 많아지고 해외·원거리 이동이나 방향 전환이 잦아지는 지점']
  ];
  const BRANCH_SELF_PUNISH = [4, 6, 9, 11];
  const BRANCH_PUNISH_PAIR = [
    [0, 3, '자묘형', '가까운 사이일수록 말과 예의를 챙겨야 오해를 줄이는 조합'],
    [2, 5, '인사형', '욕심이 앞서 서두르면 마찰이 생기기 쉬워 속도 조절이 필요한 조합'],
    [5, 8, '사신형', '협력과 경쟁이 동시에 일어나므로 계약·역할 분담을 명확히 해야 할 조합'],
    [2, 8, '인신형', '변동성이 크므로 안전과 일정 여유를 넉넉히 두어야 할 조합'],
    [1, 10, '축술형', '고집을 부리기보다 한 발 물러서 조율하면 실속을 챙기는 조합'],
    [10, 7, '술미형', '오래된 습관이나 자존심 싸움을 풀어야 막힘이 뚫리는 조합'],
    [1, 7, '축미형', '책임이 겹쳐 피로해지기 쉬우니 우선순위를 줄여야 할 조합']
  ];
  const BRANCH_BREAK = [
    [0, 9, '자유파', '사소한 디테일에서 계획이 어긋나기 쉬워 마감 점검이 유리'],
    [1, 4, '축진파', '진행 속도가 늦어지거나 중간 수정이 잦을 수 있음'],
    [2, 11, '인해파', '호의로 시작한 일도 경계선을 분명히 해야 뒷말이 없음'],
    [3, 6, '묘오파', '감정 기복으로 말실수나 충동 결정을 줄이면 좋음'],
    [5, 8, '사신파', '계약 조건이나 약속 세부사항을 문서로 남기면 안전함'],
    [7, 10, '미술파', '고집을 내려놓고 주변 피드백을 수용하면 해결됨']
  ];
  const BRANCH_HARM = [
    [0, 7, '자미해', '기대와 현실의 온도차로 서운함이 쌓이기 쉬워 대화로 푸는 게 좋음'],
    [1, 6, '축오해', '성급함과 신중함이 부딪혀 답답함을 느낄 수 있는 조합'],
    [2, 5, '인사해', '과욕이나 무리한 일정으로 컨디션이 떨어지지 않게 주의'],
    [3, 4, '묘진해', '가까운 동료·지인과의 오해를 초기에 풀면 큰 문제가 없음'],
    [8, 11, '신해해', '타인의 일에 과하게 관여하지 않으면 마음이 편함'],
    [9, 10, '유술해', '날카로운 비판을 줄이고 부드럽게 표현할수록 관계가 편해짐']
  ];
  const BRANCH_WONJIN = [
    [0, 7, '자미원진', '이유 없이 예민해지거나 마음이 엇갈리기 쉬워 적정 거리가 도움'],
    [1, 6, '축오원진', '서로 성향이 달라 이해하는 데 시간이 걸리는 조합'],
    [2, 9, '인유원진', '완벽을 추구하다 스스로 지치기 쉬우니 완벽주의를 덜어낼 것'],
    [3, 8, '묘신원진', '감정과 이성의 충돌을 글로 정리하면 머리가 맑아짐'],
    [4, 11, '진해원진', '생각이 깊어 고민이 길어지기 쉬우니 가벼운 실행이 약'],
    [5, 10, '사술원진', '내면의 스트레스를 쌓아두지 말고 운동·취미로 풀어내는 게 좋음']
  ];
  const BRANCH_GUIMUN = [
    [0, 9, '자유귀문', '직감과 눈치가 매우 빠르지만 예민함 관리가 중요'],
    [1, 6, '축오귀문', '몰입력이 강한 대신 스트레스 시 수면·휴식을 우선 챙길 것'],
    [2, 7, '인미귀문', '창의적 아이디어가 풍부하나 과도한 걱정은 줄일 것'],
    [3, 8, '묘신귀문', '분석력과 감각이 예리해 전문 분야에서 두각을 나타냄'],
    [4, 11, '진해귀문', '영감과 상상력이 깊어 기획·창작·상담 분야에서 강점'],
    [5, 10, '사술귀문', '집중력과 통찰이 강하므로 한 가지 목표에 에너지를 모으면 좋음']
  ];

  // 《궁통보감》 10일간 × 12월지 조후 매트릭스 (내부 계산 동일 + 쉬운 설명 추가)
  const JOHU_TABLE = {
    0: {
      2: ['丙', '癸', '火', '이른 봄의 차가운 기운을 따뜻한 열정과 활동성(불 기운)으로 풀어주는 것이 좋습니다'],
      3: ['庚', '丙', '金', '왕성한 성장 에너지를 명확한 기준과 정리력(쇠 기운)으로 다듬을 때 성과가 커집니다'],
      4: ['庚', '丁', '金', '풍부한 아이디어를 실질적인 마감과 실행 기준(쇠 기운)으로 묶어주면 좋습니다'],
      5: ['癸', '丁', '水', '초여름의 급한 열기를 차분한 휴식과 유연한 사고(물 기운)로 식혀주면 좋습니다'],
      6: ['癸', '丁', '水', '한여름의 뜨거운 에너지를 촉촉한 여유와 냉정한 판단(물 기운)으로 균형 잡는 것이 최우선입니다'],
      7: ['癸', '丁', '水', '건조하고 바쁜 흐름 속에서 충분한 수분·휴식과 유연함(물 기운)을 보충하는 것이 중요합니다'],
      8: ['庚', '丁', '火', '가을의 냉정한 압박 속에서 따뜻한 활력과 표현력(불 기운)이 활력을 지켜줍니다'],
      9: ['庚', '丁', '火', '엄격한 환경의 압력을 부드러운 열정과 집중력(불 기운)으로 녹여내는 것이 유리합니다'],
      10:['庚', '甲', '水', '건조한 가을 끝자락에 유연한 소통과 여유(물 기운)를 더하면 일이 부드럽게 풀립니다'],
      11:['庚', '丁', '火', '초겨울의 차분하고 움츠러든 기운을 따뜻한 추진력과 밝은 에너지(불 기운)로 데워주면 좋습니다'],
      0: ['丁', '庚', '火', '한겨울의 차가운 환경을 녹여줄 따뜻한 온기와 적극적인 표현(불 기운)이 꼭 필요합니다'],
      1: ['丁', '庚', '火', '겨울 끝자락의 무거운 기운을 깨우는 밝은 활력과 따뜻한 인간관계(불 기운)가 핵심입니다']
    },
    1: {
      2: ['丙', '癸', '火', '초봄의 찬 기운을 녹이는 햇살 같은 밝은 활동력(불 기운)이 재능을 꽃피웁니다'],
      3: ['丙', '癸', '火', '따뜻한 표현력(불 기운)과 부드러운 유연함(물 기운)이 만나면 매력이 극대화됩니다'],
      4: ['癸', '丙', '水', '촉촉한 유연함(물 기운)과 따뜻한 활력(불 기운)이 함께할 때 성장이 빨라집니다'],
      5: ['癸', '丙', '水', '마르기 쉬운 초여름 기운에 여유와 수분 같은 유연함(물 기운)을 채우는 것이 좋습니다'],
      6: ['癸', '丙', '水', '뜨거운 한여름에는 서두르지 않는 냉정함과 충분한 휴식(물 기운)이 가장 큰 힘이 됩니다'],
      7: ['癸', '丙', '水', '메마른 여름 끝자락에 부드러운 지혜와 유연한 대처(물 기운)가 막힘을 풀어줍니다'],
      8: ['丙', '癸', '火', '서늘한 가을 환경에서 밝은 태도와 따뜻한 소통(불 기운)이 보호막이 됩니다'],
      9: ['癸', '丙', '水', '날카로운 압박을 부드럽게 흘려보내는 유연한 지혜(물 기운)와 온기(불 기운)가 필요합니다'],
      10:['癸', '辛', '水', '건조하고 딱딱한 상황에서 부드러운 공감과 여유(물 기운)가 해결 열쇠입니다'],
      11:['丙', '戊', '火', '차가운 초겨울에 밝은 에너지와 적극적 표현(불 기운)을 더하면 성장이 빨라집니다'],
      0: ['丙', '戊', '火', '추운 한겨울에는 햇살처럼 따뜻한 환경·사람·활동(불 기운)이 가장 중요합니다'],
      1: ['丙', '癸', '火', '얼어붙은 겨울 끝자락에 따뜻한 활력(불 기운)을 불어넣을 때 크게 풀립니다']
    },
    2: {
      2: ['壬', '庚', '水', '넘치는 봄의 열정에 차분한 전략과 여유(물 기운)를 더하면 빛이 배가됩니다'],
      3: ['壬', '己', '水', '강한 추진력을 냉정한 계산과 유연함(물 기운)으로 조율할 때 실속이 커집니다'],
      4: ['壬', '甲', '水', '넓은 포용력에 맑은 통찰과 흐름을 읽는 눈(물 기운)을 더하면 완성도가 높아집니다'],
      5: ['壬', '庚', '水', '열정이 넘치는 초여름에는 한 템포 쉬어가는 냉정함(물 기운)이 큰 실수를 막아줍니다'],
      6: ['壬', '庚', '水', '에너지가 가장 뜨거운 시기이므로 차분한 판단력과 휴식(물 기운)이 최우선입니다'],
      7: ['壬', '庚', '水', '답답하고 뜨거운 열기를 시원하게 식혀줄 유연한 전략(물 기운)이 꼭 필요합니다'],
      8: ['壬', '戊', '水', '가을의 원숙한 기운에 넓은 시야와 지혜(물 기운)를 더하면 신뢰가 커집니다'],
      9: ['壬', '癸', '水', '차분한 가을 저녁처럼 지혜와 깊은 사고(물 기운)가 매력을 돋보이게 합니다'],
      10:['甲', '壬', '木', '에너지가 저물기 쉬운 가을 끝자락에 새로운 배움과 성장 동력(나무 기운)을 보충하세요'],
      11:['甲', '戊', '木', '차가운 초겨울에 열정을 이어줄 새로운 기획과 성장 에너지(나무 기운)가 필요합니다'],
      0: ['壬', '戊', '木', '추운 한겨울에 꺼지지 않는 아이디어와 배움의 연료(나무 기운)를 공급하는 것이 핵심입니다'],
      1: ['壬', '甲', '木', '무거운 겨울 끝자락에 새로운 시작과 추진력(나무 기운)을 불어넣으면 크게 살아납니다']
    },
    3: {
      2: ['甲', '庚', '木', '초봄에 내면의 불씨를 키워줄 꾸준한 배움과 기획력(나무 기운)이 가장 든든합니다'],
      3: ['庚', '甲', '木', '집중력을 지속시키는 새로운 아이디어와 성장 기반(나무 기운)이 큰 자산입니다'],
      4: ['甲', '庚', '木', '복잡한 환경 속에서도 중심을 잡는 명확한 목표와 배움(나무 기운)이 힘이 됩니다'],
      5: ['甲', '庚', '水', '열기가 높은 시기이므로 꾸준한 실력과 함께 가끔은 열을 식히는 여유(물 기운)가 좋습니다'],
      6: ['壬', '庚', '水', '한여름의 과열을 막아주는 차분한 판단과 충분한 휴식(물 기운)이 가장 중요합니다'],
      7: ['甲', '壬', '水', '조급해지기 쉬운 시기이므로 시원한 객관성과 여유(물 기운)를 챙기는 것이 핵심입니다'],
      8: ['甲', '庚', '木', '가을의 현실적 압박 속에서 흔들리지 않는 전문성과 배움(나무 기운)이 버팀목이 됩니다'],
      9: ['甲', '丙', '木', '에너지가 약해지기 쉬운 시기이므로 꾸준히 실력을 채우는 성장 루틴(나무 기운)이 필수입니다'],
      10:['甲', '庚', '木', '늦가을의 차분함 속에 새로운 기획력과 도전 정신(나무 기운)을 살리면 빛이 납니다'],
      11:['甲', '庚', '木', '차가운 초겨울에도 집중력을 유지하게 해주는 배움과 목표 의식(나무 기운)이 핵심입니다'],
      0: ['甲', '庚', '木', '한겨울의 냉기 속에서 내면의 열정을 지켜줄 꾸준한 성장 동력(나무 기운)이 최우선입니다'],
      1: ['甲', '庚', '木', '겨울 끝자락의 침체를 깨우는 명확한 비전과 기획력(나무 기운)이 큰 힘이 됩니다']
    },
    4: {
      2: ['丙', '甲', '火', '이른 봄의 굳은 기운을 녹이는 따뜻한 활력과 밝은 에너지(불 기운)가 좋습니다'],
      3: ['丙', '甲', '火', '변화가 많은 봄에 따뜻한 자신감과 적극적 표현(불 기운)이 중심을 잡아줍니다'],
      4: ['甲', '丙', '木', '고여 있기 쉬운 기운을 깨우는 새로운 도전과 기획력(나무 기운)이 돌파구가 됩니다'],
      5: ['甲', '丙', '水', '건조하고 바쁜 흐름 속에서 유연한 사고와 여유(물 기운)를 챙기면 실속이 커집니다'],
      6: ['壬', '甲', '水', '뜨거운 한여름에는 고집을 줄이고 유연하게 소통하는 여유(물 기운)가 최우선입니다'],
      7: ['癸', '丙', '水', '메마른 여름 끝자락에 촉촉한 유연함과 실용적 지혜(물 기운)가 반드시 필요합니다'],
      8: ['丙', '癸', '火', '가을의 체력 소모를 보충해 주는 따뜻한 열정과 긍정 에너지(불 기운)가 힘이 됩니다'],
      9: ['丙', '癸', '火', '서늘해지는 시기에 밝은 활동성과 따뜻한 관계(불 기운)가 안정감을 높여줍니다'],
      10:['甲', '丙', '木', '단단하게 굳기 쉬운 시기에 새로운 시도와 변화(나무 기운)가 활로를 열어줍니다'],
      11:['甲', '丙', '火', '차가운 초겨울에 마음을 녹이고 활력을 주는 따뜻한 활동(불 기운)이 필요합니다'],
      0: ['丙', '甲', '火', '추운 한겨울에 움츠러들지 않도록 밝은 에너지와 적극적 표현(불 기운)이 최우선입니다'],
      1: ['丙', '甲', '火', '얼어붙은 겨울 끝자락을 녹이는 따뜻한 추진력(불 기운)이 운을 크게 틔워줍니다']
    },
    5: {
      2: ['丙', '癸', '火', '이른 봄의 찬 기운을 데우는 따뜻한 활동성과 밝은 태도(불 기운)가 좋습니다'],
      3: ['甲', '癸', '火', '주변 압박이 클 때 따뜻한 자신감과 표현력(불 기운)이 든든한 힘이 됩니다'],
      4: ['丙', '癸', '火', '신중함이 지나쳐 망설이기 쉬울 때 밝은 실행력(불 기운)이 속도를 붙여줍니다'],
      5: ['癸', '丙', '水', '건조해지기 쉬운 시기에 부드러운 유연함과 휴식(물 기운)이 컨디션을 지켜줍니다'],
      6: ['癸', '丙', '水', '한여름의 과열과 스트레스를 식히는 충분한 여유와 유연함(물 기운)이 최우선입니다'],
      7: ['癸', '丙', '水', '답답하고 빡빡한 흐름을 부드러운 지혜와 소통(물 기운)으로 풀어내는 것이 핵심입니다'],
      8: ['丙', '癸', '火', '에너지가 빠져나가기 쉬운 가을에 따뜻한 활력과 열정(불 기운)을 채워야 합니다'],
      9: ['丙', '癸', '火', '서늘한 기운 속에서 밝은 인간관계와 긍정적 표현(불 기운)이 운을 살립니다'],
      10:['甲', '丙', '水', '딱딱해지기 쉬운 시기에 유연한 사고와 여유(물 기운)가 실속을 더해줍니다'],
      11:['丙', '甲', '火', '차가운 초겨울에 따뜻한 열정과 밝은 활동(불 기운)이 큰 에너지를 줍니다'],
      0: ['丙', '甲', '火', '추운 한겨울에는 햇살 같은 따뜻함과 적극적인 대외 활동(불 기운)이 꼭 필요합니다'],
      1: ['丙', '甲', '火', '무거운 겨울 끝자락에 따뜻한 활력(불 기운)을 채우면 막혔던 일이 술술 풀립니다']
    },
    6: {
      2: ['戊', '甲', '火', '이른 봄의 차가운 결단력에 따뜻한 열정과 유연함(불 기운)을 더하면 좋습니다'],
      3: ['丁', '甲', '火', '원석 같은 재능을 정교한 집중력과 열정(불 기운)으로 다듬을 때 빛이 납니다'],
      4: ['甲', '丁', '火', '묵직한 잠재력을 깨우는 뚜렷한 목표와 집중력(불 기운)이 성취를 앞당깁니다'],
      5: ['壬', '戊', '水', '압박과 열기가 높아지는 시기이므로 냉정한 여유와 유연함(물 기운)이 방패가 됩니다'],
      6: ['壬', '癸', '水', '한여름의 극심한 압박을 식혀줄 차분한 전략과 휴식(물 기운)이 최우선입니다'],
      7: ['丁', '甲', '水', '뜨겁고 건조한 흐름 속에서 유연한 대처와 여유(물 기운)를 챙기는 것이 유리합니다'],
      8: ['丁', '甲', '火', '강한 기질과 실력을 정교한 목표와 열정(불 기운)으로 단련할 때 큰 인물이 됩니다'],
      9: ['丁', '甲', '火', '매우 단단한 에너지를 전문적 집중력과 따뜻한 소통(불 기운)으로 다듬는 것이 핵심입니다'],
      10:['甲', '壬', '水', '고집이 세지기 쉬운 시기에 유연한 사고와 소통(물 기운)이 큰 돌파구가 됩니다'],
      11:['丁', '丙', '火', '차가운 초겨울에 식기 쉬운 의욕을 따뜻한 열정과 표현력(불 기운)으로 살려야 합니다'],
      0: ['丁', '甲', '火', '추운 한겨울에는 따뜻한 인간관계와 적극적인 실행력(불 기운)이 가장 큰 힘입니다'],
      1: ['丙', '丁', '火', '무거운 겨울 끝자락에 밝은 에너지와 열정(불 기운)을 불어넣을 때 크게 풀립니다']
    },
    7: {
      2: ['己', '壬', '水', '보석 같은 섬세함을 맑은 지혜와 유연한 표현(물 기운)으로 닦아낼 때 빛납니다'],
      3: ['壬', '甲', '水', '부드러운 소통과 유연한 아이디어(물 기운)가 본인의 가치를 가장 잘 드러냅니다'],
      4: ['壬', '甲', '水', '복잡함 속에 묻히지 않도록 깔끔한 정리력과 유연한 소통(물 기운)이 꼭 필요합니다'],
      5: ['壬', '甲', '水', '스트레스와 열기를 식히고 감각을 살려주는 차분한 여유(물 기운)가 큰 도움이 됩니다'],
      6: ['壬', '己', '水', '한여름의 강한 압박 속에서 멘탈을 지키는 냉정함과 휴식(물 기운)이 최우선입니다'],
      7: ['壬', '庚', '水', '건조하고 예민해지기 쉬운 시기에 유연한 태도와 지혜(물 기운)가 해결 열쇠입니다'],
      8: ['壬', '甲', '水', '맑은 감각에 유연한 표현력과 지혜(물 기운)를 더하면 전문성이 크게 인정받습니다'],
      9: ['壬', '甲', '水', '뛰어난 기준과 완벽주의를 부드러운 소통과 지혜(물 기운)로 풀어낼 때 인기가 높습니다'],
      10:['壬', '甲', '水', '예민함과 답답함을 시원하게 씻어내는 유연한 대화와 여유(물 기운)가 좋습니다'],
      11:['壬', '丙', '火', '차가운 초겨울에 마음을 데워주는 따뜻한 온기와 밝은 활동(불 기운)이 필요합니다'],
      0: ['丙', '戊', '火', '추운 한겨울에는 햇살처럼 따뜻한 사람과 밝은 환경(불 기운)이 최우선입니다'],
      1: ['丙', '壬', '火', '얼어붙은 겨울 끝자락을 녹이는 따뜻한 활력(불 기운)이 재능을 크게 살려줍니다']
    },
    8: {
      2: ['庚', '丙', '金', '봄에 에너지가 흩어지기 쉬우므로 명확한 기준과 실행력(쇠 기운)으로 중심을 잡으세요'],
      3: ['戊', '辛', '金', '아이디어가 넘치는 만큼 깔끔한 마감과 원칙(쇠 기운)을 세우면 성과가 확실해집니다'],
      4: ['甲', '庚', '金', '답답한 벽을 뚫는 명쾌한 판단력과 전문성(쇠 기운)이 큰 힘이 됩니다'],
      5: ['壬', '庚', '金', '에너지가 소모되기 쉬운 초여름에 탄탄한 실력과 원칙(쇠 기운)으로 뒷심을 챙기세요'],
      6: ['癸', '庚', '金', '바쁘고 뜨거운 시기에 체력과 전문 기반(쇠 기운)을 꾸준히 보충하는 것이 최우선입니다'],
      7: ['辛', '甲', '金', '압박이 커지는 시기이므로 정교한 실력과 명확한 선 긋기(쇠 기운)가 꼭 필요합니다'],
      8: ['戊', '丁', '土', '넓고 강한 에너지를 안정된 그릇과 꾸준한 루틴(흙 기운)으로 담아낼 때 큰 부를 이룹니다'],
      9: ['甲', '庚', '木', '풍부한 지혜를 구체적인 기획과 새로운 도전(나무 기운)으로 펼쳐내면 크게 성장합니다'],
      10:['甲', '丙', '木', '막힌 흐름을 뚫어주는 창의적 시도와 성장 에너지(나무 기운)가 돌파구입니다'],
      11:['戊', '丙', '火', '차가운 초겨울에 강한 에너지를 따뜻한 활력과 밝은 표현(불 기운)으로 이끌면 좋습니다'],
      0: ['戊', '丙', '火', '추운 한겨울에 생각이 깊어져 멈추지 않도록 따뜻한 실행력(불 기운)과 안정감(흙 기운)이 필수입니다'],
      1: ['丙', '甲', '火', '얼어붙은 겨울 끝자락을 녹이는 밝은 열정과 적극적 행동(불 기운)이 최우선입니다']
    },
    9: {
      2: ['辛', '丙', '金', '초봄에 섬세한 감각을 뒷받침할 단단한 실력과 기준(쇠 기운)을 세우면 좋습니다'],
      3: ['庚', '辛', '金', '에너지 소모가 큰 시기이므로 명확한 우선순위와 전문성(쇠 기운)이 체력을 지켜줍니다'],
      4: ['丙', '辛', '金', '복잡한 환경에서 깔끔한 판단력과 전문 기술(쇠 기운)이 돌파구가 됩니다'],
      5: ['辛', '庚', '金', '지치기 쉬운 초여름에 내실을 다지는 전문 기반과 원칙(쇠 기운)이 꼭 필요합니다'],
      6: ['庚', '辛', '金', '한여름의 빠른 소모를 막아주는 단단한 루틴과 실력 축적(쇠 기운)이 최우선입니다'],
      7: ['庚', '辛', '金', '압박을 견뎌내는 명확한 경계선과 전문성(쇠 기운)이 큰 보호막이 됩니다'],
      8: ['丁', '甲', '火', '맑고 차분한 기운에 따뜻한 열정과 적극성(불 기운)을 더하면 매력이 살아납니다'],
      9: ['辛', '丙', '火', '서늘해지는 시기에 밝은 표현력과 따뜻한 대인 교류(불 기운)가 활력을 줍니다'],
      10:['辛', '甲', '金', '건조한 시기에 흔들리지 않는 전문 기준과 집중력(쇠 기운)이 실속을 만들어줍니다'],
      11:['庚', '辛', '火', '차가운 초겨울에 마음을 밝히는 따뜻한 열정과 활동성(불 기운)이 필요합니다'],
      0: ['丙', '辛', '火', '추운 한겨울에는 햇살 같은 밝은 환경과 적극적 표현(불 기운)이 가장 중요합니다'],
      1: ['丙', '丁', '火', '얼어붙은 겨울 끝자락을 녹이는 따뜻한 실행력과 온기(불 기운)가 운을 크게 엽니다']
    }
  };

  // 일간별 쉬운 성향 프로필
  const DAY_MASTER_PROFILE = {
    0: { title: '큰 나무(갑목) 타입', short: '우직한 개척자', core: '곧은 추진력과 자존심, 한 번 정한 목표를 끝까지 밀고 나가는 리더형 기질', watch: '융통성이 부족해 보이거나 혼자 짊어지려는 경향' },
    1: { title: '덩굴·화초(을목) 타입', short: '유연한 전략가', core: '뛰어난 적응력과 눈치, 어떤 환경에서도 살아남아 실속을 챙기는 외교형 기질', watch: '결정을 미루거나 주변 눈치를 지나치게 보는 경향' },
    2: { title: '태양(병화) 타입', short: '밝은 에너지 리더', core: '시원시원한 표현력과 열정, 주변 분위기를 밝히고 사람을 모으는 개방형 기질', watch: '성급한 결정이나 감정 기복, 마무리가 느슨해지는 경향' },
    3: { title: '등불·용광로(정화) 타입', short: '섬세한 몰입가', core: '예리한 통찰력과 깊은 집중력, 한 분야를 파고들어 완성도를 높이는 장인형 기질', watch: '속으로 스트레스를 쌓아두거나 예민해지는 경향' },
    4: { title: '큰 산(무토) 타입', short: '듬직한 중심축', core: '변함없는 신용과 포용력, 큰 판을 보며 흔들리지 않고 버텨내는 안정형 기질', watch: '변화를 시작하는 데 시간이 오래 걸리고 고집이 세지는 경향' },
    5: { title: '비옥한 들판(기토) 타입', short: '실속 있는 관리자', core: '꼼꼼한 관리 능력과 다재다능함, 현실적 감각으로 결과를 챙기는 실무형 기질', watch: '생각이 많아져 실행이 늦어지거나 남의 일을 떠안는 경향' },
    6: { title: '단단한 강철(경금) 타입', short: '단호한 해결사', core: '명확한 결단력과 의리, 복잡한 문제를 단칼에 정리하고 위기를 돌파하는 개혁형 기질', watch: '표현이 직설적이어서 오해를 사거나 완벽을 강요하는 경향' },
    7: { title: '정교한 보석(신금) 타입', short: '예리한 감각가', core: '뛰어난 심미안과 디테일, 깔끔한 기준과 자존감으로 높은 품질을 만드는 전문가 기질', watch: '스스로와 타인에게 지나치게 까다로워져 피로해지는 경향' },
    8: { title: '넓은 바다(임수) 타입', short: '유연한 큰 그림 전략가', core: '스케일 큰 사고와 빠른 상황 파악, 변화에 유연하게 올라타는 전략형 기질', watch: '관심사가 넓어 에너지가 분산되거나 마무리가 흐려지는 경향' },
    9: { title: '단비·샘물(계수) 타입', short: '맑은 직관 기획자', core: '섬세한 공감력과 번뜩이는 아이디어, 상황에 자연스럽게 스며드는 기획형 기질', watch: '걱정이 앞서거나 감정 소모가 커져 쉽게 지치는 경향' }
  };

  // =========================================================================
  // 1. 오행 정량 세력 점수화 & 에너지 강도 판정
  // =========================================================================
  function computeElementPower(saju) {
    const p = saju.pillars;
    const activePillars = [
      { key: 'year',  label: '연주', pillar: p.year,  stemW: 10, branchW: 12 },
      { key: 'month', label: '월주', pillar: p.month, stemW: 12, branchW: 36 },
      { key: 'day',   label: '일주', pillar: p.day,   stemW: 10, branchW: 16 }
    ];
    if (p.hour) {
      activePillars.push({ key: 'hour', label: '시주', pillar: p.hour, stemW: 10, branchW: 14 });
    }

    const rawCounts = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    const stemCounts = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    const branchCounts = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    const weighted = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    const monthElem = p.month.branch.elem;

    const seasonFactor = {};
    for (const e of ELEMS) {
      if (e === monthElem) seasonFactor[e] = 1.25;
      else if (e === ELEM_GENERATES[monthElem]) seasonFactor[e] = 1.12;
      else if (e === ELEM_GENERATED_BY[monthElem]) seasonFactor[e] = 0.95;
      else if (e === ELEM_CONTROLLED_BY[monthElem]) seasonFactor[e] = 0.85;
      else seasonFactor[e] = 0.75;
    }

    for (const item of activePillars) {
      const stElem = item.pillar.stem.elem;
      const brElem = item.pillar.branch.elem;
      rawCounts[stElem]++;
      stemCounts[stElem]++;
      rawCounts[brElem]++;
      branchCounts[brElem]++;

      weighted[stElem] += item.stemW;
      for (const h of item.pillar.hidden) {
        weighted[h.stem.elem] += item.branchW * (h.days / 30.0);
      }
    }

    const adjusted = {};
    let totalScore = 0;
    for (const e of ELEMS) {
      adjusted[e] = weighted[e] * seasonFactor[e];
      totalScore += adjusted[e];
    }

    const percent = {};
    for (const e of ELEMS) {
      percent[e] = Number(((adjusted[e] / totalScore) * 100).toFixed(1));
    }

    const dmElem = p.day.stem.elem;
    const roots = [];
    for (const item of activePillars) {
      for (const h of item.pillar.hidden) {
        if (h.stem.elem === dmElem) {
          roots.push({
            pillar: item.label,
            branch: item.pillar.branch.hanja,
            stem: h.stem.hanja,
            role: h.role,
            strength: h.role === '본기' ? '강한 기반' : (h.role === '중기' ? '중간 기반' : '보조 기반')
          });
        }
      }
    }

    const friendElem = dmElem;
    const resourceElem = ELEM_GENERATED_BY[dmElem];
    const outputElem = ELEM_GENERATES[dmElem];
    const wealthElem = ELEM_CONTROLS[dmElem];
    const officerElem = ELEM_CONTROLLED_BY[dmElem];

    const groupPercent = {
      '비겁': percent[friendElem],
      '인성': percent[resourceElem],
      '식상': percent[outputElem],
      '재성': percent[wealthElem],
      '관성': percent[officerElem]
    };

    const isAllyElem = e => (e === friendElem || e === resourceElem);
    const deukRyeong = isAllyElem(p.month.branch.elem);
    const deukJi = isAllyElem(p.day.branch.elem);

    let allyCharCount = 0;
    let totalCharCount = 0;
    for (const item of activePillars) {
      if (item.key !== 'day') {
        totalCharCount++;
        if (isAllyElem(item.pillar.stem.elem)) allyCharCount++;
      }
      totalCharCount++;
      if (isAllyElem(item.pillar.branch.elem)) allyCharCount++;
    }
    const deukSe = allyCharCount >= Math.ceil(totalCharCount / 2);

    const allyPercent = Number((groupPercent['비겁'] + groupPercent['인성']).toFixed(1));
    let strengthLevel, strengthPlain, strengthNote;
    if (allyPercent < 22) {
      strengthLevel = '극약';
      strengthPlain = '환경 적응 · 협업 특화형';
      strengthNote = '혼자 모든 짐을 지기보다 좋은 조직·시스템·파트너의 흐름에 올라탈 때 훨씬 큰 성과를 내는 구조입니다. 체력 충전과 든든한 조력자 확보가 핵심입니다.';
    } else if (allyPercent < 42) {
      strengthLevel = '신약';
      strengthPlain = '유연 · 보강 필요형';
      strengthNote = '상황을 읽는 눈과 배려심이 좋지만, 외부 요구가 몰리면 쉽게 피로해질 수 있습니다. 체력·전문 자격·신뢰할 수 있는 동료로 내 편을 늘릴수록 힘이 살아납니다.';
    } else if (allyPercent <= 58) {
      strengthLevel = '중화';
      strengthPlain = '균형 · 안정 조화형';
      strengthNote = '내 힘과 외부 환경의 균형이 아주 잘 잡혀 있습니다. 무리하지 않고 상황에 맞게 주도하거나 협력할 수 있는 탄탄한 기본기입니다.';
    } else if (allyPercent <= 76) {
      strengthLevel = '신강';
      strengthPlain = '에너지 주도 · 실행형';
      strengthNote = '자기 주관과 버티는 힘이 아주 강합니다. 안에 쌓인 에너지를 일·콘텐츠·재물·사회적 역할로 적극적으로 밖으로 풀어낼수록 운이 트입니다.';
    } else {
      strengthLevel = '극강';
      strengthPlain = '강력한 돌파 · 독립형';
      strengthNote = '자기 추진력이 매우 강해 남의 틀에 억지로 맞추면 답답해집니다. 독립적인 목표와 창의적 표현으로 에너지를 시원하게 발산하는 것이 가장 유리합니다.';
    }

    return {
      rawCounts,
      stemCounts,
      branchCounts,
      seasonFactor,
      percent,
      groupPercent,
      roots,
      deukRyeong,
      deukJi,
      deukSe,
      allyCharCount,
      totalCharCount,
      allyPercent,
      strengthLevel,
      strengthPlain,
      strengthNote,
      elemRoles: {
        '비겁': friendElem,
        '인성': resourceElem,
        '식상': outputElem,
        '재성': wealthElem,
        '관성': officerElem
      }
    };
  }

  // =========================================================================
  // 2. 격국(사회적 강점 스타일) 판정
  // =========================================================================
  function determineGyeokguk(saju) {
    const p = saju.pillars;
    const dmIdx = p.day.stem.idx;
    const mb = p.month.branch;
    const visibleStems = [p.year.stem.idx, p.month.stem.idx];
    if (p.hour) visibleStems.push(p.hour.stem.idx);

    const monthMainGod = p.month.branchTenGod;
    const yanginMap = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 };
    if (dmIdx in yanginMap && mb.idx === yanginMap[dmIdx]) {
      return {
        name: '양인격',
        shortName: '양인격',
        plainTitle: '위기 돌파 · 승부사형',
        basis: `월지 ${mb.hanja}(${mb.kor})가 일간 ${p.day.stem.hanja}의 양인`,
        category: '강한 추진력 타입',
        summary: '남들이 망설이는 어려운 상황에서 과감하게 돌파하는 힘이 탁월합니다. 명확한 규칙과 전문 기술을 갖추면 조직의 핵심 해결사로 크게 인정받습니다.'
      };
    }
    if (monthMainGod === '비견') {
      return {
        name: '건록격',
        shortName: '건록격',
        plainTitle: '자수성가 · 독립 실무형',
        basis: `월지 ${mb.hanja}(${mb.kor}) 본기가 일간의 건록`,
        category: '독립 자립 타입',
        summary: '누구에게 기대지 않고 스스로 실력과 기반을 다지는 자립심이 강합니다. 꾸준한 전문성과 현실적인 수익 모델을 쌓을수록 노후까지 탄탄합니다.'
      };
    }
    if (monthMainGod === '겁재') {
      return {
        name: '월겁격',
        shortName: '월겁격',
        plainTitle: '경쟁 돌파 · 팀 리더형',
        basis: `월지 ${mb.hanja}(${mb.kor}) 본기가 일간의 겁재`,
        category: '도전·협업 타입',
        summary: '경쟁 환경에서 오히려 집중력이 살아나고 사람을 모으는 힘이 있습니다. 공정한 역할 분담과 규칙을 세우면 큰 프로젝트를 이끄는 리더가 됩니다.'
      };
    }

    const orderedHidden = [...p.month.hidden].reverse();
    let chosen = null;
    for (const h of orderedHidden) {
      if (visibleStems.includes(h.stem.idx) && h.tenGod !== '비견' && h.tenGod !== '겁재') {
        chosen = { ...h, transpired: true };
        break;
      }
    }
    if (!chosen) {
      const main = orderedHidden.find(h => h.tenGod !== '비견' && h.tenGod !== '겁재') || orderedHidden[0];
      chosen = { ...main, transpired: false };
    }

    const gyeokPlain = {
      '정관': { title: '원칙과 신뢰의 관리자·전문가형', desc: '약속과 책임을 중시하며 체계적인 조직, 공공·대기업, 전문 자격 분야에서 차곡차곡 평판과 지위를 쌓아가는 타입입니다.' },
      '편관': { title: '어려운 문제를 해결하는 카리스마 리더형', desc: '압박이 큰 과제일수록 빛을 발하며, 빠른 결단력과 책임감으로 팀과 조직의 난제를 돌파해 권위를 얻는 타입입니다.' },
      '정재': { title: '성실한 축적과 실속의 자산 관리형', desc: '허황된 모험보다 확실한 실익과 꾸준한 성실함을 중시하며, 안정적인 수입과 재무 관리를 통해 탄탄한 기반을 만드는 타입입니다.' },
      '편재': { title: '기회를 포착해 판을 키우는 사업가·확장형', desc: '시장 흐름과 사람의 니즈를 빠르게 읽고, 넓은 인맥과 실행력으로 새로운 수익 기회와 사업을 키워내는 타입입니다.' },
      '정인': { title: '깊은 전문성과 신뢰의 교육·기획·연구형', desc: '배우고 정리하는 힘이 뛰어나며, 자격·학문·기획·멘토링 등 지적 신뢰가 중요한 분야에서 오래 사랑받는 타입입니다.' },
      '편인': { title: '남다른 통찰력의 전략가·특수 전문가형', desc: '남들이 놓치는 틈새와 본질을 빠르게 꿰뚫어 보며, 독창적인 기획·IT·컨설팅·콘텐츠·특수 기술 분야에서 두각을 나타내는 타입입니다.' },
      '식신': { title: '꾸준한 실력으로 가치를 만드는 생산·장인형', desc: '온화한 태도와 꾸준한 연구·제작 능력으로 자신만의 확실한 기술과 단골·신뢰를 쌓아 풍요로운 삶을 만드는 타입입니다.' },
      '상관': { title: '틀을 깨고 성과를 내는 혁신·표현가형', desc: '뛰어난 언변·감각·문제의식으로 기존 방식을 개선하며, 마케팅·창작·세일즈·기술 혁신 등 개성이 무기인 분야에서 크게 빛나는 타입입니다.' }
    };

    const gName = `${chosen.tenGod}격`;
    const meta = gyeokPlain[chosen.tenGod] || { title: '균형 성장형', desc: '자신만의 강점을 중심으로 꾸준히 사회와 호흡하며 성장하는 타입입니다.' };
    return {
      name: gName,
      shortName: gName,
      plainTitle: meta.title,
      basis: `월지 ${mb.hanja} 지장간 ${chosen.role} ${chosen.stem.hanja}(${chosen.tenGod}) ${chosen.transpired ? '천간 투간' : '본기 기준'}`,
      category: '핵심 강점 타입',
      summary: meta.desc
    };
  }

  // =========================================================================
  // 3. 나에게 힘이 되는 기운(용신·조후·희신/기신) 산출
  // =========================================================================
  function determineYongsin(saju, power, gyeok) {
    const p = saju.pillars;
    const dmIdx = p.day.stem.idx;
    const mbIdx = p.month.branch.idx;

    const johuRaw = JOHU_TABLE[dmIdx][mbIdx];
    const allStemsHanja = [p.year.stem.hanja, p.month.stem.hanja, p.day.stem.hanja];
    if (p.hour) allStemsHanja.push(p.hour.stem.hanja);
    const allHiddenHanja = [p.year, p.month, p.day, p.hour]
      .filter(Boolean)
      .flatMap(pl => pl.hidden.map(h => h.stem.hanja));

    const hasJohu1 = allStemsHanja.includes(johuRaw[0]) || allHiddenHanja.includes(johuRaw[0]);
    const hasJohu2 = allStemsHanja.includes(johuRaw[1]) || allHiddenHanja.includes(johuRaw[1]);
    const isExtremeSeason = [5, 6, 7, 11, 0, 1].includes(mbIdx);

    const johu = {
      primaryStem: johuRaw[0],
      secondaryStem: johuRaw[1],
      element: johuRaw[2],
      reason: johuRaw[3],
      hasPrimary: hasJohu1,
      hasSecondary: hasJohu2,
      priority: isExtremeSeason ? '매우 중요 (더위/추위 조절 필요 계절)' : '보통 (온화한 계절)',
      status: hasJohu1
        ? `사주 안에 이미 이 조절 기운을 잘 갖추고 있습니다`
        : (hasJohu2 ? `보조 조절 기운이 있어 기본 균형은 잡혀 있습니다` : `사주 안에 부족하므로 생활 습관과 운에서 채워주면 크게 좋아집니다`)
    };

    const r = power.elemRoles;
    let eokbuElem, eokbuHeesin, eokbuGisin, eokbuReason;

    if (power.strengthLevel === '신강' || power.strengthLevel === '극강') {
      const outputScore = power.percent[r['식상']];
      const officerScore = power.percent[r['관성']];

      if (power.groupPercent['인성'] > power.groupPercent['비겁'] + 8) {
        eokbuElem = r['재성'];
        eokbuHeesin = r['식상'];
        eokbuReason = `생각과 준비 에너지가 풍부한 편이므로, 머릿속 계획을 현실의 성과와 수익으로 연결하는 ${ELEM_PLAIN[eokbuElem]}이 가장 큰 힘이 됩니다.`;
      } else if (power.strengthLevel === '극강') {
        eokbuElem = r['식상'];
        eokbuHeesin = r['재성'];
        eokbuReason = `내면 에너지가 매우 강하므로 억누르기보다 재능·표현·콘텐츠로 시원하게 발산하는 ${ELEM_PLAIN[eokbuElem]}이 핵심 열쇠입니다.`;
      } else {
        if (officerScore >= 8 && officerScore <= 28) {
          eokbuElem = r['관성'];
          eokbuHeesin = r['재성'];
          eokbuReason = `주도력과 에너지가 탄탄하므로, 명확한 목표와 사회적 책임·직책을 통해 그릇을 키워주는 ${ELEM_PLAIN[eokbuElem]}이 가장 잘 맞습니다.`;
        } else if (outputScore >= 5) {
          eokbuElem = r['식상'];
          eokbuHeesin = r['재성'];
          eokbuReason = `넘치는 에너지를 나만의 기술과 결과물로 풀어내는 ${ELEM_PLAIN[eokbuElem]}과 ${ELEM_PLAIN[eokbuHeesin]}이 운을 여는 핵심입니다.`;
        } else {
          eokbuElem = r['재성'];
          eokbuHeesin = r['관성'];
          eokbuReason = `강한 추진력을 실질적인 경제적 성과로 연결해 주는 ${ELEM_PLAIN[eokbuElem]}이 가장 중요합니다.`;
        }
      }
      eokbuGisin = [r['비겁'], r['인성']];
    } else if (power.strengthLevel === '신약' || power.strengthLevel === '극약') {
      if (power.groupPercent['관성'] >= 22) {
        eokbuElem = r['인성'];
        eokbuHeesin = r['비겁'];
        eokbuReason = `주변의 기대와 책임이 크게 작용하는 구조이므로, 압박을 실력과 여유로 바꿔주는 배움·자격·휴식 에너지인 ${ELEM_PLAIN[eokbuElem]}이 최우선입니다.`;
      } else if (power.groupPercent['재성'] >= 25 && power.groupPercent['인성'] < 12) {
        eokbuElem = r['비겁'];
        eokbuHeesin = r['인성'];
        eokbuReason = `챙겨야 할 일과 기회는 많은데 혼자 감당하기 버거울 수 있으므로, 체력과 든든한 동료·협업을 의미하는 ${ELEM_PLAIN[eokbuElem]}이 큰 힘이 됩니다.`;
      } else {
        eokbuElem = r['인성'];
        eokbuHeesin = r['비겁'];
        eokbuReason = `에너지를 먼저 채우고 시작할수록 결과가 좋아지므로, 나를 든든히 뒷받침해 주는 ${ELEM_PLAIN[eokbuElem]}과 ${ELEM_PLAIN[eokbuHeesin]}이 가장 중요합니다.`;
      }
      eokbuGisin = [r['관성'], r['재성'], r['식상']].filter(e => e !== eokbuElem && e !== eokbuHeesin).slice(0, 2);
    } else {
      if (isExtremeSeason) {
        eokbuElem = johu.element;
        eokbuHeesin = ELEM_GENERATED_BY[eokbuElem];
        eokbuReason = `기본 에너지가 균형을 잘 이루고 있으므로, 태어난 계절의 온도와 컨디션을 맞춰주는 ${ELEM_PLAIN[eokbuElem]}을 채우는 것이 가장 효과적입니다.`;
      } else {
        const sorted = [...ELEMS].sort((a, b) => power.percent[a] - power.percent[b]);
        eokbuElem = sorted[0];
        eokbuHeesin = sorted[1];
        eokbuReason = `전반적인 힘의 균형이 좋으므로, 사주에서 가장 비어 있는 ${ELEM_PLAIN[eokbuElem]}(${power.percent[eokbuElem]}%)을 보충해 순환을 완성하는 것이 유리합니다.`;
      }
      const strongest = [...ELEMS].sort((a, b) => power.percent[b] - power.percent[a])[0];
      eokbuGisin = [strongest];
    }

    let tonggwan = null;
    const clashPairs = [['木', '土', '火'], ['土', '水', '金'], ['水', '火', '木'], ['火', '金', '土'], ['金', '木', '水']];
    for (const [e1, e2, bridge] of clashPairs) {
      if (power.percent[e1] >= 25 && power.percent[e2] >= 25 && power.percent[bridge] < 16) {
        tonggwan = {
          element: bridge,
          pair: `${ELEM_KOR[e1]} ↔ ${ELEM_KOR[e2]}`,
          reason: `${ELEM_KOR[e1]}과 ${ELEM_KOR[e2]} 기운이 서로 부딪히기 쉬우므로, 중간에서 갈등을 부드럽게 이어주는 ${ELEM_PLAIN[bridge]}이 좋은 완충 역할을 합니다.`
        };
        break;
      }
    }

    const primaryElem = eokbuElem;
    const secondaryElem = (johu.element !== primaryElem && isExtremeSeason) ? johu.element : eokbuHeesin;
    const favorableElems = Array.from(new Set([primaryElem, secondaryElem, eokbuHeesin]));
    const unfavorableElems = eokbuGisin.filter(e => !favorableElems.includes(e));

    return {
      primaryElem,
      secondaryElem,
      favorableElems,
      unfavorableElems,
      eokbu: { element: eokbuElem, heesin: eokbuHeesin, reason: eokbuReason },
      johu,
      tonggwan
    };
  }

  // =========================================================================
  // 4. 형충회합(시너지 & 주의 변화 지점) 추출
  // =========================================================================
  function extractInteractions(pillarList) {
    const stems = pillarList.map(x => ({ key: x.key, label: x.label, idx: x.stemIdx, hanja: M.STEMS[x.stemIdx].hanja }));
    const branches = pillarList.map(x => ({ key: x.key, label: x.label, idx: x.branchIdx, hanja: M.BRANCHES[x.branchIdx].hanja }));
    const monthBranchElem = pillarList.find(x => x.key === 'month')?.branchIdx !== undefined
      ? M.BRANCHES[pillarList.find(x => x.key === 'month').branchIdx].elem
      : null;

    const results = {
      stemCombines: [],
      stemClashes: [],
      branchSixCombines: [],
      branchTrines: [],
      branchDirectionals: [],
      branchClashes: [],
      branchPunishes: [],
      branchBreaks: [],
      branchHarms: [],
      branchWonjin: [],
      branchGuimun: []
    };

    for (let i = 0; i < stems.length; i++) {
      for (let j = i + 1; j < stems.length; j++) {
        const a = stems[i], b = stems[j];
        for (const [s1, s2, resElem, label, plain] of STEM_COMBINE) {
          if ((a.idx === s1 && b.idx === s2) || (a.idx === s2 && b.idx === s1)) {
            const transformed = (monthBranchElem === resElem);
            results.stemCombines.push({
              pair: `${a.label}·${b.label}`,
              name: label,
              resultElem: resElem,
              plain,
              note: transformed ? `${ELEM_KOR[resElem]} 성격으로 강하게 결속` : '서로 끌어당겨 협력',
              involvesExternal: a.key.startsWith('luck') || b.key.startsWith('luck')
            });
          }
        }
        for (const [s1, s2, label, plain] of STEM_CLASH) {
          if ((a.idx === s1 && b.idx === s2) || (a.idx === s2 && b.idx === s1)) {
            results.stemClashes.push({
              pair: `${a.label}·${b.label}`,
              name: label,
              plain,
              involvesExternal: a.key.startsWith('luck') || b.key.startsWith('luck')
            });
          }
        }
      }
    }

    for (let i = 0; i < branches.length; i++) {
      for (let j = i + 1; j < branches.length; j++) {
        const a = branches[i], b = branches[j];
        const pairStr = `${a.label}·${b.label}`;
        const ext = a.key.startsWith('luck') || b.key.startsWith('luck');

        for (const [b1, b2, resElem, label, plain] of BRANCH_SIX_COMBINE) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchSixCombines.push({ pair: pairStr, name: label, resultElem: resElem, plain, involvesExternal: ext });
          }
        }
        for (const [b1, b2, label, plain] of BRANCH_CLASH) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchClashes.push({ pair: pairStr, name: label, plain, involvesExternal: ext });
          }
        }
        if (a.idx === b.idx && BRANCH_SELF_PUNISH.includes(a.idx)) {
          results.branchPunishes.push({
            pair: pairStr,
            name: `${a.hanja}${b.hanja} 자형`,
            plain: '같은 성향이 겹쳐 스스로 부담을 키우기 쉬우니 여유를 가지면 좋습니다',
            involvesExternal: ext
          });
        }
        for (const [b1, b2, label, plain] of BRANCH_PUNISH_PAIR) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchPunishes.push({ pair: pairStr, name: label, plain, involvesExternal: ext });
          }
        }
        for (const [b1, b2, label, plain] of BRANCH_BREAK) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchBreaks.push({ pair: pairStr, name: label, plain, involvesExternal: ext });
          }
        }
        for (const [b1, b2, label, plain] of BRANCH_HARM) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchHarms.push({ pair: pairStr, name: label, plain, involvesExternal: ext });
          }
        }
        for (const [b1, b2, label, plain] of BRANCH_WONJIN) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchWonjin.push({ pair: pairStr, name: label, plain, involvesExternal: ext });
          }
        }
        for (const [b1, b2, label, plain] of BRANCH_GUIMUN) {
          if ((a.idx === b1 && b.idx === b2) || (a.idx === b2 && b.idx === b1)) {
            results.branchGuimun.push({ pair: pairStr, name: label, plain, involvesExternal: ext });
          }
        }
      }
    }

    const brSet = new Set(branches.map(b => b.idx));
    for (const [b1, b2, b3, elem, label, plain] of BRANCH_TRINE) {
      const has1 = brSet.has(b1), has2 = brSet.has(b2), has3 = brSet.has(b3);
      if (has1 && has2 && has3) {
        const matched = branches.filter(x => x.idx === b1 || x.idx === b2 || x.idx === b3);
        results.branchTrines.push({
          type: '큰 시너지(삼합)',
          name: label,
          resultElem: elem,
          plain,
          pair: matched.map(x => x.label).join('·'),
          involvesExternal: matched.some(x => x.key.startsWith('luck'))
        });
      } else if (has2 && (has1 || has3)) {
        const pairIdxs = has1 ? [b1, b2] : [b2, b3];
        const matched = branches.filter(x => pairIdxs.includes(x.idx));
        results.branchTrines.push({
          type: '부분 시너지(반합)',
          name: `${ELEM_KOR[elem]} 시너지`,
          resultElem: elem,
          plain,
          pair: matched.map(x => x.label).join('·'),
          involvesExternal: matched.some(x => x.key.startsWith('luck'))
        });
      }
    }

    for (const [b1, b2, b3, elem, label, plain] of BRANCH_DIRECTIONAL) {
      if (brSet.has(b1) && brSet.has(b2) && brSet.has(b3)) {
        const matched = branches.filter(x => x.idx === b1 || x.idx === b2 || x.idx === b3);
        results.branchDirectionals.push({
          name: label,
          resultElem: elem,
          plain,
          pair: matched.map(x => x.label).join('·'),
          involvesExternal: matched.some(x => x.key.startsWith('luck'))
        });
      }
    }

    return results;
  }

  // =========================================================================
  // 5. 타고난 매력 · 귀인 · 주의 포인트 (핵심 신살 순화)
  // =========================================================================
  function extractShinsal(saju) {
    const p = saju.pillars;
    const list = [
      { key: 'year', label: '초년(연주)', pillar: p.year },
      { key: 'month', label: '청년(월주)', pillar: p.month },
      { key: 'day', label: '본인(일주)', pillar: p.day }
    ];
    if (p.hour) list.push({ key: 'hour', label: '말년(시주)', pillar: p.hour });

    const dmIdx = p.day.stem.idx;
    const dbIdx = p.day.branch.idx;
    const ybIdx = p.year.branch.idx;
    const found = [];

    const addSal = (name, plainName, type, basis, desc) => {
      found.push({ name, plainName, type, basis, desc });
    };

    const cheonEulMap = {
      0: [1, 7], 4: [1, 7], 6: [1, 7],
      1: [0, 8], 5: [0, 8],
      2: [11, 9], 3: [11, 9],
      8: [3, 5], 9: [3, 5],
      7: [2, 6]
    };
    const ceHits = list.filter(x => cheonEulMap[dmIdx].includes(x.pillar.branch.idx));
    if (ceHits.length) {
      addSal('천을귀인', '결정적 순간 돕는 귀인복', '강점',
        ceHits.map(x => x.label).join(', '),
        '어려운 고비마다 좋은 사람이나 뜻밖의 해결책이 나타나는 복이 있습니다. 평소 인연을 소중히 하면 큰 덕을 봅니다.');
    }

    const munchangMap = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
    const mcHits = list.filter(x => x.pillar.branch.idx === munchangMap[dmIdx]);
    if (mcHits.length) {
      addSal('문창귀인', '배움·글쓰기·시험운', '강점',
        mcHits.map(x => x.label).join(', '),
        '이해력과 표현력이 뛰어나 자격증, 기획서 작성, 강의, 콘텐츠 제작 등 지식을 다루는 일에서 유리합니다.');
    }

    const geumyeoMap = [4, 5, 7, 8, 7, 8, 10, 11, 1, 2];
    const gyHits = list.filter(x => x.pillar.branch.idx === geumyeoMap[dmIdx]);
    if (gyHits.length) {
      addSal('금여록', '안정된 생활과 배우자 복', '강점',
        gyHits.map(x => x.label).join(', '),
        '삶의 기반이 편안하게 자리 잡기 쉽고, 배우자나 주변의 따뜻한 지지를 받는 기운이 있습니다.');
    }

    function trineGroup(bIdx) {
      if ([8, 0, 4].includes(bIdx)) return { dohwa: 9, yeokma: 2, hwagae: 4 };
      if ([11, 3, 7].includes(bIdx)) return { dohwa: 0, yeokma: 5, hwagae: 7 };
      if ([2, 6, 10].includes(bIdx)) return { dohwa: 3, yeokma: 8, hwagae: 10 };
      return { dohwa: 6, yeokma: 11, hwagae: 1 };
    }
    const gDay = trineGroup(dbIdx);
    const gYear = trineGroup(ybIdx);

    const dohwaHits = list.filter(x => x.pillar.branch.idx === gDay.dohwa || x.pillar.branch.idx === gYear.dohwa);
    if (dohwaHits.length) {
      addSal('도화살', '시선을 끄는 매력·브랜딩 힘', '매력',
        dohwaHits.map(x => x.label).join(', '),
        '사람들의 호감을 쉽게 얻는 타고난 매력이 있습니다. 영업·마케팅·강의·SNS·대면 서비스에서 큰 무기가 됩니다.');
    }
    const yeokmaHits = list.filter(x => x.pillar.branch.idx === gDay.yeokma || x.pillar.branch.idx === gYear.yeokma);
    if (yeokmaHits.length) {
      addSal('역마살', '이동·해외·활동에서 풀리는 운', '특성',
        yeokmaHits.map(x => x.label).join(', '),
        '한자리에 가만히 있기보다 출장, 여행, 이직, 해외 교류, 온라인 확장처럼 역동적으로 움직일수록 기회가 열립니다.');
    }
    const hwagaeHits = list.filter(x => x.pillar.branch.idx === gDay.hwagae || x.pillar.branch.idx === gYear.hwagae);
    if (hwagaeHits.length) {
      addSal('화개살', '깊은 사색·예술·전문 몰입력', '특성',
        hwagaeHits.map(x => x.label).join(', '),
        '혼자 깊이 파고드는 힘과 예술적·철학적 감각이 남다릅니다. 전문 분야 연구나 창작 활동에서 깊은 내공을 쌓습니다.');
    }

    const hongyeomMap = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];
    const hyHits = list.filter(x => x.pillar.branch.idx === hongyeomMap[dmIdx]);
    if (hyHits.length) {
      addSal('홍염살', '따뜻하고 감성적인 호소력', '매력',
        hyHits.map(x => x.label).join(', '),
        '상대의 마음을 부드럽게 여는 감성과 다정함이 있습니다. 감각적인 디자인, 상담, 대인 설득에 강점이 있습니다.');
    }

    const yanginMap = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 };
    if (dmIdx in yanginMap) {
      const yiHits = list.filter(x => x.pillar.branch.idx === yanginMap[dmIdx]);
      if (yiHits.length) {
        addSal('양인살', '강한 승부욕과 위기 돌파력', '주의·강성',
          yiHits.map(x => x.label).join(', '),
          '결단력과 추진력이 매우 강해 전문 기술·의료·법조·경영에서 빛납니다. 다만 화가 날 때 성급한 결정만 주의하면 큰 힘이 됩니다.');
      }
    }

    const baekhoSet = new Set(['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑']);
    const bhHits = list.filter(x => baekhoSet.has(x.pillar.hanja));
    if (bhHits.length) {
      addSal('백호대살', '폭발적 집중력과 전문 돌파력', '주의·강성',
        bhHits.map(x => x.label).join(', '),
        '한번 몰입하면 엄청난 성과를 냅니다. 에너지를 전문 일이나 운동으로 건강하게 쓰고, 과로·안전 사고만 평소 예방하세요.');
    }

    const goegangSet = new Set(['庚辰', '庚戌', '壬辰', '壬戌', '戊戌']);
    const ggHits = list.filter(x => goegangSet.has(x.pillar.hanja));
    if (ggHits.length) {
      addSal('괴강살', '명석한 판단력과 강한 리더 기질', '주의·강성',
        ggHits.map(x => x.label).join(', '),
        '머리가 명석하고 옳고 그름이 분명합니다. 부드러운 화법만 더하면 많은 사람이 믿고 따르는 리더가 됩니다.');
    }

    const gmIdxs = saju.gongmang.day.map(b => b.idx);
    const gmHits = list.filter(x => x.key !== 'day' && gmIdxs.includes(x.pillar.branch.idx));
    if (gmHits.length) {
      addSal('공망', '고정관념을 비우는 자유로운 발상', '특성',
        gmHits.map(x => x.label).join(', '),
        '남들이 당연하게 여기는 틀에 얽매이지 않아 창의적 발상이나 정신적 성장이 빠릅니다. 물질보다 가치·전문성에 집중할 때 오히려 복이 따릅니다.');
    }

    return found;
  }

  // =========================================================================
  // 6. 실용 중심 6대 챕터 리포트 + 챕터별 '앞으로의 구체적 조언 3가지'
  // =========================================================================
  function buildEvidenceReport(saju, power, gyeok, yongsin, interactions, shinsal) {
    const p = saju.pillars;
    const dmProf = DAY_MASTER_PROFILE[p.day.stem.idx];
    const gp = power.groupPercent;
    const sortedGroups = Object.entries(gp).sort((a, b) => b[1] - a[1]);
    const topGroup = sortedGroups[0];
    const secondGroup = sortedGroups[1];
    const weakGroup = sortedGroups[sortedGroups.length - 1];
    const missingElems = ELEMS.filter(e => power.rawCounts[e] === 0);
    const excessElems = ELEMS.filter(e => power.percent[e] >= 35);

    const favPlain = yongsin.favorableElems.map(e => ELEM_PLAIN[e]).join(', ');
    const favKor = yongsin.favorableElems.map(e => ELEM_KOR[e]).join(' · ');
    const unfavKor = yongsin.unfavorableElems.length
      ? yongsin.unfavorableElems.map(e => ELEM_KOR[e]).join(' · ')
      : '특정 기운 과다 편중';

    // ----- 챕터 1: 나의 기본 기질과 에너지 사용법 -----
    const isStrong = power.strengthLevel === '신강' || power.strengthLevel === '극강';
    const isWeak = power.strengthLevel === '신약' || power.strengthLevel === '극약';

    const ch1Items = [
      {
        text: `당신은 '${dmProf.title}(${dmProf.short})'의 기질을 타고났습니다. 기본적으로 ${dmProf.core}을(를) 바탕으로 세상을 살아갑니다.`,
        basis: `일주 ${p.day.hanja}(${p.day.kor})`
      },
      {
        text: `전체 에너지 균형은 '${power.strengthPlain}'(내 편 에너지 ${power.allyPercent}%)입니다. ${power.strengthNote}`,
        basis: `${power.strengthLevel}(${power.allyPercent}%) · 득령:${power.deukRyeong ? 'O' : 'X'} · 득지:${power.deukJi ? 'O' : 'X'} · 기반 ${power.roots.length}곳`
      },
      {
        text: `사회에서 가장 빛나는 강점 스타일은 '${gyeok.plainTitle}'입니다. ${gyeok.summary}`,
        basis: `${gyeok.name} (${gyeok.basis})`
      }
    ];
    const ch1Advice = isStrong ? [
      `에너지가 안에 고이면 답답해집니다. 생각만 오래 하기보다 일주일에 최소 1개 이상 눈에 보이는 결과물(글·프로젝트·운동 기록)로 밖으로 꺼내세요.`,
      `혼자 모든 결정을 밀어붙이기 쉬운 편(${dmProf.watch})이므로, 큰 결정 전에는 나와 성향이 다른 사람 1명에게 꼭 피드백을 구하는 습관을 들이세요.`,
      `앞으로는 '${ELEM_PLAIN[yongsin.primaryElem]}'을 키우는 목표에 시간의 60% 이상을 쓰면 노력 대비 성과가 가장 빠르게 올라옵니다.`
    ] : isWeak ? [
      `한 번에 여러 일을 벌이면 체력과 멘탈이 빨리 소진됩니다. 하루 핵심 목표를 '딱 2가지'로 줄이고, 나머지는 과감히 미루거나 위임하세요.`,
      `혼자 버티려 하지 말고 좋은 도구·시스템·신뢰할 수 있는 멘토나 동료를 적극 활용하세요. 내 편이 늘수록 실력이 2배로 발휘되는 구조입니다.`,
      `중요한 승부 전에는 반드시 휴식과 사전 학습('${ELEM_PLAIN[yongsin.primaryElem]}')으로 에너지를 먼저 채운 뒤 움직이세요.`
    ] : [
      `에너지 균형이 좋아 어느 환경에도 잘 적응합니다. 다만 무난함에 머무르지 않도록 6개월 단위로 명확한 성장 목표를 1개씩 세우세요.`,
      `${dmProf.watch}이(가) 나타날 때만 한 박자 멈춰 점검하면 큰 흔들림 없이 꾸준히 우상향할 수 있습니다.`,
      `계절과 컨디션에 맞춰 '${ELEM_PLAIN[yongsin.primaryElem]}'을 꾸준히 보태면 균형이 한 단계 더 단단해집니다.`
    ];

    // ----- 챕터 2: 성격 · 강점과 실수를 줄이는 의사결정법 -----
    const groupDailyDesc = {
      '비겁': '스스로 납득해야 움직이는 독립심이 강하고, 목표가 생기면 끝까지 직접 해내는 뚝심이 있습니다.',
      '인성': '겉으로 드러난 말보다 본질과 배경을 먼저 파악하며, 충분히 조사하고 이해한 뒤에 움직이는 신중함이 강점입니다.',
      '식상': '기존 방식을 그대로 따르기보다 더 재미있고 효율적인 방법을 찾아내는 창의력과 표현력이 뛰어납니다.',
      '재성': '시간·비용 대비 효율을 빠르게 계산하며, 추상적인 이상보다 눈앞의 현실적 결과를 만들어내는 감각이 좋습니다.',
      '관성': '맡은 일에 대한 책임감과 기준이 뚜렷해, 주변 사람들에게 "믿고 맡길 수 있는 사람"이라는 신뢰를 얻기 쉽습니다.'
    };
    const groupBlindspot = {
      '비겁': '내 방식만 고집하다 협업 기회를 놓치거나, 지기 싫어서 무리한 경쟁에 에너지를 쏟는 것',
      '인성': '완벽하게 준비될 때까지 시작을 미루거나, 생각이 너무 많아져 실행 타이밍을 놓치는 것',
      '식상': '흥미가 떨어지면 마무리가 흐려지거나, 솔직한 직언이 상대에게 날카롭게 들리는 것',
      '재성': '당장의 효율과 숫자에 집중하다 장기적인 인간관계나 건강·휴식을 뒤로 미루는 것',
      '관성': '남의 평가와 체면을 지나치게 의식해 스스로에게 과도한 부담과 스트레스를 주는 것'
    };
    const ch2Items = [
      {
        text: `당신의 일상에서 가장 강하게 작동하는 힘은 '${GROUP_PLAIN[topGroup[0]]}'(${topGroup[1]}%)과 '${GROUP_PLAIN[secondGroup[0]]}'(${secondGroup[1]}%)입니다. ${groupDailyDesc[topGroup[0]]}`,
        basis: `발달 십신 1위 ${topGroup[0]}(${topGroup[1]}%), 2위 ${secondGroup[0]}(${secondGroup[1]}%)`
      },
      {
        text: `반면 상대적으로 약한 '${GROUP_PLAIN[weakGroup[0]]}'(${weakGroup[1]}%) 영역과 주력 성향의 이면인 '${groupBlindspot[topGroup[0]]}'이 실수의 원인이 되기 쉽습니다.`,
        basis: `최소 비중 ${weakGroup[0]}(${weakGroup[1]}%)`
      }
    ];
    if (interactions.branchClashes.length > 0) {
      ch2Items.push({
        text: `사주 안에 변화 에너지(${interactions.branchClashes.map(c => c.name).join(', ')})가 있어 똑같은 일상이 반복되면 쉽게 지루해집니다. 변화를 두려워하기보다 먼저 환경을 바꾸는 쪽이 훨씬 스트레스가 적습니다.`,
        basis: interactions.branchClashes.map(c => `${c.pair} ${c.name}`).join(' / ')
      });
    } else if (interactions.branchSixCombines.length > 0 || interactions.branchTrines.length > 0) {
      ch2Items.push({
        text: `사주 안에 조화와 결속 에너지가 잘 잡혀 있어, 사람들과 호흡을 맞추고 오래 신뢰를 쌓는 데 유리합니다. 다만 정에 이끌려 거절을 못 하는 상황만 조심하면 됩니다.`,
        basis: [...interactions.branchSixCombines, ...interactions.branchTrines].map(c => c.name).join(' / ')
      });
    }
    const ch2Advice = [
      `중요한 선택 앞에서는 '${groupBlindspot[topGroup[0]]}'에 빠지지 않았는지 하루만 숙고한 뒤 결정하세요.`,
      `내 가장 큰 무기인 '${GROUP_PLAIN[topGroup[0]]}'은 일의 핵심에 쓰고, 상대적으로 덜 발달한 '${GROUP_PLAIN[weakGroup[0]]}'은 체크리스트·앱·동료의 도움으로 보완하세요.`,
      interactions.branchClashes.length > 0
        ? `답답함이 쌓일 때는 꾹 참기보다 작업 공간 배치 변경, 짧은 여행, 새로운 프로젝트 투입처럼 '건강한 변화'를 주기적으로 스스로 만드세요.`
        : `부탁이나 제안을 받았을 때 바로 "네"라고 답하지 말고, "일정 확인 후 저녁에 답드릴게요"라는 완충 문장을 습관화해 내 에너지를 지키세요.`
    ];

    // ----- 챕터 3: 직업 · 커리어 · 성공을 부르는 일의 방식 -----
    const elemCareers = {
      '木': '교육·기획·콘텐츠·디자인·출판·친환경·바이오·인사/코칭',
      '火': 'IT·마케팅·미디어·브랜딩·영업·예술·방송·에너지·컨설팅',
      '土': '부동산·건축·플랫폼 운영·데이터/자산 관리·중개·공공/행정',
      '金': '금융·법률·회계·반도체/엔지니어링·의료·보안·시스템 설계',
      '水': 'AI/소프트웨어·무역/물류·해외사업·전략기획·유통·연구개발·지식서비스'
    };
    const ch3Items = [
      {
        text: `'${gyeok.plainTitle}' 강점에 가장 큰 힘이 되는 '${ELEM_PLAIN[yongsin.primaryElem]}'을 결합하면 커리어 효율이 가장 높습니다. 잘 맞는 분야는 [${elemCareers[yongsin.primaryElem]}]이며, 보조적으로 [${elemCareers[yongsin.secondaryElem].split('·').slice(0, 4).join('·')}] 역할과 궁합이 좋습니다.`,
        basis: `${gyeok.shortName} + 핵심 용신 ${ELEM_KOR[yongsin.primaryElem]} / 보조 ${ELEM_KOR[yongsin.secondaryElem]}`
      }
    ];
    let workModeAdvice;
    if (gp['관성'] >= 20 && gp['인성'] >= 15) {
      ch3Items.push({
        text: `체계 안에서 실력과 평판을 쌓을수록 직급과 연봉이 안정적으로 올라가는 구조입니다. 전문 자격증이나 탄탄한 브랜드 조직을 발판으로 삼는 전략이 매우 유리합니다.`,
        basis: `관성 ${gp['관성']}% + 인성 ${gp['인성']}% (관인상생)`
      });
      workModeAdvice = `이직이나 승진을 노릴 때는 '연봉 숫자'만 보지 말고, 내 이름 뒤에 남는 공식 직함·자격·레퍼런스를 키울 수 있는 조직을 우선 선택하세요.`;
    } else if (gp['식상'] >= 20 && gp['재성'] >= 15) {
      ch3Items.push({
        text: `내 아이디어와 기술을 직접 고객·시장에 연결해 수익을 만드는 '실전 성과형' 흐름이 강합니다. 성과 보상형 직무, 사이드 프로젝트, 프리랜서·사업 확장에서 잠재력이 큽니다.`,
        basis: `식상 ${gp['식상']}% + 재성 ${gp['재성']}% (식상생재)`
      });
      workModeAdvice = `직장인이라도 회사 밖에서 통하는 나만의 포트폴리오·콘텐츠·작은 수익 파이프라인을 1개 이상 만들어 두면 향후 선택권이 엄청나게 넓어집니다.`;
    } else if (gp['비겁'] >= 30) {
      ch3Items.push({
        text: `세세한 간섭을 받는 환경보다 자율성과 오너십이 주어질 때 실력이 120% 발휘됩니다. 독립적인 전문직, 프로젝트 책임자, 파트너십 기반 업무가 오래 갑니다.`,
        basis: `비겁 ${gp['비겁']}%`
      });
      workModeAdvice = `직무나 협업을 고를 때 "내가 결정하고 책임질 수 있는 영역"이 분명한지 먼저 확인하고, 불필요한 사내 정치보다 실력으로 승부할 수 있는 포지션을 잡으세요.`;
    } else {
      ch3Items.push({
        text: `한 가지 방식에만 갇히지 않고 실무와 기획을 두루 소화할 수 있는 유연한 커리어 구조입니다. 핵심 무기 1가지를 깊게 파고 주변 역량을 연결하면 대체 불가능한 포지션을 만들 수 있습니다.`,
        basis: `십신 균형 분포 (${topGroup[0]} ${topGroup[1]}% 중심)`
      });
      workModeAdvice = `지금 하는 일에서 남들이 가장 자주 물어보는 질문 1가지를 골라, 1년 안에 그 분야의 '사내/업계 전문가'로 포지셔닝하세요.`;
    }
    const ch3Advice = [
      workModeAdvice,
      `앞으로 1~2년 안에 '${elemCareers[yongsin.primaryElem].split('·').slice(0, 3).join('·')}' 관련 프로젝트나 스킬을 이력서에 한 줄 더할 수 있도록 의도적으로 손을 드세요.`,
      `일이 막히거나 번아웃이 올 때는 무조건 퇴사부터 고민하기보다, 현재 직무에서 내 강점('${gyeok.plainTitle}')을 쓰는 비중을 30% 이상 늘리는 역할 조정을 먼저 시도하세요.`
    ];

    // ----- 챕터 4: 재물운과 돈이 모이는 실전 자산 전략 -----
    const ch4Items = [];
    let ch4Advice = [];
    if (gp['재성'] >= 22 && isWeak) {
      ch4Items.push({
        text: `돈의 흐름을 보는 감각과 기회는 풍부하지만, 혼자 무리해서 큰돈을 굴리면 피로와 손실 리스크가 커지기 쉬운 패턴입니다. '공격적 대박'보다 '안전한 시스템으로 지키며 불리기'가 부자가 되는 지름길입니다.`,
        basis: `재성 ${gp['재성']}% + ${power.strengthLevel}(${power.allyPercent}%)`
      });
      ch4Advice = [
        `빚을 내는 레버리지 투자, 단타 매매, 지인 말만 믿고 들어가는 비공식 투자는 절대 피하세요.`,
        `수입이 들어오면 즉시 자동이체로 비상금·장기 분산 자산(지수 ETF·적금·연금 등)에 떼어두어 '감정으로 쓰지 못하게' 시스템을 묶으세요.`,
        `혼자 다 하려 하지 말고 전문 자격·본업 역량을 키워 고정 수입의 바닥을 높이는 것이 가장 확실한 재테크입니다.`
      ];
    } else if (gp['재성'] >= 22 && !isWeak) {
      ch4Items.push({
        text: `기회를 포착해 수익으로 연결하고 큰 자산을 감당할 체력까지 함께 갖춘 '실전 축재형' 흐름입니다. 본업 외 자산 운용이나 사업 확장에서 성과를 키울 여지가 큽니다.`,
        basis: `재성 ${gp['재성']}% + ${power.strengthLevel}(${power.allyPercent}%)`
      });
      ch4Advice = [
        `현금 흐름(월급·사업소득)과 투자 자산(부동산·주식·사업 지분)을 명확히 분리해 관리하고, 분기마다 자산 배분표를 점검하세요.`,
        `좋은 기회가 왔을 때 바로 움직일 수 있도록 전체 자산의 20~30%는 항상 현금성 여유 자금으로 유지하세요.`,
        `수익이 커질수록 세무·계약·리스크 관리 전문가를 곁에 두어 '새는 돈'을 막는 것이 장기 자산 격차를 결정합니다.`
      ];
    } else if (gp['재성'] < 10) {
      ch4Items.push({
        text: `단기 시세 차익이나 투기성 돈벌이보다는, 나의 전문성·평판·기술·자격이 쌓이면서 자연스럽게 높은 소득과 자산으로 전환되는 패턴입니다. '내 몸값(인적 자본)'이 최고의 투자처입니다.`,
        basis: `재성 비중 ${gp['재성']}% (표출 ${power.rawCounts[power.elemRoles['재성']]}자)`
      });
      ch4Advice = [
        `유행하는 단기 투자에 흔들리지 말고, 매달 일정 금액을 장기 적립식·안정 자산에 자동 투자하는 '단순한 구조'를 유지하세요.`,
        `연간 예산의 일정 비율은 내 몸값을 올리는 교육·자격·장비·네트워크에 투자하세요. 수익률이 어떤 금융상품보다 높습니다.`,
        `가격 책정이나 연봉 협상에서 스스로를 낮춰 부르지 않도록, 시장 단가를 미리 조사하고 문서로 근거를 제시하는 습관을 들이세요.`
      ];
    } else {
      ch4Items.push({
        text: `수입과 지출의 감각이 안정적이어서, 계획적인 저축과 본업 기반의 꾸준한 자산 축적에 아주 유리한 흐름입니다. 급하게 쫓기지 않을수록 돈이 차곡차곡 붙습니다.`,
        basis: `재성 비중 ${gp['재성']}%`
      });
      ch4Advice = [
        `고정비(구독·보험·통신·주거)를 반년에 한 번 점검해 불필요한 지출을 10%만 줄여도 5년 뒤 종잣돈 크기가 달라집니다.`,
        `안전 자산과 성장 자산의 비율을 미리 정해 두고, 시장 분위기에 휩쓸려 원칙을 깨지 마세요.`,
        `본업에서 얻은 전문 지식이나 경험을 부가 수입(강의·컨설팅·디지털 자산 등)으로 연결할 방법을 하나씩 실험해 보세요.`
      ];
    }
    if (gp['비겁'] >= 30 && gp['관성'] < 12) {
      ch4Items.push({
        text: `주변 사람과의 의리나 충동적인 지출로 돈이 빠져나가기 쉬운 신호가 있습니다. 보증·금전 대여·감정적 공동투자는 특히 경계해야 합니다.`,
        basis: `비겁 ${gp['비겁']}% vs 관성 ${gp['관성']}%`
      });
      ch4Advice[2] = `지인과의 금전 거래·보증·묻지마 동업은 '관계와 돈을 둘 다 잃는 지름길'입니다. 정중히 거절할 기준을 미리 정해 두세요.`;
    }

    // ----- 챕터 5: 대인관계 · 연애 · 배우자 및 가족 소통법 -----
    const dayBrGod = p.day.branchTenGod;
    const spousePlain = {
      '비견': '친구처럼 대등하게 소통하며 각자의 독립성을 존중해 주는 파트너와 가장 오래 편안합니다.',
      '겁재': '에너지가 밝고 추진력 있는 인연이 많으며, 생활비·역할 분담을 투명하게 정할수록 든든한 동반자가 됩니다.',
      '식신': '함께 맛있는 것을 먹고 일상의 소소한 즐거움을 나누는 따뜻하고 편안한 관계에서 행복도가 높습니다.',
      '상관': '재치 있고 대화가 잘 통하는 매력적인 인연이 끌리며, 솔직함 속에 부드러운 배려를 더할 때 깊어집니다.',
      '편재': '활동적이고 시야가 넓은 파트너와 잘 맞으며, 함께 여행·취미·미래 목표를 넓혀갈 때 관계가 살아납니다.',
      '정재': '성실하고 약속을 잘 지키며 가정을 알뜰하게 꾸리는 현실적이고 믿음직한 인연과 궁합이 좋습니다.',
      '편관': '책임감과 카리스마가 있는 인연이 많으며, 서로의 자존심을 세워주고 감정적 여유를 챙길 때 단단해집니다.',
      '정관': '예의 바르고 반듯하며 사회적 신뢰감이 높은 파트너와 안정적인 관계를 만들어 가는 성향입니다.',
      '편인': '속이 깊고 대화가 잘 통하는 지적·감성적 파트너와 잘 맞으며, 각자 혼자만의 충전 시간을 존중할 때 오래갑니다.',
      '정인': '따뜻하게 감싸주고 정서적으로 기댈 수 있는 배려 깊은 파트너와 깊은 신뢰를 쌓아가는 성향입니다.'
    };
    const dayClashed = interactions.branchClashes.filter(c => c.pair.includes('일주'));
    const ch5Items = [
      {
        text: `가까운 관계와 배우자운에서는 '${spousePlain[dayBrGod]}'`,
        basis: `배우자궁 일지 ${p.day.branch.hanja}(${dayBrGod})`
      }
    ];
    if (dayClashed.length > 0) {
      ch5Items.push({
        text: `가까운 사이일수록 생활 패턴이나 가치관 차이로 작은 충돌이 생기기 쉬운 편입니다. 이는 인연이 나쁘다는 뜻이 아니라, 서로 '적절한 개인 공간과 명확한 약속'이 필요하다는 신호입니다.`,
        basis: dayClashed.map(c => `${c.pair} ${c.name}`).join(' / ')
      });
    } else {
      ch5Items.push({
        text: `한 번 마음을 연 사람과는 오래가는 신뢰를 중요하게 여깁니다. 다만 서운한 점이 생겼을 때 속으로 삭히다가 한꺼번에 터뜨리지 않도록 초기에 가볍게 표현하는 것이 핵심입니다.`,
        basis: `일지 안정 구조`
      });
    }
    const ch5Advice = [
      `가까운 사람과 갈등이 생길 때는 "왜 그랬어?" 대신 "나는 이 부분이 이렇게 느껴졌어"로 말문을 열면 불필요한 자존심 싸움을 80% 줄일 수 있습니다.`,
      dayClashed.length > 0
        ? `연인·배우자·가족이라도 모든 시간을 붙어 있기보다 각자의 취미·혼자만의 휴식 시간을 공식적으로 보장해 주면 오히려 애정과 존중이 깊어집니다.`
        : `인간관계에서 에너지가 뺏기기만 하는 일방적 인연은 서서히 거리를 두고, 나를 응원해 주는 핵심 인연 3~5명에게 시간과 마음을 집중하세요.`,
      `새로운 인연이나 동료를 볼 때는 첫인상의 화려함보다 '약속 시간을 지키는지, 힘든 날 태도가 어떤지' 같은 기본 신용을 3번 이상 확인한 뒤 깊어지세요.`
    ];

    // ----- 챕터 6: 건강 · 컨디션 관리와 운을 높이는 생활 습관 -----
    const elemOrgans = {
      '木': '눈 피로·목/어깨 근육 긴장·간 피로',
      '火': '수면의 질·심박/혈압·열성 스트레스',
      '土': '위장·소화 리듬·식곤증·피부 컨디션',
      '金': '호흡기·기관지·피부 건조·알레르기',
      '水': '하체 순환·수족냉증·피로 회복·신장/방광'
    };
    const elemHabits = {
      '木': [
        '아침 15분 가벼운 산책·스트레칭으로 몸의 긴장을 풀고 하루를 시작하세요.',
        '식단에 녹색 채소와 신맛 과일을 자주 넣고, 집·책상에 작은 화분이나 우드 톤 소품을 두면 심리적 안정에 좋습니다.',
        '매달 새로운 책 1권이나 작은 배움 루틴을 이어가면 정체된 기운이 빠르게 순환합니다.'
      ],
      '火': [
        '낮 시간에 15~20분 이상 햇볕을 쬐며 가볍게 땀이 나는 유산소 운동을 주 3회 이상 실천하세요.',
        '찬 음료보다 따뜻한 차·음식을 가까이하고, 작업 공간을 너무 어둡지 않게 밝은 조명으로 유지하세요.',
        '생각이 무거워질 때는 혼자 고민하기보다 밝은 사람과 대화하거나 취미·표현 활동으로 기분을 환기하세요.'
      ],
      '土': [
        '기상·식사·취침 시간을 일정하게 맞추는 것만으로도 컨디션과 운의 안정감이 눈에 띄게 올라갑니다.',
        '주말 가벼운 등산·걷기·코어 근력 운동으로 몸의 중심을 단단히 다지세요.',
        '일주일에 한 번 책상과 방을 15분 정리하는 루틴이 머릿속 복잡함을 없애고 실행력을 높여줍니다.'
      ],
      '金': [
        '깊은 복식호흡과 폐활량을 키우는 유산소·근력 운동으로 체력과 집중력을 함께 끌어올리세요.',
        `할 일 목록을 3개 이내로 깔끔하게 줄이는 '미니멀 루틴'이 스트레스를 크게 낮춰줍니다.`,
        '실내 환기와 적정 습도 관리에 신경 쓰고, 깔끔한 정돈된 환경에서 일할수록 판단력이 날카로워집니다.'
      ],
      '水': [
        '하루 충분한 수분 섭취와 주 2~3회 반신욕·족욕으로 쌓인 열기와 긴장을 부드럽게 풀어주세요.',
        '밤 11시~새벽 1시 사이 깊은 수면을 확보하는 것이 다음 날 집중력과 감정 조절의 핵심입니다.',
        '바쁜 일정 사이사이에 10분 멍때리기·명상·조용한 산책을 넣어 머리를 식히는 시간을 반드시 만드세요.'
      ]
    };

    const bodySignals = [];
    if (missingElems.length) {
      bodySignals.push(`상대적으로 비어 있는 ${missingElems.map(e => ELEM_KOR[e]).join(', ')} 기운과 관련된 [${missingElems.map(e => elemOrgans[e]).join(' / ')}] 신호`);
    }
    if (excessElems.length) {
      bodySignals.push(`에너지가 몰린 ${excessElems.map(e => ELEM_KOR[e]).join(', ')} 기운으로 생기기 쉬운 [${excessElems.map(e => elemOrgans[e]).join(' / ')}] 과부하`);
    }
    if (!bodySignals.length) {
      bodySignals.push('5가지 기운이 고르게 분포해 특정 부위 편중은 적으나, 환절기와 과로 시 수면·소화 리듬');
    }

    const ch6Items = [
      {
        text: `체질적으로 평소 신경 쓰면 좋은 부분은 ${bodySignals.join(' 및 ')}입니다. (생활 컨디션 참고용이며 의학적 진단을 대신하지 않습니다.)`,
        basis: `결핍:[${missingElems.join(',') || '없음'}] · 과다:[${excessElems.join(',') || '없음'}]`
      },
      {
        text: `태어난 계절의 컨디션 조절 포인트: ${yongsin.johu.reason}. (${yongsin.johu.status})`,
        basis: `조후 ${yongsin.johu.primaryStem}(${ELEM_KOR[yongsin.johu.element]})`
      },
      {
        text: `앞으로 운과 컨디션을 함께 끌어올리려면 나에게 힘이 되는 [${favPlain}]을 일상 습관에 꾸준히 채우고, 과하면 피곤해지는 [${unfavKor}] 쏠림을 줄이는 방향이 가장 일관적입니다.`,
        basis: `핵심 용신 ${ELEM_KOR[yongsin.primaryElem]} · 희신 ${favKor} · 주의 ${unfavKor}`
      }
    ];
    const ch6Advice = elemHabits[yongsin.primaryElem];

    // ----- 챕터 7: 결혼운 · 배우자 인연 · 결혼 흐름 -----
    const isMale = saju.input.gender === 'M';
    const spouseGroup = isMale ? '재성' : '관성';
    const spousePct = gp[spouseGroup];
    const dayBrIsFav = yongsin.favorableElems.includes(p.day.branch.elem);

    const ch7Items = [];
    if (spousePct >= 24) {
      ch7Items.push({
        text: `이성·배우자 인연의 기운이 풍부해 만남의 기회가 자주 찾아오는 편입니다. 여러 인연이 스칠 수 있으므로 외적 조건이나 순간의 끌림보다 '함께 일상을 오래 버틸 수 있는 신뢰감'을 최우선 기준으로 삼을수록 결혼 만족도가 높아집니다.`,
        basis: `${isMale ? '남성 배우자성(재성)' : '여성 배우자성(관성)'} ${spousePct}%`
      });
    } else if (spousePct < 10) {
      ch7Items.push({
        text: `타고난 사주에 배우자 인연 기운이 적게 표출되어, 가만히 기다리기보다 취미·소개·업무 등 접점을 의식적으로 넓히거나 운에서 인연이 들어오는 시기에 만나는 인연이 훨씬 깊고 단단합니다. 다소 늦더라도 신중하게 고른 인연이 오래가는 만혼 유리형입니다.`,
        basis: `${spouseGroup} ${spousePct}% (표출 ${power.rawCounts[power.elemRoles[spouseGroup]]}자)`
      });
    } else {
      ch7Items.push({
        text: `배우자 인연의 기운이 안정적으로 자리 잡아, 극적인 갈등보다 서로 현실적인 책임을 나누며 차곡차곡 가정을 꾸려가는 건강한 결혼 흐름을 보입니다.`,
        basis: `${spouseGroup} ${spousePct}%`
      });
    }

    ch7Items.push({
      text: dayBrIsFav
        ? `배우자 자리(일지)에 나에게 큰 힘이 되는 기운이 들어와 있어, 결혼 후 마음이 안정되고 배우자의 현실적·정서적 도움을 받으며 운이 한 단계 올라가는 덕이 있습니다.`
        : `배우자 자리(일지)의 기운이 나와 결이 달라 초반에는 생활 습관이나 가치관을 맞추는 조율 기간이 필요합니다. 다름을 틀림으로 보지 않고 역할을 분담하면 서로의 빈틈을 메우는 든든한 동반자가 됩니다.`,
      basis: `일지 ${p.day.branch.hanja}(${ELEM_KOR[p.day.branch.elem]}, ${dayBrIsFav ? '용희신 작용' : '조율 필요'})`
    });

    const ch7Advice = [
      spousePct < 10
        ? `좋은 인연은 '운이 열리는 해(결혼·자녀운 패널 참고)'에 지인 소개·커뮤니티·배움의 장에서 들어올 확률이 높으니 그 시기에 적극적으로 만남을 열어두세요.`
        : `연애 초반의 열정만으로 서두르기보다, 최소 사계절(1년) 동안 돈 관리·스트레스 대처·가족 태도를 함께 겪어본 뒤 결혼을 결정하세요.`,
      dayClashed.length > 0
        ? `결혼 후에도 각자의 독립된 방·취미 시간·개인 용돈 구간을 합의해 두면 사소한 충돌이 80% 이상 줄어듭니다.`
        : `결혼 전 가계부 운영 방식(공동 통장 vs 각자 관리)과 집안 행사 원칙 3가지를 미리 글로 맞춰두면 신혼 갈등을 원천 차단할 수 있습니다.`,
      `배우자에게 서운할 때 침묵하거나 비꼬지 말고, "나는 이럴 때 고맙고, 이럴 때 힘이 들어"처럼 구체적 행동 요청으로 대화하는 루틴을 만드세요.`
    ];

    // ----- 챕터 8: 자녀운 · 육아 스타일 · 자녀와의 인연 -----
    const childGroup = isMale ? '관성' : '식상';
    const childPct = gp[childGroup];
    const hourP = p.hour;
    const hourIsFav = hourP ? yongsin.favorableElems.includes(hourP.branch.elem) : null;
    const hourClashed = hourP ? interactions.branchClashes.filter(c => c.pair.includes('시주') || c.pair.includes('말년')) : [];

    const ch8Items = [];
    if (childPct >= 22) {
      ch8Items.push({
        text: `자녀 인연과 돌봄·성장 에너지가 매우 풍부합니다. 자녀가 밝고 재능이 뚜렷하거나, 자녀를 계기로 부모 자신의 삶과 책임감이 크게 확장되는 인연이 강합니다.`,
        basis: `${isMale ? '남성 자녀성(관성)' : '여성 자녀성(식상)'} ${childPct}%`
      });
    } else if (childPct < 10) {
      ch8Items.push({
        text: `자녀 기운이 조용하게 자리해 다자녀보다는 소수의 자녀에게 깊은 정성과 집중을 쏟거나, 자녀와 친구처럼 독립적인 거리를 존중하며 키우는 스타일이 잘 맞습니다. (출산·양육 계획은 본인 선택과 건강 관리가 최우선입니다.)`,
        basis: `${childGroup} ${childPct}%`
      });
    } else {
      ch8Items.push({
        text: `자녀 기운이 균형 있게 자리해 부모와 자녀가 서로 무리한 집착 없이 건강하게 소통하며, 시간이 지날수록 든든한 지지자가 되어주는 안정적인 자녀운입니다.`,
        basis: `${childGroup} ${childPct}%`
      });
    }

    if (hourP) {
      ch8Items.push({
        text: hourIsFav
          ? `자녀와 말년을 뜻하는 시주(${hourP.hanja})에 나에게 힘이 되는 기운이 머물러 있어, 자녀가 성장할수록 집안에 기쁨과 안정감을 더하고 노후에도 든든한 정서적 버팀목이 됩니다.`
          : `자녀·말년 자리(시주 ${hourP.hanja})의 개성이 뚜렷해 자녀가 자기 주관이 강하거나 일찍 독립하는 경향이 있습니다. 통제하려 들수록 반발이 생기므로 믿고 지켜봐 줄 때 크게 성장합니다.`,
        basis: `자녀궁 시주 ${hourP.hanja} (${hourP.branchTenGod}, 12운성 ${hourP.twelveStage.kor}${hourClashed.length ? ', 변화 충 작용' : ''})`
      });
    } else {
      ch8Items.push({
        text: `출생 시각이 미상이라 자녀궁(시주) 세부 위치는 제외하고 사주 전체의 자녀 기운 중심으로 풀이했습니다. 정확한 출생 시각을 확인해 입력하면 말년·자녀궁까지 정밀 분석됩니다.`,
        basis: `출생 시각 미상 (삼주 기준)`
      });
    }

    const ch8Advice = [
      `자녀에게 부모의 기준이나 못다 이룬 꿈을 투영하기보다, 자녀만의 기질(호기심·체력·표현 방식)을 먼저 관찰해 강점을 칭찬해 주는 양육이 가장 빛을 발합니다.`,
      hourClashed.length > 0
        ? `자녀가 성장하면서 유학·기숙사·이른 독립 등 떨어져 지낼 계기가 생길 수 있는데, 이를 자연스러운 성장 과정으로 응원해 주면 오히려 관계가 깊어집니다.`
        : `바쁜 일상 속에서도 주 1회 30분은 스마트폰 없이 자녀와 눈을 맞추고 이야기를 듣는 '전용 대화 시간'을 고정해 두세요.`,
      `자녀 교육비와 본인의 노후 자금을 반드시 분리해 설계하세요. 부모가 경제적·정서적으로 단단할수록 자녀운과 말년 복이 함께 커집니다.`
    ];

    return [
      { id: 'core',        title: '1. 나의 기본 기질과 에너지 사용법', items: ch1Items, advice: ch1Advice },
      { id: 'personality', title: '2. 성격 · 강점과 실수를 줄이는 의사결정법', items: ch2Items, advice: ch2Advice },
      { id: 'career',      title: '3. 직업 · 커리어 · 성공을 부르는 일의 방식', items: ch3Items, advice: ch3Advice },
      { id: 'wealth',      title: '4. 재물운과 돈이 모이는 실전 자산 전략', items: ch4Items, advice: ch4Advice },
      { id: 'relation',    title: '5. 대인관계 · 연애 · 소통법', items: ch5Items, advice: ch5Advice },
      { id: 'health',      title: '6. 건강 · 컨디션과 운을 높이는 생활 습관', items: ch6Items, advice: ch6Advice },
      { id: 'marriage',    title: '7. 결혼운 · 배우자 인연 · 결혼 생활 전략', items: ch7Items, advice: ch7Advice },
      { id: 'children',    title: '8. 자녀운 · 양육 스타일 · 자녀와의 인연', items: ch8Items, advice: ch8Advice }
    ];
  }

  // =========================================================================
  // 7. 대운 · 세운 · 월운 실전 타이밍 & 행동 조언 분석
  // =========================================================================
  function analyzeLuckInteraction(saju, analysis, daeunItem, seunItem, wolunItem = null) {
    const p = saju.pillars;
    const baseList = [
      { key: 'year',  label: '초년(연주)', stemIdx: p.year.stem.idx,  branchIdx: p.year.branch.idx },
      { key: 'month', label: '청년(월주)', stemIdx: p.month.stem.idx, branchIdx: p.month.branch.idx },
      { key: 'day',   label: '본인(일주)', stemIdx: p.day.stem.idx,   branchIdx: p.day.branch.idx }
    ];
    if (p.hour) {
      baseList.push({ key: 'hour', label: '말년(시주)', stemIdx: p.hour.stem.idx, branchIdx: p.hour.branch.idx });
    }

    const luckList = [...baseList];
    if (daeunItem) {
      luckList.push({
        key: 'luck_daeun',
        label: `10년 대운(${daeunItem.startAge}세)`,
        stemIdx: daeunItem.pillar.stem.idx,
        branchIdx: daeunItem.pillar.branch.idx
      });
    }
    if (seunItem) {
      luckList.push({
        key: 'luck_seun',
        label: `${seunItem.year}년 운`,
        stemIdx: seunItem.pillar.stem.idx,
        branchIdx: seunItem.pillar.branch.idx
      });
    }
    if (wolunItem) {
      luckList.push({
        key: 'luck_wolun',
        label: `${wolunItem.jieName} 월운`,
        stemIdx: wolunItem.pillar.stem.idx,
        branchIdx: wolunItem.pillar.branch.idx
      });
    }

    const allInter = extractInteractions(luckList);
    const events = [];
    const pushEvents = (arr, category, tone) => {
      for (const e of arr) {
        if (e.involvesExternal) events.push({ category, tone, ...e });
      }
    };
    pushEvents(allInter.stemCombines, '협력·결속', 'good');
    pushEvents(allInter.stemClashes, '방향 전환', 'warn');
    pushEvents(allInter.branchTrines, '큰 시너지', 'good');
    pushEvents(allInter.branchDirectionals, '기운 집중', 'good');
    pushEvents(allInter.branchSixCombines, '좋은 인연·합', 'good');
    pushEvents(allInter.branchClashes, '환경 변화·이동', 'warn');
    pushEvents(allInter.branchPunishes, '조율 필요', 'warn');
    pushEvents(allInter.branchBreaks, '세부 점검', 'neutral');
    pushEvents(allInter.branchHarms, '감정 배려', 'neutral');
    pushEvents(allInter.branchWonjin, '거리 조절', 'neutral');

    const fav = analysis.yongsin.favorableElems;
    const unfav = analysis.yongsin.unfavorableElems;
    const johuEl = analysis.yongsin.johu.element;

    function evalPillarFavor(pl) {
      if (!pl) return { score: 0, tags: [] };
      let sc = 0;
      const tags = [];
      const stE = pl.stem.elem, brE = pl.branch.elem;
      if (fav.includes(stE)) { sc += 1.5; tags.push(`${ELEM_KOR[stE]}(도움 기운) 유입`); }
      else if (unfav.includes(stE)) { sc -= 1.2; tags.push(`${ELEM_KOR[stE]}(부담 기운) 주의`); }
      if (fav.includes(brE)) { sc += 2.5; tags.push(`환경에 ${ELEM_KOR[brE]}(핵심 도움) 강하게 작용`); }
      else if (unfav.includes(brE)) { sc -= 2.0; tags.push(`환경에 ${ELEM_KOR[brE]}(압박 기운) 작용`); }
      if (stE === johuEl || brE === johuEl) { sc += 0.8; tags.push(`컨디션 조절 기운(${ELEM_KOR[johuEl]}) 보충`); }
      return { score: sc, tags };
    }

    const dEval = evalPillarFavor(daeunItem?.pillar);
    const sEval = evalPillarFavor(seunItem?.pillar);
    const wEval = evalPillarFavor(wolunItem?.pillar);
    const clashCount = events.filter(e => e.category === '환경 변화·이동' || e.category === '방향 전환').length;
    const totalScore = Number((dEval.score * 0.6 + sEval.score * 0.4 + wEval.score * 0.15 - clashCount * 0.6).toFixed(2));

    let grade, guidance, actionTips;
    if (totalScore >= 1.6) {
      grade = '적극 도약기 (순풍)';
      guidance = '나에게 도움이 되는 기운이 크게 들어오는 상승 구간입니다. 미뤄뒀던 핵심 목표, 이직·승진 도전, 사업 확장, 중요한 계약을 주도적으로 추진하기 아주 좋습니다.';
      actionTips = [
        '기회가 왔을 때 완벽을 기다리지 말고 70% 준비되면 바로 실행에 옮기세요.',
        '대외 활동과 새로운 협업 제안에 열린 태도를 가지면 예상보다 큰 성과로 이어집니다.'
      ];
    } else if (totalScore >= 0.3) {
      grade = '안정 성장기 (순항)';
      guidance = '전반적으로 흐름이 매끄럽고 노력한 만큼 실속이 쌓이는 시기입니다. 기존 강점을 키우고 수익·인맥·전문성을 차근차근 넓히기에 좋습니다.';
      actionTips = [
        '이미 성과가 나고 있는 핵심 분야에 집중해 완성도와 단가를 높이세요.',
        '건강 루틴과 재무 계획을 정돈해 다음 도약을 위한 기반을 탄탄히 다지세요.'
      ];
    } else if (totalScore >= -0.9) {
      grade = '변화 조율기 (전환)';
      guidance = '기회와 변수가 함께 움직이는 시기입니다. 큰 도박보다 조건을 꼼꼼히 따지고, 환경 변화를 기회로 삼아 방향을 재정비하면 안정적으로 넘어갑니다.';
      actionTips = [
        '계약서·약속·일정은 반드시 문서로 확인하고, 여유 자금과 시간 버퍼를 20% 더 잡으세요.',
        '변화가 다가올 때 억지로 버티기보다 "이번 기회에 무엇을 개선할까?"로 시선을 바꾸세요.'
      ];
    } else {
      grade = '내실 정비기 (수성)';
      guidance = '외부 압박이나 변동성이 커질 수 있는 시기입니다. 무리한 확장·대출·감정적 결단을 피하고, 체력 회복·실력 축적·현금 확보에 집중하면 오히려 다음 상승기를 크게 준비할 수 있습니다.';
      actionTips = [
        '새로운 보증, 무리한 투자, 충동적인 퇴사·관계 단절은 가급적 한 템포 미루세요.',
        `자격증 취득, 건강검진, 지출 구조 정리처럼 리스크 0인 '내실 투자'에 집중하세요.`
      ];
    }

    const godTheme = {
      '비견': '독립심·자기 주도·동료와의 협업',
      '겁재': '경쟁 돌파·적극적 활동·지출 관리',
      '식신': '전문 실력 발휘·안정적 성과·여유',
      '상관': '새로운 아이디어·표현·기존 틀 개선',
      '편재': '사업 확장·유동 수입·넓은 인맥',
      '정재': '성실한 저축·고정 수입·안정된 기반',
      '편관': '큰 책임과 도전·위기 돌파·권위 상승',
      '정관': '승진·합격·사회적 신뢰와 명예',
      '편인': '전략 기획·특수 전문성·깊은 사색',
      '정인': '배움·자격·귀인의 도움과 정서적 안정'
    };

    const summaries = [];
    if (daeunItem) {
      const theme = godTheme[daeunItem.pillar.branchTenGod] || godTheme[daeunItem.pillar.stemTenGod];
      summaries.push({
        text: `10년 큰 흐름(${daeunItem.startAge}~${daeunItem.endAge}세): 이 10년의 핵심 주제는 '${theme}'입니다. ${dEval.tags.length ? dEval.tags.join(', ') + '.' : '무난하게 실력을 쌓아가는 배경 운입니다.'}`,
        basis: `대운 ${daeunItem.pillar.hanja} (${daeunItem.startYear}~${daeunItem.endYear})`
      });
    }
    if (seunItem) {
      const theme = godTheme[seunItem.pillar.branchTenGod] || godTheme[seunItem.pillar.stemTenGod];
      summaries.push({
        text: `${seunItem.year}년 올해의 흐름: 올해는 '${theme}' 이슈가 전면에 떠오릅니다. ${sEval.tags.length ? sEval.tags.join(', ') + '.' : '큰 파도 없이 계획을 실행하기 좋은 해입니다.'}`,
        basis: `세운 ${seunItem.pillar.hanja} (만 ${seunItem.manAge}세)`
      });
    }
    if (wolunItem) {
      const theme = godTheme[wolunItem.pillar.branchTenGod] || godTheme[wolunItem.pillar.stemTenGod];
      summaries.push({
        text: `${wolunItem.jieName}(${wolunItem.jieStart}~) 이달의 포인트: '${theme}'에 초점을 맞추고 움직이면 하루하루의 효율이 높아집니다.`,
        basis: `월운 ${wolunItem.pillar.hanja}`
      });
    }

    return {
      grade,
      totalScore,
      guidance,
      actionTips,
      daeunTags: dEval.tags,
      seunTags: sEval.tags,
      wolunTags: wEval.tags,
      events,
      summaries
    };
  }

  // =========================================================================
  // 8. 전체 명리 분석 통합 진입점
  // =========================================================================
  function analyzeSaju(saju) {
    const p = saju.pillars;
    const pillarList = [
      { key: 'year',  label: '초년(연주)', stemIdx: p.year.stem.idx,  branchIdx: p.year.branch.idx },
      { key: 'month', label: '청년(월주)', stemIdx: p.month.stem.idx, branchIdx: p.month.branch.idx },
      { key: 'day',   label: '본인(일주)', stemIdx: p.day.stem.idx,   branchIdx: p.day.branch.idx }
    ];
    if (p.hour) {
      pillarList.push({ key: 'hour', label: '말년(시주)', stemIdx: p.hour.stem.idx, branchIdx: p.hour.branch.idx });
    }

    const power = computeElementPower(saju);
    const gyeokguk = determineGyeokguk(saju);
    const yongsin = determineYongsin(saju, power, gyeokguk);
    const interactions = extractInteractions(pillarList);
    const shinsal = extractShinsal(saju);
    const report = buildEvidenceReport(saju, power, gyeokguk, yongsin, interactions, shinsal);

    return {
      dayMasterProfile: DAY_MASTER_PROFILE[p.day.stem.idx],
      power,
      gyeokguk,
      yongsin,
      interactions,
      shinsal,
      report
    };
  }

  return {
    ELEMS,
    ELEM_KOR,
    ELEM_PLAIN,
    ELEM_SHORT,
    GROUP_PLAIN,
    JOHU_TABLE,
    analyzeSaju,
    analyzeLuckInteraction,
    extractInteractions
  };
});
