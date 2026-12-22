/**
 * Phase 1 Golden Test Suite: KASI 기준 천문역법 및 한국 만세력 경계값 검증
 */
const manse = require('../engine/manse');

let passed = 0;
let failed = 0;
const failures = [];

function assert(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${name}${detail ? ' — ' + detail : ''}`);
  } else {
    failed++;
    failures.push({ name, detail });
    console.error(`  [FAIL] ${name}${detail ? ' — ' + detail : ''}`);
  }
}

function minutesDiff(a, b) {
  const jdA = manse.gregorianToJD(a.year, a.month, a.day, a.hour, a.minute, a.second || 0);
  const jdB = manse.gregorianToJD(b.year, b.month, b.day, b.hour, b.minute, b.second || 0);
  return (jdA - jdB) * 1440;
}

console.log('\n=== 1. KASI 공식 입춘(立春) 절입시각 정밀도 검증 (±1분 이내) ===');
const kasiLichun = [
  { year: 1955, month: 2, day: 4, hour: 22, minute: 48, note: 'UTC+8:30 표준시' },
  { year: 1988, month: 2, day: 4, hour: 23, minute: 43, note: 'UTC+9:00' },
  { year: 1990, month: 2, day: 4, hour: 11, minute: 14, note: 'UTC+9:00' },
  { year: 2000, month: 2, day: 4, hour: 21, minute: 40, note: 'UTC+9:00' },
  { year: 2024, month: 2, day: 4, hour: 17, minute: 27, note: 'UTC+9:00' },
  { year: 2025, month: 2, day: 3, hour: 23, minute: 10, note: 'UTC+9:00' },
  { year: 2026, month: 2, day: 4, hour: 5,  minute: 2,  note: 'UTC+9:00' }
];
for (const ref of kasiLichun) {
  const terms = manse.getYearSolarTerms(ref.year);
  const lc = terms.find(t => t.lon === 315);
  const diffMin = minutesDiff(lc.kst, ref);
  const calcStr = `${lc.kst.year}-${String(lc.kst.month).padStart(2,'0')}-${String(lc.kst.day).padStart(2,'0')} ${String(lc.kst.hour).padStart(2,'0')}:${String(lc.kst.minute).padStart(2,'0')}:${String(lc.kst.second).padStart(2,'0')}`;
  const refStr = `${ref.year}-${String(ref.month).padStart(2,'0')}-${String(ref.day).padStart(2,'0')} ${String(ref.hour).padStart(2,'0')}:${String(ref.minute).padStart(2,'0')}`;
  assert(
    `${ref.year}년 입춘 (${ref.note})`,
    Math.abs(diffMin) <= 1.2,
    `계산=${calcStr}, KASI=${refStr}, 오차=${diffMin.toFixed(2)}분`
  );
}

console.log('\n=== 2. KASI 공식 음력 윤달(無中氣置閏) 및 음양력 상호 변환 검증 ===');
const kasiLeaps = [
  { lYear: 1987, lMonth: 6, start: [1987, 7, 26], end: [1987, 8, 23] },
  { lYear: 1995, lMonth: 8, start: [1995, 9, 25], end: [1995, 10, 23] },
  { lYear: 2001, lMonth: 4, start: [2001, 5, 23], end: [2001, 6, 20] },
  { lYear: 2020, lMonth: 4, start: [2020, 5, 23], end: [2020, 6, 20] },
  { lYear: 2023, lMonth: 2, start: [2023, 3, 22], end: [2023, 4, 19] },
  { lYear: 2025, lMonth: 6, start: [2025, 7, 25], end: [2025, 8, 22] }
];
for (const lp of kasiLeaps) {
  const s1 = manse.lunarToSolar(lp.lYear, lp.lMonth, 1, true);
  const lBack = manse.solarToLunar(lp.start[0], lp.start[1], lp.start[2]);
  const months = manse.getLunarYearMonths(lp.lYear);
  const leapObj = months.find(m => m.isLeap);
  const sEnd = manse.lunarToSolar(lp.lYear, lp.lMonth, leapObj.length, true);
  const ok =
    s1.year === lp.start[0] && s1.month === lp.start[1] && s1.day === lp.start[2] &&
    sEnd.year === lp.end[0] && sEnd.month === lp.end[1] && sEnd.day === lp.end[2] &&
    lBack.year === lp.lYear && lBack.month === lp.lMonth && lBack.day === 1 && lBack.isLeap === true;
  assert(
    `${lp.lYear}년 윤${lp.lMonth}월 양력 범위 일치`,
    ok,
    `계산=${s1.year}-${s1.month}-${s1.day}~${sEnd.year}-${sEnd.month}-${sEnd.day}, KASI=${lp.start.join('-')}~${lp.end.join('-')}`
  );
}

// 1900~2050 전 연도 샘플 양력<->음력 왕복 일치 검증 (302건)
let roundTripErrors = 0;
for (let y = 1900; y <= 2050; y++) {
  for (const [m, d] of [[2, 15], [8, 20]]) {
    const lun = manse.solarToLunar(y, m, d);
    const sol = manse.lunarToSolar(lun.year, lun.month, lun.day, lun.isLeap);
    if (sol.year !== y || sol.month !== m || sol.day !== d) roundTripErrors++;
  }
}
assert('1900~2050년 302건 양력↔음력 왕복 무결성', roundTripErrors === 0, `오류=${roundTripErrors}건`);

console.log('\n=== 3. 입춘 절입 직전 vs 직후 경계값 검증 ===');
{
  const before = manse.calculateSaju({ year: 2024, month: 2, day: 4, hour: 17, minute: 25, gender: 'M', timeCorrection: 'standard_dst' });
  const after  = manse.calculateSaju({ year: 2024, month: 2, day: 4, hour: 17, minute: 29, gender: 'M', timeCorrection: 'standard_dst' });
  assert('2024 입춘 2분 전 (17:25) = 癸卯년 乙丑월', before.pillars.year.hanja === '癸卯' && before.pillars.month.hanja === '乙丑', before.eightChars.hanja);
  assert('2024 입춘 2분 후 (17:29) = 甲辰년 丙寅월', after.pillars.year.hanja === '甲辰' && after.pillars.month.hanja === '丙寅', after.eightChars.hanja);
}
{
  const before = manse.calculateSaju({ year: 2025, month: 2, day: 3, hour: 23, minute: 8, gender: 'F', timeCorrection: 'standard_dst' });
  const after  = manse.calculateSaju({ year: 2025, month: 2, day: 3, hour: 23, minute: 12, gender: 'F', timeCorrection: 'standard_dst' });
  assert('2025 입춘 2분 전 (2/3 23:08) = 甲辰년 丁丑월', before.pillars.year.hanja === '甲辰' && before.pillars.month.hanja === '丁丑', before.eightChars.hanja);
  assert('2025 입춘 2분 후 (2/3 23:12) = 乙巳년 戊寅월', after.pillars.year.hanja === '乙巳' && after.pillars.month.hanja === '戊寅', after.eightChars.hanja);
}
{
  const before = manse.calculateSaju({ year: 2026, month: 2, day: 4, hour: 5, minute: 0, gender: 'M', timeCorrection: 'standard_dst' });
  const after  = manse.calculateSaju({ year: 2026, month: 2, day: 4, hour: 5, minute: 4, gender: 'M', timeCorrection: 'standard_dst' });
  assert('2026 입춘 2분 전 (05:00) = 乙巳년 己丑월', before.pillars.year.hanja === '乙巳' && before.pillars.month.hanja === '己丑', before.eightChars.hanja);
  assert('2026 입춘 2분 후 (05:04) = 丙午년 庚寅월', after.pillars.year.hanja === '丙午' && after.pillars.month.hanja === '庚寅', after.eightChars.hanja);
}

console.log('\n=== 4. 한국 역사적 표준시(1954~1961 UTC+8:30) 및 서머타임(1988) 검증 ===');
{
  // 1955 입춘 = 2월 4일 22:48 (UTC+8:30 기준)
  const b55 = manse.calculateSaju({ year: 1955, month: 2, day: 4, hour: 22, minute: 45, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude' });
  const a55 = manse.calculateSaju({ year: 1955, month: 2, day: 4, hour: 22, minute: 51, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude' });
  assert('1955년 표준시 UTC+8:30 인식 및 이중감산 방지 (보정 ≈ -2.1분)', b55.timeMeta.baseOffsetMinutes === 510 && Math.abs(b55.timeMeta.totalCorrectionMinutes + 2.1) < 0.2, `보정=${b55.timeMeta.totalCorrectionMinutes}분`);
  assert('1955 입춘 직전(22:45 UTC+8:30) = 甲午년 丁丑월', b55.pillars.year.hanja === '甲午' && b55.pillars.month.hanja === '丁丑', b55.eightChars.hanja);
  assert('1955 입춘 직후(22:51 UTC+8:30) = 乙未년 戊寅월', a55.pillars.year.hanja === '乙未' && a55.pillars.month.hanja === '戊寅', a55.eightChars.hanja);
}
{
  // 1955-06-15 00:30 서울: UTC+8:30 + DST(+1h) = UTC+9:30 -> 서울 경도 보정 시 약 -62.1분 -> 1955-06-14 23:28
  const dst55 = manse.calculateSaju({ year: 1955, month: 6, day: 15, hour: 0, minute: 30, gender: 'F', cityOrLon: 'seoul', timeCorrection: 'longitude' });
  assert('1955년 서머타임 + UTC+8:30 동시 적용 보정 (≈ -62.1분)', dst55.timeMeta.isDST === true && dst55.timeMeta.adjustedSolarTime.day === 14 && dst55.timeMeta.adjustedSolarTime.hour === 23, `보정시각=${dst55.timeMeta.adjustedSolarTime.day}일 ${dst55.timeMeta.adjustedSolarTime.hour}:${dst55.timeMeta.adjustedSolarTime.minute}`);
}
{
  // 1988-07-15 00:15 서울 (서머타임 -60분 + 서울경도 -32.1분 = -92.1분 -> 7월 14일 22:43 亥時)
  const dst88 = manse.calculateSaju({ year: 1988, month: 7, day: 15, hour: 0, minute: 15, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude' });
  const dst88Std = manse.calculateSaju({ year: 1988, month: 7, day: 15, hour: 0, minute: 15, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'standard_dst' });
  assert('1988년 서머타임(7/15 00:15 서울 경도보정) -> 7/14 22:43 亥時', dst88.timeMeta.isDST && dst88.timeMeta.adjustedSolarTime.day === 14 && dst88.pillars.hour.branch.hanja === '亥', `보정=${dst88.timeMeta.totalCorrectionMinutes}분, 시주=${dst88.pillars.hour.hanja}`);
  assert('1988년 서머타임(7/15 00:15 표준시+DST) -> 7/14 23:15 子時', dst88Std.timeMeta.isDST && dst88Std.timeMeta.adjustedSolarTime.hour === 23 && dst88Std.pillars.hour.branch.hanja === '子', `시주=${dst88Std.pillars.hour.hanja}`);
}

console.log('\n=== 5. 자시 경계(서울 23:25 vs 23:35) 및 야자시/조자시 검증 ===');
{
  const s2325 = manse.calculateSaju({ year: 2024, month: 5, day: 1, hour: 23, minute: 25, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude', jasiMode: 'jojasi' });
  const s2335Jo = manse.calculateSaju({ year: 2024, month: 5, day: 1, hour: 23, minute: 35, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude', jasiMode: 'jojasi' });
  const s2335Ya = manse.calculateSaju({ year: 2024, month: 5, day: 1, hour: 23, minute: 35, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude', jasiMode: 'yajasi' });
  const sMay1 = manse.calculateSaju({ year: 2024, month: 5, day: 1, hour: 12, minute: 0, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude' });
  const sMay2 = manse.calculateSaju({ year: 2024, month: 5, day: 2, hour: 12, minute: 0, gender: 'M', cityOrLon: 'seoul', timeCorrection: 'longitude' });

  assert('서울 23:25 -> 경도보정 22:53 = 당일 일주 + 亥時', s2325.pillars.day.hanja === sMay1.pillars.day.hanja && s2325.pillars.hour.branch.hanja === '亥', `${s2325.eightChars.hanja}`);
  assert('서울 23:35 (조자시/익일) -> 23:03 = 익일 일주 + 익일 子時', s2335Jo.pillars.day.hanja === sMay2.pillars.day.hanja && s2335Jo.pillars.hour.branch.hanja === '子', `${s2335Jo.eightChars.hanja}`);
  assert('서울 23:35 (야자시/당일) -> 23:03 = 당일 일주 + 당일 子時', s2335Ya.pillars.day.hanja === sMay1.pillars.day.hanja && s2335Ya.pillars.hour.branch.hanja === '子' && s2335Ya.timeMeta.isYajasiSlot, `${s2335Ya.eightChars.hanja}`);
}

console.log('\n=== 6. 일주(日柱) 기준일 & 대운 순역/경계값 & 예외 방어 검증 ===');
{
  const d1900 = manse.calculateSaju({ year: 1900, month: 1, day: 1, hour: 12, minute: 0, gender: 'M', timeCorrection: 'none' });
  const d2000 = manse.calculateSaju({ year: 2000, month: 1, day: 1, hour: 12, minute: 0, gender: 'M', timeCorrection: 'none' });
  const d2024 = manse.calculateSaju({ year: 2024, month: 2, day: 4, hour: 12, minute: 0, gender: 'M', timeCorrection: 'none' });
  assert('1900-01-01 일주 = 甲戌', d1900.pillars.day.hanja === '甲戌', d1900.pillars.day.hanja);
  assert('2000-01-01 일주 = 戊午', d2000.pillars.day.hanja === '戊午', d2000.pillars.day.hanja);
  assert('2024-02-04 일주 = 戊戌', d2024.pillars.day.hanja === '戊戌', d2024.pillars.day.hanja);
}
{
  // 2024-02-04 18:00 (甲辰년 양년, 입춘 33분 직후):
  // 양남 순행 -> 다음 절기 경칩까지 약 30일 -> 대운수 10, 첫 대운 丁卯
  // 양녀 역행 -> 이전 절기 입춘까지 0.02일 -> 대운수 1, 첫 대운 乙丑
  const ym = manse.calculateSaju({ year: 2024, month: 2, day: 4, hour: 18, minute: 0, gender: 'M', timeCorrection: 'standard_dst' });
  const yf = manse.calculateSaju({ year: 2024, month: 2, day: 4, hour: 18, minute: 0, gender: 'F', timeCorrection: 'standard_dst' });
  // 2025-02-04 12:00 (乙巳년 음년, 입춘 직후):
  // 음남 역행 -> 대운수 1, 첫 대운 丁丑 / 음녀 순행 -> 대운수 10, 첫 대운 己卯
  const nm = manse.calculateSaju({ year: 2025, month: 2, day: 4, hour: 12, minute: 0, gender: 'M', timeCorrection: 'standard_dst' });
  const nf = manse.calculateSaju({ year: 2025, month: 2, day: 4, hour: 12, minute: 0, gender: 'F', timeCorrection: 'standard_dst' });
  assert('양남 순행 대운수=10, 첫대운=丁卯', ym.daeun.direction === '순행' && ym.daeun.daeunNumber === 10 && ym.daeun.list[0].pillar.hanja === '丁卯', `${ym.daeun.direction} ${ym.daeun.daeunNumber}세 ${ym.daeun.list[0].pillar.hanja}`);
  assert('양녀 역행 대운수=1, 첫대운=乙丑', yf.daeun.direction === '역행' && yf.daeun.daeunNumber === 1 && yf.daeun.list[0].pillar.hanja === '乙丑', `${yf.daeun.direction} ${yf.daeun.daeunNumber}세 ${yf.daeun.list[0].pillar.hanja}`);
  assert('음남 역행 대운수=1, 첫대운=丁丑', nm.daeun.direction === '역행' && nm.daeun.daeunNumber === 1 && nm.daeun.list[0].pillar.hanja === '丁丑', `${nm.daeun.direction} ${nm.daeun.daeunNumber}세 ${nm.daeun.list[0].pillar.hanja}`);
  assert('음녀 순행 대운수=10, 첫대운=己卯', nf.daeun.direction === '순행' && nf.daeun.daeunNumber === 10 && nf.daeun.list[0].pillar.hanja === '己卯', `${nf.daeun.direction} ${nf.daeun.daeunNumber}세 ${nf.daeun.list[0].pillar.hanja}`);
}
{
  // 윤년 2/29, 시간모름, 잘못된 날짜/윤달 방어
  const leap29 = manse.calculateSaju({ year: 2024, month: 2, day: 29, timeUnknown: true, gender: 'F' });
  assert('윤년 2024-02-29 + 시간모름 정상 산출 (시주=null)', leap29.pillars.hour === null && leap29.pillars.day.hanja === '癸亥', leap29.eightChars.hanja);

  let err1 = false, err2 = false;
  try { manse.calculateSaju({ year: 2023, month: 2, day: 29, gender: 'M' }); } catch (e) { err1 = true; }
  try { manse.calculateSaju({ calendarType: 'lunar', year: 2024, month: 4, day: 1, isLeapMonth: true, gender: 'M' }); } catch (e) { err2 = true; }
  assert('비윤년 2023-02-29 오류 방어', err1);
  assert('존재하지 않는 윤달(2024년 윤4월) 오류 방어', err2);
}

console.log(`\n========================================`);
console.log(`Phase 1 Golden Test 결과: PASS ${passed} / FAIL ${failed}`);
console.log(`========================================`);
if (failed > 0) {
  console.error('실패 목록:', failures);
  process.exit(1);
}
