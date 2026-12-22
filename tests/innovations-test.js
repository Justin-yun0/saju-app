/**
 * Automated Verification Suite for 10 Innovative Saju Features (innovations.js)
 */
const manse = require('../engine/manse');
const myeongri = require('../engine/myeongri');
const innov = require('../engine/innovations');

let passed = 0, failed = 0;
function assert(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  [PASS] ${name}${detail ? ' — ' + detail : ''}`); }
  else { failed++; console.error(`  [FAIL] ${name}${detail ? ' — ' + detail : ''}`); }
}

const s1 = manse.calculateSaju({ year: 1992, month: 10, day: 15, hour: 14, minute: 20, gender: 'M' });
const a1 = myeongri.analyzeSaju(s1);
const s2 = manse.calculateSaju({ year: 1994, month: 5, day: 12, hour: 10, minute: 0, gender: 'F' });
const a2 = myeongri.analyzeSaju(s2);
const s3 = manse.calculateSaju({ year: 1988, month: 7, day: 15, hour: 0, minute: 15, gender: 'M' });
const a3 = myeongri.analyzeSaju(s3);

console.log('\n=== 10가지 혁신 기능 엔진 전수 검증 ===');

// 1) Decision Timing Simulator
const sim12 = innov.simulateDecisionTiming(s1, a1, 'job', '12m', 2026);
const sim5y = innov.simulateDecisionTiming(s1, a1, 'contract', '5y', 2026);
assert('1) 중요 결정 타이밍 시뮬레이터 (12개월 & 5년)', sim12.slots.length === 12 && sim12.best3.length === 3 && sim5y.slots.length === 5, `이직 BEST=${sim12.best3[0].label}(${sim12.best3[0].score}점), 계약 5년 BEST=${sim5y.best3[0].label}`);

// 2) Multiverse 12 Hours
const mv = innov.buildMultiverse12Hours(s1);
assert('2) 멀티버스 12시진 비교기', mv.list.length === 12 && mv.list.filter(x => x.isCurrent).length === 1, `12시진 정상 계산, 현재시진=${mv.list.find(x => x.isCurrent).label}`);

// 3) Multi-person Group Matrix
const grp = innov.analyzeGroupChemistry([
  { name: '민수', saju: s1, analysis: a1 },
  { name: '지연', saju: s2, analysis: a2 },
  { name: '현우', saju: s3, analysis: a3 }
], 'team');
assert('3) 다인 팀·가족 케미 매트릭스 (3인)', grp.matrix.length === 3 && grp.rules.length === 3 && grp.avgTeamScore >= 35, `평균=${grp.avgTeamScore}점, 허브=${grp.glueMember.name}`);

// 4) 24h Daily Energy Clock
const clk = innov.buildDailyEnergyClock(s1, a1);
assert('4) 24시간 황금 생체·집중 시간표', clk.blocks.length === 12 && clk.topFocus.length === 2, `골든타임=${clk.topFocus.map(b => b.range).join(', ')}`);

// 5) Direction & Desk Compass
const cmp = innov.buildDirectionCompass(s1, a1);
assert('5) 길방위 & 공간 인테리어 나침반 (8방위)', cmp.compass8.length === 8 && cmp.tips.length === 3, `핵심방위=${cmp.pInfo.dir}`);

// 6) Burnout Trigger & Recovery Protocol
const brn = innov.buildBurnoutProtocol(s1, a1);
assert('6) 스트레스·번아웃 조기 경보 & 리셋 처방', brn.risk >= 25 && brn.earlySigns.length === 3 && brn.reset10m.length > 10, `${brn.patternType} (${brn.risk}점)`);

// 7) Saju Asset Allocation Lab
const wp = innov.buildWealthPortfolio(s1, a1);
const sumAlloc = wp.alloc.reduce((acc, x) => acc + x.pct, 0);
assert('7) 사주 맞춤 재테크·자산배분 시뮬레이터 (합계 100%)', sumAlloc === 100 && wp.actions.length === 3, `${wp.styleName} (합=${sumAlloc}%)`);

// 8) Conflict & Negotiation Coach
const cm = innov.buildCommunicationCoach(s1, a1, 'salary');
assert('8) 갈등 해결 & 협상 실전 화법 코치', cm.scripts.length === 2 && cm.minus.length > 5, `${cm.title}`);

// 9) Success Archetype Benchmark
const arch = innov.matchSuccessArchetype(s1, a1);
assert('9) 성공 아키타입 매칭 & 분기점 벤치마크', arch.primary.matchPct >= 52 && arch.all.length === 6, `1위=${arch.primary.name}(${arch.primary.matchPct}%)`);

// 10) 1-Year Quarterly OKR Builder
const okr = innov.buildYearlyOKR(s1, a1, 2026);
assert('10) 분기별(Q1~Q4) 1년 OKR 자동 설계기', okr.quarters.length === 4 && okr.markdown.includes('# 2026년'), `4분기 OKR & 마크다운 생성 완료`);

// 11) Marriage & Children Deep Analysis (male, female, timeUnknown)
const fmM = innov.analyzeMarriageAndChildren(s1, a1, 2026);
const fmF = innov.analyzeMarriageAndChildren(s2, a2, 2026);
const sUnk = manse.calculateSaju({ year: 1995, month: 5, day: 20, timeUnknown: true, gender: 'F' });
const aUnk = myeongri.analyzeSaju(sUnk);
const fmUnk = innov.analyzeMarriageAndChildren(sUnk, aUnk, 2026);
assert('11) 결혼·자녀운 심층 분석 (남/여/시각미상 10년 타이밍)',
  fmM.timeline10y.length === 10 && fmM.bestMarriageYears.length === 3 && fmM.bestChildrenYears.length === 3 &&
  fmF.marriageAdvice.length === 3 && fmF.childrenAdvice.length === 3 && fmUnk.hasHourPillar === false,
  `남 결혼TOP=${fmM.bestMarriageYears[0].year}년/자녀TOP=${fmM.bestChildrenYears[0].year}년, 여 결혼TOP=${fmF.bestMarriageYears[0].year}년`);

console.log(`\n========================================`);
console.log(`Innovations 10-Feature Test 결과: PASS ${passed} / FAIL ${failed}`);
console.log(`========================================`);
if (failed > 0) process.exit(1);
