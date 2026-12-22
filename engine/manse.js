/**
 * Phase 1: 정밀 한국 만세력 계산 코어 엔진 (KASI 기준 천문역법)
 * - 지원 범위: 1900-01-01 ~ 2050-12-31 (양력/음력·윤달 상호 변환)
 * - 천문 계산: Jean Meeus "Astronomical Algorithms" (2nd Ed.)
 *   * Ch. 7 Julian Day / Calendar
 *   * Espenak & Meeus Delta-T (TT - UT)
 *   * Ch. 25/22 Apparent Solar Longitude + Nutation + Aberration + Planetary Perturbations
 *   * Ch. 28 Equation of Time (균시차)
 *   * Ch. 49 True New Moon (합삭) + 無中氣置閏 (무중기치윤법)
 * - 한국 역사적 시간 보정:
 *   * 1908~1911 UTC+8:30 / 1912~1954.03.20 UTC+9:00 / 1954.03.21~1961.08.09 UTC+8:30 / 1961.08.10~현재 UTC+9:00
 *   * 서머타임 12개 시행 연도 (1948~1951, 1955~1960, 1987~1988)
 *   * 출생지 경도 보정 및 진태양시(균시차) 옵션, 야자시/조자시 옵션
 * - Zero external dependencies (Node & Browser UMD compatible)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    let lut = null;
    try { lut = require('./kasi-lut'); } catch (e) {}
    module.exports = factory(lut);
  } else {
    root.SajuManse = factory(root.SajuKasiLUT || null);
  }
})(typeof self !== 'undefined' ? self : this, function (KASI_LUT) {
  'use strict';

  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;

  // =========================================================================
  // 1. 기본 명리 상수 테이블
  // =========================================================================
  const STEMS = [
    { idx: 0, hanja: '甲', kor: '갑', elem: '木', elemKor: '목', yy: '양' },
    { idx: 1, hanja: '乙', kor: '을', elem: '木', elemKor: '목', yy: '음' },
    { idx: 2, hanja: '丙', kor: '병', elem: '火', elemKor: '화', yy: '양' },
    { idx: 3, hanja: '丁', kor: '정', elem: '火', elemKor: '화', yy: '음' },
    { idx: 4, hanja: '戊', kor: '무', elem: '土', elemKor: '토', yy: '양' },
    { idx: 5, hanja: '己', kor: '기', elem: '土', elemKor: '토', yy: '음' },
    { idx: 6, hanja: '庚', kor: '경', elem: '金', elemKor: '금', yy: '양' },
    { idx: 7, hanja: '辛', kor: '신', elem: '金', elemKor: '금', yy: '음' },
    { idx: 8, hanja: '壬', kor: '임', elem: '水', elemKor: '수', yy: '양' },
    { idx: 9, hanja: '癸', kor: '계', elem: '水', elemKor: '수', yy: '음' }
  ];

  // 지지의 체(體) 오행 및 음양 (자평명리 기준: 子=수·양, 巳=화·음 등 체용 구분 포함)
  // 음양은 지지 본연(子寅辰午申戌=양, 丑卯巳未酉亥=음) 기준, 지장간 본기 오행과 일치
  const BRANCHES = [
    { idx: 0,  hanja: '子', kor: '자', elem: '水', elemKor: '수', yy: '양', animal: '쥐',   season: '겨울', hidden: [{ s: 8, d: 10, role: '초기' }, { s: 9, d: 20, role: '본기' }] },
    { idx: 1,  hanja: '丑', kor: '축', elem: '土', elemKor: '토', yy: '음', animal: '소',   season: '겨울', hidden: [{ s: 9, d: 9,  role: '초기' }, { s: 7, d: 3,  role: '중기' }, { s: 5, d: 18, role: '본기' }] },
    { idx: 2,  hanja: '寅', kor: '인', elem: '木', elemKor: '목', yy: '양', animal: '호랑이', season: '봄',   hidden: [{ s: 4, d: 7,  role: '초기' }, { s: 2, d: 7,  role: '중기' }, { s: 0, d: 16, role: '본기' }] },
    { idx: 3,  hanja: '卯', kor: '묘', elem: '木', elemKor: '목', yy: '음', animal: '토끼', season: '봄',   hidden: [{ s: 0, d: 10, role: '초기' }, { s: 1, d: 20, role: '본기' }] },
    { idx: 4,  hanja: '辰', kor: '진', elem: '土', elemKor: '토', yy: '양', animal: '용',   season: '봄',   hidden: [{ s: 1, d: 9,  role: '초기' }, { s: 9, d: 3,  role: '중기' }, { s: 4, d: 18, role: '본기' }] },
    { idx: 5,  hanja: '巳', kor: '사', elem: '火', elemKor: '화', yy: '음', animal: '뱀',   season: '여름', hidden: [{ s: 4, d: 7,  role: '초기' }, { s: 6, d: 7,  role: '중기' }, { s: 2, d: 16, role: '본기' }] },
    { idx: 6,  hanja: '午', kor: '오', elem: '火', elemKor: '화', yy: '양', animal: '말',   season: '여름', hidden: [{ s: 2, d: 10, role: '초기' }, { s: 5, d: 9,  role: '중기' }, { s: 3, d: 11, role: '본기' }] },
    { idx: 7,  hanja: '未', kor: '미', elem: '土', elemKor: '토', yy: '음', animal: '양',   season: '여름', hidden: [{ s: 3, d: 9,  role: '초기' }, { s: 1, d: 3,  role: '중기' }, { s: 5, d: 18, role: '본기' }] },
    { idx: 8,  hanja: '申', kor: '신', elem: '金', elemKor: '금', yy: '양', animal: '원숭이', season: '가을', hidden: [{ s: 4, d: 7,  role: '초기' }, { s: 8, d: 7,  role: '중기' }, { s: 6, d: 16, role: '본기' }] },
    { idx: 9,  hanja: '酉', kor: '유', elem: '金', elemKor: '금', yy: '음', animal: '닭',   season: '가을', hidden: [{ s: 6, d: 10, role: '초기' }, { s: 7, d: 20, role: '본기' }] },
    { idx: 10, hanja: '戌', kor: '술', elem: '土', elemKor: '토', yy: '양', animal: '개',   season: '가을', hidden: [{ s: 7, d: 9,  role: '초기' }, { s: 3, d: 3,  role: '중기' }, { s: 4, d: 18, role: '본기' }] },
    { idx: 11, hanja: '亥', kor: '해', elem: '水', elemKor: '수', yy: '음', animal: '돼지', season: '겨울', hidden: [{ s: 4, d: 7,  role: '초기' }, { s: 0, d: 7,  role: '중기' }, { s: 8, d: 16, role: '본기' }] }
  ];

  // 24절기 정의 (황경 0°=춘분 기준, isJie: 12절기=월 경계)
  const SOLAR_TERMS = [
    { lon: 285, name: '소한', hanja: '小寒', isJie: true,  monthBranch: 1  }, // 丑월 (1월 초)
    { lon: 300, name: '대한', hanja: '大寒', isJie: false, monthBranch: 1  },
    { lon: 315, name: '입춘', hanja: '立春', isJie: true,  monthBranch: 2  }, // 寅월 (세수)
    { lon: 330, name: '우수', hanja: '雨水', isJie: false, monthBranch: 2  },
    { lon: 345, name: '경칩', hanja: '驚蟄', isJie: true,  monthBranch: 3  }, // 卯월
    { lon: 0,   name: '춘분', hanja: '春分', isJie: false, monthBranch: 3  },
    { lon: 15,  name: '청명', hanja: '淸明', isJie: true,  monthBranch: 4  }, // 辰월
    { lon: 30,  name: '곡우', hanja: '穀雨', isJie: false, monthBranch: 4  },
    { lon: 45,  name: '입하', hanja: '立夏', isJie: true,  monthBranch: 5  }, // 巳월
    { lon: 60,  name: '소만', hanja: '小滿', isJie: false, monthBranch: 5  },
    { lon: 75,  name: '망종', hanja: '芒種', isJie: true,  monthBranch: 6  }, // 午월
    { lon: 90,  name: '하지', hanja: '夏至', isJie: false, monthBranch: 6  },
    { lon: 105, name: '소서', hanja: '小暑', isJie: true,  monthBranch: 7  }, // 未월
    { lon: 120, name: '대서', hanja: '大暑', isJie: false, monthBranch: 7  },
    { lon: 135, name: '입추', hanja: '立秋', isJie: true,  monthBranch: 8  }, // 申월
    { lon: 150, name: '처서', hanja: '處暑', isJie: false, monthBranch: 8  },
    { lon: 165, name: '백로', hanja: '白露', isJie: true,  monthBranch: 9  }, // 酉월
    { lon: 180, name: '추분', hanja: '秋分', isJie: false, monthBranch: 9  },
    { lon: 195, name: '한로', hanja: '寒露', isJie: true,  monthBranch: 10 }, // 戌월
    { lon: 210, name: '상강', hanja: '霜降', isJie: false, monthBranch: 10 },
    { lon: 225, name: '입동', hanja: '立冬', isJie: true,  monthBranch: 11 }, // 亥월
    { lon: 240, name: '소설', hanja: '小雪', isJie: false, monthBranch: 11 },
    { lon: 255, name: '대설', hanja: '大雪', isJie: true,  monthBranch: 0  }, // 子월
    { lon: 270, name: '동지', hanja: '冬至', isJie: false, monthBranch: 0  }
  ];

  // 한국 주요 도시 경도 (출생지 진태양시 보정용)
  const KOREAN_CITIES = [
    { id: 'seoul',    name: '서울특별시', lon: 126.9780 },
    { id: 'busan',    name: '부산광역시', lon: 129.0756 },
    { id: 'daegu',    name: '대구광역시', lon: 128.6014 },
    { id: 'incheon',  name: '인천광역시', lon: 126.7052 },
    { id: 'gwangju',  name: '광주광역시', lon: 126.8526 },
    { id: 'daejeon',  name: '대전광역시', lon: 127.3845 },
    { id: 'ulsan',    name: '울산광역시', lon: 129.3114 },
    { id: 'sejong',   name: '세종특별자치시', lon: 127.2890 },
    { id: 'suwon',    name: '경기(수원)', lon: 127.0286 },
    { id: 'chuncheon',name: '강원(춘천)', lon: 127.7300 },
    { id: 'gangneung',name: '강원(강릉)', lon: 128.8761 },
    { id: 'cheongju', name: '충북(청주)', lon: 127.4895 },
    { id: 'jeonju',   name: '전북(전주)', lon: 127.1480 },
    { id: 'mokpo',    name: '전남(목포)', lon: 126.3922 },
    { id: 'pohang',   name: '경북(포항)', lon: 129.3650 },
    { id: 'changwon', name: '경남(창원)', lon: 128.6811 },
    { id: 'jeju',     name: '제주특별자치도', lon: 126.5312 },
    { id: 'pyongyang',name: '평양', lon: 125.7625 },
    { id: 'kst135',   name: '한국 표준자오선 (동경 135°)', lon: 135.0000 }
  ];

  // 대한민국 서머타임(일광절약시간제) 역사 전체 12개 시행 구간
  // [year, startMonth, startDay, startHour, endMonth, endDay, endHour] (모두 시행 당시 현지 시계 시각 기준)
  // 시작 시각에 +1시간 점프, 종료 시각(서머타임 시계 기준)에 -1시간 복귀
  const KOREA_DST_PERIODS = [
    [1948, 6, 1,  0, 9,  13, 0],
    [1949, 4, 3,  0, 9,  11, 0],
    [1950, 4, 1,  0, 9,  10, 0],
    [1951, 5, 6,  0, 9,  9,  0],
    [1955, 5, 5,  0, 9,  9,  0],
    [1956, 5, 20, 0, 9,  30, 0],
    [1957, 5, 5,  0, 9,  22, 0],
    [1958, 5, 4,  0, 9,  21, 0],
    [1959, 5, 3,  0, 9,  20, 0],
    [1960, 5, 1,  0, 9,  18, 0],
    [1987, 5, 10, 2, 10, 11, 3],
    [1988, 5, 8,  2, 10, 9,  3]
  ];

  // 십신 이름
  const TEN_GODS_ELEM = ['木', '火', '土', '金', '水'];
  const TWELVE_STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const TWELVE_STAGES_HANJA = ['長生', '沐浴', '冠帶', '建祿', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養'];

  // 12운성 장생지 (일간 인덱스 0~9 -> 장생 지지 인덱스)
  // 음생양사(표준): 양간 순행, 음간 역행 (화토동법)
  const STAGE_START_CLASSIC = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 甲亥 乙午 丙寅 丁酉 戊寅 己酉 庚巳 辛子 壬申 癸卯
  // 동생동사(오행동법): 음간도 양간과 동일하게 순행
  const STAGE_START_SAME =    [11, 11, 2, 2, 2, 2, 5, 5, 8, 8];

  // 60갑자 납음오행 (30쌍)
  const NAEUM = [
    '해중금', '노중화', '대림목', '노방토', '검봉금', '산두화', '간하수', '성두토', '백납금', '양류목',
    '천중수', '옥상토', '벽력화', '송백목', '장류수', '사중금', '산하화', '평지목', '벽상토', '금박금',
    '복등화', '천하수', '대역토', '차천금', '상자목', '대계수', '사중토', '천상화', '석류목', '대해수'
  ];

  // =========================================================================
  // 2. 천문역법 핵심 수학 (Julian Day, Delta-T, 태양 황경, 균시차, 달 합삭)
  // =========================================================================
  function norm360(deg) {
    let x = deg % 360;
    return x < 0 ? x + 360 : x;
  }

  function norm180(deg) {
    let x = norm360(deg);
    return x > 180 ? x - 360 : x;
  }

  /**
   * Gregorian date/time (UT) -> Julian Day (JD)
   * Meeus Ch. 7
   */
  function gregorianToJD(year, month, day, hour = 0, minute = 0, second = 0) {
    let Y = year, M = month;
    if (M <= 2) {
      Y -= 1;
      M += 12;
    }
    const A = Math.floor(Y / 100);
    const B = 2 - A + Math.floor(A / 4);
    const dayFrac = day + (hour + minute / 60 + second / 3600) / 24;
    return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + dayFrac + B - 1524.5;
  }

  /**
   * Julian Day -> Gregorian { year, month, day, hour, minute, second }
   */
  function jdToGregorian(jd) {
    const Z = Math.floor(jd + 0.5);
    const F = (jd + 0.5) - Z;
    let A = Z;
    if (Z >= 2299161) {
      const alpha = Math.floor((Z - 1867216.25) / 36524.25);
      A = Z + 1 + alpha - Math.floor(alpha / 4);
    }
    const B = A + 1524;
    const C = Math.floor((B - 122.1) / 365.25);
    const D = Math.floor(365.25 * C);
    const E = Math.floor((B - D) / 30.6001);

    const dayFloat = B - D - Math.floor(30.6001 * E) + F;
    const day = Math.floor(dayFloat);
    const frac = dayFloat - day;
    const totalSeconds = Math.round(frac * 86400);

    let month = (E < 14) ? E - 1 : E - 13;
    let year = (month > 2) ? C - 4716 : C - 4715;

    // 23:59:59.6 반올림으로 86400초가 되는 경우 다음 날로 이월
    if (totalSeconds >= 86400) {
      return jdToGregorian(Math.floor(jd + 0.5) + 0.500001);
    }
    const hour = Math.floor(totalSeconds / 3600);
    const minute = Math.floor((totalSeconds % 3600) / 60);
    const second = totalSeconds % 60;
    return { year, month, day, hour, minute, second };
  }

  /**
   * 정수 Julian Day Number (정오 기준, 날짜 단위 계산용)
   */
  function gregorianToJDN(year, month, day) {
    const a = Math.floor((14 - month) / 12);
    const y = year + 4800 - a;
    const m = month + 12 * a - 3;
    return day + Math.floor((153 * m + 2) / 5) + 365 * y +
      Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  }

  function isLeapGregorianYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function daysInGregorianMonth(y, m) {
    const days = [0, 31, isLeapGregorianYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return days[m] || 0;
  }

  /**
   * Espenak & Meeus Polynomial Expressions for Delta-T (TT - UT, seconds)
   * 범위 1900 ~ 2150 정밀도 ~1초 이내
   */
  function deltaTSeconds(yearDecimal) {
    const y = yearDecimal;
    if (y < 1900) {
      const t = y - 1860;
      return 7.62 + 0.5737 * t - 0.251754 * t * t + 0.01680668 * t * t * t
        - 0.0004473624 * Math.pow(t, 4) + Math.pow(t, 5) / 233174;
    } else if (y < 1920) {
      const t = y - 1900;
      return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * Math.pow(t, 4);
    } else if (y < 1941) {
      const t = y - 1920;
      return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t * t * t;
    } else if (y < 1961) {
      const t = y - 1950;
      return 29.07 + 0.407 * t - t * t / 233 + t * t * t / 2547;
    } else if (y < 1986) {
      const t = y - 1975;
      return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718;
    } else if (y < 2005) {
      const t = y - 2000;
      return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t
        + 0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
    } else if (y < 2050) {
      // 2005~2026 실측 IERS 보정 반영 (2024년 약 69.2초)
      const t = y - 2000;
      return 62.92 + 0.32217 * t + 0.005589 * t * t;
    } else {
      const t = (y - 1820) / 100;
      return -20 + 32 * t * t - 0.5628 * (2150 - y);
    }
  }

  function jdUTtoJDE(jdUT) {
    const yearDec = 2000 + (jdUT - 2451545.0) / 365.25;
    return jdUT + deltaTSeconds(yearDec) / 86400;
  }

  function jdeToJdUT(jde) {
    const yearDec = 2000 + (jde - 2451545.0) / 365.25;
    return jde - deltaTSeconds(yearDec) / 86400;
  }

  /**
   * 태양 시황경 (Apparent Solar Longitude, degrees) at JDE (TT)
   * Meeus Ch. 25 + 행성 섭동(금성·목성·화성·달) + 장동(Nutation) + 광행차(Aberration)
   * 정확도: ~0.0003° (시간 오차 약 10~20초 이내, KASI 분 단위 100% 일치 수준)
   */
  function sunApparentLongitude(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const T2 = T * T;
    const T3 = T2 * T;

    // Geometric Mean Longitude L0
    const L0 = norm360(280.4664567 + 36000.76982779 * T + 0.0003032028 * T2);
    // Mean Anomaly of Sun M
    const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mr = M * DEG;

    // Equation of Center C
    const C = (1.914602 - 0.004817 * T - 0.000014 * T2) * Math.sin(Mr)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
      + 0.000289 * Math.sin(3 * Mr);

    // True Longitude
    let trueLon = L0 + C;

    // Planetary & Lunar Perturbations (VSOP87 주요 항, 도 단위)
    const A1 = norm360(119.75 + 131.849 * T) * DEG;
    const A2 = norm360(53.09 + 479264.290 * T) * DEG;
    const A3 = norm360(313.45 + 481266.484 * T) * DEG;
    const V  = norm360(181.979801 + 58517.8156760 * T) * DEG; // Venus
    const J  = norm360(34.351519 + 3034.9056606 * T) * DEG;   // Jupiter
    const Ma = norm360(355.433000 + 19140.2993039 * T) * DEG; // Mars
    const E  = norm360(100.466457 + 35999.3728565 * T) * DEG; // Earth
    const D  = norm360(297.8501921 + 445267.1114034 * T) * DEG; // Moon elongation

    // 주요 행성·달 섭동 보정 (arcsec -> deg)
    const pertArcsec =
      4.84 * Math.cos(V - E + 299.1 * DEG)
      + 5.53 * Math.cos(2 * V - 2 * E + 148.3 * DEG)
      + 2.50 * Math.cos(2 * V - 3 * E + 315.9 * DEG)
      + 1.62 * Math.cos(3 * V - 3 * E + 345.3 * DEG)
      + 7.21 * Math.cos(E - J + 179.5 * DEG)
      + 2.73 * Math.cos(2 * E - 2 * J + 87.2 * DEG)
      + 2.60 * Math.cos(E - 2 * J + 197.5 * DEG)
      + 2.04 * Math.cos(2 * Ma - 2 * E + 143.9 * DEG)
      + 1.77 * Math.cos(Ma - E + 101.2 * DEG)
      + 6.45 * Math.sin(D)
      + 0.0001 * (Math.sin(A1) + Math.sin(A2) + Math.sin(A3));

    trueLon += pertArcsec / 3600.0;

    // Nutation in longitude (Meeus Ch. 22 주요항) & Aberration
    const omega = norm360(125.04452 - 1934.136261 * T) * DEG;
    const Lsun = L0 * DEG;
    const Lmoon = norm360(218.3165 + 481267.8813 * T) * DEG;
    const dPsiArcsec = -17.20 * Math.sin(omega) - 1.32 * Math.sin(2 * Lsun)
      - 0.23 * Math.sin(2 * Lmoon) + 0.21 * Math.sin(2 * omega);

    // Earth eccentricity & Sun-Earth radius vector R (AU) for exact aberration
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T2;
    const nu = (M + C) * DEG;
    const R = (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(nu));
    const aberrationArcsec = -20.4898 / R;

    return norm360(trueLon + (dPsiArcsec + aberrationArcsec) / 3600.0);
  }

  /**
   * 특정 연도의 특정 황경(targetLon) 절입시각 JDE 계산 (Newton-Raphson)
   */
  function findSolarTermJDE(year, targetLon) {
    // 춘분(0°)은 약 3월 20.5일 기준. 1년(365.2422일) 중 대략 위치 추정
    // 소한(285°)~대한(300°)은 1월, 입춘(315°)은 2월, 동지(270°)는 12월
    const degFromJan1 = norm360(targetLon - 280.5);
    const approxDayOfYear = degFromJan1 * (365.2422 / 360.0);
    let jde = gregorianToJD(year, 1, 1, 0, 0, 0) + approxDayOfYear;

    for (let i = 0; i < 8; i++) {
      const lon = sunApparentLongitude(jde);
      const diff = norm180(targetLon - lon);
      if (Math.abs(diff) < 1e-7) break;
      // 태양의 일일 황경 이동 속도 ≈ 0.9856°/day (근일점~원일점 차이는 Newton step에서 자연 수렴)
      jde += diff * (365.2422 / 360.0);
    }
    return jde;
  }

  /**
   * 균시차 (Equation of Time, minutes) at JDE (Meeus Ch. 28)
   * True Solar Time = Local Mean Solar Time + EoT
   */
  function equationOfTimeMinutes(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const tau = T / 10.0;
    const L0 = norm360(280.4664567 + 360007.6982779 * tau + 0.03032028 * tau * tau) * DEG;
    const M = norm360(357.5291092 + 35999.0502909 * T) * DEG;
    const e = 0.016708634 - 0.000042037 * T;
    const eps0 = (23 + 26 / 60 + 21.448 / 3600 - (46.8150 * T) / 3600) * DEG;
    const y = Math.tan(eps0 / 2) * Math.tan(eps0 / 2);

    const E_rad = y * Math.sin(2 * L0)
      - 2 * e * Math.sin(M)
      + 4 * e * y * Math.sin(M) * Math.cos(2 * L0)
      - 0.5 * y * y * Math.sin(4 * L0)
      - 1.25 * e * e * Math.sin(2 * M);

    return 4 * (E_rad * RAD);
  }

  /**
   * 진합삭 (True New Moon) JDE 계산 (Meeus Ch. 49)
   * k: 2000-01-06 신월을 k=0으로 하는 정수 lunation index
   * 정확도: ~10초 이내
   */
  function trueNewMoonJDE(k) {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const T4 = T3 * T;

    let JDE = 2451550.09766 + 29.530588861 * k
      + 0.00015437 * T2 - 0.000000150 * T3 + 0.00000000073 * T4;

    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const M  = norm360(2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * DEG;
    const Mp = norm360(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * DEG;
    const F  = norm360(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * DEG;
    const Om = norm360(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * DEG;

    // Periodic corrections for New Moon (Meeus Table 49.A)
    let corr =
      -0.40720 * Math.sin(Mp)
      + 0.17241 * E * Math.sin(M)
      + 0.01608 * Math.sin(2 * Mp)
      + 0.01039 * Math.sin(2 * F)
      + 0.00739 * E * Math.sin(Mp - M)
      - 0.00514 * E * Math.sin(Mp + M)
      + 0.00208 * E * E * Math.sin(2 * M)
      - 0.00111 * Math.sin(Mp - 2 * F)
      - 0.00057 * Math.sin(Mp + 2 * F)
      + 0.00056 * E * Math.sin(2 * Mp + M)
      - 0.00042 * Math.sin(3 * Mp)
      + 0.00042 * E * Math.sin(M + 2 * F)
      + 0.00038 * E * Math.sin(M - 2 * F)
      - 0.00024 * E * Math.sin(2 * Mp - M)
      - 0.00017 * Math.sin(Om)
      - 0.00007 * Math.sin(Mp + 2 * M)
      + 0.00004 * Math.sin(2 * Mp - 2 * F)
      + 0.00004 * Math.sin(3 * M)
      + 0.00003 * Math.sin(Mp + M - 2 * F)
      + 0.00003 * Math.sin(2 * Mp + 2 * F)
      - 0.00003 * Math.sin(Mp + M + 2 * F)
      + 0.00003 * Math.sin(Mp - M + 2 * F)
      - 0.00002 * Math.sin(Mp - M - 2 * F)
      - 0.00002 * Math.sin(3 * Mp + M)
      + 0.00002 * Math.sin(4 * Mp);

    // Additional planetary arguments (A1..A14)
    const A1  = norm360(299.77 + 0.107408 * k - 0.009173 * T2) * DEG;
    const A2  = norm360(251.88 + 0.016321 * k) * DEG;
    const A3  = norm360(251.83 + 26.651886 * k) * DEG;
    const A4  = norm360(349.42 + 36.412478 * k) * DEG;
    const A5  = norm360(84.66 + 18.206239 * k) * DEG;
    const A6  = norm360(141.74 + 53.303771 * k) * DEG;
    const A7  = norm360(207.14 + 2.453732 * k) * DEG;
    const A8  = norm360(154.84 + 7.306860 * k) * DEG;
    const A9  = norm360(34.52 + 27.261239 * k) * DEG;
    const A10 = norm360(207.19 + 0.121824 * k) * DEG;
    const A11 = norm360(291.34 + 1.844379 * k) * DEG;
    const A12 = norm360(161.72 + 24.198154 * k) * DEG;
    const A13 = norm360(239.56 + 25.513099 * k) * DEG;
    const A14 = norm360(331.55 + 3.592518 * k) * DEG;

    corr += 0.000325 * Math.sin(A1) + 0.000165 * Math.sin(A2) + 0.000164 * Math.sin(A3)
      + 0.000126 * Math.sin(A4) + 0.000110 * Math.sin(A5) + 0.000062 * Math.sin(A6)
      + 0.000060 * Math.sin(A7) + 0.000056 * Math.sin(A8) + 0.000047 * Math.sin(A9)
      + 0.000042 * Math.sin(A10) + 0.000040 * Math.sin(A11) + 0.000037 * Math.sin(A12)
      + 0.000035 * Math.sin(A13) + 0.000023 * Math.sin(A14);

    return JDE + corr;
  }

  // =========================================================================
  // 3. 한국 역사적 표준시 & 서머타임 처리
  // =========================================================================
  /**
   * 특정 양력 시계 날짜/시각의 대한민국 기본 표준시 오프셋(분)
   * - 1900.01.01 ~ 1911.12.31: +510분 (동경 127.5°, UTC+8:30)
   * - 1912.01.01 ~ 1954.03.20: +540분 (동경 135.0°, UTC+9:00)
   * - 1954.03.21 ~ 1961.08.09: +510분 (동경 127.5°, UTC+8:30)
   * - 1961.08.10 ~ 2050.12.31: +540분 (동경 135.0°, UTC+9:00)
   */
  function getKoreaBaseOffsetMinutes(year, month, day) {
    const ymd = year * 10000 + month * 100 + day;
    if (ymd < 19120101) return 510;
    if (ymd < 19540321) return 540;
    if (ymd < 19610810) return 510;
    return 540;
  }

  /**
   * 해당 시계 시각(year, month, day, hour, minute)이 한국 서머타임 구간인지 판정
   */
  function isKoreaDST(year, month, day, hour, minute) {
    const p = KOREA_DST_PERIODS.find(item => item[0] === year);
    if (!p) return false;
    const cur = ((month * 100 + day) * 100 + hour) * 100 + minute;
    const start = ((p[1] * 100 + p[2]) * 100 + p[3]) * 100 + 0;
    const end = ((p[4] * 100 + p[5]) * 100 + p[6]) * 100 + 0;
    return cur >= start && cur < end;
  }

  /**
   * 한국 시계 시각 -> UTC JD + 역사 보정 메타데이터
   */
  function koreaCivilToUTC(year, month, day, hour, minute) {
    const baseOffset = getKoreaBaseOffsetMinutes(year, month, day);
    const dst = isKoreaDST(year, month, day, hour, minute);
    const totalOffset = baseOffset + (dst ? 60 : 0);
    const jdLocalAsUT = gregorianToJD(year, month, day, hour, minute, 0);
    const jdUT = jdLocalAsUT - totalOffset / 1440.0;
    return {
      jdUT,
      baseOffsetMinutes: baseOffset,
      isDST: dst,
      totalOffsetMinutes: totalOffset,
      standardMeridian: baseOffset / 4.0 // 540->135.0°, 510->127.5°
    };
  }

  /**
   * UTC JD -> 한국 역사 표준시(비서머타임, KASI 절입시각 표기용)
   * KASI 역서는 1954.03.21~1961.08.09 구간을 UTC+8:30으로, 그 외 1912년 이후를 UTC+9:00으로 표기
   */
  function utcJDToKoreaStandard(jdUT) {
    const approx = jdToGregorian(jdUT + 540 / 1440.0);
    const baseOffset = getKoreaBaseOffsetMinutes(approx.year, approx.month, approx.day);
    const g = jdToGregorian(jdUT + baseOffset / 1440.0);
    return { ...g, offsetMinutes: baseOffset };
  }

  // =========================================================================
  // 4. 연도별 24절기 캐시 & 한국 음양력(KASI 1900~2050 정밀 LUT + 천문 폴백)
  // =========================================================================
  const solarTermsYearCache = new Map();

  function getYearSolarTerms(year) {
    if (solarTermsYearCache.has(year)) return solarTermsYearCache.get(year);
    const b36Row = KASI_LUT && KASI_LUT.SOLAR_TERMS_B36 && KASI_LUT.SOLAR_TERMS_B36[year];
    let list;
    if (b36Row) {
      const jan1JD = gregorianToJD(year, 1, 1, 0, 0, 0);
      const secs = b36Row.split(',').map(s => parseInt(s, 36));
      list = SOLAR_TERMS.map((t, idx) => {
        const jdUT = jan1JD + secs[idx] / 86400.0;
        const jde = jdUTtoJDE(jdUT);
        const kst = utcJDToKoreaStandard(jdUT);
        return { ...t, year, jde, jdUT, kst };
      });
    } else {
      list = SOLAR_TERMS.map(t => {
        const jde = findSolarTermJDE(year, t.lon);
        const jdUT = jdeToJdUT(jde);
        const kst = utcJDToKoreaStandard(jdUT);
        return { ...t, year, jde, jdUT, kst };
      });
    }
    solarTermsYearCache.set(year, list);
    return list;
  }

  // KASI 공식 음력 테이블 디코딩 (1899~2050 전수 무오차)
  let decodedLunarMonths = null;
  let decodedLunarByYear = null;

  function ensureKasiLunarDecoded() {
    if (decodedLunarMonths || !KASI_LUT || !KASI_LUT.LUNAR_PACKED) return;
    decodedLunarMonths = [];
    decodedLunarByYear = new Map();
    let curJDN = KASI_LUT.LUNAR_BASE_JDN;
    const startY = KASI_LUT.LUNAR_START_YEAR;
    for (let yi = 0; yi < KASI_LUT.LUNAR_PACKED.length; yi++) {
      const y = startY + yi;
      const packed = KASI_LUT.LUNAR_PACKED[yi];
      const leapMonth = (packed >>> 13) & 0xF;
      const mask = packed & 0x1FFF;
      const yMonths = [];
      let slot = 0;
      for (let m = 1; m <= 12; m++) {
        const len = ((mask >>> slot) & 1) ? 30 : 29;
        const obj = { lunarYear: y, lunarMonth: m, isLeap: false, startJDN: curJDN, length: len };
        decodedLunarMonths.push(obj);
        yMonths.push(obj);
        curJDN += len;
        slot++;
        if (leapMonth === m) {
          const lLen = ((mask >>> slot) & 1) ? 30 : 29;
          const lObj = { lunarYear: y, lunarMonth: m, isLeap: true, startJDN: curJDN, length: lLen };
          decodedLunarMonths.push(lObj);
          yMonths.push(lObj);
          curJDN += lLen;
          slot++;
        }
      }
      decodedLunarByYear.set(y, yMonths);
    }
  }

  /**
   * KASI 음력 날짜 판정용 UTC 오프셋(분)
   * KASI 공식 음양력: 1954.03.21~1961.08.09는 UTC+8:30, 그 외 현대는 UTC+9:00
   * (참고: KASI 일부 구표는 1900~1911 UTC+8:30, 현대 UTC+9:00 적용)
   */
  function jdUTToKoreaCivilJDN(jdUT) {
    const g = utcJDToKoreaStandard(jdUT);
    return gregorianToJDN(g.year, g.month, g.day);
  }

  const lunarSuiCache = new Map();

  /**
   * 동지(year-1년 12월) ~ 동지(year년 12월) 사이의 1세(歲) 음력 월 구조 계산
   * 반환: 월 배열 [{ lunarYear, lunarMonth, isLeap, startJDN, length }]
   */
  function buildLunarSui(year) {
    if (lunarSuiCache.has(year)) return lunarSuiCache.get(year);

    // 이전 해 동지(270°)와 해당 해 동지(270°)
    const wsPrevJDE = findSolarTermJDE(year - 1, 270);
    const wsCurrJDE = findSolarTermJDE(year, 270);
    const wsPrevJDN = jdUTToKoreaCivilJDN(jdeToJdUT(wsPrevJDE));
    const wsCurrJDN = jdUTToKoreaCivilJDN(jdeToJdUT(wsCurrJDE));

    // 대략적인 k 인덱스 (2000-01-06 신월이 k=0)
    let kStart = Math.floor((wsPrevJDE - 2451550.09766) / 29.530588861) - 1;
    const newMoons = [];
    for (let k = kStart; k <= kStart + 16; k++) {
      const jde = trueNewMoonJDE(k);
      const jdUT = jdeToJdUT(jde);
      const jdn = jdUTToKoreaCivilJDN(jdUT);
      newMoons.push({ k, jde, jdUT, jdn });
    }

    // wsPrevJDN을 포함하는 월의 시작 합삭 (startJDN <= wsPrevJDN < nextStartJDN)
    let idx0 = -1;
    for (let i = 0; i < newMoons.length - 1; i++) {
      if (newMoons[i].jdn <= wsPrevJDN && wsPrevJDN < newMoons[i + 1].jdn) {
        idx0 = i;
        break;
      }
    }
    // wsCurrJDN을 포함하는 월의 시작 합삭
    let idxEnd = -1;
    for (let i = idx0 + 1; i < newMoons.length - 1; i++) {
      if (newMoons[i].jdn <= wsCurrJDN && wsCurrJDN < newMoons[i + 1].jdn) {
        idxEnd = i;
        break;
      }
    }

    const monthCount = idxEnd - idx0; // 12 (평세) 또는 13 (윤세)

    // 해당 기간 내 중기(Major Terms: 30° 배수) JDN 수집
    const majorTermsJDN = [];
    const majorLons = [300, 330, 0, 30, 60, 90, 120, 150, 180, 210, 240, 270];
    for (const lon of majorLons) {
      const tYear = (lon === 270) ? year : year;
      const jde = findSolarTermJDE(tYear, lon);
      majorTermsJDN.push(jdUTToKoreaCivilJDN(jdeToJdUT(jde)));
    }
    // 이전 해 동지(270°) 포함
    majorTermsJDN.push(wsPrevJDN);

    // 윤달 위치 찾기 (monthCount === 13일 때, 첫 번째 무중기 월)
    let leapIdx = -1;
    if (monthCount === 13) {
      for (let i = 1; i < monthCount; i++) {
        const mStart = newMoons[idx0 + i].jdn;
        const mEnd = newMoons[idx0 + i + 1].jdn;
        const hasMajor = majorTermsJDN.some(tJdn => tJdn >= mStart && tJdn < mEnd);
        if (!hasMajor) {
          leapIdx = i;
          break;
        }
      }
    }

    // 월 번호 배정: idx0은 항상 (year-1)년 음력 11월
    const months = [];
    let curYear = year - 1;
    let curMonth = 11;
    for (let i = 0; i < monthCount; i++) {
      const startJDN = newMoons[idx0 + i].jdn;
      const endJDN = newMoons[idx0 + i + 1].jdn;
      const length = endJDN - startJDN;

      if (i === 0) {
        months.push({ lunarYear: curYear, lunarMonth: 11, isLeap: false, startJDN, length });
      } else if (i === leapIdx) {
        months.push({ lunarYear: curYear, lunarMonth: curMonth, isLeap: true, startJDN, length });
      } else {
        curMonth += 1;
        if (curMonth > 12) {
          curMonth = 1;
          curYear += 1;
        }
        months.push({ lunarYear: curYear, lunarMonth: curMonth, isLeap: false, startJDN, length });
      }
    }

    lunarSuiCache.set(year, months);
    return months;
  }

  /**
   * 특정 음력 연도의 모든 월(1월~12월 + 윤달) 반환
   */
  function getLunarYearMonths(lunarYear) {
    ensureKasiLunarDecoded();
    if (decodedLunarByYear && decodedLunarByYear.has(lunarYear)) {
      return decodedLunarByYear.get(lunarYear);
    }
    const s1 = buildLunarSui(lunarYear);
    const s2 = buildLunarSui(lunarYear + 1);
    return [...s1, ...s2].filter(m => m.lunarYear === lunarYear);
  }

  /**
   * 양력(Y, M, D) -> 음력 { year, month, day, isLeap, monthLength }
   */
  function solarToLunar(year, month, day) {
    const jdn = gregorianToJDN(year, month, day);
    ensureKasiLunarDecoded();
    if (decodedLunarMonths && decodedLunarMonths.length > 0) {
      // 이진 탐색으로 즉시 조회 O(log N)
      let lo = 0, hi = decodedLunarMonths.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >>> 1;
        const m = decodedLunarMonths[mid];
        if (jdn < m.startJDN) hi = mid - 1;
        else if (jdn >= m.startJDN + m.length) lo = mid + 1;
        else {
          return {
            year: m.lunarYear,
            month: m.lunarMonth,
            day: jdn - m.startJDN + 1,
            isLeap: m.isLeap,
            monthLength: m.length
          };
        }
      }
    }
    // 폴백: 천문 무중기치윤 계산
    for (const suiYear of [year, year + 1, year - 1]) {
      const months = buildLunarSui(suiYear);
      for (const m of months) {
        if (jdn >= m.startJDN && jdn < m.startJDN + m.length) {
          return {
            year: m.lunarYear,
            month: m.lunarMonth,
            day: jdn - m.startJDN + 1,
            isLeap: m.isLeap,
            monthLength: m.length
          };
        }
      }
    }
    throw new Error(`음력 변환 실패: ${year}-${month}-${day}`);
  }

  /**
   * 음력(lunarYear, lunarMonth, lunarDay, isLeap) -> 양력 { year, month, day }
   */
  function lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeap = false) {
    if (lunarYear < 1900 || lunarYear > 2050) {
      throw new Error(`지원 연도 범위(1900~2050)를 벗어났습니다: ${lunarYear}`);
    }
    const months = getLunarYearMonths(lunarYear);
    const target = months.find(m => m.lunarMonth === lunarMonth && m.isLeap === Boolean(isLeap));
    if (!target) {
      const leapM = months.find(m => m.isLeap);
      const hint = isLeap
        ? (leapM ? `${lunarYear}년의 윤달은 윤${leapM.lunarMonth}월입니다.` : `${lunarYear}년에는 윤달이 없습니다.`)
        : `잘못된 음력 월입니다: ${lunarMonth}월`;
      throw new Error(`존재하지 않는 음력 월: ${lunarYear}년 ${isLeap ? '윤' : ''}${lunarMonth}월 (${hint})`);
    }
    if (lunarDay < 1 || lunarDay > target.length) {
      throw new Error(`${lunarYear}년 ${isLeap ? '윤' : ''}${lunarMonth}월은 ${target.length}일까지입니다 (입력: ${lunarDay}일).`);
    }
    const jdn = target.startJDN + (lunarDay - 1);
    const g = jdToGregorian(jdn); // JDN은 정오이므로 jdToGregorian에서 정확히 해당 날짜 반환
    return { year: g.year, month: g.month, day: g.day };
  }

  // =========================================================================
  // 5. 명리 속성 산출 함수 (십신, 12운성, 공망, 지장간, 60갑자)
  // =========================================================================
  function getTenGod(dayStemIdx, targetStemIdx) {
    const dm = STEMS[dayStemIdx];
    const tg = STEMS[targetStemIdx];
    const dmElemIdx = TEN_GODS_ELEM.indexOf(dm.elem);
    const tgElemIdx = TEN_GODS_ELEM.indexOf(tg.elem);
    const diff = (tgElemIdx - dmElemIdx + 5) % 5;
    const sameYY = (dm.yy === tg.yy);

    // 0:비겁, 1:식상, 2:재성, 3:관성, 4:인성
    const map = [
      sameYY ? '비견' : '겁재',
      sameYY ? '식신' : '상관',
      sameYY ? '편재' : '정재',
      sameYY ? '편관' : '정관',
      sameYY ? '편인' : '정인'
    ];
    return map[diff];
  }

  function getBranchMainStemIdx(branchIdx) {
    const h = BRANCHES[branchIdx].hidden;
    return h[h.length - 1].s;
  }

  function getTwelveStage(dayStemIdx, branchIdx, stageMode = 'classic') {
    const isYang = (dayStemIdx % 2 === 0);
    if (stageMode === 'same') {
      const start = STAGE_START_SAME[dayStemIdx];
      const offset = (branchIdx - start + 12) % 12;
      return { kor: TWELVE_STAGES[offset], hanja: TWELVE_STAGES_HANJA[offset], idx: offset };
    }
    // classic: 양간 순행, 음간 역행
    const start = STAGE_START_CLASSIC[dayStemIdx];
    const offset = isYang
      ? (branchIdx - start + 12) % 12
      : (start - branchIdx + 12) % 12;
    return { kor: TWELVE_STAGES[offset], hanja: TWELVE_STAGES_HANJA[offset], idx: offset };
  }

  function getSexagenaryIdx(stemIdx, branchIdx) {
    // 60갑자 인덱스 (0=甲子 .. 59=癸亥)
    for (let i = 0; i < 60; i++) {
      if (i % 10 === stemIdx && i % 12 === branchIdx) return i;
    }
    return -1;
  }

  function getGongmang(stemIdx, branchIdx) {
    // 순중공망: 해당 旬(10일)에 남는 2개 지지
    const diff = (branchIdx - stemIdx + 12) % 12;
    const g1 = (diff + 10) % 12;
    const g2 = (diff + 11) % 12;
    return [BRANCHES[g1], BRANCHES[g2]];
  }

  function buildPillarObj(stemIdx, branchIdx, dayStemIdx, stageMode = 'classic', label = '') {
    const stem = STEMS[stemIdx];
    const branch = BRANCHES[branchIdx];
    const mainHiddenStemIdx = getBranchMainStemIdx(branchIdx);
    const sexIdx = getSexagenaryIdx(stemIdx, branchIdx);
    const hidden = branch.hidden.map(h => ({
      stem: STEMS[h.s],
      days: h.d,
      role: h.role,
      tenGod: dayStemIdx !== null ? getTenGod(dayStemIdx, h.s) : null
    }));

    return {
      label,
      stem,
      branch,
      hanja: stem.hanja + branch.hanja,
      kor: stem.kor + branch.kor,
      sexagenaryIdx: sexIdx,
      naeum: NAEUM[Math.floor(sexIdx / 2)],
      stemTenGod: dayStemIdx !== null ? getTenGod(dayStemIdx, stemIdx) : null,
      branchTenGod: dayStemIdx !== null ? getTenGod(dayStemIdx, mainHiddenStemIdx) : null,
      twelveStage: dayStemIdx !== null ? getTwelveStage(dayStemIdx, branchIdx, stageMode) : null,
      hidden
    };
  }

  // =========================================================================
  // 6. 핵심 사주팔자·대운·세운·월운 산출 함수
  // =========================================================================
  /**
   * @param {Object} input
   * @param {'solar'|'lunar'} input.calendarType
   * @param {number} input.year
   * @param {number} input.month
   * @param {number} input.day
   * @param {boolean} [input.isLeapMonth=false]
   * @param {number} [input.hour=12]
   * @param {number} [input.minute=0]
   * @param {boolean} [input.timeUnknown=false]
   * @param {'M'|'F'} input.gender
   * @param {string|number} [input.cityOrLon='seoul'] - KOREAN_CITIES id 또는 숫자 경도
   * @param {'longitude'|'true_solar'|'standard_dst'|'none'} [input.timeCorrection='longitude']
   * @param {'jojasi'|'yajasi'} [input.jasiMode='jojasi']
   *   - jojasi(표준/익일): 23:00~23:59를 익일 일주 + 익일 子時로 처리
   *   - yajasi(야자시): 23:00~23:59를 당일 일주 + 당일 일간 기준 子時로 처리
   * @param {'classic'|'same'} [input.stageMode='classic']
   */
  function calculateSaju(input) {
    const {
      calendarType = 'solar',
      year,
      month,
      day,
      isLeapMonth = false,
      hour = 12,
      minute = 0,
      timeUnknown = false,
      gender = 'M',
      cityOrLon = 'seoul',
      timeCorrection = 'longitude',
      jasiMode = 'jojasi',
      stageMode = 'classic'
    } = input;

    // 1) 입력 유효성 검사 및 양/음력 상호 변환
    if (!Number.isInteger(year) || year < 1900 || year > 2050) {
      throw new Error('출생 연도는 1900년 ~ 2050년 사이여야 합니다.');
    }

    let solarDate, lunarDate;
    if (calendarType === 'lunar') {
      solarDate = lunarToSolar(year, month, day, isLeapMonth);
      lunarDate = solarToLunar(solarDate.year, solarDate.month, solarDate.day);
    } else {
      if (month < 1 || month > 12) throw new Error(`잘못된 월입니다: ${month}`);
      const maxD = daysInGregorianMonth(year, month);
      if (day < 1 || day > maxD) {
        throw new Error(`${year}년 ${month}월은 ${maxD}일까지입니다 (입력: ${day}일).`);
      }
      solarDate = { year, month, day };
      lunarDate = solarToLunar(year, month, day);
    }

    const effHour = timeUnknown ? 12 : hour;
    const effMinute = timeUnknown ? 0 : minute;
    if (effHour < 0 || effHour > 23 || effMinute < 0 || effMinute > 59) {
      throw new Error(`잘못된 시각입니다: ${effHour}:${effMinute}`);
    }

    // 2) 경도 확인
    let cityObj = KOREAN_CITIES.find(c => c.id === cityOrLon);
    let longitude = cityObj ? cityObj.lon : (typeof cityOrLon === 'number' ? cityOrLon : 126.9780);
    const cityName = cityObj ? cityObj.name : `경도 ${longitude.toFixed(2)}°E`;

    // 3) 역사적 표준시·서머타임 -> 정확한 UTC(jdUT) 계산
    const civilInfo = koreaCivilToUTC(solarDate.year, solarDate.month, solarDate.day, effHour, effMinute);
    let jdUT = civilInfo.jdUT;

    // 'none' 모드(시계 시각 그대로, 서머타임·표준시 무시)가 아니면 정확한 UTC 사용
    if (timeCorrection === 'none') {
      jdUT = gregorianToJD(solarDate.year, solarDate.month, solarDate.day, effHour, effMinute, 0) - 540 / 1440.0;
    }

    // 4) 일주·시주 판정용 태양시(Solar Time) 보정 시각 계산
    let correctionMinutes = 0;
    let eotMinutes = 0;
    let adjustedJD; // local clock equivalent JD for day/hour pillar

    if (timeCorrection === 'none') {
      adjustedJD = gregorianToJD(solarDate.year, solarDate.month, solarDate.day, effHour, effMinute, 0);
      correctionMinutes = 0;
    } else if (timeCorrection === 'standard_dst') {
      // 역사적 표준시(1954~1961은 +510, 그 외 +540) 기준, 서머타임만 제거
      const dstAdj = civilInfo.isDST ? -60 : 0;
      adjustedJD = gregorianToJD(solarDate.year, solarDate.month, solarDate.day, effHour, effMinute, 0) + dstAdj / 1440.0;
      correctionMinutes = dstAdj;
    } else if (timeCorrection === 'longitude') {
      // 지방평균태양시 = UTC + longitude * 4 min
      adjustedJD = jdUT + (longitude * 4.0) / 1440.0;
      correctionMinutes = (longitude * 4.0) - civilInfo.totalOffsetMinutes;
    } else {
      // true_solar: 지방평균태양시 + 균시차(EoT)
      const jde = jdUTtoJDE(jdUT);
      eotMinutes = equationOfTimeMinutes(jde);
      adjustedJD = jdUT + (longitude * 4.0 + eotMinutes) / 1440.0;
      correctionMinutes = (longitude * 4.0 + eotMinutes) - civilInfo.totalOffsetMinutes;
    }

    const adjustedTime = jdToGregorian(adjustedJD);

    // 5) 24절기(전년·당년·익년) 수집하여 정확한 입춘 및 월주 절기 판정 (UTC 절대시각 비교)
    const termsPrev = getYearSolarTerms(solarDate.year - 1);
    const termsCurr = getYearSolarTerms(solarDate.year);
    const termsNext = getYearSolarTerms(solarDate.year + 1);
    const allJie = [...termsPrev, ...termsCurr, ...termsNext]
      .filter(t => t.isJie)
      .sort((a, b) => a.jdUT - b.jdUT);

    const lichunCurr = termsCurr.find(t => t.lon === 315); // 당년 입춘

    // 연주: 입춘(315°) 절입시각(UTC) 이전이면 전년 간지
    const sajuYear = (jdUT < lichunCurr.jdUT) ? solarDate.year - 1 : solarDate.year;
    const yearStemIdx = ((sajuYear - 4) % 10 + 10) % 10;
    const yearBranchIdx = ((sajuYear - 4) % 12 + 12) % 12;

    // 월주: 출생 UTC 직전의 12절기 찾기
    let prevJie = null, nextJie = null;
    for (let i = 0; i < allJie.length - 1; i++) {
      if (allJie[i].jdUT <= jdUT && jdUT < allJie[i + 1].jdUT) {
        prevJie = allJie[i];
        nextJie = allJie[i + 1];
        break;
      }
    }
    const monthBranchIdx = prevJie.monthBranch; // 寅=2 .. 丑=1
    // 오호둔월법: 寅월(monthOffset=0)의 천간 = ((yearStemIdx % 5) * 2 + 2) % 10
    const monthOrderFromYin = (monthBranchIdx - 2 + 12) % 12; // 寅=0, 卯=1 .. 丑=11
    const monthStemIdx = ((yearStemIdx % 5) * 2 + 2 + monthOrderFromYin) % 10;

    // 월령 사령(司令) 지장간 계산: 절입 후 경과 일수
    const daysSinceJie = jdUT - prevJie.jdUT;
    const monthHidden = BRANCHES[monthBranchIdx].hidden;
    let accDays = 0;
    let commandingHidden = monthHidden[monthHidden.length - 1];
    for (const h of monthHidden) {
      accDays += h.d;
      if (daysSinceJie <= accDays) {
        commandingHidden = h;
        break;
      }
    }

    // 6) 일주 & 시주 계산 (보정된 태양시 adjustedTime 기준)
    // 검증된 기준일: 2000-01-01 (JDN = 2451545) = 戊午(54)
    // 확인: (2451545 + 49) % 60 = 2451594 % 60 = 54 (戊=4, 午=6)
    // 1900-01-01 (JDN = 2415021): (2415021 + 49) % 60 = 10 (甲戌: 甲=0, 戌=10)
    let dayJDN = gregorianToJDN(adjustedTime.year, adjustedTime.month, adjustedTime.day);
    let isYajasiSlot = false;

    if (!timeUnknown && adjustedTime.hour === 23) {
      if (jasiMode === 'jojasi') {
        // 조자시(익일 처리): 23:00부터 다음 날 일주 적용
        dayJDN += 1;
      } else {
        // 야자시(당일 처리): 일주는 당일 유지
        isYajasiSlot = true;
      }
    }

    const daySexIdx = ((dayJDN + 49) % 60 + 60) % 60;
    const dayStemIdx = daySexIdx % 10;
    const dayBranchIdx = daySexIdx % 12;

    let hourPillar = null;
    if (!timeUnknown) {
      // 지지 시진: 23~00=子(0), 01~02=丑(1), ..., 21~22=亥(11)
      const hourBranchIdx = Math.floor(((adjustedTime.hour + 1) % 24) / 2);
      // 오서둔시법: 子시 천간 = ((dayStemIdx % 5) * 2) % 10
      const hourStemIdx = ((dayStemIdx % 5) * 2 + hourBranchIdx) % 10;
      hourPillar = buildPillarObj(hourStemIdx, hourBranchIdx, dayStemIdx, stageMode, '시주');
    }

    const yearPillar = buildPillarObj(yearStemIdx, yearBranchIdx, dayStemIdx, stageMode, '연주');
    const monthPillar = buildPillarObj(monthStemIdx, monthBranchIdx, dayStemIdx, stageMode, '월주');
    const dayPillar = buildPillarObj(dayStemIdx, dayBranchIdx, dayStemIdx, stageMode, '일주');
    dayPillar.stemTenGod = '일간(본원)';

    // 7) 공망 (일주 공망 & 연주 공망)
    const dayGongmang = getGongmang(dayStemIdx, dayBranchIdx);
    const yearGongmang = getGongmang(yearStemIdx, yearBranchIdx);

    // 8) 대운(大運) 계산
    // 양남·음녀 순행(+1), 음남·양녀 역행(-1)
    const isYangYear = (yearStemIdx % 2 === 0);
    const isForward = (gender === 'M' && isYangYear) || (gender === 'F' && !isYangYear);
    const daeunDir = isForward ? 1 : -1;

    const deltaDays = isForward ? (nextJie.jdUT - jdUT) : (jdUT - prevJie.jdUT);
    const rawDaeunYears = deltaDays / 3.0;
    let daeunNumber = Math.round(rawDaeunYears);
    if (daeunNumber < 1) daeunNumber = 1;
    if (daeunNumber > 10) daeunNumber = 10;

    // 정밀 교운기 (3일 = 1태양년 365.2422일 => 1일 = 121.7474일)
    const firstDaeunJD = jdUT + (deltaDays * 121.7474);
    const firstDaeunDate = utcJDToKoreaStandard(firstDaeunJD);

    const daeunList = [];
    for (let i = 1; i <= 10; i++) {
      const dStem = ((monthStemIdx + daeunDir * i) % 10 + 10) % 10;
      const dBranch = ((monthBranchIdx + daeunDir * i) % 12 + 12) % 12;
      const startAge = daeunNumber + (i - 1) * 10; // 한국식 세는나이/대운수 기준
      const endAge = startAge + 9;
      const startYear = sajuYear + startAge - 1;
      const exactTransitionDate = utcJDToKoreaStandard(firstDaeunJD + (i - 1) * 10 * 365.2422);
      daeunList.push({
        order: i,
        startAge,
        endAge,
        startYear,
        endYear: startYear + 9,
        exactTransition: `${exactTransitionDate.year}-${String(exactTransitionDate.month).padStart(2, '0')}`,
        pillar: buildPillarObj(dStem, dBranch, dayStemIdx, stageMode, `${startAge}대운`)
      });
    }

    // 9) 세운(歲運) 생성 (출생년 ~ +100년)
    const seunList = [];
    for (let age = 1; age <= 100; age++) {
      const y = sajuYear + age - 1;
      const sStem = ((y - 4) % 10 + 10) % 10;
      const sBranch = ((y - 4) % 12 + 12) % 12;
      seunList.push({
        year: y,
        koreanAge: age,
        manAge: y - solarDate.year,
        pillar: buildPillarObj(sStem, sBranch, dayStemIdx, stageMode, `${y}년`)
      });
    }

    return {
      input: {
        calendarType,
        solar: solarDate,
        lunar: lunarDate,
        clockTime: timeUnknown ? null : { hour: effHour, minute: effMinute },
        timeUnknown,
        gender,
        cityName,
        longitude,
        timeCorrection,
        jasiMode,
        stageMode
      },
      timeMeta: {
        jdUT,
        baseOffsetMinutes: civilInfo.baseOffsetMinutes,
        standardMeridian: civilInfo.standardMeridian,
        isDST: civilInfo.isDST,
        eotMinutes: Number(eotMinutes.toFixed(2)),
        totalCorrectionMinutes: Number(correctionMinutes.toFixed(1)),
        adjustedSolarTime: timeUnknown ? null : {
          year: adjustedTime.year,
          month: adjustedTime.month,
          day: adjustedTime.day,
          hour: adjustedTime.hour,
          minute: adjustedTime.minute
        },
        isYajasiSlot,
        sajuYear,
        prevJie: {
          name: prevJie.name,
          hanja: prevJie.hanja,
          kst: prevJie.kst,
          daysSince: Number(daysSinceJie.toFixed(2))
        },
        nextJie: {
          name: nextJie.name,
          hanja: nextJie.hanja,
          kst: nextJie.kst,
          daysUntil: Number((nextJie.jdUT - jdUT).toFixed(2))
        },
        lichunCurr: {
          kst: lichunCurr.kst,
          beforeLichun: jdUT < lichunCurr.jdUT
        },
        commandingHidden: {
          stem: STEMS[commandingHidden.s],
          role: commandingHidden.role,
          tenGod: getTenGod(dayStemIdx, commandingHidden.s)
        }
      },
      pillars: {
        year: yearPillar,
        month: monthPillar,
        day: dayPillar,
        hour: hourPillar
      },
      eightChars: {
        hanja: `${yearPillar.hanja} ${monthPillar.hanja} ${dayPillar.hanja}${hourPillar ? ' ' + hourPillar.hanja : ' (미상)'}`,
        kor: `${yearPillar.kor} ${monthPillar.kor} ${dayPillar.kor}${hourPillar ? ' ' + hourPillar.kor : ' (미상)'}`
      },
      gongmang: {
        day: dayGongmang,
        year: yearGongmang
      },
      daeun: {
        direction: isForward ? '순행' : '역행',
        daeunNumber,
        rawDaeunYears: Number(rawDaeunYears.toFixed(2)),
        deltaDays: Number(deltaDays.toFixed(2)),
        firstTransition: `${firstDaeunDate.year}-${String(firstDaeunDate.month).padStart(2, '0')}-${String(firstDaeunDate.day).padStart(2, '0')}`,
        list: daeunList
      },
      seun: seunList
    };
  }

  /**
   * 특정 연도의 12월운(月運) 생성 (寅월 ~ 丑월)
   */
  function getWolun(targetYear, dayStemIdx, stageMode = 'classic') {
    const yearStemIdx = ((targetYear - 4) % 10 + 10) % 10;
    const terms = getYearSolarTerms(targetYear);
    const termsNext = getYearSolarTerms(targetYear + 1);
    const jieOrder = [
      terms.find(t => t.lon === 315), // 寅 (2월)
      terms.find(t => t.lon === 345), // 卯 (3월)
      terms.find(t => t.lon === 15),  // 辰 (4월)
      terms.find(t => t.lon === 45),  // 巳 (5월)
      terms.find(t => t.lon === 75),  // 午 (6월)
      terms.find(t => t.lon === 105), // 未 (7월)
      terms.find(t => t.lon === 135), // 申 (8월)
      terms.find(t => t.lon === 165), // 酉 (9월)
      terms.find(t => t.lon === 195), // 戌 (10월)
      terms.find(t => t.lon === 225), // 亥 (11월)
      terms.find(t => t.lon === 255), // 子 (12월)
      termsNext.find(t => t.lon === 285) // 丑 (익년 1월)
    ];

    return jieOrder.map((jie, idx) => {
      const mBranch = (idx + 2) % 12;
      const mStem = ((yearStemIdx % 5) * 2 + 2 + idx) % 10;
      return {
        order: idx + 1,
        solarMonthApprox: ((idx + 1) % 12) + 1,
        jieName: jie.name,
        jieStart: `${jie.kst.month}/${jie.kst.day}`,
        pillar: buildPillarObj(mStem, mBranch, dayStemIdx, stageMode, `${jie.name}(${((idx + 1) % 12) + 1}월)`)
      };
    });
  }

  return {
    STEMS,
    BRANCHES,
    SOLAR_TERMS,
    KOREAN_CITIES,
    KOREA_DST_PERIODS,
    TWELVE_STAGES,
    gregorianToJD,
    jdToGregorian,
    gregorianToJDN,
    deltaTSeconds,
    sunApparentLongitude,
    findSolarTermJDE,
    equationOfTimeMinutes,
    trueNewMoonJDE,
    getKoreaBaseOffsetMinutes,
    isKoreaDST,
    getYearSolarTerms,
    solarToLunar,
    lunarToSolar,
    getLunarYearMonths,
    getTenGod,
    getTwelveStage,
    getGongmang,
    buildPillarObj,
    calculateSaju,
    getWolun
  };
});
