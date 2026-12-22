/**
 * Phase 2 Verification Suite: 명리 해석 엔진 정합성 · 고전 격국 · 무모순성 · 성능 검증
 */
const manse = require('../engine/manse');
const myeongri = require('../engine/myeongri');

let passed = 0, failed = 0;
function assert(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${name}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('\n=== 1. 《궁통보감》 조후 10일간 × 12월지 (120조합) 완비 검증 ===');
let johuCount = 0;
for (let s = 0; s < 10; s++) {
  for (let b = 0; b < 12; b++) {
    const entry = myeongri.JOHU_TABLE[s]?.[b];
    if (entry && entry.length === 4 && myeongri.ELEMS.includes(entry[2])) johuCount++;
  }
}
assert('궁통보감 120조합 매트릭스 완비', johuCount === 120, `${johuCount}/120`);

console.log('\n=== 2. 대표 명조 12건 해석 무모순성 · 근거 태깅 · 성능(<50ms) 검증 ===');
const testCases = [
  { label: '1988 서머타임 남', year: 1988, month: 7, day: 15, hour: 14, minute: 30, gender: 'M' },
  { label: '1955 UTC+8:30 여', year: 1955, month: 2, day: 10, hour: 9, minute: 15, gender: 'F' },
  { label: '1990 한겨울 남', year: 1990, month: 12, day: 25, hour: 23, minute: 40, gender: 'M' },
  { label: '2000 한여름 여', year: 2000, month: 7, day: 5, hour: 13, minute: 0, gender: 'F' },
  { label: '2024 입춘 직후 남', year: 2024, month: 2, day: 4, hour: 18, minute: 0, gender: 'M' },
  { label: '2023 윤2월 음력 여', calendarType: 'lunar', year: 2023, month: 2, day: 10, isLeapMonth: true, hour: 6, minute: 30, gender: 'F' },
  { label: '시간모름 삼주 남', year: 1995, month: 5, day: 20, timeUnknown: true, gender: 'M' },
  { label: '1976 봄철 남', year: 1976, month: 3, day: 15, hour: 7, minute: 45, gender: 'M' },
  { label: '1982 가을철 여', year: 1982, month: 9, day: 28, hour: 19, minute: 20, gender: 'F' },
  { label: '2010 겨울철 남', year: 2010, month: 1, day: 18, hour: 3, minute: 10, gender: 'M' },
  { label: '1965 여름철 여', year: 1965, month: 6, day: 12, hour: 11, minute: 50, gender: 'F' },
  { label: '1998 봄철 여', year: 1998, month: 4, day: 8, hour: 16, minute: 5, gender: 'F' }
];

let maxMs = 0;
for (const tc of testCases) {
  const t0 = performance.now();
  const saju = manse.calculateSaju(tc);
  const an = myeongri.analyzeSaju(saju);
  const wolun = manse.getWolun(2026, saju.pillars.day.stem.idx);
  const luck = myeongri.analyzeLuckInteraction(saju, an, saju.daeun.list[2], saju.seun[20] || saju.seun[0], wolun[0]);
  const elapsed = performance.now() - t0;
  if (elapsed > maxMs) maxMs = elapsed;

  // 1) 오행 백분율 합계 = 100 ± 0.5%
  const sumPct = Object.values(an.power.percent).reduce((a, b) => a + b, 0);
  // 2) 모든 8개 리포트 챕터(결혼·자녀 포함)에 해설 + 근거 + 구체적 조언 3가지 존재
  const allHaveBasis = an.report.length === 8 && an.report.every(sec =>
    sec.items.length > 0 &&
    sec.items.every(it => it.basis && it.basis.length > 3) &&
    Array.isArray(sec.advice) && sec.advice.length === 3 &&
    sec.advice.every(a => typeof a === 'string' && a.length >= 15)
  );
  // 3) 무모순성 검사: 용신과 기신이 교집합 0개이며, 6번 건강/보완 섹션이 primaryElem(쉬운 표현)을 명시
  const disjointFavUnfav = an.yongsin.favorableElems.every(e => !an.yongsin.unfavorableElems.includes(e));
  const healthText = an.report.find(r => r.id === 'health').items.map(i => i.text).join(' ');
  const mentionsYongsin = healthText.includes(myeongri.ELEM_PLAIN[an.yongsin.primaryElem]);
  // 4) 동적 운세 분석 및 실행 팁 정상 반환
  const luckOk = Boolean(luck.grade && luck.guidance && luck.summaries.length > 0 && Array.isArray(luck.actionTips) && luck.actionTips.length >= 2);

  const ok = Math.abs(sumPct - 100) < 0.6 && allHaveBasis && disjointFavUnfav && mentionsYongsin && luckOk;
  assert(
    `${tc.label} (${saju.eightChars.hanja})`,
    ok,
    `${an.power.strengthLevel}(${an.power.allyPercent}%) · ${an.gyeokguk.shortName} · 용신:${an.yongsin.primaryElem} · 조후:${an.yongsin.johu.primaryStem}(${an.yongsin.johu.element}) · ${elapsed.toFixed(1)}ms`
  );
}

assert('최대 연산 응답시간 < 50ms', maxMs < 50, `max=${maxMs.toFixed(2)}ms`);

console.log(`\n========================================`);
console.log(`Phase 2 Myeongri Test 결과: PASS ${passed} / FAIL ${failed}`);
console.log(`========================================`);
if (failed > 0) process.exit(1);
