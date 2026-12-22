/**
 * Verification Suite for 5 Interactive Extras Features (extras.js)
 */
const manse = require('../engine/manse');
const myeongri = require('../engine/myeongri');
const extras = require('../engine/extras');

let passed = 0, failed = 0;
function assert(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  [PASS] ${name}${detail ? ' — ' + detail : ''}`); }
  else { failed++; console.error(`  [FAIL] ${name}${detail ? ' — ' + detail : ''}`); }
}

const sajuA = manse.calculateSaju({ year: 1992, month: 10, day: 15, hour: 14, minute: 20, gender: 'M' });
const anA = myeongri.analyzeSaju(sajuA);
const sajuB = manse.calculateSaju({ year: 1994, month: 5, day: 12, hour: 10, minute: 0, gender: 'F' });
const anB = myeongri.analyzeSaju(sajuB);

console.log('\n=== 5가지 확장 기능 엔진 검증 ===');
for (const rel of ['lover', 'business', 'family']) {
  const c = extras.calculateCompatibility(sajuA, anA, sajuB, anB, rel);
  assert(
    `1) 궁합 계산기 (${rel})`,
    c.totalScore >= 35 && c.totalScore <= 98 && c.advice.length === 3 && c.strengths.length === 2,
    `${c.totalScore}점 (${c.grade})`
  );
}

const plan = extras.buildYearlyPlanner(sajuA, anA, 2026);
assert(
  '2) 올해 12개월 플래너 & 체크리스트',
  plan.months.length === 12 && plan.best3.length === 3 && plan.careful2.length === 2 && plan.checklist.length === 5,
  `BEST3=${plan.best3.map(m => m.monthNum + '월').join(',')} / 체크리스트 ${plan.checklist.length}건`
);

const daily = extras.buildDailyAndAuspicious(sajuA, anA, 2026, 12, 22);
assert(
  '3) 오늘의 맞춤 일진 & 향후 14일 길일 TOP 3',
  daily.selected.score >= 25 && daily.selected.score <= 98 && daily.bestDays.length === 3 && daily.next14.length === 14,
  `오늘=${daily.selected.score}점(${daily.selected.pillar.hanja}) · 길일1위=${daily.bestDays[0].dateStr}(${daily.bestDays[0].score}점)`
);

const ch = extras.buildCharacterCard(sajuA, anA);
assert(
  '4) 사주 캐릭터 & 6대 능력치 카드',
  ch.code.length === 4 && ch.stats.length === 6 && ch.shareText.includes(ch.code),
  `${ch.code} · ${ch.archetype}`
);

const lc = extras.buildLifeCurve(sajuA, anA);
assert(
  '5) 인생 100년 운세 곡선 & 황금기 로드맵',
  lc.points.length === 10 && lc.goldenTop2.length === 2 && lc.roadmap.length === 3,
  `황금기=${lc.goldenTop2.map(g => g.startAge + '세').join(',')}`
);

console.log(`\n========================================`);
console.log(`Extras 5-Feature Test 결과: PASS ${passed} / FAIL ${failed}`);
console.log(`========================================`);
if (failed > 0) process.exit(1);
