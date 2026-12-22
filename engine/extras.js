/**
 * 5가지 실전·흥미 확장 기능 엔진 (Zero-Dependency UMD)
 * 1) 두 사람 궁합 계산기 (연인·배우자 / 동업·동료 / 가족·친구)
 * 2) 올해 12개월 운세 캘린더 & 맞춤형 실행 체크리스트
 * 3) 오늘의 맞춤 일진(택일) & 향후 14일 길일 TOP 3 추천
 * 4) 나의 사주 캐릭터 카드 · 6대 능력치 & 자기 사용설명서
 * 5) 인생 100년 운세 곡선(SVG 데이터) & 황금기 로드맵
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./manse'), require('./myeongri'));
  } else {
    root.SajuExtras = factory(root.SajuManse, root.SajuMyeongri);
  }
})(typeof self !== 'undefined' ? self : this, function (M, R) {
  'use strict';

  const ELEM_COLOR_INFO = {
    '木': { color: '그린 · 청록 · 우드 톤', dir: '동쪽', num: '3, 8', item: '식물, 노트, 가벼운 스트레칭' },
    '火': { color: '코랄 · 버건디 · 웜 오렌지', dir: '남쪽', num: '2, 7', item: '따뜻한 차, 밝은 조명, 짧은 산책' },
    '土': { color: '베이지 · 머스타드 · 브라운', dir: '중앙·가까운 동네', num: '5, 0', item: '정리정돈, 규칙적 식사, 도자기 컵' },
    '金': { color: '화이트 · 실버 · 네이비 그레이', dir: '서쪽', num: '4, 9', item: '깔끔한 체크리스트, 시계, 심호흡' },
    '水': { color: '딥블루 · 블랙 · 아쿠아', dir: '북쪽', num: '1, 6', item: '충분한 물, 반신욕, 조용한 음악' }
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // =========================================================================
  // 1. 두 사람 궁합 계산기 (오행 보완 · 천간 소통 · 일지 생활 · 월지 가치관)
  // =========================================================================
  function calculateCompatibility(sajuA, anA, sajuB, anB, relationType = 'lover') {
    const pA = sajuA.pillars, pB = sajuB.pillars;

    // 1) 에너지 보완도 (0~100): 서로의 용신/희신 및 부족 오행을 상대가 얼마나 갖고 있는지
    function complementScore(anMe, anOther) {
      let sc = 52;
      const fav = anMe.yongsin.favorableElems;
      const primary = anMe.yongsin.primaryElem;
      if (anOther.power.percent[primary] >= 24) sc += 26;
      else if (anOther.power.percent[primary] >= 15) sc += 16;
      else if (anOther.power.percent[primary] >= 8) sc += 8;

      for (const f of fav) {
        if (f !== primary && anOther.power.percent[f] >= 18) sc += 10;
      }
      // 결핍 오행 보완 보너스
      const missing = R.ELEMS.filter(e => anMe.power.rawCounts[e] === 0);
      for (const m of missing) {
        if (anOther.power.percent[m] >= 15) sc += 9;
      }
      // 기신 과다 감점
      for (const u of anMe.yongsin.unfavorableElems) {
        if (anOther.power.percent[u] >= 38) sc -= 8;
      }
      return clamp(Math.round(sc), 35, 98);
    }
    const compAB = complementScore(anA, anB);
    const compBA = complementScore(anB, anA);
    const energyScore = Math.round((compAB + compBA) / 2);

    // 2) 성격 · 대화 호흡 (일간 관계)
    const interDay = R.extractInteractions([
      { key: 'a', label: '나', stemIdx: pA.day.stem.idx, branchIdx: pA.day.branch.idx },
      { key: 'b', label: '상대', stemIdx: pB.day.stem.idx, branchIdx: pB.day.branch.idx }
    ]);
    let commScore = 70;
    const commNotes = [];
    if (interDay.stemCombines.length) {
      commScore += 22;
      commNotes.push(`핵심 기질이 자석처럼 자연스럽게 끌리는 최상급 호흡(${interDay.stemCombines[0].name})입니다.`);
    } else if (interDay.stemClashes.length) {
      commScore -= 14;
      commNotes.push(`의견 표현 방식이 정반대라 부딪힐 수 있지만, 솔직히 조율하면 서로의 사각지대를 잡아줍니다.`);
    } else {
      const elA = pA.day.stem.elem, elB = pB.day.stem.elem;
      const gen = { '木':'火', '火':'土', '土':'金', '金':'水', '水':'木' };
      if (gen[elA] === elB || gen[elB] === elA) {
        commScore += 14;
        commNotes.push('한 사람이 아이디어나 힘을 주면 다른 사람이 자연스럽게 받아 키워주는 상생 대화 구조입니다.');
      } else if (elA === elB) {
        commScore += 8;
        commNotes.push('생각하는 결이 비슷해 말이 잘 통하고 친구처럼 편안한 호흡입니다.');
      } else {
        commScore += 2;
        commNotes.push('서로 다른 관점을 지녀 처음엔 탐색이 필요하지만, 역할을 나누면 시너지가 큽니다.');
      }
    }
    commScore = clamp(commScore, 38, 98);

    // 3) 일상 · 생활 리듬 (일지 배우자궁/생활궁 관계)
    let lifeScore = 70;
    const lifeNotes = [];
    if (interDay.branchSixCombines.length || interDay.branchTrines.length) {
      lifeScore += 22;
      lifeNotes.push('생활 리듬과 정서적 안정감이 찰떡처럼 맞아 함께 있을수록 마음이 편안해집니다.');
    }
    if (interDay.branchClashes.length) {
      lifeScore -= 18;
      lifeNotes.push('생활 습관·속도 차이가 뚜렷해 함께 지낼 때 개인 공간과 규칙을 미리 정하는 것이 중요합니다.');
    }
    if (interDay.branchPunishes.length || interDay.branchWonjin.length) {
      lifeScore -= 10;
      lifeNotes.push('가까워질수록 사소한 말투에 서운해지기 쉬우니 감정적 피로가 쌓이기 전에 가볍게 푸세요.');
    }
    if (!lifeNotes.length) {
      lifeScore += 6;
      lifeNotes.push('큰 마찰 없이 무난하고 잔잔하게 일상을 맞춰갈 수 있는 안정적인 호흡입니다.');
    }
    lifeScore = clamp(lifeScore, 35, 98);

    // 4) 가치관 · 사회적 목표 시너지 (월지 관계)
    const interMonth = R.extractInteractions([
      { key: 'a', label: '나', stemIdx: pA.month.stem.idx, branchIdx: pA.month.branch.idx },
      { key: 'b', label: '상대', stemIdx: pB.month.stem.idx, branchIdx: pB.month.branch.idx }
    ]);
    let goalScore = 72;
    const goalNotes = [];
    if (interMonth.branchSixCombines.length || interMonth.branchTrines.length) {
      goalScore += 18;
      goalNotes.push('일을 대하는 태도와 미래 방향성이 잘 맞아 공동 목표를 세울 때 큰 힘이 납니다.');
    } else if (interMonth.branchClashes.length) {
      goalScore -= 14;
      goalNotes.push('일하는 방식과 우선순위가 달라 초반 조율이 필요하지만, 역할만 나누면 서로의 약점을 메워줍니다.');
    } else {
      goalScore += 5;
      goalNotes.push('서로의 사회생활과 가치관을 무리 없이 존중하며 함께 성장할 수 있는 구조입니다.');
    }
    goalScore = clamp(goalScore, 38, 96);

    // 관계 유형별 가중치 적용
    const weights = relationType === 'business'
      ? { energy: 0.35, comm: 0.20, life: 0.15, goal: 0.30 }
      : relationType === 'family'
      ? { energy: 0.25, comm: 0.30, life: 0.30, goal: 0.15 }
      : { energy: 0.30, comm: 0.25, life: 0.30, goal: 0.15 }; // lover

    const totalScore = Math.round(
      energyScore * weights.energy +
      commScore * weights.comm +
      lifeScore * weights.life +
      goalScore * weights.goal
    );

    let title, grade;
    if (totalScore >= 85) {
      grade = '최상급 시너지';
      title = '서로의 빈틈을 완벽하게 채워주는 황금 파트너';
    } else if (totalScore >= 73) {
      grade = '안정·성장 궁합';
      title = '함께할수록 신뢰와 실속이 쌓이는 든든한 인연';
    } else if (totalScore >= 60) {
      grade = '상호 보완형';
      title = '다른 매력이 끌어당기며 조율할수록 깊어지는 인연';
    } else {
      grade = '노력·경계 설정형';
      title = '성향 차이가 크지만 명확한 약속으로 균형을 잡는 인연';
    }

    const strengths = [
      `에너지 보완: 나에게 꼭 필요한 ${R.ELEM_PLAIN[anA.yongsin.primaryElem]} 비중이 상대에게 ${anB.power.percent[anA.yongsin.primaryElem]}%, 상대에게 필요한 ${R.ELEM_PLAIN[anB.yongsin.primaryElem]} 비중이 나에게 ${anA.power.percent[anB.yongsin.primaryElem]}% 있어 상호 보완 흐름을 만듭니다.`,
      commNotes[0]
    ];
    const cautions = [
      lifeNotes[0],
      goalNotes[0]
    ];

    const adviceByType = {
      lover: [
        lifeScore < 65
          ? '생활 리듬 차이가 갈등의 주원인이 되기 쉬우니 수면·소비·연락 빈도 3가지를 초기에 부드럽게 합의하세요.'
          : '편안함이 익숙함으로 굳어지지 않도록 한 달에 한 번은 새로운 장소나 취미를 함께 경험하세요.',
        `갈등이 생기면 승부를 가리려 하지 말고, 30분 냉각 시간을 가진 뒤 "내가 바라는 행동 1가지"만 구체적으로 요청하세요.`,
        `두 사람이 함께 시간을 보낼 때 서로에게 도움이 되는 [${ELEM_COLOR_INFO[anA.yongsin.primaryElem].item}] 또는 [${ELEM_COLOR_INFO[anB.yongsin.primaryElem].item}] 활동을 넣으면 분위기가 훨씬 부드러워집니다.`
      ],
      business: [
        '구두 약속이나 "알아서 잘하자"는 금물입니다. 의사결정 권한, 수익 배분, 마감 책임을 문서로 먼저 나누세요.',
        `나는 '${anA.gyeokguk.plainTitle}', 상대는 '${anB.gyeokguk.plainTitle}' 강점이 있으므로 겹치는 일을 같이 하기보다 각자 잘하는 파트를 전담하세요.`,
        '주 1회 20분 짧은 정례 미팅으로 숫자·일정만 깔끔하게 공유하면 감정 소모 없이 시너지가 극대화됩니다.'
      ],
      family: [
        '가까운 사이일수록 "당연히 알겠지"라는 기대를 줄이고, 고마움과 부탁을 짧은 말로 직접 표현하세요.',
        '상대의 방식을 고치려 들기보다 "나와는 에너지 구조가 다르구나"라고 인정하면 불필요한 잔소리가 사라집니다.',
        '금전이나 중요한 일정 문제는 감정적 순간에 결정하지 말고 며칠 여유를 두고 상의하는 원칙을 세우세요.'
      ]
    };

    return {
      relationType,
      totalScore,
      grade,
      title,
      scores: {
        energy: energyScore,
        comm: commScore,
        life: lifeScore,
        goal: goalScore
      },
      strengths,
      cautions,
      advice: adviceByType[relationType] || adviceByType.lover
    };
  }

  // =========================================================================
  // 2. 올해 12개월 운세 캘린더 & 맞춤형 실행 체크리스트
  // =========================================================================
  function buildYearlyPlanner(saju, analysis, targetYear) {
    const wolunList = M.getWolun(targetYear, saju.pillars.day.stem.idx, saju.input.stageMode);
    const daeunItem = saju.daeun.list.find(d => targetYear >= d.startYear && targetYear <= d.endYear) || saju.daeun.list[0];
    const seunItem = saju.seun.find(s => s.year === targetYear) || null;
    const fav = analysis.yongsin.favorableElems;
    const unfav = analysis.yongsin.unfavorableElems;

    const months = wolunList.map(w => {
      let score = 60;
      if (fav.includes(w.pillar.stem.elem)) score += 12;
      else if (unfav.includes(w.pillar.stem.elem)) score -= 10;
      if (fav.includes(w.pillar.branch.elem)) score += 20;
      else if (unfav.includes(w.pillar.branch.elem)) score -= 16;

      // 원국 일지·월지와 충/합 체크
      const inter = R.extractInteractions([
        { key: 'month', label: '월주', stemIdx: saju.pillars.month.stem.idx, branchIdx: saju.pillars.month.branch.idx },
        { key: 'day',   label: '일주', stemIdx: saju.pillars.day.stem.idx,   branchIdx: saju.pillars.day.branch.idx },
        { key: 'luck_w', label: '월운', stemIdx: w.pillar.stem.idx, branchIdx: w.pillar.branch.idx }
      ]);
      const hasGood = inter.branchSixCombines.some(x => x.involvesExternal) || inter.branchTrines.some(x => x.involvesExternal);
      const hasClash = inter.branchClashes.some(x => x.involvesExternal);
      if (hasGood) score += 10;
      if (hasClash) score -= 12;
      score = clamp(score, 28, 96);

      let signal, signalIcon, tone, doTip, avoidTip;
      if (score >= 78) {
        signal = '적극 추진'; signalIcon = '🟢'; tone = 'good';
        doTip = '중요한 제안·계약·이직·새로운 도전 일정 잡기';
        avoidTip = '망설이다 좋은 타이밍 놓치기';
      } else if (score >= 62) {
        signal = '순항·확장'; signalIcon = '🔵'; tone = 'accent';
        doTip = '진행 중인 일의 완성도 높이기·인맥 넓히기';
        avoidTip = '기본 루틴 깨뜨리기';
      } else if (score >= 48) {
        signal = '점검·조율'; signalIcon = '🟡'; tone = 'neutral';
        doTip = '일정·예산 재점검 및 관계 소통 정리';
        avoidTip = '충동적인 큰돈 지출·성급한 확답';
      } else {
        signal = '휴식·수성'; signalIcon = '🟠'; tone = 'warn';
        doTip = '체력 회복·자격 공부·기존 자산 지키기';
        avoidTip = '무리한 확장·감정적 충돌·과로';
      }

      return {
        order: w.order,
        monthNum: w.solarMonthApprox,
        jieName: w.jieName,
        jieStart: w.jieStart,
        hanja: w.pillar.hanja,
        elem: w.pillar.branch.elem,
        score,
        signal,
        signalIcon,
        tone,
        hasGood,
        hasClash,
        doTip,
        avoidTip
      };
    });

    const sortedBest = [...months].sort((a, b) => b.score - a.score);
    const best3 = sortedBest.slice(0, 3);
    const careful2 = sortedBest.slice(-2).reverse();

    const checklist = [
      { id: `${targetYear}_c1`, text: `올해 최고의 상승 달 [${best3.map(m => m.monthNum + '월').join('·')}]에 핵심 목표(이직·계약·시험·런칭) 배치하기` },
      { id: `${targetYear}_c2`, text: `변동/주의 달 [${careful2.map(m => m.monthNum + '월').join('·')}] 시작 전 비상금과 건강 컨디션 미리 점검하기` },
      { id: `${targetYear}_c3`, text: `내 핵심 도움 기운인 '${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}'을 채우는 주간 루틴 1가지 3개월 이상 유지하기` },
      { id: `${targetYear}_c4`, text: `올해 상반기·하반기 각 1회씩 고정 지출과 자산 배분 점검해 새는 돈 막기` },
      { id: `${targetYear}_c5`, text: `내 강점('${analysis.gyeokguk.plainTitle}')을 드러낼 수 있는 결과물/포트폴리오 1건 완성하기` }
    ];

    return {
      targetYear,
      daeunLabel: daeunItem ? `${daeunItem.startAge}~${daeunItem.endAge}세 대운` : '',
      seunHanja: seunItem ? seunItem.pillar.hanja : '',
      months,
      best3,
      careful2,
      checklist
    };
  }

  // =========================================================================
  // 3. 오늘의 맞춤 일진(택일) & 향후 14일 길일 TOP 3 추천
  // =========================================================================
  function evaluateSingleDay(saju, analysis, year, month, day) {
    const jdn = M.gregorianToJDN(year, month, day);
    const sexIdx = ((jdn + 49) % 60 + 60) % 60;
    const stIdx = sexIdx % 10;
    const brIdx = sexIdx % 12;
    const dayPillar = M.buildPillarObj(stIdx, brIdx, saju.pillars.day.stem.idx, saju.input.stageMode, '일진');

    const fav = analysis.yongsin.favorableElems;
    const unfav = analysis.yongsin.unfavorableElems;
    let score = 62;
    const reasons = [];

    if (fav.includes(dayPillar.stem.elem)) { score += 10; reasons.push(`도움 기운(${R.ELEM_KOR[dayPillar.stem.elem]}) 유입`); }
    else if (unfav.includes(dayPillar.stem.elem)) { score -= 8; }
    if (fav.includes(dayPillar.branch.elem)) { score += 18; reasons.push(`일진 환경이 내 편(${R.ELEM_KOR[dayPillar.branch.elem]})`); }
    else if (unfav.includes(dayPillar.branch.elem)) { score -= 14; reasons.push(`피로 기운(${R.ELEM_KOR[dayPillar.branch.elem]}) 주의`); }

    const inter = R.extractInteractions([
      { key: 'day',   label: '내 일주', stemIdx: saju.pillars.day.stem.idx,   branchIdx: saju.pillars.day.branch.idx },
      { key: 'month', label: '내 월주', stemIdx: saju.pillars.month.stem.idx, branchIdx: saju.pillars.month.branch.idx },
      { key: 'luck_d', label: '오늘', stemIdx: stIdx, branchIdx: brIdx }
    ]);
    const hasCombine = inter.branchSixCombines.some(x => x.involvesExternal) || inter.stemCombines.some(x => x.involvesExternal) || inter.branchTrines.some(x => x.involvesExternal);
    const hasClash = inter.branchClashes.some(x => x.involvesExternal);
    const hasPunish = inter.branchPunishes.some(x => x.involvesExternal);

    if (hasCombine) { score += 12; reasons.push('귀인·협력 합 작용'); }
    if (hasClash) { score -= 16; reasons.push('일정 변수·충돌 주의'); }
    if (hasPunish) { score -= 8; reasons.push('말실수·조급함 주의'); }
    score = clamp(score, 25, 98);

    const weekdays = ['월', '화', '수', '목', '금', '토', '일'];
    const weekday = weekdays[((jdn % 7) + 7) % 7];

    // 영역별 신호등
    const god = dayPillar.branchTenGod;
    const workState = (['정관','편관','식신','정인'].includes(god) && !hasClash) ? '좋음' : (hasClash ? '신중' : '무난');
    const moneyState = (['정재','편재','식신'].includes(god) && !hasClash) ? '좋음' : (['겁재'].includes(god) ? '지출주의' : '무난');
    const relState = (hasCombine || ['정재','정관','정인','식신'].includes(god)) && !hasClash ? '좋음' : (hasClash || hasPunish ? '말조심' : '무난');

    const missionByGod = {
      '비견': '미뤄둔 개인 목표 1가지를 오늘 30분만 집중해서 직접 끝내보세요.',
      '겁재': '충동 쇼핑·지출을 하루 보류하고, 대신 땀 흘리는 운동으로 에너지를 써보세요.',
      '식신': '맛있는 식사로 컨디션을 챙기고, 내 아이디어 하나를 글이나 메모로 구체화하세요.',
      '상관': '기존 방식에서 불편했던 점 1가지를 개선하되, 사람에게는 부드럽게 칭찬을 먼저 건네세요.',
      '편재': '새로운 사람과 연락하거나 관심 있던 시장·재테크 정보를 15분 가볍게 탐색하세요.',
      '정재': '영수증·고정비·일정을 깔끔하게 정리하면 작은 행운과 실속이 따라옵니다.',
      '편관': '가장 부담스러워 미뤘던 어려운 일 1가지를 오전에 먼저 처리해 버리세요.',
      '정관': '약속 시간 5분 일찍 도착하고 깔끔한 옷차림을 챙기면 신뢰와 평판이 올라갑니다.',
      '편인': '혼자 조용히 생각하는 시간을 20분 갖고, 앞으로 한 달의 전략을 한 페이지로 적어보세요.',
      '정인': '고마운 사람에게 짧은 안부를 보내거나 책·강의로 새로운 지식을 채워보세요.'
    };
    const avoidTip = hasClash
      ? '예상치 못한 일정 변경이나 감정적 언쟁에 휘말리지 않도록 여유 시간을 20분 더 두세요.'
      : (score < 50
        ? '큰돈이 오가는 즉흥 계약이나 밤늦은 무리한 약속은 다음 좋은 날로 미루는 게 유리합니다.'
        : '완벽주의로 시작을 미루지 말고 가볍게 첫걸음을 떼세요.');

    const lucky = ELEM_COLOR_INFO[analysis.yongsin.primaryElem];

    return {
      dateStr: `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`,
      weekday,
      pillar: dayPillar,
      score,
      grade: score >= 80 ? '최고의 길일' : (score >= 65 ? '순조로운 날' : (score >= 50 ? '무난·점검일' : '신중·휴식일')),
      reasons: reasons.length ? reasons : ['평온하고 무난한 흐름'],
      areas: { work: workState, money: moneyState, relation: relState },
      mission: missionByGod[god] || '오늘 가장 중요한 일 1가지에 집중하세요.',
      avoid: avoidTip,
      lucky
    };
  }

  function buildDailyAndAuspicious(saju, analysis, year, month, day) {
    const selected = evaluateSingleDay(saju, analysis, year, month, day);
    const startJDN = M.gregorianToJDN(year, month, day);
    const next14 = [];
    for (let i = 0; i < 14; i++) {
      const g = M.jdToGregorian(startJDN + i);
      next14.push(evaluateSingleDay(saju, analysis, g.year, g.month, g.day));
    }
    const bestDays = [...next14].sort((a, b) => b.score - a.score).slice(0, 3);
    return { selected, bestDays, next14 };
  }

  // =========================================================================
  // 4. 나의 사주 캐릭터 카드 · 6대 능력치 & 자기 사용설명서
  // =========================================================================
  function buildCharacterCard(saju, analysis) {
    const pw = analysis.power;
    const gp = pw.groupPercent;
    const dm = analysis.dayMasterProfile;

    // 4축 사주 MBTI-style 코드 (에너지 I/E, 사고 N/S, 실행 P/J, 관계 F/T)
    const axis1 = (pw.strengthLevel === '신강' || pw.strengthLevel === '극강' || gp['식상'] >= 22) ? 'E(외향·추진)' : 'I(내면·집중)';
    const axis2 = (gp['인성'] + gp['식상'] >= gp['재성'] + gp['관성']) ? 'N(아이디어·본질)' : 'S(현실·실속)';
    const axis3 = (gp['관성'] + gp['재성'] >= 42) ? 'J(원칙·체계)' : 'P(유연·임기응변)';
    const axis4 = (pw.percent['火'] + pw.percent['木'] >= pw.percent['金'] + pw.percent['水']) ? 'F(온기·공감)' : 'T(냉철·분석)';
    const code = axis1[0] + axis2[0] + axis3[0] + axis4[0];

    // 6대 능력치 (30~98 정규화)
    const stats = [
      { label: '추진·실행력', val: clamp(Math.round(45 + gp['비겁'] * 1.1 + pw.percent['火'] * 0.6), 35, 97) },
      { label: '기획·통찰력', val: clamp(Math.round(45 + gp['인성'] * 1.2 + pw.percent['水'] * 0.6), 35, 97) },
      { label: '표현·창의력', val: clamp(Math.round(45 + gp['식상'] * 1.3 + pw.percent['木'] * 0.5), 35, 97) },
      { label: '재물·현실감각', val: clamp(Math.round(45 + gp['재성'] * 1.3 + pw.percent['土'] * 0.5), 35, 97) },
      { label: '책임·조직력', val: clamp(Math.round(45 + gp['관성'] * 1.3 + pw.percent['金'] * 0.5), 35, 97) },
      { label: '위기 회복력', val: clamp(Math.round(52 + (pw.strengthLevel === '중화' ? 28 : 16) + analysis.shinsal.filter(s => s.type === '강점').length * 8), 40, 96) }
    ];

    const topStat = [...stats].sort((a, b) => b.val - a.val)[0];
    const chargeBtn = `${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}이 채워질 때 (${ELEM_COLOR_INFO[analysis.yongsin.primaryElem].item})`;
    const drainBtn = analysis.yongsin.unfavorableElems.length
      ? `${analysis.yongsin.unfavorableElems.map(e => R.ELEM_KOR[e]).join('·')} 압박이 몰릴 때 + ${dm.watch}`
      : dm.watch;

    const idealPartner = `${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}이 풍부하고, 내 약한 영역을 차분하게 받쳐주는 사람`;

    const shareText = [
      `[나의 사주 캐릭터 요약]`,
      `• 유형: ${code} · ${dm.title} (${analysis.gyeokguk.plainTitle})`,
      `• 에너지 성향: ${pw.strengthPlain}`,
      `• 최강 능력치: ${topStat.label} (${topStat.val}점)`,
      `• 나를 살리는 핵심 기운: ${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}`,
      `• 충전 버튼: ${chargeBtn}`,
      `• 방전 주의: ${drainBtn}`
    ].join('\n');

    return {
      code,
      axes: [axis1, axis2, axis3, axis4],
      archetype: `${dm.short} × ${analysis.gyeokguk.plainTitle}`,
      stats,
      chargeBtn,
      drainBtn,
      idealPartner,
      shareText
    };
  }

  // =========================================================================
  // 5. 인생 100년 운세 곡선 & 황금기 로드맵
  // =========================================================================
  function buildLifeCurve(saju, analysis) {
    const fav = analysis.yongsin.favorableElems;
    const unfav = analysis.yongsin.unfavorableElems;
    const johuEl = analysis.yongsin.johu.element;
    const nowYear = new Date().getFullYear();

    const points = saju.daeun.list.map(d => {
      let sc = 56;
      const stE = d.pillar.stem.elem, brE = d.pillar.branch.elem;
      if (fav.includes(stE)) sc += 12;
      else if (unfav.includes(stE)) sc -= 10;
      if (fav.includes(brE)) sc += 22;
      else if (unfav.includes(brE)) sc -= 18;
      if (stE === johuEl || brE === johuEl) sc += 8;

      const inter = R.extractInteractions([
        { key: 'month', label: '월주', stemIdx: saju.pillars.month.stem.idx, branchIdx: saju.pillars.month.branch.idx },
        { key: 'day',   label: '일주', stemIdx: saju.pillars.day.stem.idx,   branchIdx: saju.pillars.day.branch.idx },
        { key: 'luck_du', label: '대운', stemIdx: d.pillar.stem.idx, branchIdx: d.pillar.branch.idx }
      ]);
      if (inter.branchSixCombines.some(x => x.involvesExternal) || inter.branchTrines.some(x => x.involvesExternal)) sc += 8;
      if (inter.branchClashes.some(x => x.involvesExternal)) sc -= 10;

      sc = clamp(Math.round(sc), 25, 96);
      const isCurrent = nowYear >= d.startYear && nowYear <= d.endYear;
      return {
        order: d.order,
        startAge: d.startAge,
        endAge: d.endAge,
        startYear: d.startYear,
        endYear: d.endYear,
        hanja: d.pillar.hanja,
        score: sc,
        isCurrent,
        tag: sc >= 78 ? '황금기' : (sc >= 62 ? '성장기' : (sc >= 48 ? '전환기' : '준비기'))
      };
    });

    const sorted = [...points].sort((a, b) => b.score - a.score);
    const goldenTop2 = sorted.slice(0, 2).sort((a, b) => a.startAge - b.startAge);
    const prepPeriod = sorted[sorted.length - 1];
    const currentPt = points.find(p => p.isCurrent) || points[0];
    const nextGolden = points.find(p => p.startAge > currentPt.startAge && p.score >= 70) || goldenTop2[goldenTop2.length - 1];

    const roadmap = [
      `현재 구간(${currentPt.startAge}~${currentPt.endAge}세 · ${currentPt.tag}): ${currentPt.score >= 65 ? '순풍이 불고 있으므로 주저하지 말고 핵심 경력·자산·인맥의 크기를 키우는 데 집중하세요.' : '기반을 단단히 다지는 시기이므로 무리한 승부보다 실력·건강·현금 여력을 비축하세요.'}`,
      `다가올 핵심 도약기(${nextGolden.startAge}~${nextGolden.endAge}세 · ${nextGolden.startYear}년~): 이 시기에 크게 치고 나갈 수 있도록 지금부터 '${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}' 관련 전문성과 자산을 꾸준히 쌓아두세요.`,
      `인생 황금기 TOP 2 (${goldenTop2.map(g => `${g.startAge}~${g.endAge}세`).join(', ')}): 인생 전체에서 노력 대비 수확이 가장 큰 구간입니다. 장기 프로젝트·자산 확장·사회적 성취의 정점으로 삼으세요.`
    ];

    return {
      points,
      goldenTop2,
      prepPeriod,
      currentPt,
      roadmap
    };
  }

  return {
    ELEM_COLOR_INFO,
    calculateCompatibility,
    buildYearlyPlanner,
    evaluateSingleDay,
    buildDailyAndAuspicious,
    buildCharacterCard,
    buildLifeCurve
  };
});
