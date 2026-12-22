/**
 * 10가지 혁신적 실전 사주 기능 엔진 (Zero-Dependency UMD)
 * 1) 중요 결정 타이밍 시뮬레이터 (이직·창업·계약·결혼·시험·이사)
 * 2) 멀티버스 12시진 비교기 ("다른 시간에 태어났다면?" + 생시 추정)
 * 3) 다인 팀·가족 케미 매트릭스 (3~5인 오행 밸런스 & N×N 히트맵)
 * 4) 24시간 황금 생체·집중 시간표 (12시진 에너지 타임블록)
 * 5) 나만의 길방위 & 공간 인테리어 나침반 (8방위 SVG 데이터)
 * 6) 스트레스·번아웃 조기 경보 & 맞춤 리셋 처방전
 * 7) 사주 맞춤 재테크·자산배분 성향 시뮬레이터
 * 8) 갈등 해결 & 협상 실전 화법 코치
 * 9) 성공 아키타입 매칭 & 생애 분기점 벤치마크
 * 10) 분기별(Q1~Q4) 1년 OKR 전략 자동 설계기
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./manse'), require('./myeongri'), require('./extras'));
  } else {
    root.SajuInnovations = factory(root.SajuManse, root.SajuMyeongri, root.SajuExtras);
  }
})(typeof self !== 'undefined' ? self : this, function (M, R, X) {
  'use strict';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // =========================================================================
  // 1. 중요 결정 타이밍 시뮬레이터 (Decision Timing Simulator)
  // =========================================================================
  const DECISION_CONFIG = {
    job:      { label: '이직 · 승진 도전',   boostGods: ['정관','편관','정인','식신'], preferMove: true,  tip: '레퍼런스·포트폴리오를 상승 달 1개월 전 완성해 두고, 제안 협상은 점수 높은 달에 마무리하세요.' },
    startup:  { label: '창업 · 사업 시작',   boostGods: ['식신','상관','편재','정재'], preferMove: true,  tip: '작은 파일럿(MVP)으로 시장 반응을 먼저 검증한 뒤 상승 달에 정식 런칭하면 리스크가 절반으로 줄어듭니다.' },
    contract: { label: '부동산 · 큰 계약',   boostGods: ['정인','편인','정재','정관'], preferMove: false, tip: '충돌(변수)이 적은 안정 달에 본계약과 등기를 배치하고, 특약 조항을 반드시 문서로 남기세요.' },
    marriage: { label: '결혼 · 동거 결정',   boostGods: ['정재','정관','정인','식신'], preferMove: false, tip: '두 사람의 생활 리듬이 부드럽게 맞물리는 달에 상견례·혼인신고·입주 일정을 잡으면 순조롭습니다.' },
    exam:     { label: '시험 · 자격증 도전', boostGods: ['정인','편인','정관','식신'], preferMove: false, tip: '집중력이 높아지는 달을 시험일·최종 정리 구간으로 삼고, 수면 리듬을 고정하면 합격 확률이 올라갑니다.' },
    move:     { label: '이사 · 해외 이동',   boostGods: ['편재','상관','편관','비견'], preferMove: true,  tip: '이동 에너지가 열리는 달에 거주지나 환경을 바꾸면 정체됐던 기운이 새 국면으로 전환됩니다.' }
  };

  function simulateDecisionTiming(saju, analysis, decisionType = 'job', horizon = '12m', baseYear = 2026) {
    const cfg = DECISION_CONFIG[decisionType] || DECISION_CONFIG.job;
    const fav = analysis.yongsin.favorableElems;
    const unfav = analysis.yongsin.unfavorableElems;

    let slots = [];
    if (horizon === '5y') {
      for (let y = baseYear; y < baseYear + 5; y++) {
        const sObj = saju.seun.find(s => s.year === y);
        if (!sObj) continue;
        slots.push({
          label: `${y}년`,
          sub: `${sObj.pillar.hanja}(만 ${sObj.manAge}세)`,
          pillar: sObj.pillar
        });
      }
    } else {
      const wolun = M.getWolun(baseYear, saju.pillars.day.stem.idx, saju.input.stageMode);
      slots = wolun.map(w => ({
        label: `${baseYear}.${String(w.solarMonthApprox).padStart(2,'0')}월`,
        sub: `${w.jieName}(${w.jieStart}~) · ${w.pillar.hanja}`,
        pillar: w.pillar
      }));
    }

    const scored = slots.map(sl => {
      let sc = 58;
      const reasons = [];
      if (fav.includes(sl.pillar.stem.elem)) { sc += 10; reasons.push('도움 기운 유입'); }
      else if (unfav.includes(sl.pillar.stem.elem)) sc -= 8;
      if (fav.includes(sl.pillar.branch.elem)) { sc += 18; reasons.push('환경 기운 유리'); }
      else if (unfav.includes(sl.pillar.branch.elem)) sc -= 14;

      if (cfg.boostGods.includes(sl.pillar.branchTenGod)) { sc += 12; reasons.push(`${cfg.label} 적성 기운 강세`); }
      if (cfg.boostGods.includes(sl.pillar.stemTenGod)) { sc += 6; }

      const inter = R.extractInteractions([
        { key: 'day', label: '일주', stemIdx: saju.pillars.day.stem.idx, branchIdx: saju.pillars.day.branch.idx },
        { key: 'month', label: '월주', stemIdx: saju.pillars.month.stem.idx, branchIdx: saju.pillars.month.branch.idx },
        { key: 'luck_sim', label: sl.label, stemIdx: sl.pillar.stem.idx, branchIdx: sl.pillar.branch.idx }
      ]);
      const hasCombine = inter.branchSixCombines.some(x => x.involvesExternal) || inter.branchTrines.some(x => x.involvesExternal);
      const hasClash = inter.branchClashes.some(x => x.involvesExternal);
      if (hasCombine) { sc += 10; reasons.push('성사·합의 에너지'); }
      if (hasClash) {
        if (cfg.preferMove) { sc += 4; reasons.push('변화·이동 촉진'); }
        else { sc -= 14; reasons.push('계약·관계 변수 주의'); }
      }
      sc = clamp(Math.round(sc), 25, 98);
      return { ...sl, score: sc, reasons: reasons.length ? reasons : ['무난한 흐름'] };
    });

    const sorted = [...scored].sort((a, b) => b.score - a.score);
    const best3 = sorted.slice(0, 3);
    const avoid2 = sorted.slice(-2).reverse();

    const checklist = [
      cfg.tip,
      `최적 골든타임(${best3[0].label})을 목표로 역산해 4~6주 전부터 서류·자금·일정을 미리 준비하세요.`,
      `주의 구간(${avoid2[0].label})에는 최종 도장이나 감정적 결단을 미루고 조건 비교·정보 수집에 집중하세요.`
    ];

    return { decisionType, decisionLabel: cfg.label, horizon, slots: scored, best3, avoid2, checklist };
  }

  // =========================================================================
  // 2. 멀티버스 12시진 비교기 ("다른 시간에 태어났다면?")
  // =========================================================================
  const HOUR_SLOTS = [
    { idx: 0,  branch: '子', label: '자시', range: '23:30~01:29', sampleH: 0,  sampleM: 30 },
    { idx: 1,  branch: '丑', label: '축시', range: '01:30~03:29', sampleH: 2,  sampleM: 30 },
    { idx: 2,  branch: '寅', label: '인시', range: '03:30~05:29', sampleH: 4,  sampleM: 30 },
    { idx: 3,  branch: '卯', label: '묘시', range: '05:30~07:29', sampleH: 6,  sampleM: 30 },
    { idx: 4,  branch: '辰', label: '진시', range: '07:30~09:29', sampleH: 8,  sampleM: 30 },
    { idx: 5,  branch: '巳', label: '사시', range: '09:30~11:29', sampleH: 10, sampleM: 30 },
    { idx: 6,  branch: '午', label: '오시', range: '11:30~13:29', sampleH: 12, sampleM: 30 },
    { idx: 7,  branch: '未', label: '미시', range: '13:30~15:29', sampleH: 14, sampleM: 30 },
    { idx: 8,  branch: '申', label: '신시', range: '15:30~17:29', sampleH: 16, sampleM: 30 },
    { idx: 9,  branch: '酉', label: '유시', range: '17:30~19:29', sampleH: 18, sampleM: 30 },
    { idx: 10, branch: '戌', label: '술시', range: '19:30~21:29', sampleH: 20, sampleM: 30 },
    { idx: 11, branch: '亥', label: '해시', range: '21:30~23:29', sampleH: 22, sampleM: 30 }
  ];

  function buildMultiverse12Hours(baseSaju) {
    const inp = baseSaju.input;
    const curHourBranchIdx = baseSaju.pillars.hour ? baseSaju.pillars.hour.branch.idx : -1;

    const list = HOUR_SLOTS.map(slot => {
      const s = M.calculateSaju({
        calendarType: 'solar',
        year: inp.solar.year,
        month: inp.solar.month,
        day: inp.solar.day,
        hour: slot.sampleH,
        minute: slot.sampleM,
        timeUnknown: false,
        gender: inp.gender,
        cityOrLon: inp.longitude,
        timeCorrection: inp.timeCorrection,
        jasiMode: inp.jasiMode,
        stageMode: inp.stageMode
      });
      const an = R.analyzeSaju(s);
      const hr = s.pillars.hour;
      const topGrp = Object.entries(an.power.groupPercent).sort((a, b) => b[1] - a[1])[0];
      return {
        ...slot,
        isCurrent: hr.branch.idx === curHourBranchIdx,
        hourHanja: hr.hanja,
        hourKor: hr.kor,
        stemTenGod: hr.stemTenGod,
        branchTenGod: hr.branchTenGod,
        strengthLevel: an.power.strengthLevel,
        strengthPlain: an.power.strengthPlain,
        allyPercent: an.power.allyPercent,
        gyeokTitle: an.gyeokguk.plainTitle,
        yongsinElem: an.yongsin.primaryElem,
        yongsinPlain: R.ELEM_PLAIN[an.yongsin.primaryElem],
        topTrait: R.GROUP_PLAIN[topGrp[0]],
        lateLifeHint: `${hr.stemTenGod}·${hr.branchTenGod} 기운이 말년·결실 영역에 작용`
      };
    });

    const yongsinVariety = new Set(list.map(x => x.yongsinElem)).size;
    return {
      list,
      summary: yongsinVariety >= 3
        ? `태어난 시각에 따라 나에게 필요한 핵심 기운이 ${yongsinVariety}가지로 달라집니다. 출생 시각이 불확실하다면 아래 12개 중 내 성격·생활 패턴과 가장 닮은 시간대를 눌러 비교해 보세요.`
        : `태어난 시각이 달라져도 핵심 기운의 큰 줄기는 안정적으로 유지되며, 말년·자녀·세부 강점 스타일에 차이가 생깁니다.`
    };
  }

  // =========================================================================
  // 3. 다인 팀 · 가족 케미 매트릭스 (3~5인 그룹 분석)
  // =========================================================================
  function analyzeGroupChemistry(members, groupType = 'team') {
    // members: [{ name, saju, analysis }]
    const n = members.length;
    if (n < 2) throw new Error('최소 2명 이상의 멤버가 필요합니다.');

    // 팀 합산 오행 평균
    const teamElem = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    for (const m of members) {
      for (const e of R.ELEMS) teamElem[e] += m.analysis.power.percent[e];
    }
    for (const e of R.ELEMS) teamElem[e] = Number((teamElem[e] / n).toFixed(1));

    const sortedElems = [...R.ELEMS].sort((a, b) => teamElem[b] - teamElem[a]);
    const strongElem = sortedElems[0];
    const weakElem = sortedElems[sortedElems.length - 1];

    // N×N 궁합 매트릭스
    const relType = groupType === 'family' ? 'family' : 'business';
    const matrix = Array.from({ length: n }, () => Array(n).fill(null));
    const pairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const res = X.calculateCompatibility(members[i].saju, members[i].analysis, members[j].saju, members[j].analysis, relType);
        matrix[i][j] = res.totalScore;
        matrix[j][i] = res.totalScore;
        pairs.push({ a: members[i].name, b: members[j].name, score: res.totalScore, grade: res.grade });
      }
    }

    const avgTeamScore = Math.round(pairs.reduce((s, p) => s + p.score, 0) / pairs.length);
    const bestPair = [...pairs].sort((a, b) => b.score - a.score)[0];
    const carePair = [...pairs].sort((a, b) => a.score - b.score)[0];

    // 멤버별 최적 역할 & 연결 허브(평균 궁합 최고 멤버)
    const roleMap = {
      '비겁': '추진 리더 · 돌파 담당',
      '인성': '기획 · 전략 · 리서치 담당',
      '식상': '아이디어 · 마케팅 · 소통 담당',
      '재성': '실무 성과 · 재무 · 영업 담당',
      '관성': '일정 관리 · 품질 · 원칙 담당'
    };
    const memberRoles = members.map((m, idx) => {
      const topG = Object.entries(m.analysis.power.groupPercent).sort((a, b) => b[1] - a[1])[0][0];
      let sum = 0, cnt = 0;
      for (let j = 0; j < n; j++) {
        if (j !== idx && matrix[idx][j] !== null) { sum += matrix[idx][j]; cnt++; }
      }
      return {
        name: m.name,
        dayMaster: m.analysis.dayMasterProfile.short,
        role: roleMap[topG],
        avgChem: Math.round(sum / Math.max(1, cnt)),
        strength: m.analysis.gyeokguk.plainTitle
      };
    });
    const glueMember = [...memberRoles].sort((a, b) => b.avgChem - a.avgChem)[0];

    const rules = [
      `팀의 연결 허브는 '${glueMember.name}'(평균 호흡 ${glueMember.avgChem}점)입니다. 의견이 갈릴 때 중재·정리 역할을 맡기면 회의 시간이 절반으로 줄어듭니다.`,
      `그룹 전체적으로 ${R.ELEM_PLAIN[strongElem]}(${teamElem[strongElem]}%)은 넘치지만 ${R.ELEM_PLAIN[weakElem]}(${teamElem[weakElem]}%)이 가장 부족합니다. 의사결정 체크리스트에 이 부족 영역을 보완하는 항목을 꼭 넣으세요.`,
      `'${bestPair.a} × ${bestPair.b}'(${bestPair.score}점) 조합에 핵심 추진 과제를 맡기고, '${carePair.a} × ${carePair.b}'(${carePair.score}점)은 역할을 명확히 분리하면 갈등 없이 시너지가 납니다.`
    ];

    return {
      groupType,
      avgTeamScore,
      teamElem,
      strongElem,
      weakElem,
      matrix,
      bestPair,
      carePair,
      glueMember,
      memberRoles,
      rules
    };
  }

  // =========================================================================
  // 4. 24시간 황금 생체 · 집중 시간표 (Personal Daily Energy Clock)
  // =========================================================================
  function buildDailyEnergyClock(saju, analysis) {
    const fav = analysis.yongsin.favorableElems;
    const unfav = analysis.yongsin.unfavorableElems;
    const johuEl = analysis.yongsin.johu.element;

    const blocks = HOUR_SLOTS.map(slot => {
      const br = M.BRANCHES[slot.idx];
      let sc = 60;
      if (fav.includes(br.elem)) sc += 22;
      else if (unfav.includes(br.elem)) sc -= 16;
      if (br.elem === johuEl) sc += 8;

      const inter = R.extractInteractions([
        { key: 'day', label: '일주', stemIdx: saju.pillars.day.stem.idx, branchIdx: saju.pillars.day.branch.idx },
        { key: 'luck_h', label: slot.label, stemIdx: 0, branchIdx: slot.idx }
      ]);
      const hasCombine = inter.branchSixCombines.some(x => x.involvesExternal) || inter.branchTrines.some(x => x.involvesExternal);
      const hasClash = inter.branchClashes.some(x => x.involvesExternal);
      if (hasCombine) sc += 12;
      if (hasClash) sc -= 15;
      sc = clamp(sc, 28, 96);

      // 수면 시간대(23:30~05:29)는 휴식·수면 라벨 보정
      const isNight = [0, 1, 2].includes(slot.idx);
      let mode, badge, tip;
      if (isNight) {
        mode = '수면 · 회복'; badge = 'neutral';
        tip = '깊은 수면과 뇌 회복에 집중하는 시간대입니다.';
      } else if (sc >= 78) {
        mode = '초집중 골든타임'; badge = 'good';
        tip = '가장 어려운 의사결정·창작·핵심 업무를 이 시간에 배치하세요.';
      } else if (sc >= 64) {
        mode = '미팅 · 소통 최적'; badge = 'accent';
        tip = '회의·협상·영업·협업과 정보 정리에 효율이 높습니다.';
      } else if (sc >= 50) {
        mode = '가벼운 루틴 업무'; badge = 'neutral';
        tip = '이메일 답장·자료 정리·단순 반복 업무를 처리하기 무난합니다.';
      } else {
        mode = '리셋 · 휴식 권장'; badge = 'warn';
        tip = '집중력 저하나 실수 위험이 있으니 15분 산책·스트레칭으로 환기하세요.';
      }

      return { ...slot, elem: br.elem, score: sc, mode, badge, tip, isNight };
    });

    const daytime = blocks.filter(b => !b.isNight);
    const topFocus = [...daytime].sort((a, b) => b.score - a.score).slice(0, 2);
    const resetBlock = [...daytime].sort((a, b) => a.score - b.score)[0];

    return {
      blocks,
      topFocus,
      resetBlock,
      summary: `낮 활동 시간 중 최고의 초집중 골든타임은 [${topFocus.map(b => b.range).join(', ')}]이며, [${resetBlock.range}]에는 중요한 결정을 피하고 잠시 쉬어가는 것이 효율적입니다.`
    };
  }

  // =========================================================================
  // 5. 나만의 길방위 & 공간 인테리어 나침반 (8방위)
  // =========================================================================
  const ELEM_DIR_MAP = {
    '木': { dir: '동쪽 (E)', angle: 90,  material: '내추럴 우드 · 식물 · 린넨 패브릭', color: '세이지 그린 · 올리브 · 청록' },
    '火': { dir: '남쪽 (S)', angle: 180, material: '따뜻한 간접조명 · 패브릭 · 포인트 소품', color: '코랄 · 테라코타 · 웜 베이지' },
    '土': { dir: '중앙 · 남서/북동', angle: 225, material: '도자기 · 스톤 · 안정감 있는 수납가구', color: '샌드 베이지 · 오트밀 · 머스타드' },
    '金': { dir: '서쪽 (W)', angle: 270, material: '메탈 · 유리 · 미니멀 화이트 데스크', color: '아이보리 화이트 · 실버 · 슬레이트 그레이' },
    '水': { dir: '북쪽 (N)', angle: 0,   material: '유리 물병 · 아쿠아 포인트 · 암막 커튼', color: '딥 네이비 · 차콜 · 스틸 블루' }
  };

  function buildDirectionCompass(saju, analysis) {
    const primary = analysis.yongsin.primaryElem;
    const secondary = analysis.yongsin.secondaryElem;
    const johu = analysis.yongsin.johu.element;
    const unfav = analysis.yongsin.unfavorableElems[0] || null;

    const pInfo = ELEM_DIR_MAP[primary];
    const sInfo = ELEM_DIR_MAP[secondary];
    const uInfo = unfav ? ELEM_DIR_MAP[unfav] : null;

    // 8방위 점수 (북=0, 북동=45, 동=90, 남동=135, 남=180, 남서=225, 서=270, 북서=315)
    const compass8 = [
      { name: '북',   angle: 0,   elem: '水' },
      { name: '북동', angle: 45,  elem: '土' },
      { name: '동',   angle: 90,  elem: '木' },
      { name: '남동', angle: 135, elem: '木' },
      { name: '남',   angle: 180, elem: '火' },
      { name: '남서', angle: 225, elem: '土' },
      { name: '서',   angle: 270, elem: '金' },
      { name: '북서', angle: 315, elem: '金' }
    ].map(c => {
      let status = '보통';
      let score = 60;
      if (c.elem === primary) { status = '최고 길방위'; score = 95; }
      else if (c.elem === secondary || c.elem === johu) { status = '도움 방위'; score = 82; }
      else if (unfav && c.elem === unfav) { status = '과잉 주의'; score = 40; }
      return { ...c, status, score };
    });

    const tips = [
      `책상·모니터 배치: 앉았을 때 시선이 '${pInfo.dir}' 또는 '${sInfo.dir}'을 향하면 집중력과 일의 마무리가 훨씬 깔끔해집니다.`,
      `작업 공간 인테리어: [${pInfo.material}] 요소와 [${pInfo.color}] 컬러를 포인트로 20~30%만 배치해도 심리적 안정감이 올라갑니다.`,
      uInfo
        ? `공간 주의점: '${uInfo.color}' 계열이 방 전체를 과도하게 덮지 않도록 조절하고, 답답할 때는 '${pInfo.dir}' 방향으로 가벼운 산책·여행을 떠나보세요.`
        : `공간 균형이 좋은 편이므로 계절에 따라 조명 온도와 환기를 자주 바꿔주면 컨디션이 최상으로 유지됩니다.`
    ];

    return { primary, secondary, pInfo, sInfo, uInfo, compass8, tips };
  }

  // =========================================================================
  // 6. 스트레스 · 번아웃 조기 경보 & 맞춤 리셋 처방전
  // =========================================================================
  function buildBurnoutProtocol(saju, analysis) {
    const pw = analysis.power;
    const it = analysis.interactions;
    const excess = R.ELEMS.filter(e => pw.percent[e] >= 32);
    const missing = R.ELEMS.filter(e => pw.rawCounts[e] === 0);

    // 취약도 계산
    let risk = 42;
    if (pw.strengthLevel === '극약' || pw.strengthLevel === '극강') risk += 22;
    else if (pw.strengthLevel === '신약' || pw.strengthLevel === '신강') risk += 10;
    risk += it.branchClashes.length * 10 + it.branchPunishes.length * 7 + it.branchWonjin.length * 6;
    if (excess.length) risk += 10;
    if (missing.length >= 2) risk += 8;
    risk = clamp(risk, 25, 92);

    let patternType, earlySigns, badRest, reset10m, resetWeekend;
    if (pw.groupPercent['관성'] >= 24 || pw.percent['金'] >= 30) {
      patternType = '완벽주의 · 책임 과부하형';
      earlySigns = ['사소한 실수도 계속 곱씹으며 잠들기 어렵다', '주변 부탁을 거절하지 못하고 혼자 떠안는다', '어깨·턱에 힘이 들어가고 말수가 급격히 줄어든다'];
      badRest = '침대에 누워 밀린 업무 메신저·뉴스를 확인하며 죄책감 느끼기';
      reset10m = '스마트폰을 비행기 모드로 두고, 타이머 10분 맞춰 눈 감고 깊은 복식호흡 + 따뜻한 물 한 잔 마시기';
      resetWeekend = '일정표 없는 반나절 확보: 시계 보지 않고 걷기·사우나·자연 공간에서 "생산성 0" 시간 보내기';
    } else if (pw.percent['火'] >= 30 || pw.groupPercent['식상'] >= 28) {
      patternType = '열정 과열 · 에너지 급방전형';
      earlySigns = ['의욕이 넘쳐 일을 3~4개 동시에 벌인다', '말이 빨라지고 사소한 지연에도 짜증이 치민다', '어느 날 갑자기 아무것도 하기 싫어 무기력해진다'];
      badRest = '시끄러운 모임이나 자극적인 숏폼 영상을 밤새 보며 뇌를 더 흥분시키기';
      reset10m = '찬물로 세수하고 조용한 방에서 불을 낮춘 채 좋아하는 차분한 음악 2곡만 듣기';
      resetWeekend = '물가·수영·반신욕·조용한 카페 독서처럼 체온과 머리의 열기를 식히는 정적인 휴식';
    } else if (pw.percent['水'] >= 30 || pw.groupPercent['인성'] >= 28) {
      patternType = '생각 과다 · 내면 침잠형';
      earlySigns = ['아직 일어나지 않은 최악의 시나리오를 머릿속으로 반복한다', '결정을 미루며 밤늦게까지 깨어 있게 된다', '사람 만나는 게 귀찮아지고 무기력이 길어진다'];
      badRest = '하루 종일 커튼 치고 어두운 방에 혼자 누워 생각만 깊어지기';
      reset10m = '무조건 밖으로 나가 햇볕 아래 10분 빠르게 걷기 + 머릿속 걱정 3가지를 종이에 적고 덮기';
      resetWeekend = '낮 시간 밝은 야외 활동, 땀나는 운동, 에너지가 밝은 지인 1명과 점심 식사하기';
    } else {
      patternType = '고집 누적 · 체력 소진형';
      earlySigns = ['남의 조언이 듣기 싫고 내 방식만 밀어붙이게 된다', '식사·수면 리듬이 불규칙해지며 소화력이 떨어진다', '작은 변화에도 예민하고 피로가 쉽게 쌓인다'];
      badRest = '불규칙한 폭식이나 늦잠으로 생활 리듬을 완전히 무너뜨리기';
      reset10m = '책상 위 5분 정리 + 스트레칭으로 굳은 몸을 풀고 오늘 할 일 1개만 남기고 지우기';
      resetWeekend = '가벼운 등산·공원 산책·정갈한 집밥으로 생활 리듬과 몸의 중심을 되찾기';
    }

    return {
      risk,
      riskLevel: risk >= 72 ? '적극 관리 필요' : (risk >= 52 ? '주기적 리셋 권장' : '안정적 회복력'),
      patternType,
      earlySigns,
      badRest,
      reset10m,
      resetWeekend
    };
  }

  // =========================================================================
  // 7. 사주 맞춤 재테크 · 자산배분 성향 시뮬레이터
  // =========================================================================
  function buildWealthPortfolio(saju, analysis) {
    const pw = analysis.power;
    const gp = pw.groupPercent;
    const isWeak = pw.strengthLevel === '신약' || pw.strengthLevel === '극약';

    let cash, safe, growth, selfInvest, styleName, trap, formula;
    if (gp['재성'] >= 22 && !isWeak) {
      styleName = '기회 포착 · 적극 자산 운용형';
      cash = 20; safe = 25; growth = 40; selfInvest = 15;
      trap = '수익이 잘 날 때 레버리지를 과도하게 키우거나 한 종목·한 사업에 올인하는 것';
      formula = '수익의 30%는 반드시 안전 자산·현금으로 빼두어 하락장에서도 기회를 잡는 총알을 유지하세요.';
    } else if (gp['재성'] >= 22 && isWeak) {
      styleName = '시스템 방어 · 안정 분산형';
      cash = 25; safe = 45; growth = 15; selfInvest = 15;
      trap = '주변 추천이나 급등 소식에 흔들려 감당하기 어려운 변동성 자산에 들어가는 것';
      formula = '자동이체로 안전·적립 비중을 70% 가까이 묶어두고, 스트레스 없이 본업 소득을 키우는 전략이 가장 부자가 됩니다.';
    } else if (gp['식상'] >= 24) {
      styleName = '전문 기술 · 사업/콘텐츠 수익형';
      cash = 20; safe = 30; growth = 25; selfInvest = 25;
      trap = '현금 흐름이 들쭉날쭉할 때 고정 지출을 늘려 놓아 비수기에 압박을 받는 것';
      formula = '6개월치 생활비를 비상금으로 먼저 확보한 뒤, 남는 자금으로 내 브랜드·기술·성장 자산에 재투자하세요.';
    } else {
      styleName = '인적 자본 · 우상향 장기 적립형';
      cash = 20; safe = 40; growth = 20; selfInvest = 20;
      trap = '단기 매매에 시간과 멘탈을 빼앗겨 본업의 승진·자격·몸값 상승 기회를 놓치는 것';
      formula = '월급날 자동 적립(장기 지수/연금)으로 투자를 단순화하고, 남는 에너지는 연봉·전문성 상승에 집중하세요.';
    }

    if (gp['비겁'] >= 30 && gp['관성'] < 12) {
      trap += ' (특히 지인 금전 대여·보증·묻지마 동업 절대 주의!)';
    }

    const actions = [
      `매달 수입이 들어오는 날, [${cash}% 비상현금 · ${safe}% 안정자산 · ${growth}% 성장투자 · ${selfInvest}% 자기계발] 비율로 자동 분리되는 통장 쪼개기를 실행하세요.`,
      `큰돈을 움직이기 전 72시간(3일) 대기 규칙을 적용하면 충동 투자·소비 실수를 90% 막을 수 있습니다.`,
      `참고: 본 모델은 사주 기질 기반의 재무 습관 참고 가이드이며, 실제 금융·투자 결정은 본인 책임 하에 전문가와 상의하세요.`
    ];

    return {
      styleName,
      alloc: [
        { label: '비상 현금 (유동성)', pct: cash, color: 'var(--water)' },
        { label: '안정 적립 (예금·채권·연금)', pct: safe, color: 'var(--earth)' },
        { label: '성장 투자 (분산 ETF·실물)', pct: growth, color: 'var(--wood)' },
        { label: '자기계발 · 사업 재투자', pct: selfInvest, color: 'var(--fire)' }
      ],
      trap,
      formula,
      actions
    };
  }

  // =========================================================================
  // 8. 갈등 해결 & 협상 실전 화법 코치
  // =========================================================================
  function buildCommunicationCoach(saju, analysis, scenario = 'salary') {
    const dmIdx = saju.pillars.day.stem.idx;
    const dm = analysis.dayMasterProfile;
    const topGrp = Object.entries(analysis.power.groupPercent).sort((a, b) => b[1] - a[1])[0][0];

    const scenarios = {
      salary: {
        title: '연봉 · 조건 협상',
        minus: topGrp === '관성' || topGrp === '인성'
          ? '"열심히 했으니 알아서 챙겨주시겠죠..." (성과를 숫자로 말하지 않고 기대만 하는 태도)'
          : '"이 정도 안 맞춰주시면 저도 고민해 봐야 합니다." (근거 없이 감정적 압박으로 비치는 표현)',
        scripts: [
          '"지난 1년간 제가 기여한 핵심 성과 3가지를 수치로 정리해 왔습니다. 향후 목표를 함께 달성하기 위해 연봉/조건을 OOO 수준으로 조정하고 싶습니다."',
          '"당장 기본급 조정이 어렵다면 성과 보너스, 직무 권한 확대, 혹은 6개월 후 재평가 기준을 문서로 합의할 수 있을까요?"'
        ],
        tip: `당신의 강점('${analysis.gyeokguk.plainTitle}')이 회사에 만들어낼 미래 가치를 1페이지 요약으로 미리 건네면 승률이 크게 올라갑니다.`
      },
      work_conflict: {
        title: '상사 · 동료와 의견 충돌',
        minus: [0, 2, 6].includes(dmIdx)
          ? '"그 방식은 현실적으로 말이 안 됩니다." (결론부터 직설적으로 잘라 상대의 자존심을 건드리는 화법)'
          : '"네, 알겠습니다..." (속으로 불만을 쌓아두고 겉으로만 동의했다가 나중에 터지는 화법)',
        scripts: [
          '"말씀하신 방향의 장점(OO)에 공감합니다. 다만 일정/리스크 면에서 한 가지 우려가 있어, 대안 B를 함께 비교해 보면 어떨까요?"',
          '"우리가 함께 맞추려는 최종 목표가 OO가 맞다면, 이번 주까지 작은 테스트로 두 안을 검증해 보고 결정하시죠."'
        ],
        tip: '사람이 아니라 "문제와 기준"에 초점을 맞추는 한 문장만 앞세워도 불필요한 기싸움이 사라집니다.'
      },
      lover_fight: {
        title: '연인 · 배우자와 말다툼',
        minus: '"넌 항상 그래!", "내가 몇 번을 말했어!" (과거 실수까지 한꺼번에 꺼내며 상대를 단정 짓는 화법)',
        scripts: [
          '"지금 감정이 조금 올라와서 말실수할 것 같아. 30분만 각자 숨 고르고 차분하게 다시 얘기하자."',
          '"아까 그 상황에서 나는 조금 서운하고 불안했어. 다음에는 OOO처럼 미리 말해 주면 내가 훨씬 안심이 될 것 같아."'
        ],
        tip: `${dm.short} 기질상 ${dm.watch}이(가) 올라오기 쉬운 순간에 30분 냉각 타임만 지켜도 관계의 90%가 지켜집니다.`
      },
      refusal: {
        title: '무리한 부탁 깔끔하게 거절하기',
        minus: '"음... 노력해 볼게요." (할 수 없는데 애매하게 여지를 남겨 결국 둘 다 손해 보는 화법)',
        scripts: [
          '"믿고 부탁해 주셔서 감사합니다. 다만 이번 달 이미 확정된 핵심 일정 때문에 제가 책임지고 도와드리기 어렵습니다."',
          '"전체 진행은 어렵지만, 대신 참고하실 만한 자료/연락처 정도는 오늘 저녁까지 공유해 드릴 수 있습니다."'
        ],
        tip: '구구절절 변명하기보다 감사 인사 + 명확한 한계선 + 가능한 대안(선택) 3단 구조가 가장 뒤끝이 없습니다.'
      },
      pitch: {
        title: '중요한 영업 · 발표 · 제안',
        minus: '내 준비 과정을 처음부터 끝까지 길게 설명하느라 상대가 얻을 핵심 이득을 놓치는 구성',
        scripts: [
          '"오늘 제안의 핵심은 딱 한 가지입니다. 이 방식을 도입하시면 OO 비용/시간이 XX% 줄어듭니다."',
          '"가장 걱정하실 만한 리스크 2가지와 그에 대한 안전장치를 미리 준비했습니다."'
        ],
        tip: `당신의 최강 무기인 '${R.GROUP_PLAIN[topGrp]}'을 초반 3분에 배치하고, 마무리는 명확한 다음 일정 제안으로 닫으세요.`
      }
    };

    return {
      scenario,
      ...scenarios[scenario] || scenarios.salary,
      myStyleNote: `${dm.title} × ${R.GROUP_PLAIN[topGrp]} 중심 소통 스타일`
    };
  }

  // =========================================================================
  // 9. 성공 아키타입 매칭 & 생애 분기점 벤치마크
  // =========================================================================
  const ARCHETYPES = [
    {
      id: 'architect', name: '원칙과 시스템의 건축가',
      matchGroups: ['관성', '인성'], matchElems: ['金', '土'],
      tagline: '혼란스러운 현장에 질서와 시스템을 세워 장기 신뢰를 얻는 설계자',
      formula: '명확한 전문 자격·표준 프로세스·신용 축적 → 대체 불가능한 핵심 임원/전문가',
      antiPattern: '지나친 완벽주의로 결정이 늦어지거나 변화를 거부해 도태되는 것',
      milestones: '20~30대: 탄탄한 레퍼런스와 자격 확보 / 40대: 조직 핵심·독립 전문 브랜드 구축 / 50대+: 자문·경영·안정 자산 수확'
    },
    {
      id: 'pioneer', name: '판을 뒤집는 혁신 크리에이터',
      matchGroups: ['식상', '비겁'], matchElems: ['木', '火'],
      tagline: '남들이 안 가본 길을 먼저 열어 콘텐츠·기술·브랜드로 승부하는 개척자',
      formula: '빠른 실험(MVP) + 독창적 표현력 + 팬덤/고객 접점 → 폭발적 성장',
      antiPattern: '흥미가 식으면 마무리를 방치하거나 운영·재무 디테일을 놓쳐 수익이 새는 것',
      milestones: '20~30대: 다수의 실험과 대표작 1건 돌파 / 40대: 팀·시스템을 붙여 사업화 / 50대+: IP·브랜드 기반 장기 수익'
    },
    {
      id: 'rainmaker', name: '기회를 포착하는 실전 전략가',
      matchGroups: ['재성', '식상'], matchElems: ['土', '火'],
      tagline: '시장의 돈과 사람 흐름을 본능적으로 읽고 실속 있는 거래를 성사시키는 해결사',
      formula: '넓은 네트워크 + 빠른 실행 + 수익 모델 설계 → 사업·자산 확장',
      antiPattern: '단기 수익에 취해 리스크·계약·세무 관리를 소홀히 하는 것',
      milestones: '20~30대: 영업·사업 현장에서 실전 감각 체득 / 40대: 자산 포트폴리오와 핵심 사업 확장 / 50대+: 투자·지분 기반 자산가'
    },
    {
      id: 'strategist', name: '고요한 통찰의 전략 브레인',
      matchGroups: ['인성', '관성'], matchElems: ['水', '木'],
      tagline: '소란스러운 시장 뒤편에서 본질과 3수 앞을 읽고 승부수를 던지는 참모·연구가',
      formula: '깊은 분석력 + 틈새 전문성 + 핵심 의사결정 지원 → 높은 몸값과 권위',
      antiPattern: '생각과 공부만 계속하다 현실 실행 타이밍을 놓치는 것',
      milestones: '20~30대: 대체 불가한 지식·데이터 무기 축적 / 40대: 전략 리더·컨설턴트·저술/강의 / 50대+: 멘토·이사회·지식 자산가'
    },
    {
      id: 'commander', name: '위기 속 돌파하는 카리스마 리더',
      matchGroups: ['비겁', '관성'], matchElems: ['金', '火'],
      tagline: '남들이 물러설 때 정면으로 돌파해 팀을 구하고 성과를 쟁취하는 승부사',
      formula: '압도적 실행력 + 책임감 + 위기 대응 → 조직의 구원투수 및 리더',
      antiPattern: '독단적 추진으로 주변의 피로도를 높이거나 체력을 소진하는 것',
      milestones: '20~30대: 어려운 프로젝트 해결로 존재감 각인 / 40대: 리더십·위임 기술 결합해 대형 조직 통솔 / 50대+: 경영자·업계 원로'
    },
    {
      id: 'connector', name: '사람과 자원을 잇는 생태계 허브',
      matchGroups: ['재성', '비겁'], matchElems: ['水', '木'],
      tagline: '서로 다른 사람·기술·시장을 연결해 새로운 판을 만드는 플랫폼형 리더',
      formula: '유연한 외교력 + 신뢰 자본 + 협업 생태계 → 복리로 커지는 기회',
      antiPattern: '관계가 넓어지는 대신 내 핵심 전문성이나 수익 배분 기준이 흐려지는 것',
      milestones: '20~30대: 다양한 업계 접점과 신뢰 네트워크 형성 / 40대: 플랫폼·커뮤니티·중개 비즈니스 구축 / 50대+: 투자·연결 허브'
    }
  ];

  function matchSuccessArchetype(saju, analysis) {
    const pw = analysis.power;
    const ranked = ARCHETYPES.map(arch => {
      let sc = 45;
      for (const g of arch.matchGroups) sc += pw.groupPercent[g] * 0.75;
      for (const e of arch.matchElems) sc += pw.percent[e] * 0.35;
      if (arch.matchElems.includes(analysis.yongsin.primaryElem)) sc += 8;
      return { ...arch, matchPct: clamp(Math.round(sc), 52, 97) };
    }).sort((a, b) => b.matchPct - a.matchPct);

    return { primary: ranked[0], secondary: ranked[1], all: ranked };
  }

  // =========================================================================
  // 10. 분기별(Q1~Q4) 1년 OKR 전략 자동 설계기
  // =========================================================================
  function buildYearlyOKR(saju, analysis, targetYear = 2026) {
    const plan = X.buildYearlyPlanner(saju, analysis, targetYear);
    // Q1: 2~4월(인묘진), Q2: 5~7월(사오미), Q3: 8~10월(신유술), Q4: 11~1월(해자축)
    const quarters = [
      { q: 'Q1 (봄 · 2~4월)',  slice: plan.months.slice(0, 3) },
      { q: 'Q2 (여름 · 5~7월)', slice: plan.months.slice(3, 6) },
      { q: 'Q3 (가을 · 8~10월)', slice: plan.months.slice(6, 9) },
      { q: 'Q4 (겨울 · 11~1월)', slice: plan.months.slice(9, 12) }
    ].map(item => {
      const avg = Math.round(item.slice.reduce((s, m) => s + m.score, 0) / item.slice.length);
      const bestM = [...item.slice].sort((a, b) => b.score - a.score)[0];
      let mode, objective, kr1, kr2;
      if (avg >= 72) {
        mode = '공격적 성장 · 수확 분기';
        objective = `'${analysis.gyeokguk.plainTitle}' 강점을 전면에 내세워 올해 대표 성과 1건을 완성한다.`;
        kr1 = `가장 운이 강한 ${bestM.monthNum}월(${bestM.score}점)에 핵심 제안·런칭·승진/이직 마일스톤 완료`;
        kr2 = `핵심 도움 기운(${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}) 관련 프로젝트·수익 20% 이상 확대`;
      } else if (avg >= 58) {
        mode = '안정 확장 · 기반 구축 분기';
        objective = `무리하지 않으면서 실력·인맥·자산의 바닥을 한 단계 끌어올린다.`;
        kr1 = `${bestM.monthNum}월을 중심으로 핵심 역량 포트폴리오/자격 1건 정리 완료`;
        kr2 = `고정 지출 점검 및 주 3회 컨디션 루틴 80% 이상 달성`;
      } else {
        mode = '내실 정비 · 리스크 방어 분기';
        objective = `불필요한 변수를 차단하고 다음 상승 분기를 위한 체력과 자금을 비축한다.`;
        kr1 = `큰 계약·고위험 투자 보류, 비상금 및 건강검진 체크 100% 완료`;
        kr2 = `진행 중인 일의 군더더기 2가지를 정리하고 핵심 1가지에 집중`;
      }
      return { q: item.q, avgScore: avg, bestMonth: bestM.monthNum, mode, objective, krs: [kr1, kr2] };
    });

    const markdown = [
      `# ${targetYear}년 나만의 사주 기반 1년 OKR 전략`,
      `- 기본 기질: ${analysis.dayMasterProfile.title} (${analysis.gyeokguk.plainTitle})`,
      `- 핵심 도움 기운: ${R.ELEM_PLAIN[analysis.yongsin.primaryElem]}`,
      '',
      ...quarters.map(q => `## ${q.q} — ${q.mode} (평균 ${q.avgScore}점)\n- 목표(O): ${q.objective}\n- 핵심결과(KR1): ${q.krs[0]}\n- 핵심결과(KR2): ${q.krs[1]}`)
    ].join('\n');

    return { targetYear, quarters, markdown };
  }

  // =========================================================================
  // 11. 결혼운 · 자녀운 심층 분석 & 향후 10년 인연/경사 타이밍
  // =========================================================================
  function analyzeMarriageAndChildren(saju, analysis, baseYear = 2026) {
    const p = saju.pillars;
    const isMale = saju.input.gender === 'M';
    const gp = analysis.power.groupPercent;
    const fav = analysis.yongsin.favorableElems;

    // 홍란성(결혼·연애 길성) & 천희성(결혼·출산·집안 경사 길성) — 연지 기준 정통 공식
    const hongranIdx = (3 - p.year.branch.idx + 12) % 12;
    const cheonheeIdx = (hongranIdx + 6) % 12;

    const spouseGroup = isMale ? '재성' : '관성';
    const spouseTargetGods = isMale ? ['정재', '편재'] : ['정관', '편관'];
    const childGroup = isMale ? '관성' : '식상';
    const childTargetGods = isMale ? ['정관', '편관'] : ['식신', '상관'];

    const spousePct = gp[spouseGroup];
    const childPct = gp[childGroup];
    const dayBrIsFav = fav.includes(p.day.branch.elem);
    const hourP = p.hour;
    const hourIsFav = hourP ? fav.includes(hourP.branch.elem) : null;

    // 결혼 스타일 & 이상적 배우자상
    const dayBrGod = p.day.branchTenGod;
    const spouseProfileMap = {
      '비견': { type: '친구 같은 동반자형 배우자', traits: '독립적이고 대등한 대화가 통하며 서로의 커리어와 개인 영역을 존중해 주는 사람' },
      '겁재': { type: '에너지 넘치는 파트너형 배우자', traits: '추진력과 생활력이 강하고 함께 목표를 향해 달릴 때 시너지가 나는 활동적인 사람' },
      '식신': { type: '따뜻하고 다정한 힐링형 배우자', traits: '온화하고 배려심이 깊으며 일상의 소소한 행복과 맛있는 식사를 함께 즐기는 편안한 사람' },
      '상관': { type: '매력적이고 센스 있는 소통형 배우자', traits: '재치 있고 표현력이 풍부하며 삶의 활력과 새로운 시각을 불어넣어 주는 감각적인 사람' },
      '편재': { type: '시야가 넓고 사교적인 확장형 배우자', traits: '현실 감각과 추진력이 뛰어나며 함께 여행·자산·인맥을 넓혀가는 밝고 쿨한 사람' },
      '정재': { type: '성실하고 믿음직한 안정형 배우자', traits: '약속을 잘 지키고 가정을 알뜰하게 꾸리며 흔들림 없는 생활 기반을 함께 만드는 사람' },
      '편관': { type: '카리스마와 책임감 있는 보호형 배우자', traits: '어려운 상황에서 중심을 잡아주고 결단력 있게 가정을 이끌어 주는 든든한 사람' },
      '정관': { type: '반듯하고 신뢰감 높은 원칙형 배우자', traits: '예의와 책임감이 바르고 사회적 평판이 좋아 함께할수록 존중감이 깊어지는 사람' },
      '편인': { type: '속이 깊고 지적인 영혼의 단짝형 배우자', traits: '깊은 대화가 통하고 서로의 내면과 혼자만의 휴식 시간을 존중해 주는 사려 깊은 사람' },
      '정인': { type: '포용력 있고 따뜻한 지지형 배우자', traits: '정서적 안정감을 주고 힘든 날 편이 되어주며 따뜻한 가정을 만드는 배려 깊은 사람' }
    };
    const spouseProfile = spouseProfileMap[dayBrGod] || spouseProfileMap['정재'];

    // 결혼 적기 스타일
    let marriageTimingStyle;
    if (spousePct < 10 || analysis.interactions.branchClashes.some(c => c.pair.includes('일주') || c.pair.includes('본인'))) {
      marriageTimingStyle = '신중 선택 · 만혼(30대 초중반 이후) 유리형';
    } else if (spousePct >= 24 && dayBrIsFav) {
      marriageTimingStyle = '인연 활성 · 적령기 자연 성사형';
    } else {
      marriageTimingStyle = '신뢰 축적 · 안정 균형형';
    }

    // 자녀 인연 & 양육 스타일
    let parentingStyle, childTalent;
    if (childPct >= 22) {
      parentingStyle = '활발한 소통 · 재능 발굴형 부모';
      childTalent = '표현력·활동성·자기 주장이 또렷한 재능형 자녀와 인연이 깊습니다.';
    } else if (childPct < 10) {
      parentingStyle = '독립 존중 · 소수정예 집중형 부모';
      childTalent = '차분하고 독립심이 강하며 자신의 세계를 스스로 개척하는 자녀와 잘 맞습니다.';
    } else {
      parentingStyle = '안정적 지지 · 신뢰 동반자형 부모';
      childTalent = '균형 잡힌 성품으로 학업·사회생활에서 꾸준히 신뢰를 쌓는 자녀와 인연이 좋습니다.';
    }

    // 향후 10년(baseYear ~ baseYear+9) 결혼/인연 & 자녀/경사 타이밍 점수 계산
    const timeline10y = [];
    for (let y = baseYear; y < baseYear + 10; y++) {
      const sObj = saju.seun.find(s => s.year === y);
      if (!sObj) continue;
      const pl = sObj.pillar;
      let mScore = 54, cScore = 54;
      const mTags = [], cTags = [];

      // 배우자성 유입
      if (spouseTargetGods.includes(pl.branchTenGod)) { mScore += 18; mTags.push('인연 기운 강세'); }
      if (spouseTargetGods.includes(pl.stemTenGod)) { mScore += 10; if (!mTags.length) mTags.push('만남 기회 증가'); }

      // 자녀성 유입
      if (childTargetGods.includes(pl.branchTenGod)) { cScore += 18; cTags.push('자녀·경사 기운 강세'); }
      if (childTargetGods.includes(pl.stemTenGod)) { cScore += 10; if (!cTags.length) cTags.push('자녀 인연 활성'); }

      // 홍란 / 천희성 (결혼·출산 경사)
      if (pl.branch.idx === hongranIdx) { mScore += 16; mTags.push('결혼·연애 길성(홍란)'); cScore += 6; }
      if (pl.branch.idx === cheonheeIdx) { mScore += 12; mTags.push('집안 경사(천희)'); cScore += 16; cTags.push('출산·경사 길성(천희)'); }

      // 일지(배우자궁) 합/충
      const interDay = R.extractInteractions([
        { key: 'day', label: '일주', stemIdx: p.day.stem.idx, branchIdx: p.day.branch.idx },
        { key: 'luck_y', label: `${y}년`, stemIdx: pl.stem.idx, branchIdx: pl.branch.idx }
      ]);
      if (interDay.branchSixCombines.some(x => x.involvesExternal) || interDay.branchTrines.some(x => x.involvesExternal)) {
        mScore += 16; mTags.push('배우자궁 합(결실)');
      }
      if (interDay.stemCombines.some(x => x.involvesExternal)) {
        mScore += 10; mTags.push('깊은 인연 결속');
      }
      if (interDay.branchClashes.some(x => x.involvesExternal)) {
        mScore -= 8; mTags.push('관계 변화·신중 조율');
      }

      // 시주(자녀궁) 합/충
      if (hourP) {
        const interHour = R.extractInteractions([
          { key: 'hour', label: '시주', stemIdx: hourP.stem.idx, branchIdx: hourP.branch.idx },
          { key: 'luck_y', label: `${y}년`, stemIdx: pl.stem.idx, branchIdx: pl.branch.idx }
        ]);
        if (interHour.branchSixCombines.some(x => x.involvesExternal) || interHour.branchTrines.some(x => x.involvesExternal)) {
          cScore += 15; cTags.push('자녀궁 합(기쁨)');
        }
      }

      // 용신 보너스
      if (fav.includes(pl.branch.elem)) { mScore += 8; cScore += 10; if (!cTags.length) cTags.push('안정·도움 운'); }

      timeline10y.push({
        year: y,
        manAge: sObj.manAge,
        hanja: pl.hanja,
        kor: pl.kor,
        marriageScore: clamp(Math.round(mScore), 30, 98),
        childrenScore: clamp(Math.round(cScore), 30, 98),
        mTags: mTags.length ? mTags : ['평온·준비기'],
        cTags: cTags.length ? cTags : ['안정·유지기']
      });
    }

    const bestMarriageYears = [...timeline10y].sort((a, b) => b.marriageScore - a.marriageScore).slice(0, 3);
    const bestChildrenYears = [...timeline10y].sort((a, b) => b.childrenScore - a.childrenScore).slice(0, 3);

    // 기본 결혼운/자녀운 지수
    const marriageBaseScore = clamp(Math.round(64 + (dayBrIsFav ? 14 : 0) + (spousePct >= 10 && spousePct <= 30 ? 10 : 3) - (analysis.interactions.branchClashes.some(c => c.pair.includes('일주') || c.pair.includes('본인')) ? 8 : 0)), 48, 95);
    const childrenBaseScore = clamp(Math.round(66 + (hourIsFav ? 14 : (hourP ? 4 : 6)) + (childPct >= 10 && childPct <= 32 ? 10 : 4)), 50, 95);

    const marriageAdvice = [
      `향후 10년 중 인연과 결혼 결실 에너지가 가장 높은 [${bestMarriageYears.map(x => x.year + '년').join(' · ')}]을 핵심 기점으로 삼아 만남·결혼 준비를 계획하면 흐름이 자연스럽게 맞물립니다.`,
      `당신에게 가장 잘 맞는 배우자는 '${spouseProfile.type}'입니다. 첫인상의 설렘보다 '${spouseProfile.traits}'인지 3가지 이상 확인하세요.`,
      `결혼은 다른 두 에너지가 하나의 생활을 만드는 과정입니다. 가계·휴식·양가 소통 원칙을 초반에 문서처럼 명확히 합의하면 평생 든든한 복으로 남습니다.`
    ];

    const childrenAdvice = [
      `향후 10년 중 자녀 경사·임신·자녀 성장 기쁨이 특히 돋보이는 해는 [${bestChildrenYears.map(x => x.year + '년').join(' · ')}]입니다.`,
      `당신의 강점 양육 스타일은 '${parentingStyle}'입니다. ${childTalent}`,
      `출산·육아 계획은 사주 타이밍보다 부부의 건강·경제적 여유·마음의 준비가 최우선이며, 자녀 교육비와 부부 노후 자금을 분리해 관리할수록 말년 자녀복이 크게 커집니다.`
    ];

    return {
      marriageBaseScore,
      childrenBaseScore,
      spouseProfile,
      marriageTimingStyle,
      parentingStyle,
      childTalent,
      hongranBranch: M.BRANCHES[hongranIdx].hanja + '(' + M.BRANCHES[hongranIdx].animal + '띠 해)',
      cheonheeBranch: M.BRANCHES[cheonheeIdx].hanja + '(' + M.BRANCHES[cheonheeIdx].animal + '띠 해)',
      hasHourPillar: Boolean(hourP),
      hourSummary: hourP ? `자녀궁(${hourP.hanja}) · ${hourIsFav ? '나를 돕는 든든한 기운' : '개성과 독립성이 뚜렷한 기운'}` : '출생 시각 미상 (사주 전체 자녀 기운 기준 분석)',
      timeline10y,
      bestMarriageYears,
      bestChildrenYears,
      marriageAdvice,
      childrenAdvice
    };
  }

  return {
    DECISION_CONFIG,
    HOUR_SLOTS,
    simulateDecisionTiming,
    buildMultiverse12Hours,
    analyzeGroupChemistry,
    buildDailyEnergyClock,
    buildDirectionCompass,
    buildBurnoutProtocol,
    buildWealthPortfolio,
    buildCommunicationCoach,
    matchSuccessArchetype,
    buildYearlyOKR,
    analyzeMarriageAndChildren
  };
});
